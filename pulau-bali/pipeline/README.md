# Plat II pipeline

`normalize.py` - one `data-in/` drop in -> `out/<stem>.normalized.geojson` + `out/<stem>.qa.md`. Enforces `data-in/SCHEMA.md` v1 against `data-in/zone_dictionary.json`. Accepts GeoJSON, SHP zip, and esriJSON (harvester `*.esri.json` envelopes and raw ArcGIS `f=json` saves: rings->polygons with hole containment, uncontained holes promoted per arcgis2geojson rule; `spatialReference` wkid honored, 102100->EPSG:3857).

Deps (sandbox resets - reinstall each session):
`pip install shapely pyproj pyshp --break-system-packages`

Run:
`python3 normalize.py ../data-in/<file> --source simtaru-badung --retrieved 2026-07-09`
First delivery from a source (no `mappings/<source>.json` yet) -> INSPECT mode: prints actual fields + distinct zone values, writes `mappings/<source>.json.PROPOSED` with blank targets. Fill it from the delivery's own legend (see `mappings/_TEMPLATE.json`), rename to drop `.PROPOSED`, rerun.

Gates (all abort, by design): unmapped zone value - missing required schema field - projected coords without declared `source_crs` - output bbox outside Bali - authority not in {rdtr, rtrw_kab, rtrw_prov}.

Selftest (synthetic fixtures in /tmp, never touches data-in/ or mappings/):
`python3 normalize.py --selftest`  -> expect 29/29 (incl. esriJSON ring units + e2e; `_manifest__*.json` sidecars are rejected, never ingested).

`merge.py` (Phase 2.8) - merges all `out/*.normalized.geojson` into `out/bali_zoning.master.geojson` + per-kecamatan splits in `out/kecamatan/` (+ `index.json` for viewer lazy-load) + `out/MERGE-QA.md` (counts, areas, clip log, Phase 3.9 size gate). Authority layering per regency: rdtr > rtrw_kab > rtrw_prov, boolean difference + 0.5-are sliver drop only - geometry never redrawn; fully-covered features dropped and counted. Re-deliveries: same (source, layer, regency, kecamatan) sets -> newest `_pipeline.normalized` wins; distinct kecamatan sets are a chunked delivery and all chunks merge. Deterministic output. Exit 3 = nothing to merge yet.
`python3 merge.py`  /  `python3 merge.py --selftest`  -> expect 19/19.

`test_e2e.py` - end-to-end integration test of the normalize->merge seam against the REAL `zone_dictionary.json` (synthetic geometry only, runs entirely in /tmp): INSPECT -> fill mapping -> normalize -> merge -> master/splits/QA. Covers authority clipping, byte-identical re-runs, chunked per-kecamatan deliveries (all chunks must merge - dedup key includes kecamatan since 2026-07-07) and true re-delivery dedup (newest wins).
`python3 test_e2e.py`  -> expect 18/18.

`test_seam.py` - harvester<->normalize seam test: extracts the harvester's OWN save
expressions (esriJSON envelope, FeatureCollection wrapper, extension switch, outSR/srsName
pins) from harvester.html's live bytes, executes them in node with synthetic features, and
feeds the node-written files to normalize's readers. Catches drift on either side that
hand-written fixtures can't. If the OneDrive mount serves harvester.html stale, pass a
Windows-Read-verified staged copy as arg 1.
`python3 test_seam.py [harvester.html] [normalize-dir]`  -> expect 25/25.

`wms_overlays.py` - raster-source registry: parses the harvester's `wms__*.note.txt`
sidecars (raster-only portals we never trace) into `out/wms_overlays.json`, the
viewer-facing overlay contract (v1): kind wms/tile/unknown, base endpoint, only the
params the noted URL itself declares (layers stay null if undeclared - the viewer
resolves live via GetCapabilities, official data only). Drop sidecars are ignored;
notes without a `url:` line abort loud. Exit 0 written / 3 no notes / 1 malformed.
Orphan-note guard (2026-07-11, closes the field-guide steps-04-05 naming gap): every
other `*.note.txt` is scanned BEFORE the empty check - drop sidecars (companion file
present, or `<data-ext>.note.txt` name) and scratch notes are immune, but a stray note
whose `url:` classifies wms/tile with no vector markers (WFS/GetFeature/f=json) ABORTS
with the exact `wms__<host>__<date>.note.txt` rename - a hand-named overlay note can no
longer be silently invisible. harvester.html's field guide now mandates the same naming.
The viewer consumes this registry since 2026-07-11: plat2.html's "Official Raster
Overlays" panel draws kind=wms entries as translucent per-viewport GetMap images
(display-only, never traced); registry absent = no panel, silently.
`python3 wms_overlays.py [--data-in D] [--out F]`  /  `--selftest` -> expect 18/18.

