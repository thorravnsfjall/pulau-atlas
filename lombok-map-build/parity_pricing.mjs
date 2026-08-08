/**
 * Compare live Lombok PRICING (near-coast bands + verified) against what
 * pricing.mjs + LAND_META + field-scoped FACTORS would emit.
 *
 * Catches: verified-only OVERRIDES zeroing factors, missing verified flags,
 * land band drift vs live sheet.
 *
 *   node parity_pricing.mjs
 *   npm run parity
 *
 * Exit 0 = match (or soft-only). Exit 1 = hard band/verified mismatch.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PLACES, AREA_ORDER } from './data/places.mjs';
import {
  TIERS, BR_FACTORS, MONTHLY_NIGHTS, IDR_PER_USD, BEACHFRONT, FACTORS,
  AREA_NOTES, LAND_META, OVERRIDES,
} from './data/pricing.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ATLAS_ROOT = path.resolve(__dirname, '..');
const LIVE = process.env.DEPLOYED
  || path.join(ATLAS_ROOT, 'pulau-lombok-cloudflare-ready', 'index.html');

const nice = n =>
  n >= 100000 ? Math.round(n / 5000) * 5000
  : n >= 10000 ? Math.round(n / 500) * 500
  : n >= 1000 ? Math.round(n / 100) * 100
  : n >= 100 ? Math.round(n / 5) * 5
  : Math.round(n);
const mul = (pair, f) => [nice(pair[0] * f), nice(pair[1] * f)];

function buildAreas() {
  const areas = {};
  for (const id of AREA_ORDER) {
    const pl = PLACES[id];
    const cfg = TIERS[pl.tier];
    const ov = OVERRIDES[id];
    const fBase = FACTORS[id] || 1;
    const fL = ov?.land ? 1 : fBase;
    const landBase = mul(ov?.land || cfg.land, fL);
    const lm = LAND_META[id] || {};
    const hasBf = lm.has_beachfront != null ? !!lm.has_beachfront : BEACHFRONT.has(id);
    const segments = {
      inland: { usd_per_are: mul(landBase, 0.6) },
      near_coast: { usd_per_are: landBase },
    };
    if (hasBf) segments.beachfront = { usd_per_are: mul(landBase, 2.6) };
    areas[id] = {
      tier: pl.tier,
      verified: ov?.verified || false,
      land: {
        per_are_usd: landBase,
        segments,
        has_beachfront: hasBf,
        notes: AREA_NOTES[id] || ov?.note || '',
        tenure: lm.tenure || null,
      },
      invest: lm.invest || null,
    };
  }
  return areas;
}

function extractLive(html) {
  const m = html.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  if (!m) throw new Error('live PRICING not found in ' + LIVE);
  return new Function('return (' + m[1] + ')')();
}

if (!fs.existsSync(LIVE)) {
  console.error('parity_pricing: live sheet missing', LIVE);
  process.exit(1);
}

const live = extractLive(fs.readFileSync(LIVE, 'utf8'));
const src = buildAreas();

const hard = [];
const soft = [];
let bandMatch = 0;
let verifiedSrc = 0;
let verifiedLive = 0;

for (const id of AREA_ORDER) {
  const a = src[id];
  const b = live.areas?.[id];
  if (!b) {
    hard.push(`live missing area ${id}`);
    continue;
  }
  if (a.verified) verifiedSrc++;
  if (b.verified) verifiedLive++;

  const na = a.land.segments?.near_coast?.usd_per_are;
  const nl = b.land?.segments?.near_coast?.usd_per_are;
  if (!na || !nl) {
    soft.push(`${id}: near segment missing src/live`);
    continue;
  }
  if (na[0] !== nl[0] || na[1] !== nl[1]) {
    hard.push(`${id}: near band src=[${na}] live=[${nl}]`);
  } else {
    bandMatch++;
  }

  const vs = a.verified ? String(a.verified) : '';
  const vl = b.verified ? String(b.verified) : '';
  if (vs !== vl) {
    hard.push(`${id}: verified src=${vs || 'false'} live=${vl || 'false'}`);
  }

  // Notes: source should not be drastically shorter than live
  const ns = (a.land.notes || '').length;
  const nl2 = (b.land?.notes || '').length;
  if (nl2 >= 140 && ns < 100) soft.push(`${id}: source notes thin (${ns} vs live ${nl2})`);
  if (b.land?.tenure && !a.land.tenure) soft.push(`${id}: source missing tenure`);
}

// Structural
if (Object.keys(live.areas || {}).length !== AREA_ORDER.length) {
  soft.push(`live areas ${Object.keys(live.areas).length} vs ORDER ${AREA_ORDER.length}`);
}

const summary = {
  live: LIVE,
  areas: AREA_ORDER.length,
  bandMatch,
  verifiedSrc,
  verifiedLive,
  hard: hard.length,
  soft: soft.length,
  hardIssues: hard,
  softIssues: soft,
};

console.log(JSON.stringify(summary, null, 2));
if (hard.length) {
  console.error('PARITY FAIL', hard.length, 'hard issues');
  process.exit(1);
}
console.log('PARITY OK bands', bandMatch + '/' + AREA_ORDER.length, 'verified', verifiedSrc);
process.exit(0);
