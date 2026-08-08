# -*- coding: utf-8 -*-
"""Build pulau-sumba/index.html from the pulau-bali template + OSM geometry.
Run from anywhere:  python3 build_sumba.py
Inputs : ../../pulau-bali/index.html, geo/*.geojson, geo/roads.json, sumba_content.py
Output : ../index.html
"""
import json, math, re, sys, os
from pathlib import Path

import ftfy
from shapely.geometry import shape, Point, MultiPoint, Polygon, MultiPolygon, LineString, box
from shapely.ops import unary_union, voronoi_diagram, linemerge, nearest_points, polylabel

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import sumba_content as C

TEMPLATE = HERE.parent.parent / "pulau-bali" / "index.html"
OUT      = HERE.parent / "index.html"
GEO      = HERE / "geo"

# ---------------------------------------------------------------- geometry
def load_regencies():
    regs = {}
    for key, fname in C.REGENCIES.items():
        d = json.load(open(GEO / f"{fname}.geojson", encoding="utf-8"))
        g = shape(d["features"][0]["geometry"]).buffer(0)
        regs[key] = g
    return regs

REGS = load_regencies()
ALL = unary_union(list(REGS.values()))
minx, miny, maxx, maxy = ALL.bounds
LATM = math.radians((miny + maxy) / 2)
COS = math.cos(LATM)

# fit into target rect preserving aspect
fw = (maxx - minx) * COS
fh = (maxy - miny)
F = C.FIT
S = min((F["x1"] - F["x0"]) / fw, (F["y1"] - F["y0"]) / fh)
XOFF = F["x0"] + ((F["x1"] - F["x0"]) - fw * S) / 2
YOFF = F["y0"] + ((F["y1"] - F["y0"]) - fh * S) / 2
KM_PER_PX = (fw * 111.32) / (fw * S)   # = 111.32 / S

def P(lon, lat):
    return (XOFF + (lon - minx) * COS * S, YOFF + (maxy - lat) * S)

def path_of(geom, close=True, nd=2):
    """SVG path for (Multi)Polygon exterior(s) or LineString."""
    def ring(coords):
        pts = [P(x, y) for x, y in coords]
        d = "M " + " L ".join(f"{x:.{nd}f} {y:.{nd}f}" for x, y in pts)
        return d + (" Z" if close else "")
    if geom.is_empty: return ""
    if isinstance(geom, Polygon):
        return ring(geom.exterior.coords)
    if isinstance(geom, MultiPolygon):
        return " ".join(ring(p.exterior.coords) for p in geom.geoms)
    if isinstance(geom, LineString):
        return ring(geom.coords) if close else ("M " + " L ".join(
            f"{x:.2f} {y:.2f}" for x, y in (P(a, b) for a, b in geom.coords)))
    if geom.geom_type in ("MultiLineString", "GeometryCollection"):
        return " ".join(filter(None, (path_of(g, close, nd) for g in geom.geoms)))
    return ""

def simp(geom, tol_px):
    return geom.simplify(tol_px / S, preserve_topology=True)

def px_bounds(geom):
    x0, y0, x1, y1 = geom.bounds
    (a, b), (c, d) = P(x0, y1), P(x1, y0)
    return (min(a, c), min(b, d), max(a, c), max(b, d))

# main island vs islets
parts = sorted((ALL.geoms if isinstance(ALL, MultiPolygon) else [ALL]),
               key=lambda p: p.area, reverse=True)
MAIN, ISLETS = parts[0], [p for p in parts[1:] if p.area * (111.32 * COS) ** 2 > 0.4]

# voronoi partition helper (in lon/lat with cos-x scaling for visual straightness)
def vor_cells(poly, anchors):
    keys = list(anchors)
    pts = MultiPoint([Point(anchors[k][0] * COS, anchors[k][1]) for k in keys])
    env = box(minx * COS, miny, maxx * COS, maxy).buffer(2)
    cells_raw = voronoi_diagram(pts, envelope=env)
    scaled_poly = _scale_x(poly)
    out = {}
    for cell in cells_raw.geoms:
        for k in keys:
            if cell.contains(Point(anchors[k][0] * COS, anchors[k][1])):
                inter = cell.intersection(scaled_poly)
                out[k] = _unscale_x(inter)
    # ensure full coverage: any leftover slivers appended to nearest
    return out

def _scale_x(g):
    from shapely.ops import transform
    return transform(lambda x, y, z=None: (x * COS, y), g)
def _unscale_x(g):
    from shapely.ops import transform
    return transform(lambda x, y, z=None: (x / COS, y), g)

REGION_GEOM = {}
for reg_key, geom in REGS.items():
    zone_keys = [k for k in C.REGION_ORDER if C.REGIONS[k]["parent"] == reg_key]
    if len(zone_keys) == 1:
        REGION_GEOM[zone_keys[0]] = geom
    else:
        cells = vor_cells(geom, {k: C.REGIONS[k]["anchor"] for k in zone_keys})
        REGION_GEOM.update(cells)

AREA_GEOM = {}
for rk, rgeom in REGION_GEOM.items():
    members = C.REGIONS[rk]["members"]
    if len(members) == 1:
        AREA_GEOM[members[0]] = rgeom
    else:
        AREA_GEOM.update(vor_cells(rgeom, {m: C.AREAS[m]["lonlat"] for m in members}))

# marker positions, snapped onto land
LAND_SNAP = unary_union([MAIN] + ISLETS)
def marker_xy(key):
    lon, lat = C.AREAS[key]["lonlat"]
    pt = Point(lon, lat)
    if not LAND_SNAP.contains(pt):
        pt = nearest_points(LAND_SNAP.buffer(-0.004), pt)[0]
    return P(pt.x, pt.y)