`test_plat2_pure.js` - viewer unit tests: extracts every `*-PURE-*` block from the live
plat2.html (measure, topo, search, evict, wms) and asserts them in node. If the mount
serves plat2.html stale/truncated (it usually does), pass a Windows-Read-verified staged
copy as arg 1.
`node test_plat2_pure.js [path/to/plat2.html]`  -> expect 58/58.

`test_wms_seam.py` - wms_overlays<->viewer seam test (companion to test_seam.py, the
other seam): runs the REAL wms_overlays.py on harvester-shaped synthetic notes and feeds
the resulting registry VERBATIM to the viewer's WMS-PURE functions (wmsDedupe /
wmsGetMapUrl / wmsPixSize / wmsCapsLayers) under node. plat2.html bytes come from the
newest deploy zip, sha256/12 + size verified against its OWN embedded DEPLOY-MANIFEST.md
(immune to mount staleness); pass a fresher staged copy as arg 1 to test unshipped edits
(aborts loud if it lacks the WMS-PURE block). Also asserts the fetch-path seam - viewer
`ROOT + '../wms_overlays.json'` resolution == where wms_overlays.py writes - because the
registry is silent-when-absent by contract, so a path drift would never error on its own.
Third leg (note-origin, 2026-07-11): extracts classifyPasted + saveWmsNote (+ sanitize/
today + drop-naming) from harvester.html's OWN live bytes (--harvester to point at a
staged copy), node-writes the notes the harvester would actually write, runs the real
emitter on them, and pushes that registry through the real viewer fns - the full
harvester -> emitter -> viewer chain. Pins the note grammar, the wms__ filename glob,
host semantics (URL.hostname == urlsplit, lowercased), classifier concordance (harvester
wms is never registry-unknown), and drop-sidecar immunity (even from a wms.-prefixed
hostname). Extraction anchors abort loud on stale/truncated harvester bytes.
`python3 test_wms_seam.py [plat2.html] [--pipeline-dir D] [--harvester H]` -> expect 45/45.

`test_viewer_seam.py` - merge<->viewer seam test, the BIGGEST seam: merge.py writes
`out/kecamatan/index.json` + chunk GeoJSONs, plat2.html consumes them - a silent field
rename or path drift = an empty viewer at the first real delivery. Runs the REAL merge.py
on synthetic fixtures (built with merge's own selftest helpers, /tmp only, real
dictionary) and feeds the resulting index.json VERBATIM to the viewer's real PURE fns
(searchIndexDesaCands, chunkEvictPlan) under node. Statically pins, from both sides' live
bytes: viewer ROOT/DICT_URL == the site-relative paths merge actually writes; every
viewer `p.<field>` read is a member of merge's REQUIRED+OPTIONAL whitelist (parsed via
ast, never hand-copied) and the full p.* surface is enumerated so a NEW viewer read fails
here until both lists are updated deliberately; index entry key-set == exactly what the
viewer reads; index bbox == recomputed chunk bounds; desa[] dedup/strip/sort + unicode
round-trip; every emitted zone_code resolves in the real dictionary whose entries parse
under the viewer's OWN rgbaParts color grammar with verdicts in the viewer's VORD.
plat2.html bytes come from the newest deploy zip verified against its embedded manifest
(mount-staleness-immune); pass a staged copy as arg 1 to test unshipped edits. Negative
controls: tampered index key, doctored REQUIRED list, synthetic new p.* read - all fail.
`python3 test_viewer_seam.py [plat2.html] [--pipeline-dir D]` -> expect 21/21.

