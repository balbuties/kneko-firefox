// "Save page as note" in the menu of a page. Runs only when it is installed or clicked.
(function () {
  "use strict";
  var T = window.MB_I18N.notes;

  browser.runtime.onInstalled.addListener(async function () {
    await browser.menus.removeAll();
    browser.menus.create({ id: "note", title: T.save, contexts: ["page", "selection", "link", "image"] });
  });

  browser.menus.onClicked.addListener(function (info, tab) {
    browser.menus.update("note", { title: T.save }); // the language may have changed
    return browser.kneko.saveNote(tab.id, { saved: T.saved, nothing: T.nothing, failed: T.failed, show: T.show });
  });
})();