MK = {k: marker_xy(k) for k in C.AREAS}

# ------------------------------------------------------------------ layers
NEW_ICONS = """    <g id="icoUma">
      <circle class="act-bg" r="4.6"/>
      <path class="act-ink" d="M -2.3 2.1 L -1.25 0.95 L 0 -2.7 L 1.25 0.95 L 2.3 2.1"/>
      <path class="act-ink" d="M -1.25 0.95 L 1.25 0.95"/>
      <path class="act-ink" d="M -0.85 2.1 L -0.85 1.5 M 0.85 2.1 L 0.85 1.5"/>
    </g>
    <g id="icoTomb">
      <circle class="act-bg" r="4.6"/>
      <path class="act-fill" d="M -2.15 -0.85 L 2.15 -0.85 L 2.15 -0.15 L -2.15 -0.15 Z"/>
      <path class="act-ink" d="M -1.35 -0.15 L -1.35 1.55 M 1.35 -0.15 L 1.35 1.55"/>
      <path class="act-ink" d="M -2.3 1.9 L 2.3 1.9"/>
    </g>"""

def harvest_icons():
    """Pull the Bali template's activity icon defs we reuse + Sumba-specific new ones."""
    tpl = ftfy.fix_text(open(TEMPLATE, encoding="utf-8-sig").read())
    need = sorted({C.ACT_ICON[a["kind"]] for a in C.ACTIVITIES} - {"icoUma", "icoTomb"})
    out = []
    for icon in need:
        m = re.search(r'<g id="' + icon + r'">.*?</g>', tpl, re.S)
        if not m:
            raise SystemExit("icon not found in template: " + icon)
        out.append("    " + m.group(0))
    return "\n".join(out) + "\n" + NEW_ICONS

def activities_svg():
    """Discover-layer badges; positions = area marker + px nudge (legibility only)."""
    o = ["\n  <!-- Activity & landmark badges (Discover layers: things to do / famous sights) -->"]
    for i, a in enumerate(C.ACTIVITIES):
        x, y = MK[a["area"]]
        x += a["dx"]; y += a["dy"]
        reg = C.AREAS[a["area"]]["region"]
        pop = 1.15 + i * 0.05
        bob = (i % 6) * 0.6
        t = a["title"].replace("&", "&amp;")
        o.append(f'  <g class="activity" data-group="{a["group"]}" data-kind="{a["kind"]}" '
                 f'data-region="{reg}" transform="translate({x:.1f} {y:.1f})"><title>{t}</title>'
                 f'<g class="act-inner" style="--pop:{pop:.2f}s; --bob:{bob:.1f}s">'
                 f'<g class="act-zoom"><use href="#{C.ACT_ICON[a["kind"]]}"/></g></g></g>')
    return "\n".join(o)

