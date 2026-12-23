# ui-sdk (vendored)

- Package: `@ui-sdk/web` 0.1.0-beta.23 (npm "latest" on 3 Dec 2026), https://ui-sdk.dev
- Source: https://github.com/vercel-labs/ui
- License: Apache-2.0
- Files: `web/segmented-control.js` and the chunks it imports, fetched unmodified from https://ui-sdk.dev/web/ on 3 Dec 2026.
- Used by: the homepage hero switch (Structure / Genomics / Imaging) in index.html.
- Vendored so the site does not depend on ui-sdk.dev at runtime. To update, re-fetch the same file set.

- PROTOTYPE additions (not yet used by real pages): `web/toggle.js`, `web/meter.js` (round 3), `web/slider.js`, `web/hover-card.js` (round 5) and their chunks, same build, fetched 3–4 Dec 2026. Drop any that the final pages do not use.
- Round 6 prototype additions: `web/collapsible.js`, `web/timeline.js`, `web/tooltip.js` and their chunks, same source, fetched 5 Dec 2026.

- `home-ui.js` (round 29): `web/segmented-control.js`, `web/tooltip.js`, `web/collapsible.js` and `web/timeline.js` with their chunks, bundled unmodified into one file by esbuild 0.24.2 (`--bundle --format=esm --minify --legal-comments=inline`; command in `build.py`). The homepage loads only this file; `web/` stays as the source.
