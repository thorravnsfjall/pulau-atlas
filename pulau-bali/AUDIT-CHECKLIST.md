# PULAU · Plat II — Accuracy Audit Checklist (Phase 5)

_Authored 2026-07-08 (scheduled run). Runnable once the first merge output exists. **Nothing in this file is zoning data** — probe coordinates are navigation aids (±150 m) for finding each spot in the viewer and on GISTARU; expectations are hypotheses to verify against official portals, never inputs to the pipeline._

**Pass bar (masterplan §13–14):** boundary position within ~10–20 m of the GISTARU rendering at RDTR scale · zone classification exact · sempadan ribbons continuous · no gaps/overlaps > 1 m² in merged output · vintage + disclaimer visible on the sheet.

---

## How to run

1. Data in: at least one regency merged (`pipeline/out/kecamatan/index.json` non-empty). Serve `pulau-bali/` over http, open `plat2.html`.
2. For each probe point below: click its permalink → compare the on-sheet zoning against a GISTARU RDTR Interaktif screenshot of the same spot (capture procedure in §C).
3. Record verdicts in §E. A point in a regency with no data yet = `n/a` (not a fail).
4. Run the automated checks (§B) after **every** merge; §A is per-audit-session.

---

## A. Ground-truth probe points (25)

Columns: point (links into the viewer) · ~lat, lon · what to check (screening hypothesis — confirm on GISTARU, correct this table where wrong).

### Badung — 9 (first data expected here)

| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 1 | [Bingin cliff row, Pecatu](plat2.html?lat=-8.80650&lon=115.11200&z=600) | -8.8065, 115.1120 | Cliff-edge tourism strip vs sempadan pantai ribbon; ribbon continuity along cliff line |
| 2 | [Batu Bolong, Canggu](plat2.html?lat=-8.65970&lon=115.13000&z=600) | -8.6597, 115.1300 | Beach temple kesucian buffer vs adjacent tourism/commerce; verdict rendering at boundary |
| 3 | [Seminyak core, Jl. Kayu Aya](plat2.html?lat=-8.68100&lon=115.15700&z=600) | -8.6810, 115.1570 | Dense K/W mix; parcel-level boundaries hairline at ×60+, no sliver artifacts |
| 4 | [Kuta Beach frontage](plat2.html?lat=-8.71800&lon=115.16850&z=600) | -8.7180, 115.1685 | Sempadan pantai vs hotel frontage row; RDTR Kuta legend joins dictionary cleanly |
| 5 | [Kedonganan / Jimbaran bay row](plat2.html?lat=-8.76400&lon=115.16700&z=600) | -8.7640, 115.1670 | Fish-café strip: KT/K vs beach setback; kecamatan seam Kuta↔Kuta Selatan has no gap |
| 6 | [Nusa Dua ITDC enclave](plat2.html?lat=-8.80300&lon=115.23300&z=400) | -8.8030, 115.2330 | Special tourism estate zoning (KPar/KT); enclave boundary matches official edge |
| 7 | [Tahura Ngurah Rai mangrove](plat2.html?lat=-8.75600&lon=115.19200&z=400) | -8.7560, 115.1920 | Protection zone (HL/RTH family) hatched, verdict NO; no tourism bleed into mangrove |
| 8 | [Uluwatu temple radius, Pecatu](plat2.html?lat=-8.82900&lon=115.08500&z=400) | -8.8290, 115.0850 | Kawasan kesucian pura radius present as zone/overlay; dossier flags conditional/no |
| 9 | [Seseh–Munggu rice belt](plat2.html?lat=-8.65100&lon=115.10500&z=400) | -8.6510, 115.1050 | LP2B/LSD agricultural protection vs creeping R/W; verdict conditional-at-best, not YES |

### Denpasar — 3

| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 10 | [Sanur beachfront, Sindhu](plat2.html?lat=-8.68800&lon=115.26200&z=600) | -8.6880, 115.2620 | Tourism strip depth vs sempadan; boundary at beach walk |
| 11 | [KEK Sanur edge](plat2.html?lat=-8.67900&lon=115.26300&z=400) | -8.6790, 115.2630 | Special economic zone boundary crisp; provenance shows correct regulation ref |
| 12 | [Niti Mandala Renon](plat2.html?lat=-8.67100&lon=115.23500&z=400) | -8.6710, 115.2350 | Government/office core (KT/SPU) + RTH ring; civic zones not misread as commerce |

### Gianyar — 3

| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 13 | [Ubud Monkey Forest edge](plat2.html?lat=-8.51900&lon=115.25900&z=600) | -8.5190, 115.2590 | Sacred forest (RTH/kesucian) vs guesthouse belt; hard edge, no overlap |
| 14 | [Tegallalang terraces](plat2.html?lat=-8.43100&lon=115.27900&z=300) | -8.4310, 115.2790 | Agri protection vs viewpoint-café strip along road; LP2B integrity |
| 15 | [Pantai Purnama, Ketewel](plat2.html?lat=-8.59800&lon=115.32500&z=400) | -8.5980, 115.3250 | Black-sand coast sempadan + ceremony access; RTRW fallback if no RDTR (dashed) |

### Tabanan — 4

| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 16 | [Nyanyi beach dev zone](plat2.html?lat=-8.61350&lon=115.07550&z=400) | -8.6135, 115.0755 | Active development front: tourism designation extent vs rice land |
| 17 | [Kedungu](plat2.html?lat=-8.60100&lon=115.05000&z=400) | -8.6010, 115.0500 | Same front further west; watch for RTRW-only dashed rendering + honesty flags |
| 18 | [Tanah Lot radius](plat2.html?lat=-8.62100&lon=115.08680&z=400) | -8.6210, 115.0868 | Kesucian pura radius (Perda Bali sacred-site rules); overlay/zone present, verdict not YES |
| 19 | [Jatiluwih terraces](plat2.html?lat=-8.36900&lon=115.13100&z=200) | -8.3690, 115.1310 | UNESCO cultural landscape: strict agri/heritage protection, zero build verdicts |

### Klungkung · Buleleng · Karangasem · Bangli · Jembrana — 6

| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 20 | [Crystal Bay, Nusa Penida](plat2.html?lat=-8.72800&lon=115.45800&z=400) | -8.7280, 115.4580 | Island tourism pocket vs coastal protection; Nusa chunks land under Klungkung |
| 21 | [Lovina strip, Kalibukbuk](plat2.html?lat=-8.15800&lon=115.02500&z=400) | -8.1580, 115.0250 | North-coast tourism ribbon; narrow sempadan on calm coast |
| 22 | [Amed coast](plat2.html?lat=-8.33600&lon=115.64700&z=400) | -8.3360, 115.6470 | Fishing+dive strip; smallholder W vs protection on steep slopes |
| 23 | [Besakih radius](plat2.html?lat=-8.37400&lon=115.45200&z=200) | -8.3740, 115.4520 | Largest kesucian radius in Bali; verify wide conditional/no belt |
| 24 | [Penelokan rim, Kintamani](plat2.html?lat=-8.27600&lon=115.36200&z=300) | -8.2760, 115.3620 | Geopark caldera rim: protection + viewpoint strip; slope rules in dossier notes |
| 25 | [Medewi point](plat2.html?lat=-8.41600&lon=114.80600&z=400) | -8.4160, 114.8060 | West-coast surf hamlet; sparse RDTR coverage → RTRW dashed + flags correct |

---

## B. Automated geometry checks (run after every merge)

| ✓ | Check | How (today) | Script (planned) |
|---|-------|-------------|------------------|
| ☐ | No gaps/overlaps > 1 m² between neighbouring parcels within one authority layer | spot-check seams at ×200+ around points 3, 5, 13 | `pipeline/audit_geom.py` — shapely union/difference per kecamatan pair |
| ☐ | Authority layering correct (rdtr wins over rtrw_*; no double-draw) | isolate a zone via legend hover at an RDTR/RTRW seam | audit_geom.py — count stacked polygons per sample point |
| ☐ | Coastline offset: merged zoning edge vs basemap coast ≤ ~50 m (basemap is ~13 m generalized — flag, don't "fix") | visual sweep at z≈300 along south coast | audit_geom.py — sample nearest-distance at N coast points |
| ☐ | Bbox sanity: every chunk inside Bali frame 114.40–115.75 / -8.90–-8.00 | already enforced by normalize.py gate | keep as merge assert |
| ☐ | Area conservation: Σ parcel areas per kecamatan within 1% of source QA histogram | compare MERGE-QA.md vs normalize QA report | diff step in audit_geom.py |
| ☐ | Zero unknown zone codes (viewer skips + warns; must be none) | browser console on full load | normalize.py already fails loud — confirm 0 skips |
| ☐ | Dictionary `provisional` entries confirmed against delivered legend | dossier flag disappears only after dictionary bump | list in normalize QA output |

`audit_geom.py` does not exist yet — scaffold + synthetic selftest is buildable before real data (same pattern as merge.py). Logged as follow-up in ZONING-PROGRESS.md.

## C. GISTARU capture procedure (Thor, ~2 min/point)

1. Open `gistaru.atrbpn.go.id/rdtrinteraktif` → search the locality (or paste coords) → zoom until parcel boundaries are crisp.
2. Screenshot including the legend and scale bar → save to `pulau-bali/data-in/audit/NN_slug.png` (e.g., `01_bingin.png`). The folder is created on first save; files there are reference imagery, never pipeline input.
3. If GISTARU shows no RDTR at that spot, note "RTRW only" — that itself is a check (our sheet must show dashed + pending flags there).

## D. Sheet-level stamps

| ✓ | Item | Where |
|---|------|-------|
| ☐ | Disclaimer ribbon visible ("screening, not legal advice · verify at GISTARU / OSS") | viewer top ribbon — shipped |
| ☐ | Per-parcel provenance: authority, regulation, vintage, retrieved, source | dossier — shipped |
| ☐ | Sheet-level data-vintage line once first data lands (masthead or colophon) | **to add** with first delivery |
| ☐ | RTRW-only areas dashed + "detail plan pending" flag | shipped (`pend` class + dossier flag) |

## E. Results log

| Date | Data vintage | Points passed / checked / n-a | Auto checks | Notes |
|------|--------------|-------------------------------|-------------|-------|
| _—_ | _—_ | _—_ | _—_ | _first entry after first merged regency_ |
