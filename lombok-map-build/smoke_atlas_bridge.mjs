/**
 * Smoke: deep-link boot + atlas bridge wiring + land panel fields + regressions.
 * Run from atlas root or lombok-map-build/.
 */
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
function findRoot() {
  for (const c of [process.cwd(), path.resolve(__dirname, '..'), __dirname]) {
    if (
      fs.existsSync(path.join(c, 'view.html')) &&
      fs.existsSync(path.join(c, 'pulau-bali', 'index.html'))
    )
      return c;
  }
  throw new Error('Cannot find pulau-atlas root');
}
const ROOT = findRoot();
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function parseConst(html, name) {
  const s = html.indexOf(`const ${name} = `);
  if (s < 0) return null;
  const j = html.indexOf('{', s);
  let d = 0, e = -1;
  for (let i = j; i < html.length; i++) {
    if (html[i] === '{') d++;
    else if (html[i] === '}') {
      d--;
      if (d === 0) {
        e = i;
        break;
      }
    }
  }
  return JSON.parse(html.slice(j, e + 1));
}

function syntaxOk(rel) {
  const h = read(rel);
  const scripts = [...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (let i = 0; i < scripts.length; i++) {
    try {
      new Function(scripts[i]);
    } catch (err) {
      return { ok: false, err: `${rel} script ${i}: ${err.message}` };
    }
  }
  return { ok: true, n: scripts.length };
}

const sheets = [
  ['bali', 'pulau-bali/index.html'],
  ['lombok', 'pulau-lombok-cloudflare-ready/index.html'],
  ['sumbawa', 'sumbawa-map/index.html'],
  ['sumba', 'pulau-sumba/index.html'],
  ['gili', 'gili-islands/index.html'],
];

const issues = [];
const ok = [];

for (const [lab, f] of sheets) {
  const h = read(f);
  const syn = syntaxOk(f);
  if (!syn.ok) issues.push(syn.err);

  const checks = {
    bridge: h.includes('function notifyAtlasParent'),
    areaName: h.includes('areaName: areaName') || h.includes('areaName:areaName'),
    urlMirror: /history\.replaceState/.test(h) && /searchParams\.set\(\s*['"]area['"]/.test(h),
    openKey: h.includes('window._openAreaKey = key'),
    closeKey: h.includes("_openAreaKey = null"),
    areaBoot: h.includes('requestedArea'),
    modeBoot: h.includes("get('mode')"),
    ocean: (h.match(/userSpaceOnUse/g) || []).length > 0,
    obb: (h.match(/objectBoundingBox/g) || []).length === 0,
    dashNone: (h.match(/stroke-dasharray:\s*none/g) || []).length > 0,
    segmid: h.includes('segmid'),
    tenureCol: h.includes("id:'tenure'") || h.includes('id:"tenure"') || h.includes("id: 'tenure'"),
  };

  const p = parseConst(h, 'PRICING');
  let thin = 0,
    noTenure = 0,
    noSeg = 0,
    sampleKey = Object.keys(p.areas)[0];
  for (const [k, a] of Object.entries(p.areas)) {
    const L = a.land || {};
    if (((L.notes || '').length) < 140) thin++;
    if (!L.tenure) noTenure++;
    if (!L.segments) noSeg++;
  }

  // ensure boot area key exists in AREAS for samples
  const a = parseConst(h, 'AREAS');
  const sampleArea = Object.keys(a)[0];

  for (const [k, v] of Object.entries(checks)) {
    if (!v) issues.push(`${lab}: missing ${k}`);
  }
  if (thin) issues.push(`${lab}: ${thin} thin notes`);
  if (noTenure) issues.push(`${lab}: ${noTenure} no tenure`);
  if (noSeg) issues.push(`${lab}: ${noSeg} no segments`);

  ok.push({
    lab,
    areas: Object.keys(p.areas).length,
    thin,
    sampleArea,
    ...checks,
    syntax: syn.ok,
  });
}

// view.html
const view = read('view.html');
const viewChecks = {
  liveQs: view.includes('function liveQs'),
  message: view.includes("type: 'atlas-state'") || view.includes('atlas-state'),
  withModeArea: view.includes("area=") || view.includes("get('area')"),
  clearAreaOnHop: view.includes("delete('area')"),
  areaNameDisplay: view.includes('liveAreaName') && view.includes('d.areaName'),
};
for (const [k, v] of Object.entries(viewChecks)) {
  if (!v) issues.push(`view: missing ${k}`);
}
const vsyn = syntaxOk('view.html');
if (!vsyn.ok) issues.push(vsyn.err);

// Bali PLAT2
const bali = read('pulau-bali/index.html');
const pBali = parseConst(bali, 'PRICING');
const platMatch = bali.match(/const PLAT2_LINKS\s*=\s*\{([\s\S]*?)\n\};/);
const linkKeys = platMatch
  ? [...platMatch[1].matchAll(/^\s*([a-z0-9_]+)\s*:/gm)].map((x) => x[1])
  : [];
const missingPlat = Object.keys(pBali.areas).filter((k) => !linkKeys.includes(k));
if (missingPlat.length) issues.push(`bali plat2 missing ${missingPlat.length}: ${missingPlat.slice(0, 5)}`);
if (!bali.includes('&key=')) issues.push('bali plat2 missing key param');
const plat2 = read('pulau-bali/plat2.html');
if (!plat2.includes("QS.get('key')") && !plat2.includes('get("key")') && !plat2.includes("get('key')")) {
  issues.push('plat2 missing key reverse link');
}

// Simulate deep-link resolution for sample keys
const deepLinks = [
  ['bali', 'canggu'],
  ['lombok', 'kuta_lombok'],
  ['gili', 'tra_sentral'],
  ['sumba', 'nihiwatu'],
  ['sumbawa', 'maluk'],
];
for (const [lab, key] of deepLinks) {
  const f = sheets.find((s) => s[0] === lab)[1];
  const a = parseConst(read(f), 'AREAS');
  const p = parseConst(read(f), 'PRICING');
  if (!a[key]) issues.push(`deep-link AREAS missing ${lab}/${key}`);
  if (!p.areas[key]?.land?.notes) issues.push(`deep-link land notes missing ${lab}/${key}`);
}

console.log(JSON.stringify({ root: ROOT, ok, viewChecks, plat2Keys: linkKeys.length, issues }, null, 2));
if (issues.length) process.exitCode = 1;
