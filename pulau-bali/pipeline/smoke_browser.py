#!/usr/bin/env python3
"""Plat II full-boot browser smoke: plat2.html in a REAL (headless) Chromium.

The node suites (test_plat2_pure.js 58/58, test_viewer_seam.py 21/21, test_wms_seam.py
45/45) prove the pure functions and the data contracts - but none of them boot the page:
fetch wiring, DOM render, legend/dossier/search wiring, CSS visibility and console
errors only show in a browser. This script stages a coherent web root (zip-of-record
plat2.html + the real dictionary + a data root), serves it over localhost http, and
asserts BOTH states:

  empty state  - no data root: honest AWAITING card, 9 regulation-census covrows +
                 source stamp, legend hidden, zero chunks, zero page errors;
  data state   - ?data= dev harness: ribbon swap, chunk groups (parcel+label per chunk),
                 path.parcel count, legend joined from the dictionary (codes+names),
                 coverage-honesty footnote, dossier opened via a REAL pointer click
                 (regression for the 2026-07-11 setPointerCapture bug: capture on
                 pointerdown retargeted the ensuing click to the svg, so gP's dossier
                 handler never fired for real users while dispatchEvent tests passed;
                 the earlier "label intercepts the click" note was a misdiagnosis -
                 labels are pointer-events:none and hidden at far/mid zoom),
                 desa search through the live wiring, WMS overlay panel exercised
                 against an in-process mock WMS on the same origin (registry fixture in
                 devdata/): opt-in net honesty (zero requests before a tick), declared-
                 layers 1.3.0 GetMap (crs + LAT-first bbox), live GetCapabilities ->
                 layer chips -> 1.1.1 GetMap (srs + LON-first bbox), per-viewport
                 zoom/pan re-requests, untick removal, orphan-note regression (picker
                 prompt must hide when its row is off), dead-server honest fallback -
                 mock block runs in fixtures mode only (--real serves the real registry
                 passively; QA runs never tick official servers), zero page errors;
  plat1 sweep  - index.html (Plat I, same zip, manifest-verified): masthead/hint
                 no-overlap at 5 widths x {base, +10px mode translate} - guards the
                 2026-07-11 platlink-rows incident (masthead grew past .frame__hint's
                 absolute top at EVERY width: -36 px desktop, hint fully swallowed
                 <=720 - and nothing asserted it). Runs on its own page with
                 animations/transitions/filters disabled via init script: layout-
                 neutral for two absolutely-positioned elements, and the big SVG's
                 filter rasterization OOMs the sandbox renderer at width >=1500 -
                 also why the sweep caps at 1200 (masthead/hint have no width-
                 dependent CSS above the ~880 media block; 900 == 1200 measured
                 identical, so 1500/1920 add no information for THESE two boxes).

Data root: default = synthetic fixtures built with merge.py's OWN selftest helpers and
run through the REAL merge (never real zoning geometry, staged web root only).
--real serves pipeline/out/kecamatan/ instead - run this after every real merge for
first-render QA (plus out/wms_overlays.json when present, so the overlay panel boots).

plat2.html bytes: newest deploy zip member verified against its OWN embedded
DEPLOY-MANIFEST.md (mount-staleness-immune), or --plat2 PATH for unshipped edits.

Browser: chrome-headless-shell + playwright (see ZONING-PROGRESS.md / memory for the
sandbox install recipe; per-session flaky - if launch segfaults, that is the LANE
failing, not the page; rerun in a fresh session). Aborts with exit 4 = lane unavailable
(distinct from exit 1 = page FAILED).

Run: python3 smoke_browser.py [--pipeline-dir D] [--plat2 P] [--browser BIN]
     [--port 8123] [--real] [--shots DIR]
Exit 0 all pass / 1 page failures / 4 browser lane unavailable.
"""
import argparse, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, zipfile
import http.server, struct, threading, zlib
from urllib.parse import urlparse, parse_qsl

