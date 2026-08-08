# Plat II — Unified Attribute Schema (v1)
_Phase 0.2 · 2026-07-07 · enforced by `pipeline/normalize.py` (Phase 2). Every polygon in `bali_zoning.master.geojson` conforms to this._

Principle: **per-feature properties store source facts only.** Display strings (EN/ID names, verdicts, guidance, colors) are joined at build time from `zone_dictionary.json` keyed on `zone_code`. If a `zone_code` is missing from the dictionary, the pipeline MUST abort (fail-loud rule) — never guess.

## 1. Feature properties

| field | type | req | meaning | example |
|---|---|---|---|---|
| `zone_code` | string | ✔ | Canonical Permen ATR/BPN 14/2021 code, uppercase, subzone suffix kept | `W`, `R-3`, `K-1`, `PS`, `RTH-2` |
| `zone_code_src` | string | ✔ | Verbatim code/name as delivered by the portal, untouched | `Zona Pariwisata` |
| `name_id` | string | ✔ | Indonesian zone name (from dictionary at normalize time) | `Kawasan Pariwisata` |
| `name_en` | string | ✔ | English zone name (from dictionary) | `Tourism` |
| `authority` | enum | ✔ | `rdtr` \| `rtrw_kab` \| `rtrw_prov` — plan level the geometry comes from | `rdtr` |
| `regulation` | string | ✔ | Legal instrument, human-readable; from source attrs or portal metadata — never invented | `Perbup Badung No. <n>/<yyyy> — RDTR <kecamatan>` |
| `kdb` | int \| null | – | Max building coverage % (KDB); null if source doesn't state it | `40` |
| `klb` | float \| null | – | Max floor-area ratio (KLB) | `1.2` |
| `kdh` | int \| null | – | Min green ratio % (KDH) | `30` |
| `gsb` | string \| null | – | Setback rule (GSB) verbatim if stated | `≥ 4 m` |
| `vintage` | string | ✔ | Dataset/regulation year, `YYYY` or `YYYY-MM` | `2023` |
| `source` | enum | ✔ | Portal id — see §3 registry | `simtaru-badung` |
| `source_layer` | string | ✔ | Layer/service name inside the portal | `RDTR_KutaSelatan` |
| `source_fid` | string \| null | – | Feature id in the source layer | `1042` |
| `retrieved` | date | ✔ | Date Thor pulled the file, `YYYY-MM-DD` | `2026-07-09` |
| `regency` | string | ✔ | Kabupaten/Kota, title case, no "Kabupaten" prefix | `Badung` |
| `kecamatan` | string | ✔ | District | `Kuta Selatan` |
| `desa` | string \| null | – | Village if the source carries it | `Pecatu` |

Null policy: a required field the source cannot supply blocks ingest of that layer (record the gap in `INVENTORY.md`, ask Thor for the missing metadata — usually visible on the portal page). Optional fields are null, never `"—"` or `""`.

## 2. Geometry contract

- CRS: EPSG:4326 (WGS84 lon/lat). Reproject on ingest (portals often deliver EPSG:3857 or UTM 50S / EPSG:32750).
- Types: `Polygon` / `MultiPolygon` only. Lines & points (sempadan centerlines, markers) go to sidecar files, not the master.
- Validity: `shapely.make_valid` on every feature; self-intersections fixed, results logged.
- Slivers: parts < 0.5 are (50 m²) dropped + counted in the QA report.
- Precision: coordinates rounded to 7 decimals; no Z/M dimensions.
- Every feature's geometry is the source's geometry. **No hand-tracing, no smoothing, no redrawing — ever.** Raster-only sources become WMS overlay notes, not vectors.

## 3. Source registry (`source` enum)

| id | portal | base | notes |
|---|---|---|---|
| `simtaru-badung` | SIMTARU Kab. Badung | simtaru-badung.citymap.id | "Unduhan" panel; RDTR 2023, OSS-integrated |
| `gistaru-rdtr` | GISTARU RDTR Interaktif | gistaru.atrbpn.go.id | national RDTR viewer (ATR/BPN) |
| `tarubali` | Tata Ruang Prov. Bali | tarubali.baliprov.go.id | province RTRW |
| `bali-satu-data` | Bali Satu Data | (URL tbc on first use) | province open-data catalog |

