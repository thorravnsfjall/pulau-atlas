# -*- coding: utf-8 -*-
"""Flat visual-check render of ../index.html -> reference_render_vN.png
Deterministic stand-in for a browser: real font sizes/letter-spacing from the
design, flat fills, everything visible (no animations/modes). Fraunces/Antonio
are not installed in the sandbox, so absolute text widths differ slightly from
the browser — use for gross label collisions only.
Usage: python3 render_flat.py [out.png]
"""
import re, sys
from pathlib import Path
import cairosvg

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "reference_render_v2.png"

FLAT_CSS = """
text{font-family:serif;}
.ocean-wash{fill:#eef0e2;}
.ocean-current{fill:none;stroke:#9db8c6;stroke-width:0.45;stroke-dasharray:1 7;opacity:0.4;}
.water-label{font-size:10px;font-style:italic;fill:#4e86a3;opacity:0.75;letter-spacing:1.8px;}
.land-wash{fill:#e6d4a5;}
.coastal-plain{fill:#eaddb5;opacity:0.5;}
.terrain-line{fill:none;stroke:#a08b5f;stroke-width:0.3;opacity:0.5;}
.highlands{fill:#b3ab77;opacity:0.35;}
.highlands-edge{fill:none;stroke:#8a815a;stroke-width:0.4;opacity:0.4;}
.reef-line{fill:none;stroke:#7faeaa;stroke-width:1.05;stroke-dasharray:2 5;opacity:0.34;}
.sumba-main{fill:#e2cf9c;stroke:#6b5636;stroke-width:0.95;}
.satellite-island{fill:#e2cf9c;stroke:#6b5636;stroke-width:0.7;}
.satellite-label{font-size:7px;font-style:italic;fill:#6a5f4e;}
.roads{opacity:0.62;}
.road{fill:none;stroke:#a75029;stroke-width:0.52;stroke-dasharray:2.4 1.8;}
.kabupaten-outline{fill:none;stroke:#8f774d;stroke-width:0.5;stroke-opacity:0.62;}
.region-shape{fill:none;stroke:#53442b;stroke-opacity:0.55;stroke-width:0.5;stroke-dasharray:2 1.5;}
.area-shape{fill:none;stroke:#53442b;stroke-opacity:0.28;stroke-width:0.34;}
.volcano-shadow{fill:#8a6a3c;}
.volcano-peak{fill:#f4ead0;stroke:#6b5636;stroke-width:0.5;}
.volcano-ridge{stroke:#6b5636;stroke-width:0.5;}
.volcano-label{font-size:7.5px;font-style:italic;fill:#2f4c3f;}
.volcano-elev{font-size:5.5px;fill:#8b8070;letter-spacing:0.66px;}
.map-marker-dot{fill:#b9532b;stroke:#faf4e4;stroke-width:0.9;}
.map-marker-ring{fill:none;stroke:#b9532b;stroke-width:0.8;opacity:0.5;r:4;}
.map-marker-label{font-family:sans-serif;font-size:5.5px;fill:#241f1b;letter-spacing:1.21px;}
.leader{stroke:#6a5f4e;stroke-width:0.4;opacity:0.8;}
.leader-label{font-size:7px;font-style:italic;fill:#4d453a;}
.region-label-name{font-size:11px;font-style:italic;fill:#241f1b;}
.region-label-iconic{font-family:monospace;font-size:6px;fill:#5a5144;letter-spacing:1.68px;opacity:0.8;}
"""

def main():
    h = open(HERE.parent / "index.html", encoding="utf-8").read()
    svg = re.search(r"<svg class=\"sumba-map[^>]*>.*?</svg>", h, re.S).group(0)
    # drop gradient/filter references (flat render), keep clip-paths
    svg = re.sub(r'\s?filter="url\(#[^"]+\)"', "", svg)
    svg = svg.replace("url(#islandGradient)", "#e2cf9c")
    svg = svg.replace(">", f"><style><![CDATA[{FLAT_CSS}]]></style>", 1)
    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(OUT),
                     output_width=1400, output_height=1000)
    print(f"wrote {OUT}")

if __name__ == "__main__":
    main()
