#!/usr/bin/env python3
"""
PULAU Plat II - normalization pipeline (Phase 2.7).
Enforces data-in/SCHEMA.md. One drop file in -> one normalized GeoJSON + QA report out.

Usage:
  python3 normalize.py <drop-file> --source <source-id> --retrieved YYYY-MM-DD [options]
  python3 normalize.py --selftest

Modes:
  * No mapping file for <source-id>  -> INSPECT mode: reads the drop, reports actual
    field names + distinct zone-ish values, writes mappings/<source>.json.PROPOSED
    (empty targets, to be filled from the delivery's own legend - never assumed).
    Exit code 2.
  * Mapping present -> NORMALIZE mode: validate, reproject, clean, map, join
    dictionary, write pipeline/out/<stem>.normalized.geojson + <stem>.qa.md.

Hard rules (SCHEMA.md):
  - fail loud on any zone value not resolvable to zone_dictionary.json `zones`
  - required schema fields missing -> abort (record gap, ask Thor)
  - geometry is the source's geometry: make_valid + sliver-drop only, never redrawn
  - demo_zoning_html aliases are DISPLAY-ONLY and are never consulted here
  - esriJSON drops (harvester f=json fallback / raw DevTools saves) are converted
    rings->polygons losslessly at read time; uncontained "holes" are promoted to
    outer rings (bad-orientation servers, arcgis2geojson rule). Vertices untouched.
Deps: shapely>=2, pyproj (pip install shapely pyproj pyshp --break-system-packages)
"""
import argparse, json, math, os, re, sys, tempfile, zipfile, datetime

try:
    from shapely.geometry import shape, mapping as geo_mapping, Polygon, MultiPolygon, GeometryCollection
    from shapely.validation import make_valid
    from shapely.ops import transform as shp_transform
    import shapely
except ImportError:
    sys.exit("ABORT: shapely not installed. pip install shapely --break-system-packages")
try:
    import pyproj
except ImportError:
    sys.exit("ABORT: pyproj not installed. pip install pyproj --break-system-packages")

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_IN = os.path.normpath(os.path.join(HERE, "..", "data-in"))
DICT_PATH = os.path.join(DATA_IN, "zone_dictionary.json")
MAPPINGS_DIR = os.path.join(HERE, "mappings")
OUT_DIR = os.path.join(HERE, "out")

SLIVER_M2 = 50.0            # 0.5 are (SCHEMA SS2)
ROUND_DECIMALS = 7
UTM_BALI = "EPSG:32750"     # UTM 50S - area/sliver math
REQUIRED = ["zone_code", "zone_code_src", "name_id", "name_en", "authority",
            "regulation", "vintage", "source", "source_layer", "retrieved",
            "regency", "kecamatan"]
OPTIONAL = ["kdb", "klb", "kdh", "gsb", "source_fid", "desa"]
AUTHORITIES = {"rdtr", "rtrw_kab", "rtrw_prov"}
BALI_BBOX = (114.3, -9.2, 115.8, -8.0)  # sanity window (lon,lat)

def log(msg): print(msg, flush=True)
def abort(msg):
    print("ABORT: " + msg, file=sys.stderr, flush=True)
    raise SystemExit(1)

# ---------- dictionary ----------
def load_dictionary(path=DICT_PATH):
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    zones = d["zones"]
    # DISPLAY-ONLY scope deliberately not read: aliases['demo_zoning_html'] (SCHEMA SS4).
    variants = {k: v for k, v in d.get("aliases", {}).get("common_source_variants", {}).items()
                if not k.startswith("_")}
    return zones, variants

def resolve_zone(verbatim, zone_map, zones, variants):
    """verbatim portal value -> canonical code, or None if unknown (caller collects)."""
    if verbatim is None: return None
    raw = str(verbatim).strip()
    if not raw: return None
    cand = zone_map.get(raw, zone_map.get(raw.upper(), raw))
    cand = str(cand).strip().upper()
    if cand in zones: return cand
    if cand in variants and variants[cand] in zones: return variants[cand]
    return None

# ---------- esriJSON -> GeoJSON (harvester f=json fallback / raw DevTools saves) ----------
# Esri spec: outer rings clockwise, holes counterclockwise. Real servers violate
# this, so a "hole" contained by no outer ring is promoted to an outer ring
# (arcgis2geojson rule). Pure format translation - vertices are never altered.

def _ring_signed_area(ring):
    s = 0.0
    for i in range(len(ring) - 1):
        s += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    return s / 2.0