New portals get a row here + a mapping table (§6) before their data is merged.

## 4. Canonical zone codes — starter set

Canonical taxonomy = Permen ATR/BPN 14/2021 (RDTR database standard). Full list with EN/ID names + verdicts lands in `zone_dictionary.json` (Phase 0.3); this starter is orientation only and is verified there against the regulation text.

Lindung (protection): `BA` badan air · `HL` hutan lindung · `PS` perlindungan setempat (sempadan pantai/sungai/jurang) · `RTH` ruang terbuka hijau (`RTH-1…`) · `CB` cagar budaya.
Budidaya (development): `R` perumahan (`R-1`…`R-5`, density high→low) · `K` perdagangan & jasa (`K-1`…`K-3`, scale) · `W` pariwisata · `KT` perkantoran · `P` pertanian (`P-1`…`P-4`) · `KPI` industri · `SPU` sarana pelayanan umum (`SPU-1`…`SPU-4`) · `C` campuran (mixed) · `TR` transportasi · `HK` pertahanan & keamanan · `PL` peruntukan lainnya · `BJ` badan jalan.

### ⚠ Legacy remap — demonstration sheet (zoning.html)
The Plat II demo predates this schema and used ad-hoc codes. **Demo codes are display-only and must never enter the dataset.** Remap:

| demo (zoning.html ZMETA) | canonical | note |
|---|---|---|
| `K` "Tourism / Kawasan Pariwisata" | `W` | canonical `K` means perdagangan & jasa! |
| `PM` "Residential / Permukiman" | `R` (subzone per source) | |
| `TR` "Trade & services" | `K` | demo `TR` ≠ canonical `TR` (transportasi)! |
| `SP` "Coastal setback / Sempadan Pantai" | `PS` | masterplan's "SP/SS" shorthand also → `PS` |
| `P`, `HL`, `RTH` | unchanged | |

## 5. `data-in/` conventions

- Thor drops portal files (GeoJSON / SHP zip / GDB zip) with any filename — do not rename after download.
- One drop = one optional sidecar `<filename>.note.txt` (a line or two: portal page, regulation name/number shown on screen, download date) for metadata the file itself lacks.
- Raw drops are read-only; the pipeline never edits them. Normalized outputs go to `pipeline/out/` (Phase 2).
- Every ingested drop gets a row in `data-in/INVENTORY.md`: file · regency · layer · authority · vintage · format · fields seen · status.

## 6. Per-portal field mapping

Actual attribute names differ per portal (KUGI-style names like `NAMOBJ`, `KODEZONA`, `WADMKC` are common candidates — **unverified until the first real delivery**). Rules:

- Each source gets `pipeline/mappings/<source>.json`: `{source_field → schema_field}` + `{source zone value → canonical zone_code}`.
- Mapping tables are written from the actual fields of the first delivery, never assumed.
- Unmapped source fields → warning list in the QA report. Unmapped **zone values → hard abort** (fail loud, extend dictionary, rerun).

## 7. Example feature (illustrative only — not data)

```json
{ "type": "Feature",
  "properties": {
    "_example": true,
    "zone_code": "W", "zone_code_src": "Zona Pariwisata",
    "name_id": "Kawasan Pariwisata", "name_en": "Tourism",
    "authority": "rdtr", "regulation": "Perbup Badung No. <n>/<yyyy> — RDTR Kuta Selatan",
    "kdb": 40, "klb": 1.2, "kdh": 30, "gsb": null,
    "vintage": "2023", "source": "simtaru-badung",
    "source_layer": "RDTR_KutaSelatan", "source_fid": "1042",
    "retrieved": "2026-07-09",
    "regency": "Badung", "kecamatan": "Kuta Selatan", "desa": "Pecatu"
  },
  "geometry": { "type": "MultiPolygon", "coordinates": [] }
}
```