`smoke_browser.py` - full-boot browser smoke: boots plat2.html in a real headless
Chromium over localhost http and asserts what no node test can - fetch wiring, DOM
render, CSS visibility, console/page errors - in BOTH states: honest empty state
(9 census covrows + stamp, legend hidden) and data state (ribbon swap, parcel+label
groups, dictionary-joined legend + coverage footnote, dossier opened via a REAL
mouse.click on a hittable parcel (scans <=50 parcels for one whose bbox centre
hit-tests to itself - safe for concave real polygons; labels are pointer-events:none,
the old "labels intercept clicks" note was a misdiagnosis - dispatched-event-only
testing masked the 2026-07-11 setPointerCapture bug that made dossiers unreachable
for real users), live unicode desa search, measure tool via REAL clicks, and the WMS
overlay panel against an in-process mock WMS on the same origin (registry fixture in
devdata/): opt-in net honesty (zero server requests before a tick), declared-layers
1.3.0 GetMap (crs + LAT-first bbox), live GetCapabilities -> layer chips -> 1.1.1
GetMap (srs + LON-first bbox), per-viewport zoom/pan re-requests, untick removal,
orphan-note regression (an unticked row must hide its 'pick a layer:' prompt - fixed
2026-07-11; error notes persist by design), dead-server honest fallback. The static
server is an in-process ThreadingHTTPServer so the mock WMS shares the origin; the
mock block runs in fixtures mode only - `--real` serves the real registry passively
and never ticks official servers from QA). Since 2026-07-11 also a **Plat I sweep**:
index.html (same zip, manifest-verified; absent = loud skip, never a silent pass)
boots on its own page and masthead/hint no-overlap is asserted at 5 widths x {base,
+10px mode translate} - guards the platlink-rows incident (-36px desktop overlap,
hint fully swallowed <=720, nothing asserted it). Animations/filters are disabled
via init script (layout-neutral; the SVG's filter raster OOMs the lane renderer at
width >=1500, and masthead/hint have no width-dependent CSS above ~880 - 900==1200
measured identical, so capping at 1200 loses nothing); thresholds >=6/>=1 px sit
under the designed 10px headroom for fallback-font drift (no Fraunces in the lane).
Suite-proven both directions: 28/28 vs the zip-of-record, 27/28 vs a doctored zip
carrying the pre-fix 07-10 index (fails exactly the overlap check). Default data
root = synthetic fixtures through the REAL merge (staged web root only); `--real`
serves pipeline/out/kecamatan
instead - **run it after every real merge as first-render QA**. plat2 bytes from the
newest deploy zip verified against its embedded manifest, or --plat2 for unshipped
edits. Requires the sandbox headless-shell lane (per-session flaky; exit 4 = lane
unavailable, distinct from exit 1 = page actually failed).
`python3 smoke_browser.py [--real] [--shots DIR]` -> expect 28/28 (fixtures mode;
2 of them are the plat1 sweep).

`smoke_harvester.py` - real-browser smoke of harvester.html against an in-process
MOCK portal (fake ArcGIS root, 22 entries w/ RDTR-hunt targets; MapServer with paged
geojson 2+2+1 and an esriJSON-only layer; GeoServer WFS; WMS GetMap): asserts the
full v1.3 surface end-to-end - probe, root hunt-ranking + filter box, "Tick zoning
layers" selectivity, paged harvest incl. notes + manifest, concurrent pre-check
reorder, WFS GetCapabilities->harvest, pasted-WMS raster refusal + `wms__` overlay
note. saveFile is monkeypatched in-page - zero real portals contacted, zero disk
writes. **Rerun after any harvester.html edit** (alongside node --check + the 16/16
in-file unit checks). Same browser lane as smoke_browser: exit 4 = lane unavailable
this session; exit 3 = staged html failed the byte gate (mount chimera - pass
`--html` with Windows-Read-verified bytes).
`python3 smoke_harvester.py [--html PATH] [--expect-bytes N]` -> expect 24/24.

`test_harvester_presets.js` - preset-dictionary units (static, no browser lane):
extracts the PRESETS literal from harvester.html's LIVE bytes (arg 1 = Windows-Read-
verified staged copy if the mount serves it stale; extraction anchors abort loud on
truncation) and pins the persisted preset surface - 12 presets w/ unique ids; each
of the 6 per-regency GISTARU RDTR presets hunts its OWN BPS code + PARKIRAN and
never a sibling's; their candidates = the documented GISTARU national root ONLY
(zero invented hostnames); every note cites INVENTORY; documented WP-name tokens
rank (UBUD + both Tegal(l)alang spellings, SELEMADEG/TANAH_LOT, SINGARAJA/BATU_AMPAR,
AMLAPURA, NEGARA/MELAYA); legacy presets intact (Badung citymap host first, Bangli
5106, generic gistaru-rdtr covers all 9 Bali codes). Complementary to
smoke_harvester.py: that gates BEHAVIOR in a real DOM, this gates preset CONTENTS.
**Rerun after any preset edit.**
`node test_harvester_presets.js [harvester.html]` -> expect 42/42.

