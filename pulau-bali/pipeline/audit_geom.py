#!/usr/bin/env python3
"""
PULAU Plat II - automated geometry audit (Phase 5, AUDIT-CHECKLIST.md section B).

Reads pipeline/out/bali_zoning.master.geojson (product of merge.py) and reports:
  B1  gaps & overlaps > 1 m2 between parcels within one (regency, authority) layer
      (union interior rings 1 m2..1 ha = "gap suspect"; bigger holes = info only)
  B2  authority double-draw sampler (representative-point cover counts; after
      merge's boolean layering no point may sit in 2+ authority levels)
  B3  coastline offset sampler vs data-in/basemap_bali_kabupaten.topo.json
      (basemap is ~13 m generalized DISPLAY data: offsets 50..500 m are FLAGGED
       for human review, never "fixed"; skipped with a note until the drop lands)
  B4  chunk bbox sanity vs viewer frame 114.40..115.75 / -8.90..-8.00
  B5  area conservation per (regency, authority): normalized inputs -> master
      (rdtr is never clipped: |delta| <= 1%; rtrw_* may only shrink = area ceded
       to higher authority; growth = violation)
  B6  zone codes vs zone_dictionary.json + provisional codes present in master

Output: out/AUDIT-GEOM.md. Audit is read-only on data - it never modifies geometry.
Exit codes: 0 = no violations (review flags allowed) - 2 = violations found
            3 = nothing to audit yet (no master) - 1 = abort (unreadable inputs)

Usage:
  python3 audit_geom.py [--out-dir DIR] [--basemap PATH] [--report PATH]
  python3 audit_geom.py --selftest          (synthetic fixtures in /tmp only)
Deps: shapely>=2, pyproj (pip install shapely pyproj --break-system-packages)
"""
import argparse, datetime, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import merge as mg   # reuse pipeline contracts: paths, area_m2, poly_parts, loaders

from shapely.geometry import shape, Polygon
from shapely.ops import transform as shp_transform, unary_union
from shapely.validation import make_valid
from shapely.strtree import STRtree
import pyproj

BASEMAP_DEFAULT = os.path.normpath(os.path.join(HERE, "..", "data-in", "basemap_bali_kabupaten.topo.json"))
GAP_MIN_M2, GAP_INFO_M2 = 1.0, 10000.0      # 1 m2 .. 1 ha = suspect; bigger = info
OVERLAP_MIN_M2 = 1.0
COAST_WINDOW_M, COAST_FLAG_M = 500.0, 50.0  # counts as coastal / gets flagged
COAST_SPACING_M, COAST_MAX_SAMPLES = 250.0, 500
CONS_TOL = 0.01                             # rdtr area conservation tolerance
VIEWER_FRAME = (114.40, -8.90, 115.75, -8.00)
FRAME_TOL = 0.05
LIST_CAP = 12                               # max locations listed per finding

def log(m): print(m, flush=True)
def abort(m):
    print("ABORT: " + m, file=sys.stderr, flush=True)
    raise SystemExit(1)

_utm = _ll = None
def to_utm(g):
    global _utm
    if _utm is None:
        _utm = pyproj.Transformer.from_crs("EPSG:4326", mg.UTM_BALI, always_xy=True).transform
    return shp_transform(_utm, g)
def to_ll(x, y):
    global _ll
    if _ll is None:
        _ll = pyproj.Transformer.from_crs(mg.UTM_BALI, "EPSG:4326", always_xy=True).transform
    return _ll(x, y)

def rep_ll(g):
    p = g.representative_point()
    return p.y, p.x   # lat, lon (geoms are WGS84)

def _lines(g):
    if g is None or g.is_empty: return []
    t = g.geom_type
    if t == "LineString": return [g]
    if t in ("MultiLineString", "GeometryCollection"):
        out = []
        for sub in g.geoms: out += _lines(sub)
        return out
    return []

# ---------- TopoJSON (basemap) ----------
def _decode_arcs(topo):
    tr = topo.get("transform")
    out = []
    for arc in topo.get("arcs", []):
        pts = []
        if tr:
            sx, sy = tr["scale"]; tx, ty = tr["translate"]
            x = y = 0
            for d in arc:
                x += d[0]; y += d[1]
                pts.append((x * sx + tx, y * sy + ty))
        else:
            pts = [(float(p[0]), float(p[1])) for p in arc]
        out.append(pts)
    return out

