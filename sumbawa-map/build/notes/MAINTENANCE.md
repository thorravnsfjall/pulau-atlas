# PULAU Sumbawa — maintenance guide (for the recurring improvement task)

## What this is
`sumbawa-map/index.html` is a single-file interactive map of Sumbawa (West Nusa Tenggara),
built on the same engine as the user's Bali "PULAU" map. It is GENERATED — never edit
index.html by hand. Edit the data, then rebuild.

## Layout
- `build/template/pulau-engine.html` — the Bali engine template. DO NOT MODIFY.
- `build/data/regions_700x500.json` — real OSM kabupaten boundaries projected to the
  700x500 world (transform params inside). Regenerate only with better source data.
- `build/data/areas_content.json` — 30 areas: editorial (eyebrow/name/vibe/story/stats/tags),
  region, tier (S..E), marker (xy + label pos/anchor), pricing spec {coast, factor, notes},
  optional island_cell:true (area owns whole satellite rings only — run 19).
- `build/data/map_layout.json` — region labels/vibes, water labels, hint lands, volcanoes,
  terrain/highlands/reefs/roads decor, site strings & counts.
- `build/build.py` — builder. Run: `python3 build.py` from build/. Regenerates
  ../index.html, README, and ../pulau-sumbawa-cloudflare-ready.zip. It validates slugs,
  leftovers, and brace balance; it FAILS LOUDLY rather than emit a broken site.

## Rebuild + verify checklist (every change)
1. `cd build && python3 build.py` — must print "OK".
2. `node --check` both extracted <script> bodies (see snippet in IMPROVEMENT_LOG).
3. Render the overview PNG (snippet in IMPROVEMENT_LOG) and EYEBALL it:
   coastline intact, labels not colliding, no missing regions.
4. Update IMPROVEMENT_LOG.md with what changed and why (one dated entry per run).
5. Keep counts honest: if you add/remove areas, update AREA_ORDER in build.py AND
   site.count words / taglines / og_description / folio_total in map_layout.json.

## Known engine facts (verified)
- At overview zoom only region labels show; markers/area-shapes appear when a region is
  selected (CSS auto-generated per region key by the builder).
- Areas without a `pricing` spec gracefully fall back to the Discover panel in all modes.
- Area polygons are Voronoi cells seeded at marker xy, clipped to real kabupaten
  boundaries — inner cell borders are estimates; kabupaten borders are real OSM.
  Exception: island_cell:true areas (satonda, medang, rakit, moyo, sangeang) own whole
  island rings only; the mainland is re-partitioned among the remaining seeds (run 19).
  The flag must stay explicit — bima's mainland is TWO disconnected chunks (kota_bima
  splits it), so "seed on a non-main ring" does NOT imply island (see sanggar).
- Transform (lon/lat -> world): x = 40 + 239.360682*(lon-116.71535)*cos(-8.594647°),
  y = 126.936 + 239.360682*(-8.080512 - lat)  [y grows southward; verified against
  Tambora (342,167) and pancasila (298.8,168.0) — do NOT add a (-1)].
  Use it to place any new marker from real coordinates.

## Improvement backlog (pick 1–2 per run, smallest safe step first)
- [ ] Replace Voronoi area cells with real kecamatan (admin_level=6) polygons from OSM,
      one kabupaten at a time (Overpass; keep vertex budget ~similar).
- [ ] Add areas: Batu Gong beach (blocked: needs desa-polygon or OSM-node coords — name collisions
      & conflicting km markers in articles; see run-3 log).
      Done: Pancasila (run 2), Sanggar (run 4), Moyo Hulu w/ Ai Beling + Ai Renung (run 5),
      Sili & Maci / Tarano coast (run 6), Lawata & Amahami (run 9), Semongkat (run 10),
      Pulau Rakit (run 11), Kalaki / Panda beach (run 12), Rhee & Buer coast (run 13), Wane / Monta south coast (run 16), Pulau Medang (run 18).
- [ ] Leader-line labels (bukit-annotation pattern) for the tight KSB west-coast stack.
- [x] Pricing coverage: all 41 AREA_ORDER places now have `pricing` in areas_content.json (2026-08).
      Park/volcano islets use non-tradeable tenure notes — screening only.
- [x] build.py merges `content[a].land` (notes/tenure/zoning/access/water) and `content[a].invest`
      into PRICING so rebuilds keep land-panel enrichment (2026-08 durability pass).
- [x] build.py post-assert place UX (hop / focus / folio / close-area); auto-runs
      `lombok-map-build/wire_place_ux.mjs` if a rebuild strips them (2026-08).
- [ ] Verify pricing against listings/news; flip verified:true / land_recal only with sources; note them.
      (Run 17: KSB surf coast + Lakey re-tiered A→B against 2026 asks — lakey f1.0, maluk f1.1,
      sekongkang f1.2; kertasari/jelenga checked, already consistent. verified stays false
      everywhere unless land_recal is set: evidence is asking prices on bulk parcels, not transactions.)
- [ ] Refine roads to actual trans-Sumbawa alignment (OSM highway=trunk, simplified).
- [x] Satonda outer-reef dive label — DONE run 20: "◆ Satonda reef" stacked ABOVE the SATONDA
      marker label at (284.4, 119.5) anchor=middle; fitRegion pad clamps to 60u for dompu (minDim
      193.6 × 0.35 > 60) so the label is zoom-safe despite sitting 7.4u above the stored viewbox top.
- [ ] Mobile QA of takeover panel with long stories. (Trim sub-item DONE run 14:
      audited all 39 stories, max 108 words — no trims needed.)
- [ ] Spot-check facts with web search; correct stories where stale (done so far:
      Tambora 2,851 m; Amman smelter current (re-verified run 14); Sape ferries
      (Waikelo leg 2×/wk since 24 May 2026 resumption, run 14); Moyo nightly rates).
- [x] island_cell generator flag — DONE run 19 (satonda, medang, rakit, moyo, sangeang;
      guarded asserts in build.py; QA note: cairosvg ignores hsl() fills — use hex in renders).
- [ ] Refine sanggar marker to Kore town point if a settlement-level source becomes
      reachable (BMKG adm4 API, COD-AB desa polygon, SIMAS mosque db); current point is
      the klikresi desa-Kore point (-8.40996, 118.25006; its 321 m elevation suggests a
      desa centroid, possibly ~5 km inland of the bay-head kampung).

## Hard guardrails
- Never break the build: if build.py fails, revert your data edit and log it.
- Never invent precise prices as "verified"; unverified stays verified:false.
- Keep OSM attribution line in the colophon.
- Do not touch build/template/, regions_700x500.json transform, or engine JS via sed —
  all changes flow through data JSONs (layout/content) or build.py generators.
- Respect the file-sync quirk: after editing files, confirm the tail survived
  (files have been observed truncated by cloud sync; build.py's JSON loads catch this).
