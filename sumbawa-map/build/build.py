#!/usr/bin/env python3
"""
PULAU — Sumbawa builder.
Re-skins the Bali 'PULAU' single-file map engine (template/pulau-engine.html)
with real Sumbawa geometry (data/regions_700x500.json, OSM-derived) and
editorial content (data/areas_content.json, data/map_layout.json).

Outputs:  ../index.html, ../README-CLOUDFLARE.md, ../pulau-sumbawa-cloudflare-ready.zip
Run:      python3 build.py        (from the build/ directory)
"""
import json, re, sys, zipfile, hashlib, subprocess, shutil
from pathlib import Path

from shapely.geometry import Polygon, MultiPolygon, Point, MultiPoint, GeometryCollection
from shapely.ops import unary_union, voronoi_diagram
from shapely.validation import make_valid

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent                      # sumbawa-map/
DATA = HERE / "data"
TPL  = HERE / "template" / "pulau-engine.html"

# ----------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------
MOJIBAKE = [
    ("â", "—"),  # â€” unusual triple; guarded below
]

def fix_mojibake(s: str) -> str:
    """The template stores UTF-8 bytes mis-decoded as cp1252. Reverse it."""
    pairs = [
        ("â€”", "—"), ("â€“", "–"), ("â€˜", "‘"), ("â€™", "’"),
        ("â€œ", "“"), ("â€", "”"), ("â€¦", "…"), ("â€¢", "•"),
        ("â—†", "◆"), ("â˜…", "★"), ("âœ“", "✓"), ("âœ•", "✕"),
        ("âˆ’", "−"), ("â†", "←"), ("â†", "←"), ("Ã©", "é"), ("Ã¨", "è"),
        ("Â·", "·"), ("Â°", "°"), ("Âº", "º"), ("Â²", "²"), ("Ã¼", "ü"),
        ("â‰¥", "≥"), ("â‰¤", "≤"), ("Ã—", "×"),
    ]
    for a, b in pairs:
        s = s.replace(a, b)
    # stray solitary Â before spaces/marks (cp1252 NBSP artefact)
    s = re.sub(r"Â(?=[\s ])", "", s)
    return s

def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return s if s else "0"

def path_from_geom(geom) -> str:
    """Shapely (Multi)Polygon -> 'M x y L x y ... Z' (exterior rings only + holes skipped)."""
    polys = list(geom.geoms) if isinstance(geom, MultiPolygon) else [geom]
    parts = []
    for p in polys:
        if p.is_empty or p.area < 0.5:      # drop sub-half-px slivers
            continue
        xs, ys = p.exterior.coords.xy
        seg = f"M {fmt(xs[0])} {fmt(ys[0])} " + " ".join(
            f"L {fmt(x)} {fmt(y)}" for x, y in list(zip(xs, ys))[1:-1]
        ) + " Z"
        parts.append(seg)
    return " ".join(parts)

def parse_path(d: str):
    """'M x y L x y ... Z [M ...]' -> shapely MultiPolygon/Polygon."""
    rings, cur = [], []
    tokens = d.replace(",", " ").split()
    i = 0
    while i < len(tokens):
        t = tokens[i]
        if t in ("M", "L"):
            cur.append((float(tokens[i+1]), float(tokens[i+2]))); i += 3
        elif t == "Z":
            if len(cur) >= 3: rings.append(cur)
            cur = []; i += 1
        else:
            i += 1
    polys = [make_valid(Polygon(r)) for r in rings]
    polys = [p for p in polys if not p.is_empty]
    # separate shells vs holes: assume all shells (regions have no holes after processing)
    return unary_union(polys)

def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;")

# ----------------------------------------------------------------------
# load data
# ----------------------------------------------------------------------
geo     = json.loads((DATA / "regions_700x500.json").read_text(encoding="utf-8"))
content = json.loads((DATA / "areas_content.json").read_text(encoding="utf-8"))
layout  = json.loads((DATA / "map_layout.json").read_text(encoding="utf-8"))
site    = layout["site"]

REGION_ORDER = layout["region_order"]
AREA_ORDER = [
    "poto_tano","kenawa","taliwang","kertasari","jelenga","benete","maluk","sekongkang",
    "alas","bungin","rhee_buer","sumbawa_besar","moyo","medang","semongkat","tepal","moyo_hulu","lunyuk","empang","labuhan_jambu","rakit","sili_maci",
    "dompu_town","lakey","kilo","calabai","pancasila","doro_ncanga","tambora","satonda","sanggar",
    "kota_bima","lawata_amahami","kolo","kalaki","donggo","wera","sangeang","wawo","sape","wane",
]
assert set(AREA_ORDER) == set(content.keys()), (
    set(AREA_ORDER) ^ set(content.keys()))

region_geoms = {k: parse_path(v["path"]) for k, v in geo["regions"].items()}
island_union = unary_union(list(region_geoms.values()))
land_polys = sorted(
    (list(island_union.geoms) if isinstance(island_union, MultiPolygon) else [island_union]),
    key=lambda p: p.area, reverse=True)
main_poly, satellites = land_polys[0], [p for p in land_polys[1:] if p.area >= 1.2]

# ----------------------------------------------------------------------
# voronoi area cells (per region, seeded by marker points)
# ----------------------------------------------------------------------
def region_members(rk):
    return [a for a in AREA_ORDER if content[a]["region"] == rk]

area_geoms = {}
VOR_ENVELOPE = Polygon([(-100,-100),(800,-100),(800,600),(-100,600)])

def _pick_cell(cells, s):
    cell = next((c for c in cells if c.contains(s)), None)
    if cell is None:
        cell = min(cells, key=lambda c: c.distance(s))
    return make_valid(cell)

def _clip(cell, base):
    g = make_valid(cell.intersection(base))
    if isinstance(g, GeometryCollection):
        g = unary_union([x for x in g.geoms if isinstance(x, (Polygon, MultiPolygon))])
    return g

