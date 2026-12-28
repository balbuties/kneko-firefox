// Memory Saver: background tabs that nobody used for a while give their memory back. Firefox keeps
// their address, history and scroll position and loads them again on a click. By itself it does this
// only when the whole computer runs out of memory; here it is a matter of time.
//
// There is one timer, set for the moment the next tab is due, and none when no tab can sleep.

import { XPCOMUtils } from "resource://gre/modules/XPCOMUtils.sys.mjs";
import { clearTimeout, setTimeout } from "resource://gre/modules/Timer.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  DevToolsShim: "chrome://devtools-startup/content/DevToolsShim.sys.mjs",
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
  webrtcUI: "resource:///modules/webrtcUI.sys.mjs",
});

XPCOMUtils.defineLazyServiceGetters(lazy, {
  idle: ["@mozilla.org/widget/useridleservice;1", Ci.nsIUserIdleService],
  memory: ["@mozilla.org/memory-reporter-manager;1", Ci.nsIMemoryReporterManager],
});

const PREF = "kneko.sleep.minutes";
const DEFAULT = 15;
const CHOICES = [5, 15, 30, 60, 0]; // 0: never
const MINUTE = 60 * 1000;
// A tab that may not sleep now is looked at again after this time.
const LATER = 5 * MINUTE;
const SOONEST = 5 * 1000;
const ANSWER_TIME = 2000;
// Seconds without mouse and keyboard before Firefox is asked to tidy up.
const REST = 15;
const ACTOR = "KnekoUnsaved";
// The end of music or of a call counts as use of the tab. Loading doesn't: some pages load again
// by themselves every few minutes.
const BUSY = ["soundplaying", "pictureinpicture", "sharing"];
const EVENTS = ["TabSelect", "TabOpen", "TabAttrModified", "TabUnpinned"];

let running = false;
let timer = 0;
let checking = null;
let tidying = false;
const lastBusy = new WeakMap();

function minutes() {
  const saved = Services.prefs.getIntPref(PREF, DEFAULT);
  return CHOICES.includes(saved) ? saved : DEFAULT;
}

function* allTabs() {
  for (const win of Services.wm.getEnumerator("navigator:browser")) {
    if (win.closed || !win.gBrowser || lazy.PrivateBrowsingUtils.isWindowPrivate(win)) continue;
    for (const tab of win.gBrowser.tabs) yield { tab, gBrowser: win.gBrowser };
  }
}

const isAsleep = tab => !tab.linkedBrowser?.isConnected;
const idleSince = tab => Math.max(tab.lastAccessed, lastBusy.get(tab) || 0);

/** A page of a website or a file that is in the background and still has its memory. */
function isCandidate(tab) {
  if (tab.selected || tab.closing || isAsleep(tab) || !tab.linkedBrowser.isRemoteBrowser) return false;
  const uri = tab.linkedBrowser.currentURI;
  return ["http", "https", "file"].some(scheme => uri.schemeIs(scheme));
}

/** Why this tab has to stay awake, or null. */
function reasonToStay(tab) {
  if (tab.pinned) return "pinned";
  if (tab.undiscardable) return "marked by an add-on";
  if (tab.hasAttribute("busy")) return "loading";
  for (const name of BUSY) if (tab.hasAttribute(name)) return name;
  const browser = tab.linkedBrowser;
  const context = browser.browsingContext;
  if (!context?.currentWindowGlobal) return "no page";
  if (context.isActive) return "on the screen"; // the other half of a split view
  if (lazy.webrtcUI.browserHasStreams(browser) || context.currentWindowGlobal.hasActivePeerConnections()) return "call";
  if (lazy.DevToolsShim.getToolboxes().some(box => box.commands?.descriptorFront?.localTab === tab)) return "developer tools";
  // A sign-in window and the page that opened it talk to each other.
  if (context.group.getToplevels().some(other => other !== context && (other.opener === context || context.opener === other))) return "windows that belong together";
  // The answer to a sent form can't be loaded again without sending it twice.
  const history = context.sessionHistory;
  if (history && history.index >= 0 && history.getEntryAtIndex(history.index)?.postData) return "answer to a form";
  return null;
}

/** Whether a person left text or choices in the page. No clear answer counts as yes. */
async function hasUnsaved(tab) {
  const ask = async context => {
    const page = context.currentWindowGlobal;
    if (!page || page.isInitialDocument) return false;
    return page.getActor(ACTOR).sendQuery("unsaved");
  };
  let wait = 0;
  const late = new Promise(done => { wait = setTimeout(() => done([true]), ANSWER_TIME); });
  try {
    const contexts = tab.linkedBrowser.browsingContext.getAllBrowsingContextsInSubtree();
    return (await Promise.race([Promise.all(contexts.map(ask)), late])).some(answer => answer !== false);
  } catch (e) {
    return true;
  } finally {
    clearTimeout(wait);
  }
}

