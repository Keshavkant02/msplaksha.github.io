/* The film player: our own controls on the browser's own <video>, no library. Loaded by motion/film.js.
   Files, for data-film="media/lab-film": -1080.av1.mp4, -720.av1.mp4 (newer browsers, half the size), -1080.h264.mp4, -720.h264.mp4
   (everything else), .vtt (captions), -thumbs.webp (one small picture every 2 s, 9 to a row) and -poster.jpg. */
(function () {
  "use strict";
  // where each part of the film begins, in seconds; the blocks of the bar, the names in it and the phone's list all come from here
  var CHAPTERS = [[0, "Opening"], [6.8, "Meet Meera"], [19.1, "The lab"], [33.2, "A molecule"], [55.2, "A hormone"], [80.7, "A heart"], [96.7, "A family"], [114.2, "A population"], [129, "Back to people"], [139.6, "Our partners"]];
  var THUMB = { every: 2, cols: 9, w: 160, h: 90 }, SKIP = 10, HIDE = 2600;
  var dlg, p, v, ui = {}, base, codec, height = 0, choice = "auto", dur = 162.4, onclose, raf = 0, hideT = 0, spinT = 0, stallT = 0, flashT = 0, want = null, drag = null, resume = false, ready, tapT = 0, tapX = 0, tapped = false, touched = 0, hop = 0, saved = {};
  try { saved = JSON.parse(localStorage.getItem("mosaic-film") || "{}"); } catch (e) {}
  function save(k, x) { saved[k] = x; try { localStorage.setItem("mosaic-film", JSON.stringify(saved)); } catch (e) {} }
  var root = document.documentElement, stacked = matchMedia("(max-width: 760px) and (orientation: portrait)"), touch = matchMedia("(pointer: coarse)");
  function clock(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); }
  function part(t) { for (var i = CHAPTERS.length - 1; i > 0; i--) if (t >= CHAPTERS[i][0]) return i; return 0; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  var I = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; };
  var ten = '<text x="12" y="15.2">10</text>';
  var ICON = {
    play: I('<path class="f" d="M8 5.200v13.600l11-6.800z"/>'), pause: I('<path class="f" d="M7 5h3.600v14H7zM13.4 5H17v14h-3.600z"/>'), again: I('<path d="M5.5 12a6.5 6.5 0 1 0 2.2-4.900M5 4.500v4h4"/>'),
    back: I('<path d="M8 4.6A9 9 0 1 1 3 12.8M11.2 1.6L7.8 4.7l3.4 3.2"/>' + ten), fwd: I('<path d="M16 4.6A9 9 0 1 0 21 12.8M12.8 1.6l3.4 3.1-3.4 3.2"/>' + ten),
    vol: I('<path class="f" d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500z"/><path class="w" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.500a7.8 7.8 0 0 1 0 11"/><path class="m" d="M15.5 9.500l5 5M20.5 9.500l-5 5"/>'),
    cc: I('<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M10.5 10.600a2 2 0 1 0 0 2.800M17 10.600a2 2 0 1 0 0 2.8"/>'),
    set: I('<path d="M4 8h9M17.5 8H20M4 16h2.500M11 16h9"/><circle cx="15.2" cy="8" r="2.2"/><circle cx="8.7" cy="16" r="2.2"/>'),
    pip: I('<path d="M20.5 11V7A1.5 1.5 0 0 0 19 5.500H5A1.5 1.5 0 0 0 3.5 7v9A1.5 1.5 0 0 0 5 17.500h5"/><rect class="f" x="13" y="13" width="8" height="6" rx="1.2"/>'),
    full: I('<path class="o" d="M4 9V4.500h4.500M15.5 4.500H20V9M20 15v4.500h-4.500M8.5 19.500H4V15"/><path class="i" d="M8.5 4.500V9H4M20 9h-4.500V4.500M15.5 19.500V15H20M4 15h4.500v4.5"/>'),
    x: I('<path d="M6 6l12 12M18 6L6 18"/>')
  };
  function btn(k, icon, label, key) { return '<button type="button" class="fp-b fp-' + k + '" data-do="' + k + '" aria-label="' + label + '" title="' + label + (key ? " (" + key + ")" : "") + '">' + icon + "</button>"; }
  function radios(name, items, on) { return items.map(function (x) { return '<label><input type="radio" name="fp-' + name + '" value="' + x[0] + '"' + (x[0] === on ? " checked" : "") + "><span>" + x[1] + "</span></label>"; }).join(""); }

  function build() {
    dlg = document.createElement("dialog"); dlg.className = "film-dialog"; dlg.setAttribute("closedby", "any"); dlg.setAttribute("aria-label", "The MOSAIC Lab film");
    dlg.innerHTML = '<div class="fp" data-ui="on"><div class="fp-stage"><video playsinline preload="metadata" width="1920" height="1080" poster="' + base + '-poster.jpg"><track kind="captions" srclang="en" label="English" src="' + base + '.vtt"></video><canvas class="fp-hold" hidden></canvas>' +
      '<div class="fp-cc"><span></span></div><div class="fp-flash" aria-hidden="true"></div><div class="fp-spin" aria-hidden="true"></div><p class="fp-err" role="alert" hidden></p></div><div class="fp-shade"></div>' + btn("x", ICON.x, "Close the film", "Esc") +
      '<div class="fp-bar"><div class="fp-seek"><div class="fp-tip" aria-hidden="true"><i></i><b></b><span></span></div><div class="fp-segs" aria-hidden="true">' + CHAPTERS.map(function () { return "<i><u></u><b></b></i>"; }).join("") + '</div><span class="fp-knob" aria-hidden="true"></span><input type="range" min="0" max="' + dur + '" step="0.1" value="0" aria-label="Place in the film"></div>' +
      '<div class="fp-row">' + btn("back", ICON.back, "Back 10 seconds", "J") + btn("play", ICON.play, "Play", "K") + btn("fwd", ICON.fwd, "Forward 10 seconds", "L") +
      '<div class="fp-sound">' + btn("mute", ICON.vol, "Mute", "M") + '<input type="range" min="0" max="1" step="0.05" aria-label="Volume"></div><span class="fp-time"><time>0:00</time> / <span>' + clock(dur) + '</span></span><span class="fp-now"></span><span class="fp-gap"></span>' +
      btn("cc", ICON.cc, "Captions", "C") + btn("set", ICON.set, "Speed and quality") + btn("pip", ICON.pip, "Small window", "I") + btn("full", ICON.full, "Full screen", "F") + "</div>" +
      '<div class="fp-menu" hidden><fieldset><legend>Speed</legend>' + radios("rate", [["0.75", "0.75"], ["1", "Normal"], ["1.25", "1.25"], ["1.5", "1.5"], ["2", "2"]], "1") + "</fieldset><fieldset><legend>Quality</legend>" + radios("q", [["auto", "Auto"], ["1080", "1080p HD"], ["720", "720p"]], "auto") + "</fieldset></div></div>" +
      '<ol class="fp-list" aria-label="Parts of the film">' + CHAPTERS.map(function (c, i) { return '<li><button type="button" data-go="' + c[0] + '"><span>' + c[1] + "</span><time>" + clock(c[0]) + "</time></button></li>"; }).join("") + "</ol></div>";
    document.body.append(dlg);
    p = dlg.firstChild; v = p.querySelector("video");
    ["hold", "cc", "flash", "spin", "err", "seek", "tip", "knob", "sound", "now", "menu", "list", "bar", "stage"].forEach(function (k) { ui[k] = p.querySelector(".fp-" + k); });
    ["play", "mute", "set", "pip", "full"].forEach(function (k) { ui[k + "B"] = p.querySelector('[data-do="' + k + '"]'); }); ui.ccB = p.querySelector('[data-do="cc"]');
    ui.range = ui.seek.querySelector("input"); ui.vol = ui.sound.querySelector("input"); ui.time = p.querySelector(".fp-time time"); ui.len = p.querySelector(".fp-time span");
    ui.segs = [].slice.call(p.querySelectorAll(".fp-segs i")); ui.go = [].slice.call(ui.list.querySelectorAll("button")); layout();
    var W = v.volume; v.volume = 0.5; if (v.volume !== 0.5) ui.sound.hidden = true; v.volume = W; // iPhones keep volume to their own buttons
    if (typeof saved.vol === "number") v.volume = saved.vol; v.muted = !!saved.muted; sound();
    if (!document.pictureInPictureEnabled || !v.requestPictureInPicture) ui.pipB.hidden = true;
    if (!p.requestFullscreen && !p.webkitRequestFullscreen && !v.webkitEnterFullscreen) ui.fullB.hidden = true;
    captions(saved.cc !== false); wire();
  }
  function layout() {
    for (var i = 0; i < CHAPTERS.length; i++) ui.segs[i].style.flexGrow = (i + 1 < CHAPTERS.length ? CHAPTERS[i + 1][0] : dur) - CHAPTERS[i][0];
    ui.range.max = dur; ui.len.textContent = clock(dur);
  }

  // ---------- which file
  // AV1 where the device plays it smoothly (on phones: only with a chip for it, which spares the battery); H.264 plays everywhere.
  function pickCodec() {
    var mc = navigator.mediaCapabilities, type = 'video/mp4; codecs="av01.0.08M.08"';
    if (!mc || !mc.decodingInfo) return Promise.resolve("h264");
    return mc.decodingInfo({ type: "file", video: { contentType: type, width: 1920, height: 1080, bitrate: 700000, framerate: 30 } })
      .then(function (r) { return r.supported && r.smooth && (r.powerEfficient || !touch.matches) ? "av1" : "h264"; }, function () { return "h264"; });
  }
  function best() {
    // HD needs 0.9 Mbit/s as AV1 and 1.5 as H.264. The browser's guess of the line is rough, so only a clearly slower one starts at 720p; a stop while playing (below) does the rest.
    var c = navigator.connection || {}, slow = c.saveData || /2g/.test(c.effectiveType || "") || (c.downlink && c.downlink < (codec === "av1" ? 1 : 1.7));
    return slow || Math.max(screen.width, screen.height) * (devicePixelRatio || 1) < 1200 ? 720 : 1080;
  }
  function load(h, keep) {
    var t = v.currentTime, on = !v.paused && !v.ended, rate = v.playbackRate;
    if (keep && v.readyState > 1) { // the last picture stays up while the other file arrives, so changing quality never blinks
      ui.hold.width = v.videoWidth; ui.hold.height = v.videoHeight; ui.hold.getContext("2d").drawImage(v, 0, 0); ui.hold.hidden = false;
    }
    height = h; v.src = base + "-" + h + "." + codec + ".mp4"; v.defaultPlaybackRate = v.playbackRate = rate;
    if (keep) {
      if (want === null) want = t; // the bar keeps its place, and the film goes there as soon as the file opens
      v.addEventListener("loadedmetadata", function () { if (on) v.play().catch(function () {}); }, { once: true });
      v.addEventListener("seeked", function () { ui.hold.hidden = true; }, { once: true });
    }
    label();
  }
  function label() { var a = ui.menu.querySelector('[value="auto"] + span'); a.textContent = "Auto" + (choice === "auto" && height ? " (" + height + "p)" : ""); }

  // ---------- picture of the state
  var lastSec = -1, lastPart = -1, segAt = [], bufAt = [];
  function paint(t) {
    var x = 0, W = ui.width || 1, k = part(t), s = Math.floor(t);
    for (var i = 0; i < CHAPTERS.length; i++) {
      var a = CHAPTERS[i][0], b = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1][0] : dur, f = clamp((t - a) / (b - a), 0, 1);
      if (segAt[i] !== f) { segAt[i] = f; ui.segs[i].lastChild.style.transform = "scaleX(" + f + ")"; }
    }
    ui.knob.style.transform = "translateX(" + t / dur * W + "px)";
    if (s !== lastSec) { lastSec = s; ui.time.textContent = clock(t); if (!drag) ui.range.value = t; ui.range.setAttribute("aria-valuetext", clock(t) + " of " + clock(dur) + ", " + CHAPTERS[k][1]); }
    if (k !== lastPart) { lastPart = k; ui.now.textContent = CHAPTERS[k][1]; ui.go.forEach(function (b, i) { if (i === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
  }
  function buffered() {
    var end = 0; for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + .5) end = Math.max(end, v.buffered.end(i));
    for (i = 0; i < CHAPTERS.length; i++) { var a = CHAPTERS[i][0], b = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1][0] : dur, f = clamp((end - a) / (b - a), 0, 1); if (bufAt[i] !== f) { bufAt[i] = f; ui.segs[i].firstChild.style.transform = "scaleX(" + f + ")"; } }
  }
  function visible() { return p.dataset.ui === "on" || stacked.matches; }
  function tick() { raf = 0; if (drag === null) paint(want === null ? v.currentTime : want); if (!v.paused && visible() && dlg.open) raf = requestAnimationFrame(tick); }
  function run() { if (!raf) raf = requestAnimationFrame(tick); }
  function wake(ms) {
    if (p.dataset.ui !== "on") p.dataset.ui = "on"; clearTimeout(hideT); run();
    if (!v.paused) hideT = setTimeout(rest, typeof ms === "number" ? ms : ui.bar.querySelector(":focus-visible") ? 2 * HIDE : HIDE);
  }
  function rest() { if (v.paused || drag !== null || !ui.menu.hidden) return; p.dataset.ui = "off"; }
  function state() {
    var s = v.ended ? "again" : v.paused ? "play" : "pause", l = v.ended ? "Play again" : v.paused ? "Play" : "Pause";
    ui.playB.innerHTML = ICON[s]; ui.playB.setAttribute("aria-label", l); ui.playB.title = l + " (K)"; wake();
  }
  function flash(txt, side) {
    ui.flash.textContent = txt; ui.flash.dataset.side = side || "mid"; ui.flash.classList.add("on");
    clearTimeout(flashT); flashT = setTimeout(function () { ui.flash.classList.remove("on"); hop = 0; }, 650);
  }

  // ---------- actions
  function toggle() { if (v.paused || v.ended) v.play().catch(function () {}); else v.pause(); }
  // one jump at a time: while the browser is still finding a place, only the newest wish is kept
  function seek(t) { t = clamp(t, 0, dur - .05); want = t; paint(t); if (!v.seeking && v.readyState) v.currentTime = t; }
  function skip(s) { var from = want === null ? v.currentTime : want; if (hop && (hop > 0) !== (s > 0)) hop = 0; hop += s; seek(from + s); flash((hop > 0 ? "+" : "−") + Math.abs(hop) + " s", s > 0 ? "right" : "left"); wake(); }
  function sound() {
    var off = v.muted || !v.volume; ui.muteB.dataset.off = off; ui.muteB.setAttribute("aria-label", off ? "Sound on" : "Mute"); ui.vol.value = off ? 0 : v.volume; ui.vol.style.setProperty("--at", (off ? 0 : v.volume * 100) + "%");
  }
  function volume(x) { v.volume = clamp(x, 0, 1); v.muted = !v.volume; }
  function captions(on) { ui.ccOn = on; ui.ccB.setAttribute("aria-pressed", on); ui.cc.hidden = !on; }
  function cue() { var c = v.textTracks[0] && v.textTracks[0].activeCues; ui.cc.firstChild.textContent = c && c.length ? c[c.length - 1].text.replace(/<[^>]+>/g, "") : ""; }
  function menu(on) { ui.menu.hidden = !on; ui.setB.setAttribute("aria-expanded", on); wake(); }
  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function full() {
    if (isFull()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    var f = p.requestFullscreen || p.webkitRequestFullscreen;
    if (!f) return v.webkitEnterFullscreen(); // iPhone: its own full-screen player
    var r = f.call(p, { navigationUI: "hide" });
    if (r && r.then) r.then(function () { return touch.matches && screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape"); }).catch(function () {});
  }
  var DO = {
    x: function () { dlg.close(); }, play: toggle, back: function () { skip(-SKIP); }, fwd: function () { skip(SKIP); },
    mute: function () { v.muted = !v.muted; if (!v.muted && !v.volume) v.volume = .5; }, cc: function () { captions(!ui.ccOn); save("cc", ui.ccOn); }, set: function () { menu(ui.menu.hidden); }, full: full,
    pip: function () { if (document.pictureInPictureElement) document.exitPictureInPicture(); else v.requestPictureInPicture().catch(function () {}); }
  };
  function at(e) { var r = ui.range.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * dur; }
  function tip(t) {
    var n = Math.floor(t / THUMB.every), half = THUMB.w / 2 + 2, x = t / dur * ui.width; if (!ui.thumbs) { ui.thumbs = true; ui.tip.firstChild.style.backgroundImage = 'url("' + base + '-thumbs.webp")'; }
    ui.tip.firstChild.style.backgroundPosition = -(n % THUMB.cols) * THUMB.w + "px " + -Math.floor(n / THUMB.cols) * THUMB.h + "px";
    ui.tip.children[1].textContent = CHAPTERS[part(t)][1]; ui.tip.children[2].textContent = clock(t);
    ui.tip.style.transform = "translateX(" + (clamp(x, half, Math.max(half, ui.width - half)) - half) + "px)"; ui.tip.classList.add("on");
  }
  function inBuffer(t) { for (var i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= t && v.buffered.end(i) >= t) return true; return false; }

  function wire() {
    p.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { if (!ui.menu.hidden && !ui.menu.contains(e.target)) menu(false); return; }
      if (b.dataset.do) { if (b.dataset.do !== "set" && !ui.menu.hidden) menu(false); DO[b.dataset.do](); } else if (b.dataset.go) { seek(+b.dataset.go); if (v.paused) toggle(); }
      wake();
    });
    // the picture: a click plays or pauses; on a touch screen a tap shows the controls and a double tap on a side skips 10 s
    ui.stage.addEventListener("pointerup", function (e) {
      if (e.pointerType !== "touch") return; touched = e.timeStamp; if (!ui.menu.hidden) return;
      var r = ui.stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, side = x < .36 ? -1 : x > .64 ? 1 : 0;
      if (side && (hop || e.timeStamp - tapT < 300) && Math.abs(e.clientX - tapX) < 90) { if (tapped) { tapped = false; toggle(); } skip(side * SKIP); tapT = e.timeStamp; tapX = e.clientX; return; }
      tapT = e.timeStamp; tapX = e.clientX; tapped = stacked.matches && !isFull(); if (tapped) toggle(); else if (visible() && !v.paused) { clearTimeout(hideT); p.dataset.ui = "off"; } else wake();
    });
    ui.stage.addEventListener("click", function (e) { if (e.timeStamp - touched < 700 || !ui.menu.hidden) return; toggle(); });
    ui.stage.addEventListener("dblclick", function (e) { if (e.timeStamp - touched > 700 && !ui.fullB.hidden) full(); });
    p.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") wake(); }, { passive: true });
    p.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") wake(500); });
    p.addEventListener("focusin", function () { wake(); });
    // the bar
    ui.range.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch" || drag !== null) tip(at(e)); });
    ui.range.addEventListener("pointerleave", function () { if (drag === null) ui.tip.classList.remove("on"); });
    ui.range.addEventListener("input", function () {
      var t = +ui.range.value; if (drag === null) { resume = !v.paused; v.pause(); } drag = t; paint(t); tip(t);
      if (inBuffer(t) && !v.seeking) v.currentTime = t; // the picture follows the finger where the film is already here
    });
    function drop() { if (drag === null) return; var t = drag; drag = null; seek(t); if (resume) v.play().catch(function () {}); resume = false; if (!ui.range.matches(":hover") || touch.matches) ui.tip.classList.remove("on"); wake(); }
    ui.range.addEventListener("change", drop); ui.range.addEventListener("pointercancel", drop);
    ui.vol.addEventListener("input", function () { volume(+ui.vol.value); });
    ui.menu.addEventListener("change", function (e) {
      if (e.target.name === "fp-rate") v.defaultPlaybackRate = v.playbackRate = +e.target.value;
      else { choice = e.target.value; var h = choice === "auto" ? best() : +choice; if (h !== height) load(h, true); else label(); }
    });
    // the film
    v.addEventListener("loadedmetadata", function () { if (isFinite(v.duration) && Math.abs(v.duration - dur) > .05) { dur = v.duration; layout(); } if (want !== null && v.currentTime !== want) v.currentTime = want; });
    v.addEventListener("seeked", function () { if (want !== null && Math.abs(v.currentTime - want) > .06) v.currentTime = want; else want = null; if (!raf) run(); });
    ["play", "pause", "ended"].forEach(function (t) { v.addEventListener(t, state); });
    ["progress", "seeked", "timeupdate"].forEach(function (t) { v.addEventListener(t, buffered); });
    v.addEventListener("volumechange", function () { sound(); save("vol", v.volume); save("muted", v.muted); });
    v.addEventListener("waiting", function () {
      clearTimeout(spinT); spinT = setTimeout(function () { p.dataset.wait = ""; }, 250);
      // a stop in the middle of playing means the line is too slow for HD: Auto goes down to 720p by itself
      clearTimeout(stallT); if (choice === "auto" && height === 1080 && !v.seeking && v.currentTime > 1) stallT = setTimeout(function () { load(720, true); }, 1500);
    });
    ["playing", "canplay", "seeked", "pause"].forEach(function (t) { v.addEventListener(t, function () { if (t === "pause" || v.readyState > 2) { clearTimeout(spinT); clearTimeout(stallT); delete p.dataset.wait; } }); });
    v.addEventListener("error", function () {
      if (!v.error || !v.getAttribute("src")) return;
      if (codec === "av1") { codec = "h264"; var t = want === null ? v.currentTime : want; load(height || 720); want = t || null; if (dlg.open) v.play().catch(function () {}); return; }
      ui.err.textContent = "The film could not load. Check the connection, then close it and try again."; ui.err.hidden = false; delete p.dataset.wait;
    });
    var track = v.textTracks[0]; track.mode = "hidden"; track.addEventListener("cuechange", cue);
    v.addEventListener("webkitbeginfullscreen", function () { track.mode = ui.ccOn ? "showing" : "hidden"; }); v.addEventListener("webkitendfullscreen", function () { track.mode = "hidden"; });
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (t) { document.addEventListener(t, function () { p.toggleAttribute("data-full", isFull()); ui.fullB.setAttribute("aria-label", isFull() ? "Leave full screen" : "Full screen"); wake(); }); });
    // the small window keeps playing after the player closes, so the reader can go on with the page
    v.addEventListener("enterpictureinpicture", function () { dlg.close(); }); v.addEventListener("leavepictureinpicture", function () { if (!dlg.open) v.pause(); });
    new ResizeObserver(function () { ui.width = ui.range.clientWidth; segAt.length = 0; paint(want === null ? v.currentTime : want); }).observe(ui.range);

    dlg.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key.toLowerCase(), t = e.target, inMenu = ui.menu.contains(t);
      if (k === "escape") { if (!ui.menu.hidden) { e.preventDefault(); menu(false); ui.setB.focus(); } return; }
      if (inMenu && (k.indexOf("arrow") === 0 || k === " ")) return;
      if (t === ui.vol && k.indexOf("arrow") === 0) return;
      if ((k === " " || k === "enter") && t.closest("button")) return;
      if (k === " " || k === "k") toggle(); else if (k === "j") skip(-SKIP); else if (k === "l") skip(SKIP); else if (k === "arrowleft") skip(-5); else if (k === "arrowright") skip(5);
      else if (k === "arrowup" || k === "arrowdown") { volume((v.muted ? 0 : v.volume) + (k === "arrowup" ? .1 : -.1)); flash(Math.round(v.volume * 100) + "%"); }
      else if (k === "m") DO.mute(); else if (k === "c") DO.cc(); else if (k === "f") { if (!ui.fullB.hidden) full(); } else if (k === "i") { if (!ui.pipB.hidden) DO.pip(); }
      else if (k === "home") seek(0); else if (k === "end") seek(dur - 1); else if (k >= "0" && k <= "9" && k.length === 1) seek(dur * +k / 10); else return;
      e.preventDefault(); wake();
    });
    dlg.addEventListener("cancel", function (e) { if (!ui.menu.hidden) { e.preventDefault(); menu(false); } });
    dlg.addEventListener("close", function () {
      menu(false); clearTimeout(hideT); root.removeAttribute("data-film"); if (window.MosaicCanvasRuntime) MosaicCanvasRuntime.setPaused(root.getAttribute("data-motion") === "paused");
      if (isFull()) full(); if (document.pictureInPictureElement !== v) v.pause(); if (onclose) onclose();
    });
    // Safari has no closedby yet: close on a click on the backdrop
    if (!("closedBy" in HTMLDialogElement.prototype)) dlg.addEventListener("click", function (e) {
      if (e.target !== dlg) return; var r = dlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dlg.close();
    });
  }
  function keys() { // the buttons on a headset, a keyboard or the phone's lock screen
    var m = navigator.mediaSession; if (!m) return;
    m.metadata = new MediaMetadata({ title: "Five stories, five scales", artist: "MOSAIC Lab, Plaksha University", artwork: [{ src: base + "-poster.jpg", sizes: "1280x720", type: "image/jpeg" }] });
    [["play", function () { v.play(); }], ["pause", function () { v.pause(); }], ["seekbackward", function () { skip(-SKIP); }], ["seekforward", function () { skip(SKIP); }], ["previoustrack", function () { var k = part(v.currentTime); seek(CHAPTERS[v.currentTime - CHAPTERS[k][0] < 3 ? Math.max(0, k - 1) : k][0]); }], ["nexttrack", function () { seek((CHAPTERS[part(v.currentTime) + 1] || [dur - 1])[0]); }]]
      .forEach(function (a) { try { m.setActionHandler(a[0], a[1]); } catch (e) {} });
  }

  function prepare(film) {
    if (ready) return ready; base = film; build();
    ready = pickCodec().then(function (c) { codec = c; load(best()); });
    return ready;
  }
  window.MosaicFilm = {
    prepare: prepare,
    open: function (film, closed) {
      onclose = closed; prepare(film);
      if (!ui.err.hidden) { ui.err.hidden = true; load(height); }
      // the page behind rests, so the whole machine is there for the film
      root.setAttribute("data-film", ""); if (window.MosaicCanvasRuntime) MosaicCanvasRuntime.setPaused(true);
      dlg.showModal(); ui.playB.focus(); wake(); keys();
      ready.then(function () { if (dlg.open) v.play().catch(function () { wake(); }); });
    },
    info: function () { return { codec: codec, height: height, src: v && v.currentSrc, time: v && v.currentTime, paused: !v || v.paused, ui: p && p.dataset.ui }; }
  };
})();