for rk, rgeom in region_geoms.items():
    members = region_members(rk)
    seeds = {a: Point(*content[a]["marker"]["xy"]) for a in members}
    if len(members) == 1:
        area_geoms[members[0]] = rgeom
        continue
    rings = list(rgeom.geoms) if isinstance(rgeom, MultiPolygon) else [rgeom]
    cells = list(voronoi_diagram(MultiPoint(list(seeds.values())), envelope=VOR_ENVELOPE).geoms)
    cell_of = {a: _pick_cell(cells, seeds[a]) for a in members}
    # island_cell areas own whole satellite rings only: their home ring plus any
    # ring lying (>=95%) inside their voronoi cell — never a partial-ring sliver.
    flagged = [a for a in members if content[a].get("island_cell")]
    for a in flagged:
        home = next((p for p in rings if p.contains(seeds[a])), None)
        assert home is not None and home.area < 0.5 * max(p.area for p in rings), \
            f"island_cell {a}: marker not on a satellite ring of {rk}"
        keep = [home] + [p for p in rings if p is not home
                         and cell_of[a].intersection(p).area >= 0.95 * p.area]
        area_geoms[a] = unary_union(keep)
    rest = [a for a in members if a not in flagged]
    assert rest, f"region {rk}: every area is island_cell-flagged"
    base = rgeom
    if flagged:
        kept = unary_union([area_geoms[a] for a in flagged])
        assert abs(kept.area - sum(area_geoms[a].area for a in flagged)) < 0.01, \
            f"island_cell kept-ring overlap in {rk}"
        base = make_valid(rgeom.difference(kept))
        if len(rest) == 1:
            area_geoms[rest[0]] = base
            continue
        # re-partition the remainder among non-flagged seeds only
        cells = list(voronoi_diagram(MultiPoint([seeds[a] for a in rest]), envelope=VOR_ENVELOPE).geoms)
        for a in rest:
            cell_of[a] = _pick_cell(cells, seeds[a])
    for a in rest:
        area_geoms[a] = _clip(cell_of[a], base)

# every scrap of every region must be inside exactly one cell (voronoi ⇒ true)
for rk, rgeom in region_geoms.items():
    cov = unary_union([area_geoms[a] for a in region_members(rk)])
    leftover = rgeom.difference(cov)
    if leftover.area > 2.0:
        print(f"  ! warning: region {rk} has {leftover.area:.1f}px² not covered by area cells")

# ----------------------------------------------------------------------
# PRICING
# ----------------------------------------------------------------------
TIERS = {
    "S": dict(label="Premium",
        rental_nightly={"1br":[150,260],"2br":[190,340],"3br":[260,480],"4br+":[380,900]},
        rental_monthly={"1br":[2600,4500],"2br":[3400,6000],"3br":[4800,8500],"4br+":[7000,15000]},
        villa={"1br":[180000,300000],"2br":[240000,480000],"3br":[320000,650000],"4br+":[450000,1200000]},
        occupancy=52, land_per_are=[6000,20000]),
    "A": dict(label="High",
        rental_nightly={"1br":[55,110],"2br":[75,150],"3br":[100,210],"4br+":[150,320]},
        rental_monthly={"1br":[900,1800],"2br":[1300,2600],"3br":[1800,3600],"4br+":[2600,5200]},
        villa={"1br":[90000,160000],"2br":[130000,260000],"3br":[180000,360000],"4br+":[260000,550000]},
        occupancy=58, land_per_are=[2500,9000]),
    "B": dict(label="Mid",
        rental_nightly={"1br":[35,70],"2br":[45,95],"3br":[65,130],"4br+":[90,190]},
        rental_monthly={"1br":[550,1100],"2br":[750,1500],"3br":[1000,2100],"4br+":[1500,3000]},
        villa={"1br":[60000,110000],"2br":[85000,170000],"3br":[120000,240000],"4br+":[170000,380000]},
        occupancy=48, land_per_are=[1200,4500]),
    "C": dict(label="Value",
        rental_nightly={"1br":[20,45],"2br":[28,60],"3br":[40,85],"4br+":[55,120]},
        rental_monthly={"1br":[320,700],"2br":[450,950],"3br":[600,1300],"4br+":[850,1900]},
        villa={"1br":[35000,70000],"2br":[50000,105000],"3br":[70000,150000],"4br+":[100000,220000]},
        occupancy=40, land_per_are=[500,2000]),
    "D": dict(label="Rural",
        rental_nightly={"1br":[12,28],"2br":[16,38],"3br":[24,55],"4br+":[34,80]},
        rental_monthly={"1br":[180,420],"2br":[250,570],"3br":[350,800],"4br+":[500,1150]},
        villa={"1br":[20000,45000],"2br":[28000,65000],"3br":[40000,90000],"4br+":[55000,130000]},
        occupancy=30, land_per_are=[200,900]),
    "E": dict(label="Frontier",
        rental_nightly={"1br":[8,20],"2br":[10,26],"3br":[15,38],"4br+":[22,55]},
        rental_monthly={"1br":[120,280],"2br":[160,380],"3br":[220,520],"4br+":[320,750]},
        villa={"1br":[12000,28000],"2br":[16000,38000],"3br":[22000,55000],"4br+":[32000,80000]},
        occupancy=18, land_per_are=[60,350]),
}
IDR = 16400
def _round_sig(v):
    if v >= 100000: return int(round(v, -4))
    if v >= 10000:  return int(round(v, -3))
    if v >= 1000:   return int(round(v, -2))
    if v >= 100:    return int(round(v, -1))
    return int(round(v))

def scaled(rng, f): return [_round_sig(rng[0]*f), _round_sig(rng[1]*f)]

