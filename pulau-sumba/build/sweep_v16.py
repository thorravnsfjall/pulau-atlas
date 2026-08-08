# -*- coding: utf-8 -*-
"""v16 fallback-metric text+badge collision sweep (transform-stack aware)."""
import io, re, sys

def boxes(html):
    svg = re.search(r'<svg class="sumba-map.*?</svg>', html, re.S).group(0)
    out = []
    # texts with absolute x/y (no group transforms on text layers in this map)
    for m in re.finditer(r'<text class="([\w-]+)" x="([\d.-]+)" y="([\d.-]+)" text-anchor="(\w+)">([^<]*)</text>', svg):
        cls, x, y, anc, txt = m.group(1), float(m.group(2)), float(m.group(3)), m.group(4), m.group(5)
        txt = re.sub(r"&amp;", "&", txt)
        n = len(txt)
        spec = {
          "map-marker-label":    (5.5*0.50+1.21, 4.0, 0.0),
          "region-label-name":   (11*0.50,       8.3, 2.2),
          "region-label-iconic": (6*0.60+1.68,   4.4, 0.0),
          "leader-label":        (7*0.50,        5.3, 1.4),
          "water-label":         (10*0.50,       7.5, 2.0),
          "volcano-label":       (7.5*0.50,      5.6, 1.5),
          "volcano-elev":        (6*0.50,        4.5, 1.2),
        }.get(cls)
        if not spec: continue
        w = spec[0]*n
        x0 = x - (w if anc=="end" else w/2 if anc=="middle" else 0)
        out.append((cls, txt, x0, y-spec[1], x0+w, y+spec[2]))
    for m in re.finditer(r'<g class="activity" data-group="\w+" data-kind="(\w+)" data-region="\w+" transform="translate\(([\d.-]+) ([\d.-]+)\)"><title>([^<]+)</title>', svg):
        x, y = float(m.group(2)), float(m.group(3))
        out.append(("badge", m.group(1)+":"+m.group(4)[:26], x-6.2, y-6.2, x+6.2, y+6.2))
    return out

def sweep(bx, min_ovl=0.0):
    hits = []
    for i in range(len(bx)):
        for j in range(i+1, len(bx)):
            a, b = bx[i], bx[j]
            ox = min(a[4], b[4]) - max(a[2], b[2])
            oy = min(a[5], b[5]) - max(a[3], b[3])
            if ox > min_ovl and oy > min_ovl:
                hits.append((round(min(ox,oy),2), a[0], a[1], b[0], b[1]))
    return hits

if __name__ == "__main__":
    html = io.open("../index.html", encoding="utf-8").read()
    bx = boxes(html)
    print(len(bx), "boxes")
    for h in sorted(sweep(bx), reverse=True):
        print("OVERLAP %.2f px: [%s]'%s'  x  [%s]'%s'" % h)
