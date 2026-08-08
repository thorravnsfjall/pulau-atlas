/** Simulate gen_page land_meta merge without Python. */
import fs from 'fs';

const AREA_TIERS = {
  tra_harbour: 'A',
  tra_sentral: 'S',
  tra_northeast: 'A',
  tra_turtle: 'A',
  tra_northend: 'B',
  tra_sunset: 'A',
  tra_hill: 'E',
  tra_village: 'D',
  tra_southend: 'B',
  meno_north: 'C',
  meno_harbour: 'B',
  meno_lake: 'D',
  meno_west: 'B',
  meno_south: 'C',
  air_harbour: 'A',
  air_east: 'B',
  air_north: 'B',
  air_west: 'C',
  air_village: 'D',
};

const meta = JSON.parse(fs.readFileSync('gili-islands/build/land_meta.json', 'utf8'));
const issues = [];
let full = 0;
for (const [k, tier] of Object.entries(AREA_TIERS)) {
  const m = meta[k];
  if (!m || !m.land) {
    issues.push(k + ': missing land_meta');
    continue;
  }
  if ((m.land.notes || '').length < 100) issues.push(k + ': short notes');
  if (!m.land.tenure) issues.push(k + ': no tenure');
  if (!m.invest) issues.push(k + ': no invest');
  if (!m.land.segments) issues.push(k + ': no segments');
  full++;
}
console.log({
  metaKeys: Object.keys(meta).length,
  tierKeys: Object.keys(AREA_TIERS).length,
  full,
  issues,
});
if (issues.length) process.exitCode = 1;