pricing_areas = {}
for a in AREA_ORDER:
    spec = content[a].get("pricing")
    if not spec: continue
    tier = content[a]["tier"]; t = TIERS[tier]; f = spec.get("factor", 1.0)
    coast = spec.get("coast", "none")
    # Optional comps override: land_near_usd = [lo, hi] near-coast USD/are
    if spec.get("land_near_usd"):
        nc = [_round_sig(spec["land_near_usd"][0]), _round_sig(spec["land_near_usd"][1])]
        inland = scaled(nc, 0.55)
        segments = {
            "inland": {"usd_per_are": inland, "idr_per_are": [inland[0]*IDR, inland[1]*IDR]},
            "near_coast": {"usd_per_are": nc, "idr_per_are": [nc[0]*IDR, nc[1]*IDR]},
        }
        if coast == "beach":
            bf = scaled(nc, 2.2)
            segments["beachfront"] = {"usd_per_are": bf, "idr_per_are": [bf[0]*IDR, bf[1]*IDR]}
        display = segments["beachfront"]["usd_per_are"] if coast == "beach" else nc
    else:
        land_base = scaled(t["land_per_are"], f)
        segments = {"inland": {"usd_per_are": land_base,
                               "idr_per_are": [land_base[0]*IDR, land_base[1]*IDR]}}
        if coast in ("near", "beach", "urban"):
            nc = scaled(land_base, 1.8)
            segments["near_coast"] = {"usd_per_are": nc, "idr_per_are": [nc[0]*IDR, nc[1]*IDR]}
        if coast == "beach":
            bf = scaled(land_base, 3.2)
            segments["beachfront"] = {"usd_per_are": bf, "idr_per_are": [bf[0]*IDR, bf[1]*IDR]}
        if coast == "beach":
            display = segments["beachfront"]["usd_per_are"]
        elif "near_coast" in segments:
            display = segments["near_coast"]["usd_per_are"]
        else:
            display = land_base
    entry = {
        "tier": tier, "verified": spec.get("land_recal") or False,
        "rental": {
            "nightly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_nightly"].items()},
            "monthly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_monthly"].items()},
            "occupancy_pct": t["occupancy"],
        },
        "buying": {"villa_usd_by_br": {k: scaled(v, f) for k, v in t["villa"].items()}},
        "land": {
            "per_are_usd": display, "segments": segments,
            "has_beachfront": coast == "beach",
            "is_cliff": bool(spec.get("is_cliff")),
            "is_urban": coast == "urban" or bool(spec.get("is_urban")),
        },
    }
    # Prefer deep land notes from content.land (enrichment), else short pricing.notes
    land_meta = content[a].get("land") or {}
    if land_meta.get("notes"):
        entry["land"]["notes"] = land_meta["notes"]
    elif spec.get("notes"):
        entry["land"]["notes"] = spec["notes"]
    for fld in ("tenure", "zoning_note", "access", "water_type",
                "plot_are_typical", "buildable_pct"):
        if land_meta.get(fld) is not None:
            entry["land"][fld] = land_meta[fld]
    if land_meta.get("has_beachfront") is not None:
        entry["land"]["has_beachfront"] = bool(land_meta["has_beachfront"])
    if land_meta.get("is_cliff") is not None:
        entry["land"]["is_cliff"] = bool(land_meta["is_cliff"])
    if land_meta.get("is_urban") is not None:
        entry["land"]["is_urban"] = bool(land_meta["is_urban"])
    # Invest drivers (land panel + ledger)
    inv = content[a].get("invest")
    if inv:
        entry["invest"] = inv
    pricing_areas[a] = entry

PRICING = {"tiers": {k: {"label": v["label"], "rental_nightly": v["rental_nightly"],
                          "rental_monthly": v["rental_monthly"], "villa": v["villa"],
                          "occupancy": v["occupancy"], "land_per_are": v["land_per_are"]}
                     for k, v in TIERS.items()},
           "areas": pricing_areas}

# ----------------------------------------------------------------------
# JS data consts
# ----------------------------------------------------------------------
AREAS_JS = {a: {k: content[a][k] for k in ("eyebrow","name","vibe","story","stats","tags")}
            for a in AREA_ORDER}

REGIONS_JS = {}
for rk in REGION_ORDER:
    lr, gr = layout["regions"][rk], geo["regions"][rk]
    REGIONS_JS[rk] = {
        "name": lr["name"], "vibe": lr["vibe"], "iconic": lr["iconic"],
        "iconic_display": lr["iconic_display"], "iconic_is_area": lr["iconic_is_area"],
        "parent_regency": lr["parent_regency"], "path": gr["path"],
        "label_svg": lr["label"], "viewbox_svg": [round(v,1) for v in gr["viewbox_svg"]],
        "members": region_members(rk),
    }

