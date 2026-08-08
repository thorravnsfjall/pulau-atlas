/**
 * Parity: live island PRICING land enrichment vs source land_meta / areas_content.
 * Covers Gili, Sumba, Sumbawa (Lombok has parity_pricing.mjs).
 *
 *   node parity_land_meta.mjs
 *   npm run parity:meta
 *
 * Exit 1 only on hard band/key mismatches; soft issues print but pass.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const hard = [];
const soft = [];
const rows = [];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function extractPricing(html, label) {
  const m = html.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  if (!m) {
    hard.push(`${label}: PRICING not found`);
    return null;
  }
  try {
    return new Function('return (' + m[1] + ')')();
  } catch (e) {
    hard.push(`${label}: PRICING parse ${e.message}`);
    return null;
  }
}

function nearOf(area) {
  return area?.land?.segments?.near_coast?.usd_per_are
    || area?.land?.per_are_usd
    || null;
}

function pairEq(a, b) {
  if (!a || !b) return false;
  return a[0] === b[0] && a[1] === b[1];
}

// ── Gili: full land object in land_meta.json ─────────────────────
function checkGili() {
  const label = 'gili';
  const live = extractPricing(read('gili-islands/index.html'), label);
  const meta = JSON.parse(read('gili-islands/build/land_meta.json'));
  const areas = meta.areas || meta;
  if (!live) return;
  let band = 0, tenure = 0, keys = 0;
  const liveKeys = Object.keys(live.areas || {});
  for (const k of liveKeys) {
    keys++;
    const L = live.areas[k];
    const M = areas[k];
    if (!M) {
      hard.push(`${label}: meta missing ${k}`);
      continue;
    }
    const ln = nearOf(L);
    const mn = M.land?.segments?.near_coast?.usd_per_are || M.land?.per_are_usd;
    if (ln && mn) {
      if (pairEq(ln, mn)) band++;
      else hard.push(`${label} ${k}: near src=${JSON.stringify(mn)} live=${JSON.stringify(ln)}`);
    } else soft.push(`${label} ${k}: near missing`);
    const lt = L.land?.tenure || '';
    const mt = M.land?.tenure || M.tenure || '';
    if (lt && mt && lt === mt) tenure++;
    else if (lt && !mt) soft.push(`${label} ${k}: meta missing tenure`);
    const nl = (L.land?.notes || '').length;
    const nm = (M.land?.notes || M.notes || '').length;
    if (nl >= 140 && nm < 100) soft.push(`${label} ${k}: meta notes thin ${nm} vs live ${nl}`);
  }
  if (Object.keys(areas).length !== liveKeys.length) {
    soft.push(`${label}: meta keys ${Object.keys(areas).length} vs live ${liveKeys.length}`);
  }
  rows.push({ key: label, live: liveKeys.length, bandMatch: band, tenureMatch: tenure });
}

// ── Sumba: notes/tenure/verified in land_meta.json (bands from tiers) ─
function checkSumba() {
  const label = 'sumba';
  const live = extractPricing(read('pulau-sumba/index.html'), label);
  const meta = JSON.parse(read('pulau-sumba/build/land_meta.json'));
  const areas = meta.areas || meta;
  if (!live) return;
  let tenure = 0, notes = 0, verified = 0, keys = 0;
  for (const k of Object.keys(live.areas || {})) {
    keys++;
    const L = live.areas[k];
    const M = areas[k];
    if (!M) {
      hard.push(`${label}: meta missing ${k}`);
      continue;
    }
    const lt = L.land?.tenure || '';
    const mt = M.tenure || M.land?.tenure || '';
    if (lt && mt) {
      if (lt === mt) tenure++;
      else soft.push(`${label} ${k}: tenure drift`);
    }
    const nl = (L.land?.notes || '').length;
    const nm = (M.notes || M.land?.notes || '').length;
    if (nl >= 140 && nm >= 140) notes++;
    else if (nl >= 140 && nm < 100) soft.push(`${label} ${k}: meta notes thin`);
    const lv = L.verified ? String(L.verified) : '';
    const mv = M.verified ? String(M.verified) : '';
    if (lv || mv) {
      if (lv === mv) verified++;
      else if (lv && !mv) soft.push(`${label} ${k}: meta missing verified ${lv}`);
    }
  }
  rows.push({ key: label, live: keys, tenureMatch: tenure, notesOk: notes, verifiedMatch: verified });
}

// ── Sumbawa: land_near_usd + land.tenure/notes in areas_content.json ─
function checkSumbawa() {
  const label = 'sumbawa';
  const live = extractPricing(read('sumbawa-map/index.html'), label);
  const content = JSON.parse(read('sumbawa-map/build/data/areas_content.json'));
  if (!live) return;
  let band = 0, tenure = 0, withNear = 0, keys = 0;
  for (const k of Object.keys(live.areas || {})) {
    keys++;
    const L = live.areas[k];
    const C = content[k];
    if (!C) {
      hard.push(`${label}: content missing ${k}`);
      continue;
    }
    const ln = L.land?.segments?.near_coast?.usd_per_are;
    const cn = C.pricing?.land_near_usd;
    if (cn && ln) {
      withNear++;
      // allow rounding noise of ±1 on rounded sig values? require exact for now
      if (pairEq(ln, cn)) band++;
      else hard.push(`${label} ${k}: near content=${JSON.stringify(cn)} live=${JSON.stringify(ln)}`);
    }
    const lt = L.land?.tenure || '';
    const ct = C.land?.tenure || '';
    if (lt && ct) {
      if (lt === ct) tenure++;
      else soft.push(`${label} ${k}: tenure drift`);
    } else if (lt && !ct) soft.push(`${label} ${k}: content missing tenure`);
    const nl = (L.land?.notes || '').length;
    const nm = (C.land?.notes || C.pricing?.notes || '').length;
    if (nl >= 140 && nm < 100) soft.push(`${label} ${k}: content notes thin`);
  }
  rows.push({
    key: label,
    live: keys,
    landNearOverrides: withNear,
    bandMatch: band,
    tenureMatch: tenure,
  });
}

checkGili();
checkSumba();
checkSumbawa();

const summary = {
  root: ROOT,
  rows,
  hard: hard.length,
  soft: soft.length,
  hardIssues: hard,
  softIssues: soft.slice(0, 30),
};

console.log(JSON.stringify(summary, null, 2));
if (hard.length) {
  console.error('META PARITY FAIL', hard.length);
  process.exit(1);
}
console.log(
  'META PARITY OK',
  rows.map((r) => r.key + ':' + (r.bandMatch != null ? r.bandMatch : r.tenureMatch)).join(' ')
);
process.exit(0);
