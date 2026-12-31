/* The lab film card on the home page. The silent loop plays only while the card is on screen. The player (motion/film-player.js and .css)
   is fetched when the card comes near, and the film itself only when someone reaches for "Watch the film". */
(function () {
  "use strict";
  var card = document.querySelector(".a-film"); if (!card) return;
  var teaser = card.querySelector("video.teaser"), btn = card.querySelector(".play"), loading;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, seen = false, open = false;
  function loop() { if (!teaser || reduced) return; if (seen && !open) teaser.play().catch(function () {}); else teaser.pause(); }
  if (teaser && !reduced) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; loop(); }, { threshold: 0.4 }).observe(teaser);

  function player() {
    if (loading) return loading;
    loading = new Promise(function (ok, no) {
      var left = 2, css = document.createElement("link"), js = document.createElement("script"), v = btn.dataset.v ? "?v=" + btn.dataset.v : "";
      function done() { if (!--left) ok(window.MosaicFilm); }
      css.rel = "stylesheet"; css.href = "motion/film-player.css" + v; js.src = "motion/film-player.js" + v;
      css.onload = js.onload = done; css.onerror = js.onerror = function () { loading = null; no(); };
      document.head.append(css, js);
    });
    return loading;
  }
  var near = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return; near.disconnect();
    (window.requestIdleCallback || setTimeout)(function () { player().catch(function () {}); });
  }, { rootMargin: "200px" });
  near.observe(card);
  // reaching for the button starts the first few kilobytes, so the picture is there when the press lands
  ["pointerenter", "pointerdown", "focus"].forEach(function (t) { btn.addEventListener(t, function () { player().then(function (f) { f.prepare(btn.dataset.film); }, function () {}); }); });
  btn.addEventListener("click", function () {
    player().then(function (f) {
      open = true; loop();
      f.open(btn.dataset.film, function () { open = false; loop(); btn.focus({ preventScroll: true }); });
    }, function () { location.href = btn.dataset.film + "-720.h264.mp4"; });
  });
})();
