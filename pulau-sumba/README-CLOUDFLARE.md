# Pulau Sumba — Cloudflare Pages package

Same deployment shape as `pulau-bali`.

## Files
- `index.html` — the whole map app (self-contained; fonts from Google Fonts CDN).
- `_headers` — response headers.
- `_redirects` — any path falls back to the app.
- `build/` — generator (not needed for hosting; safe to exclude from upload):
  - `build_sumba.py` + `sumba_content.py` — regenerate `index.html` from OSM data.
  - `land_meta.json` / `land_product.js` — land enrichment + product-aware panel (durability).
  - `geo/` — cached OSM boundaries (4 regencies) + trans-Sumba trunk road.
  - `verify_geometry.py` — coastline accuracy gate (<1 px vs OSM).
  - `IMPROVEMENTS.md` — backlog + change log maintained by the recurring task.

## Cloudflare Pages settings
- Framework preset: None · Build command: empty · Output dir: `/`.

## URL modes
- `/` Discover · `/?mode=rental` · `/?mode=buying` · `/?mode=land` · `/?mode=compare`
- **44 places** — SW prestige & east savanna corridors; product segment labels; adat tenure notes.
- Atlas deep links: `view.html?sheet=sumba&mode=land&area=nihiwatu` (or `pero`, `ratenggaro`, …).

## Data honesty
Land / rental / buying bands are **screening data · not appraisals** (comps-style notes,
tenure, invest drivers; a small set marked `verified` for screening). Not a survey,
valuation, or legal advice — verify title and zoning on the ground.
Re-sync source meta from live after land edits: `cd ../lombok-map-build && npm run sync:meta`.
Rebuild asserts place UX (hop / focus / folio / close-area) via `wire_place_ux` if stripped.
Atlas regression: `cd ../lombok-map-build && npm run health`.
