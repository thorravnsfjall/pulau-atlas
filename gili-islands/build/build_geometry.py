#!/usr/bin/env python3
"""GILI geometry builder. See header in project copy."""
import json, math, os
from shapely.geometry import (Polygon, LineString, MultiLineString, Point,
                              MultiPolygon, GeometryCollection, box)
from shapely.ops import voronoi_diagram, linemerge, unary_union
from shapely.validation import make_valid

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")

LON_W, LON_E = 116.008, 116.118
KM_PER_DEG_LON = 111.32 * math.cos(math.radians(8.355))
KM_PER_DEG_LAT = 110.57
W_KM = (LON_E - LON_W) * KM_PER_DEG_LON
PX_PER_KM = 700.0 / W_KM
H_KM = 500.0 / PX_PER_KM
LAT_N = -8.3195
LAT_S = LAT_N - H_KM / KM_PER_DEG_LAT

def P(lon, lat):
    x = (lon - LON_W) / (LON_E - LON_W) * 700.0
    y = (LAT_N - lat) / (LAT_N - LAT_S) * 500.0
    return (round(x, 2), round(y, 2))

def path_of(coords, close=True):
    pts = [P(lon, lat) for lon, lat in coords]
    d = "M " + " L ".join(f"{x} {y}" for x, y in pts)
    return d + (" Z" if close else "")

def poly_to_path(g):
    if g.is_empty: return ""
    parts = []
    geoms = g.geoms if isinstance(g, MultiPolygon) else [g]
    for p in geoms:
        parts.append(path_of(list(p.exterior.coords), close=True))
        for r in p.interiors:
            parts.append(path_of(list(r.coords), close=True))
    return " ".join(parts)

def line_to_path(g):
    if g.is_empty: return ""
    parts = []
    geoms = g.geoms if isinstance(g, (MultiLineString, GeometryCollection)) else [g]
    for l in geoms:
        if isinstance(l, LineString):
            parts.append(path_of(list(l.coords), close=False))
    return " ".join(parts)

coast = json.load(open(os.path.join(DATA, "gili_coast.json")))
extra = json.load(open(os.path.join(DATA, "gili_extra.json")))
poi   = json.load(open(os.path.join(DATA, "gili_poi.json")))

islands = {}
lombok_lines = []
for e in coast["elements"]:
    coords = [(g["lon"], g["lat"]) for g in e["geometry"]]
    name = e.get("tags", {}).get("name", "")
    if name.startswith("Gili"):
        key = {"Gili Trawangan": "trawangan", "Gili Meno": "meno", "Gili Air": "air"}[name]
        if coords[0] != coords[-1]: coords.append(coords[0])
        islands[key] = Polygon(coords)
    else:
        lombok_lines.append(LineString(coords))

salt_lake = None
piers, ferries, highways = [], [], []
for e in extra["elements"]:
    t = e.get("tags", {})
    if e["type"] != "way" or "geometry" not in e: continue
    coords = [(g["lon"], g["lat"]) for g in e["geometry"]]
    if t.get("natural") == "water" and t.get("name") == "Saltwater Lake":
        salt_lake = Polygon(coords)
    elif t.get("man_made") == "pier":
        piers.append(LineString(coords))
    elif t.get("route") == "ferry":
        # Curated local services only (2026-07-11 v10). OSM in/near this bbox also
        # carries long-haul routes — w131116179 Bali-Lombok-Gili, w286860643
        # GiliT-Nusa Lembongan, w1031824887 Lembar-Bima RORO, w1247986516
        # Padangbai-GiliT, w1385875051 Serangan-GiliT — which would streak across
        # the whole canvas; keep them out of the field guide.
        FERRY_IDS = {27994488,    # Gili Trawangan - Bangsal (public)
                     286859305,   # Gili Air - Bangsal (public)
                     434803556,   # Gili Meno - Bangsal (public)
                     240895492,   # Island Hopping (Trawangan-Meno-Air)
                     1389396281}  # Teluk Nare - Gili Trawangan (speedboat, 10 min)
        if e["id"] in FERRY_IDS:
            ferries.append((t.get("name", ""), LineString(coords)))
    elif t.get("highway") in ("residential", "track", "unclassified"):
        highways.append(LineString(coords))

