#!/usr/bin/env python3
"""Plat II seam test: merge.py chunk/index output -> plat2.html viewer consumption.

Companion to test_seam.py (harvester->normalize) and test_wms_seam.py (wms registry->
viewer). This pins the BIGGEST remaining shared-assumption seam: merge.py WRITES
out/kecamatan/index.json + per-kecamatan chunk GeoJSONs, plat2.html CONSUMES them
(fetch paths, index entry fields, chunk feature properties, dictionary join). Each side
has its own suite (merge --selftest 19/19, viewer harness 58/58) on ITS OWN fixtures;
neither proves the handshake. A silent field rename or path drift here = an EMPTY
viewer at the first real Badung delivery - the worst possible moment to find out.

What runs:
  1. static path seam - the viewer's ROOT / DICT_URL literals are asserted equal to the
     site-relative paths merge.py actually writes (composed from merge.py's own bytes);
  2. property seam - every `p.<field>` the viewer dereferences on chunk features is
     asserted to be a member of merge's REQUIRED+OPTIONAL whitelist (parsed via ast from
     merge bytes), and the viewer's full p.* surface is enumerated so a NEW viewer read
     fails loud here until both lists are updated deliberately;
  3. live seam - the REAL merge.py runs on synthetic normalized fixtures (built with
     merge's own selftest helpers, /tmp only, real dictionary) and the REAL viewer PURE
     fns (searchIndexDesaCands, chunkEvictPlan - extracted from true plat2.html bytes)
     consume the resulting index.json VERBATIM under node;
  4. dictionary join seam - every zone_code merge emits must resolve in the real
     zone_dictionary.json with the fields the viewer dereferences unguarded
     (color #rrggbb for rgbaParts, verdict within the viewer's own VORD keys, names);
  5. negative controls - tampered index key, doctored REQUIRED list, and a synthetic
     new viewer read must each fail loudly.

plat2.html source of truth (the OneDrive mount serves it stale/truncated for long
stretches - see ZONING-PROGRESS.md): explicit path argument if given (must carry the
SEARCH+EVICT PURE blocks), else the newest pipeline/out/deploy/pulau-bali_*.zip member
plat2.html verified (sha256/12 + size) against the zip's OWN embedded DEPLOY-MANIFEST.md.

Fixtures are synthetic squares with SELFTEST provenance - never real zoning geometry,
never written anywhere but a temp dir. Zero geometry implications for the site.

Run: python3 test_viewer_seam.py [plat2.html] [--pipeline-dir DIR]
Deps: shapely+pyproj (merge.py's own), node. Exit 0 pass / 1 fail.
"""
import argparse, ast, glob, hashlib, json, os, posixpath, re, subprocess, sys, tempfile, zipfile

B_SEARCH = ("/*SEARCH-PURE-BEGIN*/", "/*SEARCH-PURE-END*/")
B_EVICT = ("/*EVICT-PURE-BEGIN*/", "/*EVICT-PURE-END*/")

RESULTS = []
def log(m): print(m, flush=True)
def check(name, ok, note=""):
    RESULTS.append(bool(ok))
    log(("  [PASS] " if ok else "  [FAIL] ") + name + ((" - " + note) if (note and not ok) else ""))
def abort(msg):
    print("ABORT: " + msg, file=sys.stderr, flush=True)
    raise SystemExit(1)

# Every chunk-feature property the viewer dereferences as `p.<name>` (render, legend,
# dossier). Update DELIBERATELY together with plat2.html + merge.py REQUIRED/OPTIONAL:
# the discovery pin below fails until this list matches the viewer's real p.* surface.
VIEWER_PROP_READS = [
    "zone_code", "zone_code_src", "authority", "regulation", "vintage", "retrieved",
    "source", "source_layer", "regency", "kecamatan", "desa", "kdb", "klb", "kdh", "gsb",
]
# p.* names in plat2.html that are NOT chunk properties (locals: rgbaParts products,
# URLSearchParams, projected points, array method). Keep exact - drift = review.
EXPECTED_NONPROP = {"r", "g", "b", "set", "toString", "x", "y", "map"}

# Index entry fields the viewer reads (data contract comment, plat2.html ~line 280).
INDEX_FIELDS = {"file", "regency", "kecamatan", "features", "bbox", "desa"}

