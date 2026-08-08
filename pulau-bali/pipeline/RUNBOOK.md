# Plat II — First-Delivery Runbook

_The exact delivery-day sequence. **Rehearsed end-to-end 2026-07-11** on a synthetic
esriJSON fixture (9 feats: 7 clean + 1 hole-polygon + 1 sub-50 m² sliver) in an isolated
root (outputs/v20/rehearsal). Every exit code and artifact below was observed, not assumed.
Synthetic data never touched the real `pipeline/out/`. Total chain wall time: ~2.8 s at
toy scale — expect minutes, not hours, at real Badung scale._

All commands run from `pulau-bali/pipeline/`. Per-session dep install:

    pip install shapely pyproj pyshp --break-system-packages

## 0 · Drop arrives in data-in/
Don't rename files. Keep the harvester's `.note.txt` / `_manifest__*.json` sidecars beside
them (normalize skips manifests by name; renaming breaks the wms__ registry glob).

## 1 · First normalize run → INSPECT (expect **exit 2**)
    python3 normalize.py ../data-in/<drop> --source <source-id> --retrieved YYYY-MM-DD
Reads the drop (GeoJSON / esriJSON envelope / raw f=json / SHP zip — format auto-detected),
prints every field + zone-ish value, writes `mappings/<source-id>.json.PROPOSED` with all
targets blank. Exit 2 is the designed stop, not an error. (Exit 1 = read abort: manifest
guard, empty drop, undeclared projected CRS → see Troubleshooting.)

## 2 · Fill the mapping — from the delivery's own legend only
Edit the .PROPOSED: `field_map` source→schema (zone_code_src, kecamatan, desa, source_fid,
…; `""` = ignore, warns only), `zone_map` EVERY verbatim value → a `zone_dictionary.json`
code (unknown-at-run = fail-loud by design), `defaults` authority/regulation/vintage/regency
verbatim from the portal/perbup. Then rename dropping `.PROPOSED`. Never guess a code —
a legend value missing from the dictionary is a dictionary task, not a mapping hack.

## 3 · Second normalize run (expect **exit 0**)
Same command. Writes `out/<drop>.normalized.geojson` + `out/<drop>.qa.md`.
Read the QA before continuing: unknown zones must be 0; area delta ≈ 0 (rehearsal: 0.615 km²
in = out, 1 sliver dropped, 1 make_valid fix); histogram must resemble the portal legend.
Paste the QA's ready-made row into `data-in/INVENTORY.md` §2.

## 4 · Merge (expect **exit 0**; exit 3 = no normalized files yet)
    python3 merge.py
Writes `out/bali_zoning.master.geojson`, `out/kecamatan/*.geojson` + `index.json`
(viewer contract: file/regency/kecamatan/features/bbox/desa — rehearsal emitted exactly
this), `out/MERGE-QA.md`. **Read the Phase 3.9 size gate in MERGE-QA** — first real
delivery decides SVG-chunks vs PMTiles (thresholds: ≤ ~50 MB raw, ≤ ~60 000 features).
Rehearsal verdict read "Strategy B (SVG chunks) viable — PROVISIONAL until all 9
regencies are in"; real Badung numbers are the actual decision input.

## 5 · Geometry audit (expect **PASS exit 0**)
    python3 audit_geom.py
`out/AUDIT-GEOM.md`. B3 coast check self-skips until `basemap_bali_kabupaten.topo.json`
lands in data-in/ (⚑ Thor). Exit 2 = violations listed in the report — **flag, don't fix**;
raise with Thor before any re-run.

## 6 · WMS registry (exit 0 with notes; **exit 3 fine** = none)
    python3 wms_overlays.py
`wms__*.note.txt` → `out/wms_overlays.json` (rehearsal: 1 note → 1 overlay, layers_known).
A hand-named raster note ABORTS with the exact `wms__<host>__<date>.note.txt` rename — do
the rename, rerun.

## 7 · Viewer smoke
    python3 smoke_browser.py --real
