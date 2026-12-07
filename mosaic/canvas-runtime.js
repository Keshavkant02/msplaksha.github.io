/* Shared lifecycle for visible static-site canvas animations. */
(function (window, document) {
  "use strict";


  // One shared frame loop for every ambient canvas: 30 fps, paused by the site-wide motion toggle.
  var queue = new Map(), nextId = 1e6, loopId = 0, last = 0, paused = false, FRAME_MS = 1000 / 30;
  var lastTick = 0, slowFrames = 0, tooSlow = false, ready = false;

  function tick(now) {
    loopId = 0;
    if (!ready || paused || tooSlow || !queue.size) { lastTick = 0; return; }
    if (now - last < FRAME_MS - 2) { loopId = window.requestAnimationFrame(tick); return; }
    // A device that can't paint a frame in ~90 ms for about a second can't animate smoothly:
    // hold the current frames still instead of blocking the main thread. Gaps over 1 s are tab switches or restarts.
    var gap = lastTick ? now - lastTick : 0;
    if (gap > 90 && gap < 1000) slowFrames++; else if (gap) slowFrames = Math.max(0, slowFrames - 1);
    lastTick = now;
    if (slowFrames >= 10) { tooSlow = true; lastTick = 0; return; }
    last = now;
    var callbacks = Array.from(queue.values());
    queue.clear();
    callbacks.forEach(function (cb) {
      try { cb(now); } catch (err) { setTimeout(function () { throw err; }); }
    });
    if (queue.size && !loopId) loopId = window.requestAnimationFrame(tick);
  }

  function raf(cb) {
    var id = nextId++;
    queue.set(id, cb);
    if (!loopId && ready && !paused && !tooSlow) loopId = window.requestAnimationFrame(tick);
    return id;
  }

  function caf(id) {
    if (!queue.delete(id)) window.cancelAnimationFrame(id);
  }

  function setPaused(value) {
    paused = !!value;
    if (!paused) { tooSlow = false; slowFrames = 0; lastTick = 0; }
    if (ready && !paused && queue.size && !loopId) loopId = window.requestAnimationFrame(tick);
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }


  // Start canvases one per task so a screenful of them never becomes one long task.
  var startQueue = [], draining = false;
  function drain() {
    var canvas = startQueue.shift();
    if (canvas && canvas._mosaicRunning) canvas._mosaicAnimation(canvas);
    if (startQueue.length) setTimeout(drain, 0); else draining = false;
  }
  function startSoon(canvas) {
    startQueue.push(canvas);
    if (!draining) { draining = true; setTimeout(drain, 0); }
  }

  function mountAll(selector, animations, tint) {
    var canvases = document.querySelectorAll(selector);
    var reduced = prefersReducedMotion();
    var observer = (!reduced && "IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var canvas = entry.target;
        if (entry.isIntersecting) {
          if (!canvas._mosaicRunning) {
            canvas._mosaicRunning = true;
            startSoon(canvas);
          }
        } else if (canvas._mosaicRunning) {
          canvas._mosaicRunning = false;
          if (canvas._stop) canvas._stop();
        }
      });
    }, { threshold: 0.01 }) : null;

    canvases.forEach(function (canvas) {
      var animation = animations[canvas.dataset.anim];
      if (!animation || canvas._mosaicMounted) return;
      canvas._mosaicMounted = true;
      canvas._mosaicAnimation = animation;
      if (tint) tint(canvas.getContext("2d"));
      if (reduced) {
        animation(canvas);
        if (canvas._stop) canvas._stop();
      } else if (observer) {
        observer.observe(canvas);
      } else {
        canvas._mosaicRunning = true;
        animation(canvas);
      }
    });
  }

  function mount(options) {
    if (!options || !options.canvas || options.canvas._mosaicMounted) return;
    var canvas = options.canvas;
    var reduced = prefersReducedMotion();
    canvas._mosaicMounted = true;
    if (options.fit) options.fit();
    if (reduced || !("IntersectionObserver" in window)) {
      options.start();
      return;
    }
    var running = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !running) {
          running = true;
          options.start();
        } else if (!entry.isIntersecting && running) {
          running = false;
          options.stop();
        }
      });
    }, { threshold: 0.01 });
    observer.observe(canvas);
  }

  // Every canvas draws its first frame at once; motion waits until the page has loaded and the browser is idle.
  function becomeReady() {
    ready = true;
    if (!paused && queue.size && !loopId) loopId = window.requestAnimationFrame(tick);
  }
  function afterLoad() {
    if (window.requestIdleCallback) window.requestIdleCallback(becomeReady, { timeout: 2000 });
    else setTimeout(becomeReady, 1000);
  }
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });

  window.MosaicCanvasRuntime = { mountAll: mountAll, mount: mount, raf: raf, caf: caf, setPaused: setPaused };
  setPaused(document.documentElement.getAttribute("data-motion") === "paused");
})(window, document);