# ----------------------------------------------------------------------
# SVG generation
# ----------------------------------------------------------------------
def gen_svg(template_defs: str) -> str:
    L = []
    A = L.append
    A('  <svg class="bali-map map-mode-overview" id="baliMap" viewBox="0 0 700 500" xmlns="http://www.w3.org/2000/svg">')
    A(template_defs)   # defs with swapped clip paths
    # Ocean stack: fixed user-unit oversized rects (never width/height 100% — evaporates under region zoom).
    # Gradients must be gradientUnits="userSpaceOnUse" in template defs (build validates).
    A('  <g class="ocean-stack" aria-hidden="true" pointer-events="none">')
    A('    <rect class="ocean-wash" x="-400" y="-400" width="1500" height="1300"/>')
    A('    <rect class="ocean-horizon" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanHorizon)"/>')
    A('    <ellipse class="ocean-shallow-ring" cx="350" cy="250" rx="210" ry="175" fill="url(#oceanShallow)"/>')
    A('    <rect class="ocean-wave-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanWaves)"/>')
    A('    <rect class="ocean-ripple-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanRipple)"/>')
    A('    <rect class="ocean-vignette" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanVignette)"/>')
    A('    <g class="ocean-swells">')
    A('      <path class="ocean-swell" d="M 20 100 C 160 75 320 110 480 90 S 640 70 700 100"/>')
    A('      <path class="ocean-swell s2" d="M 10 250 C 180 230 360 270 520 245 S 660 230 700 260"/>')
    A('      <path class="ocean-swell s3" d="M 30 400 C 200 380 380 420 540 400 S 680 380 720 410"/>')
    A('    </g>')
    A('  </g>')
    for c in layout["ocean_currents"]:
        A(f'  <path class="ocean-current" d="{c}"/>')
    A('  <rect x="-400" y="-400" width="1500" height="1300" fill="url(#dots)" opacity="0.48"/>')
    for w in layout["water_labels"]:
        tr = f' transform="rotate({w["rotate"]} {w["x"]} {w["y"]})"' if w.get("rotate") else ""
        A(f'  <text class="water-label" x="{w["x"]}" y="{w["y"]}" text-anchor="{w["anchor"]}"{tr}>{esc(w["text"])}</text>')
    A("")
    for h in layout["hint_lands"]:
        A(f'  <path class="hint-land" d="{h["path"]}"/>')
        tr = f' transform="rotate({h["rotate"]} {h["lx"]} {h["ly"]})"' if h.get("rotate") else ""
        A(f'  <text class="hint-land-label" x="{h["lx"]}" y="{h["ly"]}" text-anchor="middle"{tr}>{esc(h["label"])}</text>')
    A("")
    lw = layout["land_wash"]
    A('  <g clip-path="url(#baliLandClip)">')
    A(f'    <rect class="land-wash" x="{lw["x"]}" y="{lw["y"]}" width="{lw["w"]}" height="{lw["h"]}"/>')
    A(f'    <path class="coastal-plain" d="{layout["coastal_plain"]}"/>')
    for t in layout["terrain_lines"]:
        A(f'    <path class="terrain-line" d="{t}"/>')
    for hpath in layout["highlands"]:
        A(f'    <path class="highlands" d="{hpath}"/>')
        A(f'    <path class="highlands-edge" d="{hpath}"/>')
    A('  </g>')
    for r in layout["reef_lines"]:
        A(f'  <path class="reef-line" d="{r}"/>')
    A(f'  <path class="bali-main" d="{path_from_geom(main_poly)}"/>')
    for s in satellites:
        A(f'  <path class="satellite-island" d="{path_from_geom(s)}"/>')
    sl = layout.get("satellite_label")
    if sl:
        A(f'  <text class="satellite-label" x="{sl["x"]}" y="{sl["y"]}" text-anchor="middle">{esc(sl["text"])}</text>')
    for dl in layout.get("dive_labels", []):
        tr = f' transform="rotate({dl["rotate"]} {dl["x"]} {dl["y"]})"' if dl.get("rotate") else ""
        A(f'  <text class="satellite-label" x="{dl["x"]}" y="{dl["y"]}" text-anchor="{dl.get("anchor","middle")}" style="font-size:{dl.get("size",4.6)}px"{tr}>{esc(dl["text"])}</text>')
    A("")
    A('  <g clip-path="url(#baliLandClip)" class="roads">')
    for rd in layout["roads"]:
        A(f'    <path class="road" d="{rd}"/>')
    A('  </g>')
    A("")
    A('  <!-- Volcanoes -->')
    for v in layout["volcanoes"]:
        cx, cy, hw, h = v["cx"], v["cy"], v["hw"], v["h"]
        base = cy + h
        A(f'  <g class="volcano" data-peak="{v["key"]}">')
        A(f'    <path class="volcano-shadow" d="M {cx+1} {cy+2} L {cx+hw+1} {base+2} L {cx-hw+1} {base+2} Z"/>')
        A(f'    <path class="volcano-peak" d="M {cx} {cy} L {cx+hw} {base} L {cx-hw} {base} Z"/>')
        A(f'    <line class="volcano-ridge" x1="{cx}" y1="{cy}" x2="{cx-hw*0.28}" y2="{base}"/>')
        if v["label_pos"] == "above":
            ly1, ly2 = cy - 9.5, cy - 4.5
        else:
            ly1, ly2 = base + 10, base + 15
        A(f'    <text class="volcano-label" x="{cx}" y="{ly1}" text-anchor="middle">{esc(v["label"])}</text>')
        A(f'    <text class="volcano-elev"  x="{cx}" y="{ly2}" text-anchor="middle">{esc(v["elev"])}</text>')
        A('  </g>')
    A("")
    A('  <!-- Kabupaten (regency) outlines — real political boundaries -->')
    A('  <g class="kabupaten-outlines">')
    for rk in REGION_ORDER:
        A(f'    <path class="kabupaten-outline" data-regency="{layout["regions"][rk]["parent_regency"]}" clip-path="url(#baliLandClip)" d="{geo["regions"][rk]["path"]}"/>')
    A('  </g>')
    A("")
    A('  <g class="region-shapes">')
    for rk in REGION_ORDER:
        A(f'    <path class="region-shape" data-region="{rk}" clip-path="url(#baliLandClip)" onclick="selectRegion(\'{rk}\')" d="{geo["regions"][rk]["path"]}"/>')
    A('  </g>')
    A("")
    A('  <g class="area-shapes">')
    for a in AREA_ORDER:
        d = path_from_geom(area_geoms[a])
        if not d: continue
        A(f'    <path class="area-shape" data-area="{a}" data-region="{content[a]["region"]}" data-tier="{content[a]["tier"]}" clip-path="url(#baliAllLandClip)" onclick="selectArea(\'{a}\')" d="{d}"/>')
    A('  </g>')
    A("")
    A('  <!-- Place markers: primary (visible labels) -->')
    for a in AREA_ORDER:
        m = content[a]["marker"]; x, y = m["xy"]
        A(f'  <g class="map-marker" data-area="{a}" data-region="{content[a]["region"]}" onclick="selectArea(\'{a}\')">')
        A(f'    <circle class="map-marker-ring" cx="{x}" cy="{y}"/>')
        A(f'    <circle class="map-marker-dot"  cx="{x}" cy="{y}" r="2.0"/>')
        A(f'    <text class="map-marker-label" x="{m["lx"]}" y="{m["ly"]}" text-anchor="{m["anchor"]}">{esc(m["label"])}</text>')
        A('  </g>')
    A("")
    A('  <!-- Leader-line annotations (reserved) -->')
    A('  <g class="bukit-annotations">')
    A('  </g>')
    A("")
    A('  <g class="region-labels">')
    for rk in REGION_ORDER:
        lr = layout["regions"][rk]
        A(f'    <g class="region-label" data-region="{rk}" data-parent="{rk}" onclick="selectRegion(\'{rk}\')">')
        A(f'      <text class="region-label-name" x="{lr["label"][0]}" y="{lr["label_name_y"]}" text-anchor="middle">{esc(lr["name"])}</text>')
        A(f'      <text class="region-label-iconic" x="{lr["label"][0]}" y="{lr["label_iconic_y"]}" text-anchor="middle">{esc(lr["iconic_display"])}</text>')
        A('    </g>')
    A('  </g>')
    A('</svg>')
    return "\n".join(L)