/** Sleep every tab that nobody used since `limit` milliseconds. Answers how many went to sleep. */
async function sleepTabs(limit) {
  const due = tab => running && tab.isConnected && isCandidate(tab) && Date.now() - idleSince(tab) >= limit && !reasonToStay(tab);
  let count = 0;
  for (const { tab, gBrowser } of [...allTabs()]) {
    try {
      if (!due(tab) || (await hasUnsaved(tab))) continue;
      await gBrowser.prepareDiscardBrowser(tab);
      // The person may have opened it meanwhile. Firefox itself refuses when the page wants to
      // ask "Leave this page?" or shows a message.
      if (due(tab) && gBrowser.discardBrowser(tab)) count++;
    } catch (e) {
      console.error(e);
    }
  }
  if (count) tidySoon();
  return count;
}

// What the tabs leave behind in Firefox itself goes sooner this way. It takes a moment, so it waits
// until the person rests.
const rest = {
  observe(subject, topic) {
    if (topic !== "idle") return;
    stopTidying();
    lazy.memory.minimizeMemoryUsage(() => {});
  },
};

function tidySoon() {
  if (tidying) return;
  tidying = true;
  lazy.idle.addIdleObserver(rest, REST);
}

function stopTidying() {
  if (!tidying) return;
  tidying = false;
  lazy.idle.removeIdleObserver(rest, REST);
}

function plan() {
  clearTimeout(timer);
  timer = 0;
  const limit = minutes() * MINUTE;
  if (!running || !limit) return;
  const now = Date.now();
  let next = Infinity;
  for (const { tab } of allTabs()) {
    if (!isCandidate(tab)) continue;
    const at = idleSince(tab) + limit;
    next = Math.min(next, at > now ? at : now + LATER);
  }
  if (next !== Infinity) timer = setTimeout(check, Math.max(next - now, SOONEST));
}

async function check() {
  timer = 0;
  if (checking) return;
  const limit = minutes() * MINUTE;
  if (limit) {
    checking = sleepTabs(limit);
    await checking;
    checking = null;
  }
  plan();
}

const watcher = {
  handleEvent(event) {
    const tab = event.target;
    if (event.type === "TabAttrModified") {
      if (!event.detail.changed.some(name => BUSY.includes(name))) return;
      lastBusy.set(tab, Date.now());
    }
    // With a timer running nothing can be due earlier: every use only moves a tab to later.
    if (!timer && !checking) plan();
  },
  observe(win) {
    watch(win);
  },
};

function watch(win) {
  if (!win.gBrowser || lazy.PrivateBrowsingUtils.isWindowPrivate(win)) return;
  for (const name of EVENTS) win.gBrowser.tabContainer.addEventListener(name, watcher);
  if (!timer && !checking) plan();
}

export const Sleep = {
  start() {
    if (running) return;
    running = true;
    ChromeUtils.registerWindowActor(ACTOR, {
      child: {
        esModuleURI: "resource://kneko-newtab/sleep/unsaved.sys.mjs",
        events: { input: { capture: true, mozSystemGroup: true } },
      },
      allFrames: true,
      messageManagerGroups: ["browsers"],
    });
    Services.obs.addObserver(watcher, "browser-delayed-startup-finished");
    for (const win of Services.wm.getEnumerator("navigator:browser")) watch(win);
  },

  stop() {
    if (!running) return;
    running = false;
    clearTimeout(timer);
    timer = 0;
    stopTidying();
    ChromeUtils.unregisterWindowActor(ACTOR);
    Services.obs.removeObserver(watcher, "browser-delayed-startup-finished");
    for (const win of Services.wm.getEnumerator("navigator:browser")) {
      for (const name of EVENTS) win.gBrowser?.tabContainer.removeEventListener(name, watcher);
    }
  },

  state() {
    let awake = 0;
    let asleep = 0;
    for (const { tab } of allTabs()) isAsleep(tab) ? asleep++ : awake++;
    return { minutes: minutes(), awake, asleep };
  },

  setMinutes(value) {
    if (CHOICES.includes(value)) Services.prefs.setIntPref(PREF, value);
    plan();
  },

  /** Every tab that may sleep, whatever its age. */
  async now() {
    await checking;
    checking = sleepTabs(0);
    const count = await checking;
    checking = null;
    plan();
    return count;
  },
};
