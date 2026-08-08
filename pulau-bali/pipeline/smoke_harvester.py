#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""smoke_harvester.py — real-browser smoke of harvester.html against a MOCK portal.

Boots harvester.html in headless Chromium, serves a fake ArcGIS root (22 entries,
RDTR-hunt targets), a fake MapServer (geojson + esriJSON layers, paged), a fake
GeoServer WFS, and asserts the v1.3 surface end-to-end:

  probe -> root hunt-ranking (sorted-to-top, filter box, type-to-narrow)
  drilldown -> layer list -> "Tick zoning layers" selectivity
  Harvest -> paged pulls (geojson 2+2+1, esriJSON single page), notes, manifest
  probeCandidates -> concurrent pre-check reorder (dead candidate skipped fast)
  WFS GetCapabilities -> layer list -> harvest 3 features
  pasted WMS GetMap URL -> raster refusal + wms__ overlay note

saveFile is monkeypatched in-page (window.__saved) — nothing touches disk; the
mock portal never leaves localhost. Zero real portals contacted, zero geometry
invented (fixtures are throwaway unit squares, never written to data-in/).

Exit: 0 all pass · 1 assertion failed / page error · 3 staged html failed byte
gate (OneDrive mount chimera — pass --html with known-good bytes) · 4 browser
lane unavailable (per-session sandbox flakiness; rerun after lane setup).

Usage: python3 smoke_harvester.py [--html PATH] [--expect-bytes N]
Lane prep (sandbox): pip install playwright --break-system-packages;
  chrome-headless-shell zip + libXdamage per memory recipe; LD_LIBRARY_PATH=~/xlibs.
