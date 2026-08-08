#!/usr/bin/env python3
"""Verify: (a) island paths in index.html vs OSM source (Hausdorff, metres);
(b) all 19 areas tile each island without gaps/overlaps."""
import json, re, math
from shapely.geometry import Polygon, shape
from shapely.ops import unary_union

import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
HTML = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "index.html")
COAST = os.path.join(HERE, "..", "data", "gili_coast.json")

html = open(HTML, encoding="utf-8").read()

# projection constants from GEO NOTE comment
note = re.search(r'LON_W=([\d.]+) LON_E=([\d.]+) LAT_N=(-?[\d.]+) LAT_S=(-?[\d.]+) \| ([\d.]+) px/km', html)
LON_W, LON_E, LAT_N, LAT_S, PXKM = map(float, note.groups())
print(f"proj: LON_W={LON_W} LON_E={LON_E} LAT_N={LAT_N} LAT_S={LAT_S} {PXKM} px/km")

W, H = 700.0, 500.0
def lonlat_to_xy(lon, lat):
    x = (lon - LON_W) / (LON_E - LON_W) * W
    y = (LAT_N - lat) / (LAT_N - LAT_S) * H
    return x, y

def path_to_poly(d):
    pts = [(float(a), float(b)) for a, b in re.findall(r'[ML] ([\-\d.]+) ([\-\d.]+)', d)]
    return Polygon(pts)

# island paths from REGIONS json in the page
regions = json.loads(re.search(r'const REGIONS = (.*?);\n', html).group(1))
page_polys = {k: path_to_poly(v["path"]) for k, v in regions.items()}

# source coastlines
coast = json.load(open(COAST))
els = coast.get("elements", coast)
# accept either raw overpass or preprocessed {name: [[lon,lat],...]}
src = {}
if isinstance(els, dict):
    for k, ring in els.items():
        src[k] = Polygon([lonlat_to_xy(lon, lat) for lon, lat in ring])
else:
    NAME2KEY = {"Gili Trawangan": "trawangan", "Gili Meno": "meno", "Gili Air": "air"}
    for el in els:
        nm = el.get("tags", {}).get("name")
        if nm in NAME2KEY and el.get("geometry"):
            ring = [(g["lon"], g["lat"]) for g in el["geometry"]]
            src[NAME2KEY[nm]] = Polygon([lonlat_to_xy(lon, lat) for lon, lat in ring])

m_per_px = 1000.0 / PXKM
ok = True
for k, pp in page_polys.items():
    if k not in src:
        print(f"{k}: NO SOURCE RING FOUND"); ok = False; continue
    hd = pp.exterior.hausdorff_distance(src[k].exterior) * m_per_px
    print(f"{k}: Hausdorff vs OSM source = {hd:.2f} m  (limit ~2 m)  area {pp.area/ (PXKM/1000.0)**0:.0f}px²")
    if hd > 2.0: ok = False

# area tiling
areas_js = json.loads(re.search(r'const AREAS = (.*?);\nconst AREA_ORDER', html, re.S).group(1))
area_paths = re.findall(r'<path class="area-shape" data-area="([\w_]+)" data-region="(\w+)"[^>]*? d="([^"]+)"', html)
by_region = {}
for ak, reg, d in area_paths:
    by_region.setdefault(reg, []).append(path_to_poly(d).buffer(0))
print(f"areas found: {sum(len(v) for v in by_region.values())}")
for k, pp in page_polys.items():
    tiles = by_region.get(k, [])
    u = unary_union(tiles)
    g = pp.buffer(0).difference(u)
    gap = g.area
    # 2-dp path rounding leaves degenerate slivers along shared edges (~0.01px wide).
    # What matters is gap WIDTH: estimate ~ 2*area/perimeter for ribbon-like gaps.
    gw = (2.0 * g.area / g.length) if (getattr(g, "length", 0) and g.area) else 0.0
    ovl = sum(t.area for t in tiles) - u.area
    print(f"{k}: {len(tiles)} areas, gap={gap:.3f}px² (~{gw:.4f}px wide) overlap={ovl:.3f}px²")
    if (gap > 0.5 and gw > 0.05) or gap > 2.0 or ovl > 0.5: ok = False
print("GEOMETRY", "PASS" if ok else "FAIL")
