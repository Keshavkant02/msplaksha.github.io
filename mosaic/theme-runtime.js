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

    // The Back button can bring back a page as it was left, still wearing the old theme: put the saved choice on it.
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      var saved = null; try { saved = localStorage.getItem("theme"); } catch (err) {}
      if (saved === "light") root.setAttribute("data-theme", "light");
      else if (saved === "dark") root.removeAttribute("data-theme");
      syncState();
    });

    syncState();
  }


  function syncChrome() { var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.getAttribute("data-theme") === "light" ? "#fbeee0" : "#14161c"; }
  function initAll() { initThemeControl(); syncChrome(); initLogo(); new MutationObserver(syncChrome).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); }

  // The tree logo wears all six Indian seasons at once. Each time the mouse arrives, one gust crosses it and the whole tree
  // turns to the next season; while the mouse stays, the seasons keep turning without wind. Take the mouse away and the tree keeps
  // the season it is in, on every page of this visit, and goes on from there next time.
  // On a phone a tap is one gust and one season, and a resting finger keeps the seasons turning until it lifts. A tap also follows the
  // link: on another page the gust plays when the home page arrives; on the home page itself the page glides to its top.
  var FALLEN = [0, 0, 0, 0, 0.25, 0.7], HOLD = 1500;   // share of leaves on the ground, per season (also in build.py); time per season
  var YEAR = [null, 2, 3, 4, 5, 0, 1];                 // null = all six at once, then the rains and onwards
  function initLogo() {
    var tree = document.querySelector(".logo-tree"), link = tree && tree.closest("a"), at = 0, timer = 0, settle = 0;
    if (!link || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var parts = [].slice.call(tree.querySelectorAll(".lf, .bd"));
    function dress(season) {   // null = the whole year
      var buds = [];
      parts.forEach(function (p) {
        var leaf = p.classList.contains("lf"), n = +p.dataset.n;
        p.style.fill = "var(--t" + (season === null ? p.dataset.z : season) + (leaf ? "l" : "b") + n % 3 + ")";
        if (!leaf) return;
        var gone = season !== null && (n * 7) % 25 / 25 < FALLEN[season];
        if (!gone && p.classList.contains("gone")) buds.push(p);
        p.classList.toggle("gone", gone);
      });
      if (!buds.length) return;
      buds.forEach(function (p) { p.classList.add("bud"); }); tree.getBoundingClientRect();
      buds.forEach(function (p) { p.classList.remove("bud"); });
    }
    function turn() { at = (at + 1) % YEAR.length; tree.classList.add("in-year"); dress(YEAR[at]); save(at); timer = setTimeout(turn, HOLD); }
    function gust() {   // one breeze per visit; it always finishes, and coming straight back does not restart it
      if (tree.classList.contains("breeze")) return;
      tree.classList.add("breeze"); setTimeout(function () { tree.classList.remove("breeze"); }, 2000);
    }
    function save(v) { try { sessionStorage.setItem("mosaic-season", v); } catch (e) {} }
    function resume() { var v = 0; try { v = +sessionStorage.getItem("mosaic-season") || 0; } catch (e) {} if (v !== at && v in YEAR) dress(YEAR[at = v]); }
    link.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(timer); clearTimeout(settle); gust(); timer = setTimeout(turn, 120);   // a mouse only passing by changes nothing
    });
    link.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(timer); settle = setTimeout(function () { tree.classList.remove("in-year"); }, 1400);
    });
    var downAt = 0, home = /(^|\/)(index\.html)?$/.test(location.pathname);
    function lift(e) { if (e.pointerType === "mouse" || !downAt) return; clearTimeout(timer); clearTimeout(settle); settle = setTimeout(function () { tree.classList.remove("in-year"); }, 1400); }
    link.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      downAt = performance.now(); clearTimeout(timer); clearTimeout(settle); gust(); turn();
    });
    link.addEventListener("pointerup", lift); link.addEventListener("pointercancel", lift);
    link.addEventListener("contextmenu", function (e) { if (downAt) e.preventDefault(); });
    link.addEventListener("click", function (e) {
      if (!downAt) return; var held = performance.now() - downAt > 600; downAt = 0;
      if (held || home) e.preventDefault(); else try { sessionStorage.setItem("mosaic-gust", "1"); } catch (err) {}
      if (home && !held) window.scrollTo({ top: 0, behavior: "smooth" });
    });
    try { if (sessionStorage.getItem("mosaic-gust")) { sessionStorage.removeItem("mosaic-gust"); setTimeout(gust, 250); } } catch (e) {}
    resume(); window.addEventListener("pageshow", function (e) { if (e.persisted) resume(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll, { once: true });
  } else {
    initAll();
  }
})();