RESULTS = []
def log(m): print(m, flush=True)
def check(name, ok, note=""):
    RESULTS.append(bool(ok))
    log(("  [PASS] " if ok else "  [FAIL] ") + name + ((" - " + note) if (note and not ok) else ""))
def abort(msg, code=1):
    print("ABORT: " + msg, file=sys.stderr, flush=True)
    raise SystemExit(code)

def load_plat2(arg_path, pipe):
    if arg_path:
        with open(arg_path, "rb") as f:
            raw = f.read()
        if b"/*SEARCH-PURE-BEGIN*/" not in raw:
            abort(arg_path + " lacks the viewer blocks - stale/truncated bytes?")
        return raw, arg_path
    zips = sorted(glob.glob(os.path.join(pipe, "out", "deploy", "pulau-bali_*.zip")))
    if not zips:
        abort("no deploy zip and no --plat2 given")
    zp = zips[-1]
    with zipfile.ZipFile(zp) as z:
        man = z.read("DEPLOY-MANIFEST.md").decode("utf-8")
        m = re.search(r"\|\s*plat2\.html\s*\|\s*(\d+)\s*\|\s*([0-9a-f]{12})\s*\|", man)
        if not m:
            abort("no plat2.html row in DEPLOY-MANIFEST.md of " + zp)
        raw = z.read("plat2.html")
    if hashlib.sha256(raw).hexdigest()[:12] != m.group(2) or len(raw) != int(m.group(1)):
        abort("zip plat2.html does not match its own manifest - corrupt release?")
    log("  plat2 bytes: %s:plat2.html (%d B, manifest-verified)" % (os.path.basename(zp), len(raw)))
    return raw, zp

def load_index(pipe):
    """index.html bytes for the Plat I sweep, from the newest deploy zip verified
    against its own manifest. None (loud skip, not a check) only when there is no
    zip or no index row - e.g. a --plat2-only dev run in a fresh checkout."""
    zips = sorted(glob.glob(os.path.join(pipe, "out", "deploy", "pulau-bali_*.zip")))
    if not zips:
        return None
    with zipfile.ZipFile(zips[-1]) as z:
        man = z.read("DEPLOY-MANIFEST.md").decode("utf-8")
        m = re.search(r"\|\s*index\.html\s*\|\s*(\d+)\s*\|\s*([0-9a-f]{12})\s*\|", man)
        if not m:
            return None
        raw = z.read("index.html")
    if hashlib.sha256(raw).hexdigest()[:12] != m.group(2) or len(raw) != int(m.group(1)):
        abort("zip index.html does not match its own manifest - corrupt release?")
    log("  index bytes: %s:index.html (%d B, manifest-verified)" % (os.path.basename(zips[-1]), len(raw)))
    return raw