# ----------------------------------------------------------------------
# assemble
# ----------------------------------------------------------------------
html = TPL.read_text(encoding="utf-8")
if html.startswith("﻿"): html = html[1:]
html = fix_mojibake(html)

# -- defs: copy from template, swap the two clip paths ------------------
m = re.search(r"(  <defs>.*?</defs>)", html, re.S)
assert m, "defs not found"
defs = m.group(1)
defs = re.sub(r'<clipPath id="baliLandClip">.*?</clipPath>',
              f'<clipPath id="baliLandClip"><path d="{path_from_geom(main_poly)}"/></clipPath>',
              defs, flags=re.S)
sat_paths = "\n".join(f'      <path d="{path_from_geom(s)}"/>' for s in satellites)
defs = re.sub(r'<clipPath id="baliAllLandClip">.*?</clipPath>',
              '<clipPath id="baliAllLandClip">\n'
              f'      <path d="{path_from_geom(main_poly)}"/>\n{sat_paths}\n    </clipPath>',
              defs, flags=re.S)
defs = defs.replace('x1="80" y1="145" x2="500" y2="370"', 'x1="60" y1="150" x2="600" y2="360"')

# -- replace whole svg block --------------------------------------------
svg_new = gen_svg(defs)
html2, n = re.subn(r'  <svg class="bali-map[^>]*>.*?</svg>\n(?=</main>)', svg_new + "\n", html, count=1, flags=re.S)
assert n == 1, "svg splice failed"
html = html2

# -- CSS region-visibility block ----------------------------------------
css_rules = []
for rk in REGION_ORDER:
    css_rules.append(
f""".bali-map.map-mode-region-{rk} .area-shape[data-region="{rk}"],
.bali-map.map-mode-region-{rk} .map-marker[data-region="{rk}"],
.bali-map.map-mode-region-{rk} .bukit-annotation[data-region="{rk}"] {{
  opacity: 1;
  pointer-events: auto;
}}""")
block_re = re.compile(r'(?:\.bali-map\.map-mode-region-[\w-]+[^{}]*\{[^{}]*\}\s*)+', re.S)
html, n = block_re.subn("\n".join(css_rules) + "\n", html, count=1)
assert n == 1, "css block splice failed"

# -- JS data consts ------------------------------------------------------
def js(obj): return json.dumps(obj, ensure_ascii=False)

html, n = re.subn(r"const AREAS = \{.*?\n\};", "const AREAS = " + json.dumps(AREAS_JS, ensure_ascii=False, indent=2) + ";", html, count=1, flags=re.S)
assert n == 1, "AREAS"
html, n = re.subn(r"const PRICING = \{.*?\};", "const PRICING = " + js(PRICING) + ";", html, count=1, flags=re.S)
assert n == 1, "PRICING"
html, n = re.subn(r"const AREA_ORDER = \[.*?\];", "const AREA_ORDER = " + js(AREA_ORDER) + ";", html, count=1, flags=re.S)
assert n == 1, "AREA_ORDER"
html, n = re.subn(r"const REGIONS = \{.*?\};", "const REGIONS = " + js(REGIONS_JS) + ";", html, count=1, flags=re.S)
assert n == 1, "REGIONS"

# -- hardcoded slug sets & Bali-specific branches ------------------------
html = html.replace("const NARROW_STRIP_SECTIONS = new Set(['badung_center', 'buleleng_east', 'badung_north', 'denpasar']);",
                    "const NARROW_STRIP_SECTIONS = new Set(['kota_bima', 'ksb']);")
html = html.replace("const WIDE_LABEL_SECTIONS   = new Set(['badung_south']);  // Bukit: cliff labels extend far west",
                    "const WIDE_LABEL_SECTIONS   = new Set([]);")
html = html.replace("new Set(['bingin', 'padangpadang', 'suluban', 'uluwatu', 'ungasan'])", "new Set([])")
html = html.replace("new Set(['seminyak', 'legian', 'kuta'])", "new Set(['sumbawa_besar', 'kota_bima'])")
html = html.replace("new Set(['canggu', 'pererenan', 'berawa'])", "new Set(['maluk', 'sekongkang', 'lakey'])")
html = re.sub(r"if \(key === 'sanur'\) \{.*?\} else if \(isCoastal\) \{", "if (isCoastal) {", html, count=1, flags=re.S)
html = re.sub(r"\(key === 'canggu' \? '[^']*'\s*:\s*'[^']*'\)", "'surf-strip core ★'", html, count=1, flags=re.S)
html = html.replace("'Echo/Batu Bolong ★'", "'surf-strip core ★'")
html = html.replace("yellow + pink zones", "indicative zones")
html = html.replace("freehold · Bali standard unit", "freehold-equivalent · indicative")
html = html.replace("✓ Verified · Research data · 2026-01", site["verified_line"].replace("✓ Verified", "✓ Verified"))

# -- taglines -------------------------------------------------------------
# Frozen template still ships thirteen / seventy-seven / price-of-the-ground.
# Also accept live-Bali 78-place chrome if the engine template is ever rebased.
_disc = site["taglines"]["discover"].replace("'", "\\'")
_rent = site["taglines"]["rental"].replace("'", "\\'")
_buy = site["taglines"]["buying"].replace("'", "\\'")
_land = site["taglines"]["land"].replace("'", "\\'")
for old in (
    "discover: 'A map of Bali, drawn<br/>from thirteen places.',",
    "discover: 'A map of Bali, drawn<br/>from seventy-eight places.',",
    "discover: 'A map of Bali, drawn<br/>from seventy-seven places.',",
):
    if old in html:
        html = html.replace(old, f"discover: '{_disc}',")
        break
for old in (
    "rental:   'Seventy-seven places.<br/>What they rent for.',",
    "rental:   'Seventy-eight places.<br/>What they rent for.',",
):
    if old in html:
        html = html.replace(old, f"rental:   '{_rent}',")
        break