`build_deploy.py` - deploy packager: runs contract + freshness gates, then zips the
site into `out/deploy/pulau-bali_<date>_<vintage>_c<chunkcount>.zip` with an embedded
`DEPLOY-MANIFEST.md` (sha256/12 + size per file; the zip-of-record is the byte
authority when the mount serves HTMLs stale). Vintage tag comes from merged data
(`nodata` until then); ships `out/kecamatan/` + `index.json` when a merge exists and
`out/wms_overlays.json` when present behind a contract gate (malformed registry =
fatal exit 2 - absent-registry silence is viewer contract, so a bad one must never
ship silently). Freshness markers cover index.html, plat2.html AND the zone
dictionary (`"version": 2.3` byte-gate - a root staged from an older zip shipped
dict v2.2 for ~2 h on 2026-07-11; bump the FRESHNESS entry on every dict release).
Ship per `../README-CLOUDFLARE.md`.
`python3 build_deploy.py` / `--selftest` -> expect 23/23.

## audit_geom.py (Phase 5 sB - automated geometry audit)

- `python3 audit_geom.py` after every merge: writes `out/AUDIT-GEOM.md` (B1 gaps/overlaps >1 m2 per authority layer, B2 double-draw sampler, B3 coastline offset vs basemap topo when present, B4 chunk bbox sanity, B5 area conservation inputs->master, B6 zone codes + provisional list).
- Exit codes: 0 pass (coast review flags allowed) - 2 violations - 3 no master yet - 1 abort.
- `--selftest` = synthetic fixtures in /tmp (15 checks). Read-only on data; report is the only output.

## audit_coords_check.py (Phase 5 support - checklist consistency guard)

Static drift guard for `../AUDIT-CHECKLIST.md`'s 25 ground-truth probe points. NOT a
ground-truth check and NOT zoning data (probe coords are +/-150 m nav aids whose real
verification is a Thor GISTARU capture, checklist section C) - it catches drift the
checklist can silently grow under copy-editing, and it runs today, before any merge
exists. Asserts: (1) exactly 25 probe rows parse; (2) each row's permalink
`plat2.html?lat=..&lon=..` equals its hand-maintained "~lat, lon" column (the two drift
because they're edited separately); (3) every coord sits inside the Bali frame
114.40..115.75 / -8.90..-8.00 (identical bounds to normalize.py's output-bbox gate);
(4) no two probes share a coord (a duplicate = a paste slip); (5) numbering is
contiguous 1..25. Read-only; not part of the delivery chain and never shipped in the
deploy zip.
`python3 audit_coords_check.py [path ...]` -> real file **77/77** rc 0 (25 x 3 checks +
parse + contiguous). `--selftest` -> **4/4** (2-pt all-pass fixture + permalink-mismatch
and out-of-frame fixtures each failing exactly their own assertion + the real file).
**Rerun after any AUDIT-CHECKLIST.md coord/permalink edit.** Exit 0 pass / 1 consistency
violation / 2 file-or-parse problem.

## dict_lint.py (Phase 0.3 support - zone-dictionary integrity guard)

Static self-consistency linter for `../data-in/zone_dictionary.json`. normalize.py fails
loud on an unknown code at ingest, but nothing guarded the dictionary's OWN internal
contract - and meta.history records a concurrent-session collision that once overwrote flat
v1 with a nested draft, breaking the pipeline. Runs today, needs no merge, and asserts only
invariants first empirically verified against the live dict. Top-level: shape + `meta.version`
numeric + `verdict_scale == {yes, conditional, no}`. Per zone: required fields present /
`group in {lindung, budidaya}` / `verdict in scale` / `confidence in {standard, provisional}` /
valid `rgba()` (the viewer's rgbaParts parser depends on it) / key grammar `[A-Z]+(-N)?`.
Parents carry `subzone_policy in {inherit, enumerated}`; each subzone's parent exists, is not
itself chained, inherits BOTH verdict AND group, and carries no stray subzone_policy. Every
alias target resolves and no alias source shadows a real zone (dead-entry guard - direct
lookup wins first per meta.resolution_order). Read-only (never edits the dict); not part of
the delivery chain and never shipped in the deploy zip.
`python3 dict_lint.py [path]` -> real dict **579 checks all pass** rc 0 (zones 59 · families
27 · subzones 32 · verdicts 42no/15yes/2cond · provisional 0). `--selftest` -> **12/12**
(minimal-valid fixture passes + 10 targeted mutations - missing parent, verdict not
inheriting, off-scale verdict, bad group, bad color, unresolved alias, shadow alias, parent
w/o policy, subzone w/ policy, wrong verdict_scale - each fail + the real dict re-linted
clean). **Rerun after any zone_dictionary.json edit.** Exit 0 pass / 1 contract violation /
2 file-or-parse problem.