def _ring(idxs, arcs):
    pts = []
    for ai in idxs:
        seg = arcs[ai] if ai >= 0 else list(reversed(arcs[~ai]))
        if pts and pts[-1] == seg[0]:
            pts.extend(seg[1:])
        else:
            pts.extend(seg)
    if pts and pts[0] != pts[-1]:
        pts.append(pts[0])
    return pts

def topo_polygons(topo):
    """Every Polygon/MultiPolygon in every object -> list of shapely polygons."""
    arcs = _decode_arcs(topo)
    polys = []
    def add(arc_rings):
        try:
            shell = _ring(arc_rings[0], arcs)
            holes = [_ring(r, arcs) for r in arc_rings[1:]]
            if len(shell) >= 4:
                p = Polygon(shell, holes)
                polys.append(p if p.is_valid else make_valid(p))
        except Exception:
            pass
    def walk(g):
        t = g.get("type")
        if t == "GeometryCollection":
            for sub in g.get("geometries", []): walk(sub)
        elif t == "Polygon": add(g["arcs"])
        elif t == "MultiPolygon":
            for pa in g["arcs"]: add(pa)
    for obj in (topo.get("objects") or {}).values(): walk(obj)
    return polys

# ---------- load ----------
def load_master(out_dir):
    mp = os.path.join(out_dir, mg.MASTER_NAME)
    if not os.path.exists(mp): return None, mp
    with open(mp, encoding="utf-8") as f:
        fc = json.load(f)
    recs = []
    for i, ft in enumerate(fc.get("features", [])):
        pr = ft.get("properties") or {}
        for k in ("zone_code", "authority", "regency", "kecamatan"):
            if pr.get(k) in (None, ""):
                abort(f"master#{i}: missing '{k}' - not a merge.py product?")
        if pr["authority"] not in mg.RANK:
            abort(f"master#{i}: authority '{pr['authority']}' unknown")
        try:
            g = shape(ft["geometry"])
        except Exception:
            abort(f"master#{i}: unreadable geometry")
        if g.is_empty: continue
        if not g.is_valid: g = make_valid(g)
        recs.append({"props": pr, "geom": g})
    if not recs: abort("master has no usable features")
    return recs, mp

# ---------- checks ----------
def check_b1(recs):
    """overlaps between parcels + union gap suspects, per (regency, authority)."""
    v, info = [], []
    groups = {}
    for r in recs:
        groups.setdefault((r["props"]["regency"], r["props"]["authority"]), []).append(r)
    for (reg, auth) in sorted(groups):
        rs = groups[(reg, auth)]
        geoms = [r["geom"] for r in rs]
        if len(geoms) > 1:
            tree = STRtree(geoms)
            for i, g in enumerate(geoms):
                for j in tree.query(g):
                    j = int(j)
                    if j <= i: continue
                    parts = mg.poly_parts(g.intersection(geoms[j]))
                    if not parts: continue
                    a = sum(mg.area_m2(p) for p in parts)
                    if a > OVERLAP_MIN_M2:
                        lat, lon = rep_ll(parts[0])
                        fa = rs[i]["props"].get("source_fid"); fb = rs[j]["props"].get("source_fid")
                        v.append(f"overlap {a:.1f} m2 within {reg}/{auth} "
                                 f"(fids {fa} x {fb}) at {lat:.5f},{lon:.5f}")
        u = unary_union(geoms)
        for p in mg.poly_parts(u):
            for ring in p.interiors:
                hole = Polygon(ring)
                a = mg.area_m2(hole)
                lat, lon = rep_ll(hole)
                if GAP_MIN_M2 < a <= GAP_INFO_M2:
                    v.append(f"gap suspect {a:.1f} m2 within {reg}/{auth} at {lat:.5f},{lon:.5f}")
                elif a > GAP_INFO_M2:
                    info.append(f"coverage hole {a/1e6:.4f} km2 within {reg}/{auth} at "
                                f"{lat:.5f},{lon:.5f} (may be legitimately unzoned - review)")
    return v, info

