#!/usr/bin/env python3
"""Seam test: harvester.html write paths <-> normalize.py readers.

The pipeline selftests exercise hand-written fixtures *shaped like* harvester
output; this test removes the shared-assumption risk by extracting the
harvester's OWN save expressions from its live bytes, executing them in node
with synthetic features, and feeding the node-written files to normalize.py's
readers. If either side drifts (envelope key rename, extension change, dropped
outSR/srsName, changed spatialReference stamp), this fails loudly.

Zero geometry implications: synthetic inputs only, reader-level assertions only.

Usage: python3 test_seam.py [path/to/harvester.html] [dir/containing/normalize.py]
Defaults: ../harvester.html relative to this file; normalize.py from this dir.
NB: if the OneDrive mount serves harvester.html stale/truncated, point arg 1 at
a Windows-Read-verified staged copy (established project convention).
Requires node on PATH (same gate as the project's node --check convention).
"""
import json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
results = []
def check(name, ok, note=""):
    results.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (("  " + note) if (note and not ok) else ""))

def main():
    harv = sys.argv[1] if len(sys.argv) > 1 else os.path.normpath(os.path.join(HERE, "..", "harvester.html"))
    ndir = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else HERE
    sys.path.insert(0, ndir)
    import normalize
    if not shutil.which("node"):
        print("ABORT: node not on PATH (required to execute harvester expressions)")
        return 1
    if not os.path.exists(harv):
        print(f"ABORT: harvester not found at {harv}")
        return 1
    html = open(harv, encoding="utf-8").read()
    lines = html.splitlines()

    # --- S1-S3: ArcGIS requests pin EPSG:4326 output ---
    m = re.search(r"/query\?where=1%3D1&outFields=\*&outSR=(\d+)&resultOffset=", html)
    check("arcgis paging query declares outSR", bool(m))
    page_sr = m.group(1) if m else None
    check("arcgis paging outSR is 4326", page_sr == "4326", f"(got {page_sr})")
    check("arcgis geojson probe pins outSR=4326 too",
          "outSR=4326&f=geojson&resultRecordCount=1" in html)

    # --- S4-S6: esriJSON envelope literal ---
    env_lines = [l for l in lines if "_format:'esriJSON'" in l]
    check("exactly one esriJSON envelope writer", len(env_lines) == 1, f"(got {len(env_lines)})")
    env_expr = ""
    if env_lines:
        env_expr = env_lines[0].strip()
        if env_expr.startswith(": "):
            env_expr = env_expr[2:]
        env_expr = env_expr.rstrip(";")
    check("envelope wires paged feats + layer url",
          "features:feats" in env_expr and "_layerUrl:layerUrl" in env_expr)
    msr = re.search(r"spatialReference:\{\s*wkid:(\d+)\s*\}", env_expr)
    check("envelope wkid stamp == requested outSR (no silent CRS lie)",
          bool(msr) and msr.group(1) == page_sr,
          f"(stamp {msr.group(1) if msr else None} vs outSR {page_sr})")

    # --- S7-S9: extensions land on normalize-routable suffixes ---
    mext = re.search(r"const ext = fmt === 'geojson' \? '([^']+)' : '([^']+)';", html)
    check("extension switch found", bool(mext))
    ext_geo, ext_esri = (mext.group(1), mext.group(2)) if mext else ("", "")
    check("esri drops saved *.esri.json (kept on .json route)",
          ext_esri == ".esri.json" and ext_esri.endswith(".json"), f"(got {ext_esri!r})")
    check("geojson drops saved *.geojson", ext_geo == ".geojson", f"(got {ext_geo!r})")

    # --- S10: FeatureCollection wrapper in BOTH geojson writers (arcgis + wfs) ---
    fc_expr = "JSON.stringify({ type:'FeatureCollection', features:feats })"
    n_fc = html.count(fc_expr)
    check("FeatureCollection wrapper in both geojson writers", n_fc == 2, f"(got {n_fc})")

    # --- S11-S13: WFS requests pin 4326 + json; saves .geojson ---
    check("both WFS versions request srsName=EPSG:4326", html.count("srsName=EPSG:4326") == 2,
          f"(got {html.count('srsName=EPSG:4326')})")
    check("both WFS versions request json output", html.count("outputFormat=application/json") == 2)
    check("wfs saves .geojson",
          re.search(r"sanitize\(typeName\) \+ '__' \+ today\(\) \+ '\.geojson';", html) is not None)

    # --- S14-S15: non-data writers keep non-drop names ---
    check("wms raster note writes .note.txt only (never traced vectors)",
          "'wms__' + host + '__' + today() + '.note.txt'" in html)
    check("manifest named _manifest__*.json (normalize guard target)",
          re.search(r"'_manifest__' \+ portal \+ '__' \+ today\(\) \+ '\.json'", html) is not None)

    # --- S16+: execute the harvester's own expressions in node, feed normalize ---
    tmp = tempfile.mkdtemp(prefix="plat2_seam_")
    try:
        def sq(x0, y0, d, ccw=False):
            r = [[x0, y0], [x0, y0 + d], [x0 + d, y0 + d], [x0 + d, y0], [x0, y0]]
            return r[::-1] if ccw else r
        esri_feats = [
            {"attributes": {"ZONA": "Zona Pariwisata", "DESA": "Pecatu",
                            "KET": "Perumahan Kepadatan Tinggi — uji unicode"},
             "geometry": {"rings": [sq(115.15, -8.82, 0.002), sq(115.1504, -8.8196, 0.0004, ccw=True)]}},
            {"attributes": {"ZONA": "Permukiman"},
             "geometry": {"paths": [[[115.15, -8.82], [115.16, -8.82]]]}},
            {"attributes": None, "geometry": {"x": 115.2, "y": -8.7}},
        ]
        geo_feats = [{"type": "Feature", "properties": {"ZONA": "Permukiman"},
                      "geometry": {"type": "Polygon", "coordinates": [sq(115.3, -8.6, 0.002)]}}]
        js = (
            "const fs = require('fs');\n"
            "const layerUrl = 'https://seamtest.invalid/arcgis/rest/services/RDTR/MapServer/7';\n"
            "let feats = " + json.dumps(esri_feats) + ";\n"
            "const bodyEsri = " + (env_expr or "''") + ";\n"
            "fs.writeFileSync(process.argv[2], bodyEsri);\n"
            "feats = " + json.dumps(geo_feats) + ";\n"
            "const bodyGeo = " + fc_expr + ";\n"
            "fs.writeFileSync(process.argv[3], bodyGeo);\n"
        )
        jsp = os.path.join(tmp, "seam_env.js")
        with open(jsp, "w", encoding="utf-8") as f:
            f.write(js)
        p_esri = os.path.join(tmp, "seamtest__pola_ruang__2026-07-11" + (ext_esri or ".esri.json"))
        p_geo = os.path.join(tmp, "seamtest__pola_ruang__2026-07-11" + (ext_geo or ".geojson"))
        r = subprocess.run(["node", jsp, p_esri, p_geo], capture_output=True, text=True)
        check("node executed harvester envelope expressions", r.returncode == 0, r.stderr[:300])

        env = json.load(open(p_esri, encoding="utf-8"))
        check("node-written envelope detected as esriJSON", normalize.looks_esrijson(env) is True)
        feats, crs, fmt = normalize.load_drop(p_esri)
        check("load_drop: fmt esrijson + CRS EPSG:4326", fmt == "esrijson" and crs == "EPSG:4326",
              f"(got {fmt}, {crs})")
        check("all synthetic features converted", len(feats) == 3, f"(got {len(feats)})")
        if len(feats) == 3:
            f1, f2, f3 = feats
            check("attributes -> properties, unicode intact",
                  f1["properties"].get("DESA") == "Pecatu"
                  and "—" in f1["properties"].get("KET", ""))
            g1 = f1["geometry"]
            check("CW outer + CCW hole -> Polygon w/ 2 rings",
                  bool(g1) and g1["type"] == "Polygon" and len(g1["coordinates"]) == 2)
            check("paths -> LineString (sidecar-bound)",
                  bool(f2["geometry"]) and f2["geometry"]["type"] == "LineString")
            check("null attributes -> {} properties; point survives",
                  f3["properties"] == {} and bool(f3["geometry"]) and f3["geometry"]["type"] == "Point")
        gfeats, gcrs, gfmt = normalize.load_drop(p_geo)
        check("geojson-mode save loads as geojson", gfmt == "geojson" and len(gfeats) == 1,
              f"(got {gfmt}, {len(gfeats)})")

        pman = os.path.join(tmp, "_manifest__seamtest__2026-07-11.json")
        with open(pman, "w", encoding="utf-8") as f:
            json.dump({"tool": "harvester v1", "retrieved": "2026-07-11",
                       "pulls": [{"portal": "seamtest", "layer": "pola_ruang", "format": "esrijson"}]}, f)
        try:
            normalize.load_drop(pman)
            rejected = False
        except SystemExit:
            rejected = True
        check("_manifest__*.json rejected by load_drop (fail loud)", rejected)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    fails = [n for n, ok in results if not ok]
    print(f"\nseam: {len(results) - len(fails)}/{len(results)} passed")
    if fails:
        print("FAILED: " + "; ".join(fails))
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())
