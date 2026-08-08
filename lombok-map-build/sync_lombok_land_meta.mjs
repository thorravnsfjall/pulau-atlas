/**
 * Sync live Lombok land enrichment into data/pricing.mjs
 * (AREA_NOTES + full LAND_META) so patch.mjs / assemble.mjs rebuilds keep it.
 */
import fs from 'fs';
import { AREA_NOTES as OLD_NOTES, LAND_META as OLD_META } from './data/pricing.mjs';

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

const live = parse(fs.readFileSync('pulau-lombok-cloudflare-ready/index.html', 'utf8'), 'PRICING');
const AREA_NOTES = { ...OLD_NOTES };
const LAND_META = {};

for (const [k, a] of Object.entries(live.areas)) {
  const L = a.land || {};
  if (L.notes && L.notes.length > 40) AREA_NOTES[k] = L.notes;
  LAND_META[k] = {
    ...(OLD_META[k] || {}),
  };
  if (a.invest) LAND_META[k].invest = a.invest;
  if (L.tenure) LAND_META[k].tenure = L.tenure;
  if (L.zoning_note) LAND_META[k].zoning_note = L.zoning_note;
  if (L.access) LAND_META[k].access = L.access;
  if (L.water_type) LAND_META[k].water_type = L.water_type;
  if (L.plot_are_typical) LAND_META[k].plot_are_typical = L.plot_are_typical;
  if (L.buildable_pct) LAND_META[k].buildable_pct = L.buildable_pct;
  if (L.has_beachfront != null) LAND_META[k].has_beachfront = L.has_beachfront;
  if (L.is_cliff != null) LAND_META[k].is_cliff = L.is_cliff;
  if (L.is_urban != null) LAND_META[k].is_urban = L.is_urban;
}

function serialize(obj, indent = 0) {
  return JSON.stringify(obj, null, 2)
    .replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:')
    .replace(/"/g, "'")
    .replace(/\n/g, '\n' + ' '.repeat(indent));
}

// Build JS export source for AREA_NOTES and LAND_META as ESM
function toEsmObject(name, obj) {
  const body = JSON.stringify(obj, null, 2);
  // keep JSON-compatible double quotes for safety in mjs
  return `export const ${name} = ${body};\n`;
}

let pm = fs.readFileSync('lombok-map-build/data/pricing.mjs', 'utf8');

// Replace AREA_NOTES block
const notesStart = pm.indexOf('export const AREA_NOTES = ');
const notesEnd = pm.indexOf('export const LAND_META = ');
if (notesStart < 0 || notesEnd < 0) {
  console.error('Could not find AREA_NOTES / LAND_META blocks');
  process.exit(1);
}
// Find end of LAND_META - next export or end of meaningful block
const afterMeta = pm.indexOf('\nexport ', notesEnd + 10);
const metaEnd = afterMeta > 0 ? afterMeta : pm.length;

const head = pm.slice(0, notesStart);
const tail = afterMeta > 0 ? pm.slice(afterMeta) : '\n';

const newBlocks =
  toEsmObject('AREA_NOTES', AREA_NOTES) +
  '\n// Land-panel enrichment consumed by patch.mjs / assemble.mjs (tenure, invest, access…)\n' +
  toEsmObject('LAND_META', LAND_META);

pm = head + newBlocks + (tail.startsWith('\n') ? tail : '\n' + tail);
fs.writeFileSync('lombok-map-build/data/pricing.mjs', pm);

console.log({
  notes: Object.keys(AREA_NOTES).length,
  meta: Object.keys(LAND_META).length,
  sampleMeta: LAND_META.senaru,
  sampleNoteLen: AREA_NOTES.senaru?.length,
});
