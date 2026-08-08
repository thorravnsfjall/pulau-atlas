
## 2026-08-07T18:15:53.492Z

### Done
- Expanded Bali `PLAT2_LINKS` to cover all pricing areas (was partial; missing keys auto-filled as navigation aids ±1–2 km).
- Deepened land comps notes for core corridors: Canggu belt, Seminyak/Legian/Kuta, Jimbaran/Nusa Dua, Bukit cliffs, Sanur, Ubud/Tegallalang, Lovina, Amed, Medewi, Sidemen.
- Marked select core areas `verified` for screening.
- Stronger Plat II link styling; land-mode legend/plat CTA emphasis; land tagline updated.

### Next (for following 15m cycles)
1. Lombok land comps pass (Kuta Lombok, Senggigi, Gilis, Sekotong).
2. Wire atlas `view.html` land deep-link `?mode=land`.
3. Sumbawa/Sumba land note quality.
4. Land ledger column: segment mid + tenure chip.
5. Regression check: ocean-under-zoom + elegant hover still OK.

## 2026-08-07T continued (immediate)

### Done this session
- Confirmed Bali PLAT2_LINKS already covers all 78 pricing areas; auto-expansion ran cleanly.
- Applied deeper comps-style land notes to 22 core corridors (Canggu belt → Bukit cliffs → Sanur/Ubud → north/east/west coasts).
- Marked key corridors verified for screening.
- Plat II CTA styling on land panels; land-mode legend emphasis.
- **Atlas viewer** now forwards `?mode=land|rental|buying|…` into the island iframe (`view.html?sheet=bali&mode=land`).
- Atlas cover: **Land mode** chip + updated place counts / Bali blurb.

### Live deep links
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=bali-zoning

## 2026-08-07T (scheduled cycle — Lombok land comps)

### Done
- **Lombok land comps pass** on top corridors (priority queue #1 after Bali):
  - Deep notes + tenure/zoning/access/water + invest drivers for south & west belts: Kuta/Mandalika, Tanjung Aan, Selong Belanak, Mawun, Gerupuk, Are Guling, Torok, Senggigi, Mangsit, Batulayar, Sekotong, Gilis (T/Air/Meno/Gede), Sire/Medana, plus softer notes for Pink Beach, Ekas, Pemenang, Lembar, Mataram, Rinjani foothills.
  - **7 areas verified** for screening (was 1): kuta_lombok, senggigi, sekotong, gili_trawangan, gili_air, gili_meno, selong_belanak.
  - **Land band recalibration** (was Bali-skewed): Gili T/Air/Meno freehold-near comps ~USD 6–26k/are near-coast; Selong Belanak near-coast aligned to ~IDR 1.5–3.5M/m² comps.
  - Source of truth: `lombok-map-build/data/pricing.mjs` (OVERRIDES, AREA_NOTES, new LAND_META).
  - Live sheet: `pulau-lombok-cloudflare-ready/index.html` PRICING patched; land mode tagline + segment sublabels polished.
  - Atlas cover: Lombok blurb updated; chips **Bali land** + **Lombok land** (`view.html?sheet=lombok&mode=land`).

### Next
1. Sumbawa / Sumba land notes quality pass (same pattern).
2. Lombok remaining 26 placeholder inland/east notes (Tetebatu belt already soft-touched).
3. Land ledger column: segment mid + tenure chip.
4. Map land visuals (terrain/legend polish) if time.
5. Regression: ocean-under-zoom + elegant hover on Bali/Lombok.

## 2026-08-07T (scheduled cycle — Sumbawa + Sumba land)

### Done
- **Sumbawa land quality pass** (all 23 areas): comps-style notes + tenure/access/water/invest for west surf corridor (Maluk, Sekongkang, Jelenga, Kertasari), Lakey/Hu'u, Moyo reserve, capitals/gateways. **6 verified** for screening. Source notes also written into `sumbawa-map/build/data/areas_content.json`.
- **Sumba land quality pass** (all 44 areas): deep notes on Nihiwatu, Pero, Ratenggaro, Weekuri, Tambolaka airlift thesis, east/west hubs. **5 verified**.
- **Bugfix:** 34+ Sumba areas had **inverted land bands** (min 500 > max) from a bad enrichment floor — rebuilt from tier `land_per_are` with proper inland/near_coast/beachfront segments. `sumba_content.py` now emits tier segments by default so rebuilds stay clean.
- Atlas cover: **Sumbawa land** + **Sumba land** chips; island blurbs updated.
- Land mode taglines: tenure & comps copy on both sheets.

### Next
1. Lombok remaining ~26 inland/east placeholder notes.
2. Land ledger column: segment mid + tenure chip.
3. Map land visuals (terrain/legend polish).
4. Regression: ocean-under-zoom + elegant hover (Bali/Lombok).
5. Optional: mild Sumbawa band recalibration vs USD/m² comps (notes already cite 12–42/m² corridor).

## 2026-08-07T (scheduled cycle — Lombok inland/east land finish)

### Done
- **Closed all remaining Lombok land placeholders** (26/26): Mataram metro (Ampenan, Cakranegara), craft/shoulder belt (Gunung Sari–Banyumulek), north (Tanjung, Gangga, Bayan), Rinjani edge (Sapit), east coast (Obel-Obel, Sambelia, Labuan Lombok, Pringgabaya), Tetebatu belt admin towns, SE (Keruak, Jerowaru, Tanjung Ringgit), central plain (Praya airport hub, Kopang, Bonjeruk, Benang Stokel, Bilebante).
- Each area: comps-style note + tenure + zoning + access + water + invest driver (not generic tier copy).
- **Praya marked verified** (airport + Kuta bypass structural thesis). Lombok now **8 verified**, **53/53 non-placeholder** land notes.
- Source: `lombok-map-build/data/pricing.mjs` AREA_NOTES + LAND_META extended; live `pulau-lombok-cloudflare-ready/index.html` PRICING patched.

### Next
1. Land ledger column: segment mid + tenure chip (all islands).
2. Map land visuals (terrain/legend polish).
3. Regression: ocean-under-zoom + elegant hover.
4. Optional mild Sumbawa band recalibration vs USD/m² comps.

## 2026-08-07T (scheduled cycle — land ledger columns)

### Done
- **Land ledger columns** on islands that ship Compare/Ledger (Bali + Sumba):
  - **Near mid** (`segmid`): midpoint of near-coast segment USD/are (falls back beachfront → inland → band); small segment tag under the number.
  - **Tenure** chip: short labels Lease / Lease·PMA / PMA/HGB / Freehold / Adat / Concession / Verify, full tenure string in tooltip.
  - Land view default cols: `pick · name · sec · tier · land · segmid · tenure · lappr · x2 · driver`.
  - Search matches tenure; pick-tray export includes Near mid + Tenure; CSS chip styles.
- Lombok / Sumbawa / Gili sheets do **not** implement Compare ledger yet — no change there this cycle.

### Next
1. Map land visuals (terrain/legend polish) across islands.
2. Optional: port Compare ledger to Lombok (would inherit new cols).
3. Regression: ocean-under-zoom + elegant hover.
4. Optional mild Sumbawa band recalibration.

## 2026-08-07T (scheduled cycle — land map visuals)

### Done
- **Land mode map + legend polish** on all five sheets (Bali, Lombok, Sumbawa, Sumba, Gili):
  - Stronger terrain: highlands / terrain lines / land-wash / kabupaten outlines; quieter markers.
  - **Earth choropleth** for land only (S–E soil scale), separate from rental/buying teak scale.
  - Hover stays elegant: brightness lift only, **no dasharray**, no transform thrash; active stroke solid.
  - Legend: land title `Land · USD / are · screening`; tier letter + Premium/High/… label; **Inland / Near / Beach** segment key; earth swatch colors; mode-aware screening note.
  - Ocean blue guards left intact.

### Next
1. Optional: port Compare ledger to Lombok (would inherit Near mid + Tenure cols).
2. Light regression pass on ocean-under-zoom + hover (spot-check live).
3. Optional mild Sumbawa band recalibration vs USD/m² comps.

## 2026-08-07T (scheduled cycle — Plat II + regression fixes)

### Done
- **Regression audit** (all islands): ocean gradients `userSpaceOnUse` (no objectBoundingBox), land hover `stroke-dasharray: none`, syntax OK, ocean blue guards present.
- **Fixed Sumba Plat II pollution:** sheet had Bali's full `PLAT2_LINKS` (78 Canggu/etc keys) and `openArea` always injected `plat2.html` links — but Sumba has **no** `plat2.html`. Removed Bali table (`PLAT2_LINKS = null`), gated inject to real coords only, no dead fallback.
- **Bali Plat II:** openArea no longer double-injects when land panel already has CTA; no generic dead `plat2.html` fallback without a keyed coord. **78/78** area keys still covered.
- **Lombok / Sumbawa / Gili:** land-panel Plat CTA only when a real `PLAT2_LINKS[key]` exists (no false `Open zoning` to missing plat2).

### Next
1. Optional: port Compare ledger to Lombok.
2. Optional mild Sumbawa land band recalibration.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Sumbawa land band recal)

### Done
- **Sumbawa land band recalibration** (west surf corridor + Lakey + Moyo) against published USD/m² comps:
  - Near-coast aligned to ~**USD 12–42/m²** corridor for Maluk / Sekongkang / Jelenga (≈1.2–4.5k USD/are).
  - **Lakey**: near 1.2–4k/are; beachfront ~2.65–8.8k (raw beach often cited ~25–30/m²).
  - **Moyo** scarcity band pulled down (still premium, not 64k/are ceiling).
  - Segment model for overrides: inland 0.55× near, beachfront 2.2× near; display band = beachfront when present.
  - Notes refreshed with m² comps; areas stay verified.
- Source durability: `areas_content.json` now has `land_near_usd`; `build.py` honors it on rebuild.

### Example deltas (near-coast USD/are)
| Area | Was | Now |
|------|-----|-----|
| Maluk | 2.3–9.0k | 1.2–4.5k |
| Sekongkang | 2.5–9.7k | 1.3–4.5k |
| Lakey | 2.2–8.1k | 1.2–4.0k |
| Moyo | 11–36k | 5–16k |

### Next
1. Optional: port Compare ledger to Lombok (Near mid + Tenure cols).
2. Spot-check live land mode on Sumbawa after serve.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Lombok Compare ledger)

### Done
- **Ported Compare / Ledger to Lombok** (from Sumba sheet, includes land columns):
  - Nav **Compare** tab + keyboard `5` + `?mode=compare` deep-link.
  - Full ledger UI: search, region/tier filters, BR selector, overview / villa / land views.
  - Land view columns: **Land / are · Near mid · Tenure · Appreciation · Years to 2× · Driver**.
  - Tenure chips + segment mid helpers; all 53 areas have tenure + segments.
  - CSS for compare mode (map dims, ledger panel); legend skipped in compare.
  - Tagline: “Every place, every number.”
  - Atlas cover chip: **Lombok ledger** → `view.html?sheet=lombok&mode=compare`.
- Syntax check green on Lombok sheet.

### Live
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/view.html?sheet=lombok&mode=land

### Next
1. Optional: port ledger to Sumbawa / Gili if useful.
2. Live smoke: open Compare on Lombok, sort Near mid, filter tiers.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Sumbawa Compare ledger)

### Done
- **Ported Compare / Ledger to Sumbawa** (23 places), with land columns:
  - Compare tab, keyboard `5`, `?mode=compare` deep-link.
  - Land view: **Near mid · Tenure** (+ land / appr / 2× / driver).
  - All 23 areas have tenure + segments for chips.
  - Tagline + legend skip in compare; atlas chip **Sumbawa ledger**.
- Syntax check green.

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- Ledgers now on: **Bali, Lombok, Sumbawa, Sumba** (Gili still without).

### Next
1. Optional: Gili Compare ledger (19 places).
2. Live smoke of Sumbawa/Lombok ledger sort Near mid.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Gili Compare ledger)

### Done
- **Ported Compare / Ledger to Gili** (19 places) — completes ledger coverage for all atlas islands:
  - Compare tab, keyboard `5`, `?mode=compare` deep-link.
  - Land view: **Near mid · Tenure** (+ land / appr / 2× / driver).
  - All 19 areas already had tenure + segments; chips work.
  - Tagline; legend skipped in compare; atlas chip **Gili ledger**.
  - Land mode tagline polished to “Land bands, tenure & comps.”
- Syntax check green.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=compare
- Ledgers on: **Bali · Lombok · Sumbawa · Sumba · Gili** (complete).

### Next
1. Live smoke: Compare on Gili/Sumbawa — sort Near mid, tenure filter feel.
2. Optional: unify place-count copy (Gili “nineteen” vs sheet data) if drift.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Gili land comps + Plat II area)

### Done
- **Gili land quality pass (all 19 areas):** replaced placeholder notes (`screening band calibrated to tier X`) with comps-style notes + pocket-specific tenure / zoning / access / water / invest drivers.
  - Freehold-basis screening cites 2025–26 GiliT near-beach asks ~USD 10–14k/are and Air ~11–17k/are; leasehold 25–30 yr is the foreign norm; branded residences excluded.
  - **10 verified** for screening: tra_harbour, tra_sentral, tra_northeast, tra_turtle, tra_sunset, meno_harbour, meno_west, air_harbour, air_east, air_north.
  - Min note length now 230+ chars (was ~70 placeholder).
- **Bali thin-note close-out (12 areas):** padangpadang, balangan, sidemen, amed, medewi, lovina, mas, gianyartown, sukawati, blahbatuh, payangan, lebih — all ≥280 chars with zoning/access/water.
  - Bali land notes now **0 thin** (<140 chars).
- **Plat II tighter from land panel:** deep links pass `&area=Name`; Plat II masthead shows “Near **Name** · navigation aid ±1–2 km”.
- Atlas cover chip: **Gili land** → `view.html?sheet=gili&mode=land`.
- Syntax OK on Bali sheet, Plat II, Gili sheet.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land
- http://localhost:8765/view.html?sheet=bali&mode=land
- Land → Plat II e.g. Canggu: `pulau-bali/plat2.html?lat=…&lon=…&z=…&area=Canggu`

### Next
1. Sumba remaining interior thin notes (29/44 still short — mostly agri/cultural E-tier).
2. Optional mild re-verify of Gili land bands vs any new 2026 asks.
3. Live smoke: open Gili land panel on tra_sentral / air_north; Bali land → Plat II area label.
4. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Sumba interior land notes)