Boots plat2.html in headless Chromium against the real out/ — parcels, legend join,
dossier, search, coverage strip asserted automatically (exit 4 = browser lane unavailable
this session; fall back to eyeballs: `cd .. && python3 -m http.server 8000` → /plat2.html).
Check: chunks lazy-load, dossiers join the dictionary, desa search flies+refines, coverage
strip flips the regency to ●, WMS panel appears if the registry exists. (Contract is
machine-pinned regardless: `test_viewer_seam.py` 21/21, `test_wms_seam.py` 45/45,
`test_plat2_pure.js` 58/58.)

## 8 · Deploy refresh
    python3 build_deploy.py
All gates must be green; zip name picks up the data vintage automatically (rehearsed
2026-07-11 on the staged root: `pulau-bali_<date>_v2026_c2.zip` — chunks + index at the
viewer's fetch path, manifest data lines populated). `out/wms_overlays.json` ships when
present (gap found + fixed in this rehearsal; packager selftest 23/23). Ship per
README-CLOUDFLARE.md. ⚠ Run against a coherent root — the mount serves freshly-edited
HTMLs stale; the freshness gates will catch it (that's what they're for). The gate also
covers the zone dictionary (`"version": 2.3` byte-marker): a root staged from an older
zip-of-record dies with exit 2 instead of shipping a stale dict — refresh the root's
`data-in/zone_dictionary.json` from the project copy, rerun. Bump the FRESHNESS entry
in build_deploy.py on every dict release.

## 9 · Ledger
Tick NEXT UP items in ZONING-PROGRESS.md, add DONE + RUN LOG lines. Ledger edits
**Windows-side only** (mount serves stale/truncated reads; Windows Read is authoritative).

## Troubleshooting (observed exits)
| Symptom | Meaning | Fix |
|---|---|---|
| normalize exit 2 + .PROPOSED | INSPECT (no mapping yet) | fill mapping, rerun |
| `unknown zone value` abort | legend value not in zone_map/dictionary | map from perbup; if truly new, dictionary entry first |
| `projected coords` abort | file CRS undeclared | `--source-crs EPSG:xxxxx` from portal metadata |
| `_manifest__` abort | harvester pull-log fed as drop | skip it — it's provenance, not data |
| non-Bali bbox abort | wrong file / wrong CRS | check drop + CRS declaration |
| merge exit 3 | nothing normalized yet | run step 3 |
| audit exit 2 | geometry violations | read AUDIT-GEOM.md, flag to Thor |
| wms exit 3 | no wms__ notes | fine |
| wms ABORT orphan note | hand-named raster note | rename to `wms__<host>__<date>.note.txt` |

If any pipeline file gets edited en route: rerun its selftest + the seam tests
(normalize 29/29 · merge 19/19 · e2e 18/18 · audit 15/15 · wms 18/18 · deploy 23/23 ·
seam 25/25 · wms_seam 45/45 · viewer_seam 21/21).
Viewer (plat2.html) edits: `node test_plat2_pure.js` 58/58 + `smoke_browser.py` 28/28
(fixtures mode; incl. the mock-WMS overlay-panel block, browser-verified 2026-07-11).
Plat I (index.html) masthead/hint/platlink edits: `smoke_browser.py` 28/28 — its
plat1 sweep asserts no-overlap at 5 widths × base/mode-translate (guards the
2026-07-11 platlink-rows incident; regression-proven vs the pre-fix 07-10 index).
Harvester (harvester.html) edits: node --check + 16/16 in-file units +
`smoke_harvester.py` 24/24 (browser lane; exit 4 = lane unavailable, rerun later).
Preset/hunt edits additionally: `node test_harvester_presets.js` 42/42 (static
preset-contents gate — no browser lane needed).
AUDIT-CHECKLIST.md coord/permalink edits: `python3 audit_coords_check.py` (real
77/77, `--selftest` 4/4 — permalink==column + Bali-frame + dup + contiguous-1..25
guard; nav-aid consistency only, never zoning truth, not shipped in the deploy zip).
zone_dictionary.json edits: `python3 dict_lint.py` (real 579/579, `--selftest` 12/12
— top-level shape + per-zone fields/group/verdict/color/key grammar + subzone
inherit + alias-resolve/no-shadow guard; read-only integrity, not shipped in the
deploy zip).
