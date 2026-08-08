# -*- coding: utf-8 -*-
"""v16 full-map REAL-metrics sweep: advance widths + glyf-ink vertical boxes."""
import io, re
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
import os, sys
_FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
_NAMES = {"antonio": "antonio_400.ttf", "fraunces": "fraunces_i300_o11.ttf", "mono": "jbmono_400.ttf"}
def _font(k):
    fp = os.path.join(_FD, _NAMES[k])
    if not os.path.exists(fp):
        sys.exit(f"gate: missing {fp} — refetch: css2 static ttf (curl UA) for Antonio@400 & JetBrainsMono@400; Fraunces italic variable woff2 (Chrome UA) instanced to wght=300,opsz=11 (see IMPROVEMENTS.md §1)")
    return TTFont(fp)
FONTS = {k: _font(k) for k in _NAMES}
GS = {k: f.getGlyphSet() for k, f in FONTS.items()}
_bcache = {}
def gbounds(fk, ch):
    key = (fk, ch)
    if key not in _bcache:
        f = FONTS[fk]; g = f.getBestCmap().get(ord(ch))
        if g is None: _bcache[key] = (0,0,0,0)
        else:
            pen = BoundsPen(GS[fk]); GS[fk][g].draw(pen)
            _bcache[key] = pen.bounds or (0,0,0,0)
    return _bcache[key]
def measure(txt, fk, size, ls):
    f = FONTS[fk]; cm = f.getBestCmap(); upem = f["head"].unitsPerEm
    hm = f["hmtx"]
    adv = sum(hm[cm[ord(c)]][0] for c in txt if ord(c) in cm) * size/upem + ls*len(txt)
    ymax = max((gbounds(fk,c)[3] for c in txt), default=0) * size/upem
    ymin = min((gbounds(fk,c)[1] for c in txt), default=0) * size/upem
    return adv, ymax, max(0.0, -ymin)
SPEC = {"map-marker-label": ("antonio", 5.5, 5.5*0.22),
        "region-label-name": ("fraunces", 11, 0),
        "region-label-iconic": ("mono", 6, 6*0.28),
        "leader-label": ("fraunces", 7, 0),
        "water-label": ("fraunces", 10, 0),
        "volcano-label": ("fraunces", 7.5, 0),
        "volcano-elev": ("fraunces", 6, 0)}
html = io.open("../index.html", encoding="utf-8").read()
svg = re.search(r'<svg class="sumba-map.*?</svg>', html, re.S).group(0)
boxes = []
for m in re.finditer(r'<text class="([\w-]+)" x="([\d.-]+)" y="([\d.-]+)" text-anchor="(\w+)">([^<]*)</text>', svg):
    cls, x, y, anc, txt = m.group(1), float(m.group(2)), float(m.group(3)), m.group(4), m.group(5).replace("&amp;","&")
    if cls not in SPEC: continue
    fk, size, ls = SPEC[cls]
    w, up, dn = measure(txt, fk, size, ls)
    x0 = x - (w if anc=="end" else w/2 if anc=="middle" else 0)
    boxes.append((cls, txt, x0, y-up, x0+w, y+dn))
for m in re.finditer(r'<g class="activity" data-group="(\w+)" data-kind="\w+" data-region="\w+" transform="translate\(([\d.-]+) ([\d.-]+)\)"><title>([^<]+)</title>', svg):
    x, y = float(m.group(2)), float(m.group(3))
    boxes.append(("badge", m.group(4)[:24], x-6.2, y-6.2, x+6.2, y+6.2))
for m in re.finditer(r'data-area="(\w+)" data-region="\w+"[^>]*>\s*<circle class="map-marker-ring" cx="([\d.]+)" cy="([\d.]+)"[^/]*/>\s*<circle class="map-marker-dot"[^r]*r="([\d.]+)"', svg):
    x, y, r = float(m.group(2)), float(m.group(3)), float(m.group(4))
    boxes.append(("dot", m.group(1), x-r, y-r, x+r, y+r))
print(len(boxes), "boxes (real metrics)")
BAR = 1.5
# designed/own pairs to skip: same-position stacks
def own(a, b):
    if a[0]=="dot" or b[0]=="dot":
        t, d = (a, b) if b[0]=="dot" else (b, a)
        # a dot vs its own label/badge often intended; skip only if same area name root
        return False
    if {a[0], b[0]} == {"volcano-label", "volcano-elev"}: return True
    if {a[0], b[0]} == {"region-label-name", "region-label-iconic"}:
        return abs((a[2]+a[4])/2 - (b[2]+b[4])/2) < 2   # same stack
    return False
hits = []
for i in range(len(boxes)):
    for j in range(i+1, len(boxes)):
        a, b = boxes[i], boxes[j]
        gx = max(a[2], b[2]) - min(a[4], b[4])
        gy = max(a[3], b[3]) - min(a[5], b[5])
        if gx < BAR and gy < BAR and not own(a, b):
            hits.append((round(max(gx,gy),2), a[0], a[1][:22], b[0], b[1][:22], round(gx,2), round(gy,2)))
for h in sorted(hits):
    print("TIGHT max-gap %5.2f  [%s]'%s' x [%s]'%s' (gx %s, gy %s)" % h)
print("pairs under bar:", len(hits))
