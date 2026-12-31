# Editing the MOSAIC site

Every page is a plain HTML file. To change something, open the page, copy the block next to where the new item goes, change the words, save, and push. There is no build step.

You never need to open `motion/` or `vendor/` to change content. Those folders hold the animations and the component library.

To check a change before pushing, run `python -m http.server 8000` in this folder and open http://localhost:8000. If a page looks unchanged, press Ctrl + Shift + R on it: browsers keep old copies.

If you change `styles.css` or a `.js` file, also change the `?v=` tag at the end of its links on all 8 pages (for example `?v=r30` to `?v=r31`). Find and replace across the pages does it in one go. Without this, people who visited before keep seeing the old look.

## Photos

- Use JPEG, PNG or WebP. Keep the longest side at most 1200 px for news photos and 600 px for member photos. A good size is under 150 KB.
- The easiest way to shrink a photo is https://squoosh.app: drop it in, choose WebP at quality 80, and set the width.
- News photos go in `news_media/`. Member photos go in `members/`.
- For the faces on the home page, add an 80 × 80 px square copy to `members/thumbs/`.

## Add a member

1. In `members.html`, copy a `<div class="member-card reveal">` block and change the photo, name, role, bio and links.
2. To show them on the home page:
   - In `index.html`, find `class="avatars"`.
   - Copy an `<img>` there, pointing at their thumbnail. `alt` is the name and `data-role` is the role; together they make the tooltip.
   - Update the members number in the `stat-row` line.

## Add a publication

1. In `publications.html`, copy a `<div class="pub-item reveal">` block. Newest goes first.
   Keep the "Show Abstract" button and the `<p class="abstract-text" hidden>` paragraph right after it as they are: the button opens that paragraph.
2. In `index.html`, in the `stat-row` line:
   - Raise the publications number (`<b>30</b>`).
   - Raise that year's count in `data-years` (for example `2026:2` becomes `2026:3`). These counts draw the small bar chart.
   - If it is one of the newest, also put it in the "Recent publications" list (`class="a-pubs"`).

## Add a news item

1. In `updates.html`, copy an `<article class="update-card ...">` block, newest first.
   - Give it a new `id`, and set the `<time datetime="...">` dates. The "upcoming / ongoing" label works itself out from those dates.
2. To show it on the home page, edit the news card (`class="a-news"`) or the "More news" list (`class="a-news2"`) in `index.html`.

## Add or change a research project

1. In `projects.html`, copy a `<div class="theme-project-card reveal">` block inside the right theme.
2. The animated picture is the `<canvas ... data-art="...">` line. Choose one of these names:

   | Name | Picture |
   |---|---|
   | `dna` | double helix |
   | `cnn` | neural network |
   | `cells` | branching cells |
   | `bbb` | drugs crossing the blood-brain barrier |
   | `cytokine` | cytokine and receptor |
   | `allostery` | a repressor on DNA switching a gene on |
   | `peptide` | peptide residues and predicted activity |
   | `iron` | hepcidin and ferroportin, blood iron |
   | `cardiac` | ECG with DNA/RNA/protein layers |
   | `network` | gene network scan |
   | `slide` | marrow slide classified tile by tile |
   | `hotspots` | sequencing reads and hotspot bars |

   An unknown name shows no picture, and the card still works. You can also delete the canvas line.
3. On the home page (`index.html`), each research theme card has a hidden list, `<ol class="theme-projects" hidden>`, with one `<li>` per project. It also has a line such as `3 projects →`. Update both.

## Words in the home showcase

All the words in the big panel on the home page are in `index.html`, inside `<template id="hero-text">`. That covers:

- the captions under the picture;
- the line under the protein at each step of the transport cycle;
- the labels on the step dial;
- the ten lines of each Genomics story.

Change the text freely, but keep the `data-...` labels.

- `{na}`, `{cl}` and `{gaba}` become the coloured ion marks.
- In the Genomics lines, `<b class=g>G</b>` (also `a`, `c`, `t`) colours a DNA letter.
- Each Genomics story belongs to a variant (`data-variant="c.181T>G"`). Its sequence and positions are fixed in `motion/genome.js`, so if you change a number in the words, make sure it is still true.

The tab names (Structure, Genomics, Imaging) and their small lines (`data-sub`) are on the tabs, just above the template.

## The lab film and the logo

