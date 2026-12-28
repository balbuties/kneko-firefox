// Puts our style sheets over Firefox's own window. The setting kneko.window.look turns the colours and
// the ears off; line.css does nothing by itself (line.sys.mjs).
const SHEETS = { "resource://kneko-newtab/window/look.css": "kneko.window.look", "resource://kneko-newtab/window/line.css": null };
let running = false;

function apply() {
  const sheets = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
  for (const [address, setting] of Object.entries(SHEETS)) {
    const uri = Services.io.newURI(address);
    const wanted = !setting || Services.prefs.getBoolPref(setting, true);
    const there = sheets.sheetRegistered(uri, sheets.USER_SHEET);
    if (wanted && !there) sheets.loadAndRegisterSheet(uri, sheets.USER_SHEET);
    if (!wanted && there) sheets.unregisterSheet(uri, sheets.USER_SHEET);
  }
}

export const WindowLook = {
  start() {
    if (running) return;
    running = true;
    Services.prefs.addObserver("kneko.window.look", apply);
    apply();
  },
};
