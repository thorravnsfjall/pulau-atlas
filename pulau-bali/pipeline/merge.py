#!/usr/bin/env python3
"""
PULAU Plat II - merge pipeline (Phase 2.8).
Merges every pipeline/out/*.normalized.geojson (products of normalize.py) into:
  out/bali_zoning.master.geojson           island master (deterministic order)
  out/kecamatan/<regency>__<kec>.geojson   per-kecamatan splits (viewer lazy-load)
  out/kecamatan/index.json                 split index: counts + bbox + desa[] per chunk
  out/MERGE-QA.md                          counts, areas, clip log, Phase-3.9 size gate

Authority layering (masterplan: "RDTR where it exists, RTRW where it doesn't"):
  per regency, lower-authority geometry (rtrw_kab, then rtrw_prov) is clipped by
  boolean difference against the union of higher-authority coverage. Geometry is
  never redrawn - difference + sliver drop (<0.5 are) only. Features fully covered
  by higher authority are dropped (counted in QA).

Re-deliveries: two normalized files with the same (source, source_layer,
regency, kecamatan) sets -> newest `_pipeline.normalized` wins; older skipped
(logged in QA). Distinct kecamatan sets = a chunked delivery: all chunks kept.

Hard gates (abort, exit 1): zone_code not in zone_dictionary.json, authority not
in {rdtr,rtrw_kab,rtrw_prov}, required schema field missing, bbox outside Bali.
Exit 3 = nothing to merge yet (no *.normalized.geojson in out/).

Usage:
  python3 merge.py [--out-dir DIR]
  python3 merge.py --selftest
Deps: shapely>=2, pyproj (pip install shapely pyproj --break-system-packages)
"""
import argparse, datetime, glob, gzip, json, os, re, sys, tempfile

try:
    from shapely.geometry import shape, mapping as geo_mapping, MultiPolygon
    from shapely.validation import make_valid
    from shapely.ops import transform as shp_transform, unary_union
    from shapely.strtree import STRtree
except ImportError:
    sys.exit("ABORT: shapely not installed. pip install shapely --break-system-packages")
try:
    import pyproj
except ImportError:
    sys.exit("ABORT: pyproj not installed. pip install pyproj --break-system-packages")

HERE = os.path.dirname(os.path.abspath(__file__))
DICT_PATH = os.path.normpath(os.path.join(HERE, "..", "data-in", "zone_dictionary.json"))
OUT_DIR = os.path.join(HERE, "out")
MASTER_NAME = "bali_zoning.master.geojson"

SLIVER_M2 = 50.0            # 0.5 are, same rule as normalize.py (SCHEMA SS2)
ROUND_DECIMALS = 7
UTM_BALI = "EPSG:32750"
BALI_BBOX = (114.3, -9.2, 115.8, -8.0)
REQUIRED = ["zone_code", "zone_code_src", "name_id", "name_en", "authority",
            "regulation", "vintage", "source", "source_layer", "retrieved",
            "regency", "kecamatan"]
OPTIONAL = ["kdb", "klb", "kdh", "gsb", "source_fid", "desa"]
RANK = {"rdtr": 0, "rtrw_kab": 1, "rtrw_prov": 2}
REGENCIES9 = ["Badung", "Bangli", "Buleleng", "Denpasar", "Gianyar",
              "Jembrana", "Karangasem", "Klungkung", "Tabanan"]
GATE_MB, GATE_FEATURES = 50.0, 60000   # Phase 3.9 thresholds (masterplan step 9)

def log(m): print(m, flush=True)
def abort(m):
    print("ABORT: " + m, file=sys.stderr, flush=True)
    raise SystemExit(1)

_to_utm = None
def area_m2(g):
    global _to_utm
    if _to_utm is None:
        _to_utm = pyproj.Transformer.from_crs("EPSG:4326", UTM_BALI, always_xy=True).transform
    return shp_transform(_to_utm, g).area

