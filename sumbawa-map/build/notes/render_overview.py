#!/usr/bin/env python3
"""Render the built map's overview state to PNG for visual QA (run from sumbawa-map/)."""
import re, cairosvg
h = open('index.html', encoding='utf-8').read()
svg = re.search(r'(<svg class="bali-map[^>]*>.*?</svg>)\n</main>', h, re.S).group(1)
style = """<style>.ocean-wash{fill:url(#oceanWash)}.water-label{font:italic 9px Georgia;fill:#7d94a5;letter-spacing:2px}
.hint-land{fill:#e7dcc0;stroke:#c9b789;stroke-width:.5;opacity:.8}.hint-land-label{font:6.5px Georgia;fill:#a89578;letter-spacing:2px}
.land-wash{fill:url(#islandGradient)}.coastal-plain{fill:#f2e7c8;opacity:.55}.terrain-line{fill:none;stroke:#a3906a;stroke-width:.35;opacity:.5}
.highlands{fill:url(#highlandGradient)}.highlands-edge{fill:none;stroke:#7d8a5c;stroke-width:.3;opacity:.35}
.reef-line{fill:none;stroke:#9db8c7;stroke-width:.5;stroke-dasharray:2 3;opacity:.7}
.bali-main{fill:none;stroke:#765d37;stroke-width:1.3}.satellite-island{fill:#ecdfbc;stroke:#765d37;stroke-width:.8}
.satellite-label{font:italic 6px Georgia;fill:#8a7a60;letter-spacing:1px}
.roads .road{fill:none;stroke:#8a744e;stroke-width:.45;stroke-dasharray:.2 2.2;opacity:.7}
.volcano-peak{fill:#e8dcc0;stroke:#6b5f4f;stroke-width:.5}.volcano-shadow{fill:#6b5f4f;opacity:.18}.volcano-ridge{stroke:#6b5f4f;stroke-width:.35}
.volcano-label{font:italic 5.5px Georgia;fill:#5c5040}.volcano-elev{font:4px Georgia;fill:#8a7a60}
.kabupaten-outline{fill:none;stroke:#907b52;stroke-width:.55;stroke-dasharray:3 2;opacity:.85}
.region-shape{fill:#d8cc9b;fill-opacity:.25;stroke:none}.area-shape{display:none}.map-marker{display:none}
.ocean-current{fill:none;stroke:#b9c9bd;stroke-width:.7;stroke-dasharray:1 7;opacity:.8}
.region-label-name{font:italic 11px Georgia;fill:#3d3428}.region-label-iconic{font:600 5px Arial;fill:#8a744e;letter-spacing:1.5px}</style>"""
svg = svg.replace('<defs>', style + '<defs>', 1)
cairosvg.svg2png(bytestring=svg.encode(), write_to=__import__('os').environ.get('QA_OUT','/tmp/overview_qa.png'),
                 output_width=1600, output_height=1143, background_color='#f4ecdc')
print('wrote', __import__('os').environ.get('QA_OUT','/tmp/overview_qa.png'))