def _point_in_ring(pt, ring):
    x, y = pt
    inside = False
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0], ring[i][1]
        x2, y2 = ring[i + 1][0], ring[i + 1][1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside

def esri_rings_to_geojson(rings):
    outers, holes = [], []
    for r in rings or []:
        pts = [[float(p[0]), float(p[1])] for p in r
               if isinstance(p, (list, tuple)) and len(p) >= 2]
        if len(pts) >= 2 and pts[0] != pts[-1]:
            pts.append(list(pts[0]))
        if len(pts) < 4:
            continue  # degenerate
        a = _ring_signed_area(pts)
        if a == 0:
            continue
        (outers if a < 0 else holes).append(pts)  # CW (a<0) = outer per Esri
    polys = [[o] for o in outers]
    for h in holes:
        for poly in polys:
            if _point_in_ring(h[0], poly[0]):
                poly.append(h)
                break
        else:
            polys.append([h])  # promote: source violated ring orientation
    if not polys:
        return None
    if len(polys) == 1:
        return {"type": "Polygon", "coordinates": polys[0]}
    return {"type": "MultiPolygon", "coordinates": polys}

def esri_geom_to_geojson(g):
    if not isinstance(g, dict):
        return None
    if "rings" in g:
        return esri_rings_to_geojson(g["rings"])
    if "paths" in g:  # polylines -> existing non-polygon sidecar path
        paths = [[[float(p[0]), float(p[1])] for p in path if len(p) >= 2]
                 for path in (g["paths"] or [])]
        paths = [p for p in paths if len(p) >= 2]
        if not paths:
            return None
        return ({"type": "LineString", "coordinates": paths[0]} if len(paths) == 1
                else {"type": "MultiLineString", "coordinates": paths})
    if g.get("x") is not None and g.get("y") is not None:
        try:
            return {"type": "Point", "coordinates": [float(g["x"]), float(g["y"])]}
        except (TypeError, ValueError):
            return None
    return None

def _wkid_to_crs(sr):
    if not isinstance(sr, dict):
        return None
    wkid = sr.get("latestWkid") or sr.get("wkid")
    if wkid in (102100, 102113, 900913):
        return "EPSG:3857"
    try:
        return f"EPSG:{int(wkid)}" if wkid else None
    except (TypeError, ValueError):
        return None

def looks_esrijson(gj):
    if not isinstance(gj, dict):
        return False
    if gj.get("_format") == "esriJSON":
        return True  # harvester envelope
    if str(gj.get("geometryType", "")).startswith("esriGeometry"):
        return True  # raw ArcGIS query response
    fl = gj.get("features")
    return (isinstance(fl, list) and len(fl) > 0 and isinstance(fl[0], dict)
            and "attributes" in fl[0] and "type" not in fl[0])

def read_esrijson(gj, path):
    feats = [{"type": "Feature",
              "properties": dict(ef.get("attributes") or {}),
              "geometry": esri_geom_to_geojson(ef.get("geometry"))}
             for ef in gj.get("features", []) if isinstance(ef, dict)]
    crs = _wkid_to_crs(gj.get("spatialReference"))
    log(f"esriJSON drop: {len(feats)} features converted (rings->polygons)"
        + (f", spatialReference {crs}" if crs else ", no spatialReference declared"))
    return feats, crs, "esrijson"

# ---------- input readers ----------
def read_geojson(path):
    with open(path, encoding="utf-8") as f:
        gj = json.load(f)
    if gj.get("type") == "FeatureCollection":
        feats = gj.get("features", [])
    elif gj.get("type") == "Feature":
        feats = [gj]
    elif looks_esrijson(gj):
        return read_esrijson(gj, path)
    else:
        abort(f"{os.path.basename(path)}: not GeoJSON (Feature/FeatureCollection) nor an esriJSON featureset")
    crs = None
    legacy = gj.get("crs", {})
    if isinstance(legacy, dict):
        name = (legacy.get("properties") or {}).get("name", "")
        m = re.search(r"EPSG[:]{1,2}(\d+)", name, re.I)
        if m: crs = "EPSG:" + m.group(1)
    return feats, crs, "geojson"

def read_shp_zip(path):
    try:
        import shapefile
    except ImportError:
        abort("SHP drop but pyshp missing. pip install pyshp --break-system-packages")
    tmp = tempfile.mkdtemp(prefix="plat2_shp_")
    with zipfile.ZipFile(path) as z: z.extractall(tmp)
    shp = None
    for root, _, files in os.walk(tmp):
        for fn in files:
            if fn.lower().endswith(".shp"): shp = os.path.join(root, fn)
    if not shp: abort(f"{os.path.basename(path)}: no .shp inside zip")
    crs = None
    prj = shp[:-4] + ".prj"
    if os.path.exists(prj):
        try:
            wkt = open(prj, encoding="utf-8", errors="replace").read()
            c = pyproj.CRS.from_wkt(wkt)
            epsg = c.to_epsg()
            crs = f"EPSG:{epsg}" if epsg else None
        except Exception: crs = None
    r = shapefile.Reader(shp)
    fields = [f[0] for f in r.fields[1:]]
    feats = []
    for sr in r.shapeRecords():
        try: geom = sr.shape.__geo_interface__
        except Exception: continue
        feats.append({"type": "Feature",
                      "properties": dict(zip(fields, list(sr.record))),
                      "geometry": geom})
    return feats, crs, "shp"

def load_drop(path):
    low = path.lower()
    if os.path.basename(low).startswith("_manifest__"):
        abort(f"{os.path.basename(path)}: harvester pull-log manifest (sidecar, no features) - not a data drop, do not ingest")
    if low.endswith((".geojson", ".json")): return read_geojson(path)
    if low.endswith(".zip"):
        with zipfile.ZipFile(path) as z:
            names = [n.lower() for n in z.namelist()]
        if any(n.endswith(".gdb/gdbtable") or ".gdb/" in n for n in names):
            abort("FileGDB zip: convert to GeoJSON/SHP first (ogr2ogr) - not auto-ingested")
        if any(n.endswith(".shp") for n in names): return read_shp_zip(path)
        abort("zip contains no .shp")
    abort(f"unsupported drop format: {os.path.basename(path)} (GeoJSON, esriJSON .json, or SHP zip)")

# ---------- geometry ----------
def polygonal_only(geom):
    """make_valid then keep polygonal parts. Returns (poly_geom_or_None, was_fixed)."""
    fixed = False
    if not geom.is_valid:
        geom = make_valid(geom); fixed = True
    if geom.geom_type in ("Polygon", "MultiPolygon"): return geom, fixed
    if geom.geom_type == "GeometryCollection":
        polys = [g for g in geom.geoms if g.geom_type in ("Polygon", "MultiPolygon")]
        if not polys: return None, fixed
        out = polys[0]
        for g in polys[1:]: out = out.union(g)
        return (out if out.geom_type in ("Polygon", "MultiPolygon") else None), fixed
    return None, fixed

def strip_z_round(geom, nd=ROUND_DECIMALS):
    def _r(x, y, z=None): return (round(x, nd), round(y, nd))
    return shp_transform(_r, geom)

class Reprojector:
    def __init__(self, src_crs):
        self.identity = src_crs.upper() in ("EPSG:4326", "OGC:CRS84", "CRS84")
        if not self.identity:
            self.t = pyproj.Transformer.from_crs(src_crs, "EPSG:4326", always_xy=True).transform
        self.to_utm = pyproj.Transformer.from_crs("EPSG:4326", UTM_BALI, always_xy=True).transform
    def to_wgs84(self, geom): return geom if self.identity else shp_transform(self.t, geom)
    def area_m2(self, wgs84_geom): return shp_transform(self.to_utm, wgs84_geom).area

def drop_slivers(geom, reproj):
    parts = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
    kept, dropped = [], 0
    for p in parts:
        if reproj.area_m2(p) < SLIVER_M2: dropped += 1
        else: kept.append(p)
    if not kept: return None, dropped
    return (kept[0] if len(kept) == 1 else MultiPolygon(kept)), dropped

# ---------- mapping ----------
def mapping_path(source): return os.path.join(MAPPINGS_DIR, f"{source}.json")

def load_mapping(source):
    p = mapping_path(source)
    if not os.path.exists(p): return None
    with open(p, encoding="utf-8") as f: m = json.load(f)
    for key in ("field_map", "zone_map", "defaults"):
        m.setdefault(key, {})
    return m

ZONEISH = re.compile(r"(zona|zone|kode|code|namobj|pemanfaatan|peruntukan|fungsi)", re.I)

def inspect_mode(drop_path, source, feats):
    """First delivery for this source: report facts, propose an EMPTY mapping skeleton.
    Values are filled by hand/next run from the delivery's own legend - never assumed."""
    fields, zone_values = {}, {}
    for ft in feats[:5000]:
        for k, v in (ft.get("properties") or {}).items():
            fields.setdefault(k, set())
            if v is not None and len(fields[k]) < 8: fields[k].add(str(v)[:60])
            if ZONEISH.search(k) and v is not None:
                zone_values.setdefault(k, set())
                if len(zone_values[k]) < 80: zone_values[k].add(str(v)[:60])
    log(f"\n== INSPECT {os.path.basename(drop_path)} (source={source}) ==")
    log(f"features: {len(feats)}")
    log("fields seen:")
    for k, vs in fields.items(): log(f"  {k}: e.g. {sorted(vs)[:4]}")
    if zone_values:
        log("zone-ish fields (candidates for zone_code_src):")
        for k, vs in zone_values.items(): log(f"  {k}: {len(vs)} distinct, e.g. {sorted(vs)[:6]}")
    prop = {
        "_source": source,
        "_written_from": os.path.basename(drop_path),
        "_instructions": "Fill field_map/zone_map from THIS delivery's own attributes and the portal legend/Perbup text. Do not guess. Then rename removing .PROPOSED and rerun.",
        "source_crs": None,
        "field_map": {k: "" for k in fields},
        "zone_map": {v: "" for vs in zone_values.values() for v in sorted(vs)},
        "defaults": {"authority": "", "regulation": "", "vintage": "",
                     "regency": "", "kecamatan": "", "source_layer": ""},
    }
    os.makedirs(MAPPINGS_DIR, exist_ok=True)
    out = mapping_path(source) + ".PROPOSED"
    with open(out, "w", encoding="utf-8") as f: json.dump(prop, f, ensure_ascii=False, indent=2)
    log(f"\nwrote {out}")
    log("No mapping existed for this source -> INSPECT mode only. Exit 2.")
    return 2

# ---------- normalize ----------
def normalize(drop_path, source, retrieved, cli_over, out_dir=OUT_DIR, dict_path=DICT_PATH):
    zones, variants = load_dictionary(dict_path)
    feats, file_crs, drop_fmt = load_drop(drop_path)
    if not feats: abort("drop contains no features")
    m = load_mapping(source)
    if m is None: return inspect_mode(drop_path, source, feats)

    src_crs = cli_over.get("source_crs") or m.get("source_crs") or file_crs or "EPSG:4326"
    # fail loud if coords are clearly not lon/lat but crs says 4326
    probe = feats[0].get("geometry") or {}
    try:
        c = probe["coordinates"]
        while isinstance(c, (list, tuple)) and c and isinstance(c[0], (list, tuple)): c = c[0]
        if src_crs.upper() in ("EPSG:4326", "OGC:CRS84") and c and (abs(c[0]) > 180 or abs(c[1]) > 90):
            abort("coordinates exceed lon/lat range but no source_crs declared - set source_crs in the mapping (portal likely delivers EPSG:3857 or EPSG:32750)")
    except (KeyError, IndexError, TypeError): pass
    reproj = Reprojector(src_crs)

    field_map = m["field_map"]; zone_map = m["zone_map"]
    defaults = dict(m["defaults"]); defaults.update({k: v for k, v in cli_over.items() if v})
    defaults["source"] = source; defaults["retrieved"] = retrieved

    out_feats, sidecar = [], []
    unknown_zone, missing_req = {}, {}
    n_fixed = n_slivers = n_nonpoly = n_empty = 0
    area_in = area_out = 0.0
    zone_hist, unmapped_fields = {}, set()

    for i, ft in enumerate(feats):
        props_src = ft.get("properties") or {}
        gj_geom = ft.get("geometry")
        if not gj_geom: n_empty += 1; continue
        try: geom = shape(gj_geom)
        except Exception: n_empty += 1; continue
        if geom.is_empty: n_empty += 1; continue
        geom = reproj.to_wgs84(geom)
        geom, fixed = polygonal_only(geom)
        if fixed: n_fixed += 1
        if geom is None or geom.is_empty:
            n_nonpoly += 1
            sidecar.append({"type": "Feature", "properties": dict(props_src), "geometry": gj_geom})
            continue
        a0 = reproj.area_m2(geom); area_in += a0
        geom, dropped = drop_slivers(geom, reproj)
        n_slivers += dropped
        if geom is None: continue
        area_out += reproj.area_m2(geom)
        geom = strip_z_round(geom)

        p = {}
        for sf, tf in field_map.items():
            if not tf: continue
            if sf in props_src and props_src[sf] not in (None, ""): p[tf] = props_src[sf]
        for k in props_src:
            if k not in field_map: unmapped_fields.add(k)
        for k, v in defaults.items():
            p.setdefault(k, v)

        verbatim = p.get("zone_code_src", p.get("zone_code"))
        canon = resolve_zone(verbatim, zone_map, zones, variants)
        if canon is None:
            unknown_zone.setdefault(str(verbatim), 0)
            unknown_zone[str(verbatim)] += 1
            continue
        z = zones[canon]
        p["zone_code"] = canon
        p["zone_code_src"] = str(verbatim)
        p["name_id"] = z["name_id"]; p["name_en"] = z["name_en"]
        for opt in OPTIONAL: p.setdefault(opt, None)
        for numf, cast in (("kdb", int), ("klb", float), ("kdh", int)):
            if p.get(numf) is not None:
                try: p[numf] = cast(float(str(p[numf]).replace(",", ".")))
                except (ValueError, TypeError): p[numf] = None
        miss = [r for r in REQUIRED if p.get(r) in (None, "")]
        if miss:
            missing_req.setdefault(tuple(miss), 0); missing_req[tuple(miss)] += 1
            continue
        if p["authority"] not in AUTHORITIES:
            abort(f"authority '{p['authority']}' not in {sorted(AUTHORITIES)} (feature {i})")
        p = {k: p[k] for k in REQUIRED + OPTIONAL}
        zone_hist[canon] = zone_hist.get(canon, 0) + 1
        out_feats.append({"type": "Feature", "properties": p, "geometry": geo_mapping(geom)})

    # fail-loud gates (all unknowns listed in one pass)
    if unknown_zone:
        lines = "\n".join(f"  '{k}' x{v}" for k, v in sorted(unknown_zone.items()))
        abort("unmapped zone values (extend zone_map / dictionary from the delivery's own legend, then rerun):\n" + lines)
    if missing_req:
        lines = "\n".join(f"  missing {list(k)} x{v}" for k, v in missing_req.items())
        abort("required schema fields missing (fill mapping defaults or ask Thor for portal metadata):\n" + lines)
    if not out_feats: abort("no features survived normalization")

    # bbox sanity: everything should be near Bali
    xs, ys = [], []
    for ft in out_feats:
        g = shape(ft["geometry"]); b = g.bounds
        xs += [b[0], b[2]]; ys += [b[1], b[3]]
    bb = (min(xs), min(ys), max(xs), max(ys))
    if not (BALI_BBOX[0]-0.5 <= bb[0] and bb[2] <= BALI_BBOX[2]+0.5 and
            BALI_BBOX[1]-0.5 <= bb[1] and bb[3] <= BALI_BBOX[3]+0.5):
        abort(f"output bbox {tuple(round(v,4) for v in bb)} far outside Bali - wrong source_crs?")

    os.makedirs(out_dir, exist_ok=True)
    stem = re.sub(r"[^A-Za-z0-9_.-]", "_", os.path.splitext(os.path.basename(drop_path))[0])
    out_path = os.path.join(out_dir, stem + ".normalized.geojson")
    fc = {"type": "FeatureCollection",
          "_pipeline": {"schema": "SCHEMA.md v1", "normalized": datetime.date.today().isoformat(),
                        "source_file": os.path.basename(drop_path), "source_crs": src_crs},
          "features": out_feats}
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(fc, f, ensure_ascii=False, separators=(",", ":"))
    side_path = None
    if sidecar:
        side_path = os.path.join(out_dir, stem + ".nonpolygon.sidecar.geojson")
        with open(side_path, "w", encoding="utf-8") as f:
            json.dump({"type": "FeatureCollection", "features": sidecar}, f, ensure_ascii=False)

    qa_path = os.path.join(out_dir, stem + ".qa.md")
    d0 = defaults
    inv_row = (f"| {os.path.basename(drop_path)} | {d0.get('regency','?')} | {d0.get('source_layer','?')} | "
               f"{d0.get('authority','?')} | {d0.get('vintage','?')} | "
               f"{drop_fmt} | "
               f"{len(field_map)} mapped/{len(unmapped_fields)} unmapped | normalized {datetime.date.today().isoformat()} |")
    with open(qa_path, "w", encoding="utf-8") as f:
        f.write(f"# QA - {os.path.basename(drop_path)}\n\n")
        f.write(f"- run: {datetime.datetime.now().isoformat(timespec='seconds')} - source `{source}` - crs in `{src_crs}`\n")
        f.write(f"- features in: {len(feats)} - out: {len(out_feats)} - empty/unreadable: {n_empty} - non-polygon to sidecar: {n_nonpoly}\n")
        f.write(f"- geometries fixed (make_valid): {n_fixed} - sliver parts dropped (<{SLIVER_M2:.0f} m2): {n_slivers}\n")
        f.write(f"- area in: {area_in/1e6:.3f} km2 - out: {area_out/1e6:.3f} km2 - delta: {(area_in-area_out)/1e6:.4f} km2\n")
        f.write(f"- bbox (WGS84): {tuple(round(v,5) for v in bb)}\n")
        f.write(f"- unknown zone values: 0 (gate passed) - unmapped source fields (warn): {sorted(unmapped_fields) if unmapped_fields else 'none'}\n")
        f.write("\n## zone histogram\n\n")
        for k in sorted(zone_hist): f.write(f"- `{k}` {zones[k]['name_en']}: {zone_hist[k]}\n")
        f.write("\n## INVENTORY.md row (paste into data-in/INVENTORY.md SS2)\n\n")
        f.write(inv_row + "\n")
    log(f"OK  {out_path}  ({len(out_feats)} features)")
    if side_path: log(f"    sidecar: {side_path}")
    log(f"    QA: {qa_path}")
    return 0

# ---------- selftest ----------
def _sq(lon, lat, d):
    return {"type": "Polygon", "coordinates": [[[lon, lat], [lon+d, lat], [lon+d, lat+d], [lon, lat+d], [lon, lat]]]}

def selftest():
    """Synthetic fixtures only (never real zoning data; written under /tmp; source id
    '_selftest' so nothing can be mistaken for a delivery). Exercises every gate."""
    import shutil
    global MAPPINGS_DIR
    zones, variants = load_dictionary()
    results = []
    def check(name, ok, note=""):
        results.append((name, ok, note)); log(f"  [{'PASS' if ok else 'FAIL'}] {name} {note}")

    tmp = tempfile.mkdtemp(prefix="plat2_selftest_")
    out_dir = os.path.join(tmp, "out")
    real_mappings_dir = MAPPINGS_DIR
    MAPPINGS_DIR = os.path.join(tmp, "mappings")  # never touch real mappings/ (mount forbids deletes)
    map_path = mapping_path("_selftest")
    D = 0.001  # ~111 m -> ~12000 m2, safely above sliver
    base = {"authority": "rdtr", "regulation": "SELFTEST (synthetic)", "vintage": "2026",
            "regency": "Badung", "kecamatan": "Kuta Selatan", "source_layer": "selftest_layer"}

    # resolver unit checks (no demo-alias contamination)
    check("resolve zone_map verbatim", resolve_zone("Zona Pariwisata", {"Zona Pariwisata": "W"}, zones, variants) == "W")
    check("resolve direct canonical", resolve_zone("R-3", {}, zones, variants) == "R-3")
    check("resolve common variant SS->PS", resolve_zone("SS", {}, zones, variants) == "PS")
    if "TR" in zones:
        check("demo alias NOT applied (TR stays TR)", resolve_zone("TR", {}, zones, variants) == "TR",
              "(demo TR->K must never fire in pipeline)")
    check("unknown returns None", resolve_zone("ZONA_XYZ", {}, zones, variants) is None)

    # write selftest mapping (inside tmp)
    os.makedirs(MAPPINGS_DIR, exist_ok=True)
    with open(map_path, "w", encoding="utf-8") as f:
        json.dump({"_source": "_selftest", "_note": "SYNTHETIC TEST FIXTURE - not a portal",
                   "source_crs": None,
                   "field_map": {"ZONA": "zone_code_src", "DESA": "desa", "KDB_": "kdb"},
                   "zone_map": {"Zona Pariwisata": "W", "Permukiman": "R-2"},
                   "defaults": base}, f)
    try:
        # 1. happy path: clean square + bowtie + sliver + linestring + Z coords
        bow = {"type": "Polygon", "coordinates": [[[0,0],[D,D],[D,0],[0,D],[0,0]]]}
        bow["coordinates"] = [[[115.1+x, -8.8+y] for x, y in
                               [(0,0),(D,D),(D,0),(0,D),(0,0)]]]
        z3 = {"type": "Polygon", "coordinates": [[[115.2, -8.7, 5.0], [115.2+D, -8.7, 5.0],
              [115.2+D, -8.7+D, 5.0], [115.2, -8.7+D, 5.0], [115.2, -8.7, 5.0]]]}
        feats = [
            {"type": "Feature", "properties": {"ZONA": "Zona Pariwisata", "DESA": "Pecatu", "KDB_": "40", "EXTRA": 1}, "geometry": _sq(115.15, -8.82, D)},
            {"type": "Feature", "properties": {"ZONA": "Permukiman"}, "geometry": bow},
            {"type": "Feature", "properties": {"ZONA": "Zona Pariwisata"}, "geometry": _sq(115.16, -8.82, 0.00005)},  # ~30 m2 sliver
            {"type": "Feature", "properties": {"ZONA": "Permukiman"}, "geometry": {"type": "LineString", "coordinates": [[115.1, -8.8], [115.2, -8.8]]}},
            {"type": "Feature", "properties": {"ZONA": "Permukiman"}, "geometry": z3},
        ]
        drop = os.path.join(tmp, "selftest_happy.geojson")
        with open(drop, "w") as f: json.dump({"type": "FeatureCollection", "features": feats}, f)
        rc = normalize(drop, "_selftest", "2026-07-07", {}, out_dir=out_dir)
        outp = os.path.join(out_dir, "selftest_happy.normalized.geojson")
        ok = rc == 0 and os.path.exists(outp)
        fc = json.load(open(outp)) if ok else {"features": []}
        n = len(fc["features"])
        check("happy path normalizes", ok and n == 3, f"(3 expected, got {n}: square+bowtie+zsquare; sliver dropped, line sidecarred)")
        if ok and n:
            f0 = fc["features"][0]["properties"]
            check("dictionary join", f0["zone_code"] == "W" and f0["name_en"] == zones["W"]["name_en"] and f0["name_id"] == zones["W"]["name_id"])
            check("field map + cast", f0["desa"] == "Pecatu" and f0["kdb"] == 40)
            check("required all present", all(f0.get(r) not in (None, "") for r in REQUIRED))
            zc = json.dumps(fc["features"][2]["geometry"])
            check("Z stripped", ", 5.0" not in zc and "5.0]" not in zc)
            sidecar = os.path.join(out_dir, "selftest_happy.nonpolygon.sidecar.geojson")
            check("linestring to sidecar", os.path.exists(sidecar))
            qa = open(os.path.join(out_dir, "selftest_happy.qa.md")).read()
            check("QA reports sliver + fix", "sliver parts dropped" in qa and "geometries fixed" in qa)
            check("QA warns unmapped field", "EXTRA" in qa)

        # 2. unknown zone -> hard abort
        drop2 = os.path.join(tmp, "selftest_unknown.geojson")
        with open(drop2, "w") as f:
            json.dump({"type": "FeatureCollection", "features": [
                {"type": "Feature", "properties": {"ZONA": "Zona Misterius"}, "geometry": _sq(115.1, -8.8, D)}]}, f)
        try:
            normalize(drop2, "_selftest", "2026-07-07", {}, out_dir=out_dir); aborted = False
        except SystemExit: aborted = True
        check("unknown zone aborts (fail loud)", aborted)

        # 3. UTM 50S input reprojected
        e, n0 = 302000.0, 9034000.0  # ~ Bukit peninsula in EPSG:32750
        d = 120.0
        drop3 = os.path.join(tmp, "selftest_utm.geojson")
        with open(drop3, "w") as f:
            json.dump({"type": "FeatureCollection", "features": [
                {"type": "Feature", "properties": {"ZONA": "Permukiman"},
                 "geometry": {"type": "Polygon", "coordinates": [[[e, n0], [e+d, n0], [e+d, n0+d], [e, n0+d], [e, n0]]]}}]}, f)
        try:
            normalize(drop3, "_selftest", "2026-07-07", {}, out_dir=out_dir); aborted = False
        except SystemExit: aborted = True
        check("projected coords w/o source_crs abort", aborted)
        rc = normalize(drop3, "_selftest", "2026-07-07", {"source_crs": "EPSG:32750"}, out_dir=out_dir)
        fc3 = json.load(open(os.path.join(out_dir, "selftest_utm.normalized.geojson")))
        c0 = fc3["features"][0]["geometry"]["coordinates"][0][0]
        check("UTM reprojected into Bali lon/lat", rc == 0 and 114.3 < c0[0] < 115.8 and -9.2 < c0[1] < -8.0, f"(got {c0})")

        # 4. missing required (blank vintage) -> abort
        with open(map_path, encoding="utf-8") as f: mm = json.load(f)
        mm["defaults"] = dict(mm["defaults"], vintage="")
        with open(map_path, "w", encoding="utf-8") as f: json.dump(mm, f)
        try:
            normalize(drop, "_selftest", "2026-07-07", {}, out_dir=out_dir); aborted = False
        except SystemExit: aborted = True
        check("missing required field aborts", aborted)

        # 5. inspect mode when no mapping
        os.remove(map_path)
        rc = normalize(drop, "_selftest", "2026-07-07", {}, out_dir=out_dir)
        prop = mapping_path("_selftest") + ".PROPOSED"
        ok = rc == 2 and os.path.exists(prop)
        if ok:
            pj = json.load(open(prop, encoding="utf-8"))
            ok = pj["zone_map"] and all(v == "" for v in pj["zone_map"].values())
        check("inspect mode proposes empty mapping", ok, "(targets left blank - never assumed)")
        if os.path.exists(prop): os.remove(prop)

        # 6. esriJSON drops (harvester f=json fallback + raw DevTools saves)
        with open(map_path, "w", encoding="utf-8") as f:
            json.dump({"_source": "_selftest", "_note": "SYNTHETIC TEST FIXTURE - not a portal",
                       "source_crs": None,
                       "field_map": {"ZONA": "zone_code_src", "DESA": "desa"},
                       "zone_map": {"Zona Pariwisata": "W", "Permukiman": "R-2"},
                       "defaults": base}, f)
        def _r4(x0, y0, d, ccw=False):
            r = [[x0, y0], [x0, y0 + d], [x0 + d, y0 + d], [x0 + d, y0], [x0, y0]]
            return r[::-1] if ccw else r  # default vertex order is CW (Esri outer)
        g = esri_rings_to_geojson([_r4(0, 0, 10)])
        check("esri single CW ring -> Polygon", bool(g) and g["type"] == "Polygon" and len(g["coordinates"]) == 1)
        g = esri_rings_to_geojson([_r4(0, 0, 10), _r4(2, 2, 2, ccw=True)])
        check("esri CCW hole attached to outer", bool(g) and g["type"] == "Polygon" and len(g["coordinates"]) == 2)
        g = esri_rings_to_geojson([_r4(0, 0, 10), _r4(20, 20, 10), _r4(22, 22, 2, ccw=True)])
        ok = (bool(g) and g["type"] == "MultiPolygon" and len(g["coordinates"]) == 2
              and len(g["coordinates"][0]) == 1 and len(g["coordinates"][1]) == 2)
        check("esri hole lands in containing outer", ok)
        g = esri_rings_to_geojson([_r4(0, 0, 10, ccw=True), _r4(20, 20, 10, ccw=True)])
        check("esri all-CCW promoted to outers (bad-orientation server)",
              bool(g) and g["type"] == "MultiPolygon" and len(g["coordinates"]) == 2)
        check("esri degenerate rings -> None", esri_rings_to_geojson([[[0, 0], [1, 1]]]) is None)

        drop6 = os.path.join(tmp, "selftest_esri.esri.json")
        with open(drop6, "w") as f:
            json.dump({"_format": "esriJSON", "_layerUrl": "https://selftest.invalid/MapServer/0",
                       "spatialReference": {"wkid": 4326},
                       "features": [
                           {"attributes": {"ZONA": "Zona Pariwisata", "DESA": "Pecatu"},
                            "geometry": {"rings": [_r4(115.15, -8.82, D),
                                                   _r4(115.1504, -8.8196, 0.0002, ccw=True)]}},
                           {"attributes": {"ZONA": "Permukiman"},
                            "geometry": {"paths": [[[115.15, -8.82], [115.16, -8.82]]]}},
                       ]}, f)
        rc = normalize(drop6, "_selftest", "2026-07-11", {}, out_dir=out_dir)
        outp6 = os.path.join(out_dir, "selftest_esri.esri.normalized.geojson")
        ok = rc == 0 and os.path.exists(outp6)
        fc6 = json.load(open(outp6)) if ok else {"features": []}
        ok = ok and len(fc6["features"]) == 1
        check("esri e2e drop normalizes + joins",
              ok and fc6["features"][0]["properties"]["zone_code"] == "W"
              and fc6["features"][0]["properties"]["desa"] == "Pecatu")
        if ok:
            g6 = fc6["features"][0]["geometry"]
            check("esri hole survives pipeline", g6["type"] == "Polygon" and len(g6["coordinates"]) == 2)
            check("esri paths -> sidecar",
                  os.path.exists(os.path.join(out_dir, "selftest_esri.esri.nonpolygon.sidecar.geojson")))
            qa6 = open(os.path.join(out_dir, "selftest_esri.esri.qa.md")).read()
            check("QA row reports esrijson format", "| esrijson |" in qa6)

        t3857 = pyproj.Transformer.from_crs("EPSG:4326", "EPSG:3857", always_xy=True).transform
        ring_m = [list(t3857(x, y)) for x, y in _r4(115.16, -8.83, D)]
        drop7 = os.path.join(tmp, "selftest_esri3857.json")
        with open(drop7, "w") as f:
            json.dump({"geometryType": "esriGeometryPolygon",
                       "spatialReference": {"wkid": 102100, "latestWkid": 3857},
                       "features": [{"attributes": {"ZONA": "Permukiman"},
                                     "geometry": {"rings": [ring_m]}}]}, f)
        rc = normalize(drop7, "_selftest", "2026-07-11", {}, out_dir=out_dir)
        fc7 = json.load(open(os.path.join(out_dir, "selftest_esri3857.normalized.geojson")))
        c7 = fc7["features"][0]["geometry"]["coordinates"][0][0]
        check("esri wkid 102100 reprojected into Bali", rc == 0 and 114.3 < c7[0] < 115.8 and -9.2 < c7[1] < -8.0, f"(got {c7})")

        # 7. harvester manifest sidecar (_manifest__*.json) is a pull log, not a drop
        dropm = os.path.join(tmp, "_manifest__selftest__2026-07-11.json")
        with open(dropm, "w") as f:
            json.dump({"tool": "harvester v1", "retrieved": "2026-07-11", "pulls": []}, f)
        try:
            load_drop(dropm); rejected = False
        except SystemExit: rejected = True
        check("harvester _manifest__*.json rejected (sidecar, not a drop)", rejected)
    finally:
        MAPPINGS_DIR = real_mappings_dir
        shutil.rmtree(tmp, ignore_errors=True)

    fails = [r for r in results if not r[1]]
    log(f"\nselftest: {len(results)-len(fails)}/{len(results)} passed")
    return 1 if fails else 0

# ---------- main ----------
def main():
    ap = argparse.ArgumentParser(description="Plat II normalization pipeline (SCHEMA.md v1)")
    ap.add_argument("drop", nargs="?", help="path to a data-in/ drop (GeoJSON, esriJSON, or SHP zip)")
    ap.add_argument("--source", help="source id per SCHEMA.md SS3 (e.g. simtaru-badung)")
    ap.add_argument("--retrieved", help="date Thor pulled the file, YYYY-MM-DD")
    ap.add_argument("--source-crs", dest="source_crs", help="override CRS, e.g. EPSG:32750")
    ap.add_argument("--authority", choices=sorted(AUTHORITIES))
    ap.add_argument("--regulation"); ap.add_argument("--vintage")
    ap.add_argument("--regency"); ap.add_argument("--kecamatan")
    ap.add_argument("--source-layer", dest="source_layer")
    ap.add_argument("--out-dir", default=OUT_DIR)
    ap.add_argument("--selftest", action="store_true", help="run synthetic-fixture selftest")
    a = ap.parse_args()
    if a.selftest: sys.exit(selftest())
    if not a.drop or not a.source or not a.retrieved:
        ap.error("need <drop> --source --retrieved (or --selftest)")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", a.retrieved): ap.error("--retrieved must be YYYY-MM-DD")
    if a.source.startswith("_"): ap.error("source ids starting with '_' are reserved (tests/templates)")
    over = {k: getattr(a, k) for k in ("source_crs", "authority", "regulation", "vintage",
                                       "regency", "kecamatan", "source_layer")}
    sys.exit(normalize(a.drop, a.source, a.retrieved, over, out_dir=a.out_dir))

if __name__ == "__main__":
    main()
