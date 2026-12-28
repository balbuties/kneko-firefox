// Before the page is drawn: its language, and the colour it had last time.
(function () {
  "use strict";
  var language = navigator.language || "en";
  var known = Object.keys(window.KNEKO_TEXTS);
  var pick = known.indexOf(language) >= 0 ? language
    : known.filter(function (l) { return l.split("-")[0] === language.split("-")[0]; })[0] || "en";
  window.MB_I18N = window.KNEKO_TEXTS[pick];
  window.MB_META = { language: pick, appName: "Kneko" };
  window.KNEKO_TEXTS = null;
  var color = localStorage.getItem("color");
  if (color) document.documentElement.style.backgroundColor = color;
})();