SIMPLIFY = 0.00001
island_paths, island_geoms = {}, {}
for k, g in islands.items():
    s = g.simplify(SIMPLIFY, preserve_topology=True)
    island_geoms[k] = s
    island_paths[k] = poly_to_path(s)

canvas_pad = box(LON_W - 0.02, LAT_S - 0.02, LON_E + 0.02, LAT_N + 0.02)
lombok = linemerge(unary_union(lombok_lines))
lombok_geoms = list(lombok.geoms) if isinstance(lombok, MultiLineString) else [lombok]
hint_paths = []
for l in lombok_geoms:
    l = l.simplify(0.00012, preserve_topology=True)
    c = list(l.coords)
    if len(c) < 8: continue
    closed = c + [(LON_E + 0.05, c[-1][1]), (LON_E + 0.05, c[0][1])]
    pol = make_valid(Polygon(closed))
    pol = pol.intersection(canvas_pad)
    if pol.is_empty: continue
    polys = list(pol.geoms) if hasattr(pol, "geoms") else [pol]
    biggest = max((p for p in polys if isinstance(p, Polygon)), key=lambda p: p.area, default=None)
    if biggest is not None and biggest.area > 5e-6:
        hint_paths.append(poly_to_path(biggest))

reef_paths = {}
for k, g in island_geoms.items():
    ring = g.buffer(0.0012).exterior.simplify(0.0002)
    reef_paths[k] = path_of(list(ring.coords), close=True)

SEEDS = {
 "trawangan": [
   ("tra_harbour",  "The Harbour",        116.0433, -8.3554),
   ("tra_sentral",  "Sentral Strip",      116.0438, -8.3527),
   ("tra_northeast","North-East Beach",   116.0420, -8.3472),
   ("tra_turtle",   "Turtle Point",       116.0415, -8.3425),
   ("tra_northend", "North End",          116.0345, -8.3440),
   ("tra_sunset",   "Sunset Coast",       116.0264, -8.3522),
   ("tra_hill",     "Bukit Trawangan",    116.0350, -8.3568),
   ("tra_village",  "Kampung Trawangan",  116.0388, -8.3506),
   ("tra_southend", "South End",          116.0355, -8.3634),
 ],
 "meno": [
   ("meno_north",   "North Point",        116.0568, -8.3442),
   ("meno_harbour", "Harbour East",       116.0625, -8.3524),
   ("meno_lake",    "Salt Lake",          116.0551, -8.3487),
   ("meno_west",    "West Beach",         116.0501, -8.3546),
   ("meno_south",   "South Point",        116.0575, -8.3576),
 ],
 "air": [
   ("air_harbour",  "Harbour South",      116.0822, -8.3646),
   ("air_east",     "Sunrise Coast",      116.0896, -8.3560),
   ("air_north",    "North End",          116.0830, -8.3500),
   ("air_west",     "Sunset West",        116.0780, -8.3575),
   ("air_village",  "Kampung Air",        116.0820, -8.3584),
 ],
}
area_paths, area_centroids, area_seed_pts, area_island = {}, {}, {}, {}
for isl, seeds in SEEDS.items():
    g = island_geoms[isl]
    pts = [Point(lon, lat) for _, _, lon, lat in seeds]
    vd = voronoi_diagram(unary_union(pts), envelope=g.buffer(0.01))
    for (akey, disp, lon, lat) in seeds:
        seed = Point(lon, lat)
        cell = None
        for cellg in vd.geoms:
            if cellg.contains(seed): cell = cellg; break
        piece = g.intersection(cell) if cell else None
        if piece is None or piece.is_empty:
            raise SystemExit(f"empty area {akey}")
        area_paths[akey] = poly_to_path(piece.simplify(SIMPLIFY, preserve_topology=True))
        c = piece.representative_point()
        area_centroids[akey] = P(c.x, c.y)
        area_seed_pts[akey] = P(lon, lat)
        area_island[akey] = isl

