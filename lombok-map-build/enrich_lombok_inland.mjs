/**
 * Finish Lombok inland/east/placeholder land notes (26 areas).
 * Patches live index + merges into pricing.mjs AREA_NOTES / LAND_META.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = path.join(ROOT, 'pulau-lombok-cloudflare-ready', 'index.html');
const PRICING_SRC = path.join(ROOT, 'lombok-map-build', 'data', 'pricing.mjs');

/** @type {Record<string, {notes:string, tenure?:string, zoning_note?:string, access?:string, water_type?:string, invest?:object, verified?:string}>} */
const ENRICH = {
  // ── Mataram metro ──────────────────────────────────────────────
  ampenan: {
    notes:
      'Old harbour quarter — Dutch warehouses, Arab/Chinese kampungs, black-sand esplanade. Urban residential/commercial bands, not villa-coast math. Heritage fabric + flood/setback diligence on the waterfront strip. Local freehold market deeper than tourist coasts.',
    tenure: 'Local freehold common · foreigners via PT PMA (HGB) or long lease',
    zoning_note: 'Urban / heritage harbour overlays · waterfront setback',
    access: 'Mataram west · ~30–45 min to AMI corridor',
    water_type: 'Black sand esplanade · harbour',
    invest: { land_appr_pct: 6, driver: 'Harbour urban grid', years_to_2x: 12 },
  },
  cakranegara: {
    notes:
      'Balinese royal-grid quarter of Mataram (Taman Mayura, Meru temples). Dense residential/shophouse demand from local middle class — services and culture, not STR beach yield. Plot sizes small; assembly risk on larger plays.',
    tenure: 'Local freehold deeper · foreigners via PT PMA or lease',
    zoning_note: 'Urban residential / cultural precinct',
    access: 'East Mataram grid · airport ~40–55 min',
    water_type: '— · inland city',
    invest: { land_appr_pct: 6, driver: 'Urban culture quarter', years_to_2x: 12 },
  },

  // ── Mataram shoulder / craft belt ──────────────────────────────
  gunungsari: {
    notes:
      'Bamboo-craft villages climbing toward Pusuk pass. Agri + workshop land; the monkey-forest road is a north-coast shortcut, not a beach premium. Conversion plots near the main road trade above pure paddy.',
    tenure: 'Local freehold / leasehold mix · verify agricultural conversion',
    zoning_note: 'Village / agri · confirm non-greenbelt before build',
    access: 'Mataram edge · Pusuk road to north coast',
    water_type: '— · hills / craft villages',
    invest: { land_appr_pct: 5, driver: 'Craft fringe agri', years_to_2x: 14.4 },
  },
  lingsar: {
    notes:
      'Pura Lingsar dual-faith spring temple anchors day-trip demand. Village and orchard land — cultural tourism fringe, not a villa strip. Sacred-spring buffers matter more than beach setbacks.',
    tenure: 'Local freehold / customary respect near temple land',
    zoning_note: 'Cultural / village · temple buffer diligence',
    access: 'East of Mataram · day-trip roads',
    water_type: 'Spring / temple pools',
    invest: { land_appr_pct: 5, driver: 'Temple day-trip fringe', years_to_2x: 14.4 },
  },
  narmada: {
    notes:
      '1727 water-palace gardens still pull domestic tourism. Surrounding land is town-fringe residential and agri — garden gravity, not coastal pricing. Homestay/cafe conversions near the park edge are the micro-theme.',
    tenure: 'Local freehold common · foreigners via PT PMA or lease',
    zoning_note: 'Town fringe / tourism garden buffers',
    access: 'East Mataram belt · highway access',
    water_type: 'Palace gardens · springs',
    invest: { land_appr_pct: 5, driver: 'Garden tourism fringe', years_to_2x: 14.4 },
  },
  suranadi: {
    notes:
      'Holy-eel temple + residual lowland forest reserve. Cooler air than the coast; land is village/orchard with conservation sensitivity. Thin foreign buyer set — lifestyle and cultural, not yield.',
    tenure: 'Local freehold · leasehold for foreigners · reserve edges sensitive',
    zoning_note: 'Forest reserve adjacency · temple buffers',
    access: 'Hills east of Mataram',
    water_type: 'Spring pools · forest',
    invest: { land_appr_pct: 5, driver: 'Temple forest fringe', years_to_2x: 14.4 },
  },
  banyumulek: {
    notes:
      'Major pottery village shipping clay goods island-wide and to Bali. Workshop and residential lanes — industrial-craft pricing, not beachfront. Useful ops base; not a land-appreciation story.',
    tenure: 'Local freehold / workshop titles · verify carefully',
    zoning_note: 'Village craft / residential',
    access: 'South-west of Mataram · craft road',
    water_type: '— · pottery village',
    invest: { land_appr_pct: 4, driver: 'Craft village ops', years_to_2x: 18 },
  },

  // ── North ──────────────────────────────────────────────────────
  tanjung: {
    notes:
      'North Lombok regency seat and Sunday-market hub (cattle, cocoa, coconut). Services backbone for Sire/Medana luxury strip — town residential/commercial bands, not sand-front premiums. Buy services adjacency, not “beach” labels inland.',
    tenure: 'Local freehold deeper · foreigners via PT PMA or lease',
    zoning_note: 'Urban regency seat · mixed residential/commercial',
    access: 'North coast road · ~90 min Mataram · Gili ferry catchment nearby',
    water_type: '— · inland county seat (coast nearby)',
    invest: { land_appr_pct: 7, driver: 'North services hub', years_to_2x: 10.3 },
  },
  gangga: {
    notes:
      'Cocoa and waterfall district between coast road and caldera rim (Tiu Pupus, Kerta Gangga). Cooler foothill land — agri + thin eco-homestay demand. Access and water are diligence items; not a liquid villa market.',
    tenure: 'Local freehold / leasehold · village agreements common',
    zoning_note: 'Agri / eco-tourism fringe · slope buildability',
    access: 'North foothills · last-km roads variable',
    water_type: 'Waterfalls / irrigation',
    invest: { land_appr_pct: 6, driver: 'Foothill eco fringe', years_to_2x: 12 },
  },
  bayan: {
    notes:
      'Wetu Telu heartland and Bayan Beleq mosque — adat law still shapes land deals. Cultural sensitivity high; not a speculative beach product. Rinjani-north gateway villages trade on agriculture and pilgrimage more than STR.',
    tenure: 'Adat-influenced · local freehold · foreigners need careful structure + community consent',
    zoning_note: 'Cultural / village adat buffers',
    access: 'North Rinjani approach · long from Mataram',
    water_type: '— · cultural highland fringe',
    invest: { land_appr_pct: 5, driver: 'Adat highland gateway', years_to_2x: 14.4 },
  },

  // ── Rinjani / Sembalun edge ─────────────────────────────────────
  sapit: {
    notes:
      'Terrace-and-tobacco village on Rinjani’s east shoulder with Sumbawa views. One viewpoint + thin homestays — agricultural pricing with a scenic premium on ridge pads only. Frontier appreciation thesis, low liquidity.',
    tenure: 'Local freehold / leasehold · thin formal market',
    zoning_note: 'Agri highland · viewpoint buffers',
    access: 'East Rinjani shoulder · long road',
    water_type: 'Highland / terrace',
    invest: { land_appr_pct: 5, driver: 'Highland viewpoint', years_to_2x: 14.4 },
  },

  // ── East coast ─────────────────────────────────────────────────
  obel_obel: {
    notes:
      'Remote NE desa on the coast road — large land area, low density, full day’s drive from Mataram logic. Early coastal/agri pricing; infrastructure thin. Patient capital only; water and access dominate underwriting.',
    tenure: 'Local freehold / adat mix · leasehold for foreigners',
    zoning_note: 'Remote coast · confirm tourism vs agri designation',
    access: 'NE coast road · ~85 km+ from Mataram corridor',
    water_type: 'Remote NE coast',
    invest: { land_appr_pct: 5, driver: 'Remote NE coast', years_to_2x: 14.4 },
  },
  sambelia: {
    notes:
      'NE dive coast facing Gili Lawang & Gili Sulat (uninhabited reef). Mangrove channels and empty-island day-trips are the hook. Land still early vs south Mandalika; boat logistics and mangrove rules matter. Screening band is coastal entry, not Kuta comps.',
    tenure: 'Leasehold common · freehold via PT PMA · village deals frequent',
    zoning_note: 'Coastal / mangrove sensitivity · tourism zone check',
    access: 'NE coast road · long from airport',
    water_type: 'Reef / mangrove · dive day-trips',
    invest: { land_appr_pct: 7, driver: 'NE dive coast early', years_to_2x: 10.3 },
  },
  labuan_lombok: {
    notes:
      'East ferry port to Sumbawa — fish, cattle, transit. Trade-town commercial and residential bands; hooked spit shelters the harbour. Logistics thesis, not lifestyle beachfront.',
    tenure: 'Local freehold / commercial lease mix',
    zoning_note: 'Port / commercial corridor',
    access: 'East highway terminus · ferry ramps',
    water_type: 'Harbour / sand spit',
    invest: { land_appr_pct: 6, driver: 'East ferry port', years_to_2x: 12 },
  },
  pringgabaya: {
    notes:
      'Dry east-coast market town — tobacco barns, corn depots, big weekly market. Working agricultural pricing; almost no foreign villa stack. Buy only for local commerce or land-bank patience.',
    tenure: 'Local freehold dominant',
    zoning_note: 'Agri market town',
    access: 'East coast highway',
    water_type: '— · dry east interior-coast',
    invest: { land_appr_pct: 4, driver: 'East agri market', years_to_2x: 18 },
  },

  // ── Tetebatu / East Lombok admin ────────────────────────────────
  kotaraja: {
    notes:
      '400-year royal-era village — gateway on the road up to Tetebatu. Craft and residential lanes; foothill tourism spillover is modest. Not beach math — rice-terrace approach land.',
    tenure: 'Local freehold / leasehold · village title diligence',
    zoning_note: 'Village / foothill tourism fringe',
    access: 'East foothills · Tetebatu approach',
    water_type: 'Rivers / terrace irrigation',
    invest: { land_appr_pct: 6, driver: 'Tetebatu gateway village', years_to_2x: 12 },
  },
  masbagik: {
    notes:
      'Lively east commercial town — Penakak pottery, large morning market, shophouse strip growing. Local trade momentum; foreign lifestyle demand thin. Urban-fringe bands.',
    tenure: 'Local freehold / shophouse titles',
    zoning_note: 'Commercial town grid',
    access: 'East Lombok highway belt',
    water_type: '— · market town',
    invest: { land_appr_pct: 5, driver: 'East commerce town', years_to_2x: 14.4 },
  },
  selong: {
    notes:
      'East Lombok capital — colonial grid, offices, schools, civil-service housing. Administrative demand underwrites residential more than tourism. Different product from Selong Belanak (south beach).',
    tenure: 'Local freehold deeper · foreigners via PT PMA or lease',
    zoning_note: 'Urban capital residential/commercial',
    access: 'East highway hub',
    water_type: '— · inland capital (not Belanak beach)',
    invest: { land_appr_pct: 5, driver: 'East admin capital', years_to_2x: 14.4 },
  },

  // ── Southeast ──────────────────────────────────────────────────
  keruak: {
    notes:
      'SE working junction — roads fork to Tanjung Luar harbour, Jerowaru bays, Pink Beach approaches. Market-town land; buy staging logistics, not sand. Thin foreign inventory.',
    tenure: 'Local freehold / leasehold mix',
    zoning_note: 'Market junction · commercial fringe',
    access: 'SE road fork · long from LOP',
    water_type: '— · junction (coast nearby)',
    invest: { land_appr_pct: 6, driver: 'SE road junction', years_to_2x: 12 },
  },
  jerowaru: {
    notes:
      'Dry SE district that “owns” Ekas Bay, pink beaches, Ringgit cliffs — villages still early. Speculative coastal land-banking more than operating STR today. Water scarcity and access are underwriting gates.',
    tenure: 'Leasehold common · freehold via PT PMA · village deals',
    zoning_note: 'Tourism coast emerging · confirm district plan',
    access: 'SE coast roads · variable condition',
    water_type: 'Bays / pink sand approaches',
    invest: { land_appr_pct: 8, driver: 'SE empty coast bank', years_to_2x: 9.0 },
  },
  tanjung_ringgit: {
    notes:
      'Far SE limestone cape — white cliffs, end-of-island drama, ~2.5 h from Mataram. Ultra-thin comps; cliff stability, access track, and water dominate. Lifestyle/scarcity thesis, not yield.',
    tenure: 'Leasehold / village · freehold scarce on cliff edge',
    zoning_note: 'Cliff setback · remote tourism fringe',
    access: 'Long SE track · 4×4 logic in places',
    water_type: 'Limestone cliffs · Indian Ocean',
    invest: { land_appr_pct: 6, driver: 'Remote cliff scarcity', years_to_2x: 12 },
  },

  // ── Central plain / airport ────────────────────────────────────
  praya: {
    notes:
      'Central capital + Lombok International Airport on the edge; Kuta bypass runs south. Airport-adjacent services, logistics, and residential are the product — 15 minutes from Mandalika demand without paying SEZ sand prices. Strong structural location, mixed title quality on fringe parcels.',
    tenure: 'Local freehold common · foreigners via PT PMA/HGB or lease',
    zoning_note: 'Airport / urban / bypass corridor — confirm height & noise overlays',
    access: 'LOP airport edge · highway to Kuta & Mataram',
    water_type: '— · central plain',
    invest: { land_appr_pct: 9, driver: 'Airport + bypass hub', years_to_2x: 8.0 },
    verified: '2026-08',
  },
  kopang: {
    notes:
      'Mid-island junction where Mataram–Selong road splits toward southern Rinjani villages. Rice barns and tobacco — working plain pricing. Transit utility, not tourism premium.',
    tenure: 'Local freehold / agri lease mix',
    zoning_note: 'Agri market junction',
    access: 'Central highway split',
    water_type: '— · rice plain',
    invest: { land_appr_pct: 5, driver: 'Central road junction', years_to_2x: 14.4 },
  },
  bonjeruk: {
    notes:
      'Dutch-era village turned slow-food/cacao garden stop (1933 heritage gates). Domestic F&B tourism fringe — charming, thin foreign land market. Village residential and garden plots.',
    tenure: 'Local freehold · cooperative/village deals common',
    zoning_note: 'Heritage village / agri tourism',
    access: 'Central plain · day-trip from Praya/Mataram',
    water_type: '— · garden village',
    invest: { land_appr_pct: 5, driver: 'Slow-food village fringe', years_to_2x: 14.4 },
  },
  benang_stokel: {
    notes:
      'Trailhead hamlet for twin falls (Stokel threads + Kelambu curtain) on Rinjani’s south slope. Day-trip parking/warung land only — agricultural base pricing. Not a villa corridor.',
    tenure: 'Local freehold / leasehold · thin market',
    zoning_note: 'Falls approach · forest edge sensitivity',
    access: 'South Rinjani slope roads · Aik Berik logic',
    water_type: 'Waterfalls / highland stream',
    invest: { land_appr_pct: 4, driver: 'Falls trailhead', years_to_2x: 18 },
  },
  bilebante: {
    notes:
      'Ex-sand-mining village reinvented as model green tourism village (cycling lanes since ~2016). Central-plain agri with a thin domestic eco-tourism premium on well-presented plots. Early and local.',
    tenure: 'Local freehold / village cooperative pathways',
    zoning_note: 'Green tourism village rules',
    access: 'Central plain · Praya catchment',
    water_type: '— · green village plain',
    invest: { land_appr_pct: 6, driver: 'Green village model', years_to_2x: 12 },
  },
};

