# GILI — A map of three small islands (Field Guide Vol. II)

Companion to `pulau-bali/` (Vol. I). Same design language: paper texture, Fraunces/Antonio/JetBrains Mono, two-level navigation (island → area), five modes (Discover / Rental / Buying / Land / Compare), editorial takeover articles.

## Geography — real data
- Coastlines of Gili Trawangan, Meno & Air traced from OpenStreetMap (verified ≤ 1.1 m deviation from source, island areas 3.51 / 1.85 / 1.79 km²).
- Real features: Meno's salt lake polygon, piers, the 3 Bangsal ferry routes, sand-lane networks, Bukit Trawangan hill, Lombok's Sire coast, dive sites.
- **19 places** (9 Trawangan, 5 Meno, 5 Air) tile each island exactly — Voronoi partitions seeded on real POIs, clipped to the true coastline.
- Projection constants are in a comment at the top of `index.html` (57.78 px/km, equirectangular, no axis distortion).

## Land & pricing honesty
- Land bands are **screening data · not appraisals** (product-aware segments, tenure notes, Core mid on the compare ledger).
- Source of truth for land enrichment: `build/land_meta.json` (merged on regenerate). Re-sync from live: `cd ../lombok-map-build && npm run sync:meta` (or `--gili` filter).
- Deep links: `?mode=land&area=tra_sunset` (standalone) or atlas `view.html?sheet=gili&mode=land&area=tra_sunset`.

## Rebuild pipeline (`build/`)
1. `build/data/*.json` — raw OSM extracts (Overpass).
2. `python3 build/build_geometry.py` → `build/geometry.json` (SVG paths, viewboxes, areas, centroids).
3. `python3 build/gen_page.py` → `build/index.html` (self-contained; post-steps inject Compare ledger + assert atlas bridge + place UX).
4. Promote to atlas live only after intentional review: copy `build/index.html` → `index.html` (or serve live sheet as today).

Post-build guards in `gen_page.py`:
- Ocean stack uses `userSpaceOnUse` blue wash + oversized rects (never `%` / paper-tone gradients that evaporate under region zoom).
- `inject_ledger.mjs` restores Core mid · tenure ledger UI.
- Atlas bridge (`notifyAtlasParent` · `areaName` · sheet URL mirror) asserted; if incomplete, `lombok-map-build/wire_atlas_bridge.mjs` restores (`npm run wire:bridge`).
- Place hop / map focus / folio name / close-area / place-share asserted; if missing, `lombok-map-build/wire_place_ux.mjs` restores them (`npm run wire:place`).

Atlas regression: `cd ../lombok-map-build && npm run health` (or root `npm run wire:all`).

## Deploy
Same Cloudflare Pages setup as `pulau-bali/` — `_headers` and `_redirects` included. Drag the folder into Pages or `wrangler pages deploy .`
