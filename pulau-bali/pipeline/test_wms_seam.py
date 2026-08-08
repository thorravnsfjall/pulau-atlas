#!/usr/bin/env python3
"""Plat II seam test: wms_overlays.json (registry contract v1) -> plat2.html WMS-PURE consumers.

Companion to test_seam.py (harvester->normalize). This pins the OTHER shared-assumption
seam: pipeline/wms_overlays.py EMITS the overlay registry, plat2.html's WMS-PURE block
CONSUMES it. Each side has its own suite (wms_overlays --selftest 14/14, viewer harness
58/58); neither proves the handshake. Here the real emitter runs on harvester-shaped
synthetic notes and the resulting registry is fed VERBATIM (zero adaptation) to the real
viewer functions extracted from true plat2.html bytes under node.

Third leg (note-origin seam, 2026-07-11): the hand-written NOTES below imitate the
harvester's note grammar - itself a shared assumption. So this test ALSO extracts
classifyPasted + saveWmsNote (+ sanitize/today + the drop-fname expression) from the
harvester's OWN live bytes, node-executes them to write the notes the harvester would
actually write, runs the real emitter on those, and pushes the resulting registry
through the real viewer fns - the full harvester -> emitter -> viewer chain. If the
note grammar, filename scheme, host semantics, or classifier concordance drift on
either side, this fails loudly. Zero geometry implications: URLs and notes only.

plat2.html source of truth (the OneDrive mount serves it stale/truncated for long
stretches - see ZONING-PROGRESS.md):
  1) explicit path argument, if given (must contain the WMS-PURE block);
  2) else newest pipeline/out/deploy/pulau-bali_*.zip member plat2.html, verified
     (sha256/12 + byte size) against the zip's OWN embedded DEPLOY-MANIFEST.md -
     the deployable contract of record. Pass a path to test fresher bytes.
harvester.html source: --harvester PATH, else ../harvester.html relative to
--pipeline-dir; extraction anchors abort loud on stale/truncated bytes.

Also pinned: the fetch-path seam. The registry is loaded silently-if-absent by contract,
so a path mismatch would never error - the viewer's ROOT + '../wms_overlays.json'
resolution is asserted equal to where wms_overlays.py actually writes (site-relative).

Run: python3 test_wms_seam.py [plat2.html] [--pipeline-dir DIR] [--harvester H]
Exit 0 pass / 1 fail.
"""
import argparse, glob, hashlib, json, os, posixpath, re, shutil, subprocess, sys, tempfile, zipfile

BEGIN, END = "/*WMS-PURE-BEGIN*/", "/*WMS-PURE-END*/"
FNS = ["wmsDedupe", "wmsGetMapUrl", "wmsPixSize", "wmsCapsLayers"]

RESULTS = []
def log(m): print(m, flush=True)
def check(name, ok, note=""):
    RESULTS.append(bool(ok))
    log(("  [PASS] " if ok else "  [FAIL] ") + name + ((" - " + note) if (note and not ok) else ""))
def abort(msg):
    print("ABORT: " + msg, file=sys.stderr, flush=True)
    raise SystemExit(1)