// ── patch live HTML ────────────────────────────────────────────────
let html = fs.readFileSync(LIVE, 'utf8');
const re = /const PRICING = (\{[\s\S]*?\});\s*\n/;
const m = html.match(re);
if (!m) throw new Error('PRICING not found');
const P = new Function('return (' + m[1] + ')')();

let n = 0;
const missing = [];
for (const [id, meta] of Object.entries(ENRICH)) {
  const a = P.areas[id];
  if (!a) {
    missing.push(id);
    continue;
  }
  if (!a.land) a.land = {};
  a.land.notes = meta.notes;
  if (meta.tenure) a.land.tenure = meta.tenure;
  if (meta.zoning_note) a.land.zoning_note = meta.zoning_note;
  if (meta.access) a.land.access = meta.access;
  if (meta.water_type) a.land.water_type = meta.water_type;
  if (meta.invest) a.invest = { ...(a.invest || {}), ...meta.invest };
  if (meta.verified) a.verified = meta.verified;
  n++;
}

const nVer = Object.values(P.areas).filter((a) => a.verified).length;
const nPh = Object.values(P.areas).filter((a) =>
  /placeholder|Pending listing|Tier-derived/i.test((a.land && a.land.notes) || '')
).length;
P.meta = P.meta || {};
P.meta.provenance =
  'v1 tier model + live-listing overrides; ' +
  nVer +
  ' of ' +
  Object.keys(P.areas).length +
  ' areas verified — inland/east land pass 2026-08';
