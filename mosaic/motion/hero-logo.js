/* Home hero logo: cuts the tile sprite into its 16 tiles, flies them in once, ripples them every 9 s while on screen,
   and tilts the logo a little under the pointer (styles.css: .hero-logo). */
(function () {
  "use strict";
  var el = document.querySelector(".hero-logo"); if (!el) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
    var i = document.createElement("i"), k = r * 4 + c, a = (k * 2.399) % 6.283;
    i.style.cssText = "--bx:" + (c * 33.333) + "%;--by:" + (r * 33.333) + "%;--ox:" + (Math.cos(a) * 60).toFixed(0) + "px;--oy:" + (Math.sin(a) * 60 + 20).toFixed(0) +
      "px;--or:" + ((k % 2 ? 1 : -1) * (8 + k % 5 * 4)) + "deg;--d:" + (k * 45 + (k % 3) * 30) + ";--w:" + (r + c);
    el.appendChild(i);
  }
  el.classList.add("tiled");
  requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("in"); }); });
  if (reduced) return;
  new IntersectionObserver(function (es) { el.classList.toggle("live", es[0].isIntersecting); }, { threshold: 0.3 }).observe(el);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    el.addEventListener("pointermove", function (e) {
      var b = el.getBoundingClientRect();
      el.style.setProperty("--lx", ((0.5 - (e.clientY - b.top) / b.height) * 14).toFixed(1) + "deg");
      el.style.setProperty("--ly", (((e.clientX - b.left) / b.width - 0.5) * 14).toFixed(1) + "deg");
    });
    el.addEventListener("pointerleave", function () { el.style.setProperty("--lx", "0deg"); el.style.setProperty("--ly", "0deg"); });
  }
})();
