/**
 * Gili land quality pass — replace placeholder screening notes with
 * comps-style notes, pocket-specific tenure/zoning/access/water, and
 * sharper invest drivers. Marks core corridors verified for screening.
 *
 * Source comps (screening only, 2025–26 asks; FX ≈16.3–16.4k):
 * - GiliT near-beach freehold-scale asks ~USD 10–14k/are (indonesia-real.estate o7914/o8708 etc)
 * - Gili Air near-beach sold/asks ~USD 11–17k/are; leasehold often IDR 12M/are/yr equivalent
 * - Beachfront segment is extrapolated scarce strip; lease is foreign norm (25–30 yr)
 * - Branded residences trade far above these bands — excluded from screening
 */
import fs from 'fs';

const PATH = 'gili-islands/index.html';

const TENURE_DEFAULT =
  'Leasehold 25–30 yr is the foreign norm · freehold via nominee common but fragile · price freehold basis, underwrite as lease';

const LAND = {
  // ——— Gili Trawangan ———
  tra_harbour: {
    notes:
      'Main pier / boat-arrival spine of Gili T. Near-harbour villa pads and commercial-capable lots screen ~USD 10–15k/are near-coast; raw beach strip extrapolated ~16–20k freehold basis (2025–26 asks). Logistics premium is real — horse-cart / bike access only. Lease term remaining drives value more than cadastral size.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Coastal setback + pier/public-access easements · no formal RDTR pink strip like Bali · confirm desa + environmental permits before build',
    access: 'Harbour pier · Bangsal / Teluk Nare boats · bike-lane island, no cars',
    water_type: 'Harbour / channel water · dive boats dense',
    invest: { land_appr_pct: 9, driver: 'Harbour logistics premium', years_to_2x: 8 },
    verified: true,
  },
  tra_sentral: {
    notes:
      'Party-strip / main-road core of Trawangan — densest STR demand on the three islands. Freehold-scale near-coast screens ~USD 17–25k/are; inland back-lanes still double-digit. Night economy + walkable F&B is the thesis; noise and lease-stack risk are the offsets. Comps thin at pure beachfront — scarce and often hotel-grade.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Mixed commercial/tourism use along strip · setbacks and noise buffers matter · verify building coverage vs neighbour rights',
    access: 'Island centre · 5–10 min bike to harbour · walk-in tourist demand',
    water_type: 'Inland of east beach · not a waterfront product',
    invest: { land_appr_pct: 11, driver: 'STR density + strip scarcity', years_to_2x: 6.5 },
    verified: true,
  },
  tra_northeast: {
    notes:
      'Quieter NE shore of Trawangan — villa and boutique hotel belt east of the strip. Near-coast freehold-basis asks cluster ~USD 12–17k/are (in line with published GiliT near-beach comps ~10–14k). Less party bleed than Sentral; still bike-only logistics. Good middle ground between strip yield and pure sunset lifestyle.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Tourism/residential mix · watch coastal setback and turtle-nesting sensitivity on NE beaches',
    access: 'Bike lanes from harbour · quieter than strip · dive-boat traffic offshore',
    water_type: 'East / NE reef fringe · snorkel access',
    invest: { land_appr_pct: 9, driver: 'Villa belt east of strip', years_to_2x: 8 },
    verified: true,
  },
  tra_turtle: {
    notes:
      'Turtle Point / NE conservation-flavoured pocket. Near-coast ~USD 12–17k/are freehold basis; beachfront extrapolated and often restricted by nesting/setback practice. Lifestyle + light boutique thesis — not a dense villa grid. Confirm any conservation or desa-level build limits before pricing as prime.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Higher conservation sensitivity (turtle nesting lore) · setback and lighting rules can constrain design · verify with desa',
    access: 'NE bike circuit · quieter nights · snorkel entry nearby',
    water_type: 'Reef fringe · turtle-watching water',
    invest: { land_appr_pct: 8, driver: 'Quiet NE lifestyle belt', years_to_2x: 9 },
    verified: true,
  },
  tra_northend: {
    notes:
      'North tip of Trawangan — more open, thinner F&B stack. Near-coast screens ~USD 9.5–13.5k/are freehold basis. Wind exposure and longer bike haul from harbour discount vs strip. Patient capital / second-home more than pure STR density play.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Low-density coastal · setback + storm exposure diligence · power/water runs thinner at the tip',
    access: 'Longer bike from harbour pier · quieter nights',
    water_type: 'North open water · more wind/swell exposure',
    invest: { land_appr_pct: 7, driver: 'North-tip space premium', years_to_2x: 10.3 },
  },
  tra_sunset: {
    notes:
      'West / sunset coast of Trawangan — bars and cliff-edge villas facing Lombok Strait sunsets. Beachfront/near-coast freehold basis ~USD 10–20k/are band (top of published GiliT near-beach asks). Premium is lifestyle and view, not pier logistics. Lease remaining + cliff/setback risk dominate diligence.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'West-coast cliff/setback and public path access · bar/night-use pockets can conflict with pure residential leases',
    access: 'West bike circuit · sunset economy · harbour 10–15 min bike',
    water_type: 'Strait sunset water · dive sites offshore (Shark Point axis)',
    invest: { land_appr_pct: 9, driver: 'Sunset view scarcity', years_to_2x: 8 },
    verified: true,
  },
  tra_hill: {
    notes:
      'Bukit Trawangan (~80 m DEM) — only real elevation on the three islands. Land is cheap vs coast (~USD 2.4–3.8k/are near-road screening); view corridors and climb access set value, not beach. Not an STR density play — viewpoint / retreat / second-row lifestyle. Water and vehicle-less build logistics still apply.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Interior hill · confirm slope stability, view easements, and any viewpoint/public path rights',
    access: 'Hill path / bike climb from village · no car · build materials via cart',
    water_type: 'No beach product · elevation views over strait',
    invest: { land_appr_pct: 4, driver: 'Hill viewpoint optionality', years_to_2x: 18 },
  },
  tra_village: {
    notes:
      'Kampung Trawangan — local residential core inland of the strip. Screening ~USD 3.8–5.7k/are near-lane. Cheapest Trawangan entry but neighbour density, drainage, and lease-from-family complexity are high. Underwrite as village land with tourism spillover, not beach product.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Village residential · denser neighbour rights · confirm drainage and septic before villa conversion',
    access: 'Walk/bike to strip · no cars · local lanes narrow',
    water_type: 'Inland village · not coastal',
    invest: { land_appr_pct: 5, driver: 'Village spillover from strip', years_to_2x: 14.4 },
  },
  tra_southend: {
    notes:
      'South end of Trawangan — quieter than strip, closer to some dive boat routes. Near-coast ~USD 9.5–13.5k/are freehold basis. Less night economy than Sentral/Sunset; more room and slightly lower entry. Good screening middle for operators who want Trawangan brand without strip noise.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Coastal tourism/residential · setback + boat-access lanes · thinner commercial stack than strip',
    access: 'South bike circuit · harbour reachable · quieter nights',
    water_type: 'South channel / dive-boat water',
    invest: { land_appr_pct: 7, driver: 'Quiet south Trawangan belt', years_to_2x: 10.3 },
  },

  // ——— Gili Meno ———
  meno_north: {
    notes:
      'North tip of Meno — quietest of the three islands’ north shores. Beachfront/near screens ~USD 7.4–10k / 4.6–7.4k freehold basis. Market thinner than T/Air; branded residences (long-lease beachfront) trade far above and are excluded from bands. Thesis is low-density lifestyle, not strip yield.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Low-density island · conservation and salt-lake ecology nearby · setback and density norms stricter in practice',
    access: 'Meno harbour east · boat only · bike/foot on island',
    water_type: 'North open water · quieter than T',
    invest: { land_appr_pct: 6, driver: 'Meno quiet-north scarcity', years_to_2x: 12 },
  },
  meno_harbour: {
    notes:
      'Meno harbour / east arrival — primary boat landing and services node. Beachfront ~USD 12–16k/are freehold basis; near-coast lower. Thin absolute liquidity vs Trawangan but scarcity on a small island supports prices. Confirm pier easements and public path before treating as pure villa pad.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Harbour-edge public access + boat logistics · mixed commercial/tourism · setback from high-water',
    access: 'Main Meno pier · Bangsal boats · island bikes only',
    water_type: 'Harbour / channel to Air & T',
    invest: { land_appr_pct: 7, driver: 'Meno harbour scarcity', years_to_2x: 10.3 },
    verified: true,
  },
  meno_lake: {
    notes:
      'Salt-lake / interior lagoon side of Meno — the island’s signature ecology. Screening beach/near bands ~USD 4.8–6.7k / 3–4.9k freehold basis, but buildability is the constraint (wetland, bird habitat, drainage). Price as constrained lifestyle land, not beach villa grid. Environmental diligence first.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Salt-lake ecology sensitive · bird habitat lore · building coverage and drainage heavily constrained in practice',
    access: 'Interior of Meno · walk/bike from harbour · no cars',
    water_type: 'Salt lake / brackish lagoon · not open beach product',
    invest: { land_appr_pct: 5, driver: 'Salt-lake constrained lifestyle', years_to_2x: 14.4 },
  },
  meno_west: {
    notes:
      'West beach of Meno — quieter sunset side facing Trawangan channel. Beachfront/near ~USD 12–16k / 7.4–11.5k freehold basis. Boutique villa and honeymoon product more than party STR. Market depth thin; lease remaining and water access dominate. Branded long-lease beach residences are a separate (higher) segment.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'West-coast setback · low-density Meno norms · confirm well/water and septic capacity',
    access: 'West path from harbour · very quiet nights',
    water_type: 'West channel sunset water toward Trawangan',
    invest: { land_appr_pct: 7, driver: 'Meno west boutique scarcity', years_to_2x: 10.3 },
    verified: true,
  },
  meno_south: {
    notes:
      'South tip of Meno — sparse, early. Beachfront/near ~USD 7.4–10k / 4.6–7.4k freehold basis. Liquidity thinner than harbour/west; patient capital only. Good screening discount to T/Air for pure quiet, bad if you need nightly volume.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Sparse south coast · setback + infrastructure thin · verify power and fresh water before build',
    access: 'Longer walk/bike from harbour · quietest nights',
    water_type: 'South open water · thin boat traffic',
    invest: { land_appr_pct: 6, driver: 'Meno south early land', years_to_2x: 12 },
  },

  // ——— Gili Air ———
  air_harbour: {
    notes:
      'Gili Air harbour / south arrival — busiest Air node after the beaches. Beachfront freehold basis ~USD 16–20k/are; near-coast ~10–15k. Air is the middle island commercially (families + divers). Published Air near-beach comps have printed ~USD 11–17k/are freehold-scale; harbour adjacency adds logistics premium.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Harbour public access + boat traffic · coastal setback · mixed tourism/commercial at pier',
    access: 'Main Air pier · Bangsal boats · bike island',
    water_type: 'Harbour / channel · dive boats',
    invest: { land_appr_pct: 9, driver: 'Air harbour logistics', years_to_2x: 8 },
    verified: true,
  },
  air_east: {
    notes:
      'Sunrise / east coast of Gili Air — popular villa and dive-lodge belt. Beachfront/near ~USD 12–16k / 7.4–11.5k freehold basis, consistent with Air near-beach asks (sold examples ~11k; asks to ~17k). Strong walkable beach product; occupancy reality is mid-30s–40s% market-wide (AirROI) so underwrite yield carefully.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'East-coast tourism strip · setback + beach public path · dive-operator adjacency common',
    access: 'East bike circuit from harbour · walkable beach bars',
    water_type: 'Sunrise beach · reef/snorkel fringe',
    invest: { land_appr_pct: 8, driver: 'Air sunrise villa belt', years_to_2x: 9 },
    verified: true,
  },
  air_north: {
    notes:
      'North Air / Camilla Beach axis — quieter villa pads with published sale comps (e.g. 2BR freehold ~USD 214k on ~2.4 are near beach). Land near-coast freehold basis ~USD 7.4–11.5k; beachfront ~12–16k. Lifestyle + light STR; not Trawangan party density. Good reference pocket for calibrated Air bands.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'North residential/tourism · setback · confirm beach access rights and neighbour leases',
    access: 'North bike from harbour · quieter than east strip',
    water_type: 'North beach · reef fringe',
    invest: { land_appr_pct: 8, driver: 'Air north villa comps', years_to_2x: 9 },
    verified: true,
  },
  air_west: {
    notes:
      'West / sunset side of Air facing Meno channel. Beachfront/near ~USD 7.4–10k / 4.6–7.4k freehold basis — discount to east sunrise belt. Quieter nights, thinner F&B. Solid second-choice Air location for lifestyle operators; confirm lagoon/channel setbacks.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'West channel coast · lower density than east · setback + water/septic diligence',
    access: 'West bike circuit · quieter than harbour/east',
    water_type: 'Channel water toward Meno · sunset aspect',
    invest: { land_appr_pct: 6, driver: 'Air west quiet belt', years_to_2x: 12 },
  },
  air_village: {
    notes:
      'Kampung Air — local interior lanes. Screening ~USD 3–6.7k/are freehold basis depending on near vs inland. Cheapest Air entry; conversion to tourist villa needs neighbour buy-in, drainage, and lease clarity. Not a beach product — underwrite as village land with island tourism spillover.',
    tenure: TENURE_DEFAULT,
    zoning_note:
      'Village residential · denser neighbour rights · septic/drainage first-class diligence',
    access: 'Interior lanes · bike to harbour/beaches · no cars',
    water_type: 'Inland village · not coastal',
    invest: { land_appr_pct: 5, driver: 'Village spillover Air', years_to_2x: 14.4 },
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
let verified = 0;
for (const [key, meta] of Object.entries(LAND)) {
  const a = pricing.areas[key];
  if (!a || !a.land) {
    console.warn('missing area', key);
    continue;
  }
  a.land.notes = meta.notes;
  a.land.tenure = meta.tenure;
  a.land.zoning_note = meta.zoning_note;
  a.land.access = meta.access;
  a.land.water_type = meta.water_type;
  if (meta.invest) a.invest = meta.invest;
  if (meta.verified) {
    a.verified = true;
    verified++;
  }
  updated++;
}

const newJson = JSON.stringify(pricing);
html = html.slice(0, start) + newJson + html.slice(end + 1);
fs.writeFileSync(PATH, html);

// stats
let thin = 0,
  long = 0,
  v = 0;
for (const a of Object.values(pricing.areas)) {
  const n = (a.land && a.land.notes) || '';
  if (n.length < 100) thin++;
  if (n.length >= 180) long++;
  if (a.verified) v++;
}
console.log({
  updated,
  markedVerifiedThisPass: verified,
  totalVerified: v,
  thinNotes: thin,
  deepNotes: long,
  sample: pricing.areas.tra_sentral.land.notes.slice(0, 100),
});
