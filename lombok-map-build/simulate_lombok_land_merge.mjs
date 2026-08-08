/**
 * Simulate patch.mjs land merge without writing the deploy sheet.
 */
import { PLACES, AREA_ORDER } from './data/places.mjs';
import {
  TIERS,
  BR_FACTORS,
  MONTHLY_NIGHTS,
  IDR_PER_USD,
  BEACHFRONT,
  FACTORS,
  AREA_NOTES,
  LAND_META,
  OVERRIDES,
} from './data/pricing.mjs';

const nice = (n) =>
  n >= 100000
    ? Math.round(n / 5000) * 5000
    : n >= 10000
      ? Math.round(n / 500) * 500
      : n >= 1000
        ? Math.round(n / 100) * 100
        : n >= 100
          ? Math.round(n / 5) * 5
          : Math.round(n);
const mul = (pair, f) => [nice(pair[0] * f), nice(pair[1] * f)];
const brRange = (base2, br, f = 1) => mul(base2, BR_FACTORS[br] * f);

const issues = [];
let withTenure = 0,
  withInvest = 0,
  withNotes = 0;

for (const id of AREA_ORDER) {
  const pl = PLACES[id];
  if (!pl) {
    issues.push(id + ': no place');
    continue;
  }
  const cfg = TIERS[pl.tier];
  const ov = OVERRIDES[id];
  const f = ov ? 1 : FACTORS[id] || 1;
  const landBase = mul(ov?.land || cfg.land, f);
  const lm = LAND_META[id] || {};
  const hasBf = lm.has_beachfront != null ? !!lm.has_beachfront : BEACHFRONT.has(id);
  const notes = AREA_NOTES[id] || ov?.note || '';
  if (!notes || notes.length < 80) issues.push(id + ': short notes ' + (notes?.length || 0));
  else withNotes++;
  if (lm.tenure) withTenure++;
  else issues.push(id + ': no tenure');
  if (lm.invest) withInvest++;
  else issues.push(id + ': no invest');
  if (!landBase[0]) issues.push(id + ': bad land base');
  if (hasBf && !BEACHFRONT.has(id) && lm.has_beachfront == null) {
    /* ok via meta */
  }
}

console.log({
  areas: AREA_ORDER.length,
  withNotes,
  withTenure,
  withInvest,
  landMetaKeys: Object.keys(LAND_META).length,
  areaNotesKeys: Object.keys(AREA_NOTES).length,
  issues: issues.slice(0, 20),
  issueCount: issues.length,
});
if (issues.length) process.exitCode = 1;