def load_plat2(arg_path, pipe):
    if arg_path:
        with open(arg_path, encoding="utf-8") as f:
            src = f.read()
        if B_SEARCH[0] not in src or B_EVICT[0] not in src:
            abort(arg_path + " lacks SEARCH/EVICT PURE blocks - stale/truncated bytes? "
                  "(mount reads of plat2.html are often stale; use the deploy zip default)")
        check("plat2 source: explicit path carries SEARCH+EVICT PURE blocks", True)
        return src, arg_path
    zips = sorted(glob.glob(os.path.join(pipe, "out", "deploy", "pulau-bali_*.zip")))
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
    if B_SEARCH[0] not in src or B_EVICT[0] not in src:
        abort("newest deploy zip (%s) predates the search/evict blocks - pass a fresher path" % zp)
    return src, os.path.basename(zp) + ":plat2.html"

def block(src, marks, what):
    i = src.find(marks[0]); j = src.find(marks[1])
    if i < 0 or j < 0 or j <= i:
        abort("cannot extract " + what + " block - truncated plat2 bytes?")
    return src[i:j + len(marks[1])]

def merge_lists(merge_src):
    """REQUIRED/OPTIONAL parsed from merge.py's own bytes (never hand-copied)."""
    out = []
    for name in ("REQUIRED", "OPTIONAL"):
        m = re.search(name + r"\s*=\s*(\[[^\]]*\])", merge_src, re.S)
        if not m:
            abort("merge.py bytes lack the %s list - stale/truncated copy?" % name)
        out.append(ast.literal_eval(m.group(1)))
    return out[0], out[1]

def discovery(plat2_src):
    """The viewer's entire p.* member surface."""
    return set(re.findall(r"\bp\.([a-zA-Z_][a-zA-Z0-9_]*)", plat2_src))

def prop_pins(plat2_src, whitelist):
    """(ok, note): every viewer read is fed by merge; discovery surface is exhaustive."""
    missing = [n for n in VIEWER_PROP_READS if ("p." + n) not in plat2_src]
    if missing:
        return False, "VIEWER_PROP_READS entries not found in viewer bytes: %s" % missing
    unfed = [n for n in VIEWER_PROP_READS if n not in whitelist]
    if unfed:
        return False, "viewer reads merge never emits: %s" % unfed
    disc = discovery(plat2_src)
    expected = set(VIEWER_PROP_READS) | EXPECTED_NONPROP
    if disc != expected:
        return False, "p.* surface drift: new=%s gone=%s (update the lists deliberately)" % (
            sorted(disc - expected), sorted(expected - disc))
    return True, ""

def walk_coords(c, xs, ys):
    if isinstance(c[0], (int, float)):
        xs.append(c[0]); ys.append(c[1])
    else:
        for k in c:
            walk_coords(k, xs, ys)

