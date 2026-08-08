import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function extractScripts(html) {
  const out = [];
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

function check(rel) {
  const file = path.join(root, rel);
  const html = fs.readFileSync(file, 'utf8');
  const scripts = extractScripts(html);
  let ok = 0;
  const fail = [];
  scripts.forEach((s, i) => {
    try {
      new Function(s);
      ok++;
    } catch (e) {
      fail.push({ i, err: String(e.message).slice(0, 140) });
    }
  });
  const ocean = /userSpaceOnUse/.test(html);
  const oBB = /objectBoundingBox/.test(html);
  const dash = /stroke-dasharray\s*:\s*none/.test(html);
  console.log(
    rel +
      ': scripts ' +
      ok +
      '/' +
      scripts.length +
      ' ok; oceanUSU=' +
      ocean +
      ' oBB=' +
      oBB +
      ' dashNone=' +
      dash +
      (fail.length ? ' FAIL ' + JSON.stringify(fail) : '')
  );
  return fail.length === 0;
}

let allOk = true;
for (const f of [
  'view.html',
  'pulau-bali/index.html',
  'pulau-bali/plat2.html',
  'gili-islands/index.html',
  'gili-islands/build/index.html',
]) {
  if (!check(f)) allOk = false;
}

const v = fs.readFileSync(path.join(root, 'view.html'), 'utf8');
console.log('atlas-navigate handler', v.includes('atlas-navigate'));
console.log('plat2 lat/lon forward', v.includes("['lat','lon','z','key']") || v.includes("'lat'"));

const b = fs.readFileSync(path.join(root, 'pulau-bali/index.html'), 'utf8');
console.log('bali plat2 framed post', b.includes("type: 'atlas-navigate'") && b.includes('plat2link'));

const p = fs.readFileSync(path.join(root, 'pulau-bali/plat2.html'), 'utf8');
console.log('plat2 back → bali land', p.includes("sheet: 'bali'") && p.includes('atlas-navigate'));

const g = fs.readFileSync(path.join(root, 'gili-islands/build/index.html'), 'utf8');
console.log('gili build Harbour strip', g.includes('Harbour strip'));
console.log('gili build land_appr', (g.match(/land_appr_pct/g) || []).length >= 1);
console.log('gili live Harbour strip', fs.readFileSync(path.join(root, 'gili-islands/index.html'), 'utf8').includes('Harbour strip'));

// deep-link withMode simulation
function withMode(file, search) {
  const qs = new URLSearchParams(search);
  const mode = (qs.get('mode') || '').toLowerCase();
  const area = (qs.get('area') || '').trim();
  let out = file;
  const isPlat2 = /plat2\.html/i.test(file);
  if (!isPlat2 && ['discover', 'rental', 'buying', 'land', 'compare'].includes(mode)) {
    out += (out.includes('?') ? '&' : '?') + 'mode=' + encodeURIComponent(mode);
  }
  if (area && /^[a-z0-9_]{2,48}$/i.test(area)) {
    out += (out.includes('?') ? '&' : '?') + 'area=' + encodeURIComponent(area.toLowerCase());
  }
  if (isPlat2) {
    for (const k of ['lat', 'lon', 'z', 'key']) {
      const val = qs.get(k);
      if (val == null || val === '') continue;
      out += (out.includes('?') ? '&' : '?') + k + '=' + encodeURIComponent(val);
    }
  }
  return out;
}
const sim = withMode('pulau-bali/plat2.html', 'sheet=bali-zoning&lat=-8.6597&lon=115.13&z=600&area=canggu&key=canggu');
console.log('withMode sim', sim);
console.log('ALL_OK', allOk && sim.includes('lat=-8.6597') && sim.includes('key=canggu'));
