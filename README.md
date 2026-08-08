# Vita Nova Land — PULAU Atlas

A single combined field guide that ties every island sheet together, with a
persistent navigation wrapper so you can travel between islands (and back to the
cover) from anywhere — on desktop or phone. The workspace root is the deployable
site.

## Files

- **`index.html`** — atlas cover. Hero masthead, sticky **quick-jump chips**
  (islands · Land · Ledger · Plat), and a plate per island with a live lazy
  thumbnail. Bali is featured and marked *Start here*. Fine print:
  **Screening bands · not appraisals**.
- **`view.html`** — sheet viewer / nav wrapper. Hosts any map full-screen in an
  iframe with a persistent top bar:
  - **← Atlas** back to cover
  - **‹ ›** island hop (Shift+←/→ always hops islands)
  - **Land / Ledger / Plat** mode strip
  - **Link / Share** — copies (or shares) the live `sheet` · `mode` · `area` URL
  - **Islands** switcher (desktop dropdown / phone bottom sheet)
  - With a place open: **←/→** and **[/]** hop places · **Esc** closes the place
- **`serve.json`** — `cleanUrls: false` (required so `?mode=&area=` deep-links work)
  plus local `redirects` mirroring Cloudflare friendly paths
- **`_redirects`** — Cloudflare friendly paths: `/bali`, `/zoning`, `/lombok`,
  `/sumbawa`, `/sumba`, `/gili` → `view.html?sheet=…` (same rules in `serve.json`
  for `npx serve` local dev)
- **`lombok-map-build/`** — shared tooling: `npm run health` (smoke · bridge ·
  parity · meta sync dry · place UX wire)

## Sheets

| Key | Sheet | Real file |
|-----|-------|-----------|
| `bali` | **Bali** — the island | `pulau-bali/index.html` |
| `bali-zoning` | **Bali · Plat II** land zoning *(beta, living)* | `pulau-bali/plat2.html` |
| `lombok` | **Lombok** | `pulau-lombok-cloudflare-ready/index.html` |
| `sumbawa` | **Sumbawa** | `sumbawa-map/index.html` |
| `sumba` | **Sumba** | `pulau-sumba/index.html` |
| `gili` | **Gili** (three islets off Lombok) | `gili-islands/index.html` |

Five islands · six sheets · **235 priced places** (Bali 78 · Lombok 53 · Sumbawa 41 · Sumba 44 · Gili 19).

## Modes (per island sheet)

Discover · Rental · Buying · **Land** · **Compare** (ledger with Core mid · tenure).

Deep-link examples:

- `view.html?sheet=bali&mode=land&area=canggu`
- `view.html?sheet=lombok&mode=land&area=kuta_lombok`
- `view.html?sheet=gili&mode=land&area=tra_sunset`
- `view.html?sheet=sumba&mode=compare`
- `view.html?sheet=bali-zoning` (Plat II; Bali only)

Sheets mirror `mode` + `area` into their own URL on open/close; when framed they
post `atlas-state` (+ place name) so the chrome title bar and share link stay in sync.

## Land screening (honest copy)

Land bands are **screening data · not appraisals** — product-aware segment labels
(Interior · Core · Front vary by product), tenure notes, invest drivers, earth
choropleth, and a full compare ledger. Bali alone carries the living **Plat II**
zoning layer (still growing regency by regency). Always verify title / zoning at
GISTARU / OSS and on the ground.

## Smart mobile mobility

- **Back-track** always in the wrapper top bar (browser Back returns to cover).
- **Prev / next island** — arrows and ‹ ›; wraps; Shift+arrows force island hop
  even when a place panel is open.
- **Place hop** while a land/rental panel is open — map pans with the panel.
- **Island switcher** — phone bottom sheet with big rows; desktop dropdown.
- **Sticky chip bar** on the cover (Land / Ledger / Plat groups).
- Safe-area insets, larger tap targets, one responsive layout.

## Design choices

- **Pipeline-safe.** The wrapper hosts each map in an iframe rather than forking
  sheet source. Rebuilds live under each island folder; promote builders only
  after review.
- **Deep links survive.** Same-origin; chrome mirrors sheet · mode · area into
  the address bar. Place share buttons copy atlas URLs when framed.
- **Live thumbnails** on the cover are scaled iframes of the real maps.
- **House aesthetic** — PULAU paper palette, Antonio / Fraunces / JetBrains Mono.

## Local serve & health

```text
npx serve -l 8765 .          # or any static server; keep serve.json cleanUrls false
cd lombok-map-build && npm run health
```

`npm run health` runs: light smoke (235 places · ocean/hover · product · HTTP
deep-links) · atlas bridge smoke · Lombok pricing parity · multi-island land_meta
parity · meta sync dry-run · land_product live↔source dry-run · `wire_atlas_bridge`
· place UX wire audit.

Also: `npm run wire:bridge` · `npm run wire:place` · `npm run wire:all` (bridge then place) ·
`npm run export:land-product` (re-sync land_product.js from live after panel label edits).

## Deploy

Point Cloudflare Pages (or any static host) at this folder. `index.html` is the
landing cover; `view.html` is the nav host; `_redirects` adds the friendly paths.

Zoning and land bands remain a screening aid — not a survey, valuation, or legal advice.
