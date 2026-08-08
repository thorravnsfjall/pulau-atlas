# Plat II - Coverage Inventory
_Phase 1.6 - regulation side filled 2026-07-10 from official provincial sources; the DATA side (SS2) is filled only from real deliveries in `data-in/` - a drop row is never written from assumptions. Column spec: SCHEMA.md SS5._

## 1. Regency coverage matrix

Priority order = build order. "RDTR published" = established by perbup/perwali per PUPRKIM Bali status page (data 2024-07-11, updated 2024-09; Gianyar count updated per Feb-2026 note). Verify live status on GISTARU at harvest time - in-process RDTRs keep landing.

| # | regency | RDTR published | RTRW fallback (perda) | coverage | data status |
|---|---|---|---|---|---|
| 1 | Badung | **6 / 100%** of regency | 26/2013 (2013-2033, revising) | full | ⚑ awaiting first delivery (harvester ready) |
| 2 | Denpasar | **5 / 100%** of city | 8/2021 (2021-2041) | full | not started |
| 3 | Gianyar | **7** per Feb-2026 note (4 in 2024) | 2/2023 (2023-2043) | ~full | not started |
| 4 | Tabanan | 2 (+8 in process, incl. Tanah Lot KEP) | 3/2023 (2023-2043) | 16% | not started |
| 5 | Klungkung (incl. Nusa) | **0** - none established | 1/2024 (2024-2044) | 0% | not started - RTRW-only regency |
| 6 | Buleleng | 2 (+5 in process) | 9/2013 (2013-2033, revising) | 6% | not started |
| 7 | Karangasem | 2 (+7 in process) | 17/2020 (2012-2032 rev.) | 9% | not started |
| 8 | Bangli | 1 (+4 in process) | 1/2023 (2023-2043) | 23% | not started |
| 9 | Jembrana | 2 (+5 in process) | 1/2023 (2023-2043) | 14% | not started |

Province: RTRWP Bali Perda 2/2023 (2023-2043). Raster-only RDTR -> WMS overlay note, no vectors. Klungkung/Nusa Penida note: no RDTR = OSS falls back to manual PKKPR - flag in viewer coverage-honesty layer when we get there.

### 1b. Published RDTRs = harvest targets (per regency, reg + period)

- **Badung:** Kuta Selatan 2021-2041 (Perbup 59/2021) · Kuta 2021-2041 (8/2021) · Kuta Utara 2021-2041 (9/2021) · WP Abiansemal 2023-2043 (6/2023) · WP Mengwi 2022-2042 (34/2022) · WP Petang 2023-2043 (28/2023)
- **Denpasar:** WP Utara 2022-2042 (Perwali 1/2022) · WP Timur 2023-2043 (7/2023) · WP Selatan 2023-2043 (8/2023) · WP Barat 2022-2042 (59/2022) · WP Tengah 2022-2042 (58/2022)
- **Gianyar:** Ubud 2023-2043 (Perbup 7/2023) · Sukawati 2023-2043 (24/2023) · Tegalalang 2024-2044 (1/2024) · Payangan 2023-2043 (23/2023) · Gianyar/Blahbatuh/Tampaksiring (in process 2024, likely published since - verify)
- **Tabanan:** Kaw. Perkotaan Tabanan 2023-2043 (Perbup 101/2023) · Selemadeg Barat 2024-2044 (20/2024)
- **Jembrana:** Kaw. Perkotaan Negara 2023-2043 (Perbup 4/2023) · Melaya 2024-2044 (7/2024)
- **Buleleng:** Kaw. Terpadu Batu Ampar 2023-2043 (Perbup 37/2023) · Kaw. Perkotaan Singaraja 2021-2041 (5/2021)
- **Karangasem:** Kaw. Perkotaan Amlapura 2023-2043 (Perbup 6/2023) · WP Karangasem 2024-2044 (5/2024)
- **Bangli:** Geopark Batur 2024-2044 (Perbup 6/2024)
- **Klungkung:** none (Nusa Penida RDTR stalled pre-2024: to be split into 3 delineations)

Source: PUPRKIM Bali "Status RTRW dan RDTR di Provinsi Bali" (tarubali.baliprov.go.id, publ. 2024-07-31, upd. 2024-09-12); Gianyar-7 note from a Feb-2026 tarubali page. Regulation inventory only - NOT evidence that vectors are downloadable; that is established per portal at harvest time.

## 2. Ingested drops
_One row per drop that entered the pipeline. normalize.py prints a ready-to-paste row in each QA report._

| file | regency | layer | authority | vintage | format | fields | status |
|---|---|---|---|---|---|---|---|
| _(none yet)_ | | | | | | | |

## 3. Gaps / blockers

- 2026-07-07: no data received yet. Badung pull waiting on Thor (see ZONING-PROGRESS.md ⚑).
- 2026-07-10: regulation side inventoried (above). Open questions for harvest: current Gianyar count (7?), whether the ~15 "in process 2024" RDTRs across Tabanan/Jembrana/Buleleng/Karangasem/Bangli/Klungkung have been established since, and which of all these expose vector endpoints vs download-only vs raster-only.
- 2026-07-11 (backend recon, scheduled — all fetched, nothing invented): **gistarubali.id is NOT an RDTR-vector source.** Its own disclaimer: data "merujuk pada tarubali.baliprov.go.id", province RTRW **Perda 02/2023** only, explicitly "bukan dasar acuan KKPR." The upstream SIGTARUBALI viewer runs on **Google My Maps** (4 public mids under `google.com/maps/d/…`, incl. "Peta Rencana" mid `1dcONlxKDQCPo65fQ--jxn68sdCrqPo-P`) — proprietary/raster-ish, coarse; a possible provincial-vector *fallback* only via My-Maps KML export (rtrw_prov tier, untested). Two official GeoServers documented in the 2018 INA-SDI catalogue and re-confirmed as harvest targets: **Denpasar** `geoportal.denpasarkota.go.id:8080/geoserver` (layers incl. penggunaan lahan + **garis pantai/coastline** — a candidate city-extent basemap source) and **Bali prov** `baliprov.ina-sdi.or.id:8080/geoserver` (admin/roads/rivers only, 2018-era, likely stale). **Sandbox cannot reach any of them** — the fetch proxy's provenance gate rejects the bare `http://…:8080/geoserver` URLs, and web_fetch strips `<script>` so gistarubali's unadvertised map backend stays invisible. ⟹ these remain **browser/QGIS (⚑ Thor) targets**, not sandbox-harvestable. RDTR route is unchanged: national GISTARU (`_RDTR_<bps4>_*`, token-gated) or per-kabupaten SIMTARU via the harvester.