def stage(pipe, plat2_raw, real, index_raw=None):
    root = tempfile.mkdtemp(prefix="plat2smoke_")
    with open(os.path.join(root, "plat2.html"), "wb") as f:
        f.write(plat2_raw)
    if index_raw:
        with open(os.path.join(root, "index.html"), "wb") as f:
            f.write(index_raw)
    os.makedirs(os.path.join(root, "data-in"))
    dpath = os.path.join(pipe, "..", "data-in", "zone_dictionary.json")
    with open(dpath, encoding="utf-8") as f:
        dtxt = f.read()
    if not json.loads(dtxt).get("zones"):
        abort("dictionary at %s has no zones - stale/truncated copy?" % dpath)
    with open(os.path.join(root, "data-in", "zone_dictionary.json"), "w", encoding="utf-8") as f:
        f.write(dtxt)
    dev = os.path.join(root, "devdata")
    if real:
        src = os.path.join(pipe, "out", "kecamatan")
        if not os.path.exists(os.path.join(src, "index.json")):
            abort("--real: no %s/index.json (run merge first)" % src, 3)
        shutil.copytree(src, os.path.join(dev, "kecamatan"))
        wms = os.path.join(pipe, "out", "wms_overlays.json")
        if os.path.exists(wms):
            shutil.copy(wms, os.path.join(dev, "wms_overlays.json"))
        log("  data root: REAL pipeline/out/kecamatan")
        return root, None
    sys.path.insert(0, pipe)
    import merge as M
    for h in ("_sq", "_ft", "_fc", "_wr", "merge"):
        if not hasattr(M, h):
            abort("merge.py no longer exposes %s - update this script" % h)
    os.makedirs(dev)
    UNI = "Tés—Désa Uji"
    M._wr(dev, "_smoke-rdtr", M._fc([M._ft(M._sq(115.16, -8.84, 0.012), "W", "rdtr",
          "Badung", "Kuta Selatan", "seam-fixture", "rdtr_pr", "A1", desa="Jimbaran")], "2026-07-07"))
    M._wr(dev, "_smoke-rtrw", M._fc([
        M._ft(M._sq(115.17, -8.72, 0.010), "PS", "rtrw_kab", "Badung", "Kuta",
              "seam-fixture", "pola_ruang", "B1"),
        M._ft(M._sq(115.25, -8.52, 0.011), "P", "rtrw_kab", "Gianyar", "Ubud",
              "seam-fixture", "pola_ruang", "D1", desa=UNI)], "2026-07-07"))
    M._wr(dev, "_smoke-prov", M._fc([M._ft(M._sq(115.29, -8.53, 0.008), "PS", "rtrw_prov",
          "Gianyar", "Ubud", "seam-fixture", "struktur", "D3", desa="Peliatan")], "2026-07-07"))
    try:
        rc = M.merge(out_dir=dev) or 0
    except SystemExit as e:
        rc = e.code if isinstance(e.code, int) else 1
    if rc != 0:
        abort("fixture merge failed rc=%s" % rc)
    log("  data root: synthetic fixtures through the REAL merge (4 features, 3 chunks)")
    return root, UNI

def _png1():
    def c(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + c(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
            + c(b"IDAT", zlib.compress(b"\x00\xff\x00\x00")) + c(b"IEND", b""))
_MOCK_PNG = _png1()
_MOCK_CAPS = (b'<?xml version="1.0" encoding="UTF-8"?>\n<WMS_Capabilities version="1.3.0"><Capability>'
              b"<Layer><Title>Mock Root</Title>"
              b'<Layer queryable="1"><Name>rdtr_pola</Name><Title>RDTR Pola Ruang</Title></Layer>'
              b'<Layer queryable="1"><Name>rtrw_struktur</Name><Title>RTRW Struktur</Title></Layer>'
              b"</Layer></Capability></WMS_Capabilities>")

def _mk_handler(root, hits):
    """Static files from the staged root + same-origin mock WMS endpoints:
    /mockwms + /mockwms2 (GetCapabilities -> XML, else GetMap -> 1px PNG), /deadwms -> 500."""
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=root, **k)
        def log_message(self, *a): pass
        def do_GET(self):
            u = urlparse(self.path); q = {k.lower(): v for k, v in parse_qsl(u.query)}
            if u.path in ("/mockwms", "/mockwms2"):
                hits.append((u.path, q.get("request", "").lower()))
                body, ct = ((_MOCK_CAPS, "text/xml") if q.get("request", "").lower() == "getcapabilities"
                            else (_MOCK_PNG, "image/png"))
                self.send_response(200); self.send_header("Content-Type", ct); self.end_headers()
                self.wfile.write(body); return
            if u.path == "/deadwms":
                hits.append((u.path, q.get("request", "").lower()))
                self.send_response(500); self.end_headers(); self.wfile.write(b"boom"); return
            return super().do_GET()
    return H

