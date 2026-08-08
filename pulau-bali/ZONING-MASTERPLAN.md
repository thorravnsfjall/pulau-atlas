# PULAU · Plat II — All-Bali Zoning Master Plan

**Objective.** One zoning map covering all of Bali: exceptionally accurate (official vector geometry only, never hand-traced), deep zoom (parcel level, hairline borders at ×60+), in the PULAU field-guide aesthetic proven by the Plat II demonstration sheet.

**The bar for "accurate."** Every polygon traceable to an official source (RDTR where it exists, RTRW where it doesn't), each carrying: zone code + bilingual name, authority level, regulation reference (Perda/Perbup No.), data vintage, and source portal. No geometry we drew ourselves. Where only raster WMS exists, we show the official raster as an overlay — we do not trace it.

**Reality of the data (verified 2026-07-07).**
- RDTR = parcel-tight detail plans with zoning rules (KDB/KLB). Badung has 6 (OSS-integrated, 2023 vintage on SIMTARU). Other regencies: partial — inventory needed. Gaps are covered by regency RTRW (coarser but official).
- Portals: SIMTARU Badung (simtaru-badung.citymap.id — has an "Unduhan" download panel; page reachable, its GeoServer/ArcGIS endpoints blocked from Claude's sandbox), GISTARU RDTR Interaktif (gistaru.atrbpn.go.id), Bali province tarubali.baliprov.go.id + Bali Satu Data.
- Consequence: **data must enter via Thor's browser** (harvester tool or portal downloads), then Claude does everything else in the sandbox.
- Zone taxonomy anchor: Permen ATR/BPN 14/2021 zone classification (K, R/PM, P, HL, SP, SS, RTH, KT, SPU, IN…). One dictionary maps every source code → unified schema + build-verdict.

---

## Phases

### Phase 0 — Foundations (Claude, ~1 session) ✅ partly done
1. Aesthetic proof — DONE (zoning.html demonstration).
2. Unified attribute schema: `{zone_code, name_id, name_en, authority, regulation, kdb, klb, kdh, vintage, source, regency, kecamatan}`.
3. Zone dictionary v1: full Permen 14/2021 code list × (EN/ID names, verdict yes/no/conditional, guidance, pitfalls). Extends the 7-zone ZMETA already written.

### Phase 1 — Data acquisition (Thor + Claude, the long pole)
4. Claude builds **harvester.html** — a local tool Thor opens in Chrome. It probes each portal's ArcGIS/GeoServer REST endpoints from his browser (no sandbox restrictions), pages through features (`resultOffset`), and saves per-kecamatan GeoJSON files into a `data-in/` folder. Includes per-portal presets + a log pane. Manual fallback for each regency: portal download panels (start: SIMTARU Badung → Unduhan → Tata Ruang → RDTR Kab. Badung 2023).
5. Regency-by-regency campaign, priority order: **Badung → Denpasar → Gianyar → Tabanan → Klungkung (incl. Nusa) → Buleleng → Karangasem → Bangli → Jembrana.**
6. Coverage inventory: matrix regency × {RDTR?, vintage, format, fields} + RTRW fallback for gaps. Output: `data-in/INVENTORY.md`.

### Phase 2 — Normalization pipeline (Claude, per delivery)
7. Python pipeline (shapely/pyshp): validate + fix geometry, reproject to WGS84, drop slivers (<0.5 are), snap shared edges, map source fields → unified schema via per-portal mapping table, tag authority/vintage.
8. Merge into the island master: `bali_zoning.master.geojson` + per-kecamatan splits. QA report each run: polygon counts, area sums vs source, unknown-code list (must reach zero).

### Phase 3 — Scale architecture (decision gate, Claude)
9. Measure the merged data. **If ≤ ~50 MB / ~60k polygons:** Strategy B — keep the dependency-free SVG engine from Plat II, add per-kecamatan lazy loading (fetch chunks intersecting the view) + level-of-detail simplification when zoomed out. **If larger:** Strategy A — tippecanoe → PMTiles single-file archive + MapLibre GL themed to the paper aesthetic (hatching via sprites, cream palette, Fraunces/Mono labels); still a static Cloudflare site.
10. Either way: precision untouched at max zoom; simplification only at far zooms.

### Phase 4 — Viewer build (Claude)
11. Port the Plat II UI to all-Bali: regency/kecamatan jump nav (the field-guide index), search (kecamatan/desa), parcel dossier with regulation citation + verdict, legend with per-zone toggles/counts, live scale bar, lat/lon readout, permalinks (`?lat&lon&z`), measure-in-are tool.
12. Coverage honesty layer: areas with RTRW-only shading get a visible "detail plan pending" wash + dossier note.

### Phase 5 — Accuracy audit (Claude + Thor)
13. 25-point ground-truth check: known parcels (Bingin cliff row, Batu Bolong, Nyanyi, Kedungu, Sanur SEZ edge…) compared against GISTARU interactive screenshots Thor captures.
14. Alignment checks: coastline vs OSM/BIG, sempadan ribbons continuous, no zone gaps/overlaps > 1 m². Vintage + disclaimer stamped on every sheet ("screening only — verify at GISTARU/OSS before transacting").

### Phase 6 — Integrate & ship (Claude)
15. Plat I ↔ Plat II deep links (island map area → zoning at that spot).
16. **Ledger join:** compute per-area zone composition ("Canggu: 44% PM · 19% K · 28% P…") — a new column/panel in the compare table.
17. Cloudflare deploy package + README; versioned releases per data vintage.

---

## Risks & mitigations
- **Portal endpoints hidden/CORS-blocked even in browser** → fall back to manual portal downloads (SHP), Claude converts.
- **A regency has no vector RDTR** → official WMS raster overlay + RTRW vectors; flagged, never traced.
- **Field-name chaos between portals** → per-portal mapping tables in the pipeline, unknown codes fail loudly.
- **File size explodes** → Phase 3 gate flips to PMTiles; aesthetic preserved via custom style.
- **Legal drift (new Perda/moratorium changes)** → vintage stamps + a refresh run re-executes the pipeline on new downloads.

## Working agreement for scheduled runs (every 30 min)
Each run: read `ZONING-PROGRESS.md` → do the next unblocked step in a ≤25-minute chunk → verify (node --check / geometry QA) → update progress file + task list → if blocked on Thor (downloads), write the exact ask at the top of the progress file and stop. Never fabricate zoning data. Deliverables land in the project folder; the zip is rebuilt only when the site is green.
