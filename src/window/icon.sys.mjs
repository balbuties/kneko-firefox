// The black cat as the icon of every window, in the title and on the taskbar (Windows only; other
// systems take it from the program's own entry).
const BROWSER = "navigator:browser";
const SIZES = [48, 128]; // title, taskbar
let icons = null;
let running = false;

async function read(size) {
  const answer = await fetch(`resource://kneko-newtab/icons/${size}.png`);
  const tools = Cc["@mozilla.org/image/tools;1"].getService(Ci.imgITools);
  return tools.decodeImageFromArrayBuffer(await answer.arrayBuffer(), "image/png");
}

async function dress(win) {
  try {
    icons ??= Promise.all(SIZES.map(read));
    const [small, big] = await icons;
    if (win.closed) return;
    Cc["@mozilla.org/windows-ui-utils;1"].getService(Ci.nsIWindowsUIUtils).setWindowIcon(win, small, big);
  } catch (e) {
    console.error(e);
  }
}

const watcher = {
  observe(win) {
    if (win.document.documentElement.getAttribute("windowtype") === BROWSER) dress(win);
  },
};

export const WindowIcon = {
  start() {
    if (running || Services.appinfo.OS !== "WINNT") return;
    running = true;
    Services.obs.addObserver(watcher, "browser-delayed-startup-finished");
    for (const win of Services.wm.getEnumerator(BROWSER)) dress(win);
  },
};
