// "Save page as note": a Markdown file in the person's documents, never over another file.
import { FileUtils } from "resource://gre/modules/FileUtils.sys.mjs";
import { markdown, noteName, readArticle, webAddress } from "resource://kneko-newtab/notes/article.sys.mjs";

const ACTOR = "KnekoNotes";
const FOLDER = "kneko.notes.folder"; // empty: "Kneko Notes" in the documents
const LONGEST = 16 * 1024 * 1024;
const SHOWN_FOR = 8000;
const BAR = "kneko-note";

// The note that a tab already has, so that a second click makes no second one.
const saved = new WeakMap();

function folder() {
  const chosen = Services.prefs.getStringPref(FOLDER, "");
  if (chosen) return chosen;
  const documents = Services.dirsvc.get(Services.appinfo.OS === "WINNT" ? "Pers" : "Home", Ci.nsIFile).path;
  return PathUtils.join(documents, "Kneko Notes");
}

function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");
}

async function saveNew(name, text) {
  const place = folder();
  await IOUtils.makeDirectory(place, { ignoreExisting: true });
  for (let i = 0; i < 1000; i++) {
    const path = PathUtils.join(place, i ? `${name} (${i}).md` : `${name}.md`);
    if (await IOUtils.exists(path)) continue;
    try {
      await IOUtils.writeUTF8(path, text, { mode: "create" });
      return path;
    } catch (e) {
      if (!(await IOUtils.exists(path))) throw e;
    }
  }
  throw new Error("too many notes with this name");
}

// The web address of a page, also when Firefox's reading view shows it.
function addressOf(browser) {
  const shown = browser.currentURI;
  if (shown.spec.startsWith("about:reader?")) return webAddress(new URLSearchParams(shown.query).get("url") ?? "");
  return webAddress(shown.spec);
}

async function save(browser) {
  const url = addressOf(browser);
  const page = browser.browsingContext?.currentWindowGlobal;
  if (!url || !page) return null;
  const before = saved.get(browser);
  if (before?.page === page.innerWindowId && (await IOUtils.exists(before.path))) return before.path;
  const answer = await page.getActor(ACTOR).sendQuery("find");
  if (typeof answer !== "string" || answer.length > LONGEST) return null;
  const article = readArticle(answer, url, browser.contentTitle || "");
  if (!article) return null;
  const path = await saveNew(noteName(article.title), markdown(article, today()));
  saved.set(browser, { page: page.innerWindowId, path });
  return path;
}

async function tell(browser, text, path, showText) {
  const win = browser.ownerDocument?.defaultView;
  const box = win?.gBrowser?.getNotificationBox(browser);
  if (!box) return;
  const old = box.getNotificationWithValue(BAR);
  if (old) box.removeNotification(old, true);
  const buttons = path ? [{ label: showText, callback: () => { new FileUtils.File(path).reveal(); } }] : [];
  const bar = await box.appendNotification(BAR, { label: text, priority: box.PRIORITY_INFO_LOW }, buttons);
  win.setTimeout(() => { if (bar?.isConnected) box.removeNotification(bar); }, SHOWN_FOR);
}

let running = false;

export const Notes = {
  start() {
    if (running) return;
    running = true;
    ChromeUtils.registerWindowActor(ACTOR, {
      child: { esModuleURI: "resource://kneko-newtab/notes/find.sys.mjs" },
      matches: ["*://*/*", "about:reader?*"],
      messageManagerGroups: ["browsers"],
    });
  },

  stop() {
    if (running) ChromeUtils.unregisterWindowActor(ACTOR);
    running = false;
  },

  // `texts`: saved ({folder}), nothing, failed, show.
  async save(browser, texts) {
    let path = null;
    let text = texts.nothing;
    try {
      path = await save(browser);
      if (path) text = texts.saved.replace("{folder}", () => PathUtils.filename(PathUtils.parent(path)));
    } catch (e) {
      console.error(e);
      text = texts.failed;
    }
    await tell(browser, text, path, texts.show);
    return path ? PathUtils.filename(path) : null;
  },
};