def check_b2(recs):
    v, n_pts = [], 0
    by_reg = {}
    for r in recs: by_reg.setdefault(r["props"]["regency"], []).append(r)
    for reg in sorted(by_reg):
        rs = by_reg[reg]
        geoms = [r["geom"] for r in rs]
        tree = STRtree(geoms)
        for r in rs:
            pt = r["geom"].representative_point(); n_pts += 1
            cover = [int(j) for j in tree.query(pt) if geoms[int(j)].covers(pt)]
            if len(cover) >= 2:
                auths = sorted({rs[j]["props"]["authority"] for j in cover})
                kind = ("double-draw across authorities" if len(auths) >= 2
                        else "stacked same-authority parcels")
                v.append(f"{kind} at {pt.y:.5f},{pt.x:.5f} "
                         f"({reg}: {', '.join(auths)}; {len(cover)} parcels)")
    return v, n_pts

def check_b3(recs, basemap):
    if not basemap or not os.path.exists(basemap):
        return {"skipped": f"basemap not found ({basemap or 'no path'}) - waiting on Thor's data-in/ drop"}
    with open(basemap, encoding="utf-8") as f:
        topo = json.load(f)
    polys = topo_polygons(topo)
    if not polys:
        return {"skipped": "basemap decoded to zero polygons - check the file"}
    coast = to_utm(unary_union(polys)).boundary
    zb = to_utm(unary_union([r["geom"] for r in recs])).boundary
    samples = []
    for line in _lines(zb):
        L = line.length
        if L <= 0: continue
        n = max(8, int(L / COAST_SPACING_M) + 1)
        for k in range(n):
            samples.append(line.interpolate(L * k / n))
            if len(samples) >= COAST_MAX_SAMPLES: break
        if len(samples) >= COAST_MAX_SAMPLES: break
    coastal, flagged = [], []
    for pt in samples:
        d = pt.distance(coast)
        if d <= COAST_WINDOW_M:
            coastal.append(d)
            if d > COAST_FLAG_M:
                lon, lat = to_ll(pt.x, pt.y)
                flagged.append((d, lat, lon))
    return {"skipped": None, "n": len(samples), "coastal": coastal, "flagged": flagged}

def check_b4(out_dir):
    idxp = os.path.join(out_dir, "kecamatan", "index.json")
    if not os.path.exists(idxp):
        return None, []
    with open(idxp, encoding="utf-8") as f:
        idx = json.load(f)
    v = []
    x0, y0, x1, y1 = VIEWER_FRAME
    for e in idx:
        b = e.get("bbox") or []
        if len(b) != 4 or not (x0 - FRAME_TOL <= b[0] and b[2] <= x1 + FRAME_TOL
                               and y0 - FRAME_TOL <= b[1] and b[3] <= y1 + FRAME_TOL):
            v.append(f"chunk {e.get('file')} bbox {b} outside viewer frame {VIEWER_FRAME}")
    return len(idx), v

def check_b5(out_dir, recs):
    layers = mg.load_layers(out_dir)
    if not layers:
        return None, [], []
    layers, _skipped = mg.dedup_layers(layers)
    ain = {}
    for L in layers:
        for ft in L["features"]:
            pr = ft.get("properties") or {}
            reg, auth = pr.get("regency"), pr.get("authority")
            if not reg or auth not in mg.RANK: continue
            try:
                g = shape(ft["geometry"])
            except Exception:
                continue
            if g.is_empty: continue
            if not g.is_valid: g = make_valid(g)
            ain[(reg, auth)] = ain.get((reg, auth), 0.0) + mg.area_m2(g)
    aout = {}
    for r in recs:
        k = (r["props"]["regency"], r["props"]["authority"])
        aout[k] = aout.get(k, 0.0) + mg.area_m2(r["geom"])
    rows, v = [], []
    for k in sorted(set(ain) | set(aout)):
        i, o = ain.get(k, 0.0), aout.get(k, 0.0)
        reg, auth = k
        if auth == "rdtr":
            ok = i > 0 and abs(o - i) <= CONS_TOL * i
            note = f"delta {100.0*(o-i)/i:+.2f}%" if i > 0 else "no input layer found"
            if not ok:
                v.append(f"area conservation: {reg}/rdtr master {o/1e6:.4f} km2 "
                         f"vs inputs {i/1e6:.4f} km2 ({note})")
        else:
            ok = o <= i * (1.0 + 1e-3)
            note = f"ceded {max(0.0, i-o)/1e6:.4f} km2 to higher authority"
            if not ok:
                v.append(f"area conservation: {reg}/{auth} GREW vs inputs "
                         f"({o/1e6:.4f} > {i/1e6:.4f} km2)")
        rows.append((reg, auth, i, o, ok, note))
    return len(layers), rows, v