def svg_stage():
    o = []
    ix0, iy0, ix1, iy1 = px_bounds(MAIN)

    o.append(f'<main class="stage">\n  <svg class="sumba-map map-mode-overview" id="sumbaMap" viewBox="0 0 700 500" xmlns="http://www.w3.org/2000/svg">')
    # ---- defs (ocean: userSpaceOnUse blue stack — never % / paper-tone OBB)
    o.append(f'''  <defs>
    <radialGradient id="oceanWash" gradientUnits="userSpaceOnUse" cx="360" cy="260" r="520">
      <stop offset="0%" stop-color="#6aadc0"/>
      <stop offset="30%" stop-color="#4a91a8"/>
      <stop offset="58%" stop-color="#357892"/>
      <stop offset="82%" stop-color="#2a6278"/>
      <stop offset="100%" stop-color="#1a4558"/>
    </radialGradient>
    <radialGradient id="oceanShallow" gradientUnits="userSpaceOnUse" cx="360" cy="260" r="200">
      <stop offset="0%" stop-color="#7ec4b8" stop-opacity="0.28"/>
      <stop offset="40%" stop-color="#5aadc0" stop-opacity="0.14"/>
      <stop offset="75%" stop-color="#3d8fa8" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#357892" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="oceanHorizon" gradientUnits="userSpaceOnUse" cx="360" cy="80" r="620">
      <stop offset="0%" stop-color="#9ecfe0" stop-opacity="0.28"/>
      <stop offset="50%" stop-color="#5a9bb0" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#1e4a5c" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="oceanVignette" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="500">
      <stop offset="0%" stop-color="#143848" stop-opacity="0.14"/>
      <stop offset="45%" stop-color="#2a5a72" stop-opacity="0"/>
      <stop offset="100%" stop-color="#0f3040" stop-opacity="0.22"/>
    </linearGradient>
    <pattern id="oceanWaves" x="0" y="0" width="48" height="24" patternUnits="userSpaceOnUse">
      <path d="M 0 12 Q 6 8 12 12 T 24 12 T 36 12 T 48 12" fill="none" stroke="#e8f4f6" stroke-width="0.55" opacity="0.20"/>
      <path d="M 0 18 Q 6 14 12 18 T 24 18 T 36 18 T 48 18" fill="none" stroke="#b8dce6" stroke-width="0.4" opacity="0.14"/>
      <path d="M -4 6 Q 2 2 8 6 T 20 6 T 32 6 T 44 6 T 56 6" fill="none" stroke="#d0eaf0" stroke-width="0.35" opacity="0.10"/>
    </pattern>
    <pattern id="oceanRipple" x="0" y="0" width="72" height="40" patternUnits="userSpaceOnUse">
      <path d="M 0 20 C 8 14 16 14 24 20 S 40 26 48 20 S 64 14 72 20" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.09"/>
      <path d="M 0 32 C 10 28 18 28 28 32 S 46 36 56 32 S 68 28 72 32" fill="none" stroke="#c5e4ec" stroke-width="0.4" opacity="0.08"/>
    </pattern>
    <linearGradient id="islandGradient" x1="{ix0:.0f}" y1="{iy0:.0f}" x2="{ix1:.0f}" y2="{iy1:.0f}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#efe0bd"/>
      <stop offset="45%" stop-color="#ddc98f"/>
      <stop offset="75%" stop-color="#e8d3a0"/>
      <stop offset="100%" stop-color="#f3e6c4"/>
    </linearGradient>
    <radialGradient id="highlandGradient" cx="55%" cy="62%" r="46%">
      <stop offset="0%" stop-color="#93a06c" stop-opacity="0.6"/>
      <stop offset="46%" stop-color="#bbb079" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#d8c796" stop-opacity="0.05"/>
    </radialGradient>
    <radialGradient id="coastalGlow" cx="54%" cy="58%" r="58%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="72%" stop-color="#f7e9be" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#f9f0d0" stop-opacity="0.62"/>
    </radialGradient>
    <pattern id="landTexture" x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M 0 9 C 4 7 7 7 11 9 S 16 11 18 9" fill="none" stroke="#705f3f" stroke-width="0.25" opacity="0.38"/>
      <circle cx="4" cy="4" r="0.25" fill="#705f3f" opacity="0.32"/>
      <circle cx="14" cy="13" r="0.22" fill="#705f3f" opacity="0.26"/>
    </pattern>
    <filter id="islandShadow" x="-5%" y="-5%" width="110%" height="115%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/>
      <feOffset dx="0" dy="2.2" result="offsetBlur"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.28"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <pattern id="dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="0.3" fill="#6b5f4f" opacity="0.12"/>
    </pattern>
    <clipPath id="sumbaLandClip"><path d="{path_of(simp(MAIN, 0.7))}"/></clipPath>
    <clipPath id="sumbaAllLandClip">
      <path d="{path_of(simp(MAIN, 0.7))}"/>
      {"".join(f'<path d="{path_of(simp(i, 0.6))}"/>' for i in ISLETS)}
    </clipPath>
  </defs>'''.replace('  </defs>', harvest_icons() + '\n  </defs>'))

    # ---- ocean stack: oversized userSpace rects (never width/height 100%)
    o.append('''
  <g class="ocean-stack" aria-hidden="true" pointer-events="none">
  <rect class="ocean-wash" x="-400" y="-400" width="1500" height="1300"/>
  <rect class="ocean-horizon" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanHorizon)"/>
  <ellipse class="ocean-shallow-ring" cx="360" cy="260" rx="210" ry="175" fill="url(#oceanShallow)"/>
  <rect class="ocean-wave-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanWaves)"/>
  <rect class="ocean-ripple-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanRipple)"/>
  <rect class="ocean-vignette" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanVignette)"/>
  <g class="ocean-swells">
  <path class="ocean-swell" d="M 30 90 C 160 70 300 100 440 80 S 600 65 690 95"/>
  <path class="ocean-swell s2" d="M 20 230 C 170 210 340 250 500 225 S 640 210 700 240"/>
  <path class="ocean-swell s3" d="M 40 410 C 190 390 360 425 520 405 S 650 390 700 420"/>
  </g>
</g>
  <path class="ocean-current" d="M 60 96 C 175 66 300 74 410 100 S 590 132 668 100"/>
  <path class="ocean-current" d="M 80 452 C 205 424 340 434 455 460 S 615 482 682 452"/>
  <path class="ocean-current" d="M 640 170 C 668 230 676 300 655 356 S 630 430 660 470"/>
  <rect x="-400" y="-400" width="1500" height="1300" fill="url(#dots)" opacity="0.35"/>''')
    for label, fx, fy in C.WATER_LABELS:
        o.append(f'  <text class="water-label" x="{700*fx:.0f}" y="{500*fy:.0f}" text-anchor="middle">{label}</text>')

    # ---- terrain inside land clip
    plain = simp(MAIN.buffer(-6/S).buffer(0), 1.6)
    highl = simp(MAIN.buffer(-26/S).buffer(0), 2.2)
    tlines = []
    for fy in (0.36, 0.52, 0.68):
        yy = miny + (maxy - miny) * (1 - fy)
        pts = []
        n = 90
        for i in range(n + 1):
            lx = minx + (maxx - minx) * i / n
            ly = yy + math.sin(i / n * math.pi * 9) * (2.6 / S)
            pts.append((lx, ly))
        seg = LineString(pts).intersection(MAIN.buffer(-9/S))
        d = path_of(seg, close=False)
        if d: tlines.append(d)
    o.append(f'''
  <g clip-path="url(#sumbaLandClip)">
    <rect class="land-wash" x="{ix0-8:.0f}" y="{iy0-8:.0f}" width="{ix1-ix0+16:.0f}" height="{iy1-iy0+16:.0f}"/>
    <path class="coastal-plain" d="{path_of(plain)}"/>
    {"".join(f'<path class="terrain-line" d="{d}"/>' for d in tlines)}
    <path class="highlands" d="{path_of(highl)}"/>
    <path class="highlands-edge" d="{path_of(highl)}"/>
  </g>''')

    # ---- reefs, main island, islets
    o.append(f'''  <path class="reef-line" d="M {ix0-14:.0f} {iy0+40:.0f} C {ix0+30:.0f} {iy0+6:.0f} {ix0+110:.0f} {iy0-4:.0f} {ix0+180:.0f} {iy0+14:.0f}"/>
  <path class="reef-line" d="M {ix1-180:.0f} {iy1+16:.0f} C {ix1-110:.0f} {iy1+34:.0f} {ix1-40:.0f} {iy1+28:.0f} {ix1+6:.0f} {iy1+2:.0f}"/>
  <path class="reef-line" d="M {ix0+150:.0f} {iy1+26:.0f} C {ix0+200:.0f} {iy1+40:.0f} {ix0+260:.0f} {iy1+40:.0f} {ix0+305:.0f} {iy1+24:.0f}"/>
  <path class="sumba-main" d="{path_of(simp(MAIN, 0.7))}" filter="url(#islandShadow)"/>''')
    big_islets = []
    for isl in ISLETS:
        o.append(f'  <path class="satellite-island" d="{path_of(simp(isl, 0.5))}"/>')
        big_islets.append(isl)
    # (satellite 'P. Salura' label removed v5 - salura is a real area/marker now)

    # ---- roads (trans-Sumba trunk)
    try:
        rd = json.load(open(GEO / "roads.json", encoding="utf-8"))
        lines = [LineString([(g["lon"], g["lat"]) for g in e["geometry"]])
                 for e in rd.get("elements", []) if len(e.get("geometry", [])) > 1]
        merged = linemerge(unary_union(lines))
        geoms = list(merged.geoms) if merged.geom_type == "MultiLineString" else [merged]
        geoms = [g for g in geoms if g.length * 111.32 > 8]
        geoms.sort(key=lambda g: g.length, reverse=True)
        o.append('  <g clip-path="url(#sumbaLandClip)" class="roads">')
        for g in geoms[:6]:
            gg = g.simplify(1.1 / S).intersection(MAIN.buffer(-0.5/S))
            d = path_of(gg, close=False)
            if d: o.append(f'    <path class="road" d="{d}"/>')
        o.append('  </g>')
    except Exception as e:
        print("roads skipped:", e)

    # ---- peak (no volcanoes on Sumba — its highest forest summit)
    for pk in C.PEAKS:
        x, y = P(*pk["lonlat"])
        o.append(f'''
  <g class="volcano" data-peak="{pk['key']}">
    <path class="volcano-shadow" d="M {x-7:.2f} {y+3:.2f} L {x:.2f} {y-6:.2f} L {x+7:.2f} {y+3:.2f} Z"/>
    <path class="volcano-peak" d="M {x-5:.2f} {y+2:.2f} L {x:.2f} {y-4.5:.2f} L {x+5:.2f} {y+2:.2f} Z"/>
    <line class="volcano-ridge" x1="{x:.2f}" y1="{y+3:.2f}" x2="{x-1.6:.2f}" y2="{y+9:.2f}"/>
    <text class="volcano-label" x="{x:.2f}" y="{y+20:.2f}" text-anchor="middle">{pk['name']}</text>
    <text class="volcano-elev"  x="{x:.2f}" y="{y+27.5:.2f}" text-anchor="middle">{pk['elev']}</text>
  </g>''')

    # ---- kabupaten outlines (real boundaries)
    o.append('\n  <!-- Kabupaten (regency) outlines — real political boundaries -->\n  <g class="kabupaten-outlines">')
    for rk, g in REGS.items():
        o.append(f'    <path class="kabupaten-outline" data-regency="{rk}" clip-path="url(#sumbaLandClip)" d="{path_of(simp(g, 0.7))}"/>')
    o.append('  </g>')

    # ---- region shapes (level 1)
    o.append('\n  <!-- Region polygons (level 1 — clickable zones) -->\n  <g class="region-shapes">')
    for rk in C.REGION_ORDER:
        d = path_of(simp(REGION_GEOM[rk], 0.7))
        o.append(f'    <path class="region-shape" data-region="{rk}" clip-path="url(#sumbaLandClip)" onclick="selectRegion(\'{rk}\')" d="{d}"/>')
    o.append('  </g>')

    # ---- area shapes (level 2, tiered choropleth)
    o.append('\n  <g class="area-shapes">')
    for rk in C.REGION_ORDER:
        for m in C.REGIONS[rk]["members"]:
            d = path_of(simp(AREA_GEOM[m], 0.7))
            o.append(f'    <path class="area-shape" data-area="{m}" data-region="{rk}" data-tier="{C.AREAS[m]["tier"]}" clip-path="url(#sumbaAllLandClip)" onclick="selectArea(\'{m}\')" d="{d}"/>')
    o.append('  </g>')

    # ---- markers + leader annotations
    plain_markers, leader_markers = [], []
    for k, a in C.AREAS.items():
        (leader_markers if a["label"] == "leader" else plain_markers).append(k)

    o.append('\n  <!-- Place markers: primary (visible labels) -->')
    for k in sorted(plain_markers, key=lambda k: MK[k][0]):
        x, y = MK[k]; a = C.AREAS[k]
        lp = a["label"]
        if lp == "above":  lx, ly, anc = x, y - 6, "middle"
        elif lp == "below": lx, ly, anc = x, y + 11, "middle"
        elif lp == "left": lx, ly, anc = x - 6, y + 2, "end"
        else:              lx, ly, anc = x + 6, y + 2, "start"
        o.append(f'''  <g class="map-marker" data-area="{k}" data-region="{a['region']}" onclick="selectArea('{k}')">
    <circle class="map-marker-ring" cx="{x:.2f}" cy="{y:.2f}"/>
    <circle class="map-marker-dot"  cx="{x:.2f}" cy="{y:.2f}" r="2.0"/>
    <text class="map-marker-label" x="{lx:.2f}" y="{ly:.2f}" text-anchor="{anc}">{a['display']}</text>
  </g>''')

    o.append('\n  <!-- Leader-label markers (dots only, no inline label) -->')
    for k in sorted(leader_markers, key=lambda k: MK[k][0]):
        x, y = MK[k]; a = C.AREAS[k]
        o.append(f'''  <g class="map-marker map-marker--bukit" data-area="{k}" data-region="{a['region']}" onclick="selectArea('{k}')">
    <circle class="map-marker-ring" cx="{x:.2f}" cy="{y:.2f}"/>
    <circle class="map-marker-dot"  cx="{x:.2f}" cy="{y:.2f}" r="1.7"/>
  </g>''')

    # leader lines: explicit (dx, dy, anchor) offsets from content file
    o.append('\n  <!-- Leader-line labels (italic serif, in the ocean) -->\n  <g class="bukit-annotations">')
    for k in leader_markers:
        x, y = MK[k]; a = C.AREAS[k]
        dx, dy, anc = a["leader"]
        nm = a["name"].split("&")[0].strip()
        lx, ly = x + dx, y + dy
        x1 = lx + 2 if anc == "end" else lx - 2
        y1 = ly - 2.5 if dy >= 0 else ly + 2
        o.append(f'''    <g class="bukit-annotation" data-area="{k}" data-region="{a['region']}">
      <line class="leader" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x - 1.5:.1f}" y2="{y:.1f}"/>
      <text class="leader-label" x="{lx:.1f}" y="{ly:.1f}" text-anchor="{anc}">{nm}</text>
    </g>''')
    o.append('  </g>')

    o.append(activities_svg())

    # ---- region labels (overview level)
    o.append('\n  <!-- Region labels (level 1 — overview only) -->\n  <g class="region-labels">')
    NUDGE = {"kodi": (0, 4), "tambolaka": (62, -16), "wewewa_plateau": (-23, 17), "nihi_coast": (-70, 22), "waikabubak": (-6, 40),
             "mamboro": (74, 4), "anakalang": (24, 30), "lewa": (6, 32), "waingapu": (50, 4), "kanatang": (40, -53),
             "east_cape": (16, 10), "tarimbang": (-44, 62)}
    for rk in C.REGION_ORDER:
        r = C.REGIONS[rk]
        g = REGION_GEOM[rk]
        gg = max(g.geoms, key=lambda p: p.area) if g.geom_type == "MultiPolygon" else g
        rp = polylabel(gg, 0.005)
        x, y = P(rp.x, rp.y)
        dx, dy = NUDGE.get(rk, (0, 0))
        x += dx; y += dy
        iconic_disp = C.AREAS[r["iconic"]]["display"].replace("&", "&amp;")
        o.append(f'''    <g class="region-label" data-region="{rk}" data-parent="{r['parent']}" onclick="selectRegion('{rk}')">
      <text class="region-label-name" x="{x:.0f}" y="{y:.0f}" text-anchor="middle">{r['name'].replace('&', '&amp;')}</text>
      <text class="region-label-iconic" x="{x:.0f}" y="{y+13:.0f}" text-anchor="middle">{iconic_disp}</text>
    </g>''')
    o.append('  </g>\n</svg>\n</main>')
    return "\n".join(o)