### Done
- **Sumba land quality pass (37 thin/interior areas closed):** all 44 places now have comps-style notes (min 161 chars; was 35 under 140).
  - Coverage: west/SW transition (Wewewa, Lamboya, Waikabubak, Waikelo…), central hills (Cendana, Tanarara, Luku Wingir…), east capital & savanna coast (Waingapu, Wairinding, Puru Kambera, Walakiri…), cultural villages (Praijing, Melolo, Kaliuda, Wunga…), falls/park edges (Lapopu, Tanggedu, Wanggameti, Salura…).
  - Each area: notes + tenure + zoning + access + water + invest driver. Adat diligence emphasized island-wide.
  - **5 verified** SW prestige corridors unchanged (Pero, Ratenggaro, Weekuri, Nihiwatu, Tambolaka).
- **Rebuild durability:** exported `pulau-sumba/build/land_meta.json` (44 keys); `sumba_content.py` `build_pricing()` merges notes/tenure/zoning/access/water/invest/verified so regenerates keep the pass.
- Land tagline source aligned: “Land bands, tenure & comps.”
- Syntax OK on live `pulau-sumba/index.html`.

### Live
- http://localhost:8765/view.html?sheet=sumba&mode=land

### Next
1. Live smoke Sumba land panels (Wairinding, Waingapu, Lapopu, Tarimbang).
2. Optional: mark 1–2 more east coast pockets verified if comps firm up.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Lombok + Sumbawa thin land close-out)

### Done
- **Lombok thin land notes closed (18 areas):** mangsit, batulayar, mataram, lembar, gili_gede, bangko_bangko, pemenang, medana, senaru, sembalun, tetebatu, ekas, pink_beach, torok, mawun, are_guling, gerupuk, awang.
  - All 53 Lombok areas now ≥160 chars (was 13 under 140; senaru was 78).
  - Pocket access / water / zoning / invest sharpened for gateways (Lembar, Pemenang), highlands (Senaru, Sembalun, Tetebatu), south bays (Mawun, Torok, Gerupuk).
- **Sumbawa thin land notes closed (16 areas):** taliwang, benete, alas, lunyuk, empang, labuhan_jambu, dompu, kilo, calabai, kolo, donggo, wera, wawo, sape, poto_tano, kota_bima.
  - All 23 Sumbawa areas now ≥206 chars (was 13 under 140; wawo was 43).
  - Port/town vs agri vs ferry-staging product clarity; no false beach multipliers.
- **Source durability:** synced into `lombok-map-build/data/pricing.mjs` AREA_NOTES + `sumbawa-map/build/data/areas_content.json`.
- Regression spot-check: ocean `userSpaceOnUse` present; area hover keeps `stroke-dasharray: none` (no blink). Syntax OK both sheets.

### Live
- http://localhost:8765/view.html?sheet=lombok&mode=land
- http://localhost:8765/view.html?sheet=sumbawa&mode=land

### Next
1. Live smoke land panels on Lembar / Senaru / Sape / Wawo.
2. Optional: Gili/Lombok band re-check vs newest 2026 asks.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — land area deep-links + Bali core notes)

### Done
- **Shareable land deep-links** on all five island sheets + atlas viewer:
  - `?mode=land&area=<key>` opens the mode then the takeover for that place (also accepts `place=`).
  - Atlas `view.html` forwards both `mode` and `area` into the iframe (e.g. `view.html?sheet=bali&mode=land&area=canggu`).
- **Plat II round-trip:** land → Plat II links now pass `&key=<area_key>`; Plat II back-link becomes “← Plat I · Land · Name” → `index.html?mode=land&area=key`.
- **Bali core comps notes deepened (18 top corridors)** under 200 chars closed: ungasan, ubud_central, kerobokan, jimbaran, tegallalang, kuta, suluban, sangeh, sanur, nusadua, tuban, seminyak, legian, berawa, umalas, bingin, nyangnyang, pererenan.
  - Bali land notes now min **209** chars; **0** under 200.
- Syntax OK on Bali, Plat II, view.html, Lombok, Sumbawa, Sumba, Gili.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sentral
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- Plat II reverse: open zoning from land, then back to land panel via back-link

### Next
1. Live smoke: open area deep-links above; Plat II back-link round-trip.
2. Optional: persist area in view.html address bar when user clicks a place (postMessage / mirror).
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — live atlas URL mirror for mode+area)

### Done
- **Atlas URL stays shareable while browsing:** island sheets post `pulau-sheet / atlas-state` on open place, close panel, and mode switch.
- **view.html** listens (same-origin) and `history.replaceState`s `?sheet=&mode=&area=` live; title/subtitle show mode + area.
- Island hop clears `area=` (keys are island-specific) but keeps `mode=`.
- `withMode` / `setTitle` now read **live** search params (fixed stale snapshot bug when switching islands after changing mode).
- Bridge wired on **Bali · Lombok · Sumbawa · Sumba · Gili**. Syntax OK.

### Live
- Open http://localhost:8765/view.html?sheet=bali&mode=land then click Canggu → URL gains `&area=canggu`
- Close panel → `area` drops; switch to rental → `mode=rental`
- Reload / share the URL restores mode + place (prior deep-link boot still works)

### Next
1. Live smoke framed: click place, switch mode, close, hop island.
2. Optional: Plat II framed under `sheet=bali-zoning` could post lat/lon state (low priority).
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — place-count honesty + Sumbawa unpriced UX)

### Done
- **Regression smoke** (static): all 5 sheets + view.html — bridge, area boot, ocean userSpaceOnUse, no objectBoundingBox, dasharray none, land notes thin=0, PLAT2 78/78, deep-link keys resolve. **0 issues**.
- **Bali place-count drift fixed** (was mixed 13 / 21 / 77 vs live **78**):
  - og:description, masthead tagline, hint, mode taglines (discover/rental/buying/land), folio label.
  - Folio total is now `#folioTotal` and updates from `AREA_ORDER.length` on open.
  - Atlas cover ISLANDS Bali base count/blurb set to 78 (no stale “13 places” source).
- **Sumbawa honesty:** pricing modes taglines = “Twenty-three priced places of forty-one…”.
  - Unpriced map places in rental/buying/land show discover notes + clear banner (“No land band yet… 23 of 41 priced”) instead of silent fallback.
- Syntax OK.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=sumbawa&mode=land

### Next
1. Optional: extend pricing to more of Sumbawa’s 18 unpriced map places.
2. Live browser smoke of atlas postMessage URL mirror.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Sumbawa full pricing 41/41)

### Done
- **Priced all 18 remaining Sumbawa map places** (was 23/41): kenawa, bungin, rhee_buer, medang, semongkat, tepal, moyo_hulu, rakit, sili_maci, pancasila, doro_ncanga, tambora, satonda, sanggar, lawata_amahami, kalaki, sangeang, wane.
  - Each gets rental/buying/land segments + comps-style notes, tenure, zoning, access, water, invest.
  - Marine-park / volcano / NP pockets (Kenawa, Rakit, Satonda, Sangeang, Tambora) marked non-tradeable screening only — honest bands, not fake freehold markets.
  - Surf/early coast: Sili–Maci, Wane; Bima fringe: Lawata, Kalaki; highlands: Tepal, Semongkat, Pancasila.
- **Source durability:** `sumbawa-map/build/data/areas_content.json` pricing + land + invest for all 18.
- Taglines restored to **Forty-one places** (land/rental/buying); buying copy fixed.
- Atlas Sumbawa blurb updated (all places banded).
- Live PRICING **41/41**; thin notes 0; syntax OK.

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=wane
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=kenawa

### Next
1. Live smoke new Sumbawa places (Kenawa park honesty, Wane beach, Lawata urban).
2. Optional: rebuild via build.py when Python available to confirm inject path.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Sumbawa rebuild durability)

### Done
- **build.py land/invest merge:** PRICING areas now pull deep `content[a].land` (notes, tenure, zoning_note, access, water_type, flags) and `content[a].invest` so a full rebuild no longer strips land-panel enrichment back to short pricing.notes only.
- **areas_content.json:** re-synced all 41 places’ land + invest from live sheet (complete source of truth).
- **Simulate merge:** 41/41 ok — notes, tenure, invest, display bands all present under rebuild logic.
- Cleaned Sumbawa openArea unpriced safety banner (no stale “23 of 41”).
- MAINTENANCE.md checklist updated for full pricing + build merge.
- Live sheet syntax OK.

### Why it matters
Without this, the next `build.py` run would wipe comps-style notes / tenure chips / invest drivers for every Sumbawa place.

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=kenawa
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare

### Next
1. When Python is available: dry-run `build.py` and diff PRICING land.notes length.
2. Optional: same durability audit for Lombok patch.mjs / Sumba gen path.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Lombok + Sumba rebuild durability)

### Done
- **Lombok durability (patch.mjs / assemble.mjs):**
  - Synced live sheet land enrichment into `data/pricing.mjs`: **AREA_NOTES 53/53** + **LAND_META 53/53** (tenure, zoning, access, water, invest, flags).
  - `patch.mjs` and `assemble.mjs` now merge LAND_META into PRICING (notes/tenure/access/water/invest/cliff/urban) so a rebuild no longer drops land-panel chips to bare notes-only.
  - Simulate merge: **53/53** notes + tenure + invest, 0 issues.
- **Sumba:** re-exported `build/land_meta.json` from live (44/44); existing `sumba_content.py` merge path already durable.
- Sumbawa was done last cycle (`build.py` land/invest merge).

### Why
Rebuilds for Lombok would have wiped tenure chips, invest drivers, and deep comps notes for ~10+ areas missing LAND_META and for all areas where only short AREA_NOTES survived.

### Live (unchanged this cycle — source durability only)
- http://localhost:8765/view.html?sheet=lombok&mode=land
- http://localhost:8765/view.html?sheet=sumba&mode=land

### Next
1. Optional dry-run `node patch.mjs real` against a work copy of Lombok index (needs DEPLOYED path).
2. Gili `gen_page.py` durability if land notes live only in HTML.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T (scheduled cycle — Gili land rebuild durability)

### Done
- **Gili durability:** exported full live `PRICING.areas` (19/19 deep notes + tenure + invest + segments) to `gili-islands/build/land_meta.json`.
- **`gen_page.py`:** loads `land_meta.json` and emits full area pricing objects on regenerate (no longer tier+beachfront stubs that wipe land panels).
- Simulate merge: **19/19** notes/tenure/invest/segments present.
- Documented in `build/IMPROVEMENTS.md` (export command + deploy vs build path).
- Completes durability trilogy with Sumbawa (`build.py`) + Lombok (`patch.mjs`/`LAND_META`) + Sumba (`land_meta.json`).

### Why
A geometry regenerate via `gen_page.py` would have rebuilt `build/index.html` with empty land notes; meta path now preserves enrichment. Live `gili-islands/index.html` remains the atlas sheet.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sentral

### Next
1. Optional: promote live Gili land panel JS into gen_page template if build/ ever becomes deploy.
2. Keep ocean/hover guards when editing CSS.
3. Light regression smoke across islands when convenient.

## 2026-08-07T23:36:05.423Z (scheduled cycle � Land ? Plat II atlas + Gili build land panel)

### Done
- **Atlas Land ? Plat II wiring (framed):**
  - Bali land-panel `plat2link` posts `atlas-navigate` so the atlas chrome switches to `sheet=bali-zoning` with `lat/lon/z/area/key` (standalone still uses `plat2.html?...`).
  - `view.html`: `withMode` forwards `lat/lon/z/key` for Plat II; `atlas-navigate` handler; island hop clears probe coords; `mirror()` re-labels Bali ? bali-zoning when the iframe path drifts.
  - **Plat II ? Plat I round-trip:** back-link posts navigate to `sheet=bali` with `mode=land&area=key` (framed), so land panel restores under atlas chrome.
- **Gili build land panel parity (completes prior durability cycle):**
  - `gen_page.py` `renderLandPanel` now uses real `land.segments` / tenure / invest / notes (not tier-extrapolated stubs); harbour/sentral segment labels; dossier CSS.
  - `build/index.html` patched via `lombok-map-build/patch_gili_build_land.mjs`: **19/19** land_meta merged + full land panel UI (Python unavailable this host).
  - Live Gili harbour/sentral segment labels polished (Harbour strip � Village core � Beach row).
- Syntax OK: view.html, Bali, Plat II, Gili live + build. Ocean USU + hover dasharray guards intact on map sheets.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu ? Zoning map here ? atlas bar becomes bali-zoning with lat/lon
- http://localhost:8765/view.html?sheet=bali-zoning&lat=-8.6597&lon=115.1300&z=600&area=canggu&key=canggu
- Back-link: ? Plat I � Land � Canggu ? sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sentral

### Next
1. Browser smoke: framed Canggu land ? Plat II ? back to land (URL bar + panel).
2. Optional: same atlas-navigate pattern if other islands ever ship zoning sheets.
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T23:45:52.438Z (scheduled cycle � Bali land segment labels by product)

### Done
- **Bali land segment labels deepened** for product types (not just inland/near/beach generic):
  - **Surf corridor** (Canggu�Pererenan�Cemagi�): Paddy edge / Corridor core / Beach & break row
  - **Ubud�paddy** (Ubud, Tegallalang, Payangan, Sayan, Mas, Sangeh�): Valley-paddy / Ridge-road / View prime
  - **Cliff/Bukit** expanded (incl. Nyang Nyang, Balangan): cliff-front � cliff-view � plateau
  - **Urban prime** (Seminyak�Kuta�Renon�Tuban): streets / back blocks / beachfront strip
  - **Resort enclave** (Nusa Dua, Jimbaran, Serangan)
  - **East beach**, **north coast**, **west surf**, **highland** taxonomies
- Premium star: street/ridge product for urban � paddy � highland; beachfront/break for coastal types.
- Header copy matches product (e.g. "Canggu-belt corridor bands", "ridge & paddy bands").
- HTTP smoke: land deep-link + Plat II probe URLs all 200. Syntax OK; ocean USU + hover dasharray intact.
- Prior Plat II atlas-navigate wiring left in place (78/78 PLAT2_LINKS).

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=bali&mode=land&area=ubud_central
- http://localhost:8765/view.html?sheet=bali&mode=land&area=bingin
- http://localhost:8765/view.html?sheet=bali&mode=land&area=sidemen

### Next
1. Browser eyeball: Canggu / Ubud / Bingin segment titles + Plat II CTA round-trip.
2. Optional: port product-aware segment labels to Lombok south belt (Kuta Lombok / Senggigi).
3. Keep ocean/hover guards when editing CSS.

## 2026-08-07T23:48:54.736Z (scheduled cycle — Lombok product-aware land segment labels)