def _write_mock_registry(root, port):
    """Contract-v1 registry fixture (wms_overlays.py shape) pointing at the mock endpoints."""
    e = lambda nf, base, params, known, kind="wms", ret="2026-07-01", purpose=None: {
        "note_file": nf, "host": "127.0.0.1" if kind == "wms" else "tiles.example.id", "kind": kind,
        "base": base, "url_raw": base, "params": params, "layers_known": known,
        "retrieved": ret, "purpose": purpose}
    reg = {"source": "data-in/wms__*.note.txt via pipeline/wms_overlays.py (SMOKE FIXTURE)",
           "overlays": [
        e("wms__a-declared__2026-07-01.note.txt", "http://127.0.0.1:%d/mockwms" % port,
          {"service": "WMS", "version": "1.3.0", "layers": "pola_ruang"}, True, purpose="declared-layers 1.3.0"),
        e("wms__b-caps__2026-07-01.note.txt", "http://127.0.0.1:%d/mockwms2" % port, {}, False,
          purpose="caps-resolve 1.1.1"),
        e("wms__c-dead__2026-07-01.note.txt", "http://127.0.0.1:%d/deadwms" % port, {}, False,
          purpose="unreachable fallback"),
        e("wms__d-tile__2026-07-01.note.txt", "https://tiles.example.id/z/x/y.png", {}, False,
          kind="tile", ret=None, purpose="tile row")]}
    with open(os.path.join(root, "devdata", "wms_overlays.json"), "w") as f:
        json.dump(reg, f)

def _qs(href):
    return dict(parse_qsl(urlparse(href).query))

_P1JS = """() => {
  const m = document.querySelector('.frame__masthead'), h = document.querySelector('.frame__hint');
  if (!m || !h) return null;
  const mr = m.getBoundingClientRect(), hr = h.getBoundingClientRect();
  return { gap: +(hr.top - mr.bottom).toFixed(1), mh: +mr.height.toFixed(1) };
}"""

