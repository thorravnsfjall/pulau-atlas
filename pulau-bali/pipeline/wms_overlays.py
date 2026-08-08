#!/usr/bin/env python3
"""Plat II WMS overlay registry - data-in/wms__*.note.txt -> pipeline/out/wms_overlays.json.

The harvester never downloads raster sources ("we never trace"); instead it writes a
wms__<host>__<date>.note.txt sidecar recording the official WMS/tile URL. This script
turns those notes into a machine-readable registry the all-Bali viewer (plat2.html)
can consume to offer OFFICIAL raster overlays - display-only context, never zoning
geometry. Nothing is probed, fetched, or guessed here: the registry carries only what
the note's URL itself declares (query params it already contains). Layer choices the
URL does not declare stay null for the viewer to resolve live against the official
server (GetCapabilities) at Thor's click - still official data, still zero tracing.

Contract (wms_overlays.json):
  { "_contract": "plat2 wms overlay registry v1", "generated": "YYYY-MM-DD",
    "source": "data-in/wms__*.note.txt via pipeline/wms_overlays.py",
    "overlays": [ { "note_file": ..., "host": ..., "kind": "wms"|"tile"|"unknown",
                    "base": url-sans-query, "url_raw": ..., "params": {observed only},
                    "layers_known": bool, "retrieved": "YYYY-MM-DD"|null,
                    "purpose": str|null } ...sorted by note_file ] }
Multiple notes for one host are all listed (newest 'retrieved' wins in the viewer).
Drop sidecars (<drop>.note.txt) are NOT wms notes: the glob skips them, and an orphan
scan fail-louds on MISNAMED raster notes (url: classifies wms/tile, name not wms__*)
so a hand-written note can never be silently invisible to the registry (closes the
field-guide steps-04-05 naming gap found 2026-07-11). The scan runs BEFORE the empty
check: the likeliest shape of the mistake is Thor's FIRST note, hand-named, with zero
wms__ notes present - that must abort loud, not exit 3 "nothing to register".

Exit: 0 registry written / 3 no wms notes exist (nothing written) / 1 malformed or
misnamed note. Selftest: python3 wms_overlays.py --selftest (synthetic notes, 18 checks)
"""
import argparse, glob, json, os, re, sys, datetime
from urllib.parse import urlsplit, parse_qsl

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_IN = os.path.normpath(os.path.join(HERE, "..", "data-in"))
OUT_PATH = os.path.join(HERE, "out", "wms_overlays.json")

WMS_PARAM_KEYS = {"layers", "styles", "version", "format", "crs", "srs", "transparent"}

# vector-service markers: a url carrying these is drop provenance (WFS/ArcGIS query),
# never a raster overlay registration - even if its path looks wms-ish (/ows, /wms)
VECTOR_MARKERS = re.compile(
    r"(service=wfs|request=getfeature|typenames?=|outfields=|outputformat=|f=(geo)?p?json)", re.I)
# names ending <data-ext>.note.txt are (possibly orphaned) drop sidecars by convention
DATA_SUFFIXES = (".geojson", ".json", ".zip", ".shp", ".kml", ".gpkg", ".csv")

def log(msg): print(msg, flush=True)
def abort(msg):
    print("ABORT: " + msg, file=sys.stderr, flush=True)
    raise SystemExit(1)

def parse_note(path):
    """Parse one wms__*.note.txt. Requires a 'url:' line (fail loud); the rest is soft."""
    fields = {}
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            m = re.match(r"^(url|retrieved|purpose)\s*:\s*(.+?)\s*$", line, re.I)
            if m:
                fields.setdefault(m.group(1).lower(), m.group(2))
    if "url" not in fields:
        abort(f"{os.path.basename(path)}: no 'url:' line - not a harvester wms note; "
              "fix the note (or remove it) rather than ingesting a guess")
    rd = fields.get("retrieved")
    if rd and not re.match(r"^\d{4}-\d{2}-\d{2}$", rd):
        log(f"  ! {os.path.basename(path)}: unparseable retrieved date {rd!r} -> null")
        rd = None
    return fields["url"], rd, fields.get("purpose")