def check_b6(recs, dict_path):
    with open(dict_path, encoding="utf-8") as f:
        zones = json.load(f)["zones"]
    unknown, prov = {}, set()
    for r in recs:
        z = str(r["props"]["zone_code"])
        if z not in zones:
            unknown[z] = unknown.get(z, 0) + 1
        elif str(zones[z].get("confidence", "")) == "provisional":
            prov.add(z)
    v = [f"unknown zone code '{z}' x{n} (dictionary drift after merge?)"
         for z, n in sorted(unknown.items())]
    return v, sorted(prov)

# ---------- audit ----------
def audit(out_dir=None, dict_path=None, basemap=None, report_path=None):
    out_dir = out_dir or mg.OUT_DIR
    dict_path = dict_path or mg.DICT_PATH
    basemap = BASEMAP_DEFAULT if basemap is None else basemap
    recs, mp = load_master(out_dir)
    if recs is None:
        log("nothing to audit: no " + mg.MASTER_NAME + " in " + out_dir)
        return 3
    v1, info1 = check_b1(recs)
    v2, npts = check_b2(recs)
    b3 = check_b3(recs, basemap)
    b4n, v4 = check_b4(out_dir)
    b5n, rows5, v5 = check_b5(out_dir, recs)
    v6, prov = check_b6(recs, dict_path)
    violations = v1 + v2 + v4 + v5 + v6
    flags = [] if b3.get("skipped") else b3["flagged"]
    regs = sorted({r["props"]["regency"] for r in recs})
    rp = report_path or os.path.join(out_dir, "AUDIT-GEOM.md")
    with open(rp, "w", encoding="utf-8") as W:
        W.write("# AUDIT-GEOM - automated geometry checks (Phase 5 sB)\n\n")
        W.write(f"- run: {datetime.datetime.now().isoformat(timespec='seconds')}\n")
        W.write(f"- master: {os.path.basename(mp)} - {len(recs)} features - regencies: {', '.join(regs)}\n")
        W.write(f"- verdict: {'PASS' if not violations else 'FAIL'} - {len(violations)} violation(s), "
                f"{len(flags)} coast review flag(s)\n")
        W.write("- reminder: coast flags are for human review (basemap ~13 m generalized; flag, don't 'fix')\n")

        def sec(title, vs, extra=None):
            W.write(f"\n## {title} - {'PASS' if not vs else f'FAIL ({len(vs)})'}\n\n")
            lines = (extra or []) + vs
            for ln in lines[:LIST_CAP]: W.write(f"- {ln}\n")
            if len(lines) > LIST_CAP: W.write(f"- ... {len(lines)-LIST_CAP} more\n")
            if not lines: W.write("- nothing to report\n")

        sec("B1 - gaps & overlaps within authority layers", v1 + info1)
        sec("B2 - authority double-draw sampler", v2,
            [f"sampled {npts} representative points across {len(regs)} regency stack(s)"])
        if b3.get("skipped"):
            W.write(f"\n## B3 - coastline offset vs basemap - SKIPPED\n\n- {b3['skipped']}\n")
        else:
            ds = sorted(b3["coastal"])
            med = ds[len(ds)//2] if ds else 0.0
            p90 = ds[int(0.9*(len(ds)-1))] if ds else 0.0
            mx = ds[-1] if ds else 0.0
            W.write(f"\n## B3 - coastline offset vs basemap - {'REVIEW' if b3['flagged'] else 'PASS'}\n\n")
            W.write(f"- coastal samples: {len(ds)} of {b3['n']} boundary samples "
                    f"(within {COAST_WINDOW_M:.0f} m of basemap coast)\n")
            W.write(f"- offsets: median {med:.1f} m - p90 {p90:.1f} m - max {mx:.1f} m\n")
            W.write(f"- flagged >{COAST_FLAG_M:.0f} m: {len(b3['flagged'])} (review, not violation)\n")
            for d, lat, lon in b3["flagged"][:LIST_CAP]:
                W.write(f"  - {d:.1f} m at {lat:.5f},{lon:.5f}\n")
            if len(b3["flagged"]) > LIST_CAP:
                W.write(f"  - ... {len(b3['flagged'])-LIST_CAP} more\n")
        if b4n is None:
            W.write("\n## B4 - chunk bbox sanity - SKIPPED\n\n- kecamatan/index.json not found\n")
        else:
            W.write(f"\n## B4 - chunk bbox sanity - {'PASS' if not v4 else f'FAIL ({len(v4)})'}\n\n")
            if v4:
                for ln in v4[:LIST_CAP]: W.write(f"- {ln}\n")
            else:
                W.write(f"- all {b4n} chunk bbox(es) within viewer frame {VIEWER_FRAME}\n")
        if b5n is None:
            W.write("\n## B5 - area conservation (inputs -> master) - SKIPPED\n\n"
                    "- no *.normalized.geojson beside the master (master audited standalone)\n")
        else:
            W.write(f"\n## B5 - area conservation (inputs -> master) - "
                    f"conservation verdict: {'PASS' if not v5 else 'FAIL'}\n\n")
            W.write(f"- inputs: {b5n} normalized layer(s) (post-supersede)\n\n")
            W.write("| regency | authority | inputs km2 | master km2 | check | note |\n|---|---|---|---|---|---|\n")
            for reg, auth, i, o, ok, note in rows5:
                W.write(f"| {reg} | {auth} | {i/1e6:.4f} | {o/1e6:.4f} | "
                        f"{'PASS' if ok else 'FAIL'} | {note} |\n")
            if v5:
                W.write("\n")
                for ln in v5[:LIST_CAP]: W.write(f"- {ln}\n")
        W.write(f"\n## B6 - zone codes vs dictionary - {'PASS' if not v6 else f'FAIL ({len(v6)})'}\n\n")
        if v6:
            for ln in v6: W.write(f"- {ln}\n")
        else:
            W.write("- unknown zone codes in master: 0\n")
        W.write("- provisional dictionary codes present in master: "
                + (", ".join(f"`{z}`" for z in prov) if prov else "none") + "\n")
    log(f"{'PASS' if not violations else 'FAIL'}  {rp}  "
        f"({len(violations)} violations, {len(flags)} coast flags)")
    return 0 if not violations else 2

# ---------- selftest ----------
def selftest():
    """Synthetic fixtures only (never real zoning data; /tmp only)."""
    import shutil, tempfile
    results = []
    def check(name, ok, note=""):
        results.append((name, ok)); log(f"  [{'PASS' if ok else 'FAIL'}] {name} {note}")
    def fresh(): return tempfile.mkdtemp(prefix="plat2_audit_st_")
    def rd(p): return open(p, encoding="utf-8").read()
    def _master(dirp, feats):
        with open(os.path.join(dirp, mg.MASTER_NAME), "w", encoding="utf-8") as f:
            json.dump({"type": "FeatureCollection",
                       "_pipeline": {"step": "audit selftest"}, "features": feats}, f)
    NOBM = os.path.join(tempfile.gettempdir(), "plat2_audit_nonexistent.topo.json")
    D = 0.001

    # --- clean merged scenario: audit must pass ---
    tmp = fresh()
    try:
        S1 = mg._sq(115.150, -8.820, D); S2 = mg._sq(115.160, -8.800, D)
        BIG = mg._sq(115.149, -8.821, 3*D); TINY = mg._sq(115.1503, -8.8197, 0.0002)
        PROV = mg._sq(115.1515, -8.8205, D); GIA = mg._sq(115.300, -8.550, D)
        mg._wr(tmp, "a", mg._fc([
            mg._ft(S1, "W", "rdtr", "Badung", "Kuta Selatan", "s", "l", "A1", desa="Jimbaran"),
            mg._ft(S2, "R-2", "rdtr", "Badung", "Kuta", "s", "l", "A2")], "2026-07-07"))
        mg._wr(tmp, "b", mg._fc([
            mg._ft(BIG, "P", "rtrw_kab", "Badung", "Kuta Selatan", "s", "l", "B1"),
            mg._ft(TINY, "P", "rtrw_kab", "Badung", "Kuta Selatan", "s", "l", "B2")], "2026-07-07"))
        mg._wr(tmp, "c", mg._fc([
            mg._ft(PROV, "PS", "rtrw_prov", "Badung", "Kuta Selatan", "s", "l", "C1")], "2026-07-07"))
        mg._wr(tmp, "d", mg._fc([
            mg._ft(GIA, "P", "rtrw_kab", "Gianyar", "Ubud", "s", "l", "D1")], "2026-07-07"))
        rcm = mg.merge(out_dir=tmp)
        rc = audit(out_dir=tmp, basemap=NOBM)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        check("clean master: audit passes (rc 0, verdict PASS)",
              rcm == 0 and rc == 0 and "verdict: PASS" in rep)
        check("report has all six sB sections", all(f"## B{k}" in rep for k in range(1, 7)))
        check("B3 skipped w/o basemap + B4 chunks in frame",
              "SKIPPED" in rep and "waiting on Thor" in rep and "within viewer frame" in rep)
        check("B5 conservation PASS incl rdtr row + ceded note",
              "conservation verdict: PASS" in rep and "ceded" in rep and "| Badung | rdtr |" in rep)
        rc2 = audit(out_dir=tmp, basemap=NOBM)
        rep2 = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        strip = lambda t: "\n".join(l for l in t.splitlines() if not l.startswith("- run:"))
        check("deterministic report (modulo run stamp)", rc2 == rc and strip(rep) == strip(rep2))

        # tamper master: grow A1 by 10% per axis -> rdtr conservation FAIL
        mpp = os.path.join(tmp, mg.MASTER_NAME)
        with open(mpp, encoding="utf-8") as f: fc = json.load(f)
        for ft in fc["features"]:
            if ft["properties"].get("source_fid") == "A1":
                ring = ft["geometry"]["coordinates"][0]
                cx = sum(p[0] for p in ring[:-1]) / (len(ring) - 1)
                cy = sum(p[1] for p in ring[:-1]) / (len(ring) - 1)
                ft["geometry"]["coordinates"][0] = [
                    [cx + (x - cx) * 1.1, cy + (y - cy) * 1.1] for x, y in ring]
        with open(mpp, "w", encoding="utf-8") as f: json.dump(fc, f)
        rc = audit(out_dir=tmp, basemap=NOBM)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        check("tampered master area -> conservation FAIL (rc 2)",
              rc == 2 and "conservation verdict: FAIL" in rep
              and "area conservation: Badung/rdtr" in rep)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- overlap + double-draw fixture (hand-written master) ---
    tmp = fresh()
    try:
        A = mg._sq(115.200, -8.700, D); Bo = mg._sq(115.2005, -8.700, D)
        C = mg._sq(115.2002, -8.6998, 0.0004)   # fully inside A, lower authority
        _master(tmp, [
            mg._ft(A, "W", "rdtr", "Badung", "Kuta", "s", "l", "A"),
            mg._ft(Bo, "R-2", "rdtr", "Badung", "Kuta", "s", "l", "B"),
            mg._ft(C, "P", "rtrw_kab", "Badung", "Kuta", "s", "l", "C")])
        exp = mg.area_m2(shape(A).intersection(shape(Bo)))
        rc = audit(out_dir=tmp, basemap=NOBM)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        check("same-authority overlap flagged with area", rc == 2 and f"overlap {exp:.1f} m2" in rep,
              f"(expect {exp:.1f} m2)")
        check("cross-authority double-draw flagged", "double-draw across authorities" in rep)
        check("B5 skipped when master audited standalone", "master audited standalone" in rep)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- gap fixture: 3x3 grid minus center -> union interior hole ---
    tmp = fresh()
    try:
        X = [round(115.30 + k * 0.0002, 7) for k in range(4)]
        Y = [round(-8.60 + k * 0.0002, 7) for k in range(4)]
        def cell(i, j):
            return {"type": "Polygon", "coordinates": [[
                [X[i], Y[j]], [X[i+1], Y[j]], [X[i+1], Y[j+1]], [X[i], Y[j+1]], [X[i], Y[j]]]]}
        feats = [mg._ft(cell(i, j), "P", "rtrw_kab", "Gianyar", "Ubud", "s", "l", f"G{i}{j}")
                 for i in range(3) for j in range(3) if (i, j) != (1, 1)]
        _master(tmp, feats)
        hole = mg.area_m2(shape(cell(1, 1)))
        rc = audit(out_dir=tmp, basemap=NOBM)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        m = re.search(r"gap suspect ([0-9.]+) m2", rep)
        check("union gap suspect flagged with ~cell area",
              rc == 2 and m is not None and abs(float(m.group(1)) - hole) < 1.0,
              f"(hole ~{hole:.1f} m2, got {m.group(1) if m else 'none'})")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- topojson decode + coast sampler ---
    def island_topo(x0, y0):
        # square island from 2 arcs; ring references arc 1 reversed (index -2)
        return {"type": "Topology",
                "transform": {"scale": [1e-7, 1e-7], "translate": [x0, y0]},
                "objects": {"bali": {"type": "GeometryCollection", "geometries": [
                    {"type": "Polygon", "arcs": [[0, -2]]}]}},
                "arcs": [[[0, 0], [15400, 0], [0, 15400]],
                         [[0, 0], [0, 15400], [15400, 0]]]}
    ISL_X0, ISL_Y0 = 115.14973, -8.82027
    polys = topo_polygons(island_topo(ISL_X0, ISL_Y0))
    from shapely.geometry import box as _box
    expect = mg.area_m2(_box(ISL_X0, ISL_Y0, ISL_X0 + 0.00154, ISL_Y0 + 0.00154))
    got = mg.area_m2(polys[0]) if polys else 0.0
    check("topojson decode (2 arcs, one negative) round-trips",
          len(polys) == 1 and abs(got - expect) < 0.005 * expect,
          f"(got {got:.0f} m2, expect ~{expect:.0f})")

    tmp = fresh()
    try:
        _master(tmp, [mg._ft(mg._sq(115.150, -8.820, D), "W", "rdtr",
                             "Badung", "Kuta Selatan", "s", "l", "S1")])
        bmp = os.path.join(tmp, "bm.topo.json")
        with open(bmp, "w", encoding="utf-8") as f:
            json.dump(island_topo(ISL_X0, ISL_Y0), f)
        rc = audit(out_dir=tmp, basemap=bmp)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        m = re.search(r"coastal samples: (\d+) of (\d+)", rep)
        check("coast sampler: samples coastal, none >50 m",
              rc == 0 and m is not None and int(m.group(1)) >= 8 and "flagged >50 m: 0" in rep,
              f"({m.group(0) if m else 'no stats line'})")
        with open(bmp, "w", encoding="utf-8") as f:
            json.dump(island_topo(ISL_X0 + 0.0018, ISL_Y0), f)
        rc = audit(out_dir=tmp, basemap=bmp)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        m = re.search(r"flagged >50 m: (\d+)", rep)
        check("coast sampler: ~200 m offset -> review flags, rc stays 0",
              rc == 0 and m is not None and int(m.group(1)) >= 1 and "REVIEW" in rep,
              f"(flags={m.group(1) if m else 'none'})")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # --- empty dir + unknown zone ---
    tmp = fresh()
    try:
        rc = audit(out_dir=tmp, basemap=NOBM)
        check("empty out/ -> exit 3 (nothing to audit)", rc == 3)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    tmp = fresh()
    try:
        _master(tmp, [mg._ft(mg._sq(115.21, -8.71, D), "ZZZ-9", "rdtr",
                             "Badung", "Kuta", "s", "l", "Z1")])
        rc = audit(out_dir=tmp, basemap=NOBM)
        rep = rd(os.path.join(tmp, "AUDIT-GEOM.md"))
        check("unknown zone code in master -> violation",
              rc == 2 and "unknown zone code 'ZZZ-9'" in rep)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    fails = [r for r in results if not r[1]]
    log(f"\nselftest: {len(results) - len(fails)}/{len(results)} passed")
    return 1 if fails else 0

# ---------- main ----------
def main():
    ap = argparse.ArgumentParser(description="Plat II automated geometry audit (Phase 5 sB)")
    ap.add_argument("--out-dir", default=mg.OUT_DIR)
    ap.add_argument("--dict", dest="dict_path", default=mg.DICT_PATH)
    ap.add_argument("--basemap", default=BASEMAP_DEFAULT)
    ap.add_argument("--report", default=None)
    ap.add_argument("--selftest", action="store_true", help="synthetic-fixture selftest")
    a = ap.parse_args()
    if a.selftest: sys.exit(selftest())
    sys.exit(audit(out_dir=a.out_dir, dict_path=a.dict_path, basemap=a.basemap, report_path=a.report))

if __name__ == "__main__":
    main()