# ---- harvester-shaped notes (same field grammar the harvester writes; see wms_overlays.py) ----
NOTES = {
    # ArcGIS WMSServer GetMap observed w/ MIXED-CASE keys + transient bbox/width/height:
    # the lowercasing + transient-drop is exactly what the viewer relies on.
    "wms__gis.example.go.id__2026-07-11.note.txt":
        "RASTER-ONLY (WMS) OVERLAY NOTE - no vectors exist here to download; never trace.\n"
        "url: https://gis.example.go.id/arcgis/services/RDTR/MapServer/WMSServer?service=WMS"
        "&request=GetMap&LAYERS=pola_ruang&STYLES=&CRS=EPSG:3857&format=image/png"
        "&TRANSPARENT=true&bbox=1,2,3,4&width=256&height=256\n"
        "retrieved: 2026-07-11\n"
        "purpose: seam-test fixture (Badung-style ArcGIS WMSServer)\n",
    # SAME base, older retrieved, different layers - wmsDedupe must drop it entirely.
    "wms__gis.example.go.id__2026-07-05.note.txt":
        "RASTER-ONLY (WMS) OVERLAY NOTE\n"
        "url: https://gis.example.go.id/arcgis/services/RDTR/MapServer/WMSServer?service=WMS&layers=old_layer\n"
        "retrieved: 2026-07-05\n",
    # bare GeoServer endpoint: no params -> layers unknown -> viewer must get null URL
    # (GetCapabilities path). Unicode purpose pins utf-8 note -> json -> node integrity.
    "wms__bare.example.com__2026-07-10.note.txt":
        "RASTER-ONLY (WMS) OVERLAY NOTE\n"
        "url: https://bare.example.com/geoserver/wms\n"
        "retrieved: 2026-07-10\n"
        "purpose: peta pola ruang — ujicoba unicode\n",
    # WMS 1.3.0 declared in the URL + comma layer list + styles - axis swap + passthrough.
    "wms__v13.example.go.id__2026-07-11.note.txt":
        "RASTER-ONLY (WMS) OVERLAY NOTE\n"
        "url: https://v13.example.go.id/geoserver/ows?service=WMS&version=1.3.0&layers=RDTR_5106,batas&styles=default\n"
        "retrieved: 2026-07-11\n",
    # tile pyramid: kind=tile (panel renders it inert) - PURE fns must still be safe on it.
    "wms__tiles.example.com__2026-07-09.note.txt":
        "RASTER-ONLY\n"
        "url: https://tiles.example.com/arcgis/rest/services/X/MapServer/tile/12/3456/789\n"
        "retrieved: not-a-date\n",
}

# ---- note-origin fixtures: DevTools-shaped URLs fed to the harvester's OWN classifier ----
# (mixed-case host+params, %-encoded values, declared 1.3.0, tile pyramid, bare .png -
#  every one classifies kind 'wms' in classifyPasted, i.e. the harvester WOULD write a
#  note for it; the python side must then classify wms/tile, never 'unknown')
ORIGIN_URLS = [
    "https://GIS.Badung-Fixture.GO.ID/arcgis/services/RDTR/MapServer/WMSServer"
    "?service=WMS&request=GetMap&LAYERS=pola_ruang&STYLES=&CRS=EPSG%3A3857"
    "&FORMAT=image%2Fpng&TRANSPARENT=true&BBOX=12694785,-986480,12725785,-975480&WIDTH=512&HEIGHT=512",
    "https://sniff.fixture.go.id/cgi-bin/mapserv?map=rdtr.map&SERVICE=WMS&REQUEST=GetMap"
    "&version=1.3.0&layers=zonasi_rdtr&styles=&format=image/png&transparent=TRUE"
    "&bbox=114.4,-8.9,115.8,-8.0&width=1024&height=768",
    "https://tiles.fixture.go.id/arcgis/rest/services/RDTR/MapServer/tile/12/3072/3456",
    "https://basemap.fixture.go.id/tiles/12/3456/789.png",
]