async def run_browser(bin_path, port, uni, shots, real, hits, has_index):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=bin_path,
            args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
        pg = await b.new_page(viewport={"width": 1400, "height": 1000})
        errs, pgerrs = [], []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: pgerrs.append(str(e)))
        base = "http://127.0.0.1:%d/plat2.html" % port

        if has_index:
            # ---- Plat I (index.html) masthead/hint no-overlap sweep ----
            # Thresholds sit below the designed >=10 px headroom because the lane
            # renders fallback fonts (no Fraunces webfont): row-addition regressions
            # are the -36/-78 px class, font drift is +-3 px. Positive-signal check
            # first (vacuous-pass guard: broken selectors must FAIL, never 0-of-0).
            p1 = await b.new_page(viewport={"width": 400, "height": 720})
            await p1.add_init_script(
                "const s=document.createElement('style');"
                "s.textContent='*,*::before,*::after{animation:none!important;"
                "transition:none!important;filter:none!important;"
                "backdrop-filter:none!important}';"
                "document.addEventListener('DOMContentLoaded',"
                "()=>document.head.appendChild(s));")
            rows = []
            try:
                await p1.goto("http://127.0.0.1:%d/index.html" % port,
                              wait_until="domcontentloaded")
                await p1.wait_for_timeout(1100)
                for w in (400, 600, 720, 900, 1200):
                    await p1.set_viewport_size({"width": w, "height": 720})
                    await p1.wait_for_timeout(200)
                    b_ = await p1.evaluate(_P1JS)
                    await p1.evaluate("() => document.body.setAttribute('data-mode','rental')")
                    await p1.wait_for_timeout(120)
                    r_ = await p1.evaluate(_P1JS)
                    await p1.evaluate("() => document.body.removeAttribute('data-mode')")
                    await p1.wait_for_timeout(80)
                    if b_ and r_:
                        rows.append([w, b_["gap"], r_["gap"], b_["mh"]])
            except Exception as e:
                log("  plat1 sweep interrupted (lane?): %s" % str(e)[:120])
            await p1.close()
            check("plat1: masthead+hint measured at all 5 widths (mobile + desktop regimes)",
                  len(rows) == 5 and all(r[3] > 100 for r in rows), json.dumps(rows))
            check("plat1: no masthead/hint overlap (base gap >=6px, mode-translate gap >=1px)",
                  bool(rows) and all(r[1] >= 6 and r[2] >= 1 for r in rows), json.dumps(rows))

        await pg.goto(base, wait_until="networkidle")
        await pg.wait_for_timeout(2500)
        r = await pg.evaluate("""() => ({
            covrows: document.querySelectorAll('.covrow').length,
            covsrc: !!document.querySelector('.covsrc, #covsrc'),
            legendVisible: (() => { const l = document.getElementById('legend');
                return l ? getComputedStyle(l).display !== 'none' && l.offsetParent !== null : false; })(),
            chunks: document.querySelectorAll('g[data-file]').length,
            ribbon: (document.getElementById('ribbon') || {textContent:''}).textContent })""")
        check("empty state: 9 regulation-census covrows + source stamp",
              r["covrows"] == 9 and r["covsrc"], json.dumps(r))
        check("empty state: legend hidden, zero chunk groups, official ribbon",
              (not r["legendVisible"]) and r["chunks"] == 0 and "Dev harness" not in r["ribbon"])
        check("empty state: zero page errors / unexpected console errors",
              not pgerrs and not [e for e in errs if "Failed to load resource" not in e],
              json.dumps(pgerrs + errs)[:300])
        nopanel = await pg.evaluate("() => !document.getElementById('wmspanel')")
        check("empty state: no overlay panel when the registry is absent (silent no-op contract)", nopanel)
        if shots:
            await pg.screenshot(path=os.path.join(shots, "smoke_empty.png"))

        errs.clear(); pgerrs.clear()
        await pg.goto(base + "?data=devdata/kecamatan/", wait_until="networkidle")
        await pg.wait_for_timeout(2500)
        r = await pg.evaluate("""() => ({
            ribbon: (document.getElementById('ribbon') || {textContent:''}).textContent,
            groups: document.querySelectorAll('g[data-file]').length,
            parcels: document.querySelectorAll('path.parcel').length,
            legendVisible: (() => { const l = document.getElementById('legend');
                return l ? getComputedStyle(l).display !== 'none' : false; })(),
            legendText: (document.getElementById('legend') || {innerText:''}).innerText.replace(/\\s+/g, ' ') })""")
        check("data state: dev-harness ribbon swap", "Dev harness" in r["ribbon"], r["ribbon"][:120])
        check("data state: chunk groups render (parcel+label per chunk) with parcels drawn",
              r["groups"] >= 2 and r["groups"] % 2 == 0 and r["parcels"] >= 1,
              "groups=%s parcels=%s" % (r["groups"], r["parcels"]))
        if not real:
            check("data state (fixtures): exactly 3+3 groups, 4 parcels",
                  r["groups"] == 6 and r["parcels"] == 4,
                  "groups=%s parcels=%s" % (r["groups"], r["parcels"]))
        check("data state: legend visible and dictionary-joined (code + english name)",
              r["legendVisible"] and ("Tourism" in r["legendText"] or real))
        check("data state: coverage-honesty footnote in legend",
              ("Pending:" in r["legendText"] and "Klungkung" in r["legendText"]) or real)
        pt = await pg.evaluate("""() => {
            const els = document.querySelectorAll('path.parcel');
            for (let i = 0; i < els.length && i < 50; i++) {
                const r = els[i].getBoundingClientRect();
                const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
                if (document.elementFromPoint(cx, cy) === els[i]) return { x: cx, y: cy };
            }
            return null; }""")
        check("data state: a really-hittable parcel found (centre hit-tests to itself)", pt is not None)
        if pt:
            # REAL pointer sequence, never dispatchEvent: guards the setPointerCapture
            # click-retarget bug (capture on pointerdown starves gP's click handler).
            await pg.mouse.click(pt["x"], pt["y"])
            await pg.wait_for_timeout(400)
        dossier = await pg.evaluate("""() => {
            const d = document.getElementById('dossier');
            return { on: d.classList.contains('on'),
                     text: d.innerText.replace(/\\s+/g, ' ') }; }""")
        check("data state: REAL parcel click opens a populated dossier (props + dictionary join)",
              dossier["on"] and ("ARE" in dossier["text"]) and
              (("SELFTEST (synthetic)" in dossier["text"]) if not real else len(dossier["text"]) > 80),
              dossier.get("text", "")[:160])
        # the two other click consumers of the pointer pipeline, via REAL pointer
        # sequences (same setPointerCapture bug class the dossier check guards):
        if pt:
            await pg.click("#dclose")
            await pg.wait_for_timeout(200)
            closed = await pg.evaluate("() => !document.getElementById('dossier').classList.contains('on')")
            check("data state: dossier close button works via REAL click", closed)
        await pg.click("#zmeasure")
        for xy in ((420, 320), (620, 320), (620, 460)):
            await pg.mouse.click(xy[0], xy[1])
            await pg.wait_for_timeout(120)
        await pg.keyboard.press("Enter")
        await pg.wait_for_timeout(150)
        meas = await pg.evaluate("""() => ({ pts: MEAS ? MEAS.pts.length : -1, done: MEAS ? MEAS.done : false,
            circles: document.querySelectorAll('#measure circle').length,
            box: measBox.innerText.replace(/\\s+/g, ' ') })""")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(150)
        moff = await pg.evaluate("() => ({ off: !MEAS, cls: !svg.classList.contains('measuring') })")
        check("data state: measure tool - 3 REAL clicks place vertices, Enter closes, are/km readout live",
              meas["pts"] == 3 and meas["done"] and meas["circles"] == 3 and "are" in meas["box"] and "closed" in meas["box"],
              meas["box"][:120])
        check("data state: measure Esc exits cleanly", moff["off"] and moff["cls"])
        if uni:
            await pg.fill("#searchIn", "tés")
            await pg.wait_for_timeout(700)
            srch = await pg.evaluate(
                "() => (document.getElementById('searchRes')||{innerText:''}).innerText.replace(/\\s+/g,' ')")
            check("data state: index-desa search finds the unicode desa through live wiring",
                  uni in srch, srch[:120])
        if not real:
            # ---- WMS overlay panel vs the in-process mock (fixtures mode only) ----
            st = await pg.evaluate("""() => { const p = document.getElementById('wmspanel');
                return { present: !!p, rows: p ? p.querySelectorAll('.wrow').length : 0,
                  cbs: p ? p.querySelectorAll('input[data-wi]').length : 0,
                  title: p ? p.innerText.toUpperCase().includes('OFFICIAL RASTER OVERLAYS') : false,
                  tile: p ? p.innerText.includes('not auto-drawable') : false,
                  foot: p ? p.innerText.includes('never traced') : false } }""")
            check("wms: panel renders 4 rows / 3 wms checkboxes, tile row not-auto-drawable, title+foot",
                  st["present"] and st["rows"] == 4 and st["cbs"] == 3 and st["title"] and st["tile"] and st["foot"],
                  json.dumps(st))
            check("wms: net honesty - ZERO server requests before any opt-in tick", len(hits) == 0, str(hits))
            await pg.click('input[data-wi="0"]'); await pg.wait_for_timeout(400)
            im = await pg.evaluate("""() => [...document.querySelectorAll('#wmsov image')].map(i => ({
                href: i.getAttribute('href'), w: i.getAttribute('width'), op: i.getAttribute('opacity') }))""")
            ok = len(im) == 1
            if ok:
                q = _qs(im[0]["href"]); bb = [float(x) for x in q.get("bbox", "0,0,0,0").split(",")]
                ok = (q.get("version") == "1.3.0" and q.get("crs") == "EPSG:4326" and "srs" not in q
                      and q.get("layers") == "pola_ruang" and q.get("transparent") == "true"
                      and q.get("format") == "image/png" and bb[0] < 0 and bb[1] > 100
                      and im[0]["op"] == "0.65" and float(im[0]["w"]) > 0)
            check("wms: declared-layers tick -> ONE GetMap <image>, 1.3.0 crs + LAT-first bbox, opacity .65",
                  ok, json.dumps(im)[:240])
            check("wms: declared-layers hit GetMap only (no GetCapabilities round-trip)",
                  [h for h in hits if h[0] == "/mockwms" and h[1] != "getcapabilities"]
                  and not [h for h in hits if h[0] == "/mockwms" and h[1] == "getcapabilities"], str(hits))
            href0 = im[0]["href"] if im else ""
            for _ in range(4):
                await pg.click("#zin"); await pg.wait_for_timeout(120)
            await pg.wait_for_timeout(800)
            imz = await pg.evaluate("() => [...document.querySelectorAll('#wmsov image')].map(i => i.getAttribute('href'))")
            okz = len(imz) == 1 and imz[0] != href0
            if okz:
                bbz = [float(x) for x in _qs(imz[0]).get("bbox", "0,0,0,0").split(",")]
                okz = (bbz[3] - bbz[1]) < 1.25   # lon span (1.3.0 lat-first); island frame spans 1.35
            check("wms: zoom-in re-requests a TIGHTER per-viewport bbox", okz, json.dumps(imz)[:220])
            await pg.mouse.move(700, 620); await pg.mouse.down()
            await pg.mouse.move(780, 680, steps=6); await pg.mouse.up()
            await pg.wait_for_timeout(800)
            im2 = await pg.evaluate("() => [...document.querySelectorAll('#wmsov image')].map(i => i.getAttribute('href'))")
            check("wms: pan re-requests (lodTimer), still exactly one image",
                  bool(imz) and len(im2) == 1 and im2[0] != imz[0], json.dumps(im2)[:220])
            await pg.click('input[data-wi="0"]'); await pg.wait_for_timeout(300)
            n0 = await pg.evaluate("() => document.querySelectorAll('#wmsov image').length")
            check("wms: untick removes the overlay image", n0 == 0, "images=%s" % n0)
            await pg.click('input[data-wi="1"]'); await pg.wait_for_timeout(700)
            ch = await pg.evaluate("""() => ({ chips: [...document.querySelectorAll('.wchip')].map(c => c.dataset.l),
                txt: document.getElementById('wmspanel').innerText })""")
            okc = ch["chips"] == ["rdtr_pola", "rtrw_struktur"] and "pick a layer" in ch["txt"]
            if okc:
                await pg.click('.wchip[data-l="rdtr_pola"]'); await pg.wait_for_timeout(400)
                im3 = await pg.evaluate("() => [...document.querySelectorAll('#wmsov image')].map(i => i.getAttribute('href'))")
                okc = len(im3) == 1
                if okc:
                    q = _qs(im3[0]); bb = [float(x) for x in q.get("bbox", "0,0,0,0").split(",")]
                    okc = (q.get("layers") == "rdtr_pola" and q.get("srs") == "EPSG:4326" and "crs" not in q
                           and q.get("version") == "1.1.1" and bb[0] > 100 and bb[1] < 0)
                okc = okc and await pg.evaluate("() => !!document.querySelector('.wchip.on')")
            check("wms: live GetCapabilities -> chips -> picked-layer GetMap (1.1.1 srs + LON-first bbox)",
                  okc, json.dumps(ch)[:240])
            await pg.click('input[data-wi="1"]'); await pg.wait_for_timeout(300)
            orphan = await pg.evaluate("""() => ({ txt: document.getElementById('wmspanel').innerText,
                imgs: document.querySelectorAll('#wmsov image').length })""")
            check("wms: orphan-note regression - unticked row hides its 'pick a layer' prompt",
                  "pick a layer" not in orphan["txt"] and orphan["imgs"] == 0, json.dumps(orphan)[:200])
            await pg.click('input[data-wi="2"]'); await pg.wait_for_timeout(700)
            dd = await pg.evaluate("""() => ({ txt: document.getElementById('wmspanel').innerText,
                checked: (document.querySelectorAll('input[data-wi]')[2] || {checked: true}).checked,
                imgs: document.querySelectorAll('#wmsov image').length })""")
            check("wms: unreachable server -> honest note persists, checkbox self-unticks, no image",
                  "layer list unreachable" in dd["txt"] and not dd["checked"] and dd["imgs"] == 0,
                  json.dumps(dd)[:240])
        check("data state: zero page errors / unexpected console errors",
              not pgerrs and not [e for e in errs if "Failed to load resource" not in e],
              json.dumps(pgerrs + errs)[:300])
        if shots:
            await pg.screenshot(path=os.path.join(shots, "smoke_data.png"))
        await b.close()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pipeline-dir", default=os.path.dirname(os.path.abspath(__file__)))
    ap.add_argument("--plat2", default=None)
    ap.add_argument("--browser", default=os.path.expanduser(
        "~/chs/chrome-headless-shell-linux64/chrome-headless-shell"))
    ap.add_argument("--port", type=int, default=8123)
    ap.add_argument("--real", action="store_true",
                    help="serve pipeline/out/kecamatan instead of synthetic fixtures")
    ap.add_argument("--shots", default=None, help="directory for screenshots")
    args = ap.parse_args()
    pipe = os.path.abspath(args.pipeline_dir)

    log("== plat2.html full-boot browser smoke ==")
    try:
        import playwright  # noqa: F401
    except ImportError:
        abort("playwright not installed (pip install playwright --break-system-packages)", 4)
    if not os.path.exists(args.browser):
        abort("no headless shell at %s - see the sandbox recipe (stale /tmp/chs.zip)" % args.browser, 4)
    r = subprocess.run([args.browser, "--no-sandbox", "--disable-gpu", "--dump-dom", "about:blank"],
                       capture_output=True, text=True, timeout=30,
                       env=dict(os.environ, LD_LIBRARY_PATH=os.path.expanduser("~/xlibs")))
    if "<html>" not in r.stdout:
        abort("headless shell failed the launch smoke (per-session flaky lane) - "
              "rerun in a fresh session; NOT a page failure", 4)

    plat2_raw, _ = load_plat2(args.plat2, pipe)
    index_raw = load_index(pipe)
    if index_raw is None:
        log("  !! no manifest-verified index.html available - plat1 sweep SKIPPED (not counted)")
    root, uni = stage(pipe, plat2_raw, args.real, index_raw)
    if args.shots:
        os.makedirs(args.shots, exist_ok=True)
    if not args.real:
        _write_mock_registry(root, args.port)
    hits = []
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), _mk_handler(root, hits))
    thr = threading.Thread(target=srv.serve_forever, daemon=True)
    thr.start()
    try:
        time.sleep(0.3)
        os.environ["LD_LIBRARY_PATH"] = os.path.expanduser("~/xlibs")
        import asyncio
        asyncio.run(run_browser(args.browser, args.port, uni, args.shots, args.real, hits,
                                index_raw is not None))
    finally:
        srv.shutdown()
        shutil.rmtree(root, ignore_errors=True)
    n, good = len(RESULTS), sum(RESULTS)
    log("== %d/%d checks passed ==" % (good, n))
    raise SystemExit(0 if good == n else 1)

if __name__ == "__main__":
    main()
