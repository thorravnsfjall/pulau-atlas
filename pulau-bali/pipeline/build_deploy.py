#!/usr/bin/env python3
"""build_deploy.py - Phase 6.17: assemble the Cloudflare Pages deploy package.

Stages exactly the files the public PULAU Bali site needs, verifies their
integrity, writes DEPLOY-MANIFEST.md (version + data status + sha256 per
file) and zips everything as:

    pipeline/out/deploy/pulau-bali_<date>_<datatag>_c<chunks>.zip

Versioning - one release per data vintage (masterplan 6.17):
    nodata          no merged zoning chunks yet
    v<V>            single vintage V across all chunks (e.g. v2023)
    v<a>-to-<b>     mixed vintages, lexicographic range
    vunstamped      chunks exist but carry no vintage (should not happen)

Fail-loud (exit 2), never a half package:
  - required file missing, JSON that does not parse, index.json listing a
    chunk missing on disk, chunk features not matching its index entry,
    basemap that is not TopoJSON;
  - zone_dictionary.json failing dict_lint's structural contract (a
    concurrent-session collision once overwrote the flat v1 with a nested
    draft and broke the pipeline - meta.history; freshness alone catches a
    stale copy, not a structurally corrupt one);
  - freshness markers (FRESHNESS below) absent from index.html, plat2.html
    or data-in/zone_dictionary.json - the sandbox's OneDrive mount is known
    to serve stale bytes for Windows-edited files (ZONING-PROGRESS.md,
    2026-07-07/08 incidents), and roots staged from an older zip-of-record
    have shipped a stale dictionary (v2.2 for ~2 h, 2026-07-11);
  - any inline <script> failing `node --check` - the same mount has served
    TRUNCATED/incoherent HTML, which a version marker alone cannot catch.

Ships chunks verbatim at the exact path plat2.html fetches
(pipeline/out/kecamatan/). harvester.html (local data-entry tool), pipeline
sources and planning ledgers are never shipped.

stdlib + a `node` binary only. --selftest runs on synthetic fixtures in a
temp dir and touches no project files. Site size is bounded by the Phase 3.9
gate (~50 MB), so whole-file reads are fine here.
"""
import argparse
import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

# dict_lint.py lives next to this script; make it importable no matter the cwd
# (build() runs against roots in temp dirs during --selftest).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

REQUIRED = ["index.html", "plat2.html", "zoning.html", "_headers", "_redirects",
            "data-in/zone_dictionary.json"]
BASEMAP = "data-in/basemap_bali_kabupaten.topo.json"
KEC = "pipeline/out/kecamatan"
WMSREG = "pipeline/out/wms_overlays.json"  # viewer fetches ROOT+../wms_overlays.json - absent = silent no-op, so ship it when present
# Per-release freshness sentinels - update these when the shipped feature set
# moves on. They exist because the sandbox mount serves stale copies of
# Windows-edited files; a build from stale bytes must abort, not ship.
FRESHNESS = {"index.html": b"PLAT2_LINKS",      # Phase 6.15 cross-links (2026-07-08)
             "plat2.html": b"wmsGetMapUrl",     # Phase 4 WMS overlay wiring (2026-07-11)
             # dict release gate (2026-07-11 incident: a root staged from an older
             # zip-of-record shipped dict v2.2 for ~2 h) - bump on every dict release.
             "data-in/zone_dictionary.json": b'"version": 2.3'}
VINTAGE_RE = re.compile(rb'"vintage"\s*:\s*"([^"]{1,40})"')
SCRIPT_RE = re.compile(rb"<script[^>]*>(.*?)</script>", re.S | re.I)


def die(msg):
    print("FATAL: " + msg, file=sys.stderr)
    sys.exit(2)


def slug(s):
    s = re.sub(r"[^0-9A-Za-z.-]+", "-", str(s)).strip("-")
    return s or "x"


def load_json(path, what):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        die(what + " missing: " + path)
    except json.JSONDecodeError as e:
        die("%s is not valid JSON (%s): %s" % (what, e, path))


