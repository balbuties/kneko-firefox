// Takes the place of the Rust side of Kneko Light: the page (ntp.js, scene.js) is the same in both
// browsers and talks through MB.send; here Firefox answers.
(function () {
  "use strict";

  var MB = window.MB;
  var MAX_PICTURE_SIDE = 1920;
  var DEFAULT_LINKS = [
    { title: "Wikipedia", url: "https://www.wikipedia.org/", mark: "wikipedia" },
    { title: "GitHub", url: "https://github.com/", mark: "github" },
    { title: "YouTube", url: "https://www.youtube.com/", mark: "youtube" },
    { title: "Hacker News", url: "https://news.ycombinator.com/", mark: "hackernews" },
  ];
  var KEYS = ["prefs", "notes", "links", "wallpaper"];
  var MAX_MARKS = 8;

  var saved = {};
  var looks = [];
  var marks = [];
  var icons = new Map();
  var dark = matchMedia("(prefers-color-scheme: dark)");
  var stale = false;
  var timer = 0;

  function isWeb(url) { return /^https?:\/\//i.test(url || ""); }

  function applyTheme() {
    MB.applyAppearance({ theme: dark.matches ? "default-dark" : "clean-light", accentColor: "#ff6b8b" });
  }

  // The bookmarks toolbar first, then "Other bookmarks", without folders and without the
  // "Getting Started" link that Firefox puts there by itself.
  async function readMarks() {
    var lists = await Promise.all(["toolbar_____", "unfiled_____"].map(function (id) {
      return browser.bookmarks.getChildren(id).catch(function () { return []; });
    }));
    marks = lists.flat().filter(function (b) {
      return b.type !== "folder" && isWeb(b.url) && !/^https:\/\/www\.(mozilla|firefox)\.(org|com)\/([a-zA-Z-]+\/)?(firefox\/)?(central|\?utm_medium=firefox-desktop&utm_source=bookmarks-toolbar)/.test(b.url);
    }).slice(0, MAX_MARKS).map(function (b) { return { title: b.title, url: b.url }; });
  }

  function quickLinks() { return Array.isArray(saved.links) ? saved.links : DEFAULT_LINKS; }

  async function readIcons() {
    var wanted = marks.concat(quickLinks()).map(function (l) { return l.url; })
      .filter(function (url) { return isWeb(url) && !icons.has(url); }).slice(0, 40);
    if (!wanted.length) return;
    var found = await browser.kneko.icons(wanted);
    wanted.forEach(function (url, i) { icons.set(url, found[i]); });
  }

  function withIcon(link) {
    var own = DEFAULT_LINKS.filter(function (d) { return d.url === link.url; })[0];
    return { title: link.title, url: link.url, favicon: own ? "/ql/" + own.mark + ".svg" : icons.get(link.url) || null };
  }

  function render() {
    var prefs = Object.assign({}, saved.prefs, { hasWallpaper: !!saved.wallpaper });
    window.mbNtp.render({
      isPrivate: false,
      prefs: prefs,
      wallpaperUrl: saved.wallpaper || null,
      notes: saved.notes || "",
      quickLinks: quickLinks().map(withIcon),
      bookmarks: marks.map(withIcon),
      looks: looks,
    }, "page", "");
    // The next page starts in this colour instead of a white flash.
    var color = getComputedStyle(document.getElementById("ntp")).backgroundColor;
    if (localStorage.getItem("color") !== color) localStorage.setItem("color", color);
  }

  function save(change) {
    Object.assign(saved, change);
    browser.storage.local.set(change).catch(console.error);
  }

  // Bookmarks changed: once after the last change, and only when somebody looks.
  function marksChanged() {
    if (document.hidden) {
      stale = true;
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(async function () {
      icons.clear();
      await readMarks();
      await readIcons();
      render();
    }, 150);
  }

  function setWallpaper(dataUrl) {
    var picture = new Image();
    picture.onload = function () {
      var part = Math.min(1, MAX_PICTURE_SIDE / Math.max(picture.naturalWidth, picture.naturalHeight));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(picture.naturalWidth * part);
      canvas.height = Math.round(picture.naturalHeight * part);
      canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
      save({
        wallpaper: canvas.toDataURL("image/jpeg", 0.85),
        prefs: Object.assign({}, saved.prefs, { backgroundMode: "image" }),
      });
      render();
    };
    picture.src = dataUrl;
  }

  function looksLikeAddress(text) {
    return /^https?:\/\/\S+$/i.test(text) || /^localhost(:\d+)?(\/\S*)?$/i.test(text) ||
      /^[^\s\/?#@:]+\.[^\s\/?#.@:\d][^\s\/?#.@:]+(:\d+)?([\/?#]\S*)?$/.test(text) ||
      /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/\S*)?$/.test(text);
  }

  var ANSWERS = {
    navigate: function (m) {
      var text = m.input.trim();
      // Firefox tries https first by itself.
      if (looksLikeAddress(text)) location.href = isWeb(text) ? text : "http://" + text;
      else browser.search.query({ text: text, disposition: "CURRENT_TAB" });
    },
    newTab: function (m) { if (isWeb(m.url)) browser.tabs.create({ url: m.url, active: false }); },
    saveNewTabPrefs: function (m) { save({ prefs: m.prefs }); },
    saveNotes: function (m) { save({ notes: m.text }); },
    saveQuickLinks: async function (m) {
      save({ links: m.links.map(function (l) { return { title: l.title || MB.hostOf(address(l.url)), url: address(l.url) }; }) });
      await readIcons();
      render();
    },
    setNewTabWallpaper: function (m) { setWallpaper(m.dataUrl); },
    clearNewTabWallpaper: function () {
      save({ wallpaper: null, prefs: Object.assign({}, saved.prefs, { backgroundMode: "solid" }) });
      render();
    },
    newTabContextMenu: function () { window.mbNtp.openCustomize(); },
  };

  function address(text) { return isWeb(text) ? text : "https://" + text; }

  MB.send = function (message) {
    var answer = ANSWERS[message.cmd];
    if (answer) answer(message);
  };

  // Her eyes also follow the mouse over the toolbars, but only while this page is on the screen.
  function onToolbar(x, y) {
    window.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y }));
  }

  function watchToolbar() {
    browser.kneko.onPointer.removeListener(onToolbar);
    if (!document.hidden) browser.kneko.onPointer.addListener(onToolbar);
  }

  document.addEventListener("visibilitychange", function () {
    watchToolbar();
    if (!document.hidden && stale) {
      stale = false;
      marksChanged();
    }
  });

  document.addEventListener("DOMContentLoaded", async function () {
    applyTheme();
    MB.applyI18n();
    document.title = MB.t("newtab.title");
    var found = await Promise.all([
      browser.storage.local.get(KEYS),
      browser.kneko.looks().catch(function (e) { console.error(e); return []; }),
      readMarks(),
    ]);
    saved = found[0];
    looks = found[1].map(function (l) {
      return Object.assign({}, l, { picture: null, url: URL.createObjectURL(new Blob([l.picture], { type: "image/png" })) });
    });
    await readIcons().catch(console.error);
    render();
    watchToolbar();

    dark.addEventListener("change", function () { applyTheme(); render(); });
    ["onCreated", "onRemoved", "onChanged", "onMoved"].forEach(function (name) {
      browser.bookmarks[name].addListener(marksChanged);
    });
    // Another open new tab changed something.
    browser.storage.onChanged.addListener(function (changes) {
      var news = false;
      KEYS.forEach(function (key) {
        if (changes[key] && JSON.stringify(changes[key].newValue) !== JSON.stringify(saved[key])) {
          saved[key] = changes[key].newValue;
          news = true;
        }
      });
      if (news) render();
    });
  });
})();