JS_HARNESS = r'''
'use strict';
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const api = (new Function(src +
  '\nreturn { wmsDedupe: wmsDedupe, wmsGetMapUrl: wmsGetMapUrl, wmsPixSize: wmsPixSize, wmsCapsLayers: wmsCapsLayers };'))();
const reg = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
let n = 0, bad = 0;
function check(name, ok) {
  n++; if (ok) { console.log('  [PASS] node: ' + name); } else { bad++; console.log('  [FAIL] node: ' + name); }
}
// ---- A. dedupe on VERBATIM registry entries ----
const d = api.wmsDedupe(reg.overlays);
const byHost = {}; for (const o of d) byHost[o.host] = o;
check('dedupe: same-base pair collapses, newest retrieved wins (layers prove it)',
  d.filter(function (o) { return o.host === 'gis.example.go.id'; }).length === 1 &&
  byHost['gis.example.go.id'].retrieved === '2026-07-11' &&
  byHost['gis.example.go.id'].params.layers === 'pola_ruang');
check('dedupe: distinct bases all survive (4 of 5 notes)', d.length === 4);
check('dedupe: output sorted by note_file', d.every(function (o, i, a) {
  return !i || String(a[i - 1].note_file).localeCompare(String(o.note_file)) <= 0; }));
// ---- B. GetMap URL, 1.1.1 default path (gis note declares no version) ----
const bb = { w: 114.4, s: -8.9, e: 115.8, n: -8.0 };
const u1 = api.wmsGetMapUrl(byHost['gis.example.go.id'], bb, 1400, 900);
check('1.1.1 default: srs=EPSG:4326 + lon,lat bbox order', !!u1 &&
  u1.indexOf('srs=EPSG:4326') >= 0 &&
  u1.indexOf('bbox=114.400000,-8.900000,115.800000,-8.000000') >= 0);
check('observed CRS 3857 in the note never leaks (4326 always)', !!u1 && u1.indexOf('3857') < 0);
check('layers/format/transparent/width/height passthrough', !!u1 &&
  u1.indexOf('layers=pola_ruang') >= 0 && u1.indexOf('format=image%2Fpng') >= 0 &&
  u1.indexOf('transparent=true') >= 0 && u1.indexOf('width=1400') >= 0 && u1.indexOf('height=900') >= 0);
check('transient bbox from the observed note never resurfaces', !!u1 && u1.indexOf('bbox=1,2,3,4') < 0);
// ---- C. WMS 1.3.0 declared in the note ----
const u3 = api.wmsGetMapUrl(byHost['v13.example.go.id'], bb, 700, 450);
check('1.3.0: crs=EPSG:4326 + lat,lon axis swap', !!u3 &&
  u3.indexOf('crs=EPSG:4326') >= 0 &&
  u3.indexOf('bbox=-8.900000,114.400000,-8.000000,115.800000') >= 0);
check('1.3.0: declared styles honored + comma layer list stays literal', !!u3 &&
  u3.indexOf('styles=default') >= 0 && u3.indexOf('layers=RDTR_5106,batas') >= 0);
// ---- D. no-layers + non-wms kinds must be SAFE on verbatim entries ----
check('layers unknown -> null (GetCapabilities path, never a guessed URL)',
  api.wmsGetMapUrl(byHost['bare.example.com'], bb, 10, 10) === null);
check('tile entry: kind=tile and PURE fn returns null (panel renders it inert)',
  byHost['tiles.example.com'].kind === 'tile' &&
  api.wmsGetMapUrl(byHost['tiles.example.com'], bb, 10, 10) === null);
// ---- E. registry field guarantees the viewer silently relies on (ALL 5 entries) ----
check('every params key lowercase (viewer reads P.layers/P.version/...)',
  reg.overlays.every(function (o) {
    return Object.keys(o.params).every(function (k) { return k === k.toLowerCase(); }); }));
check('layers_known === !!params.layers (panel gate field)',
  reg.overlays.every(function (o) { return o.layers_known === !!(o.params && o.params.layers); }));
check('retrieved ISO YYYY-MM-DD or null (string-compare dedupe soundness)',
  reg.overlays.every(function (o) { return o.retrieved === null || /^\d{4}-\d{2}-\d{2}$/.test(o.retrieved); }));
check('base never carries a query (viewer joins with ?)',
  reg.overlays.every(function (o) { return String(o.base).indexOf('?') < 0; }) &&
  !!u1 && u1.indexOf('WMSServer?service=WMS') >= 0);
check('unicode purpose survives note -> registry -> node',
  String(byHost['bare.example.com'].purpose).indexOf('—') >= 0);
// ---- F. raster sizing ----
const ps = api.wmsPixSize(bb, null);
check('pixSize: longest side 1400, cos-lat aspect sane', ps.w === 1400 && ps.h > 880 && ps.h < 940);
// ---- G. contract + caps smoke ----
check('registry declares contract v1', reg._contract === 'plat2 wms overlay registry v1');
const caps = '<Layer><Title><![CDATA[Root group]]></Title>' +
  '<Layer queryable="1"><Name>pola_ruang</Name><Title>Pola Ruang</Title></Layer>' +
  '<Layer><Name>pola_ruang</Name><Title>dup</Title></Layer>' +
  '<Layer><Name> batas </Name></Layer></Layer>';
const L = api.wmsCapsLayers(caps);
check('capsLayers: named, deduped, trimmed, title-fallback',
  L.length === 2 && L[0].name === 'pola_ruang' && L[0].title === 'Pola Ruang' &&
  L[1].name === 'batas' && L[1].title === 'batas');
console.log('NODE-RESULT ' + (n - bad) + '/' + n);
process.exit(bad ? 1 : 0);
'''