- The film card on the home page plays a short silent loop (`media/lab-film-teaser.av1.mp4`, or `.mp4` in older browsers). "Watch the film" opens our own player (`motion/film-player.js` and `.css`). The film is only downloaded when someone reaches for that button, and only the part they watch.
- The player picks one of four files by itself: `lab-film-1080.av1.mp4` where the device can play AV1 well (the same picture in about half the data), otherwise `lab-film-1080.h264.mp4`; `lab-film-720.*` on slow lines. Viewers can also choose under the settings button.
- Keys: Space or K play, J and L skip 10 s, arrows 5 s and sound, 0 to 9 jump, C captions, M mute, F full screen, I small window. On a phone, a double tap on the left or right of the picture skips 10 s.
- The parts of the film (the pieces of the bar and the list on phones) are the `CHAPTERS` line at the top of `motion/film-player.js`: start in seconds, then the name.
- The words of the captions are in `media/lab-film.vtt`.
- To use a new cut: make the four files with the commands below from a 1080p, 30 fps master, replace `lab-film.vtt`, `lab-film-poster.jpg` and `lab-film-thumbs.webp` (one 160 x 90 picture every 2 s, 9 in a row), set `CHAPTERS`, the length ("2:42") in the card in `index.html`, and `data-v` on its button. Keep every file under 50 MB (GitHub refuses 100 MB). `+faststart` matters: without it the film cannot start before it is fully downloaded. `-g` sets how quickly a skip lands.

      ffmpeg -i master.mp4 -c:v libaom-av1 -cpu-used 6 -row-mt 1 -crf 40 -b:v 2200k -g 90 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart lab-film-1080.av1.mp4
      ffmpeg -i master.mp4 -c:v libx264 -preset slow -crf 26 -maxrate 3500k -bufsize 7000k -g 60 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart lab-film-1080.h264.mp4

  For 720p add `-vf scale=-2:720` and use `-b:v 1100k` (AV1), or `-crf 27 -maxrate 1700k -bufsize 3400k` (H.264).
- The header logo is the tree in `media/logo/mosaic-tree-year.svg` (see "The season tree" below), with the tab icons `icon-32.png` and `icon-180.png`.

## Logo, phone bar and menu (round 18b)
- On phones, the bar at the bottom (`<nav class="thumb-bar">`, just above the footer on each page) holds Home, Research, People, News and Menu. To change a link, edit that block on every page.
- The phone menu is the same `<ul id="site-menu">` list as the desktop nav; on phones it opens full-screen. Its first item is the close button, so keep it first.
- On the home page, the tabs change Structure / Genomics / Imaging. A sideways drag turns the protein; an up or down swipe always scrolls the page.

## Members page (round 19)
- Each person is an `<article class="member-card poster ...">` in `members.html`. To add someone, copy one block and change the photo, name, role, the one-line focus, the bio, the three topic tags and the links.
- The class `t-systems`, `t-structural` or `t-ai` sets the theme colour, and the `theme-chip` link points to that theme on the Research page.
- The last tile ("Your name here?") links to Join; keep it last.
- Cards on every page tilt gently toward the mouse ("Float"); `motion/card-tilt.js` holds the tilt and `styles.css` the lift and light.

## Footer art (round 21)
- `footer.js` draws the helix, the soft blue embers under its benzene rings, and the Penrose tiling behind the footer. Colours are CSS variables at the end of `styles.css` (`--ring`, `--ember-*`, `--weave`), one set per theme.

## Motion and speed (round 25)
- `canvas-runtime.js` runs every canvas at 30 fps (20 on phones). After 20 s with no scroll, touch, mouse or key it pauses them and sets `data-idle` on `<html>`, which pauses the CSS loops listed at the end of `styles.css`. The next input resumes everything where it stopped. To pause another endless CSS animation while idle, add its selector to that rule.
- On phones the hero art behind the headline is drawn once and stays still.
- Card drawings (`motion/cards.js`) are drawn on the processor (`getContext("2d", { willReadFrequently: true })`). Drawn on the graphics chip, dozens of small canvases kept integrated graphics busy enough that hovers took 100+ ms to show. Give any new card canvas, and any canvas it copies from, the same option.
- When the pointer enters a card, link or button, or presses, the canvases skip about two frames so the hover shows first (`hold` in `canvas-runtime.js`).
- The page has one card light (`.fx-soft`/`.fx-edge` in `styles.css`), moved into the card the pointer enters by `motion/card-tilt.js`. Don't give every card its own: each one is a large layer on the graphics chip.
- An endless CSS animation should stop when its element is off screen. See the footer embers in `footer.js` (class `off`).

## Homepage scripts and fonts (round 29)
- The homepage loads its scripts as one file, `motion/home.bundle.js`. After editing any script it lists (see `build.py`), run `python build.py` (or `python build.py --check` to test). Other pages need no build step.
- The ui-sdk parts the homepage uses are one file, `vendor/ui-sdk/home-ui.js`; rebuild it only when ui-sdk is updated (command in `build.py`).
- Fonts are served from `fonts/` (SIL Open Font License), not Google. The `@font-face` rules are at the top of `styles.css`.
- News photos have `-400`/`-800` copies used through `srcset`; a new photo works without them.

## The season tree (round 31)
- The header tree wears all six Indian seasons at once: Vasant on the left, Varsha in the crown, Shishir on the right. On phones, a tap or a resting finger does what the mouse does. Each time the mouse arrives, a breeze crosses it and it turns to the next season, starting with the rains; holding the mouse there keeps the seasons turning. It stays in the season it is left in until the browser tab is closed.
- To change a colour, edit the `--t...` lists near the end of `styles.css`: one row per season, three leaf colours then three molecule colours, once for dark and once for light. The trunk and letters use `--logo-ink`.
- The drawing is `media/logo/mosaic-tree-year.svg`, a light copy (5 KB gzipped) of the full-detail `mosaic-tree.svg`. After changing it, run `python build.py`, which copies it into every page.
- The timing and the share of fallen leaves are at the top of `initLogo` in `theme-runtime.js`.