P.meta.land_inland_pass = Object.keys(ENRICH);

html = html.replace(re, 'const PRICING = ' + JSON.stringify(P) + ';\n\n');
fs.writeFileSync(LIVE, html);

// syntax check
const scripts = [];
let i = 0;
while ((i = html.indexOf('<script', i)) >= 0) {
  const a = html.indexOf('>', i) + 1;
  const b = html.indexOf('</script>', a);
  const s = html.slice(a, b);
  if (s.length > 50 && !html.slice(i, a).includes('src=')) scripts.push(s);
  i = b + 1;
}
for (let n = 0; n < scripts.length; n++) {
  try {
    new Function(scripts[n]);
  } catch (e) {
    console.error('SCRIPT FAIL', n, e.message);
    process.exit(1);
  }
}

console.log('Live patched:', n, 'areas; verified', nVer, '; remaining placeholders', nPh);
if (missing.length) console.warn('Missing keys:', missing);

// ── merge into pricing.mjs AREA_NOTES + LAND_META ─────────────────
let src = fs.readFileSync(PRICING_SRC, 'utf8');

// Build AREA_NOTES entries to insert before closing of AREA_NOTES
const noteLines = Object.entries(ENRICH)
  .map(([k, v]) => {
    const short = v.notes.length > 160 ? v.notes.slice(0, 157) + '…' : v.notes;
    return `  ${k}: ${JSON.stringify(short)},`;
  })
  .join('\n');