def poly_parts(g):
    if g is None or g.is_empty: return []
    t = g.geom_type
    if t == "Polygon": return [g]
    if t == "MultiPolygon": return list(g.geoms)
    if t == "GeometryCollection":
        out = []
        for sub in g.geoms: out += poly_parts(sub)
        return out
    return []

def strip_round(g, nd=ROUND_DECIMALS):
    return shp_transform(lambda x, y, z=None: (round(x, nd), round(y, nd)), g)

def clean_clip(g):
    """difference result -> valid Polygon/MultiPolygon without slivers, or None."""
    if g is None or g.is_empty: return None
    if not g.is_valid: g = make_valid(g)
    parts = [p for p in poly_parts(g) if area_m2(p) >= SLIVER_M2]
    if not parts: return None
    out = parts[0] if len(parts) == 1 else MultiPolygon(parts)
    out = strip_round(out)
    if not out.is_valid:
        out = make_valid(out)
        parts = [p for p in poly_parts(out) if area_m2(p) >= SLIVER_M2]
        if not parts: return None
        out = parts[0] if len(parts) == 1 else MultiPolygon(parts)
    return out

def slug(s):
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", str(s).lower())).strip("-")

def nvert(coords):
    if isinstance(coords[0], (int, float)): return 1
    return sum(nvert(c) for c in coords)

# ---------- load + validate ----------
def load_layers(out_dir):
    files = sorted(glob.glob(os.path.join(out_dir, "*.normalized.geojson")))
    files = [p for p in files if os.path.basename(p) != MASTER_NAME]
    layers = []
    for p in files:
        with open(p, encoding="utf-8") as f:
            fc = json.load(f)
        feats = fc.get("features", [])
        if not feats:
            log(f"warn: {os.path.basename(p)} has no features - skipped"); continue
        meta = fc.get("_pipeline") or {}
        props0 = [ft.get("properties") or {} for ft in feats]
        layers.append({
            "file": os.path.basename(p),
            "normalized": str(meta.get("normalized", "")),
            "sources": sorted({str(pr.get("source")) for pr in props0}),
            "slayers": sorted({str(pr.get("source_layer")) for pr in props0}),
            "regencies": sorted({str(pr.get("regency")) for pr in props0}),
            "kecamatans": sorted({str(pr.get("kecamatan")) for pr in props0}),
            "features": feats,
        })
    return layers

def dedup_layers(layers):
    """same (source, layer, regency, kecamatan) sets -> newest normalized wins.
    Different kecamatan sets are a chunked delivery (harvester saves per-kecamatan
    files) and must all be kept - kecamatan in the key prevents false dedup."""
    best, order, skipped = {}, [], []
    for L in layers:
        key = (tuple(L["sources"]), tuple(L["slayers"]),
               tuple(L["regencies"]), tuple(L["kecamatans"]))
        if key not in best:
            best[key] = L; order.append(key)
        else:
            keep, drop = (L, best[key]) if L["normalized"] > best[key]["normalized"] else (best[key], L)
            best[key] = keep
            skipped.append(f"`{drop['file']}` superseded by `{keep['file']}` "
                           f"(same source/layer/regency/kecamatan, normalized {drop['normalized']} < {keep['normalized']})")
    return [best[k] for k in order], skipped

