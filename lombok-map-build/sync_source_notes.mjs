/**
 * Sync deepened land notes into Lombok pricing.mjs AREA_NOTES
 * and Sumbawa areas_content.json so rebuilds keep the pass.
 */
import fs from 'fs';

// Pull live notes from patched sheets
function parsePricing(path) {
  const html = fs.readFileSync(path, 'utf8');
  const start = html.indexOf('const PRICING = ');
  const j = html.indexOf('{', start);
  let d = 0,
    e = -1;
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

const lom = parsePricing('pulau-lombok-cloudflare-ready/index.html');
const sum = parsePricing('sumbawa-map/index.html');

// --- Lombok pricing.mjs AREA_NOTES ---
let pm = fs.readFileSync('lombok-map-build/data/pricing.mjs', 'utf8');
const keysToSync = [
  'mangsit',
  'batulayar',
  'mataram_city',
  'lembar',
  'gili_gede',
  'bangko_bangko',
  'pemenang',
  'medana',
  'senaru',
  'sembalun',
  'tetebatu',
  'ekas',
  'pink_beach',
  'torok',
  'mawun',
  'are_guling',
  'gerupuk',
  'awang',
];

for (const k of keysToSync) {
  const note = lom.areas[k]?.land?.notes;
  if (!note) continue;
  // match key: '...' or key: "..." possibly multi-line truncated with …
  const re = new RegExp(`(\\b${k}\\s*:\\s*)(['"\`])([\\s\\S]*?)\\2`, 'm');
  if (!re.test(pm)) {
    console.warn('no AREA_NOTES match', k);
    continue;
  }
  const escaped = note.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  pm = pm.replace(re, `$1'${escaped}'`);
}
fs.writeFileSync('lombok-map-build/data/pricing.mjs', pm);
console.log('pricing.mjs AREA_NOTES synced', keysToSync.length);

// --- Sumbawa areas_content.json ---
const acPath = 'sumbawa-map/build/data/areas_content.json';
const ac = JSON.parse(fs.readFileSync(acPath, 'utf8'));
let n = 0;
for (const [k, a] of Object.entries(sum.areas)) {
  if (!ac[k]) continue;
  const note = a.land?.notes;
  if (!note) continue;
  if (!ac[k].land) ac[k].land = {};
  ac[k].land.notes = note;
  if (a.land.tenure) ac[k].land.tenure = a.land.tenure;
  if (a.land.zoning_note) ac[k].land.zoning_note = a.land.zoning_note;
  if (a.land.access) ac[k].land.access = a.land.access;
  if (a.land.water_type) ac[k].land.water_type = a.land.water_type;
  if (a.invest) ac[k].invest = a.invest;
  n++;
}
fs.writeFileSync(acPath, JSON.stringify(ac, null, 2) + '\n');
console.log('areas_content.json land notes synced', n);

// verify thin counts
function thinCount(p) {
  let t = 0,
    min = 9999;
  for (const a of Object.values(p.areas)) {
    const len = (a.land?.notes || '').length;
    if (len < 140) t++;
    if (len < min) min = len;
  }
  return { thin: t, min, areas: Object.keys(p.areas).length };
}
console.log('lombok live', thinCount(lom));
console.log('sumbawa live', thinCount(sum));
