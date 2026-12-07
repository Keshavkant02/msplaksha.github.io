/* Shared theme interface for the static MOSAIC pages. */
(function () {
  "use strict";

  function initThemeControl() {
    var toggle = document.getElementById("theme-toggle");
    if (!toggle || toggle.dataset.themeReady === "true") return;

    var root = document.documentElement;
    toggle.dataset.themeReady = "true";

    function syncState() {
      toggle.setAttribute("aria-pressed", root.getAttribute("data-theme") === "light" ? "true" : "false");
    }

    toggle.addEventListener("click", function () {
      var nextIsLight = root.getAttribute("data-theme") !== "light";
      if (nextIsLight) root.setAttribute("data-theme", "light");
      else root.removeAttribute("data-theme");
      try { localStorage.setItem("theme", nextIsLight ? "light" : "dark"); } catch (e) {}
      syncState();
    });

    syncState();
  }


  function syncChrome() { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.getAttribute("data-theme") === "light" ? "#f4f7f9" : "#14161c"; }
  function initAll() { initThemeControl(); syncChrome(); new MutationObserver(syncChrome).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
