#!/usr/bin/env python3
"""Render map states (overview + 3 region zooms) from index.html to PNG via cairosvg.
Usage: python3 render_states.py [path/to/index.html]   (default: ../../index.html)
Requires: pip install cairosvg --break-system-packages; Google fonts installed in ~/.fonts for accurate text metrics."""
import re, os, sys, cairosvg

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "index.html")
OUT = HERE

html = open(SRC, encoding="utf-8").read()

m = re.search(r'<svg class="gili-map[^"]*" id="giliMap".*?</svg>\n', html, re.S)
assert m, "stage svg not found"
svg_body = m.group(0)

cm = re.search(r'<style>(.*?)</style>', html, re.S)
css = cm.group(1)
root = re.search(r':root\s*{(.*?)}', css, re.S).group(1)
vars_ = dict(re.findall(r'--([\w-]+):\s*([^;]+);', root))
def subst(c):
    prev = None
    while prev != c:
        prev = c
        c = re.sub(r'var\(--([\w-]+)\)', lambda m: vars_.get(m.group(1), 'inherit').strip(), c)
    return c
css = subst(css)
def drop_at_blocks(c):
    out, i = [], 0
    while i < len(c):
        if c[i] == '@' and re.match(r'@(media|keyframes|font-face)', c[i:]):
            depth = 0; j = i
            while j < len(c):
                if c[j] == '{': depth += 1
                elif c[j] == '}':
                    depth -= 1
                    if depth == 0: break
                j += 1
            i = j + 1
        else:
            out.append(c[i]); i += 1
    return ''.join(out)
css = drop_at_blocks(css)

REGION_VB = {}
for key, vb in re.findall(r'"(\w+)":\s*{"name": "Gili[^"]*".*?"zoom_vb": \[([\d., \-]+)\]', html):
    REGION_VB[key] = [float(v) for v in vb.split(',')]

states = {"overview": ((0, 0, 700, 500), "gili-map map-mode-overview")}
for k, vb in REGION_VB.items():
    states[f"region_{k}"] = (tuple(vb), f"gili-map map-mode-region map-mode-region-{k}")

for name, (vb, cls) in states.items():
    x, y, w, h = vb
    s = svg_body
    s = re.sub(r'class="gili-map[^"]*"', f'class="{cls}"', s, count=1)
    s = re.sub(r'viewBox="[^"]*"', f'viewBox="{x:.2f} {y:.2f} {w:.2f} {h:.2f}"', s, count=1)
    inject = (f'<style>{css}</style>'
              f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{vars_["paper"].strip()}"/>')
    s = re.sub(r'(<svg[^>]*>)', r'\1' + inject.replace('\\', '\\\\'), s, count=1)
    out = f"{OUT}/state_{name}.png"
    cairosvg.svg2png(bytestring=s.encode(), write_to=out,
                     output_width=1600, output_height=int(1600 * h / w))
    print(name, "->", out)
