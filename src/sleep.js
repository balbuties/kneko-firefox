// The part "Memory Saver" of the Customize panel. It exists only in Firefox: Kneko Light has it in Settings.
(function () {
  "use strict";
  var MB = window.MB;
  var CHOICES = [5, 15, 30, 60, 0];
  var box = null;

  function label(minutes) {
    return minutes === 0 ? MB.t("sleep.never") : minutes === 60 ? MB.t("sleep.hour") : MB.t("sleep.minutes", { n: minutes });
  }

  function build(panel) {
    box = document.createElement("section");
    box.className = "ntp-drawer-sec";
    box.id = "ntp-sleep";
    box.innerHTML =
      '<div class="ntp-drawer-label" id="ntp-sleep-label" data-i18n="sleep.after"></div>' +
      '<div class="ntp-seg" role="radiogroup" aria-labelledby="ntp-sleep-label">' +
      CHOICES.map(function (m) { return '<label><input type="radio" name="ntp-sleep" value="' + m + '"><span></span></label>'; }).join("") +
      "</div>" +
      '<span class="ntp-toggle-hint" data-i18n="sleep.hint"></span>' +
      '<div class="ntp-range-head"><span class="ntp-toggle-hint" id="ntp-sleep-count" role="status"></span>' +
      '<button id="ntp-sleep-now" class="drawer-btn" type="button" data-i18n="sleep.now"></button></div>';
    box.querySelectorAll("label").forEach(function (l) {
      l.lastChild.textContent = label(Number(l.firstChild.value));
      l.firstChild.addEventListener("change", function () { browser.kneko.setSleep(Number(l.firstChild.value)).then(show); });
    });
    box.querySelector("button").addEventListener("click", function (e) {
      var button = e.currentTarget;
      button.disabled = true;
      browser.kneko.sleepNow().then(show).finally(function () { button.disabled = false; });
    });
    MB.applyI18n(box);
    panel.querySelector(".ntp-drawer-body").appendChild(box);
  }

  function show(state) {
    box.querySelector("#ntp-sleep-count").textContent = MB.t("sleep.count", { awake: state.awake, asleep: state.asleep });
    box.querySelectorAll("input").forEach(function (i) { i.checked = Number(i.value) === state.minutes; });
  }

  // ntp.js makes the panel when it is opened for the first time, by a click or a right click.
  function refresh(event) {
    requestAnimationFrame(function () {
      var panel = document.getElementById("ntp-drawer");
      if (!panel || panel.hidden || document.hidden) return;
      if (!box) build(panel);
      else if (event.target.closest && event.target.closest("#ntp-drawer")) return;
      browser.kneko.sleep().then(show);
    });
  }
  ["click", "contextmenu", "visibilitychange"].forEach(function (name) { document.addEventListener(name, refresh, true); });
})();