def classify(url):
    """Superset of the harvester's classifyPasted: same query/WMSServer/tile rules,
    plus bare /wms|/ows endpoint paths (GeoServer style) which the harvester never
    turns into wms notes itself but hand-written notes legitimately contain.
    Never guesses params."""
    q = url.lower()
    path = urlsplit(url).path
    if ("service=wms" in q or "request=getmap" in q or re.search(r"/wmsserver", url, re.I)
            or re.search(r"/(wms|ows)(/|$)", path, re.I)):
        kind = "wms"
    elif re.search(r"/tile/\d+", url, re.I) or re.search(r"\.(png|jpe?g)(\?|$)", q):
        kind = "tile"
    else:
        kind = "unknown"
    sp = urlsplit(url)
    base = sp._replace(query="", fragment="").geturl().rstrip("/")
    params = {k.lower(): v for k, v in parse_qsl(sp.query, keep_blank_values=True)
              if k.lower() in WMS_PARAM_KEYS}
    host = sp.hostname or "unknown-host"
    return kind, base, params, host

def orphan_scan(data_in):
    """Fail-loud guard for MISNAMED overlay notes (field-guide steps-04-05 gap):
    a hand-written raster note that doesn't match wms__*.note.txt would otherwise
    be silently invisible to the registry glob. Scan every other *.note.txt:
      - drop-provenance sidecars are immune: a companion data file sits next to it
        (harvester convention <fname>.note.txt), or the name ends <data-ext>.note.txt
        (companion moved/deleted - still not an overlay note);
      - notes without a url: line are scratch notes -> ignored silently;
      - url classifies wms/tile AND carries no vector markers (WFS/GetFeature/f=json)
        -> almost certainly an intended overlay registration -> ABORT listing the
        exact rename the registry needs (never renamed automatically - Thor's call);
      - anything else with a url: (kind unknown / vector provenance) -> one visible
        warn line, no abort (could be a scratch link; precision over recall)."""
    problems = []
    for p in sorted(glob.glob(os.path.join(data_in, "*.note.txt"))):
        name = os.path.basename(p)
        if name.startswith("wms__"):
            continue
        stem = name[: -len(".note.txt")]
        if os.path.exists(os.path.join(data_in, stem)):
            continue  # companion data file present -> drop sidecar
        if stem.lower().endswith(DATA_SUFFIXES):
            continue  # orphaned drop sidecar by naming convention
        url = None
        with open(p, encoding="utf-8", errors="replace") as f:
            for line in f:
                m = re.match(r"^url\s*:\s*(.+?)\s*$", line, re.I)
                if m:
                    url = m.group(1)
                    break
        if not url:
            continue  # scratch note - none of our business
        kind, _base, _params, host = classify(url)
        if kind in ("wms", "tile") and not VECTOR_MARKERS.search(url):
            problems.append((name, host))
        elif kind in ("wms", "tile"):
            log(f"  ! {name}: url is a vector-service query (WFS/GetFeature/f=json) - "
                "treated as drop provenance, not an overlay note")
        else:
            log(f"  ! {name}: stray note with a url: line (kind={kind}) - not registered; "
                f"if this should be a viewer overlay, rename it wms__{host}__YYYY-MM-DD.note.txt")
    if problems:
        today = datetime.date.today().isoformat()
        fixes = "; ".join(f"{n} -> wms__{h}__{today}.note.txt" for n, h in problems)
        abort("misnamed raster overlay note(s) - the registry only reads wms__*.note.txt, "
              "so these would be silently invisible: " + fixes +
              " (rename as shown - use the note's retrieved date if it has one - or remove the file)")

def build(data_in=DATA_IN, out_path=OUT_PATH):
    orphan_scan(data_in)  # BEFORE the empty check - see docstring
    notes = sorted(glob.glob(os.path.join(data_in, "wms__*.note.txt")))
    if not notes:
        log("no wms__*.note.txt sidecars in data-in/ - nothing to register (exit 3)")
        return 3
    overlays = []
    for p in notes:
        url, retrieved, purpose = parse_note(p)
        kind, base, params, host = classify(url)
        overlays.append({
            "note_file": os.path.basename(p),
            "host": host,
            "kind": kind,
            "base": base,
            "url_raw": url,
            "params": params,
            "layers_known": bool(params.get("layers")),
            "retrieved": retrieved,
            "purpose": purpose,
        })
        log(f"  {os.path.basename(p)}: kind={kind} host={host} layers_known={bool(params.get('layers'))}")
    reg = {"_contract": "plat2 wms overlay registry v1",
           "generated": datetime.date.today().isoformat(),
           "source": "data-in/wms__*.note.txt via pipeline/wms_overlays.py",
           "overlays": overlays}
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(reg, f, ensure_ascii=False, indent=2, sort_keys=True)
        f.write("\n")
    log(f"wrote {out_path} ({len(overlays)} overlay note(s))")
    return 0