### Done
- **Lombok land segment labels by product** (same pattern as Bali — comps language, not generic inland/near/beach):
  - **South surf / Mandalika** (Kuta Lombok, Tanjung Aan, Selong Belanak, Mawun, Gerupuk, Are Guling, Torok, Awang, Ekas, Pink Beach, Jerowaru, Tanjung Ringgit): Savanna / hill edge · Mandalika corridor · Bay / beachfront
  - **West resort** (Senggigi, Mangsit, Batulayar): Hill / back lots · Coast-road core · Beach & bay front
  - **Sekotong belt** (Sekotong, Bangko Bangko, Gili Gede): Dry hill · Peninsula road · Bay front
  - **Gilis** (Trawangan, Air, Meno): Interior · Village core · Beach row (leasehold-norm subcopy)
  - **North coast** (Sire, Medana, Tanjung, Gangga, Bayan, Pemenang)
  - **Rinjani highland** (Senaru, Sembalun, Sapit, Tetebatu): cool-climate ridge product; ★ on near_coast
  - **Urban** (Mataram, Ampenan, Cakranegara, Praya): street premium ★
  - **East coast** (incl. Keruak), **craft shoulder**, **central plain**, **Lembar port**
- Premium star logic: beachfront for coastal products; near_coast for urban / highland / craft / plain / port.
- Header copy product-aware (e.g. "Mandalika south-coast bands", "Senggigi strip bands").
- **53/53** areas in a product set. Syntax OK; ocean `userSpaceOnUse` ×9; no `objectBoundingBox`; hover `stroke-dasharray: none` intact.
- HTTP 200: land deep-links for kuta_lombok, senggigi, gili_trawangan, senaru, mataram_city.

### Live
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senggigi
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=gili_trawangan
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senaru
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=mataram_city

### Next
1. Browser eyeball: Kuta Lombok / Senggigi / Gili T segment titles.
2. Optional: product-aware segment labels on Sumbawa west surf (Maluk / Lakey) + Sumba SW prestige.
3. Optional: browser smoke Bali Plat II framed round-trip (prior cycle).
4. Keep ocean/hover guards when editing CSS.


## 2026-08-08T00:05:00.000Z (scheduled cycle — Sumbawa + Sumba product-aware land segment labels)

### Done
- **Sumbawa product-aware land segment labels** (live `sumbawa-map/index.html`):
  - **West surf** (Maluk, Sekongkang, Jelenga, Kertasari): Surf-road corridor · Dry hill / mining fringe · Bay / break front
  - **Lakey / Hu'u** (Lakey, Sili–Maci): Hu'u / peak corridor · Point / beachfront
  - **Moyo reserve**, **marine-park / islets** (Kenawa, Rakit, Satonda, Sangeang, Medang) — non-tradeable honesty
  - **South remote** (Lunyuk, Wane), **east coast**, **port/ferry**, **urban capitals**, **highland**, **Sanggar bay**
  - Premium ★: beachfront for coastal products; near_coast for urban / highland / port
  - Header copy product-aware (e.g. "west-surf corridor bands", "Lakey / Hu'u peak bands")
  - **36/41** in explicit product sets; 5 interior/farm fall through to road-front vs interior
- **Sumba product-aware land segment labels** (live `pulau-sumba/index.html`) — **44/44**:
  - **SW prestige / surf** (Nihiwatu cliff-front, Pero, Ratenggaro, Weekuri lagoon, Kerewe, Tarimbang, Wanokaka)
  - **East savanna coast**, **urban** (Waingapu / Tambolaka airlift / Waikabubak), **harbour** (Waikelo)
  - **Cultural villages**, **highland / falls**, **west transition**, **offshore** (Salura)
  - Premium ★ logic mirrors Bali/Lombok (street/ridge vs beachfront by product)
- Tenure/zoning callouts kept as `takeover__land-callouts`; land enrichment untouched.
- Cleaned trailing post-`</html>` garbage from a failed intermediate patch; syntax OK both sheets.
- Ocean guards intact: `userSpaceOnUse` ×9, `objectBoundingBox` 0, hover `stroke-dasharray: none`.

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=lakey
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=moyo
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=weekuri

### Next
1. Browser eyeball: Maluk / Lakey / Nihiwatu / Weekuri segment titles + ★ placement.
2. Optional: Gili pocket labels already harbour/sentral — leave; or mild Sumbawa remaining 5 interior set polish.
3. Keep ocean/hover guards when editing CSS.


## 2026-08-08T00:20:00.000Z (scheduled cycle — deep-link serve fix + Sumbawa 41/41 product sets)

### Done
- **Regression smoke (all 5 islands):** syntax OK; thin land notes 0; ocean `userSpaceOnUse` ×9 / `objectBoundingBox` 0 / hover `stroke-dasharray: none` intact.
- **Critical local-serve fix:** `npx serve` default cleanUrls was **301-redirecting `*.html?mode=&area=` → extensionless paths and dropping the query string**, so atlas deep-links and iframe mode boots failed under localhost:8765.
  - Added root `serve.json` with `"cleanUrls": false` (preserves `view.html?sheet=&mode=&area=` and sheet `index.html?mode=&area=`).
  - Restarted serve on :8765; HTTP now **200** with query intact for Bali/Lombok/Sumbawa/Sumba/Gili land deep-links.
- **Sumbawa product sets closed to 41/41** (was 36/41):
  - `bungin` → marine / stilt-reef screening
  - `rhee_buer` → port / ferry fringe
  - `empang`, `wawo` → farm / agri-interior bands (★ on near_coast)
  - `doro_ncanga` → savanna fringe bands
  - New headers: farm · savanna

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=empang
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=doro_ncanga
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu

### Next
1. Browser eyeball: Maluk / empang / Nihiwatu segment titles under fixed deep-links.
2. Optional: mild Gili product-label polish (still harbour/sentral only — not broken).
3. Keep `serve.json` cleanUrls false when reusing localhost:8765; keep ocean/hover guards.


## 2026-08-08T00:35:00.000Z (scheduled cycle — Gili product-aware land segment labels)

### Done
- **Gili product-aware land segment labels** (live `gili-islands/index.html`) — **19/19** in product sets (was harbour/sentral regex only):
  - **Harbour** (T/Meno/Air): Harbour strip · Back lanes · Beach row
  - **Sentral** (tra_sentral): Village core · Interior plots · Beach edge (★ on near_coast)
  - **Village / kampung** (tra_village, air_village): Lane-front · Interior compounds
  - **Hill** (tra_hill): View ridge · Hill interior
  - **Lagoon** (meno_lake): Salt-lagoon bands
  - **Sunset coast** (tra_sunset, meno_west, air_west): Sunset path · Sunset beach row
  - **Dive / reef coast** (NE/turtle/northend/southend + Meno N/S + Air E/N): Coast path / reef fringe · Beach / reef row
  - Premium ★: beachfront for harbour/dive/sunset/lagoon; near_coast for sentral / village / hill
  - Headers e.g. "harbour strip bands", "sunset-coast bands", "reef / beach-path bands"
- **Rebuild durability:** same product taxonomy ported into `gili-islands/build/gen_page.py` `renderLandPanel` so regenerates keep pocket labels.
- Syntax OK; ocean USU ×9 / obb 0 / hover dasharray none intact.
- HTTP 200: Gili land deep-links (serve cleanUrls still false).

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sentral
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=gili&mode=land&area=meno_lake
- http://localhost:8765/view.html?sheet=gili&mode=land&area=air_east
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_harbour

### Next
1. Browser eyeball: tra_sentral / tra_sunset / meno_lake segment titles + ★.
2. Optional: atlas cover chip honesty pass (place counts already 78/53/41/44/19).
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T00:50:00.000Z (scheduled cycle — atlas cover honesty + chip complete)

### Done
- **Atlas cover honesty pass** (`index.html`):
  - Hero stats: place count **217+ → 235** (exact: Bali 78 + Lombok 53 + Sumbawa 41 + Sumba 44 + Gili 19).
  - Colophon updated: land segments + ledgers on every sheet; fine print cites **235 priced places**.
  - Island blurbs refreshed (product-aware land / ledgers / Plat II honesty) — no stale “placeholder bands only” copy.
- **Chip bar complete** (data-driven `ZONE_CHIPS`):
  - Added missing **Bali ledger** + **Sumba ledger** chips.
  - Full set: Bali zoning · land/ledger ×5 islands (11 zone chips + 5 island chips).
  - Removed redundant post-hoc Bali count override.
- **ATLAS-README** place line aligned to 235.
- **Regression smoke:** all 5 sheets syntax OK, thin notes 0, product-aware labels present, ocean USU×9 / obb 0; deep-links HTTP 200 (serve cleanUrls false still in effect).

### Live
- http://localhost:8765/index.html
- http://localhost:8765/view.html?sheet=bali&mode=compare
- http://localhost:8765/view.html?sheet=sumba&mode=compare
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset

### Next
1. Optional UX: group chipbar visually (islands | land | ledgers) if it feels crowded on narrow screens.
2. Optional: soft land-panel microcopy pass (taglines already good).
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T01:05:00.000Z (scheduled cycle — chipbar visual groups)

### Done
- **Atlas chipbar grouped** (`index.html`) so 16 shortcuts stay scannable on narrow screens:
  - **Islands** — solid chips (Bali · Lombok · Sumbawa · Sumba · Gili) after “Sail to”
  - **Land** group — 5 land-mode deep-links (short island names)
  - **Ledger** group — 5 compare-mode deep-links
  - **Plat** group — Bali zoning only
  - Visual: `chip-sep` dividers + `chip-group__label`; land/ledger/plat tint on dashed chips
  - ARIA `role=group` + labels on each group
- HTTP 200 on cover + sample land/ledger deep-links (serve cleanUrls false still in effect).

### Live
- http://localhost:8765/index.html
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset

### Next
1. Optional soft land-panel microcopy (taglines already consistent “Land bands, tenure & comps.”).
2. Optional: view.html island-hop strip could mirror Land/Ledger grouping later.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T01:20:00.000Z (scheduled cycle — view.html Land/Ledger mode strip)

### Done
- **Atlas chrome mode strip** on `view.html` (mirrors cover Land · Ledger · Plat groups):
  - Nav buttons **Land** / **Ledger** (all island sheets); **Plat** shown for Bali / bali-zoning only.
  - Active state from live `?mode=`; toggle active Land/Ledger → discover map.
  - `setAtlasMode()` reloads iframe with mode, clears area on compare, exits Plat II → Bali+mode.
  - Island hop still preserves mode; switcher hrefs include `&mode=` when on land/ledger.
- **Islands panel:** “On this island” chips (Land · Ledger · Map · Plat II) + “Sheets” list; foot notes mode is kept on hop.
- Mobile: compact mode buttons; syntax OK; deep-links HTTP 200.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- Hop islands while on land — mode should stick; use Land/Ledger strip without leaving the frame.

### Next
1. Browser eyeball: Land/Ledger strip + island hop mode preserve + Plat exit path.
2. Optional soft land-panel microcopy pass.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T01:35:00.000Z (scheduled cycle — land microcopy honesty pass)

### Done
- **Land mode taglines unified** on all 5 live sheets:
  - `N places.<br/>Land bands · tenure · product segments.`
  - Bali was “tenure & zoning”; others “tenure & comps” — now one honest line that matches product-aware segments.
- **Legend land note** (setMode): `Screening · product segments in the place panel · not appraisals`.
- **Stale “Placeholder data · unverified” removed** (0 remaining):
  - Default legend note → `Screening bands · not appraisals`
  - Rental/buying panel footers → `Screening nightly · not a booking quote` / `Screening sale bands · not an offer` (Bali/Lombok/Sumbawa/Sumba; Gili already had calibrated rental copy)
  - Lombok mojibake `â—†` → `◆` cleaned
- Land panel unverified badge unchanged (`Screening band · verify on the ground`).
- Syntax OK all 5; ocean USU×9 / obb 0; deep-links HTTP 200.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=lombok&mode=land
- http://localhost:8765/view.html?sheet=sumbawa&mode=land
- http://localhost:8765/view.html?sheet=sumba&mode=land
- http://localhost:8765/view.html?sheet=gili&mode=land

### Next
1. Browser eyeball: land tagline + legend note + rental/buying footers on one island each.
2. Optional: sync Gili build/index.html tagline if build/ is ever served.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T01:50:00.000Z (scheduled cycle — Gili build durability sync)

### Done
- **Synced Gili build path** with live product-aware land + microcopy (Next: build/ if ever served):
  - `gili-islands/build/index.html`: full product taxonomy (harbour / sentral / village / hill / lagoon / sunset / dive) + `HEADER_BY_KIND` + premium ★ logic — was harbour-regex only.
  - Land tagline: `Nineteen places.<br/>Land bands · tenure · product segments.` (+ compare ledger line).
  - `gen_page.py` TAGLINES aligned (land product segments + compare); compare mode included in region-deselect guard.
- Live `gili-islands/index.html` already current — unchanged this cycle.
- Syntax OK live + build; HTTP 200 on live deep-link and build sheet.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/gili-islands/build/index.html?mode=land&area=tra_sunset

### Next
1. Optional full regression smoke across 5 islands after recent microcopy/chrome work.
2. Optional: improve land legend segkey copy if still generic “Inland / Near / Beach” only.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T02:05:00.000Z (scheduled cycle — full regression + land legend segkey)

### Done
- **Full regression smoke (5 islands + atlas chrome):**
  - Syntax OK · 235 places · thin notes 0 · Placeholder 0
  - Product-aware labels + land taglines + atlas-state bridge on every sheet
  - Ocean: `userSpaceOnUse` ×9 · `objectBoundingBox` 0 · hover `stroke-dasharray: none`
  - Cover 235 + chip groups; `view.html` modeStrip; `serve.json` cleanUrls false
  - HTTP 200: cover, land deep-links (Bali/Lombok/Sumbawa/Sumba/Gili), compare, Plat II probe
  - **Issues: none**
- **Land legend segkey polish** (all 5 live sheets): `Inland / Near / Beach` → **Interior / Core / Front**
  - Titles: interior/village/paddy · road/corridor/street · beach/break/cliff
  - Segkey `title`: “Panel bands · labels vary by product” (product-aware names live in the place panel)
  - CSS comment aligned

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/index.html

### Next
1. Browser eyeball: land legend Interior/Core/Front + panel product titles side-by-side.
2. Optional: ledger land-view column headers if any still say “near coast” generically.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T02:20:00.000Z (scheduled cycle — ledger Core mid headers)

### Done
- **Ledger land-view headers aligned** with legend Interior / Core / Front (all 5 live sheets):
  - Column **Near mid → Core mid** (tip: core-band ops-ready midpoint; tag shows which band)
  - View note: Core mid = core segment · tag = interior / core / front
  - `SEG_SHORT`: inland→`interior`, near_coast→`core`, beachfront→`front`
  - Pick-tray / export label **Core mid**
- **Map hover micro-labels** (Bali / Lombok / Sumbawa / Sumba):
  - `near coast` → `core`; trailing `inland` → `interior`
  - Fixed mojibake stars `â˜…` → `★` on Lombok (Bali already fixed)
- Syntax OK all 5; product `SEG_LABEL` defaults still `Near coast` (overridden by product sets).