def check_scripts(rel, blob, node, tmp):
    """`node --check` every non-trivial inline <script>; returns blocks checked."""
    n = 0
    for m in SCRIPT_RE.finditer(blob):
        body = m.group(1)
        if len(body.strip()) < 40:
            continue
        n += 1
        p = os.path.join(tmp, "blk_%s_%d.js" % (re.sub(r"[^A-Za-z0-9]+", "_", rel), n))
        with open(p, "wb") as f:
            f.write(body)
        r = subprocess.run([node, "--check", p], capture_output=True, text=True)
        if r.returncode != 0:
            die("%s: <script> block %d fails node --check (stale/truncated mount copy?)\n%s"
                % (rel, n, (r.stderr or "").strip()[:400]))
    return n


def lint_dictionary(path):
    """Gate zone_dictionary.json through dict_lint's structural contract.

    normalize.py fails loud on an unknown code at ingest, but nothing else
    guards the dictionary's OWN internal consistency; this makes a structurally
    corrupt dict fatal before it can ship. Returns the number of contract
    checks that passed; dies (exit 2) on the first set of violations.
    """
    try:
        from dict_lint import check_dict
    except Exception as e:
        die("dictionary integrity gate unavailable - cannot import dict_lint: %s" % e)
    d = load_json(path, "zone dictionary")
    results = list(check_dict(d))
    fails = [msg for ok, msg in results if not ok]
    if fails:
        head = "; ".join(fails[:5]) + ("..." if len(fails) > 5 else "")
        die("zone_dictionary.json fails dict_lint (%d of %d contract checks): %s"
            % (len(fails), len(results), head))
    return len(results)


def collect(root):
    """Validate the site tree; return (files, data, notes)."""
    root = os.path.abspath(root)
    node = shutil.which("node")
    if not node:
        die("node binary not found - required for <script> integrity checks")
    for rel in REQUIRED:
        if not os.path.isfile(os.path.join(root, rel)):
            die("required file missing: " + rel)
    dict_checks = lint_dictionary(os.path.join(root, "data-in", "zone_dictionary.json"))
    ship = list(REQUIRED)
    data = {"chunks": 0, "features": 0, "regencies": [], "vintages": set(),
            "desa": 0, "scripts": 0, "dict_checks": dict_checks}
    notes = []
    idx_entries = {}
    idxp = os.path.join(root, KEC, "index.json")
    if os.path.isfile(idxp):
        idx = load_json(idxp, "chunk index")
        if not isinstance(idx, list):
            die("index.json must be a JSON array")
        ship.append(KEC + "/index.json")
        for e in idx:
            fn = str(e.get("file", ""))
            if not fn or "/" in fn or "\\" in fn:
                die("index entry has a bad file name: %r" % fn)
            if not os.path.isfile(os.path.join(root, KEC, fn)):
                die("index.json lists a chunk missing on disk: " + fn)
            ship.append(KEC + "/" + fn)
            idx_entries[fn] = e
            data["chunks"] += 1
            data["features"] += int(e.get("features", 0))
            if e.get("regency"):
                data["regencies"].append(e["regency"])
            data["desa"] += len(e.get("desa") or [])
        data["regencies"] = sorted(set(data["regencies"]))
        stray = sorted(f for f in os.listdir(os.path.join(root, KEC))
                       if f.endswith(".geojson") and f not in idx_entries)
        if stray:
            head = ", ".join(stray[:5]) + ("..." if len(stray) > 5 else "")
            notes.append("NOT shipped - %d chunk file(s) in %s/ not listed in index.json: %s"
                         % (len(stray), KEC, head))
    else:
        notes.append("no merged zoning data yet (%s/index.json absent) - "
                     "plat2.html ships with its honest empty state" % KEC)
    wmsp = os.path.join(root, WMSREG)
    if os.path.isfile(wmsp):
        wj = load_json(wmsp, "wms overlay registry")
        if not isinstance(wj, dict) or not isinstance(wj.get("overlays"), list):
            die("wms_overlays.json does not match viewer contract v1 (dict with overlays[])")
        ship.append(WMSREG)
        notes.append("wms overlay registry shipped - %d overlay(s)" % len(wj["overlays"]))
    bmp = os.path.join(root, BASEMAP)
    if os.path.isfile(bmp):
        bm = load_json(bmp, "basemap")
        if not isinstance(bm, dict) or bm.get("type") != "Topology":
            t = bm.get("type") if isinstance(bm, dict) else type(bm).__name__
            die("basemap is not TopoJSON (type=%r)" % t)
        ship.append(BASEMAP)
    else:
        notes.append("basemap absent (island underlay stays off) - "
                     "see WAITING ON THOR in ZONING-PROGRESS.md")
    files = []
    with tempfile.TemporaryDirectory(prefix="deploy_chk_") as tmp:
        for rel in ship:
            with open(os.path.join(root, rel), "rb") as f:
                blob = f.read()
            mark = FRESHNESS.get(rel)
            if mark and mark not in blob:
                die("%s looks STALE: freshness marker %r not found. The OneDrive "
                    "mount serves outdated bytes for Windows-edited files - wait "
                    "for sync (or update FRESHNESS if the marker legitimately "
                    "moved), then rerun." % (rel, mark.decode()))
            if rel.endswith(".html"):
                data["scripts"] += check_scripts(rel, blob, node, tmp)
            if rel.startswith(KEC) and rel.endswith(".geojson"):
                fn = rel.rsplit("/", 1)[1]
                try:
                    fc = json.loads(blob)
                except json.JSONDecodeError as ex:
                    die("chunk %s is not valid JSON (%s)" % (fn, ex))
                nf = len(fc.get("features", []))
                want = int(idx_entries[fn].get("features", -1))
                if fc.get("type") != "FeatureCollection" or nf != want:
                    die("chunk %s does not match index.json (type=%r, features %d vs %d)"
                        % (fn, fc.get("type"), nf, want))
                data["vintages"] |= set(m.group(1).decode("utf-8", "replace")
                                        for m in VINTAGE_RE.finditer(blob))
            files.append({"rel": rel, "bytes": len(blob),
                          "sha": hashlib.sha256(blob).hexdigest()[:12], "blob": blob})
    return files, data, notes


