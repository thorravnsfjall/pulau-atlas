/**
 * Bali land quality pass — deepen remaining thin notes + sharpen
 * segment-relevant zoning for secondary corridors still under ~140 chars.
 */
import fs from 'fs';

const PATH = 'pulau-bali/index.html';

const NOTES = {
  padangpadang: {
    notes:
      'Iconic right-hand pocket on the Bukit; buildable pads are scarce and often cliff-setback constrained. Near-cliff tourism lots trade at cliff-view premiums vs interior Bukit. Small plots dominate; access stairs, parking, and waste logistics bite harder than raw are price. Screen freehold/lease carefully — view corridors can vanish with a neighbour build.',
    zoning_note:
      'Cliff setback + coastal protection · Badung RDTR tourism pockets · confirm no green-belt / sacred setback before offer',
    access: 'Bukit south coast · 35–45 min airport · steep access common',
    water_type: 'Pocket beach / cliff · swell exposure',
  },
  balangan: {
    notes:
      'Quieter Bukit bay east of Bingin — lower density, more breathing room, still cliff-adjacent product. Near-coast/cliff-view bands sit under Bingin/Padang premiums. Access road quality varies pocket-to-pocket; water and buildability on the slope are the diligence items. Emerging villa zone, not yet strip-dense.',
    zoning_note:
      'Badung cliff/coastal setback · tourism vs residential mix · confirm road access rights',
    access: 'Bukit east bays · 40–50 min airport · variable access roads',
    water_type: 'Bay beach · moderate swell',
  },
  sidemen: {
    notes:
      'East-Bali valley terraces and quiet regency tourism. Land is lifestyle / boutique lodge product — agricultural zoning risk is real and conversion is slow. Comps sit far under south-coast tourism belts; do not underwrite as STR density. Best thesis: view lodge + long-stay, not villa grid.',
    zoning_note:
      'Karangasem agricultural / tourism mix · green-belt conversion risk high · confirm non-sawah status',
    access: '95 min to airport · regency roads · quiet nights',
    water_type: 'River valley · no beach product',
  },
  amed: {
    notes:
      'East-coast dive strip (Jemeluk–Lipah–Lean axis); black sand and reef. Land cheaper than south Bali; yield thinner and seasonality higher. Freehold village land common; foreign buyers still structure via lease/PMA. Access (long drive) and fresh-water/septic are diligence items — not a Canggu substitute.',
    zoning_note:
      'Karangasem coastal tourism pockets · setback from high-water · confirm desa tourism permits',
    access: '150 min to DPS airport · east-coast coastal road',
    water_type: 'Black-sand reef · dive shore entries',
  },
  medewi: {
    notes:
      'West-coast point break (long lefts) with a thin tourism stack vs Canggu corridor. Land is early — freehold village/agri parcels still surface; tourism pads near the point command a local premium but absolute prices stay mid-tier. Patient capital / surf-lodge thesis, not quick flips. Confirm road flooding in wet season.',
    zoning_note:
      'Jembrana coastal · tourism vs agri mix · setback + river/flood plain checks near the point',
    access: '120 min west of airport · coastal highway · quieter market',
    water_type: 'Black-sand point break · long lefts',
  },
  lovina: {
    notes:
      'North-coast calm water (Singaraja belt) — slower market than south, lower entry, lifestyle + dolphin-boat tourism rather than STR density. Land bands sit well under Canggu/Seminyak; freehold more common in local hands. Underwrite occupancy and ADR conservatively; the product is space and sea, not nightlife yield.',
    zoning_note:
      'Buleleng coastal tourism · setback · quieter RDTR pressure than Badung — still verify zone colour',
    access: '160 min north via mountain or west coast · ferry links to Java nearby',
    water_type: 'Calm black-sand bay · dolphin boats seasonal',
  },
  mas: {
    notes:
      'Carving-village belt between Ubud core and Gianyar hinterland. Spillover from Ubud lifts lane-front villa land; pure workshop/agri interiors stay cheaper. Screen ~interpolated between Ubud near-road and Gianyar village bands. Craft tourism is real foot traffic — not a beach product; lease vs freehold mix is local-family heavy.',
    zoning_note:
      'Gianyar tourism/residential mix · confirm non-green-belt · temple/setback sensitivity in craft villages',
    access: 'Ubud–Gianyar corridor · 60–75 min airport depending on traffic',
    water_type: 'Inland craft village · river valleys nearby',
  },
  gianyartown: {
    notes:
      'Working regency seat — administration, markets, local housing. Tourism is on the coast (Lebih, Keramas), not in town. Land is urban-local pricing: commercial road-front vs residential back lanes. Do not screen as villa tourism land; useful as service base or local freehold entry only.',
    zoning_note:
      'Urban Gianyar · commercial/residential · not a tourism pink-zone thesis',
    access: 'Regency hub · 55–70 min airport · main roads',
    water_type: 'Inland town · no beach',
  },
  sukawati: {
    notes:
      'Craft-market hinterland south of Ubud — galleries upstream, workshops and art markets downstream. Land tracks local commercial/residential more than beach tourism; spillover from Ubud/Mas is real on main roads. Screen as craft-economy real estate with selective villa conversion, not Canggu economics.',
    zoning_note:
      'Gianyar craft/commercial · confirm use rights for gallery vs residential · green-belt pockets inland',
    access: 'Ubud–Denpasar corridor · 45–60 min airport',
    water_type: 'Inland craft belt · river nearby',
  },
  blahbatuh: {
    notes:
      'Temple-and-waterfall belt east of Gianyar town — local-first economy with day-trip tourism (Tegenungan axis). Land is village/agri pricing with selective lodge conversion near waterfalls. Not a dense villa market; agricultural conversion and temple setbacks are first-class risks.',
    zoning_note:
      'Gianyar agri/tourism fringe · waterfall day-trip gravity · sacred/temple buffers common',
    access: 'East of Gianyar town · 60–75 min airport',
    water_type: 'River/waterfall day-trip product · no beach',
  },
  payangan: {
    notes:
      'Jungle-retreat country north of Sayan — river frontage can price resort-grade while back farm stays agricultural. Screening band spans that gap deliberately. Access roads and landslide/slope diligence matter more than headline are price. Quiet luxury / wellness thesis, not STR strip.',
    zoning_note:
      'Gianyar north · river setback + slope · agri conversion may be restricted away from existing tourism clusters',
    access: 'North of Ubud/Sayan · 70–90 min airport · winding roads',
    water_type: 'River gorge / jungle · no beach',
  },
  lebih: {
    notes:
      'Gianyar’s sleeper black-sand coast — seafood grills, empty peaks, thinner villa stack than Canggu or Sanur. Land near-coast still early vs Badung; beachfront scarce and often family-held. Surf + F&B micro-economy supports selective tourism pads; underwrite as emerging coast, not mature STR.',
    zoning_note:
      'Gianyar coastal · setback from high-water · tourism vs fishing-village mix · confirm desa permissions',
    access: 'East of Sanur axis · 45–60 min airport · quieter than south Badung',
    water_type: 'Black-sand beach · east-coast swell',
  },
};