# full chain: registry built from HARVESTER-authored notes -> real viewer fns
JS_FULLCHAIN = r'''
'use strict';
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const api = (new Function(src + '\nreturn { wmsDedupe: wmsDedupe, wmsGetMapUrl: wmsGetMapUrl };'))();
const reg = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
let n = 0, bad = 0;
function check(name, ok) {
  n++; if (ok) { console.log('  [PASS] node: ' + name); } else { bad++; console.log('  [FAIL] node: ' + name); }
}
const d = api.wmsDedupe(reg.overlays);
const byHost = {}; for (const o of d) byHost[o.host] = o;
check('origin: all 4 harvester-written notes survive dedupe (distinct bases)', d.length === 4);
const bb = { w: 114.4, s: -8.9, e: 115.8, n: -8.0 };
const u1 = api.wmsGetMapUrl(byHost['gis.badung-fixture.go.id'], bb, 1400, 900);
check('origin full chain: harvester GetMap note -> fetchable 1.1.1 URL, 4326 only',
  !!u1 && u1.indexOf('srs=EPSG:4326') >= 0 && u1.indexOf('3857') < 0 &&
  u1.indexOf('layers=pola_ruang') >= 0 &&
  u1.indexOf('bbox=114.400000,-8.900000,115.800000,-8.000000') >= 0);
const u3 = api.wmsGetMapUrl(byHost['sniff.fixture.go.id'], bb, 700, 450);
check('origin full chain: declared 1.3.0 -> crs= + lat,lon axis swap',
  !!u3 && u3.indexOf('crs=EPSG:4326') >= 0 &&
  u3.indexOf('bbox=-8.900000,114.400000,-8.000000,115.800000') >= 0 &&
  u3.indexOf('layers=zonasi_rdtr') >= 0);
check('origin: tile notes inert but safe (null URL)',
  api.wmsGetMapUrl(byHost['tiles.fixture.go.id'], bb, 10, 10) === null &&
  api.wmsGetMapUrl(byHost['basemap.fixture.go.id'], bb, 10, 10) === null);
console.log('NODE2-RESULT ' + (n - bad) + '/' + n);
process.exit(bad ? 1 : 0);
'''

def load_plat2(arg_path, pipe):
    if arg_path:
        with open(arg_path, encoding="utf-8") as f:
            src = f.read()
        if BEGIN not in src:
            abort(arg_path + " has no WMS-PURE block - stale/pre-WMS bytes? "
                  "(mount reads of plat2.html are often stale; use the deploy zip default)")
        check("plat2 source: explicit path carries WMS-PURE block", True)
        return src, arg_path
    zips = sorted(glob.glob(os.path.join(PIPE, "out", "deploy", "pulau-bali_*.zip")))
    if not zips:
        abort("no deploy zip under pipeline/out/deploy/ and no plat2.html path given - "
              "run build_deploy.py first or pass a path")
    zp = zips[-1]
    with zipfile.ZipFile(zp) as z:
        man = z.read("DEPLOY-MANIFEST.md").decode("utf-8")
        m = re.search(r"\|\s*plat2\.html\s*\|\s*(\d+)\s*\|\s*([0-9a-f]{12})\s*\|", man)
        if not m:
            abort("no plat2.html row in the embedded DEPLOY-MANIFEST.md of " + zp)
        raw = z.read("plat2.html")
    sha12 = hashlib.sha256(raw).hexdigest()[:12]
    check("zip-of-record plat2.html verified vs its own manifest (size + sha256/12)",
          sha12 == m.group(2) and len(raw) == int(m.group(1)),
          "got %d B %s, manifest says %s B %s" % (len(raw), sha12, m.group(1), m.group(2)))
    src = raw.decode("utf-8")
    if BEGIN not in src:
        abort("newest deploy zip (%s) predates the WMS wiring - pass a fresher plat2.html path" % zp)
    return src, os.path.basename(zp) + ":plat2.html"

