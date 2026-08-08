/**
 * Simulate build.py pricing + land/invest merge without Python.
 * Ensures a rebuild would keep deep notes for all 41 places.
 */
import fs from 'fs';

const IDR = 16400;
const TIERS = {
  S: { land_per_are: [6000, 20000], occupancy: 52 },
  A: { land_per_are: [2500, 9000], occupancy: 58 },
  B: { land_per_are: [1200, 4500], occupancy: 48 },
  C: { land_per_are: [500, 2000], occupancy: 40 },
  D: { land_per_are: [200, 900], occupancy: 30 },
  E: { land_per_are: [60, 350], occupancy: 18 },
};

function roundSig(v) {
  if (v >= 100000) return Math.round(v / 10000) * 10000;
  if (v >= 10000) return Math.round(v / 1000) * 1000;
  if (v >= 1000) return Math.round(v / 100) * 100;
  if (v >= 100) return Math.round(v / 10) * 10;
  return Math.round(v);
}
function scaled(rng, f) {
  return [roundSig(rng[0] * f), roundSig(rng[1] * f)];
}

const content = JSON.parse(fs.readFileSync('sumbawa-map/build/data/areas_content.json', 'utf8'));
const order = Object.keys(content);
let ok = 0;
const issues = [];

for (const a of order) {
  const spec = content[a].pricing;
  if (!spec) {
    issues.push(a + ': no pricing');
    continue;
  }
  const tier = content[a].tier;
  const t = TIERS[tier];
  if (!t) {
    issues.push(a + ': bad tier ' + tier);
    continue;
  }
  const f = spec.factor ?? 1;
  const coast = spec.coast || 'none';
  let display;
  if (spec.land_near_usd) {
    const nc = [roundSig(spec.land_near_usd[0]), roundSig(spec.land_near_usd[1])];
    display = coast === 'beach' ? scaled(nc, 2.2) : nc;
  } else {
    const land_base = scaled(t.land_per_are, f);
    if (coast === 'beach') display = scaled(land_base, 3.2);
    else if (coast === 'near' || coast === 'urban') display = scaled(land_base, 1.8);
    else display = land_base;
  }
  const land_meta = content[a].land || {};
  const notes = land_meta.notes || spec.notes || '';
  const invest = content[a].invest;
  if (!notes || notes.length < 80) issues.push(a + ': short notes ' + notes.length);
  if (!invest) issues.push(a + ': no invest');
  if (!display || display[0] <= 0) issues.push(a + ': bad display band');
  if (!land_meta.tenure) issues.push(a + ': no tenure');
  ok++;
}

console.log({ simulated: ok, total: order.length, issues });
if (issues.length) process.exitCode = 1;