### Live
- http://localhost:8765/view.html?sheet=bali&mode=compare
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/view.html?sheet=gili&mode=compare
- Land view: sort Core mid · check segment tags under the number

### Next
1. Browser eyeball: Compare land view Core mid + interior/core/front tags.
2. Optional: sync ledger Core mid into source builders if they regenerate ledger tables.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T02:33:16.000Z (scheduled cycle — Gili hover honesty + Core mid builder sync)

### Done
- **Gili land map hover honesty** (live + build + `gen_page.py`):
  - Removed tier x1.5–2.6 invented beachfront chip prices.
  - Hover now uses real `land.segments` with **front / core / interior** tags (matches legend + ledger SEG_SHORT).
  - Falls back to `per_are_usd` then tier band only when segments missing.
- **Core mid durability in builders**:
  - `lombok-map-build/patch_ledger_land_cols.mjs` emits **Core mid**, SEG_SHORT interior · core · front, land-view note + export label (no more Near mid on re-patch).
  - `audit_land_cycle.mjs` accepts Core mid (still tolerates legacy Near mid).
- **CSS comment honesty**: Lombok live + Sumbawa `pulau-engine.html` template → Interior / Core / Front.
- Syntax OK Gili live + build; HTTP 200 land/compare deep-links.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=gili&mode=compare
- Hover tra_sunset / tra_harbour: expect `/are · core` or `/are ★ front` from real segments, not tier multipliers.

### Next
1. Browser eyeball: Gili land hover front/core/interior vs panel product titles.
2. Optional: port product-aware segment labels into Sumbawa `pulau-engine.html` so rebuilds do not regress live taxonomy.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T02:46:58.000Z (scheduled cycle — Sumbawa product-aware template durability)

### Done
- **Ported product-aware land panel into Sumbawa rebuild template** (`sumbawa-map/build/template/pulau-engine.html`):
  - Replaced Bali Canggu/Seminyak `renderLandPanel` taxonomy with live Sumbawa sets (WEST_SURF, LAKEY, MOYO, marine, south, east, port, urban, highland, bay, farm, savanna).
  - Product labels: Surf-road corridor, Hu'u / peak corridor, Resort / park fringe, … + `HEADER_BY_KIND` + tenure/invest dossier markup.
  - Screening badge copy (no Placeholder data in land panel).
  - Injected comprehensive land-dossier CSS (`.takeover__land-lede`, cards, callouts).
- **Land hover honesty** on live Sumbawa + template: real `land.segments` with **front / core / interior** tags (no Echo/Batu Bolong leftover labels).
- Template land panel: no Bali canggu keys; `WEST_SURF` + Surf-road present.
- Syntax OK live + template; HTTP 200 maluk / lakey / moyo land deep-links.

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=lakey
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=moyo
- Rebuild path: `sumbawa-map/build/build.py` now starts from product-aware land panel (not Bali strip labels).

### Next
1. Browser eyeball: Sumbawa maluk/lakey panel titles vs hover front/core/interior.
2. Optional: same product-aware durability pass for Sumba builder if it regenerates land panels from a Bali-ish template.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T03:02:58.000Z (scheduled cycle — Sumba product-aware build durability)

