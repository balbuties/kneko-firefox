// One bar: puts the address into the tab in front. The look is in line.css; here is what style
// sheets can't do: measure the buttons, and write the name of the website.
const SETTING = "kneko.window.oneLine";
const NARROW = "(max-width: 900px)"; // no room for everything in one bar
const HOME = "newtab@kneko.local";
const lines = new Map();
let running = false;

class Line {
  constructor(win) {
    this.win = win;
    const doc = win.document;
    this.root = doc.documentElement;
    this.tabs = doc.getElementById("tabbrowser-tabs");
    this.room = doc.getElementById("urlbar-container");
    this.bar = doc.getElementById("nav-bar");
    this.controls = doc.querySelector("#TabsToolbar .titlebar-buttonbox-container");
    this.site = doc.createElement("div");
    this.site.id = "kneko-site";
    this.site.setAttribute("aria-hidden", "true"); // the field below has the address
    this.site.append(doc.createElement("b"), doc.createElement("span"));
    win.gURLBar.inputField.parentNode.append(this.site);

    this.sizes = new win.ResizeObserver(() => this.measure());
    this.narrow = win.matchMedia(NARROW);
    this.narrow.addEventListener("change", () => this.update());
    this.changes = new win.MutationObserver(() => this.update());
    this.changes.observe(this.root, { attributeFilter: ["customizing", "chromehidden"] });
    this.changes.observe(this.tabs, { attributeFilter: ["orient"] });
    this.tabs.addEventListener("TabAttrModified", this);
    this.tabs.addEventListener("TabSelect", this);
    win.gURLBar.inputField.addEventListener("focus", this);
    this.progress = { onLocationChange: () => this.name(), QueryInterface: ChromeUtils.generateQI(["nsIWebProgressListener", "nsISupportsWeakReference"]) };
    win.gBrowser.addProgressListener(this.progress);
    this.update();
    this.name();
  }

  get wanted() {
    return Services.prefs.getBoolPref(SETTING, true) && !this.root.hasAttribute("customizing") &&
      this.win.toolbar.visible && !this.narrow.matches && this.tabs.getAttribute("orient") === "horizontal";
  }

  update() {
    const on = this.wanted;
    if (on === this.root.hasAttribute("kneko-line")) return;
    this.root.toggleAttribute("kneko-line", on);
    this.sizes.disconnect();
    if (on) {
      for (const part of [this.room, this.bar, this.controls, ...this.before()]) if (part) this.sizes.observe(part);
    } else {
      for (const name of ["start", "end", "left", "right"]) this.root.style.removeProperty("--k-" + name);
    }
  }

  // What stands before the tabs in their own bar: the cat.
  before() {
    const all = [...this.tabs.parentNode.children];
    return all.slice(0, all.indexOf(this.tabs));
  }

  measure() {
    if (!this.root.hasAttribute("kneko-line")) return;
    const box = part => part.getBoundingClientRect();
    const set = (name, size) => {
      const text = Math.ceil(size) + "px";
      const style = this.root.style;
      if (style.getPropertyValue("--k-" + name) !== text) style.setProperty("--k-" + name, text);
    };
    const start = Math.max(0, ...this.before().map(part => box(part).right));
    set("start", start);
    set("end", this.controls ? box(this.controls).width : 0);
    const bar = box(this.bar);
    const room = box(this.room);
    set("left", room.left - bar.left + 4);
    set("right", bar.right - room.right);
  }

  name() {
    const { gBrowser } = this.win;
    const uri = gBrowser.currentURI;
    const web = uri.schemeIs("http") || uri.schemeIs("https");
    this.root.toggleAttribute("kneko-site", web);
    const home = WebExtensionPolicy.getByID(HOME)?.getURL("") ?? "";
    this.root.toggleAttribute("kneko-home", home !== "" && uri.spec.startsWith(home));
    if (!web) return;
    // The same form of the name that Firefox shows, which protects against look-alike letters.
    this.site.firstChild.textContent = uri.displayHost.replace(/^www\./, "");
    const title = gBrowser.selectedBrowser.contentTitle;
    this.site.lastChild.textContent = title && !title.includes("://") ? title : "";
  }

  handleEvent(event) {
    if (event.type === "focus") this.tabs.arrowScrollbox.ensureElementIsVisible(this.win.gBrowser.selectedTab, true);
    else if (event.type === "TabSelect" || event.target === this.win.gBrowser.selectedTab) this.name();
  }
}

function add(win) {
  if (lines.has(win) || win.document.documentElement.getAttribute("windowtype") !== "navigator:browser") return;
  try {
    lines.set(win, new Line(win));
    win.addEventListener("unload", () => lines.delete(win), { once: true });
  } catch (e) {
    console.error(e);
  }
}

const watcher = {
  observe(subject, topic) {
    if (topic === "nsPref:changed") for (const line of lines.values()) line.update();
    else add(subject);
  },
};

export const OneLine = {
  start() {
    if (running) return;
    running = true;
    Services.prefs.addObserver(SETTING, watcher);
    Services.obs.addObserver(watcher, "browser-window-before-show");
    Services.obs.addObserver(watcher, "browser-delayed-startup-finished");
    for (const win of Services.wm.getEnumerator("navigator:browser")) add(win);
  },
};
