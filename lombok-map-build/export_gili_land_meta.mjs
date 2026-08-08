/**
 * Export full PRICING.areas from live Gili sheet into build/land_meta.json
 * for gen_page.py merge on regenerate.
 *
 * Prefer unified: `node lombok-map-build/sync_land_meta.mjs --gili --write`
 * (also covers Sumba / Sumbawa / Lombok + post-sync parity).
 */
import fs from 'fs';

function parse(html, name) {
  const s = html.indexOf(`const ${name} = `);
  const j = html.indexOf('{', s);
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

const live = parse(fs.readFileSync('gili-islands/index.html', 'utf8'), 'PRICING');
const out = {};
for (const [k, a] of Object.entries(live.areas)) {
  out[k] = a; // full area pricing object
}
const path = 'gili-islands/build/land_meta.json';
fs.writeFileSync(path, JSON.stringify(out, null, 2) + '\n');
let notes = 0,
  invest = 0;
for (const a of Object.values(out)) {
  if ((a.land?.notes || '').length > 100) notes++;
  if (a.invest) invest++;
}
console.log({ path, areas: Object.keys(out).length, deepNotes: notes, invest });