for old in (
    "buying:   'Seventy-seven places.<br/>What villas cost.',",
    "buying:   'Seventy-eight places.<br/>What villas cost.',",
):
    if old in html:
        html = html.replace(old, f"buying:   '{_buy}',")
        break
for old in (
    "land:     'Seventy-seven places.<br/>The price of the ground.',",
    "land:     'Seventy-eight places.<br/>The price of the ground.',",
    "land:     'Seventy-seven places.<br/>Land bands · tenure · product segments.',",
    "land:     'Seventy-eight places.<br/>Land bands · tenure · product segments.',",
):
    if old in html:
        html = html.replace(old, f"land:     '{_land}',")
        break
# compare ledger tagline (optional key; only inject when present in map_layout)
if site.get("taglines", {}).get("compare"):
    # Prefer replacing an existing compare line; else insert after land line in TAGLINES
    _cmp = site["taglines"]["compare"].replace("'", "\\'")
    if "compare:  '" in html or 'compare:  "' in html:
        html = re.sub(
            r"compare:\s*'[^']*'",
            f"compare:  '{_cmp}'",
            html,
            count=1,
        )
    else:
        html = html.replace(
            f"land:     '{_land}',",
            f"land:     '{_land}',\n        compare:  '{_cmp}',",
            1,
        )

# -- head & marginalia ----------------------------------------------------
html = html.replace("<title>PULAU — A map of Bali</title>", f"<title>{site['title']}</title>")
html = html.replace('content="PULAU — A map of Bali"', f'content="{site["title"]}"')
for old_og in (
    'content="Twenty-one places on one small island. Drawn from field notes."',
    'content="Seventy-eight places on one small island. Drawn from field notes."',
    'content="Seventy-seven places on one small island. Drawn from field notes."',
):
    if old_og in html:
        html = html.replace(old_og, f'content="{site["og_description"]}"')
        break
for old_mast in (
    "A map of Bali, drawn<br/>from thirteen places.",
    "A map of Bali, drawn<br/>from seventy-eight places.",
    "A map of Bali, drawn<br/>from seventy-seven places.",
):
    if old_mast in html:
        html = html.replace(old_mast, site["taglines"]["discover"])
        break
for old_hint in (
    "<em>Thirteen places</em><br/>\n    Tap one to open it.",
    "<em>Seventy-eight places</em><br/>\n    Tap one to open it.",
    "<em>Seventy-seven places</em><br/>\n    Tap one to open it.",
):
    if old_hint in html:
        html = html.replace(
            old_hint,
            f"<em>{site['count_word_cap']} places</em><br/>\n    Tap one to open it.",
        )
        break
for old_hint2 in (
    "<em>Thirteen places</em><br/>",
    "<em>Seventy-eight places</em><br/>",
    "<em>Seventy-seven places</em><br/>",
):
    if old_hint2 in html:
        html = html.replace(old_hint2, f"<em>{site['count_word_cap']} places</em><br/>")
        break
html = html.replace('<span class="breadcrumb-back-label">BALI</span>',
                    f'<span class="breadcrumb-back-label">{site["breadcrumb"]}</span>')
# Folio static fallback (JS may also rewrite from AREA_ORDER)
for old_folio in ("of Twenty-One", "of Seventy-Seven", "of Seventy-Eight"):
    if old_folio in html:
        html = html.replace(old_folio, f"of {site['folio_total']}")
html = re.sub(
    r'id="folioTotal">(?:Twenty-One|Seventy-Seven|Seventy-Eight|Seventy-eight)<',
    f'id="folioTotal">{site["folio_total"]}<',
    html,
    count=2,
)
# Spelled Bali counts that can linger outside TAGLINES
_cw_cap = site.get("count_word_cap") or "Forty-one"
_cw_low = str(site.get("count_word", "forty-one")).lower()
for a, b in (
    ("Seventy-eight places", f"{_cw_cap} places"),
    ("seventy-eight places", f"{_cw_low} places"),
    ("Seventy-seven places", f"{_cw_cap} places"),
    ("seventy-seven places", f"{_cw_low} places"),
    ("Thirteen places", f"{_cw_cap} places"),
    ("thirteen places", f"{_cw_low} places"),
    ("Twenty-one places", f"{_cw_cap} places"),
    ("twenty-one places", f"{_cw_low} places"),
):
    html = html.replace(a, b)
html = html.replace("Vol. I\n", f"{site['colophon_vol']}<br/>\n    <span style=\"opacity:.55;font-size:.85em\">{site['attribution']}</span>\n")

# -- scale bar -------------------------------------------------------------
html = re.sub(r"(\.frame__scale-bar \{[^}]*width: )120px", rf"\g<1>{site['scale_bar_px']}px", html, count=1, flags=re.S)
ticks = "".join(f"<span>{t}</span>" for t in site["scale_ticks"])
html = re.sub(r"<span>0</span><span>10</span><span>20</span><span>30</span><span>40 km</span>", ticks, html, count=1)