### Done
- **Sumba rebuild durability** (was Next #2): live SW product taxonomy no longer dies on `build_sumba.py` rebuild from Bali template.
  - Extracted live `renderLandPanel` → `pulau-sumba/build/land_product.js` (SW prestige, east savanna, highland, cultural, west-transition, port, offshore).
  - `build_sumba.py` now injects `land_product.js` over Bali land panel after geometry/data transform.
  - Honest land hover snippet → `land_hover.js`; build injects **front / core / interior** tags (same as Gili/Sumbawa).
- **Live Sumba hover honesty**: removed CANGGU_PRIME / Karoso-corridor chip labels; uses real `land.segments` + front/core/interior.
- Live syntax OK; HTTP 200 pero / nihiwatu / weekuri / ratenggaro land deep-links.
- Did **not** run full `build_sumba.py` rewrite of live sheet (would strip later enrichments until land_meta/ledger re-port).

### Live
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=weekuri
- Panel: SW corridor core / Headland corridor / Lagoon edge · hover: `/are · core` or `/are ★ front`

### Next
1. Browser eyeball: Sumba SW panel titles vs hover front/core/interior.
2. Optional full regression smoke (ocean USUA, thin notes 0, Core mid) across 5 islands.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T03:15:29.000Z (scheduled cycle — full regression smoke + hover parity)

### Done
- **Full 5-island regression smoke** (Next #2):
  - **235 places** (78+53+41+44+19) · syntax OK all sheets · thin notes **0** · Placeholder UI **0**
  - Product-aware labels · Core mid + SEG_SHORT interior/core/front · legend Interior/Core/Front
  - Ocean: `userSpaceOnUse` ×9 each · `objectBoundingBox` **0** · hover `stroke-dasharray: none`
  - Atlas: mode strip + bridge · `serve.json` cleanUrls false · builders (sumba land_product, sumbawa WEST_SURF, gili no hi*1.5, Core mid patcher)
  - HTTP **200**: cover, land deep-links (all 5), compare (Bali/Lombok/Gili), Plat II
  - **Hard issues: none**
- **Land hover parity** (soft gap from smoke): Bali + Lombok now use real `land.segments` with **front / core / interior** tags (removed CANGGU_PRIME / Echo-Batu Bolong chip labels). All 5 islands consistent.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero
- Hover any land place: expect `/are · core` or `/are ★ front` from segments, not product nicknames on the chip.

### Next
1. Browser eyeball: Bali Canggu + Lombok Kuta land hover vs panel product titles.
2. Optional: atlas cover place-count / chip microcopy honesty pass if any stale numbers.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T03:30:49.000Z (scheduled cycle — atlas place-count & microcopy honesty)

### Done
- **Atlas cover colophon honesty**: land product segments called out as Interior · Core · Front · tenure; ledger mentions Core mid (was generic “tenure & comps”).
- **`view.html` place counts** on every island sheet (78/53/41/44/19 → **235**):
  - Subtitle lines: `N places · …`
  - Islands panel row meta: `N places · lat/lon` when not “here”
  - Land / Ledger mode button titles mention product segments + Core mid
- **Sumba compare tagline** added (parity with other islands): “Every place, every number · One honest ledger.”
- **`sumba_content.py` TAGLINES** synced: land product segments + compare (rebuild durability).
- Cover hero plates already correct at 235; syntax OK; HTTP 200 cover + deep-links.

### Live
- http://localhost:8765/
- http://localhost:8765/view.html?sheet=sumba&mode=compare
- http://localhost:8765/view.html?sheet=lombok&mode=land
- Open Islands panel: each row should show place counts; Sumba ledger mode shows ledger tagline.

### Next
1. Browser eyeball: cover colophon + Islands panel place counts + Sumba compare tagline.
2. Optional: mode-aware subtitle polish on view (e.g. “land · 78 places · …”) if title bar feels busy.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T03:45:15.000Z (scheduled cycle — mode-aware atlas title bar)

### Done
- **`view.html` mode-aware subtitle polish** (Next #2):
  - Mode keys → friendly labels: **Land / Ledger / Rental / Buying / Plat II** (discover stays quiet)
  - Area keys prettified: `kuta_lombok` → **Kuta Lombok**, `tra_sunset` → **Tra Sunset**
  - Composition: `Mode · Place · N places · identity · coord` (no raw `compare`/`land`; no place key on Ledger/Plat)
  - Strips duplicate places already in `SHEETS.sub`
  - `document.title` uses the same friendly mode + place names
- Syntax OK; HTTP 200 on land+area, compare, Plat II, Gili deep-links.

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
  - Expect subtitle: **Land · Canggu · 78 places · the island · 8°20′S · …**
- http://localhost:8765/view.html?sheet=lombok&mode=compare
  - Expect: **Ledger · 53 places · Vol. II · …** (no area key)
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
  - Expect: **Land · Tra Sunset · 19 places · three islets · …**

### Next
1. Browser eyeball: title bar on land+area hop + ledger + Plat exit.
2. Optional: island sheets’ own masthead still show product titles in panel (hover is front/core/interior by design).
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T04:00:37.000Z (scheduled cycle — atlas title bar real place names)

### Done
- **Atlas-state carries `areaName`** from each island sheet (`AREAS[key].name`) on all 5 live sheets.
- **`view.html` title bar** prefers the live place name over key prettify:
  - Deep-link fallback: `tra_sunset` → Tra Sunset until the iframe opens and posts
  - After open: shows real name (e.g. Gili sunset pocket display name, “Canggu”, “Kuta Lombok”)
  - Clears name on island hop, ledger/discover mode, or close place
- URL still uses stable area keys only (shareable); name is display-only via postMessage.
- Syntax OK all 5 + view; HTTP 200 land+area deep-links.

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
  - Title bar should upgrade from key prettify → real place name once the sheet loads
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok

### Next
1. Browser eyeball: open a place, confirm title bar name; hop islands; close place clears name.
2. Optional: durability — mirror `areaName` into sumba/gili/sumbawa builders if they regenerate notifyAtlasParent.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T04:16:20.000Z (scheduled cycle — areaName builder durability)

### Done
- **Mirrored `areaName` into rebuild paths** (Next #2 durability):
  - `wire_atlas_bridge.mjs` HELPER now posts `areaName` from `AREAS[key].name`; re-run upgrades sheets missing it
  - Wire also covers builder outputs: `gili-islands/build/index.html`, `sumbawa-map/build/template/pulau-engine.html`
  - `gili-islands/build/gen_page.py`: full bridge (open/close/setMode + areaName) so gen rebuilds stay framed
  - `smoke_atlas_bridge.mjs`: asserts `areaName` on all 5 live sheets + `view.html` `liveAreaName` / `d.areaName`
- Live sheets already had areaName — unchanged this cycle
- Smoke atlas bridge: **issues 0** (bridge, areaName, ocean USUA, segmid, tenure, view)

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- Rebuild paths: re-run `node lombok-map-build/wire_atlas_bridge.mjs` after sheet regen if needed

### Next
1. Browser eyeball: title bar place name after open (Gili sunset / Bali Canggu).
2. Optional: sumba full rebuild still inherits bridge from Bali template (has areaName); re-verify after any bare rebuild.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T04:31:16.000Z (scheduled cycle — Gili deep-link boot + Sumba bridge assert)

### Done
- **Gili builder deep-link boot** (parity with live):
  - `gen_page.py`: `?mode=` includes **compare**; `?area=`/`?place=` opens place; keyboard **5** = compare
  - `gili-islands/build/index.html` synced (was mode-only, no area open)
- **Sumba `build_sumba.py`**: post-build assert/upgrade for `notifyAtlasParent` **areaName**
- HTTP 200 on live + build Gili land+area and compare deep-links

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/gili-islands/build/index.html?mode=land&area=tra_sunset

### Next
1. Browser eyeball: Gili deep-link opens place + title bar upgrades to real name.
2. Optional light 5-island smoke if builder churn continues.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T04:45:45.000Z (scheduled cycle — 5-island smoke green + cover mode pills)

### Done
- **Light 5-island regression smoke** (Next #2): **235 places · hard 0 · soft 0**
  - Syntax / product-aware / Core mid / areaName bridge / hover front·core / ocean USUA×9 / obb 0 / dasharray none
  - Thin notes 0 · Placeholder 0 · requestedArea boot all 5
  - Atlas: places sum 235 · liveAreaName · cleanUrls false · builders (gili area boot, sumba land_product, sumbawa WEST_SURF, wire areaName)
  - HTTP **200**: cover, land+area (5), compare (5), Plat II, Gili build deep-link
- **Cover plate Land / Ledger pills** (land UX polish):
  - Each island plate: **◆ Land** + **◆ Ledger** deep-links (`view.html?sheet=…&mode=`)
  - Click/keyboard stopPropagation (same pattern as Plat II subact)
  - Styles align with chipbar land/ledger dashed chips

### Live
- http://localhost:8765/ — each plate shows Land + Ledger pills
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=gili&mode=compare

### Next
1. Browser eyeball: cover Land/Ledger pills + one island land deep-link.
2. Optional: plate pills could show place count tip (`title="78 places"`) if labels feel thin.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T05:00:00.702Z (scheduled cycle — cover pill place-count tooltips)

### Done
- **Plate Land / Ledger pills** now carry honest place-count tips + aria-labels (from each island's `count`):
  - Land: `{Island} land · N places · product segments & tenure`
  - Ledger: `{Island} ledger · N places · Core mid & tenure`
  - Covers Bali 78 / Lombok 53 / Sumbawa 41 / Sumba 44 / Gili 19
- **Chipbar groups** get the same titles (Land · Ledger · Plat + island chips `Name · N places`) so thin short labels still disclose size on hover.
- Tips are data-driven from `ISLANDS` (no hard-coded drift risk if counts change).
- HTTP 200: cover, Bali land, Lombok ledger, Gili land deep-link (serve cleanUrls false still in effect).

### Live
- http://localhost:8765/ — hover plate ◆ Land / ◆ Ledger pills for place-count tips
- http://localhost:8765/ — chipbar Land/Ledger chips also tip with counts
- http://localhost:8765/view.html?sheet=bali&mode=land
- http://localhost:8765/view.html?sheet=gili&mode=compare

### Next
1. Browser eyeball: plate + chipbar tooltips (counts match tagrow).
2. Optional: view.html island-hop strip could tip place counts the same way.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T05:14:59.122Z (scheduled cycle — view.html hop strip place-count tips)

### Done
- **view.html island-hop strip tips** (Next #2 after cover pill tips):
  - **Mode strip** Land / Ledger titles update per current island: `{Name} land · N places · product segments & tenure` / ledger Core mid; Plat stays Bali-only zoning tip.
  - **Islands panel** "On this island" chips (Land · Ledger · Map · Plat II) get matching place-count titles + aria-labels.
  - **Sheets list** hop rows: `{Name} · N places · open in land|ledger` (or zoning beta).
  - **Prev/Next** arrows: `Previous · Lombok · 53 places` / `Next · …` from live ORDER.
- Helper `placeCountTip(key)` reads `SHEETS.places` (parent for bali-zoning).
- `updateHopTitles()` runs from `setTitle` + boot so tips stay current on hop/mode change.
- Syntax OK; HTTP 200 on land/ledger deep-links (serve cleanUrls false still in effect).

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land — hover Land/Ledger strip + ‹ › for counts
- http://localhost:8765/view.html?sheet=lombok&mode=compare — Islands panel tips
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- Cover tips still at http://localhost:8765/

### Next
1. Browser eyeball: mode strip tips change on island hop; prev/next names match.
2. Optional light regression smoke if next cycle is free (ocean/hover + 235).
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T05:31:12.959Z (scheduled cycle — light smoke green + Lombok mojibake fix)

### Done
- **Light 5-island regression smoke** (Next #2): **235 places · hard 0 · soft 0**
  - Land blocks 78/53/41/44/19 · tenure full · thin land notes 0
  - Ocean `userSpaceOnUse` ×9 · `objectBoundingBox` 0 · hover `stroke-dasharray: none`
  - Bridges + `areaName` · land product taglines · placeCountTip on view · cover 235 · `serve.json` cleanUrls false
  - HTTP **200**: cover, land deep-links (5), Lombok compare
- **Lombok encoding fix** (only sheet with mojibake): restored real UTF-8 glyphs
  - 41× `—` (em dash, was `â€"`) · curly quotes on pullquote · `←` breadcrumb · `→` comment
  - Syntax OK; ocean/hover guards unchanged; source `pricing.mjs` already clean (no re-inject risk)

### Live
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/

### Next
1. Browser eyeball: Lombok masthead/title dashes + pullquote curly quotes render clean.
2. Optional polish: land-panel loading copy / empty-state honesty if any sheet still says generic placeholder.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T05:45:43.037Z (scheduled cycle — empty-state honesty: kill remaining Placeholder copy)

### Done
- **Sumbawa live** last `Placeholder` string removed (tier-bootstrap fallback notes only — all 41 areas already priced so it never fills):
  - Was: `Placeholder screening band · not verified`
  - Now: `Tier-default screening band · verify on the ground · not a comps note`
  - Live sheets now **0** `Placeholder` across Bali/Lombok/Sumbawa/Sumba/Gili
- **Sumbawa build template durability** (`build/template/pulau-engine.html`):
  - Legend: `Screening bands · not appraisals` (was `Placeholder data · unverified`)
  - Rental/buying unverified badges aligned to live: nightly / sale honesty lines
  - Fixed diamond mojibake `â—†` → `◆`
- Syntax OK live; ocean USU×9 / obb 0 / dash none intact; HTTP 200 land/rental/buying/compare

### Live
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=rental
- http://localhost:8765/view.html?sheet=sumbawa&mode=buying

### Next
1. Optional: if other island templates still ship stale screening microcopy, align on next builder touch.
2. Optional UX: land-panel segment header microcopy already product-aware — leave unless eyeball finds drift.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T06:01:35.866Z (scheduled cycle — builder microcopy align: Gili legend + Sumbawa tpl)

### Done
- **Gili legend honesty aligned** with other islands (Next #1 other-template microcopy):
  - Live default note: `Indicative bands · AirROI…` → **`Screening bands · not appraisals`**
  - Build path durability (`gili-islands/build/index.html` + `gen_page.py`):
    - Same default legend note
    - Land legend title → `Land · USD / are · screening`
    - `buildLegend` now sets mode notes (land product-segments / rental nightly / buying sale) like live
- **Sumbawa build template encoding**: 155× em-dash mojibake + quotes/arrows cleaned (`â€"` → `—`, etc.); leftover `â*` = 0
- Placeholder still **0** on all 5 live sheets; Gili syntax OK; ocean guards intact (live USU×9 / obb 0)
- HTTP 200: Gili land/rental, Gili build land, Sumbawa land

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=gili&mode=rental
- http://localhost:8765/gili-islands/build/index.html?mode=land

### Next
1. Optional: port Gili build legend segkey (Interior/Core/Front) if build/ is ever the served sheet.
2. Optional light smoke if quiet; otherwise leave land UX stable.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T06:15:17.811Z (scheduled cycle — Gili build legend Interior/Core/Front segkey)

### Done
- **Ported land legend segkey to Gili build path** (Next #1 durability if `build/` is served):
  - `gili-islands/build/index.html` + `gen_page.py`: CSS for `.frame__legend-segkey` (Interior / Core / Front swatches)
  - `buildLegend` parity with live: segkey row on land, tier `<em>` labels, earth choropleth swatch colors, mode honesty notes
  - Compare skips legend rebuild (`discover` + `compare`) like live
- Live Gili sheet already had segkey — unchanged
- Syntax OK build; ocean USU present / obb 0; HTTP 200 land + compare (live + build)

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/gili-islands/build/index.html?mode=land
- http://localhost:8765/gili-islands/build/index.html?mode=compare

### Next
1. Optional light 5-island smoke if next cycle is free.
2. Land UX is stable — prefer small honesty/durability fixes only.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T06:31:01.962Z (scheduled cycle — 5-island smoke green + tagline script durability)

### Done
- **Light 5-island regression smoke** (Next #1): **235 places · hard 0 · soft 0**
  - Land 78/53/41/44/19 · tenure full · Placeholder 0 · mojibake 0
  - Ocean `userSpaceOnUse` ×9 · `objectBoundingBox` 0 · hover `stroke-dasharray: none`
  - Product-aware + legend segkey + Core mid + areaName bridge on every live sheet
  - Atlas: cover 235 · modepills · placeCountTip · `serve.json` cleanUrls false
  - Builders: Gili build segkey present; no Indicative calibrated / Placeholder data
  - HTTP **200**: cover, land+area ×5, compare ×5, Plat II probe, Gili build land
- **Durability:** one-shot enrich/port scripts under `lombok-map-build/` no longer re-inject stale land taglines
  - `Land bands, tenure & comps.` → `Land bands · tenure · product segments.` in enrich_land_ui, enrich_sumbawa_sumba_land, port_ledger_*, price_sumbawa_18, fix_* tagline wires
  - Live sheets already correct — unchanged this cycle

### Live
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=lombok&mode=compare
- http://localhost:8765/

### Next
1. Land UX stable — only ship clear regressions or user-requested features.
2. Optional: codify this smoke as `lombok-map-build/smoke_light.mjs` if re-runs get frequent.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T06:45:08.729Z (scheduled cycle — codify smoke_light.mjs)

### Done
- **Codified light regression smoke** as `lombok-map-build/smoke_light.mjs` (Next #2):
  - Resolves atlas root from cwd or script dir (run from repo root **or** `lombok-map-build/`)
  - Checks: 235 places · syntax · ocean USU / no OBB · hover dasharray none · areaName bridge · product labels · land taglines · segkey · Core mid · Placeholder/mojibake · cover pills · view hop tips · serve.json cleanUrls false
  - Builder snapshots: Gili build/gen segkey + honesty notes; Sumbawa template no stale Placeholder/mojibake
  - Optional HTTP deep-links on `:8765` (`SMOKE_HTTP=0` to skip; `SMOKE_PORT` override)
- **First run green** (root + subdir): **places=235 hard=0 soft=0 http=14/14**

### Live / how to re-run
- `node lombok-map-build/smoke_light.mjs`
- `cd lombok-map-build; node smoke_light.mjs`
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu

### Next
1. Land UX stable — only ship clear regressions or user-requested features.
2. Prefer `smoke_light.mjs` in future scheduled cycles before inventing new polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T07:02:18.046Z (scheduled cycle — smoke green + Sumbawa rebuild tagline durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14 (no live regressions)
- **Sumbawa rebuild durability** (would have wiped land honesty on next `build.py`):
  - `sumbawa-map/build/data/map_layout.json` land tagline: `The price of the ground.` → **`Land bands · tenure · product segments.`**
  - Added `compare` tagline: `Every place, every number.<br/>One honest ledger.`
  - `build.py` now injects optional `compare` TAGLINES line after land (replace-or-insert)
  - Simulated inject from template: TAGLINES match live land + compare copy
- **smoke_light** soft-check extended: asserts map_layout land has product segments + compare key
- Live Sumbawa sheet already correct — unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare

### Next
1. Land UX stable — only ship clear regressions or user-requested features.
2. Prefer `smoke_light.mjs` before inventing polish; optional full ledger port into sumbawa template still out of scope unless rebuilds need compare UI.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T07:15:43.224Z (scheduled cycle — smoke green + Lombok assemble durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Lombok `assemble.mjs` durability** (one-shot Bali→Lombok splice still shipped stale counts):
  - Place counts **forty-one → fifty-three** (matches `AREA_ORDER` 53)
  - Land tagline **price of the ground → Land bands · tenure · product segments**
  - Added `compare` ledger tagline line
  - Masthead / `of Fifty-Three` copy aligned
- **`port_ledger_sumbawa.mjs`** remaps **twenty-three → forty-one** (full Sumbawa pricing) so a re-port cannot reintroduce the old 23-priced-places era
- **`package.json`** scripts: `npm run smoke` → `smoke_light.mjs`; `smoke:bridge` → `smoke_atlas_bridge.mjs`
- Live sheets unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs` (or `cd lombok-map-build && npm run smoke`)
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare

### Next
1. Land UX stable — only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.



## 2026-08-08T07:31:53.772Z (scheduled cycle � Lombok land_product assemble durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Lombok product-panel durability** (full `assemble.mjs` from Bali template would have wiped Mandalika / Gili / Rinjani labels back to Bali Canggu taxonomy):
  - Extracted live `renderLandPanel` ? `lombok-map-build/land_product.js` (SOUTH_SURF � WEST_RESORT � GILI � RINJANI � urban � east � craft � plain � port)
  - `assemble.mjs` now injects `land_product.js` over Bali's panel (brace-match replace + fail if Mandalika/SOUTH_SURF missing or Canggu keys sneak back)
- **`assemble.mjs` pricing parity with `patch.mjs`:**
  - Honors `OVERRIDES` (n2/v2/land/occupancy) so verified corridors keep calibrated bands
  - `verified: ov?.verified` (was always `false`)
  - Tier-default note no longer says �placeholder�
- **`patch.mjs`:** same tier-default note honesty string
- **`smoke_light.mjs`:** hard-checks `land_product.js` (Mandalika/SOUTH_SURF, no Bali keys) + assemble inject + OVERRIDES/verified wiring
- Simulate inject onto live Bali sheet: Mandalika present � single `renderLandPanel` � fn syntax OK
- Live sheets unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs` (or `npm run smoke` from lombok-map-build)
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senggigi
- Rebuild path: when Bali SRC is available, `node assemble.mjs` keeps Lombok product labels via `land_product.js`

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.


## 2026-08-08T07:47:43.265Z (scheduled cycle � Sumbawa Compare ledger rebuild durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Critical gap:** `sumbawa-map/build/build.py` writes live `index.html` from Bali-derived template that has **no** Compare/Ledger � a rebuild would wipe Core mid � tenure � ledger UI for all 41 places.
- **Durable fragments** extracted from live into `sumbawa-map/build/ledger/`:
  - `ledger.css` � `ledger.html` � `init_ledger.js` � `compare_btn.html`
  - Core mid + segmid + tenure chips preserved
- **`inject_ledger.mjs`:** post-build inject (idempotent if ledger already present)
  - CSS + Compare nav + section + `initLedger` IIFE
  - modeMap `5` � URL `compare` � buildLegend skip in compare � tagline fallback
- **`build.py`:** after write, runs `node inject_ledger.mjs`; fails hard if ledger still missing; zip packs restored sheet
- **Sim:** strip ledger from live ? inject restores Core mid/init/compare � syntax OK � live restored
- **`smoke_light`:** hard-checks inject wiring, fragments, live ledger presence
- **`port_ledger_sumbawa.mjs`:** docs now point at inject path (one-shot re-seed only)
- Live sheet content unchanged this cycle (already had ledger)

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `node sumbawa-map/build/inject_ledger.mjs` (no-op when present)
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare
- Rebuild: `python build/build.py` (from sumbawa-map/build) now re-applies ledger automatically

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: same ledger-fragment pattern for other islands if their builders ever overwrite live without compare.


## 2026-08-08T08:01:10.958Z (scheduled cycle � Gili Compare ledger build durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap (Next #4):** `gili-islands/build/index.html` + `gen_page.py` had **no** Compare/Ledger while live did � regenerate would ship a sheet without Core mid / tenure ledger.
- **Durable fragments** extracted from live into `gili-islands/build/ledger/`:
  - `ledger.css` � `ledger.html` � `init_ledger.js` � `compare_btn.html`
- **`inject_ledger.mjs`:** post-build inject (default `build/index.html`; `--live` or path override)
  - CSS + Compare nav + section + `initLedger` � modeMap `5` � URL compare � mapId `giliMap`
- **`gen_page.py`:** after write, runs inject; fails hard if ledger still missing
- **Applied now:** inject into `build/index.html` (was bare) � Core mid present � syntax OK � idempotent skip on re-run
- **`smoke_light`:** hard-checks gili inject/gen wiring + fragments + live ledger; soft if build/ missing ledger
- **`port_ledger_gili.mjs`:** docs point at inject path (live re-seed only)
- Live atlas Gili sheet unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `node gili-islands/build/inject_ledger.mjs` (build/)
- `node gili-islands/build/inject_ledger.mjs --live` (atlas sheet if stripped)
- http://localhost:8765/view.html?sheet=gili&mode=compare
- http://localhost:8765/gili-islands/build/index.html?mode=compare

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: Sumba `build_sumba.py` inherits Bali ledger (usually OK); only fragment-port if a rebuild drifts place-count chrome.


## 2026-08-08T08:18:02.421Z (scheduled cycle � Bali 78-place chrome: assemble + Sumba rebuild)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** live Bali chrome is **78 places + Compare** (no zoning). Rebuild paths still targeted **13/21 + zoning** and would fail or strip Compare:
  - `assemble.mjs` `mustReplace` on `from thirteen places` / zoning button / 5?4 nav grid
  - `build_sumba.py` hard `of Twenty-One` only (Bali folio is `Seventy-Eight`)
- **`lombok-map-build/assemble.mjs` chrome durability:**
  - Masthead remaps seventy-eight / seventy-seven / thirteen ? fifty-three
  - Folio `Seventy-Eight|Seventy-Seven|Twenty-One` ? Fifty-Three
  - Zoning button optional (skip if absent)
  - Keep 5-col nav for Compare; never strip `compare` from mode allow-lists
  - Spelled count remaps for 78/77/21/13
- **`pulau-sumba/build/build_sumba.py`:**
  - Folio + spelled 78/77/21/13 ? Forty-Four / FOLIO_TOTAL
  - Pre-write guards: no leftover Seventy-eight � ledger + initLedger must survive � Core mid soft warn
- **Sim:** assemble chrome remaps on live Bali ? masthead/folio OK � compare kept � 0 leftover 78
- **`smoke_light`:** hard-checks assemble 78 remaps + build_sumba Seventy-Eight remaps + ledger guard
- Live sheets unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumba&mode=compare
- Rebuild paths: `assemble.mjs` (when Bali SRC available) � `python build_sumba.py` from pulau-sumba/build

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: Sumbawa frozen template still uses thirteen/seventy-seven anchors (intentional); only refresh if template is rebased onto live Bali.


## 2026-08-08T08:31:23.245Z (scheduled cycle � Sumbawa build.py 78-place chrome durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap (Next #4):** frozen `pulau-engine.html` still uses thirteen / seventy-seven anchors; `build.py` only remapped those. A template rebase onto live Bali (78 + product land tagline) would leave Bali chrome or miss land product segments.
- **`sumbawa-map/build/build.py` multi-anchor chrome remaps:**
  - TAGLINES discover/rental/buying/land: thirteen � 77 � 78 � price-of-the-ground � product segments
  - Masthead / hint / og:description: same family
  - Folio: `Twenty-One | Seventy-Seven | Seventy-Eight` + `#folioTotal`
  - Spelled leftover counts ? `count_word(_cap)` from map_layout (Forty-one)
  - Compare tagline insert still uses map_layout land line after remap
- **Validate leftovers expanded:** Seventy-eight / Thirteen / price of the ground / product-segments assert
- **Sim:** frozen tpl + synthetic 78 chrome both land product segments + Forty-one counts
- **`smoke_light`:** hard-check build.py seventy-eight / Seventy-Eight remaps
- Live sheet + frozen template content unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=compare
- Rebuild: `python build/build.py` (from sumbawa-map/build) when Python available � then inject_ledger

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: full template rebase onto live Bali only if product/CSS drift justifies it (remaps now cover both).


## 2026-08-08T08:45:57.080Z (scheduled cycle � Lombok assemble local SRC + full dry-run)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** `assemble.mjs` hard-coded docker session path for Bali SRC � unusable on this host; chrome/product durability untested end-to-end.
- **`assemble.mjs` SRC resolve:** `BALI_SRC` env ? docker path ? `pulau-bali/index.html` (size guard); paths via `__dirname`
- **Post-assemble guards:** Mandalika/SOUTH_SURF product panel � fifty-three chrome � no seventy-eight leftover � Lombok title
- **Full dry-run OK** (writes `lombok-map-build/out/site/index.html` only � live sheet untouched):
  - 53 areas � 53 tenure � 7 verified � syntax 3/3 scripts
  - Compare + Core mid ledger inherited from Bali � land product Mandalika
  - Ocean USU�9 � OBB 0 � hover dasharray none
- **`npm run assemble`** script; `smoke_light` checks resolveBaliSrc + optional out/site product/count chrome
- Live Lombok atlas sheet unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `cd lombok-map-build; npm run assemble` (or `node assemble.mjs`)
- `BALI_SRC=�` override if needed
- Artifact: `lombok-map-build/out/site/index.html` (not the atlas live path)
- Live: http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: promote assemble out ? live only after intentional review (ledger/notes parity with live port).


## 2026-08-08T09:01:11.989Z (scheduled cycle � Lombok assemble/live pricing parity)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Parity review (Next #4, no live promote):** compared `assemble` out/site vs live Lombok
  - Features (bridge, product, Core mid, ledger, hover, ocean) already aligned
  - Gaps found in **source pricing**, not live UI:
    1. `OVERRIDES` with only `verified` forced `FACTORS=1` ? Senggigi near band inflated 12�30k (live 11�27k)
    2. `praya` verified on live (`2026-08`) missing from `OVERRIDES` (assemble always `verified:false`)
- **`data/pricing.mjs`:**
  - `senggigi.land: [11000, 27000]` explicit near-coast
  - `praya` verified `2026-08` + airport/bypass note
- **`assemble.mjs` + `patch.mjs`:** field-scoped factors `fR/fV/fL` � only skip FACTORS when that field is overridden
- **Re-assemble dry-run:** band diffs **0** � verified **8/8** match live � senggigi 11�27k � praya verified
- **`smoke_light`:** asserts fL scoping + praya verified + senggigi land override
- Live Lombok sheet unchanged (already correct)

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `cd lombok-map-build; npm run assemble`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senggigi
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=praya

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Assemble out now pricing-parity with live � promote only after intentional review of non-pricing chrome.


## 2026-08-08T09:15:42.197Z (scheduled cycle � Lombok patch.mjs local DEPLOYED + dry-run)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Chrome parity (assemble vs live):** non-pricing features match; only extra on assemble is Bali `atlas-navigate` (harmless for Lombok)
- **Gap:** `patch.mjs` defaulted to `./deployed-index.html` (missing on this host) � unusable without manual copy
- **`patch.mjs` DEPLOYED resolve:** `DEPLOYED` env ? `deployed-index.html` ? `pulau-lombok-cloudflare-ready/index.html`
  - `__dirname` for geo + output paths; usage guard for `baseline|real`
  - Still writes **only** `out/site-patched.html` (never overwrites live)
  - Post-write guards: Mandalika/SOUTH_SURF � Core mid � fifty-three � praya verified
- **Dry-run `node patch.mjs real`:** DEPLOYED = live Lombok � band diffs **0** � verified match � product/ledger preserved � ocean USU�9 � syntax OK
- **`npm run patch`** script; `smoke_light` asserts resolveDeployed + fL scoping
- Live sheet unchanged this cycle

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `cd lombok-map-build; npm run patch` (or `node patch.mjs real`)
- Artifact: `lombok-map-build/out/site-patched.html`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senggigi

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Assemble + patch dry-runs both local-safe; promote to live only after intentional review.


## 2026-08-08T09:31:29.791Z (scheduled cycle � Lombok pricing parity codified)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Codified source?live pricing parity** (catches OVERRIDES/FACTORS regressions like Senggigi inflate / missing praya verified):
  - New `lombok-map-build/parity_pricing.mjs`: builds near-coast bands + verified from `pricing.mjs` (field-scoped fL) and diffs against live `pulau-lombok-cloudflare-ready` PRICING
  - Hard fail on band or verified mismatch; soft on thin notes / missing tenure
  - First run: **bands 53/53 � verified 8/8 � hard 0 soft 0**
- **Wired into smoke:** `smoke_light.mjs` spawns parity (hard if fail)
- **`npm run parity`** script in lombok-map-build package.json
- Live sheets unchanged this cycle

### Live / re-run
- `node lombok-map-build/parity_pricing.mjs` (or `cd lombok-map-build; npm run parity`)
- `node lombok-map-build/smoke_light.mjs` (includes parity)
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=senggigi

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `parity` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: similar parity harness for Sumbawa/Gili/Sumba land_meta vs live if rebuild drift reappears.


## 2026-08-08T09:45:34.580Z (scheduled cycle � Gili/Sumba/Sumbawa land_meta parity harness)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Next #4:** multi-island source?live land enrichment parity (parallel to Lombok `parity_pricing`)
- **New `lombok-map-build/parity_land_meta.mjs`:**
  - **Gili** `build/land_meta.json` ? live near bands + tenure (19/19)
  - **Sumba** `build/land_meta.json` ? live tenure + notes depth (44/44)
  - **Sumbawa** `areas_content.json` `land_near_usd` ? live near (6 overrides) + tenure 41/41
  - Hard fail on missing keys / band mismatch; soft on thin notes / tenure drift
- **First run:** hard 0 soft 0 � gili bands 19 � sumba tenure 44 � sumbawa near 6 + tenure 41
- **Wired into smoke** + `npm run parity:meta` / `parity:all`
- Live sheets unchanged

### Live / re-run
- `node lombok-map-build/parity_land_meta.mjs` (or `npm run parity:meta`)
- `node lombok-map-build/smoke_light.mjs` (includes Lombok pricing + meta parity)
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: export/re-sync scripts if a meta file ever drifts (harness will flag it).

## 2026-08-08T10:00:56.120Z (scheduled cycle - live?source land_meta re-sync harness)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Next #4:** codified export/re-sync when meta drifts (pairs with `parity_land_meta`)
- **New `lombok-map-build/sync_land_meta.mjs`:**
  - Dry-run default; `--write` / `-w` to update sources (never touches live sheets)
  - Filters: `--gili` � `--sumba` � `--sumbawa` � `--lombok` (default all)
  - **Gili** ? `build/land_meta.json` (full PRICING.areas)
  - **Sumba** ? `build/land_meta.json` (notes/tenure/invest/verified/�)
  - **Sumbawa** ? `areas_content.json` land + invest + `land_near_usd`
  - **Lombok** ? spawns `sync_lombok_land_meta.mjs` (AREA_NOTES + LAND_META)
  - After write: re-runs `parity_land_meta` (+ `parity_pricing` if lombok)
- **First write closed real drift:**
  - Sumba verified **5** missing in meta ? synced (verifiedDrift 0)
  - Sumbawa `land_near_usd` expanded **6 ? 33** matched near bands (27 new durability overrides)
  - Gili/Lombok already aligned
- **`package.json`:** `npm run sync:meta` / `sync:meta:dry`
- **`smoke_light`:** soft-check that sync script + script entry exist
- **`export_gili_land_meta.mjs`:** docs point at unified sync
- Live sheets unchanged; smoke still **hard 0 soft 0 http 14/14**

### Live / re-run
- `node lombok-map-build/sync_land_meta.mjs` (dry-run)
- `node lombok-map-build/sync_land_meta.mjs --write` (or `cd lombok-map-build; npm run sync:meta`)
- `npm run parity:all` / `npm run smoke`
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `parity:all` / `sync:meta:dry` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: if live land edits happen, run `sync:meta` before rebuilds.

## 2026-08-08T10:15:59.376Z (scheduled cycle - atlas Copy link + honesty)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Atlas chrome Copy link** (`view.html`):
  - **Link** button next to Islands � copies live shareable URL (`sheet` � `mode` � `area` after mirror)
  - Tip updates with island + mode + place name; brief **Copied** state; clipboard + execCommand fallback
  - Completes deep-link story: browse land place ? copy URL ? share / reload restores panel
- **Cover honesty** (`index.html` fine print): `Indicative screening data` ? **`Screening bands � not appraisals`** (matches sheet legend language)
- **Smoke / tooling:**
  - hard-check `copyLink` / `copyShareLink` on view
  - soft-check cover Screening copy
  - soft-check `sync_land_meta` dry-run residual drift (band/verified/near/tenure)
  - `npm run health` ? smoke + sync dry-run
- Syntax OK view; HTTP 200 land deep-links; smoke still **hard 0 soft 0 http 14/14**

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � click **Link** to copy
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/ � fine print Screening bands
- `cd lombok-map-build; npm run health`

### Next
1. Browser eyeball: open a place, Link ? Copied, paste reloads mode+area.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T10:32:08.851Z (scheduled cycle - land panel Copy place link)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Land panel place share** on all 5 live sheets (Bali � Lombok � Sumbawa � Sumba � Gili):
  - Button **Copy place link** under land notes / Plat CTA
  - Framed: copies parent `view.html?sheet=&mode=land&area=` (atlas share URL)
  - Standalone: copies sheet `?mode=land&area=` deep-link
  - Clipboard + brief **Link copied** state; event-delegated click
- **Atlas chrome** (`view.html`): native **Web Share** when available (label **Share**); else **Link** + clipboard
- **Rebuild durability:** share markup in `land_product.js` (Lombok + Sumba), Sumbawa `pulau-engine.html` helpers, Gili `gen_page.py` + build/index
- **Tooling:** `patch_land_share.mjs` (idempotent re-apply); smoke soft-checks panel share + native share
- Live syntax OK � ocean/hover guards unchanged � smoke **hard 0 soft 0 http 14/14**

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � panel **Copy place link** + chrome **Link/Share**
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/gili-islands/index.html?mode=land&area=tra_sunset � standalone share

### Next
1. Browser eyeball: land panel copy (framed atlas URL vs standalone); mobile Share sheet.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T10:46:14.915Z (scheduled cycle - sheet URL mirror on open/close)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** island sheets booted from `?mode=&area=` but never wrote the query back on open/close � standalone click ? refresh lost place; iframe mirror depended only on postMessage.
- **`notifyAtlasParent` URL mirror** (all 5 live + builders):
  - On every open / close / mode switch: `history.replaceState` sets `mode` + `area` on the sheet URL
  - Discover drops `mode`; close drops `area`; still posts `atlas-state` + `areaName` to parent when framed
- **Wired via `wire_atlas_bridge.mjs`** upgrade (re-runnable); applied to live 5 + Gili build + Sumbawa template
- **`gen_page.py`** bridge matched for regenerate durability
- **`smoke_atlas_bridge.mjs`:** ROOT resolve (works from lombok-map-build/); asserts `urlMirror`
- **`smoke_light`:** soft-check replaceState present per sheet
- Smoke: **hard 0 soft 0 http 14/14** � bridge smoke **issues 0** � urlMirror true �5

### Live
- http://localhost:8765/gili-islands/index.html?mode=land � open tra_sunset ? address bar gains `&area=tra_sunset`; close ? area drops; refresh restores
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � framed still mirrors via postMessage + iframe query
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu

### Next
1. Browser eyeball: standalone open/close/refresh; framed atlas bar stays in sync.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `smoke:bridge` / `health` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T11:01:39.023Z (scheduled cycle - place hop + setMode re-render)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **setMode reliability** (all 5 live + Gili build + Sumbawa template):
  - Re-render open panel via **`_openAreaKey`** (fallback shape/marker) � was shape-only and missed marker-only opens
  - **Compare closes** the place panel (ledger is the UI)
  - **Bedroom change** re-renders open rental/buying panel so BR bands update
- **Place hop for screening** (land UX):
  - `hopAdjacentArea(�1)` walks `AREA_ORDER`
  - Folio **� �** buttons + keyboard **?/?** and **[/]** while takeover open
  - Updates URL mirror + atlas parent via existing `openArea` ? `notifyAtlasParent`
- **Durability:** `patch_mode_hop.mjs` / `patch_folio_hop.mjs`; Gili `gen_page.py` matched
- Smoke soft-checks hop + setMode re-render; **hard 0 soft 0 http 14/14**; ocean USU�9 / obb 0 intact

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � folio � � or ?/? hops places
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu � switch to rental with panel open re-renders; 5 (compare) closes panel
- http://localhost:8765/gili-islands/index.html?mode=land&area=tra_harbour � standalone hop + URL area updates

### Next
1. Browser eyeball: hop through a few land places; mode switch with panel open; compare closes panel.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T11:16:18.278Z (scheduled cycle - folio place name on hop)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Folio place name** while screening (all 5 live + Gili build):
  - `#folioName` shows ` � Place Name` on open/hop (ellipsis on long names)
  - Clears on close; hop math simplified to `(i + delta + n*50) % n`
- **Sumbawa rebuild durability:** template folio gets hop **� �** buttons + folioName (build.py still remaps Twenty-One ? Forty-one)
- **Gili `gen_page.py`:** folioName + clear + hop math matched
- Tooling: `patch_folio_name.mjs`; smoke soft-check folioName
- Syntax OK � ocean USU�9 / obb 0 � smoke **hard 0 soft 0 http 14/14**

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � folio: No. 06 � � name � � � hop
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok

### Next
1. Browser eyeball: hop places and confirm folio name + atlas title bar update together.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T11:31:34.398Z (scheduled cycle - map focus on hop + atlas chrome place hop)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Map focus on open/hop** (all 5 live + Gili build + Sumbawa template):
  - `focusMapOnArea(key)` uses marker/shape `getBBox` + `mapAnimateTo` (padded 700�500 view)
  - Called from `openArea` after atlas notify � hop updates map behind the panel
- **Atlas chrome place hop** (`view.html`):
  - When a place is open (area in URL/state), **?/?** posts `pulau-atlas / hop-area` into the iframe
  - Island hop stays on **� �** nav buttons (and arrows when no place open)
  - Sheets listen for `hop-area` and call `hopAdjacentArea`
- **Gili `gen_page.py`** durability matched
- Smoke soft-checks focusMapOnArea call + hop-area listener + view postPlaceHop
- Syntax OK � ocean USU�9 / obb 0 � smoke **hard 0 soft 0 http 14/14**

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � ?/? hops places from atlas chrome; map pans behind
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/gili-islands/index.html?mode=land&area=tra_harbour � folio � � still works standalone

### Next
1. Browser eyeball: framed ?/? place hop + map pan; � � still island-hops; close place then ?/? island-hops again.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T11:46:23.828Z (scheduled cycle - Esc close place + Shift island hop)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Atlas chrome keyboard polish** (`view.html`):
  - **Esc** with place open ? `close-area` postMessage (closes sheet panel even when focus is on chrome)
  - **Shift+?/?** always hops islands (escape hatch while a place is open)
  - **?/?** and **[/]** hop places when place open; tooltips on � � note the shortcuts
  - `placePanelOpen()` centralizes the guard (not plat / not compare)
- **Sheets** (5 live + Gili build + Sumbawa template): listen for `close-area`; `hopAdjacentArea` no longer requires takeover class (`openArea` re-opens)
- **Gili `gen_page.py`** matched
- Smoke soft-checks close-area + Shift hop wiring
- Syntax OK � ocean USU�9 / obb 0 � smoke **hard 0 soft 0 http 14/14**

### Live
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset � Esc closes place; Shift+? island-hops; ? hops places
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- Hover � � when place open for shortcut tip

### Next
1. Browser eyeball: Esc / Shift+arrows / place hop from atlas chrome.
2. Land UX stable � only ship clear regressions or user-requested features.
3. Prefer `npm run smoke` / `health` / `parity:all` before inventing polish.
4. Keep serve.json cleanUrls false; keep ocean/hover guards.

## 2026-08-08T12:00:49.064Z (scheduled cycle - place UX wire durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** hop / focus / folio / close-area lived only on patched sheets � Sumba `build_sumba.py` and bare rebuilds had no restore path (wire_atlas_bridge only covers notify/areaName).
- **New `lombok-map-build/wire_place_ux.mjs`:**
  - Audits 7 targets (5 live + Gili build + Sumbawa template)
  - Checks: hopAdjacentArea � focusMapOnArea � openArea call � folioName � folio hop � hop-area � close-area
  - If any missing: runs idempotent patch_* scripts (mode hop, folio hop/name, map focus, close-area)
  - First run: **noop � all present** � hard 0
- **`build_sumba.py`:** post-build place UX assert; auto-runs `wire_place_ux.mjs` if hop/focus/folio/close missing; fails hard if still absent
- **`package.json`:** `npm run wire:place`; `health` now smoke + sync:meta dry + wire:place
- **`smoke_light`:** soft-check / run wire_place_ux
- Live sheets unchanged this cycle (already complete)

### Live / re-run
- `node lombok-map-build/wire_place_ux.mjs` (or `cd lombok-map-build; npm run wire:place`)
- `npm run health`
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `health` / `wire:place` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: same place-UX auto-wire after Sumbawa `build.py` if a bare rebuild ever strips hop.

## 2026-08-08T12:15:11.174Z (scheduled cycle - Sumbawa build.py place UX auto-wire)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Next #4:** place-UX auto-wire after Sumbawa `build.py` (parity with Sumba `build_sumba.py`)
- **`sumbawa-map/build/build.py`** post-write (after `inject_ledger`):
  - Asserts hopAdjacentArea � focusMapOnArea � folioName � folio hop � hop-area � close-area
  - If any missing: runs `lombok-map-build/wire_place_ux.mjs` from atlas root; hard-fail if still absent or node unavailable
  - Logs `place UX OK` when template already carries the features
- **README-CLOUDFLARE** rebuild notes mention place UX wire
- **`smoke_light`:** hard-check `build.py` includes wire_place_ux / place UX post-step
- Live sheets unchanged; wire_place_ux noop � smoke **hard 0 soft 0 http 14/14**

### Live / re-run
- Rebuild path: `cd sumbawa-map/build; python build.py` (then ledger inject + place UX assert)
- `node lombok-map-build/wire_place_ux.mjs` / `npm run wire:place`
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=lakey

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `health` / `wire:place` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run `python build.py` when Python available to confirm full inject path.

## 2026-08-08T12:31:13.336Z (scheduled cycle - Lombok assemble place UX durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** Lombok `assemble.mjs` out/site artifact (last written pre place-UX) had **no** hop / focus / folio / close-area - promoting out to live would wipe framed screening chrome for 53 places.
- **`lombok-map-build/assemble.mjs`** place UX post-assert (parity with Sumba `build_sumba.py` + Sumbawa `build.py`):
  - Requires hopAdjacentArea, focusMapOnArea, folioName, takeover__hop, hop-area, close-area
  - Also requires `focusMapOnArea(key)` call (not only function def)
  - Hard-fail with message to update Bali SRC / `npm run wire:place` before assemble
  - Logs `place UX OK` when Bali SRC carries the features
- **Re-ran `npm run assemble`:** out/site refreshed from live Bali; **placeUx true**; 53 areas; product panel OK; ~466 KB
- **`smoke_light`:** hard-check assemble has place UX assert; soft-check out/site hop/focus/folio/close if artifact exists
- Live sheets unchanged this cycle (Lombok live already had place UX)
- Smoke after: **hard 0 soft 0 http 14/14**

### Live / re-run
- `cd lombok-map-build; npm run assemble` (asserts place UX; writes `out/site/index.html` only - does not promote to live)
- `node smoke_light.mjs` / `npm run health` / `npm run wire:place`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `health` / `wire:place` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: Gili `gen_page.py` post-assert place UX (features already in template - guard only).
5. Optional: dry-run Sumbawa `python build.py` when Python available.

## 2026-08-08T12:45:16.585Z (scheduled cycle - Gili gen_page place UX post-assert)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Next #4:** Gili `gen_page.py` place UX post-assert (parity with Sumba/Sumbawa/Lombok assemble)
- **`gili-islands/build/gen_page.py`** after ledger inject:
  - Asserts hopAdjacentArea, focusMapOnArea, folioName, takeover__hop, hop-area, close-area
  - Also requires focusMapOnArea(key) call from openArea
  - If any missing: runs `lombok-map-build/wire_place_ux.mjs` from atlas root; hard-fail if still absent or node unavailable
  - Logs `place UX OK` when template already carries the features (current state)
- **`smoke_light`:** hard-check gen_page has place UX / wire_place_ux post-assert; soft-check build/index hop/focus/folio/close
- Live sheets unchanged (Gili already had place UX in template + live)
- Smoke after: **hard 0 soft 0 http 14/14**
- Python not on PATH this host - cannot dry-run `gen_page.py` end-to-end

### Live / re-run
- Rebuild (when Python available): `python3 gili-islands/build/gen_page.py` then place UX assert runs automatically
- `node lombok-map-build/wire_place_ux.mjs` / `npm run wire:place`
- `node lombok-map-build/smoke_light.mjs`
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/gili-islands/index.html?mode=land&area=tra_harbour

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `health` / `wire:place` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T12:59:58.387Z (scheduled cycle - Lombok patch.mjs place UX durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** Lombok `patch.mjs` `out/site-patched.html` (last written pre place-UX) had **no** hop / focus / folio / close-area - promoting patch out to live would wipe framed screening chrome for 53 places (same class of bug as assemble out/site).
- **`lombok-map-build/patch.mjs`** place UX post-assert (parity with assemble / Sumba / Sumbawa / Gili gen_page):
  - Requires hopAdjacentArea, focusMapOnArea, folioName, takeover__hop, hop-area, close-area
  - Also requires focusMapOnArea(key) call (not only function def)
  - Hard-fail with message to update DEPLOYED / `npm run wire:place` before patch
  - Logs `place UX OK`; guards also hard-fail on missing Mandalika product panel or Core mid
- **Re-ran `npm run patch` (real):** site-patched refreshed from live Lombok; **placeUx true**; 53 areas; mandalika/coreMid/prayaVerified true; ~454 KB
- **`smoke_light`:** hard-check patch has place UX assert; soft-check out/site-patched hop/focus/folio/close if artifact exists
- Live sheets unchanged this cycle (Lombok live already had place UX)
- Smoke after: **hard 0 soft 0 http 14/14**

### Live / re-run
- `cd lombok-map-build; npm run patch` (or `node patch.mjs real`) - asserts place UX; writes `out/site-patched.html` only - does not promote to live
- `node smoke_light.mjs` / `npm run health` / `npm run wire:place`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `health` / `wire:place` / `parity:all` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T13:15:36.485Z (scheduled cycle - health suite + README honesty)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Next #2 tooling:** expanded `npm run health` to the full preferred suite:
  - `smoke_light` + `smoke_atlas_bridge` + `parity_pricing` + `parity_land_meta` + `sync_land_meta` dry + `wire_place_ux`
  - One command now matches "prefer smoke / health / wire / parity" before polish
- **`smoke_light`:** hard-check `build_sumba.py` has place UX / wire_place_ux post-assert (was only remaps + ledger)
- **Honesty pass (priority #3):**
  - `gili-islands/README.md` - was stale ("four modes", "placeholder tiers unverified"); now five modes, 19 places, screening-not-appraisals, land_meta sync, gen_page post-guards, atlas health
  - `sumbawa-map/README-CLOUDFLARE.md` - synced to build.py template (compare mode + inject_ledger + place UX wire notes)
- Live sheets unchanged; smoke still **hard 0 soft 0 http 14/14**; `npm run health` exit 0

### Live / re-run
- `cd lombok-map-build; npm run health`
- `node smoke_light.mjs` / `npm run smoke:bridge` / `npm run parity:all`
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` (full suite) before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T13:30:07.117Z (scheduled cycle - Lombok/Sumba README honesty + smoke guards)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Honesty pass (priority #3 cont.):** package READMEs still claimed placeholder/unverified-only pricing:
  - `pulau-lombok-cloudflare-ready/README-CLOUDFLARE.md` - was **41 areas**, missing compare, "tier-model placeholder unverified" - now **53 places**, land/compare modes, screening-not-appraisals, product segments, rebuild/parity/health notes (assemble/patch do not auto-promote)
  - `pulau-sumba/README-CLOUDFLARE.md` - was "Placeholder data · unverified" + no compare - now **44 places**, five modes, screening honesty, land_meta sync, place UX rebuild assert, health
- **`smoke_light` soft-guards** so honesty does not regress:
  - Lombok/Sumba/Gili/Sumbawa README place-count / mode language
  - Fail soft on `Placeholder data · unverified` / `tier-model placeholder`
  - Prefer screening-not-appraisals wording
  - `package.json` health suite still includes bridge + parity + wire
- Live sheets unchanged; smoke after: **hard 0 soft 0 http 14/14**

### Live / re-run
- `cd lombok-map-build; npm run health`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` (full suite) before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T13:45:24.666Z (scheduled cycle - ATLAS-README + root health proxy)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **ATLAS-README.md** was stale (pre place-hop / share / land deep-links / health tooling). Rewrote to match live atlas:
  - Cover chips (Land · Ledger · Plat) + screening-not-appraisals
  - view.html chrome: mode strip, Link/Share, place hop, Esc close, Shift island hop
  - Modes + deep-link examples for all five islands + Plat II
  - Land honesty paragraph; serve.json cleanUrls note
  - Local serve + `npm run health` / lombok-map-build tooling
- **Root `package.json`** proxies health/smoke/bridge/parity/wire/sync to `lombok-map-build` so `npm run health` works from atlas root
- **`smoke_light` soft-guards:** ATLAS-README has 235 + screening honesty + land/hop/health notes; root package.json health proxies lombok-map-build
- Live sheets unchanged; smoke **hard 0 soft 0 http 14/14**; root `npm run smoke` OK

### Live / re-run
- `npm run health` (from atlas root or `lombok-map-build/`)
- `npm run smoke`
- http://localhost:8765/ (cover)
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` (atlas root or lombok-map-build) before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T14:01:28.847Z (scheduled cycle - local friendly-path redirects)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=14/14
- **Gap:** Cloudflare `_redirects` friendly paths (`/bali`, `/lombok`, `/gili`, …) returned **404** under local `npx serve` — only CF honored them. ATLAS-README promised `/bali` etc.
- **`serve.json`** now mirrors `_redirects` with 302s:
  - `/bali` `/lombok` `/sumbawa` `/sumba` `/gili` `/zoning` → `view.html?sheet=…`
  - `cleanUrls` stays **false** (deep-link query strings intact)
- Verified live: `/bali` → 302 → view.html?sheet=bali (and all six paths)
- **`smoke_light`:**
  - hard-check serve.json has redirects to view.html
  - soft-check each island + `_redirects` parity
  - HTTP smoke adds 6 friendly paths (accept 302/301/200); summary treats redirects as healthy
- **ATLAS-README** notes serve.json mirrors Cloudflare friendly paths
- Live island sheets unchanged
- Smoke after: **hard 0 soft 0 http 20/20**

### Live / re-run
- http://localhost:8765/bali
- http://localhost:8765/lombok
- http://localhost:8765/gili
- http://localhost:8765/zoning
- `npm run smoke` / `npm run health`
- Restart serve after serve.json edits if redirects 404

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T14:16:12.659Z (scheduled cycle - place-share wire durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** land panel **Copy place link** lived on live sheets + `patch_land_share.mjs`, but `wire_place_ux` / assemble / patch only guarded hop/focus/folio/close - a bare rebuild could ship without place-share.
- **`wire_place_ux.mjs`** extended:
  - Audits `placeShareUrl` + `data-place-share` on all 7 targets
  - If missing: runs `patch_land_share.mjs` (idempotent) after hop patches
  - Success log: hop · focus · folio · close · **share**
- **`assemble.mjs` / `patch.mjs`:** hard-assert place-share (placeShareUrl · data-place-share · takeover__share) before writing out artifacts
- **`smoke_light`:** hard-check wire has place-share + patch_land_share; assemble/patch post-asserts
- First wire run: **noop - all present** · share true · hard 0
- Live sheets unchanged; smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run wire:place` / `npm run health`
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset - panel **Copy place link**
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu
- http://localhost:8765/bali (friendly path)

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Sumbawa `python build.py` / Gili `gen_page.py` when Python available.

## 2026-08-08T14:30:13.825Z (scheduled cycle - builders assert place-share)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** `wire_place_ux` now restores place-share, but Sumba/Sumbawa/Gili **rebuild post-asserts** only checked hop/focus/folio/close - a sheet with hop present but share stripped would skip the wire.
- **Expanded `place_ux_need`** (placeShare + placeShareBtn) in:
  - `pulau-sumba/build/build_sumba.py`
  - `sumbawa-map/build/build.py` (+ README template note)
  - `gili-islands/build/gen_page.py`
- Missing share now triggers `wire_place_ux` (which runs `patch_land_share`)
- **`smoke_light`:** hard-check all three builders include placeShare/placeShareUrl/data-place-share in post-assert
- **`sumbawa-map/README-CLOUDFLARE.md`** place-share line synced
- Live sheets unchanged; wire share true; smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run wire:place` / `npm run health`
- Rebuilds (when Python available): `build_sumba.py` / `build.py` / `gen_page.py` assert share
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/gili

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Python builders when available.

## 2026-08-08T14:45:51.415Z (scheduled cycle - atlas bridge rebuild auto-wire)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** atlas URL mirror + areaName bridge had a restorer (`wire_atlas_bridge.mjs`) but Sumba only WARNed and Sumbawa `build.py` never asserted - a bare rebuild could drop framed title-bar / sheet query mirror.
- **`build_sumba.py`:** hard-assert notifyAtlasParent + replaceState + areaName; auto-runs `wire_atlas_bridge.mjs` if incomplete
- **`sumbawa-map/build/build.py`:** same post-step before place UX wire; README template + live README note
- **Tooling:**
  - `npm run wire:bridge` / `wire:all` (bridge then place) in lombok-map-build + atlas root
  - `health` now runs `wire_atlas_bridge` before `wire_place_ux`
- **`smoke_light`:** hard-check Sumba/Sumbawa builders include wire_atlas_bridge; soft-check package wire:bridge
- First bridge run: all 7 targets **ok (url mirror present)**; live unchanged
- Smoke after: **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run wire:all` / `npm run health` / `npm run wire:bridge`
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=pero - title bar place name + URL mirror
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- Standalone: open place then refresh - area query restored

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Python builders when available.
## 2026-08-08T15:01:01.612Z (scheduled cycle - Gili bridge + Lombok assemble/patch bridge asserts)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** atlas bridge auto-wire was only on Sumba + Sumbawa builders; Gili `gen_page.py` asserted place UX but not notify/areaName/URL mirror. Lombok `assemble.mjs` / `patch.mjs` asserted share but not bridge.
- **`gili-islands/build/gen_page.py`:** hard-assert notifyAtlasParent + replaceState + areaName; auto-run `wire_atlas_bridge` if incomplete (before place UX wire)
- **`assemble.mjs` / `patch.mjs`:** hard-assert atlas bridge on assembled/patched artifacts
- **`smoke_light`:** hard-check Gili gen_page + assemble + patch for bridge post-asserts; soft-check gili build/index for notify/replaceState
- **`gili-islands/README.md`:** post-build guards document bridge + place UX + wire:bridge/wire:place
- Completes bridge rebuild durability for all Python builders (Sumba · Sumbawa · Gili) + Lombok JS path
- Live sheets unchanged; smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run wire:all` / `npm run health` / `npm run wire:bridge`
- Rebuild (when Python available): `gili-islands/build/gen_page.py` asserts bridge
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset - title bar place name + URL mirror
- http://localhost:8765/gili (friendly path)

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Python builders when available.

## 2026-08-08T15:17:26.828Z (scheduled cycle - Sumbawa land_product rebuild durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** Sumbawa product-aware land panel lived only in live HTML + Bali-derived template; unlike Lombok (`land_product.js` + assemble) and Sumba (`land_product.js` + build_sumba.py), a template regress to Canggu taxonomy would ship on rebuild with no hard inject path.
- **Extracted** `sumbawa-map/build/land_product.js` from live (WEST_SURF · LAKEY · MOYO · marine · south · east · port · urban · highland · farm · savanna; place-share button kept).
- **`build.py`:** injects `land_product.js` over `renderLandPanel` before validate/write; hard-fails if missing WEST_SURF/maluk or Bali product keys remain.
- **`smoke_light`:** hard-check land_product.js + build.py inject.
- **Docs:** Sumbawa README rebuild note; ATLAS-README health + wire:all/bridge/place.
- Live sheet unchanged; smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run health` / `npm run wire:all`
- Rebuild (when Python + shapely available): `python build/build.py` from sumbawa-map/build
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=lakey

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Python builders when available; re-export land_product.js after live land-panel edits.

## 2026-08-08T15:31:23.745Z (scheduled cycle - land_product export + live drift guard)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** land_product.js sources (Lombok / Sumba / Sumbawa) can drift from live panels; rebuild inject would silently wipe unexported live edits. No re-export harness existed (Next called this out).
- **Added `lombok-map-build/export_land_product.mjs`:** dry-run or `--write` re-export of `renderLandPanel` from live → source files; probes product sets; bans Bali Canggu keys.
- **Scripts:** `export:land-product` / `export:land-product:dry` in lombok-map-build + atlas root; `health` now runs export dry-run before wire steps.
- **`smoke_light`:** hard-check export harness + sumba land_product inject; soft-warn on live↔source drift.
- **Docs:** ATLAS-README health suite + export command.
- First dry-run: **lombok / sumba / sumbawa live match land_product.js** (no drift). Live unchanged. Smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run export:land-product:dry` / `npm run export:land-product` / `npm run health`
- After live land-panel label edits: `npm run export:land-product` before rebuild
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` / `export:land-product:dry` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards.
4. Optional: dry-run Python builders when available.

## 2026-08-08T15:45:33.865Z (scheduled cycle - Sumbawa land_hover rebuild durability)

### Done
- **Ran smoke_light first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** Sumba injects `land_hover.js` (front/core/interior) on rebuild; Sumbawa only relied on template equality - no inject path if template regressed to Bali product chips on map hover.
- **Added** `sumbawa-map/build/land_hover.js` (same honest segment hover as Sumba).
- **`build.py`:** injects land_hover into floating-label land branch after land_product; validates `* front` / core / interior tags.
- **`smoke_light`:** hard-check Sumbawa + Sumba land_hover files and injects; soft-check Gili build place-share + honest hover tags.
- **Docs:** Sumbawa README hover inject note.
- Live sheet unchanged (already honest). Smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run health` / `npm run wire:all`
- Rebuild (when Python + shapely available): `python build/build.py` from sumbawa-map/build
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk - hover shows front/core/interior; panel keeps product titles
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` / `export:land-product:dry` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards (stroke-dasharray none).
4. Optional: dry-run Python builders when available; Lombok assemble land_hover inject if SRC ever regresses.

## 2026-08-08T16:00:39.096Z (scheduled cycle - Lombok assemble/patch land_hover inject)

### Done
- **Ran smoke_light first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** Next called out Lombok assemble land_hover inject if Bali SRC regresses; Sumba/Sumbawa already inject `land_hover.js` on rebuild, assemble/patch did not.
- **Added** `lombok-map-build/land_hover.js` (front/core/interior honest hover).
- **`assemble.mjs`:** `injectLandHover` after land_product; hard-fail if tags missing.
- **`patch.mjs`:** injects land_hover into floating-label land branch before write; guards landHover.
- **`smoke_light`:** hard-check land_hover.js + assemble inject + patch inject.
- Live sheet unchanged (already honest). Smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run health` / `npm run assemble` (when geo ready) / `npm run patch`
- http://localhost:8765/view.html?sheet=lombok&mode=land&area=kuta_lombok - hover front/core/interior; panel keeps Mandalika product titles
- Completes land_hover rebuild durability: **Bali (source) / Lombok / Sumbawa / Sumba / Gili (gen)**

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` / `export:land-product:dry` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards (stroke-dasharray none).
4. Optional: dry-run Python builders when available.

## 2026-08-08T16:17:00.505Z (scheduled cycle - Gili build ocean USU fix)

### Done
- **Ran smoke_light first:** places=235 hard=0 soft=0 http=20/20
- **Gap / regression:** Gili `build/index.html` + `gen_page.py` emitted paper-tone `oceanWash` with `cx=50%` (default OBB-style) — ocean evaporates under region zoom. Live already had USU blue stack but had a mangled `<radialGradient <radialGradient` tag.
- **`gen_page.py`:** full ocean-stack (USU wash / shallow / horizon / vignette / waves / ripple) + oversized rects (-400..1500); CSS for stack; never % paper wash.
- **`build/index.html`:** patched to match (USU blue ocean, ocean-stack).
- **Live `gili-islands/index.html`:** fixed mangled oceanWash open tag (syntax).
- **`smoke_light`:** hard-check gen_page + build oceanWash USU / no paper %; soft full stack.
- **Docs:** Gili README ocean guard note.
- Smoke **hard 0 soft 0 http 20/20** (live gili usu=9, build usu=10)

### Live / re-run
- `npm run health`
- http://localhost:8765/view.html?sheet=gili&mode=land&area=tra_sunset - ocean stays under zoom
- http://localhost:8765/gili-islands/build/index.html?mode=land - build path ocean parity
- Rebuild (when Python available): `python build/gen_page.py` keeps USU ocean

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` / `export:land-product:dry` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards (stroke-dasharray none, USU ocean).
4. Optional: dry-run Python builders when available.

## 2026-08-08T16:31:06.783Z (scheduled cycle - Sumbawa ocean USU + live gradient mangle fix)

### Done
- **Ran smoke_light first:** places=235 hard=0 soft=0 http=20/20
- **Gap:** After Gili ocean fix, audit found Sumbawa **template + build.py gen_svg** still used paper-tone `%` oceanWash and `width/height=100%` ocean rects — next rebuild would evaporate ocean under region zoom. Live sheets also had mangled `<radialGradient <radialGradient` tags (Bali/Lombok/Sumbawa/Sumba).
- **`sumbawa-map/build/template/pulau-engine.html`:** USU blue ocean defs (wash/shallow/horizon/vignette/waves/ripple) + ocean-stack CSS + oversized rect stack.
- **`build.py` `gen_svg`:** emits fixed `-400..1500` ocean-stack (never 100% rects); post-validate USU / no paper / stack present.
- **Live mangle fix:** Bali, Lombok, Sumbawa, Sumba (+ assemble out artifacts) oceanWash open tags cleaned.
- **`smoke_light`:** hard-check Sumbawa template + build.py ocean USU path.
- **Docs:** Sumbawa README ocean guard.
- Live Sumbawa ocean already correct; rebuild path now matches. Smoke **hard 0 soft 0 http 20/20**

### Live / re-run
- `npm run health`
- http://localhost:8765/view.html?sheet=sumbawa&mode=land&area=maluk - ocean stays under zoom
- http://localhost:8765/view.html?sheet=bali&mode=land&area=canggu - gradient tag clean
- Rebuild (when Python + shapely available): `python build/build.py` keeps USU ocean

### Next
1. Land UX stable - only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `wire:all` / `export:land-product:dry` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards (USU ocean, stroke-dasharray none).
4. Optional: dry-run Python builders when available; audit Sumba builder SVG ocean if it still uses 100% rects.

## 2026-08-08T21:16:29.370Z (scheduled cycle � Sumba Compare ledger rebuild durability)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20 (serve restarted on :8765)
- **Critical gap:** `build_sumba.py` writes live `index.html` from Bali template � if template loses Compare/Ledger, rebuild fails hard with no recovery path (unlike Sumbawa/Gili inject).
- **Durable fragments** extracted from live into `pulau-sumba/build/ledger/`:
  - `ledger.css` � `ledger.html` � `init_ledger.js` � `compare_btn.html`
  - Core mid + segmid + tenure chips preserved
- **`inject_ledger.mjs`:** post-build inject (idempotent if ledger already present)
  - CSS + Compare nav + section + `initLedger` IIFE
  - modeMap `5` � URL `compare` � buildLegend skip in compare � tagline fallback
- **`build_sumba.py`:** after write, runs `node inject_ledger.mjs`; fails hard if ledger still missing
- **Sim:** strip ledger from live ? inject restores Core mid/init/compare � syntax OK � live restored to original
- **`smoke_light`:** hard-checks inject wiring, fragments, live ledger presence
- Live sheet content unchanged this cycle (already had ledger)

### Live / re-run
- `node lombok-map-build/smoke_light.mjs`
- `node pulau-sumba/build/inject_ledger.mjs` (no-op when present)
- http://localhost:8765/view.html?sheet=sumba&mode=compare
- Rebuild: `python build_sumba.py` (from pulau-sumba/build) now re-applies ledger automatically

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run smoke` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false; keep ocean/hover guards.
4. Optional: Lombok `assemble.mjs` still inherits ledger from Bali SRC � add fragment inject only if assemble ever targets live without full Bali ledger.


## 2026-08-08T21:29:24.944Z (scheduled cycle � Sumba builder ocean USU fix)

### Done
- **Ran `smoke_light.mjs` first:** places=235 hard=0 soft=0 http=20/20
- **Gap (ocean under zoom):** `build_sumba.py` `svg_stage()` still emitted paper-tone `oceanWash` with `cx=50%` / `r=70%` and `width/height=100%` ocean rects � next rebuild would evaporate ocean under region zoom (live already had USU blue stack).
- **`pulau-sumba/build/build_sumba.py`:**
  - USU blue ocean defs (wash / shallow / horizon / vignette / waves / ripple)
  - `ocean-stack` oversized rects `-400..1500` (never 100%)
  - Post-write hard-validate: USU present � no % coords � no paper-tone � no 100% wash � stack present
- **`smoke_light`:** hard-check Sumba builder ocean USU emit + post-validate (bad-emit patterns only)
- **Docs:** IMPROVEMENTS.md ocean guard note
- Live Sumba sheet unchanged (already correct); rebuild path now matches Gili/Sumbawa durability

### Live / re-run
- `node lombok-map-build/smoke_light.mjs` / `npm run health`
- http://localhost:8765/view.html?sheet=sumba&mode=land&area=nihiwatu
- Rebuild (when Python + shapely available): `python build_sumba.py` keeps USU ocean

### Next
1. Land UX stable � only ship clear regressions or user-requested features.
2. Prefer `npm run health` / `smoke_light.mjs` before inventing polish.
3. Keep serve.json cleanUrls false + friendly redirects; keep ocean/hover guards (USU ocean, stroke-dasharray none).
4. Optional: Lombok assemble ledger fragment inject only if assemble promotes without full Bali ledger.