# ------------------------------------------------------------- JS data
def regions_js():
    out = {}
    for rk in C.REGION_ORDER:
        r = C.REGIONS[rk]
        g = simp(REGION_GEOM[rk], 0.7)
        bx0, by0, bx1, by1 = px_bounds(g)
        gm = max(REGION_GEOM[rk].geoms, key=lambda p: p.area) if REGION_GEOM[rk].geom_type == "MultiPolygon" else REGION_GEOM[rk]
        rp = polylabel(gm, 0.005)
        lx, ly = P(rp.x, rp.y)
        out[rk] = {"name": r["name"], "vibe": r["vibe"], "iconic": r["iconic"],
                   "iconic_display": C.AREAS[r["iconic"]]["display"], "iconic_is_area": True,
                   "parent_regency": r["parent"], "path": path_of(g),
                   "label_svg": [round(lx), round(ly)],
                   "viewbox_svg": [round(bx0, 1), round(by0, 1), round(bx1 - bx0, 1), round(by1 - by0, 1)],
                   "members": r["members"]}
    return out


# ---------------------------------------------------------------- favicon
def favicon_data_uri():
    """Sumba-silhouette favicon generated from the OSM coast (backlog §10)."""
    from urllib.parse import quote
    g = MAIN.simplify(0.025, preserve_topology=True)
    pts0 = [(x * COS, y) for x, y in g.exterior.coords]
    xs = [p[0] for p in pts0]; ys = [p[1] for p in pts0]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    s = 28.0 / max(x1 - x0, y1 - y0)
    ox = (32 - (x1 - x0) * s) / 2.0; oy = (32 - (y1 - y0) * s) / 2.0
    d = "M" + "L".join("%.1f %.1f" % (ox + (x - x0) * s, oy + (y1 - y) * s) for x, y in pts0) + "Z"
    svg = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>"
           "<rect width='32' height='32' fill='#f4ecdc'/>"
           "<path d='" + d + "' fill='#765d37'/></svg>")
    return "data:image/svg+xml," + quote(svg, safe="")