lane_paths = {}
# Coastal-circuit pickup: linemerge splits the shore road at every junction, so the
# top-14-by-length cut used to drop the fragments (east Trawangan showed a ~1.5 km
# lane gap along the harbour->NE strip). After taking the top-14 long lanes, re-add
# any merged fragment that hugs the coast ring, regardless of length rank.
COAST_D = 0.0005        # ~55 m: sample counts as coastal within this distance of the ring
COAST_FRAC = 0.8        # fraction of samples that must sit within COAST_D
COAST_MINLEN = 0.00036  # ~40 m: minimum fragment length for circuit pickup
for isl, g in island_geoms.items():
    inside = [h for h in highways if h.intersects(g)]
    merged = linemerge(unary_union(inside)) if inside else None
    keep = []
    if merged is not None:
        geoms = list(merged.geoms) if isinstance(merged, MultiLineString) else [merged]
        geoms.sort(key=lambda l: -l.length)
        chosen = []
        for l in geoms[:14]:
            if l.length < 0.0022: break
            chosen.append(l)
        chosen_ids = set(id(l) for l in chosen)
        ring = LineString(g.exterior.coords)
        for l in geoms:
            if id(l) in chosen_ids or l.length < COAST_MINLEN: continue
            n = max(2, int(l.length / 0.0002))
            near = sum(1 for j in range(n + 1)
                       if l.interpolate(l.length * j / n).distance(ring) <= COAST_D)
            if near / (n + 1) >= COAST_FRAC:
                chosen.append(l)
        for l in chosen:
            keep.append(l.simplify(0.00018, preserve_topology=True).intersection(g))
    lane_paths[isl] = " ".join(line_to_path(l) for l in keep if not l.is_empty)

all_land = unary_union(list(island_geoms.values())).buffer(0.0006)
ferry_paths = {}
for name, l in ferries:
    ls = l.simplify(0.0008).difference(all_land)
    ferry_paths[name] = line_to_path(ls)

# only island piers: a broad data refresh also brings mainland-marina piers
pier_paths = [line_to_path(p) for p in piers if p.length > 0.0002 and p.intersects(all_land)]

points = {
  "ferry_trawangan": P(116.0438, -8.3546),
  "ferry_meno":      P(116.0627, -8.3524),
  "ferry_air":       P(116.0829, -8.3642),
  "bangsal":         P(116.0999, -8.3936),
  "peak_bukit":      P(116.0356, -8.3561),
  "vp_sunset":       P(116.0344, -8.3571),
  "vp_ombak":        P(116.0280, -8.3498),
  "turtle_meno":     P(116.0624, -8.3486),
  "salt_lake_pt":    P(116.0540, -8.3495),
}

viewboxes = {}
for k, g in island_geoms.items():
    lons = [c[0] for c in g.exterior.coords]; lats = [c[1] for c in g.exterior.coords]
    x0, y0 = P(min(lons), max(lats)); x1, y1 = P(max(lons), min(lats))
    viewboxes[k] = [round(x0,1), round(y0,1), round(x1-x0,1), round(y1-y0,1)]

out = {
  "proj": {"LON_W": LON_W, "LON_E": LON_E, "LAT_N": LAT_N, "LAT_S": LAT_S,
           "px_per_km": round(PX_PER_KM, 3),
           "note": "x=(lon-LON_W)/(LON_E-LON_W)*700; y=(LAT_N-lat)/(LAT_N-LAT_S)*500"},
  "islands": island_paths,
  "viewboxes": viewboxes,
  "reefs": reef_paths,
  "areas": area_paths,
  "area_centroids": area_centroids,
  "area_seed_pts": area_seed_pts,
  "area_island": area_island,
  "salt_lake": poly_to_path(salt_lake.simplify(0.00004)) if salt_lake else "",
  "lanes": lane_paths,
  "ferries": ferry_paths,
  "piers": pier_paths,
  "points": points,
  "lombok_hints": hint_paths,
  "scalebar_km": {"km2": round(2 * PX_PER_KM, 1)},
}
with open(os.path.join(HERE, "geometry.json"), "w") as f:
    json.dump(out, f, indent=1)
print("px/km:", round(PX_PER_KM,2))
for k,v in viewboxes.items(): print(k, v, "pts:", island_paths[k].count("L")+1)
print("areas:", len(area_paths), "hints:", len(hint_paths), "ferries:", len(ferry_paths))
