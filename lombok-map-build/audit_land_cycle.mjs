import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const sheets = {
  bali: 'pulau-bali/index.html',
  lombok: 'pulau-lombok-cloudflare-ready/index.html',
  sumbawa: 'sumbawa-map/index.html',
  sumba: 'pulau-sumba/index.html',
  gili: 'gili-islands/index.html',
};

function getPricing(html) {
  const i = html.indexOf('const PRICING =');
  if (i < 0) return null;
  const start = html.indexOf('{', i);
  let depth = 0;
  let end = -1;
  for (let j = start; j < html.length; j++) {
    const c = html[j];
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        end = j;
        break;
      }
    }
  }
  if (end < 0) return null;
  try {
    return JSON.parse(html.slice(start, end + 1));
  } catch (e) {
    return { err: String(e) };
  }
}

function platKeys(html) {
  const m = html.match(/const PLAT2_LINKS\s*=\s*(\{[\s\S]*?\n\});/);
  if (!m) {
    if (/PLAT2_LINKS\s*=\s*null/.test(html)) return { nullish: true, keys: [] };
    return { keys: [] };
  }
  const body = m[1];
  const keys = [...body.matchAll(/\n\s{2}([a-z][a-z0-9_]*)\s*:/g)].map((x) => x[1]);
  return { keys };
}

const report = [];

for (const [name, rel] of Object.entries(sheets)) {
  const html = fs.readFileSync(path.join(root, rel), 'utf8');
  const pr = getPricing(html);
  if (!pr || pr.err) {
    report.push({ name, error: pr?.err || 'no PRICING' });
    continue;
  }
  const keys = Object.keys(pr.areas || {});
  let thin = 0;
  let noTenure = 0;
  let noSeg = 0;
  let noInvest = 0;
  let noAppr = 0;
  const shortNotes = [];
  const weakSegLabels = [];
  for (const k of keys) {
    const a = pr.areas[k];
    const n = (a.land && a.land.notes) || a.notes || '';
    if (n.length < 140) {
      thin++;
      shortNotes.push(`${k}:${n.length}`);
    }
    if (!(a.land && a.land.tenure)) noTenure++;
    const segs = (a.land && a.land.segments) || a.segments;
    if (!segs || !Object.keys(segs).length) noSeg++;
    else {
      for (const [sk, sv] of Object.entries(segs)) {
        const lab = (sv && (sv.label || sv.name)) || sk;
        if (/^(inland|near|near_coast|beach|beachfront|s\d)$/i.test(String(lab))) {
          // generic key-as-label ok if structured
        }
        if (sv && typeof sv === 'object' && !sv.min && !sv[0] && !Array.isArray(sv)) {
          // ignore
        }
      }
    }
    if (!(a.invest || (a.land && a.land.invest))) noInvest++;
    const ap =
      (a.land && (a.land.appreciation || a.land.appr || a.land.lappr)) ||
      a.appreciation ||
      a.lappr;
    if (ap == null) noAppr++;
  }
  const oceanUSU = /userSpaceOnUse/.test(html);
  const oBB = /objectBoundingBox/.test(html);
  const dashNone = /stroke-dasharray\s*:\s*none/.test(html);
  const hasCompare =
    /mode-compare/.test(html) ||
    /case ['"]compare['"]/.test(html) ||
    /mode === ['"]compare['"]/.test(html) ||
    /'compare'/.test(html) && /ledger/.test(html);
  const plat = platKeys(html);
  const missingPlat = [];
  if (plat.keys.length && name === 'bali') {
    for (const k of keys) if (!plat.keys.includes(k)) missingPlat.push(k);
  }
  // segment sample from first few priced
  const samples = keys.slice(0, 4).map((k) => {
    const a = pr.areas[k];
    const segs = (a.land && a.land.segments) || a.segments || {};
    const shape = Object.entries(segs)
      .map(([sk, sv]) => {
        if (Array.isArray(sv)) return `${sk}=[${sv}]`;
        if (sv && typeof sv === 'object')
          return `${sk}{${Object.keys(sv).join(',')}}`;
        return `${sk}=${sv}`;
      })
      .join(';');
    return `${k}:{${shape}}`;
  });

  // land panel plat CTA quality
  const platCta = /plat2link/.test(html);
  const areaQ = /&area=/.test(html);
  const keyQ = /&key=/.test(html);

  // ledger land cols
  const hasSegmid = /segmid|core mid|near mid|nearMid|seg_mid/i.test(html);
  const hasTenureChip = /tenureChip|tenure-chip|tenure chip|shortTenure|tenureLabel/i.test(html);

  report.push({
    name,
    areas: keys.length,
    thin,
    shortNotes: shortNotes.slice(0, 12),
    noTenure,
    noSeg,
    noInvest,
    noAppr,
    oceanUSU,
    oBB,
    dashNone,
    hasCompare,
    platKeys: plat.nullish ? 'null' : plat.keys.length,
    missingPlat,
    platCta,
    areaQ,
    keyQ,
    hasSegmid,
    hasTenureChip,
    samples,
  });
}

// view.html
const view = fs.readFileSync(path.join(root, 'view.html'), 'utf8');
const viewReport = {
  atlasState: /atlas-state|pulau-sheet/.test(view),
  forwardsArea: /area/.test(view) && /mode/.test(view),
  withModeLive: /withMode|searchParams|replaceState/.test(view),
};

// gili gen_page vs live land panel feature parity
const giliLive = fs.readFileSync(path.join(root, 'gili-islands/index.html'), 'utf8');
const giliBuild = fs.readFileSync(path.join(root, 'gili-islands/build/index.html'), 'utf8');
const giliGen = fs.readFileSync(path.join(root, 'gili-islands/build/gen_page.py'), 'utf8');
const giliParity = {
  livePlatCta: /plat2link/.test(giliLive),
  buildPlatCta: /plat2link/.test(giliBuild),
  genPlatCta: /plat2link/.test(giliGen),
  liveCompare: /compare|ledger/i.test(giliLive) && /segmid|Core mid|Near mid/i.test(giliLive),
  buildCompare: /compare|ledger/i.test(giliBuild) && /segmid|Core mid|Near mid/i.test(giliBuild),
  genCompare: /compare|ledger/i.test(giliGen),
  liveLandMetaKeys: Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'gili-islands/build/land_meta.json'), 'utf8'))).length,
  liveTenureInPanel: /land\.tenure|l\.tenure/.test(giliLive),
  buildTenureInPanel: /land\.tenure|l\.tenure/.test(giliBuild),
  genTenureInPanel: /tenure/.test(giliGen),
};

console.log(JSON.stringify({ report, viewReport, giliParity }, null, 2));