def validate_and_index(layers, zones):
    """schema + dictionary + authority gates; returns flat feature records."""
    errs, unknown = [], {}
    recs = []
    for L in layers:
        for i, ft in enumerate(L["features"]):
            pr = ft.get("properties") or {}
            miss = [r for r in REQUIRED if pr.get(r) in (None, "")]
            if miss:
                if len(errs) < 20: errs.append(f"{L['file']}#{i}: missing {miss}")
                continue
            if pr["authority"] not in RANK:
                abort(f"{L['file']}#{i}: authority '{pr['authority']}' not in {sorted(RANK)}")
            if pr["zone_code"] not in zones:
                unknown[str(pr["zone_code"])] = unknown.get(str(pr["zone_code"]), 0) + 1
                continue
            try:
                geom = shape(ft.get("geometry"))
            except Exception:
                if len(errs) < 20: errs.append(f"{L['file']}#{i}: unreadable geometry")
                continue
            if geom.is_empty or geom.geom_type not in ("Polygon", "MultiPolygon"):
                if len(errs) < 20: errs.append(f"{L['file']}#{i}: non-polygonal geometry ({geom.geom_type})")
                continue
            recs.append({"props": pr, "geom": geom, "gj": ft["geometry"],
                         "file": L["file"], "clipped": False, "dropped": False})
    if unknown:
        lines = "\n".join(f"  '{k}' x{v}" for k, v in sorted(unknown.items()))
        abort("zone codes not in dictionary (dictionary drifted since normalize? re-run normalize):\n" + lines)
    if errs:
        abort("normalized inputs violate SCHEMA (re-run normalize.py on the drop):\n  " + "\n  ".join(errs))
    if not recs: abort("no valid features across inputs")
    # island bbox sanity
    xs, ys = [], []
    for r in recs:
        b = r["geom"].bounds; xs += [b[0], b[2]]; ys += [b[1], b[3]]
    bb = (min(xs), min(ys), max(xs), max(ys))
    if not (BALI_BBOX[0]-0.5 <= bb[0] and bb[2] <= BALI_BBOX[2]+0.5 and
            BALI_BBOX[1]-0.5 <= bb[1] and bb[3] <= BALI_BBOX[3]+0.5):
        abort(f"merged bbox {tuple(round(v,4) for v in bb)} far outside Bali")
    return recs, bb

# ---------- authority layering ----------
def authority_clip(recs):
    """clip rtrw_kab by rdtr, then rtrw_prov by (rdtr + clipped rtrw_kab), per regency."""
    clip_log = []
    by_reg = {}
    for r in recs: by_reg.setdefault(r["props"]["regency"], []).append(r)
    for regency in sorted(by_reg):
        feats = by_reg[regency]
        for level in (1, 2):
            higher = [f["geom"] for f in feats
                      if RANK[f["props"]["authority"]] < level and not f["dropped"]]
            todo = [f for f in feats
                    if RANK[f["props"]["authority"]] == level and not f["dropped"]]
            if not higher or not todo: continue
            tree = STRtree(higher)
            n_clip = n_drop = 0; moved = 0.0
            for f in todo:
                idx = list(tree.query(f["geom"]))
                if not idx: continue
                cover = unary_union([higher[j] for j in idx])
                if not f["geom"].intersects(cover): continue
                a0 = area_m2(f["geom"])
                g2 = clean_clip(f["geom"].difference(cover))
                if g2 is None:
                    f["dropped"] = True; n_drop += 1; moved += a0
                else:
                    moved += max(0.0, a0 - area_m2(g2))
                    f["geom"] = g2; f["gj"] = None; f["clipped"] = True; n_clip += 1
            if n_clip or n_drop:
                name = "rtrw_kab" if level == 1 else "rtrw_prov"
                clip_log.append(f"{regency}: {name} vs higher authority - {n_clip} trimmed, "
                                f"{n_drop} fully covered (dropped), {moved/1e6:.4f} km2 ceded")
    return clip_log