# ---------------- selftest ----------------
def selftest():
    import tempfile, shutil, io, contextlib
    results = []
    def check(name, ok, note=""):
        results.append((name, bool(ok)))
        log(("  [PASS] " if ok else "  [FAIL] ") + name + ((" " + note) if (note and not ok) else ""))
    tmp = tempfile.mkdtemp(prefix="plat2_wms_")
    try:
        di = os.path.join(tmp, "data-in"); os.makedirs(di)
        out = os.path.join(tmp, "out", "wms_overlays.json")

        # empty dir -> exit 3, nothing written
        rc = build(di, out)
        check("no notes -> exit 3, no file", rc == 3 and not os.path.exists(out))

        def note(name, body):
            with open(os.path.join(di, name), "w", encoding="utf-8") as f:
                f.write(body)

        note("wms__gis.example.go.id__2026-07-11.note.txt",
             "RASTER-ONLY (WMS) OVERLAY NOTE - no vectors exist here to download; never trace.\n"
             "url: https://gis.example.go.id/arcgis/services/RDTR/MapServer/WMSServer?service=WMS&request=GetMap"
             "&LAYERS=pola_ruang&styles=&CRS=EPSG:3857&format=image/png&transparent=true&bbox=1,2,3,4\n"
             "retrieved: 2026-07-11\npurpose: official raster overlay for the viewer (Phase 4).\n")
        note("wms__bare.example.com__2026-07-10.note.txt",
             "RASTER-ONLY (WMS) OVERLAY NOTE\nurl: https://bare.example.com/geoserver/wms\nretrieved: 2026-07-10\n")
        note("wms__tiles.example.com__2026-07-09.note.txt",
             "RASTER-ONLY\nurl: https://tiles.example.com/arcgis/rest/services/X/MapServer/tile/12/3456/789\n"
             "retrieved: not-a-date\n")
        note("wms__odd.example.com__2026-07-08.note.txt",
             "hand note\nurl: https://odd.example.com/some/page\n")
        # a DROP sidecar that must be ignored (doesn't match wms__*)
        note("simtaru__pola__2026-07-11.geojson.note.txt", "source url: x\n")

        rc = build(di, out)
        reg = json.load(open(out, encoding="utf-8"))
        ovl = {o["note_file"]: o for o in reg["overlays"]}
        check("exit 0 + registry written", rc == 0 and os.path.exists(out))
        check("drop sidecar ignored, 4 wms notes registered", len(reg["overlays"]) == 4)
        check("overlays sorted by note_file",
              [o["note_file"] for o in reg["overlays"]] == sorted(o["note_file"] for o in reg["overlays"]))
        g = ovl.get("wms__gis.example.go.id__2026-07-11.note.txt", {})
        check("GetMap note -> kind wms", g.get("kind") == "wms")
        check("base strips query", g.get("base", "").endswith("/WMSServer") and "?" not in g.get("base", ""))
        check("mixed-case params parsed (LAYERS/CRS)",
              g.get("params", {}).get("layers") == "pola_ruang" and g.get("params", {}).get("crs") == "EPSG:3857")
        check("bbox NOT carried (viewport param, not identity)", "bbox" not in g.get("params", {}))
        check("layers_known true when layers present", g.get("layers_known") is True)
        b = ovl.get("wms__bare.example.com__2026-07-10.note.txt", {})
        check("bare endpoint -> wms w/ empty params, layers unknown",
              b.get("kind") == "wms" and b.get("params") == {} and b.get("layers_known") is False)
        t = ovl.get("wms__tiles.example.com__2026-07-09.note.txt", {})
        check("tile url -> kind tile; bad retrieved -> null",
              t.get("kind") == "tile" and t.get("retrieved") is None)
        check("unclassifiable -> kind unknown",
              ovl.get("wms__odd.example.com__2026-07-08.note.txt", {}).get("kind") == "unknown")

        first = open(out, encoding="utf-8").read()
        build(di, out)
        check("deterministic re-run (same-day byte-identical)", open(out, encoding="utf-8").read() == first)

        note("wms__broken.example.com__2026-07-11.note.txt", "no url line here\njust text\n")
        try:
            build(di, out); loud = False
        except SystemExit as e:
            loud = e.code == 1
        check("note without url: -> loud abort", loud)

        # ---- orphan-note guard (misnamed overlay notes; field-guide steps-04-05 gap) ----
        di2 = os.path.join(tmp, "data-in2"); os.makedirs(di2)
        out2 = os.path.join(tmp, "out2", "wms_overlays.json")
        def note2(name, body):
            with open(os.path.join(di2, name), "w", encoding="utf-8") as f:
                f.write(body)

        # misnamed raster note with ZERO wms__ notes present: must abort 1 with the
        # rename hint (NOT silently exit 3) and write nothing
        note2("badung-wms-hand.note.txt",
              "url: https://gis.badungkab.go.id/arcgis/services/RDTR/MapServer/WMSServer"
              "?service=WMS&request=GetMap&layers=pola_ruang\n")
        buf = io.StringIO()
        try:
            with contextlib.redirect_stderr(buf):
                build(di2, out2)
            loud = False
        except SystemExit as e:
            loud = e.code == 1
        check("misnamed raster note + no wms__ notes -> abort 1 w/ rename hint, not exit 3",
              loud and "wms__gis.badungkab.go.id__" in buf.getvalue() and not os.path.exists(out2))

        # renamed per hint -> registers cleanly
        os.rename(os.path.join(di2, "badung-wms-hand.note.txt"),
                  os.path.join(di2, "wms__gis.badungkab.go.id__2026-07-11.note.txt"))
        rc = build(di2, out2)
        reg2 = json.load(open(out2, encoding="utf-8"))
        check("renamed per hint -> registers (kind wms)",
              rc == 0 and len(reg2["overlays"]) == 1 and reg2["overlays"][0]["kind"] == "wms")

        # drop sidecars stay immune: companion file present (any name), and
        # orphaned <data-ext>.note.txt convention - even with raster-looking urls
        with open(os.path.join(di2, "resp.dat"), "w", encoding="utf-8") as f:
            f.write("x")
        note2("resp.dat.note.txt", "url: https://gis.example.com/arcgis/services/X/MapServer/WMSServer\n")
        note2("moved.geojson.note.txt", "url: https://gis.example.com/arcgis/services/X/MapServer/WMSServer\n")
        rc = build(di2, out2)
        check("drop sidecars immune (companion rule + data-suffix rule)",
              rc == 0 and len(json.load(open(out2, encoding="utf-8"))["overlays"]) == 1)

        # strays that must warn-not-abort and never register: vector provenance via
        # /ows (path would classify wms), scratch note w/o url:, unclassifiable url
        note2("query-log.note.txt",
              "url: https://geo.example.com/geoserver/ows?service=WFS&request=GetFeature"
              "&typeNames=ns:pola&outputFormat=json\n")
        note2("ideas.note.txt", "look at gistaru again later\n")
        note2("link.note.txt", "url: https://example.com/some/page\n")
        rc = build(di2, out2)
        check("vector/scratch/unknown strays never abort, never register",
              rc == 0 and len(json.load(open(out2, encoding="utf-8"))["overlays"]) == 1)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    fails = [n for n, ok in results if not ok]
    log(f"\nselftest: {len(results) - len(fails)}/{len(results)} passed")
    return 1 if fails else 0

def main():
    ap = argparse.ArgumentParser(description="wms__*.note.txt -> out/wms_overlays.json (viewer overlay registry)")
    ap.add_argument("--data-in", default=DATA_IN)
    ap.add_argument("--out", default=OUT_PATH)
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    sys.exit(selftest() if a.selftest else build(a.data_in, a.out))

if __name__ == "__main__":
    main()
