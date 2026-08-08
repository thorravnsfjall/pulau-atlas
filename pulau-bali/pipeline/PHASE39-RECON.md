# Phase 3.9 recon — can Strategy A (PMTiles) actually be executed from this sandbox?
_2026-07-11, scheduled run. All findings below were verified live this session unless marked VERIFY-LATER. The 3.9 decision itself still fires at first real Badung merge (MERGE-QA emits the size gate); this doc pre-answers "is A even executable?" so the gate day is a decision, not a research project._

## The gate (masterplan §9)
- merged data **≤ ~50 MB / ~60k polygons → Strategy B** — keep the dependency-free SVG engine (built: plat2.html chunks + LRU eviction).
- **larger → Strategy A** — tile the data into a single PMTiles archive + MapLibre GL themed to the paper aesthetic; still a static Cloudflare site.

## Verdict up front
**Strategy A is sandbox-executable — but via a pure-Python tiler ("A′"), not tippecanoe.** Every A′ ingredient proved green end-to-end this run. tippecanoe itself is acquirable-but-impractical here (details below). Nothing in this recon changes the default: B while the data fits the gate; A′ is the proven fallback, tippecanoe an optional accelerator on Thor's own machine.

## Lane 1 — tippecanoe (canonical tiler): acquirable, impractical in-sandbox
- **Not in apt** (Ubuntu 22.04: `apt-cache policy tippecanoe` → empty).
- GitHub `felt/tippecanoe` **reachable** (`git ls-remote` OK); `g++ 11.4`, `make`, `git` all present → source build plausible.
- BUT: multi-minute C++ build vs the sandbox's **45-s-per-call cap** and **no background survival between calls** (memory-documented), and the sandbox **resets every session** (pip packages already reinstall per run) → tippecanoe would be a rebuild-every-session tax. **Not the lane.** If A ever needs tippecanoe-grade throughput, run it once on Thor's machine (Win: WSL/MSYS or prebuilt release) and drop the .pmtiles into the repo like any other build artifact.
- Deliberately NOT done this run: actual clone/build (time-box + restricted-fetch caution; ls-remote reachability is the honest datapoint).

## Lane 2 — pure-Python tiler "A′": PROVEN end-to-end
`pip install --break-system-packages mapbox-vector-tile pmtiles` (per-session, same norm as shapely/pyproj):
- **MVT encode/decode roundtrip green** — 2 toy zoning polys (R-2, K-1 w/ properties) → 161-B tile → decode returns both codes intact. API note: v2 signature is `encode(layers, default_options={"quantize_bounds": (...)})`; bare kwarg still works w/ DeprecationWarning — use `default_options` in the real tiler.
- **PMTiles write→read green** — gzip'd tile at z13 via `pmtiles.writer.Writer` (`write_tile(zxy_to_tileid(z,x,y), bytes)` → `finalize(header, metadata)` w/ `TileType.MVT` + `Compression.GZIP`, e7 bbox ints) → 407-B archive → `pmtiles.reader.Reader(MmapSource).get(z,x,y)` returns byte-identical tile; header sane (`addressed_tiles_count 1`).
- Toy-scale numbers only — **no extrapolation to real Badung sizes** (that's the gate's job with real MERGE-QA numbers).
- What A′ means we own (and keep control of): per-zoom shapely `simplify` thresholds (precision untouched at max zoom, per masterplan §10), per-tile clip, zone-code → MVT properties passthrough so the dictionary join stays viewer-side. All of that is normalize/merge-adjacent code we already write and selftest in this repo's style.

## Lane 3 — viewer vendoring: PROVEN
`npm pack` from the sandbox (registry reachable): **maplibre-gl@5.24.0** → `dist/maplibre-gl.js` 1 056 837 B + `dist/maplibre-gl.css` 70 024 B; **pmtiles@4.4.1** → `dist/pmtiles.js` (93 937-B tgz). Ship vendored copies in the zip — no CDN at runtime, "still a static Cloudflare site" holds, packager can gate them like any required file.
- Real cost if A fires: **+~1.1 MB JS** vs today's dependency-free SVG, and the paper aesthetic + plat2 UI (dossier, search, measure-in-are, coverage strip, WMS panel) must be re-wired onto MapLibre (hatching via sprites, Fraunces/Mono label styling, event plumbing). Budget it as a phase, not a patch.

## Deploy-target constraints (Cloudflare Pages, Direct Upload)
- PMTiles is a single archive fetched by **HTTP Range** requests. Pages is believed to serve ranges on static assets and to enforce a **~25 MiB per-file cap** — both from training knowledge, **VERIFY-LATER at decision time** (docs check or a 26-MB test asset + a curl -r probe against a deployed file).
- If the archive exceeds the cap → host the .pmtiles on **R2** (public bucket or custom domain) with the Pages site pointing at it. Note: MVT+gzip typically compresses source GeoJSON hard; data just past the 50-MB gate would likely produce an archive well under 25 MiB — the cap only bites at much larger volumes.

## Recommendation ordering (for gate day)
1. Gate says B → **stay B** (everything already built + browser-verified).
2. Gate says A → **A′ python tiler** + vendored MapLibre/pmtiles; write the tiler as `pipeline/tiler.py` with the same selftest discipline; verify Pages range+cap first, R2 as archive host if needed.
3. tippecanoe only if A′ throughput measurably fails on real data (then: build on Thor's machine, not in-sandbox).
