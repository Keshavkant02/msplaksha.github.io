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

    // The page changes a frame or two after the click (the crossfade first takes a picture of it), so a quick second press
    // works from the theme the first one asked for (want), not from the page.
    var fades = 0, want = null;
    function apply() {
      if (want) root.setAttribute("data-theme", "light");
      else root.removeAttribute("data-theme");
      try { localStorage.setItem("theme", want ? "light" : "dark"); } catch (e) {}
      syncState();
    }
    toggle.addEventListener("click", function () {
      want = !(want !== null ? want : root.getAttribute("data-theme") === "light");
      // a 200 ms crossfade (styles.css, "r30") where view transitions exist; elsewhere, and under reduced motion, the colours swap at once.
      // Chrome ignores mouse clicks on the page during the fade, but a key press can start a second switch, which skips the first:
      // only the newest one takes the class off.
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { apply(); want = null; return; }
      var n = ++fades, done = function () { if (n === fades) { root.classList.remove("theme-vt"); want = null; } };
      root.classList.add("theme-vt");
      document.startViewTransition(apply).finished.then(done, done);
    });

    syncState();
  }


  function syncChrome() { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.getAttribute("data-theme") === "light" ? "#fbeee0" : "#14161c"; }
  function initAll() { initThemeControl(); syncChrome(); initLogo(); new MutationObserver(syncChrome).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); }

  // Breeze: on hover a gust crosses the tree logo and each leaf swings on its own stalk. It needs the logo split into parts
  // (media/logo/mosaic-tree-parts.svg, 34 KB gzipped), so only mouse users get it, fetched once the page is idle.
  function initLogo() {
    var tree = document.querySelector(".logo-tree");
    if (!tree || !window.fetch || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    var go = function () {
      fetch("media/logo/mosaic-tree-parts.svg").then(function (r) { return r.ok ? r.text() : ""; }).then(function (svg) {
        if (svg.indexOf("<svg") !== 0) return; tree.innerHTML = svg; tree.classList.add("has-parts");
      }).catch(function () {});
    };
    var idle = function () { if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else setTimeout(go, 1500); };
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
