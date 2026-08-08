# Pulau Lombok Cloudflare Pages package

Sister site to the Pulau Bali map — same single-file app, built from real
boundary data (BPS/HDX kabupaten polygons, quantized ~13 m).

## Files
- `index.html` — the whole website (map, data, interactions inline).
- `_headers` — Cloudflare Pages response headers.
- `_redirects` — all paths fall back to the app homepage.

## Cloudflare Pages settings
Direct Upload: upload the ZIP; Framework preset: None; Build command: empty;
Output directory: `/`.

## Modes & places
- `/` opens Discover. `?mode=rental|buying|land|compare` deep-link pricing / ledger modes.
- **53 places** across west/south/north/east corridors (incl. Gilis and Gili Gede).
- Land bands are **screening data · not appraisals** — product-aware segments (Mandalika,
  Senggigi strip, Gili lease norms, …), tenure chips, Core mid on the compare ledger.
- A subset of corridors is marked `verified` for screening; most remain comps-style estimates.
- Atlas deep links: `view.html?sheet=lombok&mode=land&area=kuta_lombok`.

## Rebuild (does not auto-promote to this folder)
Source lives in `../lombok-map-build/`:
- `npm run assemble` → `out/site/index.html` (from Bali template + Lombok data)
- `npm run patch` → `out/site-patched.html` (refresh pricing/geo on live DEPLOYED copy)
- Both assert place UX (hop / focus / folio / close-area) and product land panel.
- Pricing parity: `npm run parity` · full suite: `npm run health`
- Promote out → this live sheet only after intentional review.