JS_HARNESS = r'''
'use strict';
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const api = (new Function(src +
  '\nreturn { searchIndexDesaCands: searchIndexDesaCands, chunkEvictPlan: chunkEvictPlan };'))();
const INDEX = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const EXP = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
let bad = 0;
function check(name, ok) {
  if (ok) { console.log('  [PASS] node: ' + name); } else { bad++; console.log('  [FAIL] node: ' + name); }
}
check('index parses as a non-empty array (3 chunks)', Array.isArray(INDEX) && INDEX.length === 3);
check('every entry: desa is an ARRAY (viewer line "Array.isArray(c.desa)" silently drops non-arrays)',
  INDEX.every(function (c) { return Array.isArray(c.desa); }));
const byFile = {}; INDEX.forEach(function (c) { byFile[c.file] = c; });

// ---- searchIndexDesaCands on the VERBATIM real index ----
const seen = new Set();
const cands = api.searchIndexDesaCands(INDEX, seen);
check('desa candidates: one per (desa,kecamatan) pair = 3', cands.length === 3);
check('all candidates kind=desa with ctx/file/bbox lifted from their index entry',
  cands.every(function (c) {
    const e = byFile[c.file];
    return c.kind === 'desa' && !!e && c.ctx === e.kecamatan &&
      JSON.stringify(c.bboxes) === JSON.stringify([e.bbox]);
  }));
check('unicode desa survives merge->index.json->node byte-exact',
  cands.some(function (c) { return c.name === EXP.unicode; }));
check('seen mutated: identical second call yields zero new candidates',
  api.searchIndexDesaCands(INDEX, seen).length === 0);

// ---- chunkEvictPlan on records shaped exactly like evictBudget() builds them ----
function loaded() {
  return INDEX.map(function (c) {
    return { file: c.file, bbox: c.bbox, features: c.features, seen: EXP.seen[c.file] };
  });
}
const ub = byFile[EXP.files.ub].bbox;
const vProt = { w: ub[0], e: ub[2], s: ub[1], n: ub[3] };
const p1 = api.chunkEvictPlan(loaded(), vProt, { marginFrac: 0.25, maxChunks: 1, maxFeats: 99999 });
check('protection: chunk under the view is never evicted even while over budget',
  p1.indexOf(EXP.files.ub) < 0);
check('chunk budget: evicts oldest-seen first until within budget',
  JSON.stringify(p1) === JSON.stringify([EXP.files.ku, EXP.files.ks]));
const vFar = { w: 114.35, e: 114.37, s: -9.15, n: -9.13 };
const p2 = api.chunkEvictPlan(loaded(), vFar, { marginFrac: 0.25, maxChunks: 99, maxFeats: 1 });
check('feature budget: evicts oldest-seen until features fit (stops when satisfied)',
  JSON.stringify(p2) === JSON.stringify([EXP.files.ku, EXP.files.ub]));
check('determinism: identical inputs give identical plans',
  JSON.stringify(api.chunkEvictPlan(loaded(), vFar, { marginFrac: 0.25, maxChunks: 99, maxFeats: 1 })) ===
  JSON.stringify(p2));
check('within budgets: empty plan',
  api.chunkEvictPlan(loaded(), vFar, { marginFrac: 0.25, maxChunks: 24, maxFeats: 20000 }).length === 0);
console.log('node leg: ' + (bad ? bad + ' FAIL' : 'all green'));
process.exit(bad ? 1 : 0);
'''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plat2", nargs="?", default=None,
                    help="optional plat2.html path (default: newest deploy zip member)")
    ap.add_argument("--pipeline-dir", default=os.path.dirname(os.path.abspath(__file__)))
    args = ap.parse_args()
    pipe = os.path.abspath(args.pipeline_dir)

    log("== viewer seam: merge.py out/kecamatan contract -> plat2.html ==")
    plat2_src, plat2_from = load_plat2(args.plat2, pipe)
    log("  plat2 bytes: " + plat2_from)

    merge_path = os.path.join(pipe, "merge.py")
    if not os.path.exists(merge_path):
        abort("merge.py not found under " + pipe)
    with open(merge_path, encoding="utf-8") as f:
        merge_src = f.read()
    for anchor in ('REQUIRED = [', 'OPTIONAL = [', '"kecamatan"', '"index.json"',
                   'os.path.join(HERE, "out")', 'index.append({"file": fn'):
        if anchor not in merge_src:
            abort("merge.py bytes lack anchor %r - stale/truncated mount copy?" % anchor)
    check("merge.py bytes carry all structural anchors (stale-copy guard)", True)

    # ---- 1. path seam, composed from both sides' live bytes ----
    m = re.search(r"const ROOT = [^;]*: '([^']+)';", plat2_src)
    root_lit = m.group(1) if m else None
    merge_side = posixpath.join("pipeline", "out", "kecamatan") + "/"
    check("viewer ROOT == site path merge writes (pipeline/out/kecamatan/)",
          root_lit == merge_side, "viewer says %r" % root_lit)
    check("viewer fetches ROOT + 'index.json' (merge's index filename)",
          "fetch(ROOT + 'index.json')" in plat2_src)
    check("viewer fetches ROOT + c.file (merge index 'file' values are the chunk URLs)",
          "fetch(ROOT + c.file)" in plat2_src)
    m = re.search(r"const DICT_URL = '([^']+)';", plat2_src)
    dict_lit = m.group(1) if m else None
    m = re.search(r'DICT_PATH = os\.path\.normpath\(os\.path\.join\(HERE, "\.\."'
                  r', "([^"]+)", "([^"]+)"\)\)', merge_src)
    merge_dict = posixpath.join(m.group(1), m.group(2)) if m else None
    check("viewer DICT_URL == the dictionary merge validates against (site-relative)",
          dict_lit is not None and dict_lit == merge_dict,
          "viewer %r vs merge %r" % (dict_lit, merge_dict))

    # ---- 2. property seam ----
    required, optional = merge_lists(merge_src)
    whitelist = set(required) | set(optional)
    ok, note = prop_pins(plat2_src, whitelist)
    check("every viewer p.* read is fed by merge's whitelist + surface is exhaustive", ok, note)

    # ---- 3. real merge on synthetic fixtures; real index into real PURE fns ----
    sys.path.insert(0, pipe)
    import merge as M
    for h in ("_sq", "_ft", "_fc", "_wr", "merge"):
        if not hasattr(M, h):
            abort("merge.py no longer exposes %s - update this test with it" % h)
    UNI = "Tés—Désa Uji"   # unicode desa fixture (synthetic, marked SELFTEST)
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "out"); os.makedirs(out)
        M._wr(out, "_seam-rdtr", M._fc([
            M._ft(M._sq(115.16, -8.84, 0.012), "W", "rdtr", "Badung", "Kuta Selatan",
                  "seam-fixture", "rdtr_pr", "A1", desa="Jimbaran")], "2026-07-07"))
        M._wr(out, "_seam-rtrw", M._fc([
            M._ft(M._sq(115.17, -8.72, 0.010), "PS", "rtrw_kab", "Badung", "Kuta",
                  "seam-fixture", "pola_ruang", "B1"),
            M._ft(M._sq(115.25, -8.52, 0.011), "P", "rtrw_kab", "Gianyar", "Ubud",
                  "seam-fixture", "pola_ruang", "D1", desa=UNI),
            M._ft(M._sq(115.27, -8.51, 0.009), "W", "rtrw_kab", "Gianyar", "Ubud",
                  "seam-fixture", "pola_ruang", "D2", desa=" " + UNI + " ")], "2026-07-07"))
        M._wr(out, "_seam-prov", M._fc([
            M._ft(M._sq(115.29, -8.53, 0.008), "PS", "rtrw_prov", "Gianyar", "Ubud",
                  "seam-fixture", "struktur", "D3", desa="Peliatan")], "2026-07-07"))
        try:
            rc = M.merge(out_dir=out) or 0
        except SystemExit as e:
            rc = e.code if isinstance(e.code, int) else 1
        idxp = os.path.join(out, "kecamatan", "index.json")
        check("real merge runs green on the fixtures (real dictionary)",
              rc == 0 and os.path.exists(idxp), "rc=%s" % rc)
        if rc != 0 or not os.path.exists(idxp):
            abort("cannot continue without a merge output")
        with open(idxp, encoding="utf-8") as f:
            index = json.load(f)

        check("index entry key-set == exactly the fields the viewer reads",
              all(set(e) == INDEX_FIELDS for e in index),
              "got %s" % sorted(set().union(*(set(e) for e in index))))
        slug_re = re.compile(r"^[a-z0-9][a-z0-9_-]*\.geojson$")
        chunks = {}
        for e in index:
            with open(os.path.join(out, "kecamatan", e["file"]), encoding="utf-8") as f:
                chunks[e["file"]] = json.load(f)
        check("chunk filenames: URL-safe slugs, basename-only, files exist",
              all(slug_re.match(e["file"]) for e in index))
        check("index features == actual per-chunk feature count",
              all(e["features"] == len(chunks[e["file"]]["features"]) for e in index))
        bbox_ok = True
        for e in index:
            xs, ys = [], []
            for ft in chunks[e["file"]]["features"]:
                walk_coords(ft["geometry"]["coordinates"], xs, ys)
            got = [round(min(xs), 5), round(min(ys), 5), round(max(xs), 5), round(max(ys), 5)]
            if [round(v, 5) for v in e["bbox"]] != got or not (
                    e["bbox"][0] < e["bbox"][2] and e["bbox"][1] < e["bbox"][3]):
                bbox_ok = False
        check("index bbox == recomputed chunk bounds [w,s,e,n] (feeds evict protection + flight)",
              bbox_ok)
        by_kec = {e["kecamatan"]: e for e in index}
        check("desa[] contract: dedup+strip+sort, [] when absent, unicode intact",
              by_kec.get("Kuta Selatan", {}).get("desa") == ["Jimbaran"]
              and by_kec.get("Kuta", {}).get("desa") == []
              and by_kec.get("Ubud", {}).get("desa") == ["Peliatan", UNI])
        check("chunk feature properties == merge whitelist exactly (viewer's full menu)",
              all(set(ft["properties"]) == whitelist
                  for c in chunks.values() for ft in c["features"]))

        # ---- 4. dictionary join seam (the real dict, all 59 + the emitted codes) ----
        with open(os.path.join(pipe, "..", "data-in", "zone_dictionary.json"),
                  encoding="utf-8") as f:
            zones = json.load(f)["zones"]
        m = re.search(r"const VORD = \{([^}]*)\}", plat2_src)
        vord = set(re.findall(r"(\w+)\s*:", m.group(1))) if m else set()
        check("viewer VORD parsed from live bytes (verdict order table)",
              vord == {"yes", "conditional", "no"}, "got %s" % sorted(vord))
        emitted = {ft["properties"]["zone_code"] for c in chunks.values() for ft in c["features"]}
        check("every emitted zone_code resolves in the real dictionary (viewer join key)",
              emitted <= set(zones), "unresolved: %s" % sorted(emitted - set(zones)))
        # color grammar = the viewer's OWN rgbaParts regex, extracted from live bytes
        # (unparseable color -> rgbaParts falls back to one sage tint for every zone:
        #  silent visual bug, so parseability is pinned here). JS pattern is re-compatible.
        m = re.search(r"const rgbaParts = c => \{\s*\n\s*const m = /(.+?)/\.exec", plat2_src)
        if not m:
            abort("cannot extract the rgbaParts color regex from plat2 bytes")
        colre = re.compile(m.group(1))
        bad = [k for k, z in zones.items() if not (
            colre.search(str(z.get("color", ""))) and z.get("verdict") in vord
            and str(z.get("name_id", "")).strip() and str(z.get("name_en", "")).strip())]
        check("all %d dict zones parse under the viewer's own color grammar + verdict in VORD + names"
              % len(zones), not bad, "bad entries: %s" % bad[:8])

        # ---- node leg: real PURE fns over the verbatim real index ----
        blocks = block(plat2_src, B_EVICT, "EVICT") + "\n" + block(plat2_src, B_SEARCH, "SEARCH")
        bpath = os.path.join(tmp, "blocks.js")
        with open(bpath, "w", encoding="utf-8") as f:
            f.write(blocks)
        hpath = os.path.join(tmp, "harness.js")
        with open(hpath, "w", encoding="utf-8") as f:
            f.write(JS_HARNESS)
        files = {"ks": by_kec["Kuta Selatan"]["file"], "ku": by_kec["Kuta"]["file"],
                 "ub": by_kec["Ubud"]["file"]}
        expect = {"unicode": UNI, "files": files,
                  "seen": {files["ku"]: 1, files["ub"]: 2, files["ks"]: 3}}
        epath = os.path.join(tmp, "expect.json")
        with open(epath, "w", encoding="utf-8") as f:
            json.dump(expect, f, ensure_ascii=False)
        r = subprocess.run(["node", hpath, bpath, idxp, epath],
                           capture_output=True, text=True)
        sys.stdout.write(r.stdout)
        if r.stderr.strip():
            sys.stdout.write("  [node stderr] " + r.stderr.strip()[:400] + "\n")
        check("node leg green (real index through real viewer fns)", r.returncode == 0)

        # ---- 5. negative controls ----
        tampered = [dict(e) for e in index]
        for e in tampered:
            e["File"] = e.pop("file")
        tpath = os.path.join(tmp, "index_tampered.json")
        with open(tpath, "w", encoding="utf-8") as f:
            json.dump(tampered, f, ensure_ascii=False)
        r2 = subprocess.run(["node", hpath, bpath, tpath, epath],
                            capture_output=True, text=True)
        check("negative control: tampered index key (file->File) fails the node leg",
              r2.returncode != 0)
        doctored = merge_src.replace('"zone_code_src", ', "", 1)
        dreq, dopt = merge_lists(doctored)
        ok2, _ = prop_pins(plat2_src, set(dreq) | set(dopt))
        check("negative control: REQUIRED minus zone_code_src is caught by the property pin",
              not ok2)
        ok3, _ = prop_pins(plat2_src + " p.zzz_new_prop ", whitelist)
        check("negative control: a NEW viewer p.* read is caught by the discovery pin",
              not ok3)

    n = len(RESULTS)
    good = sum(RESULTS)
    log("== %d/%d checks passed ==" % (good, n))
    raise SystemExit(0 if good == n else 1)

if __name__ == "__main__":
    main()