# -- product-aware land panel (overwrite Bali Canggu taxonomy if template regresses) --
# Same durability idea as Sumba land_product.js / Lombok assemble land_product.js.
land_product_path = HERE / "land_product.js"
if land_product_path.is_file():
    land_fn = land_product_path.read_text(encoding="utf-8")
    m_lp = re.search(r"function renderLandPanel\(d, key\) \{", land_fn)
    if not m_lp:
        print("VALIDATION FAILED: land_product.js missing renderLandPanel")
        sys.exit(1)
    if "WEST_SURF" not in land_fn or "maluk" not in land_fn:
        print("VALIDATION FAILED: land_product.js missing Sumbawa product sets (WEST_SURF / maluk)")
        sys.exit(1)
    if re.search(r"Canggu-belt|CANGGU_PRIME|Echo Beach", land_fn):
        print("VALIDATION FAILED: land_product.js still has Bali product keys")
        sys.exit(1)
    land_fn_body = land_fn[m_lp.start():]
    depth = 0
    end_i = None
    for i, ch in enumerate(land_fn_body):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end_i = i + 1
                break
    if end_i is None:
        print("VALIDATION FAILED: land_product.js unclosed renderLandPanel")
        sys.exit(1)
    land_fn_body = land_fn_body[:end_i]
    m_html = re.search(r"function renderLandPanel\(d, key\) \{", html)
    if not m_html:
        print("VALIDATION FAILED: html missing renderLandPanel to replace")
        sys.exit(1)
    start_h = m_html.start()
    depth = 0
    end_h = None
    for i in range(m_html.end() - 1, len(html)):
        ch = html[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end_h = i + 1
                break
    if end_h is None:
        print("VALIDATION FAILED: html renderLandPanel unclosed")
        sys.exit(1)
    html = html[:start_h] + land_fn_body + html[end_h:]
    print("injected product-aware renderLandPanel (%d chars)" % len(land_fn_body))
else:
    print("WARN: land_product.js missing — land panel stays template-derived")

# Honest land hover (front / core / interior) from land_hover.js
# Same pattern as Sumba build_sumba.py — never ship Canggu product chips on map hover.
land_hover_path = HERE / "land_hover.js"
if land_hover_path.is_file():
    honest_hover = land_hover_path.read_text(encoding="utf-8")
    # strip leading block comment so inject stays a pure else-if branch
    honest_hover = re.sub(r"^/\*\*[\s\S]*?\*/\s*", "", honest_hover).rstrip() + "\n"
    if "★ front" not in honest_hover or "core" not in honest_hover or "interior" not in honest_hover:
        print("VALIDATION FAILED: land_hover.js missing front/core/interior tags")
        sys.exit(1)
    fl = html.find("initFloatingLabel")
    if fl >= 0:
        hs = html.find("else if (mode === 'land') {", fl)
        he = html.find("if (priceStr) text +=", hs) if hs >= 0 else -1
        if hs >= 0 and he > hs and he - hs < 6000:
            html = html[:hs] + honest_hover + html[he:]
            print("injected honest land hover (front/core/interior)")
        else:
            print("WARN: could not locate land hover block for honesty patch")
    else:
        print("WARN: initFloatingLabel missing — land hover not patched")
else:
    print("WARN: land_hover.js missing — hover stays template-derived")

# ----------------------------------------------------------------------
# validate
# ----------------------------------------------------------------------
errors = []
for pat in (
    "A map of Bali",
    "Twenty-one",
    "Twenty-One",
    "Seventy-seven",
    "Seventy-eight",
    "Seventy-Eight",
    "Thirteen places",
    "The price of the ground",
    "â€",
    "â—",
    "Ã©",
    "BALI<",
):
    if pat in html:
        errors.append(f"leftover: {pat}")
if "WEST_SURF" not in html or "maluk" not in html:
    errors.append("Sumbawa product land panel missing (WEST_SURF / maluk)")
# require honest hover tags after inject (legend Interior / Core / Front)
if "★ front" not in html or "· core" not in html or "· interior" not in html:
    errors.append("honest land hover tags missing (★ front / core / interior)")
# Ocean under zoom: USU blue wash + oversized stack (never % paper or width=100%)
if not re.search(r'id="oceanWash"[^>]*gradientUnits="userSpaceOnUse"', html):
    errors.append("oceanWash missing gradientUnits=userSpaceOnUse")
if re.search(r'id="oceanWash"[^>]*(cx="50%"|r="70%")', html):
    errors.append("oceanWash still uses % coords (evaporates under zoom)")
if re.search(r'oceanWash[\s\S]{0,200}#f8f0dc', html):
    errors.append("oceanWash still paper-tone")
if re.search(r'class="ocean-wash"[^>]*(width="100%"|height="100%")', html):
    errors.append("ocean-wash rect uses 100% size (evaporates under zoom)")
if 'class="ocean-stack"' not in html or "oceanHorizon" not in html:
    errors.append("ocean-stack / oceanHorizon missing after SVG gen")
if re.search(r"Canggu-belt|CANGGU_PRIME", html):
    # allow Canggu only in residual Bali content strings if any — hard-fail product panel keys
    chunk = html[html.find("function renderLandPanel"): html.find("function renderLandPanel") + 8000] if "function renderLandPanel" in html else ""
    if "Canggu-belt" in chunk or "CANGGU_PRIME" in chunk:
        errors.append("land panel still has Bali product keys after inject")
if "product segments" not in html and site.get("taglines", {}).get("land"):
    # land tagline from map_layout should have landed
    if "product segments" in site["taglines"]["land"]:
        errors.append("land tagline product segments missing after inject")
for a in AREA_ORDER:
    if f'data-area="{a}"' not in html: errors.append(f"no svg element for area {a}")
for rk in REGION_ORDER:
    for probe in (f'data-region="{rk}"', f"map-mode-region-{rk}"):
        if probe not in html: errors.append(f"missing {probe}")
# js braces sanity on the two script bodies
for sm in re.finditer(r"<script>(.*?)</script>", html, re.S):
    body = sm.group(1)
    if abs(body.count("{") - body.count("}")) > 0:
        errors.append("unbalanced braces in a script block")
if errors:
    print("VALIDATION FAILED"); [print(" -", e) for e in errors]; sys.exit(1)

# ----------------------------------------------------------------------
# write outputs
# ----------------------------------------------------------------------
out = ROOT / "index.html"
out.write_text(html, encoding="utf-8")

# Compare / Ledger is not in the Bali-derived template. Fragments in
# build/ledger/ are injected post-write so a rebuild never wipes Core mid.
inject = HERE / "inject_ledger.mjs"
if inject.is_file() and shutil.which("node"):
    print("post-build: inject_ledger.mjs …")
    r = subprocess.run(
        ["node", str(inject)],
        cwd=str(HERE),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    sys.stdout.write(r.stdout or "")
    if r.returncode != 0:
        sys.stderr.write(r.stderr or "")
        print("VALIDATION FAILED: inject_ledger.mjs exited", r.returncode)
        sys.exit(1)
    html = out.read_text(encoding="utf-8")
    if 'id="ledger"' not in html or "(function initLedger()" not in html:
        print("VALIDATION FAILED: ledger missing after inject")
        sys.exit(1)
elif not inject.is_file():
    print("WARN: inject_ledger.mjs missing — Compare ledger not restored on rebuild")
else:
    print("WARN: node not on PATH — Compare ledger not restored on rebuild")

# Atlas bridge (notifyAtlasParent + areaName + sheet URL mirror) — framed chrome.
# Template usually has these; wire_atlas_bridge restores if a rebuild strips them.
html = out.read_text(encoding="utf-8")
def _atlas_bridge_ok(src: str) -> bool:
    if "function notifyAtlasParent" not in src:
        return False
    if "history.replaceState" not in src:
        return False
    chunk = src.split("function notifyAtlasParent", 1)[-1][:1200]
    return "areaName" in chunk

if not _atlas_bridge_ok(html):
    wire_bridge = HERE.parent.parent / "lombok-map-build" / "wire_atlas_bridge.mjs"
    if wire_bridge.is_file() and shutil.which("node"):
        print("post-build: atlas bridge incomplete — wire_atlas_bridge.mjs …")
        r = subprocess.run(
            ["node", str(wire_bridge)],
            cwd=str(HERE.parent.parent),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        sys.stdout.write((r.stdout or "")[-600:])
        if r.returncode != 0:
            sys.stderr.write(r.stderr or "")
            print("VALIDATION FAILED: wire_atlas_bridge.mjs exited", r.returncode)
            sys.exit(1)
        html = out.read_text(encoding="utf-8")
        if not _atlas_bridge_ok(html):
            print("VALIDATION FAILED: atlas bridge still incomplete after wire")
            sys.exit(1)
        print("atlas bridge restored via wire_atlas_bridge")
    else:
        print("VALIDATION FAILED: atlas bridge incomplete and wire_atlas_bridge/node unavailable")
        sys.exit(1)
else:
    print("atlas bridge OK (notify · areaName · URL mirror)")

# Place UX (hop / focus / folio / close-area / place-share) — framed screening chrome.
# Template usually already has these; wire_place_ux restores if a rebuild
# ever strips them (same pattern as Sumba build_sumba.py).
place_ux_need = [
    ("hopAdjacentArea", "function hopAdjacentArea"),
    ("focusMapOnArea", "function focusMapOnArea"),
    ("folioName", 'id="folioName"'),
    ("folioHop", "takeover__hop"),
    ("hop-area", "hop-area"),
    ("close-area", "close-area"),
    ("placeShare", "function placeShareUrl"),
    ("placeShareBtn", "data-place-share"),
]
html = out.read_text(encoding="utf-8")
place_ux_missing = [name for name, probe in place_ux_need if probe not in html]
wire_place = HERE.parent.parent / "lombok-map-build" / "wire_place_ux.mjs"
if place_ux_missing:
    if wire_place.is_file() and shutil.which("node"):
        print("post-build: place UX missing %s — wire_place_ux.mjs …" % place_ux_missing)
        r = subprocess.run(
            ["node", str(wire_place)],
            cwd=str(HERE.parent.parent),  # pulau-atlas root
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        sys.stdout.write((r.stdout or "")[-600:])
        if r.returncode != 0:
            sys.stderr.write(r.stderr or "")
            print("VALIDATION FAILED: wire_place_ux.mjs exited", r.returncode)
            sys.exit(1)
        html = out.read_text(encoding="utf-8")
        place_ux_missing = [name for name, probe in place_ux_need if probe not in html]
        if place_ux_missing:
            print("VALIDATION FAILED: place UX still missing after wire:", place_ux_missing)
            sys.exit(1)
        print("place UX restored via wire_place_ux")
    else:
        print(
            "VALIDATION FAILED: place UX missing %s and wire_place_ux/node unavailable"
            % place_ux_missing
        )
        sys.exit(1)
else:
    print("place UX OK (hop · focus · folio · close-area · share)")

readme = f"""# Pulau Sumbawa Cloudflare Pages package

This folder is ready for Cloudflare Pages static hosting.

## Files

- `index.html` — the complete website (self-contained; boundaries derived from OpenStreetMap, © OpenStreetMap contributors, ODbL).
- `_headers` — Cloudflare Pages response headers.
- `_redirects` — lets any path fall back to the app homepage.

## Cloudflare Pages settings

For Direct Upload:
- Upload the ZIP file (`pulau-sumbawa-cloudflare-ready.zip`).
- Framework preset: None. Build command: empty. Output directory: `/`.

Main URL after deploy:
- `/` opens Discover mode. `?mode=rental|buying|land|compare` opens pricing / ledger modes.

## Rebuilding

Everything is generated by `build/build.py` from `build/data/*.json`.
Edit the data, run `python3 build/build.py`, re-zip (the build does this automatically).

Compare / Ledger UI is re-applied after each build via `build/inject_ledger.mjs`
using fragments in `build/ledger/` (Core mid · tenure · product segments).
Re-extract those fragments from a known-good live sheet if you edit ledger UX.

Atlas bridge (notifyAtlasParent · areaName · sheet URL mirror) is asserted
post-build; if missing, `lombok-map-build/wire_atlas_bridge.mjs` restores it
(npm run wire:bridge).

Place hop / map focus / folio name / atlas close-area / land place-share are
asserted post-build; if missing, `lombok-map-build/wire_place_ux.mjs` restores
them (npm run wire:place).
"""
(ROOT / "README-CLOUDFLARE.md").write_text(readme, encoding="utf-8")
for f in ("_headers", "_redirects"):
    (ROOT / f).write_bytes((HERE / "template" / f).read_bytes())

zpath = ROOT / "pulau-sumbawa-cloudflare-ready.zip"
with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
    for f in ("index.html", "README-CLOUDFLARE.md", "_headers", "_redirects"):
        z.write(ROOT / f, f)

size = out.stat().st_size
print(f"OK  index.html {size/1024:.0f} KB · {len(AREA_ORDER)} areas · {len(REGION_ORDER)} regions · "
      f"{len(satellites)} satellite islands · zip {zpath.stat().st_size/1024:.0f} KB")
print("sha256", hashlib.sha256(html.encode()).hexdigest()[:12])