def load_harvester(path):
    if not os.path.exists(path):
        abort("harvester.html not found at " + path + " - pass --harvester")
    with open(path, encoding="utf-8") as f:
        return f.read()

def js_fn(src, header):
    """Extract a top-level JS function from harvester bytes: header .. first line-start '}'.
    One-liners (close brace on the header line) are returned as that single line."""
    i = src.find(header)
    if i < 0:
        abort("harvester bytes lack " + header + " - stale/truncated copy? "
              "(mount reads of harvester.html are often stale; pass --harvester "
              "with a Windows-Read-verified staged copy)")
    nl = src.find("\n", i)
    first = src[i:nl if nl >= 0 else len(src)]
    if first.rstrip().endswith("}"):
        return first
    j = src.find("\n}", i)
    if j < 0:
        abort("unterminated function for " + header + " - truncated harvester bytes?")
    return src[i:j + 2]

def main():
    global PIPE
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("plat2", nargs="?", help="optional explicit plat2.html path (true bytes)")
    ap.add_argument("--pipeline-dir", default=os.path.dirname(os.path.abspath(__file__)))
    ap.add_argument("--harvester", default=None,
                    help="explicit harvester.html path (true bytes); default ../harvester.html")
    a = ap.parse_args()
    PIPE = os.path.abspath(a.pipeline_dir)
    sys.path.insert(0, PIPE)
    import wms_overlays as WO

    src, prov = load_plat2(a.plat2, PIPE)
    log("plat2 source: " + prov)

    harv_path = a.harvester or os.path.normpath(os.path.join(PIPE, "..", "harvester.html"))
    hsrc = load_harvester(harv_path)
    log("harvester source: " + harv_path)
    fn_today = js_fn(hsrc, "function today(){")
    fn_sanitize = js_fn(hsrc, "function sanitize(s){")
    fn_classify = js_fn(hsrc, "function classifyPasted(raw){")
    fn_savenote = js_fn(hsrc, "async function saveWmsNote(raw){")
    m_fname = re.search(r"const fname = portal \+ '__' \+ sanitize\(name\) \+ '__' \+ today\(\) \+ ext;", hsrc)
    if not m_fname:
        abort("harvester drop-fname expression not found - drop naming drifted; "
              "update the note-origin seam deliberately")
    fname_line = m_fname.group(0)
    check("harvester note-writer, classifier + drop-naming extracted from live bytes", True)

    i, j = src.find(BEGIN), src.find(END)
    block = src[i:j + len(END)] if (i >= 0 and j > i) else ""
    check("WMS-PURE block extracted + all 4 consumer fns present",
          bool(block) and all(("function " + f + "(") in block for f in FNS))

    # fetch-path seam: viewer resolution must equal the emitter's write location
    m_root = re.search(r"const ROOT = .*: '([^']+)';", src)
    m_wms = re.search(r"const WMS_URL = ROOT \+ '([^']+)';", src)
    check("fetch-path expressions found in viewer bytes (drift detector)",
          bool(m_root and m_wms))
    if m_root and m_wms:
        viewer_rel = posixpath.normpath(m_root.group(1) + m_wms.group(1))
        emit_rel = os.path.relpath(WO.OUT_PATH, os.path.dirname(WO.HERE)).replace(os.sep, "/")
        check("viewer fetch path == emitter write path (site-relative)",
              viewer_rel == emit_rel, "viewer %s vs emitter %s" % (viewer_rel, emit_rel))

    tmp = tempfile.mkdtemp(prefix="wms_seam_")
    try:
        di = os.path.join(tmp, "data-in"); os.makedirs(di)
        out = os.path.join(tmp, "out", "wms_overlays.json")
        for name, body in NOTES.items():
            with open(os.path.join(di, name), "w", encoding="utf-8", newline="\n") as f:
                f.write(body)
        rc = WO.build(di, out)
        check("real emitter run: exit 0 + registry written", rc == 0 and os.path.exists(out))
        reg = json.load(open(out, encoding="utf-8"))
        check("all 5 notes registered, sorted by note_file",
              len(reg.get("overlays", [])) == 5 and
              [o["note_file"] for o in reg["overlays"]] == sorted(o["note_file"] for o in reg["overlays"]))

        node = shutil.which("node")
        if not node:
            abort("node not found - the seam needs the viewer side executed")
        pure_js = os.path.join(tmp, "wms_pure_block.js")
        harness_js = os.path.join(tmp, "harness.js")
        with open(pure_js, "w", encoding="utf-8", newline="\n") as f:
            f.write(block + "\n")
        with open(harness_js, "w", encoding="utf-8", newline="\n") as f:
            f.write(JS_HARNESS)
        r = subprocess.run([node, harness_js, pure_js, out], capture_output=True, text=True)
        sys.stdout.write(r.stdout)
        if r.stderr.strip():
            sys.stdout.write(r.stderr)
        mm = re.search(r"NODE-RESULT (\d+)/(\d+)", r.stdout)
        node_pass, node_total = (int(mm.group(1)), int(mm.group(2))) if mm else (0, 0)
        check("node harness ran to completion", r.returncode in (0, 1) and mm is not None)
        for _ in range(node_pass):
            RESULTS.append(True)
        for _ in range(node_total - node_pass):
            RESULTS.append(False)

        # ---- note-origin seam: harvester's OWN note writer -> real emitter -> viewer ----
        gen_out = os.path.join(tmp, "origin_gen.json")
        gen_js = "\n".join([
            "'use strict';",
            "const fs = require('fs');",
            "const saved = [];",
            "async function saveFile(name, text){ saved.push({ name: name, text: text }); }",
            "function log(){}",
            fn_today, fn_sanitize, fn_classify, fn_savenote,
            "const URLS = " + json.dumps(ORIGIN_URLS) + ";",
            "(async () => {",
            "  const kinds = [];",
            "  for (const u of URLS){",
            "    const c = classifyPasted(u); kinds.push(c && c.kind);",
            "    if (c && c.kind === 'wms') await saveWmsNote(u);",
            "  }",
            "  const portal = new URL('https://wms.denpasar-fixture.go.id/arcgis/rest/services').hostname;",
            "  const name = 'Pola Ruang / RDTR*Kuta';",
            "  const ext = '.geojson';",
            "  " + fname_line.strip(),
            "  fs.writeFileSync(process.argv[2], JSON.stringify({ saved: saved, kinds: kinds, drop: fname + '.note.txt' }));",
            "})().catch(function (e) { console.error(e); process.exit(1); });",
            ""])
        gen_js_path = os.path.join(tmp, "notegen.js")
        with open(gen_js_path, "w", encoding="utf-8", newline="\n") as f:
            f.write(gen_js)
        rg = subprocess.run([node, gen_js_path, gen_out], capture_output=True, text=True)
        check("node executed harvester classifyPasted + saveWmsNote verbatim",
              rg.returncode == 0, (rg.stderr or rg.stdout)[:300])
        gen = json.load(open(gen_out, encoding="utf-8"))
        check("harvester's own classifier routes all 4 fixture URLs to the wms note path",
              gen.get("kinds") == ["wms"] * 4 and len(gen.get("saved", [])) == 4)
        check("harvester note filenames are plain basenames",
              all(("/" not in s["name"] and "\\" not in s["name"]) for s in gen["saved"]))
        di2 = os.path.join(tmp, "data-in-origin"); os.makedirs(di2)
        for s in gen["saved"]:
            with open(os.path.join(di2, s["name"]), "w", encoding="utf-8", newline="") as f:
                f.write(s["text"])
        out2 = os.path.join(tmp, "out2", "wms_overlays.json")
        rc2 = WO.build(di2, out2)
        check("real emitter accepts harvester-authored notes: exit 0", rc2 == 0 and os.path.exists(out2))
        reg2 = json.load(open(out2, encoding="utf-8"))
        o2 = reg2.get("overlays", [])
        check("every harvester-written note matched the wms__ glob (none silently skipped)",
              len(o2) == 4 and sorted(x["note_file"] for x in o2) == sorted(s["name"] for s in gen["saved"]))
        check("url_raw round-trips byte-exact through the note body",
              sorted(x["url_raw"] for x in o2) == sorted(ORIGIN_URLS))
        check("harvester today() date parses -> retrieved never null",
              all(x["retrieved"] and re.match(r"^\d{4}-\d{2}-\d{2}$", x["retrieved"]) for x in o2))
        check("harvester purpose line parses to its exact text",
              all(x["purpose"] == "official raster overlay for the viewer (Phase 4)." for x in o2))
        byh = {x["host"]: x for x in o2}
        check("registry host == note-filename host (URL.hostname vs urlsplit agree, lowercased)",
              all(x["note_file"] == "wms__" + x["host"] + "__" + (x["retrieved"] or "") + ".note.txt"
                  for x in o2) and "gis.badung-fixture.go.id" in byh)
        check("classifier concordance: harvester-wms is never registry-unknown",
              sorted(x["kind"] for x in o2) == ["tile", "tile", "wms", "wms"])
        check("declared layers survive to the panel gate (layers_known / version)",
              byh.get("gis.badung-fixture.go.id", {}).get("layers_known") is True
              and byh.get("sniff.fixture.go.id", {}).get("params", {}).get("version") == "1.3.0"
              and byh.get("tiles.fixture.go.id", {}).get("layers_known") is False)
        drop = gen.get("drop", "")
        check("harvester drop sidecar from a wms.-host cannot masquerade as a wms note",
              drop.startswith("wms.denpasar-fixture.go.id__") and not drop.startswith("wms__")
              and drop.endswith(".geojson.note.txt"))
        with open(os.path.join(di2, drop), "w", encoding="utf-8") as f:
            f.write("source url: https://wms.denpasar-fixture.go.id/arcgis/rest/services/RDTR/MapServer/7\n"
                    "via: harvester\n")
        rc3 = WO.build(di2, out2)
        reg3 = json.load(open(out2, encoding="utf-8"))
        check("re-run with the drop sidecar present: registry unchanged (glob ignores it)",
              rc3 == 0 and len(reg3.get("overlays", [])) == 4)
        chain_js = os.path.join(tmp, "chain.js")
        with open(chain_js, "w", encoding="utf-8", newline="\n") as f:
            f.write(JS_FULLCHAIN)
        r2 = subprocess.run([node, chain_js, pure_js, out2], capture_output=True, text=True)
        sys.stdout.write(r2.stdout)
        if r2.stderr.strip():
            sys.stdout.write(r2.stderr)
        mm2 = re.search(r"NODE2-RESULT (\d+)/(\d+)", r2.stdout)
        p2, t2 = (int(mm2.group(1)), int(mm2.group(2))) if mm2 else (0, 0)
        check("full-chain node harness ran to completion", r2.returncode in (0, 1) and mm2 is not None)
        for _ in range(p2):
            RESULTS.append(True)
        for _ in range(t2 - p2):
            RESULTS.append(False)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    fails = RESULTS.count(False)
    log("\ntest_wms_seam: %d/%d passed (plat2 source: %s)" % (len(RESULTS) - fails, len(RESULTS), prov))
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    main()
