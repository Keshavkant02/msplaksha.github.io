# MOSAIC site: notes for coding agents

The site is static HTML, CSS and vanilla JS, served by GitHub Pages from this folder. There is no build step, bundler, framework or package.json. People edit it by hand, so keep it that way. Content-editing steps for people are in `EDITING.md`; follow them for content tasks.

## Files

| Path | What it is |
|---|---|
| `*.html` (8) | One file per page. All content, home-page words included, is in these files. |
| `styles.css` | Shared styles for every page. |
| `motion/home.css` | Home-only styles: hero, dial, bento motion. |
| `theme-runtime.js` | Light/dark toggle, saved in `localStorage.theme`. |
| `nav-runtime.js` | Primary navigation. |
| `canvas-runtime.js` | `MosaicCanvasRuntime`: the one 30 fps frame loop, paused off-screen and by the motion toggle. |
| `footer.js` | Footer art. |
| `motion/cards.js` | `MosaicCards.mount(canvas, name)`: the card animations (`dna`, `cnn`, `cells`, `dogma`, `cnn2`). Helpers are on `MosaicCards.lib`. |
| `motion/research-art.js` | Research-page scenes, added to `window.MosaicCardsExtra` (names in `EDITING.md`). |
| `motion/genome.js` | Home Genomics story, `genome7`. Variant data is here; its words are in `index.html`. |
| `motion/transporter.js` + `motion/data/*.json` | Home Structure tab: GAT1 (PDB 7Y7W) transport cycle, the pointer and the ions. |
| `motion/protein-3d.js` | Draws that protein and its membrane in 3D (WebGL2, no library). Without WebGL2, `transporter.js` draws a flat version itself. |
| `motion/home-hero.js`, `motion/home-cards.js` | Home wiring (ES modules): tabs, dial, tooltips, project lists, timeline. |
| `motion/hero-art.js`, `motion/page-bg.js`, `motion/card-tilt.js` | Hero card art, page background tiles (`motion/bg/`), card lift, press and light (cards do not tilt). |
| `motion/hero-logo.js` | Home hero tile logo: the tiles fly in once, then ripple every 9 s while on screen. |
| `motion/film.js` | Home film card: the silent loop, and it fetches the player when the card comes near. |
| `motion/film-player.js`, `motion/film-player.css` | The film player (no library): 10 s skips, chapters, captions, speed, quality. Not in the bundle; its cache tag is `data-v` on the card's button in `index.html`. |
| `media/lab-film*` | The film as AV1 and H.264 at 1080p and 720p, captions (`.vtt`), bar thumbnails, posters and the card loop. How they are made: `EDITING.md`. |
| `media/logo/` | Tile logo sprite (`mosaic-tiles-*.webp`) and the favicons (`icon-32.png`, `icon-180.png`). |
| `vendor/ui-sdk/` | Vendored web components (segmented control, tooltip, collapsible, timeline). Do not edit. |
| `members/`, `members/thumbs/`, `news_media/` | WebP photos; 80 px avatar thumbnails in `members/thumbs/`. |

## Rules

- **Words go in HTML, never in JS.** Home showcase text lives in `<template id="hero-text">` in `index.html`. Other home words live in attributes: `data-sub`, avatar `alt` + `data-role`, `.theme-projects`, `data-years`. JS reads them from there.
- **One finger, one job.** An up or down swipe always scrolls the page, so a canvas that can be dragged has `touch-action: pan-y` and reacts only to a sideways drag. A tap counts when the finger lifts without moving, never on `pointerdown`.
- **New animations** register on `window.MosaicCardsExtra` and are mounted with `MosaicCards.mount`. Never start your own `requestAnimationFrame` loop. Every animation must pause off-screen and stay still under `prefers-reduced-motion`.
- **Light and dark themes:** draw colours from `MosaicCards.pal()`. An element marked `.dark-island` stays dark in light mode; use `mosaicIsLight(el)` to test.
- **Images:** WebP. At most 1200 px for news photos and 600 px for member photos. Add `loading="lazy"` below the fold, and `fetchpriority="high"` on a page's main top image.
- **Formatting:** UTF-8; the repo stores LF line endings (git converts them on Windows). Keep each file's existing style. Do not minify; people read these files.
- **No new dependencies or build tools.** Prefer plain HTML and CSS features.
- **Cache tag:** every page links its CSS and JS with `?v=...` (for example `styles.css?v=r34`). When you change `styles.css` or any script, change the tag on all 8 pages, or returning visitors keep the old file.
- **Homepage bundle:** `index.html` loads `motion/home.bundle.js`, which `build.py` joins from the scripts it lists. After changing any of them, run `python build.py`; `python build.py --check` exits 1 when the bundle is stale. The same script copies the header tree (`media/logo/mosaic-tree-year.svg`) into the 7 pages that show it. The ui-sdk parts it uses are one file, `vendor/ui-sdk/home-ui.js` (rebuild command in `build.py`).
- **Fonts** are self-hosted in `fonts/` (`@font-face` at the top of `styles.css`); do not add Google Fonts links back.

## Check before you commit

1. Serve the folder: `python -m http.server 8000`.
2. Open all 8 pages in dark and light mode, at desktop width and at 390 px.
3. The console must show no errors and nothing may overflow sideways.
4. On the home page, run the Structure, Genomics and Imaging tabs.