// Replace or extend AREA_NOTES — find block and append missing keys before closing `};`
const anStart = src.indexOf('export const AREA_NOTES = {');
const anEnd = src.indexOf('};', anStart);
if (anStart < 0 || anEnd < 0) throw new Error('AREA_NOTES block not found');
let anBlock = src.slice(anStart, anEnd + 2);
for (const [k, v] of Object.entries(ENRICH)) {
  const short = v.notes.length > 160 ? v.notes.slice(0, 157) + '…' : v.notes;
  const line = `  ${k}: ${JSON.stringify(short)},\n`;
  const keyRe = new RegExp('  ' + k + ':\\s*[\'"`]');
  if (keyRe.test(anBlock)) {
    anBlock = anBlock.replace(new RegExp('  ' + k + ':\\s*(?:\'(?:\\\\.|[^\'])*\'|"(?:\\\\.|[^"])*"|`(?:\\\\.|[^`])*`),?\\n?'), line);
  } else {
    anBlock = anBlock.replace(/\n\};$/, '\n' + line + '};');
  }
}
src = src.slice(0, anStart) + anBlock + src.slice(anEnd + 2);

// LAND_META append
const lmStart = src.indexOf('export const LAND_META = {');
const lmEnd = src.indexOf('\n};', lmStart);
if (lmStart < 0 || lmEnd < 0) throw new Error('LAND_META block not found');
let lmBlock = src.slice(lmStart, lmEnd + 3);
for (const [k, v] of Object.entries(ENRICH)) {
  const entry =
    `  ${k}: {\n` +
    (v.invest ? `    invest: ${JSON.stringify(v.invest)},\n` : '') +
    (v.tenure ? `    tenure: ${JSON.stringify(v.tenure)},\n` : '') +
    (v.zoning_note ? `    zoning_note: ${JSON.stringify(v.zoning_note)},\n` : '') +
    (v.access ? `    access: ${JSON.stringify(v.access)},\n` : '') +
    (v.water_type ? `    water_type: ${JSON.stringify(v.water_type)},\n` : '') +
    `  },\n`;
  if (new RegExp('  ' + k + ':\\s*\\{').test(lmBlock)) {
    // replace existing object naively from key to next top-level key is hard — skip if present
    continue;
  }
  lmBlock = lmBlock.replace(/\n\};$/, '\n' + entry + '};');
}
src = src.slice(0, lmStart) + lmBlock + src.slice(lmEnd + 3);

// praya override verified note if we want in OVERRIDES — light touch
if (!src.includes('praya:')) {
  // already may exist only in AREA_NOTES now
}

fs.writeFileSync(PRICING_SRC, src);
console.log('pricing.mjs AREA_NOTES + LAND_META updated');

// quick summary of all 53
let ok = 0,
  ph = 0;
for (const a of Object.values(P.areas)) {
  if (/placeholder|Pending listing|Tier-derived/i.test((a.land && a.land.notes) || '')) ph++;
  else ok++;
}
console.log('Lombok land notes quality:', { ok, ph, verified: nVer, total: Object.keys(P.areas).length });
console.log('Sample praya:', P.areas.praya.land.notes.slice(0, 100));
console.log('Sample jerowaru:', P.areas.jerowaru.land.notes.slice(0, 100));
console.log('DONE');