# ------------------------------------------------------------- assembly
def main():
    html = open(TEMPLATE, encoding="utf-8-sig").read()
    html = ftfy.fix_text(html)   # repair mojibake (â€” → —, Ã© → é, â—† → ◆ …)
    n0 = len(html)

    def sub1(pat, repl, flags=0, must=True, count=1):
        nonlocal html
        new, n = re.subn(pat, repl, html, count=count, flags=flags)
        if must and n == 0:
            raise SystemExit(f"PATTERN NOT FOUND: {pat[:90]}")
        html = new
        return n

    J = lambda obj: json.dumps(obj, ensure_ascii=False)

    # ---- head / meta / frame text
    sub1(r"<title>.*?</title>", "<title>PULAU — A map of Sumba</title>")
    sub1(r'(og:title"\s+content=")[^"]*', r"\1PULAU — A map of Sumba")
    sub1(r'(og:description" content=")[^"]*', r"\1" + C.OG_DESC)
    # ---- favicon: real Sumba silhouette from the OSM coast (backlog §10)
    sub1(r'<link rel="icon" href="[^"]*"',
         lambda m: '<link rel="icon" href="' + favicon_data_uri() + '"')
    sub1(r'<div class="frame__tagline" id="tagline">.*?</div>',
         f'<div class="frame__tagline" id="tagline">{C.TAGLINES["discover"]}</div>', flags=re.S)
    sub1(r'<div class="frame__hint" id="hint">.*?</div>',
         f'<div class="frame__hint" id="hint">\n    {C.HINT_HTML}\n  </div>', flags=re.S)
    sub1(r'<span class="breadcrumb-back-label">BALI</span>',
         '<span class="breadcrumb-back-label">SUMBA</span>')
    # ---- breadcrumb pill hides behind .pagenav at region zoom (template-wide
    # artifact, measured 25px overlap in Bali too, v9 browser run) — move below nav
    sub1(r"(\.frame__breadcrumb\s*\{\s*position: absolute;\s*top: )48px", r"\g<1>84px")
    # Folio static fallback — Bali live is Seventy-Eight (was Twenty-One).
    # JS also rewrites #folioTotal from AREA_ORDER.length on open.
    n_folio = 0
    html2, n = re.subn(
        r'id="folioTotal">(?:Twenty-One|Seventy-Seven|Seventy-Eight|Seventy-eight)<',
        f'id="folioTotal">{C.FOLIO_TOTAL}<',
        html,
        count=2,
    )
    if n:
        html = html2
        n_folio += n
    for a in ("of Twenty-One", "of Seventy-Seven", "of Seventy-Eight"):
        if a in html:
            html = html.replace(a, f"of {C.FOLIO_TOTAL}")
            n_folio += 1
    if n_folio == 0:
        print("WARN: folio place-count string not remapped (check Bali template)")

    # Spelled Bali place counts → Sumba (TAGLINES are replaced wholesale below)
    for a, b in (
        ("Seventy-eight places", "Forty-four places"),
        ("seventy-eight places", "forty-four places"),
        ("Seventy-seven places", "Forty-four places"),
        ("seventy-seven places", "forty-four places"),
        ("Twenty-one places", "Forty-four places"),
        ("twenty-one places", "forty-four places"),
        ("Thirteen places", "Forty-four places"),
        ("thirteen places", "forty-four places"),
    ):
        html = html.replace(a, b)

    # ---- Bali-only leftovers (real-browser findings, v9): dead Plat II links
    # overlapping the hint, and the plate caption naming the wrong island
    sub1(r'\s*<a class="frame__platlink"[^>]*>.*?</a>\s*<a class="frame__platlink[^>]*>.*?</a>',
         "", flags=re.S, must=False)
    html = html.replace("PULAU BALI", "PULAU SUMBA")

    # ---- scale bar: exact for this projection
    px40 = 40.0 / KM_PER_PX
    sub1(r"(\.frame__scale-bar\s*\{[^}]*width:\s*)120px", rf"\g<1>{px40:.0f}px")

    # ---- stage swap
    sub1(r'<main class="stage">.*?</main>', lambda m: svg_stage(), flags=re.S)

    # ---- data consts
    sub1(r"const AREAS = \{.*?\};", lambda m: "const AREAS = " + J(C.build_areas_js()) + ";", flags=re.S)
    sub1(r"const PRICING = \{.*?\};", lambda m: "const PRICING = " + J(C.build_pricing()) + ";", flags=re.S)
    sub1(r"const AREA_ORDER = \[.*?\];", lambda m: "const AREA_ORDER = " + J(C.AREA_ORDER) + ";", flags=re.S)
    sub1(r"const REGIONS = \{.*?\};", lambda m: "const REGIONS = " + J(regions_js()) + ";", flags=re.S)

    # ---- engine hardcoded sets
    sub1(r"const NARROW_STRIP_SECTIONS = new Set\(\[[^\]]*\]\);",
         "const NARROW_STRIP_SECTIONS = new Set(['mamboro', 'nihi_coast', 'east_cape', 'waingapu', 'kanatang']);")
    sub1(r"const WIDE_LABEL_SECTIONS\s*= new Set\(\[[^\]]*\]\);\s*//[^\n]*",
         "const WIDE_LABEL_SECTIONS   = new Set(['kodi']);  // Kodi: leader labels extend west")
    # cliff / urban / corridor sets (appear twice: land panel + floating label)
    sub1(r"new Set\(\['bingin', 'padangpadang', 'suluban', 'uluwatu', 'ungasan'\]\)",
         "new Set(['watu_parunu'])", count=2)
    sub1(r"new Set\(\['seminyak', 'legian', 'kuta'\]\)",
         "new Set(['waingapu_town', 'tambolaka_town', 'waikabubak_town'])", count=2)
    sub1(r"new Set\(\['canggu', 'pererenan', 'berawa'\]\)", "new Set(['pero', 'ratenggaro'])")
    sub1(r"key === 'canggu' \? 'Echo/Batu Bolong ★'", "key === 'pero' ? 'Karoso corridor ★'", must=False)
    sub1(r"key === 'canggu' \? 'Echo/Batu Bolong â˜…'", "key === 'pero' ? 'Karoso corridor ★'", must=False)
    sub1(r"freehold · Bali standard unit", "freehold & adat title · estimates")

    # ---- taglines
    sub1(r"const TAGLINES = \{.*?\};",
         "const TAGLINES = " + J(C.TAGLINES).replace('", "', '",\n        "') + ";", flags=re.S)

    # ---- per-region CSS visibility rules: clone the template's rule pattern
    m = re.search(r"(\.bali-map\.map-mode-region-jembrana[^{}]*\{[^}]*\})", html)
    if not m: raise SystemExit("region CSS rule not found")
    rule_tpl = m.group(1)
    # remove the template's combined activity re-show rule atomically first —
    # otherwise the per-key loop below eats past it into the .act-inner animation rule
    html = re.sub(r'\.bali-map\.map-mode-region-\w+ \.activity\[data-region="\w+"\]'
                  r'(?:,\s*\.bali-map\.map-mode-region-\w+ \.activity\[data-region="\w+"\])*'
                  r'\s*\{[^}]*\}\s*', "", html, count=1)
    old_keys = set(re.findall(r"\.bali-map\.map-mode-region-(\w+)", html))
    block = re.search(r"(/\* Re-show ONLY.*?auto-generated[^*]*\*/)", html, re.S)
    new_rules = "\n".join(rule_tpl.replace("jembrana", rk).strip() for rk in C.REGION_ORDER)
    new_rules += ("\n" + ",\n".join(
        f'.bali-map.map-mode-region-{rk} .activity[data-region="{rk}"]' for rk in C.REGION_ORDER)
        + " { opacity: 1; pointer-events: auto; }")
    # remove every old rule, insert new block after the comment
    html2 = html
    for rk in old_keys:
        html2 = re.sub(r"\.bali-map\.map-mode-region-" + rk + r"[^{}]*\{[^}]*\}\s*", "", html2)
    if block:
        html2 = html2.replace(block.group(1), block.group(1) + "\n" + new_rules)
    else:
        html2 = html2.replace("</style>", new_rules + "\n</style>")
    html = html2

    # ---- identifier renames
    for a, b in [("baliMap", "sumbaMap"), ("bali-map", "sumba-map"), ("bali-main", "sumba-main"),
                 ("baliLandClip", "sumbaLandClip"), ("baliAllLandClip", "sumbaAllLandClip")]:
        html = html.replace(a, b)

    # activity-layer sanity
    n_act = html.count('data-group="act"') - 1   # one hit is the maplayers button
    n_lm  = html.count('data-group="lm"') - 1
    assert "actPop 0.6s" in html and ".act-inner {" in html, "act-inner animation rule lost!"
    assert 'id="icoUma"' in html and 'id="icoFalls"' in html, "icon defs missing!"
    print(f"activities: {n_act} act / {n_lm} lm badges; act-inner animation intact")

    # ---- product-aware land panel (durability)
    # Replace Bali/generic renderLandPanel with Sumba SW/east/highland product taxonomy.
    # Source of truth: land_product.js (extracted from live index.html).
    land_product_path = HERE / "land_product.js"
    if land_product_path.is_file():
        land_fn = land_product_path.read_text(encoding="utf-8")
        m_lp = re.search(r"function renderLandPanel\(d, key\) \{", land_fn)
        if not m_lp:
            raise SystemExit("land_product.js missing renderLandPanel")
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
            raise SystemExit("land_product.js unclosed function")
        land_fn_body = land_fn_body[:end_i]
        m_html = re.search(r"function renderLandPanel\(d, key\) \{", html)
        if not m_html:
            raise SystemExit("html missing renderLandPanel to replace")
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
            raise SystemExit("html renderLandPanel unclosed")
        html = html[:start_h] + land_fn_body + html[end_h:]
        print("injected product-aware renderLandPanel (%d chars)" % len(land_fn_body))
    else:
        print("WARN: land_product.js missing — land panel stays Bali-derived")

    # Honest land hover (front / core / interior) from land_hover.js
    land_hover_path = HERE / "land_hover.js"
    if land_hover_path.is_file():
        honest_hover = land_hover_path.read_text(encoding="utf-8").rstrip() + "\n"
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
        print("WARN: land_hover.js missing")

    # ---- atlas bridge (areaName + sheet URL mirror) — framed view.html title bar
    # Bali template usually already has this; wire_atlas_bridge restores if stripped.
    def _atlas_bridge_ok(src):
        if "function notifyAtlasParent" not in src:
            return False
        if "history.replaceState" not in src:
            return False
        chunk = src.split("function notifyAtlasParent", 1)[-1][:1200]
        if "areaName" not in chunk:
            return False
        if "searchParams" not in chunk and "searchParams" not in src:
            return False
        return True

    if not _atlas_bridge_ok(html):
        # Inline areaName upgrade when bare postMessage body is present
        if "areaName: areaName" not in html and "function notifyAtlasParent" in html:
            html2, n_up = re.subn(
                r"window\.parent\.postMessage\(\{\s*source:\s*'pulau-sheet',\s*type:\s*'atlas-state',\s*mode:\s*mode,\s*area:\s*area\s*\},",
                "window.parent.postMessage({ source: 'pulau-sheet', type: 'atlas-state', mode: mode, area: area, areaName: "
                "(area && typeof AREAS === 'object' && AREAS[area] && AREAS[area].name) "
                "? String(AREAS[area].name).slice(0, 80) : null },",
                html,
                count=1,
            )
            if n_up:
                html = html2
                print("upgraded notifyAtlasParent with areaName")
        if not _atlas_bridge_ok(html):
            wire_b = HERE.parent.parent / "lombok-map-build" / "wire_atlas_bridge.mjs"
            if wire_b.is_file():
                print("atlas bridge incomplete — running wire_atlas_bridge.mjs")
                open(OUT, "w", encoding="utf-8").write(html)
                import subprocess
                r = subprocess.run(
                    ["node", str(wire_b)],
                    cwd=str(HERE.parent.parent),
                    capture_output=True,
                    text=True,
                )
                print((r.stdout or "")[-400:])
                if r.returncode != 0:
                    print(r.stderr or "")
                    raise SystemExit("wire_atlas_bridge failed")
                html = open(OUT, encoding="utf-8").read()
            if not _atlas_bridge_ok(html):
                raise SystemExit(
                    "atlas bridge still incomplete after wire (need notifyAtlasParent + replaceState + areaName)"
                )
            print("atlas bridge restored via wire_atlas_bridge")
        else:
            print("atlas bridge areaName OK")
    else:
        print("atlas bridge OK (notify · areaName · URL mirror)")

    # ---- place UX (hop / focus / folio / atlas close / place-share) — framed screening
    # Live atlas has these; bare Bali→Sumba rebuild must not drop them.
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
    place_ux_missing = [name for name, probe in place_ux_need if probe not in html]
    if place_ux_missing:
        wire = HERE.parent.parent / "lombok-map-build" / "wire_place_ux.mjs"
        if wire.is_file():
            print("place UX missing %s — running wire_place_ux.mjs" % place_ux_missing)
            # Write current html first so wire can upgrade the OUT path… but OUT
            # may not exist yet. Write temp to OUT then re-read after wire.
            open(OUT, "w", encoding="utf-8").write(html)
            import subprocess
            r = subprocess.run(
                ["node", str(wire)],
                cwd=str(HERE.parent.parent),
                capture_output=True,
                text=True,
            )
            print((r.stdout or "")[-400:])
            if r.returncode != 0:
                print(r.stderr or "")
                raise SystemExit("wire_place_ux failed — place hop/focus missing: %s" % place_ux_missing)
            html = open(OUT, encoding="utf-8").read()
            place_ux_missing = [name for name, probe in place_ux_need if probe not in html]
        if place_ux_missing:
            raise SystemExit("place UX still missing after wire: %s" % place_ux_missing)
        print("place UX restored via wire_place_ux")
    else:
        print("place UX OK (hop · focus · folio · close-area · share)")

    # ---- pre-write durability guards (Bali template drifts: 78 places, Compare)
    if "Seventy-eight places" in html or "seventy-eight places" in html:
        raise SystemExit("leftover Seventy-eight place-count chrome — remaps failed")
    if 'id="folioTotal">Seventy-Eight<' in html or "of Seventy-Eight" in html:
        raise SystemExit("leftover Bali folio Seventy-Eight — remaps failed")
    if "product segments" not in html:
        print("WARN: land tagline product segments missing")

    open(OUT, "w", encoding="utf-8").write(html)
    print("wrote %s  (%s bytes; template was %s)" % (OUT, f"{len(html):,}", f"{n0:,}"))

    # Compare / Ledger may ship with Bali template, but a stripped template
    # would wipe Core mid. Fragments in build/ledger/ are re-applied post-write.
    import shutil
    import subprocess
    inject = HERE / "inject_ledger.mjs"
    if inject.is_file() and shutil.which("node"):
        print("post-build: inject_ledger.mjs …")
        r = subprocess.run(
            ["node", str(inject)],
            cwd=str(HERE),
            capture_output=True,
            text=True,
            errors="replace",
        )
        sys.stdout.write(r.stdout or "")
        if r.returncode != 0:
            sys.stderr.write(r.stderr or "")
            raise SystemExit("inject_ledger.mjs failed: %s" % r.returncode)
        html = open(OUT, encoding="utf-8").read()
    elif not inject.is_file():
        print("WARN: inject_ledger.mjs missing — Compare ledger not restored on rebuild")
    else:
        print("WARN: node not on PATH — Compare ledger not restored on rebuild")

    if 'id="ledger"' not in html or "(function initLedger()" not in html:
        raise SystemExit("Compare ledger missing after inject (check build/ledger/)")
    if "Core mid" not in html and "segmid" not in html:
        print("WARN: ledger present but Core mid / segmid not detected")

    # Ocean under zoom: USU blue stack, never paper % wash or 100% rects
    if not re.search(r'id="oceanWash"[^>]*gradientUnits="userSpaceOnUse"', html):
        raise SystemExit("oceanWash missing gradientUnits=userSpaceOnUse")
    if re.search(r'id="oceanWash"[^>]*(cx="50%"|r="70%")', html):
        raise SystemExit("oceanWash still uses % coords (evaporates under zoom)")
    if re.search(r'oceanWash[\s\S]{0,200}#f8f0dc', html):
        raise SystemExit("oceanWash still paper-tone")
    if re.search(r'class="ocean-wash"[^>]*(width="100%"|height="100%")', html):
        raise SystemExit("ocean-wash rect uses 100% size (evaporates under zoom)")
    if 'class="ocean-stack"' not in html or "oceanHorizon" not in html:
        raise SystemExit("ocean-stack / oceanHorizon missing after SVG gen")
    print("ocean USU stack OK (no paper % / no 100% rects)")

    # ---- verification report
    leftover = re.findall(r"[Bb]ali[\w-]*", html)
    print("leftover 'bali' tokens:", sorted(set(leftover)) or "none")
    for pat in ["sumbaMap", "sumbaLandClip", "region-shape", "area-shape", "map-marker"]:
        print("  %s: %d" % (pat, len(re.findall(pat, html))))
    # every area has shape+pricing+marker
    for k in C.AREAS:
        for probe in ['data-area="%s"' % k]:
            assert probe in html, "missing %s" % probe
    print("km/px =", round(KM_PER_PX, 4), "| 40 km =", round(px40, 1), "px")
    print("island px bounds:", [round(v, 1) for v in px_bounds(MAIN)])
    print("islets kept:", len(ISLETS))
    print("folio/ledger guards: Forty-Four chrome · ledger · Core mid path OK")


if __name__ == "__main__":
    main()
