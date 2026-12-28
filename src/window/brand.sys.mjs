// The browser's own name and cat in place of Firefox's: the name of a window, the menus, the icon of
// a tab without one, and "About". What the browser is made from stays written there.
const ID = "newtab@kneko.local";
const PICTURES = { icon16: 48, icon32: 48, icon48: 48, icon64: 128, icon128: 128, "about-logo": 128, "about-logo@2x": 128, "about-logo-private": 128, "about-logo-private@2x": 128, about: 128 };
let handle = null; // the pictures are ours as long as this lives

const ABOUT = {
  en: "Kneko is made from Firefox by Mozilla. It isn’t made, checked or supported by Mozilla.",
  pt: "O Kneko é feito a partir do Firefox, da Mozilla. Não é feito, verificado nem apoiado pela Mozilla.",
  fr: "Kneko est fait à partir de Firefox, de Mozilla. Il n’est ni créé, ni vérifié, ni soutenu par Mozilla.",
  ru: "Kneko сделан на основе Firefox от Mozilla. Mozilla не создаёт, не проверяет и не поддерживает его.",
};

function about(doc) {
  const text = doc.getElementById("communityDesc");
  if (!text) return;
  text.removeAttribute("data-l10n-id");
  text.textContent = ABOUT[Services.locale.appLocaleAsBCP47.split("-")[0]] ?? ABOUT.en;
  doc.getElementById("contributeDesc")?.remove();
  doc.getElementById("submit-feedback")?.remove();
}

export const Brand = {
  start() {
    if (handle) return;
    const base = Services.io.newURI("resource://kneko-newtab/chrome.manifest");
    const changes = Object.entries(PICTURES).map(([name, size]) => ["override", `chrome://branding/content/${name}.png`, `icons/${size}.png`]);
    changes.push(["override", "chrome://branding/content/about-logo.svg", "window/logo.svg"]);
    for (const name of ["about-wordmark", "firefox-wordmark"]) changes.push(["override", `chrome://branding/content/${name}.svg`, "window/wordmark.svg"]);
    handle = Cc["@mozilla.org/addons/addon-manager-startup;1"].getService(Ci.amIAddonManagerStartup).registerChrome(base, changes);
    L10nRegistry.getInstance().registerSources([
      new L10nFileSource(ID, "app", Services.locale.availableLocales, "resource://kneko-newtab/window/l10n/"),
    ]);
    Services.obs.addObserver(doc => {
      if (doc.documentURI === "chrome://browser/content/aboutDialog.xhtml") doc.defaultView.addEventListener("load", () => about(doc), { once: true });
    }, "chrome-document-interactive");
    // Old kinds of texts can't be replaced as a whole: each window gets the names from our file.
    Services.obs.addObserver(win => {
      const names = win.document.getElementById("bundle_brand");
      if (names) names.src = "resource://kneko-newtab/window/brand.properties";
    }, "browser-window-before-show");
  },
};