# ---------- write ----------
def merge(out_dir=OUT_DIR, dict_path=DICT_PATH):
    with open(dict_path, encoding="utf-8") as f:
        zones = json.load(f)["zones"]
    layers = load_layers(out_dir)
    if not layers:
        log("nothing to merge: no *.normalized.geojson in " + out_dir)
        return 3
    layers, skipped = dedup_layers(layers)
    recs, _ = validate_and_index(layers, zones)
    clip_log = authority_clip(recs)
    live = [r for r in recs if not r["dropped"]]
    n_dropped = len(recs) - len(live)
    if not live: abort("all features clipped away - inputs fully overlap?")

    live.sort(key=lambda r: (r["props"]["regency"], r["props"]["kecamatan"],
                             RANK[r["props"]["authority"]], r["props"]["zone_code"],
                             r["props"]["source"], str(r["props"].get("source_fid") or "")))
    out_feats, area_by_zone, area_by_reg = [], {}, {}
    xs, ys = [], []
    for r in live:
        p = {k: r["props"].get(k) for k in REQUIRED + OPTIONAL}
        gj = r["gj"] if r["gj"] is not None else geo_mapping(r["geom"])
        out_feats.append({"type": "Feature", "properties": p, "geometry": gj})
        a = area_m2(r["geom"])
        z = p["zone_code"]; reg = p["regency"]; auth = p["authority"]
        c = area_by_zone.setdefault(z, [0, 0.0]); c[0] += 1; c[1] += a
        c = area_by_reg.setdefault(reg, {}).setdefault(auth, [0, 0.0]); c[0] += 1; c[1] += a
        b = r["geom"].bounds; xs += [b[0], b[2]]; ys += [b[1], b[3]]
    bb = (round(min(xs), 5), round(min(ys), 5), round(max(xs), 5), round(max(ys), 5))

    master = {"type": "FeatureCollection",
              "_pipeline": {"schema": "SCHEMA.md v1", "step": "merge (Phase 2.8)",
                            "merged": datetime.date.today().isoformat(),
                            "inputs": [L["file"] for L in layers],
                            "features": len(out_feats)},
              "features": out_feats}
    os.makedirs(out_dir, exist_ok=True)
    master_path = os.path.join(out_dir, MASTER_NAME)
    data = json.dumps(master, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(master_path, "wb") as f: f.write(data)
    gz = len(gzip.compress(data, 9, mtime=0))

    # per-kecamatan splits + index
    kec_dir = os.path.join(out_dir, "kecamatan")
    os.makedirs(kec_dir, exist_ok=True)
    groups = {}
    for ft in out_feats:
        p = ft["properties"]
        groups.setdefault((p["regency"], p["kecamatan"]), []).append(ft)
    index = []
    for (reg, kec) in sorted(groups):
        feats = groups[(reg, kec)]
        fn = f"{slug(reg)}__{slug(kec)}.geojson"
        gxs, gys = [], []
        for ft in feats:
            b = shape(ft["geometry"]).bounds
            gxs += [b[0], b[2]]; gys += [b[1], b[3]]
        cb = (round(min(gxs), 5), round(min(gys), 5), round(max(gxs), 5), round(max(gys), 5))
        with open(os.path.join(kec_dir, fn), "w", encoding="utf-8") as f:
            json.dump({"type": "FeatureCollection", "features": feats},
                      f, ensure_ascii=False, separators=(",", ":"))
        dvals = {str(v).strip() for v in (ft["properties"].get("desa") for ft in feats)
                 if v is not None}
        index.append({"file": fn, "regency": reg, "kecamatan": kec,
                      "features": len(feats), "bbox": cb,
                      "desa": sorted(v for v in dvals if v)})
    with open(os.path.join(kec_dir, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)

    # QA report
    verts = sum(nvert(ft["geometry"]["coordinates"]) for ft in out_feats)
    mb = len(data) / 1e6
    fits = mb <= GATE_MB and len(out_feats) <= GATE_FEATURES
    covered = sorted(area_by_reg)
    missing = [r for r in REGENCIES9 if r not in covered]
    qa = os.path.join(out_dir, "MERGE-QA.md")
    with open(qa, "w", encoding="utf-8") as f:
        f.write("# MERGE QA - bali_zoning.master.geojson\n\n")
        f.write(f"- run: {datetime.datetime.now().isoformat(timespec='seconds')}\n")
        f.write(f"- inputs: {len(layers)} normalized layer(s)\n")
        for L in layers:
            f.write(f"  - `{L['file']}` - {'/'.join(L['sources'])} - {'/'.join(L['regencies'])} - {len(L['features'])} features\n")
        if skipped:
            f.write("- superseded re-deliveries skipped:\n")
            for s in skipped: f.write(f"  - {s}\n")
        f.write("\n## authority layering\n\n")
        if clip_log:
            for line in clip_log: f.write(f"- {line}\n")
            f.write(f"- features dropped as fully covered: {n_dropped}\n")
        else:
            f.write("- no overlaps between authority levels (nothing clipped)\n")
        f.write("\n## island totals\n\n")
        tot_a = sum(v[1] for v in area_by_zone.values())
        f.write(f"- features: {len(out_feats)} - area: {tot_a/1e6:.3f} km2 - bbox: {bb}\n")
        f.write(f"- regencies covered: {len(covered)}/9 ({', '.join(covered) or 'none'})\n")
        if missing: f.write(f"- still missing: {', '.join(missing)}\n")
        f.write(f"- kecamatan splits: {len(index)} (out/kecamatan/ + index.json)\n")
        f.write("\n## per-regency authority mix\n\n")
        f.write("| regency | authority | features | km2 |\n|---|---|---|---|\n")
        for reg in covered:
            for auth in sorted(area_by_reg[reg], key=lambda a: RANK[a]):
                n, a = area_by_reg[reg][auth]
                f.write(f"| {reg} | {auth} | {n} | {a/1e6:.3f} |\n")
        f.write("\n## zone histogram (island)\n\n")
        for z in sorted(area_by_zone):
            n, a = area_by_zone[z]
            f.write(f"- `{z}` {zones[z]['name_en']}: {n} features - {a/1e6:.3f} km2\n")
        f.write("\n## gates\n\n- unknown zone codes: 0 (validated against dictionary)\n")
        f.write("- schema required fields: complete on all merged features\n")
        f.write("\n## Phase 3.9 architecture gate (masterplan step 9)\n\n")
        f.write(f"- master: {len(data):,} B raw ({mb:.2f} MB) - {gz:,} B gzip - "
                f"{len(out_feats):,} features - {verts:,} vertices\n")
        f.write(f"- thresholds: SVG-chunk strategy viable if <= ~{GATE_MB:.0f} MB raw and <= ~{GATE_FEATURES:,} features\n")
        f.write(f"- measured verdict: {'Strategy B (SVG chunks) viable' if fits else 'Strategy A (PMTiles + MapLibre)'}"
                f"{' - PROVISIONAL until all 9 regencies are in' if missing else ''}\n")
    log(f"OK  {master_path}  ({len(out_feats)} features, {mb:.2f} MB, {len(index)} kecamatan chunks)")
    log(f"    QA: {qa}")
    return 0

# ---------- selftest ----------
def _sq(lon, lat, d):
    return {"type": "Polygon", "coordinates": [[[lon, lat], [lon+d, lat], [lon+d, lat+d], [lon, lat+d], [lon, lat]]]}

def _ft(geom, zone, auth, regency, kec, source, layer, fid=None, desa=None):
    return {"type": "Feature", "properties": {
        "zone_code": zone, "zone_code_src": zone, "name_id": "n", "name_en": "n",
        "authority": auth, "regulation": "SELFTEST (synthetic)", "vintage": "2026",
        "source": source, "source_layer": layer, "retrieved": "2026-07-07",
        "regency": regency, "kecamatan": kec, "kdb": None, "klb": None,
        "kdh": None, "gsb": None, "source_fid": fid, "desa": desa}, "geometry": geom}

def _fc(feats, normalized):
    return {"type": "FeatureCollection",
            "_pipeline": {"schema": "SCHEMA.md v1", "normalized": normalized,
                          "source_file": "synthetic", "source_crs": "EPSG:4326"},
            "features": feats}

def _wr(dirp, name, obj):
    with open(os.path.join(dirp, name + ".normalized.geojson"), "w", encoding="utf-8") as f:
        json.dump(obj, f)

def selftest():
    """Synthetic fixtures only (never real zoning data; /tmp only)."""
    import shutil
    results = []
    def check(name, ok, note=""):
        results.append((name, ok)); log(f"  [{'PASS' if ok else 'FAIL'}] {name} {note}")
    D = 0.001  # ~110 m edge -> ~12,200 m2

    def fresh():
        t = tempfile.mkdtemp(prefix="plat2_merge_st_"); return t

    # --- main scenario ---
    tmp = fresh()
    try:
        S1 = _sq(115.150, -8.820, D)          # rdtr, Kuta Selatan, W
        S2 = _sq(115.160, -8.800, D)          # rdtr, Kuta, R-2
        BIG = _sq(115.149, -8.821, 3*D)       # rtrw_kab, covers S1 + margin
        TINY = _sq(115.1503, -8.8197, 0.0002) # rtrw_kab, fully inside S1 -> dropped
        PROV = _sq(115.1515, -8.8205, D)      # rtrw_prov, half inside BIG -> half stays
        GIA = _sq(115.300, -8.550, D)         # rtrw_kab Gianyar, untouched
        OLD = _sq(115.200, -8.790, D)         # only in superseded file

        _wr(tmp, "a", _fc([
            _ft(S1, "W", "rdtr", "Badung", "Kuta Selatan", "simtaru-badung", "rdtr_pr", "A1", desa="Jimbaran"),
            _ft(S2, "R-2", "rdtr", "Badung", "Kuta", "simtaru-badung", "rdtr_pr", "A2")], "2026-07-07"))
        _wr(tmp, "b_old", _fc([
            _ft(OLD, "P", "rtrw_kab", "Badung", "Kuta Selatan", "tarubali-rtrw", "pola_ruang", "OLD")], "2026-07-06"))
        _wr(tmp, "b_new", _fc([
            _ft(BIG, "P", "rtrw_kab", "Badung", "Kuta Selatan", "tarubali-rtrw", "pola_ruang", "B1"),
            _ft(TINY, "P", "rtrw_kab", "Badung", "Kuta Selatan", "tarubali-rtrw", "pola_ruang", "B2")], "2026-07-07"))
        _wr(tmp, "c", _fc([
            _ft(PROV, "PS", "rtrw_prov", "Badung", "Kuta Selatan", "tarubali-prov", "struktur", "C1", desa="Jimbaran ")], "2026-07-07"))
        _wr(tmp, "d", _fc([
            _ft(GIA, "P", "rtrw_kab", "Gianyar", "Ubud", "tarubali-rtrw", "pola_ruang", "D1", desa="Ubud")], "2026-07-07"))

        rc = merge(out_dir=tmp)
        mp = os.path.join(tmp, MASTER_NAME)
        ok = rc == 0 and os.path.exists(mp)
        check("merge runs, master written", ok)
        fc = json.load(open(mp, encoding="utf-8")) if ok else {"features": []}
        feats = fc["features"]
        by_fid = {ft["properties"].get("source_fid"): ft for ft in feats}
        check("feature count 5 (tiny dropped, OLD superseded)", len(feats) == 5,
              f"(got {len(feats)}: {sorted(k for k in by_fid)})")
        check("superseded file's feature absent", "OLD" not in by_fid)
        check("fully-covered rtrw feature dropped", "B2" not in by_fid)

        aS1 = area_m2(shape(S1)); aBIG = area_m2(shape(BIG)); aPROV = area_m2(shape(PROV))
        if "A1" in by_fid:
            g = shape(by_fid["A1"]["geometry"])
            check("rdtr untouched", abs(area_m2(g) - aS1) < 0.01*aS1)
        if "B1" in by_fid:
            g = shape(by_fid["B1"]["geometry"])
            expect = aBIG - aS1
            check("rtrw_kab clipped by rdtr (BIG - S1)", abs(area_m2(g) - expect) < 0.03*expect,
                  f"(got {area_m2(g):.0f} m2, expect ~{expect:.0f})")
        if "C1" in by_fid:
            g = shape(by_fid["C1"]["geometry"])
            check("rtrw_prov clipped to ~half", abs(area_m2(g) - 0.5*aPROV) < 0.05*aPROV,
                  f"(got {area_m2(g):.0f} m2, expect ~{0.5*aPROV:.0f})")
        if "D1" in by_fid:
            g = shape(by_fid["D1"]["geometry"])
            aG = area_m2(shape(GIA))
            check("regency without rdtr untouched", abs(area_m2(g) - aG) < 0.01*aG)

        idxp = os.path.join(tmp, "kecamatan", "index.json")
        ok = os.path.exists(idxp)
        idx = json.load(open(idxp, encoding="utf-8")) if ok else []
        names = sorted(e["file"] for e in idx)
        check("kecamatan splits + index", ok and names == [
            "badung__kuta-selatan.geojson", "badung__kuta.geojson", "gianyar__ubud.geojson"],
            f"(got {names})")
        if idx:
            counts = {e["file"]: e["features"] for e in idx}
            check("split counts", counts.get("badung__kuta-selatan.geojson") == 3
                  and counts.get("badung__kuta.geojson") == 1
                  and counts.get("gianyar__ubud.geojson") == 1, f"({counts})")
            desa_by = {e["file"]: e.get("desa") for e in idx}
            check("index desa[] per chunk (dedup+strip, [] when absent)",
                  desa_by.get("badung__kuta-selatan.geojson") == ["Jimbaran"]
                  and desa_by.get("gianyar__ubud.geojson") == ["Ubud"]
                  and desa_by.get("badung__kuta.geojson") == [], f"({desa_by})")
        qa = open(os.path.join(tmp, "MERGE-QA.md"), encoding="utf-8").read()
        check("QA: clip log + gates + 3.9 measurement",
              "authority layering" in qa and "unknown zone codes: 0" in qa
              and "Phase 3.9" in qa and "Badung: rtrw_kab" in qa)
        check("QA: coverage honesty (7 regencies missing)", "still missing:" in qa and "Jembrana" in qa)

        d1 = open(mp, "rb").read()
        rc2 = merge(out_dir=tmp)
        d2 = open(mp, "rb").read()
        check("deterministic re-run (byte-identical master)", rc2 == 0 and d1 == d2)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- gates ---
    def expect_abort(name, feats):
        t = fresh()
        try:
            _wr(t, "x", _fc(feats, "2026-07-07"))
            try:
                merge(out_dir=t); ab = False
            except SystemExit as e:
                ab = (e.code == 1)
            check(name, ab)
        finally:
            shutil.rmtree(t, ignore_errors=True)

    f_ok = _ft(_sq(115.15, -8.82, D), "W", "rdtr", "Badung", "Kuta", "s", "l", "F1")
    bad_zone = json.loads(json.dumps(f_ok)); bad_zone["properties"]["zone_code"] = "ZZZ-99"
    expect_abort("unknown zone code aborts", [bad_zone])
    bad_auth = json.loads(json.dumps(f_ok)); bad_auth["properties"]["authority"] = "wishful"
    expect_abort("bad authority aborts", [bad_auth])
    bad_req = json.loads(json.dumps(f_ok)); bad_req["properties"]["vintage"] = ""
    expect_abort("missing required field aborts", [bad_req])
    far = _ft(_sq(10.0, 50.0, D), "W", "rdtr", "Badung", "Kuta", "s", "l", "F2")
    expect_abort("bbox outside Bali aborts", [far])

    t = fresh()
    try:
        rc = merge(out_dir=t)
        check("empty out/ -> exit 3 (nothing to merge)", rc == 3)
    finally:
        import shutil as _sh; _sh.rmtree(t, ignore_errors=True)

    fails = [r for r in results if not r[1]]
    log(f"\nselftest: {len(results)-len(fails)}/{len(results)} passed")
    return 1 if fails else 0

# ---------- main ----------
def main():
    ap = argparse.ArgumentParser(description="Plat II merge pipeline (Phase 2.8)")
    ap.add_argument("--out-dir", default=OUT_DIR)
    ap.add_argument("--selftest", action="store_true", help="synthetic-fixture selftest")
    a = ap.parse_args()
    if a.selftest: sys.exit(selftest())
    sys.exit(merge(out_dir=a.out_dir))

if __name__ == "__main__":
    main()
