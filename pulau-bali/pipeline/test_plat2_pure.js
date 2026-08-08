#!/usr/bin/env node
/* Plat II viewer — unit tests for the pure blocks shipped inside plat2.html.
   Extracts every X-PURE-BEGIN/END block from the LIVE file (tests test shipped code,
   not a copy) and asserts measure, topo and search behaviour. Run: node test_plat2_pure.js */
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'plat2.html'), 'utf8');
const blocks = [...src.matchAll(/\/\*([A-Z]+)-PURE-BEGIN\*\/([\s\S]*?)\/\*\1-PURE-END\*\//g)];
if (!blocks.length) { console.error('FAIL: no PURE blocks found in plat2.html'); process.exit(1); }
const names = blocks.map(b => b[1]);
const code = blocks.map(b => b[2]).join('\n;\n');
const api = new Function(code + `
  ;return { measStats: typeof measStats!=='undefined'?measStats:null,
            measFmt: typeof measFmt!=='undefined'?measFmt:null,
            topoArcPoints: typeof topoArcPoints!=='undefined'?topoArcPoints:null,
            topoRing: typeof topoRing!=='undefined'?topoRing:null,
            topoToPolys: typeof topoToPolys!=='undefined'?topoToPolys:null,
            searchNorm: typeof searchNorm!=='undefined'?searchNorm:null,
            searchScore: typeof searchScore!=='undefined'?searchScore:null,
            searchRank: typeof searchRank!=='undefined'?searchRank:null,
            searchIndexDesaCands: typeof searchIndexDesaCands!=='undefined'?searchIndexDesaCands:null,
            bboxIntersectsWSEN: typeof bboxIntersectsWSEN!=='undefined'?bboxIntersectsWSEN:null,
            chunkEvictPlan: typeof chunkEvictPlan!=='undefined'?chunkEvictPlan:null,
            wmsDedupe: typeof wmsDedupe!=='undefined'?wmsDedupe:null,
            wmsGetMapUrl: typeof wmsGetMapUrl!=='undefined'?wmsGetMapUrl:null,
            wmsPixSize: typeof wmsPixSize!=='undefined'?wmsPixSize:null,
            wmsCapsLayers: typeof wmsCapsLayers!=='undefined'?wmsCapsLayers:null };`)();
let n = 0, bad = 0;
function T(name, cond) { n++; if (!cond) { bad++; console.error('  ✗ ' + name); } }
console.log('PURE blocks found: ' + names.join(', '));

/* ---- measure ---- */
const sq = [{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
let st = api.measStats(sq);
T('meas: 100m square area', Math.abs(st.areaM2 - 10000) < 1e-6);
T('meas: 100m square perimeter closed', Math.abs(st.perimM - 400) < 1e-6);
st = api.measStats([{x:0,y:0},{x:300,y:400}]);
T('meas: 2-pt segment length', Math.abs(st.perimM - 500) < 1e-6);
T('meas: 2-pt no area', st.areaM2 === 0);
T('meas: empty', api.measStats([]).perimM === 0 && api.measStats([]).areaM2 === 0);
T('meas: fmt hectares', api.measFmt({areaM2:10000, perimM:400}).A.includes('ha') && api.measFmt({areaM2:10000, perimM:400}).A.includes('100'));
T('meas: fmt small m2', api.measFmt({areaM2:150, perimM:50}).A.includes('m²'));
T('meas: fmt mid are', api.measFmt({areaM2:500, perimM:90}).A.includes('5.0 are'));
T('meas: fmt km perim', api.measFmt({areaM2:0, perimM:2500}).P === '2.50 km');
T('meas: fmt zero dash', api.measFmt({areaM2:0, perimM:10}).A === '—');

/* ---- topo ---- */
const topo = { type:'Topology', transform:{scale:[2,3],translate:[10,20]},
  arcs:[ [[1,1],[1,2]], [[5,5],[1,0],[0,1]] ],
  objects:{ a:{ type:'GeometryCollection', geometries:[
    { type:'Polygon', arcs:[[0]], properties:{name:'P1'} },
    { type:'MultiPolygon', arcs:[[[1]],[[0]]], properties:{name:'M1'} } ] } } };
let pts = api.topoArcPoints(topo, 0);
T('topo: delta+transform decode', JSON.stringify(pts) === JSON.stringify([[12,23],[14,29]]));
T('topo: negative idx reverses', JSON.stringify(api.topoArcPoints(topo, ~0)) === JSON.stringify([[14,29],[12,23]]));
let ring = api.topoRing(topo, [0]);
T('topo: ring closes', ring.length === 3 && ring[0][0] === ring[2][0] && ring[0][1] === ring[2][1]);
const polys = api.topoToPolys(topo);
T('topo: collection walk poly count', polys.length === 3);
T('topo: props carried', polys[0].props.name === 'P1' && polys[1].props.name === 'M1');
const topoRaw = { type:'Topology', arcs:[[[7,8],[9,10]]], objects:{ b:{type:'Polygon', arcs:[[0]]} } };
T('topo: non-quantized arcs pass through', JSON.stringify(api.topoArcPoints(topoRaw,0)) === JSON.stringify([[7,8],[9,10]]));

/* ---- search ---- */
T('search: norm trims/lowers/collapses', api.searchNorm('  KUTA   Selatan ') === 'kuta selatan');
T('search: norm strips diacritics', api.searchNorm('Ubúd') === 'ubud');
T('search: norm null-safe', api.searchNorm(null) === '' && api.searchNorm(undefined) === '');
T('search: exact = 100', api.searchScore('kuta', 'Kuta') === 100);
T('search: prefix beats word-start', api.searchScore('kuta', 'Kuta Selatan') > api.searchScore('kuta', 'South Kuta'));
T('search: word-start beats substring', api.searchScore('kuta', 'South Kuta') > api.searchScore('kuta', 'Bukutan'));
T('search: no match −1', api.searchScore('xyz', 'Kuta') === -1);
T('search: empty query −1', api.searchScore('', 'Kuta') === -1 && api.searchScore('a', null) === -1);
let r = api.searchRank('kuta', [
  {name:'Kuta', kind:'regency'}, {name:'Kuta', kind:'kecamatan'},
  {name:'Kuta Utara', kind:'kecamatan'}, {name:'Bukutan', kind:'desa'}, {name:'Zzz', kind:'desa'}]);
T('search: exact first', r[0].name === 'Kuta');
T('search: kind tiebreak kec>reg', r[0].kind === 'kecamatan' && r[1].kind === 'regency');
T('search: non-matches dropped', r.every(c => c.name !== 'Zzz') && r.length === 4);
r = api.searchRank('ku', [{name:'Kuta', kind:'desa'}, {name:'Kubu', kind:'desa'}], 9);
T('search: alpha tiebreak', r[0].name === 'Kubu' && r[1].name === 'Kuta');
T('search: limit respected', api.searchRank('a', [{name:'aa',kind:'desa'},{name:'ab',kind:'desa'},{name:'ac',kind:'desa'}], 2).length === 2);

/* ---- index desa[] candidates (viewer side of merge.py v1.1 contract) ---- */
const IDX = [
  { file:'a.json', kecamatan:'Kuta', bbox:[1,2,3,4], desa:['Legian','Seminyak',''] },
  { file:'b.json', kecamatan:'Mengwi', bbox:[5,6,7,8] },
  { file:'c.json', kecamatan:'Kuta', bbox:[1,2,3,4], desa:['Legian','Tuban'] } ];
const seen = new Set(['Seminyak·Kuta']);
const ic = api.searchIndexDesaCands(IDX, seen);
T('idxdesa: loaded-key dedup', ic.every(c => c.name !== 'Seminyak'));
T('idxdesa: within-index dedup', ic.filter(c => c.name === 'Legian').length === 1);
T('idxdesa: empty names skipped, count right', ic.length === 2);
T('idxdesa: kind/ctx/file/bbox carried', ic[0].kind === 'desa' && ic[0].ctx === 'Kuta' && ic[0].file === 'a.json' && JSON.stringify(ic[0].bboxes) === '[[1,2,3,4]]');
T('idxdesa: entries without desa[] ignored', ic.every(c => c.ctx !== 'Mengwi'));
T('idxdesa: null index → [] and seen mutated', api.searchIndexDesaCands(null, new Set()).length === 0 && seen.has('Tuban·Kuta'));

/* ---- chunk eviction planner ---- */
const V = { w: 115.0, e: 115.2, s: -8.8, n: -8.6 };      /* margin 0.25 → 114.95–115.25 / −8.85–−8.55 */
const CH = (file, bbox, features, seen) => ({ file, bbox, features, seen });
const inV  = CH('in.json',   [115.05, -8.75, 115.15, -8.65], 400, 1);   /* inside raw view */
const farA = CH('farA.json', [115.6,  -8.2,  115.7,  -8.1 ], 400, 5);   /* far NE, newer */
const farB = CH('farB.json', [114.5,  -8.2,  114.6,  -8.1 ], 400, 3);   /* far W, older */
const OPT = { marginFrac: 0.25, maxChunks: 2, maxFeats: 1000 };
T('evict: under budget → none', api.chunkEvictPlan([inV, farA], V, OPT).length === 0);
let ep = api.chunkEvictPlan([inV, farA, farB], V, OPT);
T('evict: over chunk budget evicts to fit', ep.length === 1);
T('evict: oldest seen goes first', ep[0] === 'farB.json');
ep = api.chunkEvictPlan([inV, CH('x', [115.6, -8.2, 115.7, -8.1], 600, 2), CH('y', [114.3, -8.2, 114.4, -8.1], 600, 2)],
  V, { marginFrac: 0.25, maxChunks: 9, maxFeats: 1000 });
T('evict: feature budget, same tick → farthest first', ep.length === 1 && ep[0] === 'y');
ep = api.chunkEvictPlan([inV, CH('in2', [115.02, -8.78, 115.1, -8.7], 900, 1)], V, { marginFrac: 0.25, maxChunks: 1, maxFeats: 100 });
T('evict: protected never evicted even over budget', ep.length === 0);
ep = api.chunkEvictPlan([inV, farA, CH('edge', [115.21, -8.79, 115.24, -8.7], 50, 1)], V, { marginFrac: 0.25, maxChunks: 1, maxFeats: 9999 });
T('evict: margin ring protected; far one evicted', ep.length === 1 && ep[0] === 'farA.json');
ep = api.chunkEvictPlan([inV, CH('b', [115.6, -8.2, 115.7, -8.1], 10, 7), CH('a', [115.6, -8.2, 115.7, -8.1], 10, 7),
  CH('z', [114.4, -8.3, 114.5, -8.2], 10, 7)], V, { marginFrac: 0.25, maxChunks: 1, maxFeats: 9999 });
T('evict: order seen→distance→filename', JSON.stringify(ep) === '["z","a","b"]');
T('evict: empty/null → []', api.chunkEvictPlan([], V, OPT).length === 0 && api.chunkEvictPlan(null, V, OPT).length === 0);

/* ---- wms overlays (viewer side of pipeline/wms_overlays.py contract v1) ---- */
const WE = (nf, base, retrieved, params, kind) => ({ note_file: nf, host: 'h', kind: kind || 'wms', base,
  url_raw: base, params: params || {}, layers_known: !!(params && params.layers), retrieved: retrieved || null, purpose: null });
let dd = api.wmsDedupe([WE('a.note.txt', 'https://x/WMSServer', '2026-07-01'),
  WE('b.note.txt', 'https://x/WMSServer', '2026-07-10'), WE('c.note.txt', 'https://y/wms', null)]);
T('wms: dedupe newest retrieved wins per base', dd.length === 2 && dd.find(o => o.base === 'https://x/WMSServer').note_file === 'b.note.txt');
T('wms: dedupe output sorted by note_file', dd[0].note_file === 'b.note.txt' && dd[1].note_file === 'c.note.txt');
T('wms: dedupe null-retrieved loses + null-safe', api.wmsDedupe([WE('a', 'https://x', null), WE('b', 'https://x', '2026-01-01')])[0].note_file === 'b'
  && api.wmsDedupe(null).length === 0);
const BB = { w: 114.5, s: -8.8, e: 115.5, n: -8.1 };
let wu = api.wmsGetMapUrl({ base: 'https://x/WMSServer', params: { layers: 'pola_ruang' } }, BB, 800, 600);
T('wms: geturl 1.1.1 default → srs + lon,lat bbox', wu.includes('srs=EPSG:4326') && wu.includes('bbox=114.500000,-8.800000,115.500000,-8.100000') && wu.includes('version=1.1.1'));
T('wms: geturl base + GetMap + pixel size', wu.startsWith('https://x/WMSServer?service=WMS&request=GetMap') && wu.includes('width=800') && wu.includes('height=600'));
T('wms: geturl defaults png/transparent/empty styles', wu.includes('format=image%2Fpng') && wu.includes('transparent=true') && wu.includes('styles=&'));
wu = api.wmsGetMapUrl({ base: 'https://x/wms', params: { layers: 'a,b', version: '1.3.0', format: 'image/jpeg', transparent: 'FALSE', styles: 'default' } }, BB, 10, 20);
T('wms: geturl 1.3.0 → crs + lat,lon bbox order', wu.includes('crs=EPSG:4326') && wu.includes('bbox=-8.800000,114.500000,-8.100000,115.500000'));
T('wms: geturl declared params carried, commas literal', wu.includes('layers=a,b') && wu.includes('format=image%2Fjpeg') && wu.includes('transparent=false') && wu.includes('styles=default'));
T('wms: geturl null while layers unknown', api.wmsGetMapUrl({ base: 'https://x/wms', params: {} }, BB, 10, 10) === null);
let ps = api.wmsPixSize({ w: 114.4, e: 115.8, s: -8.9, n: -8.0 }, 1400);
T('wms: pixsize landscape caps width, aspect sane', ps.w === 1400 && ps.h > 800 && ps.h < 1000);
T('wms: pixsize portrait caps height', api.wmsPixSize({ w: 115.0, e: 115.1, s: -8.9, n: -8.0 }, 1000).h === 1000);
T('wms: pixsize degenerate → 1×1', api.wmsPixSize({ w: 115, e: 115, s: -8, n: -8 }, 1000).w === 1);
const CAPS = '<WMS_Capabilities><Capability><Layer><Title>Root Group</Title>' +
  '<Layer queryable="1"><Name>pola_ruang</Name><Title><![CDATA[Pola Ruang]]></Title></Layer>' +
  '<Layer><Name>batas</Name><Title>Batas Admin</Title></Layer>' +
  '<Layer><Name>pola_ruang</Name><Title>dup</Title></Layer></Layer></Capability></WMS_Capabilities>';
const cl = api.wmsCapsLayers(CAPS);
T('wms: caps names deduped, doc order', cl.length === 2 && cl[0].name === 'pola_ruang' && cl[1].name === 'batas');
T('wms: caps titles right (cdata, after-name)', cl[0].title === 'Pola Ruang' && cl[1].title === 'Batas Admin');
T('wms: caps garbage/empty → []', api.wmsCapsLayers('<x>no layers</x>').length === 0 && api.wmsCapsLayers(null).length === 0);

if (bad) { console.error(`\n${n - bad}/${n} passed — ${bad} FAILED`); process.exit(1); }
console.log(`${n}/${n} viewer pure-block tests OK`);