"""
import argparse, json, os, sys, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_HTML = HERE.parent / 'harvester.html'

# ---------------- mock portal ----------------
SQ = {"type": "Polygon", "coordinates": [[[115.16, -8.72], [115.17, -8.72], [115.17, -8.71], [115.16, -8.71], [115.16, -8.72]]]}
def gj_feats(n, code):
    return [{"type": "Feature", "properties": {"KODE": code, "N": i}, "geometry": SQ} for i in range(n)]
def esri_feats(n, code):
    return [{"attributes": {"KODE": code, "N": i}, "geometry": {"rings": SQ["coordinates"]}} for i in range(n)]

ROOT_FOLDERS = ["PARKIRAN", "UMUM"] + ["F%02d" % i for i in range(1, 19)]
ROOT_SERVICES = [{"name": "BATAS_ADMIN", "type": "MapServer"},
                 {"name": "_RDTR_5103_KUTARAYA", "type": "MapServer"}]
LAYERS = [
    {"id": 0, "name": "Pola Ruang RDTR", "geometryType": "esriGeometryPolygon", "type": "Feature Layer"},
    {"id": 1, "name": "Batas Administrasi", "geometryType": "esriGeometryPolyline", "type": "Feature Layer"},
    {"id": 2, "name": "Grup Rencana", "type": "Group Layer"},
    {"id": 3, "name": "Zonasi Kawasan Lindung", "geometryType": "esriGeometryPolygon", "type": "Feature Layer"},
]
WFS_CAPS = ('<?xml version="1.0"?><WFS_Capabilities xmlns="http://www.opengis.net/wfs/2.0" version="2.0.0">'
            '<FeatureTypeList>'
            '<FeatureType><Name>bali:pola_ruang_rtrw</Name><Title>Pola Ruang RTRW Bali</Title></FeatureType>'
            '<FeatureType><Name>bali:batas_desa</Name><Title>Batas Desa</Title></FeatureType>'
            '</FeatureTypeList></WFS_Capabilities>')

class Mock(BaseHTTPRequestHandler):
    html_bytes = b''
    def log_message(self, *a): pass
    def _send(self, body, ctype='application/json'):
        if isinstance(body, (dict, list)): body = json.dumps(body).encode()
        elif isinstance(body, str): body = body.encode()
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        q = {k.lower(): v[0] for k, v in urllib.parse.parse_qs(u.query).items()}
        p = u.path
        if p == '/harvester.html':
            return self._send(self.html_bytes, 'text/html; charset=utf-8')
        if p == '/arcgis/rest/services':
            return self._send({"currentVersion": 10.81, "folders": ROOT_FOLDERS, "services": ROOT_SERVICES})
        if p == '/arcgis/rest/services/PARKIRAN':
            return self._send({"folders": [], "services": [{"name": "PARKIRAN/_RDTR_5106_GEOPARKBATUR", "type": "MapServer"}]})
        if p.endswith('/_RDTR_5103_KUTARAYA/MapServer'):
            return self._send({"mapName": "RDTR Kuta Raya", "serviceDescription": "mock", "layers": LAYERS})
        if p.endswith('/MapServer/0'):
            return self._send({"id": 0, "name": "Pola Ruang RDTR", "type": "Feature Layer",
                               "geometryType": "esriGeometryPolygon", "maxRecordCount": 2})
        if p.endswith('/MapServer/3'):
            return self._send({"id": 3, "name": "Zonasi Kawasan Lindung", "type": "Feature Layer",
                               "geometryType": "esriGeometryPolygon", "maxRecordCount": 1000})
        if p.endswith('/MapServer/0/query'):
            if q.get('returncountonly') == 'true': return self._send({"count": 5})
            off, cnt = int(q.get('resultoffset', 0)), int(q.get('resultrecordcount', 2))
            page = gj_feats(5, 'R-2')[off:off + cnt]
            if q.get('f') == 'geojson':
                return self._send({"type": "FeatureCollection", "features": page,
                                   "exceededTransferLimit": off + len(page) < 5})
            return self._send({"features": esri_feats(5, 'R-2')[off:off + cnt], "exceededTransferLimit": off + cnt < 5})
        if p.endswith('/MapServer/3/query'):
            if q.get('returncountonly') == 'true': return self._send({"count": 3})
            # esriJSON-only layer: f=geojson probe gets esri-shaped JSON (no "type"), forcing the esrijson path
            off, cnt = int(q.get('resultoffset', 0)), int(q.get('resultrecordcount', 1000))
            return self._send({"features": esri_feats(3, 'PS')[off:off + cnt], "exceededTransferLimit": False})
        if p == '/geoserver/ows':
            if q.get('request', '').lower() == 'getcapabilities':
                return self._send(WFS_CAPS, 'application/xml')
            if q.get('request', '').lower() == 'getfeature':
                start = int(q.get('startindex', 0))
                feats = gj_feats(3, 'RTH-2')[start:start + int(q.get('count', q.get('maxfeatures', 1000)))]
                return self._send({"type": "FeatureCollection", "features": feats})
        self.send_response(404); self.end_headers()

# ---------------- harness ----------------
FAILS = []
N_CHECKS = [0]
def check(name, cond, extra=''):
    N_CHECKS[0] += 1
    tag = 'ok' if cond else 'FAIL'
    print('  [%s] %s%s' % (tag, name, (' — ' + str(extra)[:200]) if (extra and not cond) else ''))
    if not cond: FAILS.append(name)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--html', default=str(DEFAULT_HTML))
    ap.add_argument('--expect-bytes', type=int, default=0,
                    help='byte gate for the staged html (0 = only require v1.3 markers)')
    a = ap.parse_args()

    raw = Path(a.html).read_bytes()
    if a.expect_bytes and len(raw) != a.expect_bytes:
        print('staged html %d B != expected %d B — OneDrive mount chimera? pass --html with known-good bytes' % (len(raw), a.expect_bytes))
        return 3
    for marker in (b'quickCheck', b'attachFilter', b'zoneBtn', b'GENERIC_HUNT'):
        if marker not in raw:
            print('staged html lacks v1.3 marker %r — stale copy?' % marker)
            return 3
    Mock.html_bytes = raw

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print('playwright not installed — lane unavailable'); return 4
    shell = None
    for c in ('/tmp/chrome-headless-shell-linux64/chrome-headless-shell',
              str(Path.home() / 'chrome-headless-shell-linux64/chrome-headless-shell')):
        if os.path.isfile(c) and os.access(c, os.X_OK): shell = c; break
    if not shell:
        print('chrome-headless-shell not found — lane unavailable'); return 4

    srv = ThreadingHTTPServer(('127.0.0.1', 0), Mock)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % port
    root = base + '/arcgis/rest/services'
    print('mock portal on %s' % base)

    env = dict(os.environ)
    env['LD_LIBRARY_PATH'] = env.get('LD_LIBRARY_PATH', '') + ':' + str(Path.home() / 'xlibs')
    pw = sync_playwright().start()
    try:
        browser = pw.chromium.launch(executable_path=shell, args=['--no-sandbox', '--disable-gpu'], env=env)
    except Exception as e:
        print('browser launch failed — lane unavailable: %s' % str(e)[:300]); pw.stop(); return 4
    page = browser.new_page()
    page_errors = []
    page.on('pageerror', lambda e: page_errors.append(str(e)))

    LOG = "() => document.getElementById('log').textContent"
    page.goto(base + '/harvester.html')
    page.wait_for_function("document.getElementById('log').textContent.includes('Harvester ready')", timeout=8000)
    print('— boot —')
    check('boot: ready line, no page errors', not page_errors, page_errors)
    # capture saves in-page; saveFile is a global classic-script function -> reassignable
    page.evaluate("window.__saved = {}; saveFile = async (n, t) => { window.__saved[n] = t; };")
    today = page.evaluate("new Date().toISOString().slice(0,10)")

    print('— root probe: hunt-ranking + filter —')
    page.fill('#url', root)
    page.click('#probeBtn')
    page.wait_for_selector('#layers .layer', timeout=8000)
    rows = page.eval_on_selector_all('#layers .layer', "els => els.map(e => ({t: e.textContent, hit: e.classList.contains('hit')}))")
    check('22 root entries listed', len(rows) == 22, len(rows))
    check('generic hunt: _RDTR_5103 sorted to top w/ ◈', rows[0]['hit'] and '_RDTR_5103_KUTARAYA' in rows[0]['t'] and '◈' in rows[0]['t'], rows[0])
    check('non-matches unranked (row 2 not hit)', not rows[1]['hit'], rows[1])
    check('filter box injected (>15 entries)', page.query_selector('#layerFilter') is not None)
    page.fill('#layerFilter', 'rdtr')
    vis = page.eval_on_selector_all('#layers .layer', "els => els.filter(e => e.style.display !== 'none').length")
    check('type-to-narrow: only RDTR rows visible', vis == 1, vis)
    page.fill('#layerFilter', '')
    vis = page.eval_on_selector_all('#layers .layer', "els => els.filter(e => e.style.display !== 'none').length")
    check('filter cleared restores all', vis == 22, vis)

    print('— drilldown + zoning tick —')
    page.click('#layers .layer.hit .svc')
    page.wait_for_selector('#layers input[type=checkbox]', timeout=8000)
    lay = page.eval_on_selector_all('#layers .layer', "els => els.map(e => e.textContent)")
    check('group layer filtered out (3 rows)', len(lay) == 3, lay)
    page.click('#zoneBtn')
    ticked = page.eval_on_selector_all('#layers input[type=checkbox]',
                                       "els => els.map(c => ({name: c.dataset.name, on: c.checked}))")
    ok_tick = all((('Pola Ruang' in t['name'] or 'Zonasi' in t['name']) == t['on']) for t in ticked)
    check('zoneBtn ticks exactly the zoning layers', ok_tick, ticked)

    print('— harvest: paging, esriJSON fallback, notes, manifest —')
    page.click('#harvestBtn')
    page.wait_for_function("document.getElementById('log').textContent.includes('Harvest pass complete')", timeout=15000)
    saved = page.evaluate('window.__saved')
    gj_name = '127.0.0.1__Pola_Ruang_RDTR__%s.geojson' % today
    es_name = '127.0.0.1__Zonasi_Kawasan_Lindung__%s.esri.json' % today
    mf_name = '_manifest__127.0.0.1__%s.json' % today
    check('geojson layer saved under portal__layer__date', gj_name in saved, sorted(saved))
    check('esriJSON-only layer saved as .esri.json', es_name in saved, sorted(saved))
    if gj_name in saved:
        gj = json.loads(saved[gj_name])
        check('paged pull complete: 5/5 features (2+2+1)', gj.get('type') == 'FeatureCollection' and len(gj['features']) == 5,
              len(gj.get('features', [])))
    if es_name in saved:
        es = json.loads(saved[es_name])
        check('esri envelope: _format + 3 features', es.get('_format') == 'esriJSON' and len(es['features']) == 3)
    check('provenance notes saved for both', (gj_name + '.note.txt') in saved and (es_name + '.note.txt') in saved)
    if mf_name in saved:
        mf = json.loads(saved[mf_name])
        counts = sorted((p['layer'], p['features'], p.get('server_count')) for p in mf['pulls'])
        check('manifest: 2 pulls w/ matching server counts',
              counts == [('Pola Ruang RDTR', 5, 5), ('Zonasi Kawasan Lindung', 3, 3)], counts)
    else:
        check('manifest saved', False, sorted(saved))
    log1 = page.evaluate(LOG)
    check('no count-mismatch warning', '⚠' not in log1)

    print('— probeCandidates: concurrent pre-check reorder —')
    page.evaluate("probeCandidates({id:'mockpre', label:'MockPre', hunt:/_RDTR_51(0[1-8]|71)_|PARKIRAN/i,"
                  " candidates:['http://127.0.0.1:9/arcgis/rest/services', '%s']})" % root)
    page.wait_for_function("document.getElementById('log').textContent.includes('pre-check:')", timeout=12000)
    page.wait_for_selector('#layers .layer', timeout=8000)
    log2 = page.evaluate(LOG)
    check('pre-check reports 1/2 alive, tried first', 'pre-check: 1/2 answered' in log2, log2[-400:])
    rows2 = page.eval_on_selector_all('#layers .layer', "els => els.map(e => ({t: e.textContent, hit: e.classList.contains('hit')}))")
    hits2 = [r for r in rows2 if r['hit']]
    check('preset hunt ranks PARKIRAN + _RDTR (2 hits, top rows)', len(hits2) == 2 and rows2[0]['hit'] and rows2[1]['hit'],
          [r['t'][:40] for r in rows2[:3]])

    print('— WFS path (same-host manual probe keeps the preset) —')
    page.fill('#url', base + '/geoserver/ows')
    page.click('#probeBtn')
    page.wait_for_function("document.getElementById('log').textContent.includes('WFS capabilities OK')", timeout=8000)
    check('same-host paste keeps preset id', page.evaluate("activePreset && activePreset.id") == 'mockpre')
    page.click('#zoneBtn')
    page.click('#harvestBtn')
    page.wait_for_function("(document.getElementById('log').textContent.match(/Harvest pass complete/g) || []).length >= 2", timeout=15000)
    saved = page.evaluate('window.__saved')
    wfs_name = 'mockpre__bali_pola_ruang_rtrw__%s.geojson' % today
    check('WFS layer harvested under preset name (3 features)', wfs_name in saved and len(json.loads(saved[wfs_name])['features']) == 3,
          sorted(saved))
    mf2_name = '_manifest__mockpre__%s.json' % today
    check('manifest (preset-named) has all 3 pulls', mf2_name in saved and len(json.loads(saved[mf2_name])['pulls']) == 3,
          sorted(saved))

    print('— foreign-host manual probe clears stale preset —')
    page.evaluate("activePreset = {id:'ghost', label:'g', candidates:['https://example.org/arcgis/rest/services']}")
    page.fill('#url', root)
    page.click('#probeBtn')
    page.wait_for_function("document.getElementById('log').textContent.includes('Preset cleared')", timeout=8000)
    check('stale preset dropped on foreign-host paste', page.evaluate('activePreset') is None)

    print('— pasted WMS GetMap refusal —')
    page.fill('#url', base + '/geoserver/wms?service=WMS&request=GetMap&layers=x&format=image/png')
    page.click('#probeBtn')
    page.wait_for_function("document.getElementById('log').textContent.includes('raster only')", timeout=8000)
    saved = page.evaluate('window.__saved')
    wms_note = 'wms__127.0.0.1__%s.note.txt' % today
    check('wms__ overlay note written w/ url line', wms_note in saved and 'url: ' in saved.get(wms_note, ''), sorted(saved))

    check('zero page errors across all flows', not page_errors, page_errors)
    browser.close(); pw.stop(); srv.shutdown()
    print('\n%s — %d checks, %d failed' % ('PASS' if not FAILS else 'FAIL', N_CHECKS[0], len(FAILS)))
    if FAILS: print('failed: ' + ', '.join(FAILS))
    return 1 if FAILS else 0

if __name__ == '__main__':
    sys.exit(main())
