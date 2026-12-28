// Runs inside Firefox itself, so it stays small: it reads, and starts the Memory
// Saver (sleep/) and the notes (notes/).
// Only our own page can call it.
"use strict";

/* globals ExtensionAPI, ExtensionCommon, ChromeUtils, Services, PathUtils, IOUtils */

ChromeUtils.defineESModuleGetters(this, {
  Notes: "resource://kneko-newtab/notes/notes.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  Sleep: "resource://kneko-newtab/sleep/sleep.sys.mjs",
});

const MAX_ICON = 150 * 1024;
// The same limits as src/looks.rs of Kneko Light.
const SLOTS = [1, 2, 3];
const MAX_PICTURE = 1024 * 1024;
const MAX_DESCRIPTION = 4 * 1024;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

async function savedIcon(address) {
  let uri;
  try {
    uri = Services.io.newURI(address);
  } catch (e) {
    return null;
  }
  if (!uri.schemeIs("http") && !uri.schemeIs("https")) return null;
  // The page itself, or else the front page of its site.
  for (const page of [uri, Services.io.newURI(uri.prePath + "/")]) {
    try {
      const icon = await PlacesUtils.favicons.getFaviconForPage(page, 64);
      const data = icon?.dataURI?.spec;
      if (data && data.length <= MAX_ICON) return data;
    } catch (e) {
      // No icon saved for it.
    }
  }
  return null;
}

function isValid(look) {
  const whole = n => Number.isInteger(n) && n >= 0;
  if (!look || !whole(look.size) || look.size < 16 || look.size > 256) return false;
  if (!Array.isArray(look.patch) || look.patch.length !== 4 || !look.patch.every(whole)) return false;
  const [x, y, w, h] = look.patch;
  return w > 0 && h > 0 && x + w <= look.size && y + h <= look.size &&
    Array.isArray(look.center) && look.center.length === 2 && look.center.every(c => c >= 0 && c <= 1);
}

// The person's own picture in this place, else the one that comes with Kneko.
async function lookAt(slot) {
  const kneko = PathUtils.join(Services.dirsvc.get("GreD", Ci.nsIFile).path, "kneko", "newtab");
  return (await readLook(PathUtils.profileDir, slot)) ?? readLook(kneko, slot);
}

async function readLook(folder, slot) {
  const file = PathUtils.join(folder, "looks", String(slot));
  try {
    if ((await IOUtils.stat(file + ".json")).size > MAX_DESCRIPTION) return null;
    if ((await IOUtils.stat(file + ".png")).size > MAX_PICTURE) return null;
    const look = await IOUtils.readJSON(file + ".json");
    const bytes = await IOUtils.read(file + ".png");
    if (!isValid(look) || !PNG.every((b, i) => bytes[i] === b)) return null;
    return {
      id: "own" + slot,
      name: String(look.name || "").trim().slice(0, 24),
      size: look.size,
      patch: look.patch,
      center: look.center,
      backdrop: look.backdrop === "meadow" ? "meadow" : "plain",
      picture: bytes.buffer,
    };
  } catch (e) {
    return null; // no picture in this place
  }
}

this.kneko = class extends ExtensionAPI {
  onStartup() {
    Sleep.start();
    Notes.start();
  }

  onShutdown(isAppShutdown) {
    if (isAppShutdown) return;
    Sleep.stop();
    Notes.stop();

  }

  getAPI(context) {
    return {
      kneko: {
        icons: urls => Promise.all(urls.map(savedIcon)),
        looks: async () => (await Promise.all(SLOTS.map(lookAt))).filter(Boolean),
        sleep: async () => Sleep.state(),
        setSleep: async minutes => {
          Sleep.setMinutes(minutes);
          return Sleep.state();
        },
        sleepNow: async () => {
          await Sleep.now();
          return Sleep.state();
        },
        saveNote: (tabId, texts) => {
          const tab = context.extension.tabManager.get(tabId);
          return Notes.save(tab.browser, texts);
        },
        onPointer: new ExtensionCommon.EventManager({
          context,
          name: "kneko.onPointer",
          register: fire => {
            const page = context.xulBrowser;
            const win = page?.ownerDocument.defaultView;
            if (!win) return () => {};
            let last = null;
            let waiting = false;
            const onMove = e => {
              // Over the page, the page sees the mouse itself.
              if (e.target === page || win.gBrowser?.selectedBrowser !== page) return;
              last = [e.clientX, e.clientY];
              if (waiting) return;
              waiting = true;
              win.requestAnimationFrame(() => {
                waiting = false;
                if (!page.isConnected) return;
                const area = page.getBoundingClientRect();
                const zoom = page.fullZoom || 1;
                fire.async((last[0] - area.left) / zoom, (last[1] - area.top) / zoom).catch(() => {});
              });
            };
            win.addEventListener("mousemove", onMove, { capture: true, passive: true });
            return () => win.removeEventListener("mousemove", onMove, { capture: true });
          },
        }).api(),
      },
    };
  }
};