def version_tag(data, when):
    if data["chunks"] == 0:
        tag = "nodata"
    else:
        vs = sorted(data["vintages"])
        if not vs:
            tag = "vunstamped"
        elif len(vs) == 1:
            tag = "v" + slug(vs[0])
        else:
            tag = "v%s-to-%s" % (slug(vs[0]), slug(vs[-1]))
    return "%s_%s_c%d" % (when.strftime("%Y-%m-%d"), tag, data["chunks"])


def manifest_md(ver, when, files, data, notes):
    L = ["# PULAU Bali - Cloudflare deploy manifest", ""]
    L.append("- version: **%s**" % ver)
    L.append("- built: %s" % when.strftime("%Y-%m-%dT%H:%M:%SZ"))
    if data["chunks"]:
        L.append("- zoning data: %d kecamatan chunk(s) - %d features - regencies %d/9 (%s) - %d desa listed"
                 % (data["chunks"], data["features"], len(data["regencies"]),
                    ", ".join(data["regencies"]), data["desa"]))
        L.append("- data vintages: %s" % (", ".join(sorted(data["vintages"])) or "(none stamped)"))
    else:
        L.append("- zoning data: none merged yet - Plat II shows its honest empty state")
    L.append("- integrity: %d inline <script> block(s) node --check OK; freshness markers verified in %s"
             % (data["scripts"], ", ".join(sorted(FRESHNESS))))
    L.append("- dictionary integrity: zone_dictionary.json passes dict_lint (%d structural contract checks) before ship"
             % data.get("dict_checks", 0))
    L.append("- excluded by design: harvester.html (local data-entry tool), pipeline/ sources, planning ledgers")
    if notes:
        L += ["", "## notes", ""]
        L += ["- " + n for n in notes]
    L += ["", "## files", "", "| file | bytes | sha256/12 |", "|---|---:|---|"]
    for f in sorted(files, key=lambda x: x["rel"]):
        L.append("| %s | %d | %s |" % (f["rel"], f["bytes"], f["sha"]))
    L += ["", "_total: %d files - %d bytes uncompressed_"
          % (len(files), sum(f["bytes"] for f in files)),
          "", "Screening only - verify zoning at GISTARU/OSS before transacting.", ""]
    return "\n".join(L)


