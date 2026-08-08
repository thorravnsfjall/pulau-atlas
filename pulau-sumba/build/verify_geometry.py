# -*- coding: utf-8 -*-
"""Verify the rendered Sumba coastline against OSM ground truth.
Run from build/:  python3 verify_geometry.py   (needs shapely)
Fails (exit 1) if max coastline deviation > 1.0 px or area diff > 0.6%.
"""
import re, json, math, sys
from pathlib import Path
from shapely.geometry import shape, Polygon
from shapely.ops import unary_union

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import sumba_content as C

h = open(HERE.parent / "index.html", encoding="utf-8").read()
d = re.search(r'<clipPath id="sumbaLandClip"><path d="([^"]+)"', h).group(1)
pts = [(float(a), float(b)) for a, b in re.findall(r"([\d.]+) ([\d.]+)", d)]

regs = [shape(json.load(open(HERE / "geo" / f"{f}.geojson"))["features"][0]["geometry"]).buffer(0)
        for f in C.REGENCIES.values()]
ALL = unary_union(regs)
minx, miny, maxx, maxy = ALL.bounds
COS = math.cos(math.radians((miny + maxy) / 2))
F = C.FIT
fw, fh = (maxx - minx) * COS, (maxy - miny)
S = min((F["x1"] - F["x0"]) / fw, (F["y1"] - F["y0"]) / fh)
XOFF = F["x0"] + ((F["x1"] - F["x0"]) - fw * S) / 2
YOFF = F["y0"] + ((F["y1"] - F["y0"]) - fh * S) / 2

def inv(x, y):
    return ((x - XOFF) / (COS * S) + minx, maxy - (y - YOFF) / S)

ring = Polygon([inv(x, y) for x, y in pts])
main = max(ALL.geoms, key=lambda p: p.area)
area_pct = 100 * ring.symmetric_difference(main).area / main.area
dev_km = ring.exterior.hausdorff_distance(main.exterior) * 111.32
dev_px = dev_km / (111.32 / S)
print(f"coast vertices: {len(pts)} | area diff: {area_pct:.2f}% | max deviation: {dev_km:.2f} km = {dev_px:.2f} px")
ok = dev_px <= 1.0 and area_pct <= 0.6
print("PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