function parseConstObj(html, name) {
  const start = html.indexOf(`const ${name} = `);
  if (start < 0) throw new Error('missing ' + name);
  const jstart = html.indexOf('{', start);
  let depth = 0,
    end = -1;
  for (let i = jstart; i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  return { obj: JSON.parse(html.slice(jstart, end + 1)), start: jstart, end };
}

let html = fs.readFileSync(PATH, 'utf8');
const { obj: pricing, start, end } = parseConstObj(html, 'PRICING');

let updated = 0;
for (const [key, meta] of Object.entries(NOTES)) {
  const a = pricing.areas[key];
  if (!a || !a.land) {
    console.warn('missing', key);
    continue;
  }
  a.land.notes = meta.notes;
  if (meta.zoning_note) a.land.zoning_note = meta.zoning_note;
  if (meta.access) a.land.access = meta.access;
  if (meta.water_type) a.land.water_type = meta.water_type;
  updated++;
}

html = html.slice(0, start) + JSON.stringify(pricing) + html.slice(end + 1);
fs.writeFileSync(PATH, html);

let thin = 0;
const lens = [];
for (const [k, a] of Object.entries(pricing.areas)) {
  const n = (a.land && a.land.notes) || '';
  if (n.length < 140) thin++;
  if (NOTES[k]) lens.push([k, n.length]);
}
console.log({ updated, remainingThin: thin, updatedLens: lens });
