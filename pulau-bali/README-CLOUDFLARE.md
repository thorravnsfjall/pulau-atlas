# PULAU Bali — Cloudflare Pages deploy (Plat I + Plat II)

Deploy = one zip built by the packager. Never hand-assemble.

## Build the package

    python3 pipeline/build_deploy.py          # from pulau-bali/
    # → pipeline/out/deploy/pulau-bali_<date>_<datatag>_c<chunks>.zip  + DEPLOY-MANIFEST.md

The packager is fail-loud (exit 2, no half package): required file missing,
bad JSON, index/chunk mismatch, non-TopoJSON basemap, missing freshness
markers (stale OneDrive-mount bytes), or any inline <script> failing
`node --check`. Selftest: `python3 pipeline/build_deploy.py --selftest`.

## Versioning (one release per data vintage)

    nodata        no merged zoning chunks yet (viewer ships honest empty state)
    v2023         single vintage across all chunks
    v2021-to-2023 mixed vintages (range)
    vunstamped    chunks without vintage — investigate before shipping

Example: `pulau-bali_2026-07-10_nodata_c0.zip` (c0 = chunk count).

## What ships

- `index.html` — Plat I island map (masthead links to Plat II + per-area deep links)
- `plat2.html` — Plat II all-Bali zoning viewer (lazy kecamatan chunks, search, measure)
- `zoning.html` — Plat II demonstration sheet (Bukit, aesthetic reference)
- `data-in/zone_dictionary.json` — zone taxonomy the viewer joins at render time
- `pipeline/out/kecamatan/*.geojson` + `index.json` — merged zoning chunks (when data exists)
- `data-in/basemap_bali_kabupaten.topo.json` — island underlay (when delivered)
- `_headers`, `_redirects`, `DEPLOY-MANIFEST.md` (version, notes, sha256 per file)

Excluded by design: `harvester.html` (local data-entry tool), `pipeline/` sources,
planning ledgers (`ZONING-*.md`, `AUDIT-CHECKLIST.md`).

## Cloudflare Pages settings

Direct Upload: upload the zip · Framework preset: None · Build command: empty ·
Output dir: `/` (or empty). Git: push zip *contents* to repo root, same settings.

## URLs after deploy

- `/` — Plat I (Discover mode)
- `/?mode=zoning` — Plat I Bukit zoning mode
- `/plat2.html` — Plat II all-Bali zoning viewer (`?lat=&lon=&z=` permalinks)
- `/zoning.html` — demonstration sheet

Screening only — verify zoning at GISTARU/OSS before transacting.