def build(root, outdir=None):
    when = datetime.datetime.now(datetime.timezone.utc)
    files, data, notes = collect(root)
    ver = version_tag(data, when)
    root = os.path.abspath(root)
    outdir = outdir or os.path.join(root, "pipeline", "out", "deploy")
    os.makedirs(outdir, exist_ok=True)
    man = manifest_md(ver, when, files, data, notes)
    zp = os.path.join(outdir, "pulau-bali_%s.zip" % ver)
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(files, key=lambda x: x["rel"]):
            z.writestr(f["rel"], f["blob"])
        z.writestr("DEPLOY-MANIFEST.md", man)
    with open(os.path.join(outdir, "DEPLOY-MANIFEST.md"), "w", encoding="utf-8") as f:
        f.write(man)
    print("deploy package: " + zp)
    print("  version %s - %d files + manifest - %d bytes zipped"
          % (ver, len(files), os.path.getsize(zp)))
    for n in notes:
        print("  note: " + n)
    return zp, ver, files, data, notes


def selftest():
    cnt = [0]

    def ok(cond, msg):
        cnt[0] += 1
        print("  %s %2d - %s" % ("ok" if cond else "FAIL", cnt[0], msg))
        if not cond:
            sys.exit(1)

    def html(marker_js):
        return ("<!doctype html><title>t</title><script>\n%s\n"
                "// padding so the block clears the triviality threshold\n"
                "</script>\n" % marker_js)

    def vdict(version=2.3):
        """A full dict_lint-valid zone dictionary (so the integrity gate passes);
        version is a float so the FRESHNESS marker '"version": 2.3' can be tuned."""
        return {
            "meta": {"version": version},
            "verdict_scale": {"yes": "y", "conditional": "c", "no": "n"},
            "aliases": {"common_source_variants": {"_comment": "x"},
                        "demo_zoning_html": {"_comment": "x"}},
            "zones": {
                "K": {"group": "budidaya", "name_id": "Perdagangan",
                      "name_en": "Commerce", "verdict": "yes", "vt": "v",
                      "note": "n", "pit": "p", "color": "rgba(1,2,3,0.9)",
                      "confidence": "standard", "subzone_policy": "enumerated"},
            },
        }

    def mkroot(td, with_data=False, basemap=False):
        r = os.path.join(td, "site")
        if os.path.isdir(r):
            shutil.rmtree(r)
        os.makedirs(os.path.join(r, "data-in"))

        def wr(rel, s):
            with open(os.path.join(r, rel), "w", encoding="utf-8") as f:
                f.write(s)
        wr("index.html", html("var PLAT2_LINKS = {probe: 1};"))
        wr("plat2.html", html("var REG_STATUS = {probe: 1}; function wmsGetMapUrl(a, b) { return [a, b]; }"))
        wr("zoning.html", "<!doctype html><title>demo</title>\n")
        wr("_headers", "/*\n  X-Test: 1\n")
        wr("_redirects", "/* /index.html 200\n")
        wr(os.path.join("data-in", "zone_dictionary.json"), json.dumps(vdict()))
        if with_data:
            kd = os.path.join(r, KEC)
            os.makedirs(kd)

            def chunk(fn, vint, nfeat):
                ft = {"type": "Feature",
                      "properties": {"zone_code": "K", "vintage": vint,
                                     "regency": "Badung", "kecamatan": "Kuta",
                                     "desa": "Kuta"},
                      "geometry": {"type": "Polygon",
                                   "coordinates": [[[115.16, -8.72], [115.17, -8.72],
                                                    [115.17, -8.71], [115.16, -8.72]]]}}
                with open(os.path.join(kd, fn), "w", encoding="utf-8") as f:
                    json.dump({"type": "FeatureCollection", "features": [ft] * nfeat}, f)
            chunk("badung__kuta.geojson", "2023", 2)
            chunk("badung__kuta-utara.geojson", "2021-2041", 3)
            idx = [{"file": "badung__kuta.geojson", "regency": "Badung",
                    "kecamatan": "Kuta", "features": 2,
                    "bbox": [115.16, -8.72, 115.17, -8.71], "desa": ["Kuta"]},
                   {"file": "badung__kuta-utara.geojson", "regency": "Badung",
                    "kecamatan": "Kuta Utara", "features": 3,
                    "bbox": [115.16, -8.72, 115.17, -8.71],
                    "desa": ["Canggu", "Tibubeneng"]}]
            with open(os.path.join(kd, "index.json"), "w", encoding="utf-8") as f:
                json.dump(idx, f)
        if with_data:
            os.makedirs(os.path.join(r, os.path.dirname(WMSREG)), exist_ok=True)
            with open(os.path.join(r, WMSREG), "w", encoding="utf-8") as f:
                json.dump({"_contract": "plat2 wms overlay registry v1",
                           "overlays": [{"base": "https://x.example/wms", "kind": "wms"}]}, f)
        if basemap:
            with open(os.path.join(r, BASEMAP), "w", encoding="utf-8") as f:
                json.dump({"type": "Topology", "objects": {}, "arcs": []}, f)
        return r

    def expect_fatal(label, r, td, sub):
        try:
            build(r, outdir=os.path.join(td, sub))
            ok(False, label + " must be fatal")
        except SystemExit as e:
            ok(e.code == 2, label + " -> exit 2")

    print("selftest: build_deploy.py")
    with tempfile.TemporaryDirectory(prefix="deploy_st_") as td:
        r = mkroot(td)
        zp, ver, files, data, notes = build(r, outdir=os.path.join(td, "outA"))
        ok(ver.endswith("_nodata_c0"), "A: version tag ends _nodata_c0 (%s)" % ver)
        names = set(zipfile.ZipFile(zp).namelist())
        ok(names == {"index.html", "plat2.html", "zoning.html", "_headers",
                     "_redirects", "data-in/zone_dictionary.json",
                     "DEPLOY-MANIFEST.md"},
           "A: zip = 6 site files + manifest")
        ok(any("honest empty state" in x for x in notes), "A: no-data note present")
        ok(any("basemap absent" in x for x in notes), "A: basemap waiting-on-Thor note present")

        r = mkroot(td, with_data=True, basemap=True)
        zp, ver, files, data, notes = build(r, outdir=os.path.join(td, "outB"))
        ok("v2021-2041-to-2023" in ver and ver.endswith("_c2"),
           "B: version carries vintage range + chunk count (%s)" % ver)
        names = set(zipfile.ZipFile(zp).namelist())
        ok(KEC + "/index.json" in names and KEC + "/badung__kuta.geojson" in names
           and KEC + "/badung__kuta-utara.geojson" in names,
           "B: chunks shipped at the viewer's fetch path")
        ok(BASEMAP in names, "B: basemap shipped")
        ok(WMSREG in names, "B: wms overlay registry shipped at the viewer's fetch path")
        ok(data["features"] == 5 and data["regencies"] == ["Badung"] and data["desa"] == 3,
           "B: data totals read from index.json")
        man = zipfile.ZipFile(zp).read("DEPLOY-MANIFEST.md").decode("utf-8")
        ok("| index.html |" in man and "sha256/12" in man, "B: manifest has the file/sha table")
        ok("freshness markers verified in data-in/zone_dictionary.json, index.html, plat2.html" in man,
           "B: manifest freshness line covers the dict release gate")
        ok("passes dict_lint" in man and data["dict_checks"] > 0,
           "B: manifest records the dict_lint integrity gate (%d checks)" % data["dict_checks"])
        ok(not any("basemap absent" in x for x in notes), "B: no basemap note when it ships")

        r = mkroot(td, with_data=True)
        with open(os.path.join(r, WMSREG), "w", encoding="utf-8") as f:
            json.dump({"overlays": "not-a-list"}, f)
        expect_fatal("malformed wms registry", r, td, "outWMS")
        with open(os.path.join(r, WMSREG), "w", encoding="utf-8") as f:
            json.dump({"_contract": "plat2 wms overlay registry v1", "overlays": []}, f)
        with open(os.path.join(r, KEC, "stray.geojson"), "w") as f:
            f.write('{"type":"FeatureCollection","features":[]}')
        zp, ver, files, data, notes = build(r, outdir=os.path.join(td, "outC"))
        ok(KEC + "/stray.geojson" not in set(zipfile.ZipFile(zp).namelist()),
           "C: unlisted chunk not shipped")
        ok(any("not listed in index.json" in x for x in notes),
           "C: unlisted chunk warned in notes")

        r = mkroot(td, with_data=True)
        os.remove(os.path.join(r, KEC, "badung__kuta.geojson"))
        expect_fatal("D: index lists a chunk missing on disk", r, td, "outD")

        r = mkroot(td)
        with open(os.path.join(r, "data-in", "zone_dictionary.json"), "w") as f:
            f.write("{broken")
        expect_fatal("E: corrupt zone dictionary", r, td, "outE")

        r = mkroot(td)
        os.remove(os.path.join(r, "_redirects"))
        expect_fatal("F: missing required _redirects", r, td, "outF")

        r = mkroot(td)
        with open(os.path.join(r, BASEMAP), "w") as f:
            json.dump({"type": "FeatureCollection", "features": []}, f)
        expect_fatal("G: basemap that is not TopoJSON", r, td, "outG")

        r = mkroot(td)
        with open(os.path.join(r, "plat2.html"), "w") as f:
            f.write(html("var wmsGetMapUrl = 1; function chunkEvictPlan(a, b) { return [a, b"))
        expect_fatal("H: plat2.html script fails node --check (truncation)", r, td, "outH")

        r = mkroot(td)
        with open(os.path.join(r, "index.html"), "w") as f:
            f.write(html("var OLD_VERSION_without_marker = 1; // pre-6.15 copy"))
        expect_fatal("I1: index.html missing freshness marker", r, td, "outI1")

        r = mkroot(td)
        with open(os.path.join(r, "plat2.html"), "w") as f:
            f.write(html("var oldViewer = 1; // no eviction planner here"))
        expect_fatal("I2: plat2.html missing freshness marker", r, td, "outI2")

        r = mkroot(td)
        with open(os.path.join(r, "data-in", "zone_dictionary.json"), "w") as f:
            json.dump(vdict(version=2.2), f)  # structurally valid but stale vintage
        expect_fatal("I3: stale zone dictionary from an old staged root", r, td, "outI3")

        # J: dict passes freshness (version 2.3) but is structurally corrupt -
        # dict_lint must catch it (the class freshness alone cannot see).
        r = mkroot(td)
        bad = vdict()
        bad["zones"]["K"]["group"] = "other"  # off the {lindung,budidaya} scale
        with open(os.path.join(r, "data-in", "zone_dictionary.json"), "w") as f:
            json.dump(bad, f)
        expect_fatal("J: structurally-broken dictionary caught by dict_lint gate", r, td, "outJ")

        # J2: a nested-draft dict (the exact meta.history collision) - no top-level
        # 'zones' key at all - must also die on the gate, not slip through.
        r = mkroot(td)
        with open(os.path.join(r, "data-in", "zone_dictionary.json"), "w") as f:
            json.dump({"meta": {"version": 2.3}, "K": {"name_en": "Commerce"}}, f)
        expect_fatal("J2: nested-draft dict missing top-level zones caught by gate", r, td, "outJ2")
    print("SELFTEST PASS %d/%d" % (cnt[0], cnt[0]))


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(
        description="Assemble the PULAU Bali Cloudflare Pages deploy package (Phase 6.17).")
    ap.add_argument("--root", default=os.path.normpath(os.path.join(here, "..")),
                    help="site root containing index.html (default: the folder above pipeline/)")
    ap.add_argument("--out", default=None,
                    help="output folder (default: <root>/pipeline/out/deploy)")
    ap.add_argument("--selftest", action="store_true",
                    help="run on synthetic fixtures in a temp dir; touches no project files")
    a = ap.parse_args()
    if a.selftest:
        selftest()
    else:
        build(a.root, a.out)


if __name__ == "__main__":
    main()
