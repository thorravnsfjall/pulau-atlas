/**
 * Close remaining thin land notes on Lombok + Sumbawa.
 * Comps-style notes + pocket access/water/zoning/invest where thin.
 */
import fs from 'fs';

const LOMBOK = 'pulau-lombok-cloudflare-ready/index.html';
const SUMBAWA = 'sumbawa-map/index.html';

const LO_LEASE = 'Leasehold common · freehold via PT PMA for foreigners';

const LOMBOK_LAND = {
  mangsit: {
    notes:
      'Screening 2026-08: north of Senggigi toward Bangsal — calmer water, thinner F&B stack, land still below Senggigi beachfront. Soft tailwind from Gili ferry catchment (Pemenang/Bangsal). Near-coast villa pads for long-stay and quiet west-coast ops; confirm setback and hill-road grade. Not a party-strip thesis.',
    access: 'West coast road · 20–40 min north of Senggigi · Bangsal ferry catchment',
    water_type: 'Calmer west bay · thinner night economy',
    zoning_note: 'West-coast tourism/residential · coastal setback · confirm hill-cut road rights',
    invest: { land_appr_pct: 8, driver: 'Quiet west north of Senggigi', years_to_2x: 9 },
  },
  batulayar: {
    notes:
      'Screening 2026-08: Batu Layar — Senggigi–Mangsit shoulder. Mixed hillside and coast; lifestyle west coast without full Senggigi beachfront pricing. Road grade, drainage, and cliff/setback diligence matter more than headline are price. Good middle for operators who want west-coast brand with room to build.',
    access: 'West coast belt between Senggigi and Mangsit',
    water_type: 'Hillside / partial coast views',
    zoning_note: 'Mixed hillside tourism · setback + slope stability',
    invest: { land_appr_pct: 7, driver: 'West belt shoulder', years_to_2x: 10.3 },
  },
  mataram_city: {
    notes:
      'Screening 2026-08: Mataram admin capital — urban residential/commercial bands, not villa-coast math. Freehold local market deeper than tourist coasts; foreigners still structure via PT PMA/lease for clean ops. Useful services base for island-wide portfolios; do not apply Senggigi or Kuta Lombok multipliers to town lots.',
    access: 'Island capital · airport ~30–50 min depending on traffic',
    water_type: 'Urban inland · no beach product',
    zoning_note: 'Urban grid · commercial/residential · not tourism pink-coast thesis',
    tenure: 'Town freehold local deeper · foreigners via PT PMA/HGB or lease',
    invest: { land_appr_pct: 7, driver: 'Capital urban services', years_to_2x: 10.3 },
  },
  lembar: {
    notes:
      'Screening 2026-08: Bali ferry port town (Lembar) — commercial/logistics spine more than lifestyle beach. Approach-road and warehouse/staging land trade on truck traffic; beach premium is secondary. Early/cheap per-are vs tourist south; underwrite as port economy, not STR yield.',
    access: 'SW ferry port to Bali · truck corridor',
    water_type: 'Harbour / ferry channel',
    zoning_note: 'Port / commercial corridor · industrial vs residential diligence',
    invest: { land_appr_pct: 5, driver: 'Ferry port logistics', years_to_2x: 14.4 },
  },
  gili_gede: {
    notes:
      'Screening 2026-08: Gili Gede (SW off Sekotong) — larger island, thinner market than Gili T/Air/Meno. Boat logistics dominate build cost; no car grid, cart/boat materials. Early boutique/villa plays; comps thin. Lease/adat structures common; freehold via nominee fragile. Price freer than Gilis main three only if you accept liquidity risk.',
    access: 'Boat from Sekotong / SW Lombok · no car island logistics',
    water_type: 'SW Gili waters · quieter than Trawangan',
    zoning_note: 'Offshore island · coastal setback · thin infrastructure',
    invest: { land_appr_pct: 8, driver: 'SW Gili early boutique', years_to_2x: 9 },
  },
  bangko_bangko: {
    notes:
      'Screening 2026-08: Bangko-Bangko / Desert Point approach — remote SW Lombok. Land is agricultural/coastal cheap; access road, dry season, and swell seasonality dominate the thesis. World-class left is the demand story; services stack is almost zero. Patient capital / surf-camp only — not liquid STR.',
    access: 'Remote SW roads — condition varies · long from Mataram',
    water_type: 'Desert Point swell corridor',
    zoning_note: 'Remote agri/coastal · early tourism · setback + water scarcity',
    invest: { land_appr_pct: 4, driver: 'Desert Point access bet', years_to_2x: 18 },
  },
  pemenang: {
    notes:
      'Screening 2026-08: Pemenang / Bangsal — harbour gateway to the Gilis. Commercial and harbour plots behave differently from pure villa land; ferry footfall is the demand engine. Near-harbour pads can price above quiet north villages; pure beach villa math understates logistics value. Confirm public pier easements.',
    access: 'Bangsal public boats to Gilis · north coast road',
    water_type: 'Harbour / Gili ferry channel',
    zoning_note: 'Harbour commercial mix · public access easements',
    invest: { land_appr_pct: 6, driver: 'Gili ferry gateway', years_to_2x: 12 },
  },
  medana: {
    notes:
      'Screening 2026-08: Medana — Sire/Tanjung belt neighbour. Bay and headland mix; tracks Sire beachfront at a discount off absolute waterfront. Quieter north Lombok lifestyle product; golf/resort adjacency in the wider belt. Confirm mangrove/setback and road to Tanjung services.',
    access: 'North bay belt · Tanjung services · ~1.5–2 h Mataram logic',
    water_type: 'Bay / headland · calm north water',
    zoning_note: 'North tourism/residential · setback · mangrove pockets',
    invest: { land_appr_pct: 8, driver: 'North bay Sire discount', years_to_2x: 9 },
  },
  senaru: {
    notes:
      'Screening 2026-08: Senaru — Rinjani north gateway. Trekking economy (waterfall + summit trailheads); land cheap vs coast, demand seasonal around dry-season climbs. Homestay/lodge conversion on village land; freehold local, foreigners lease/PMA. Not a beach product — underwrite occupancy as trek season, not year-round STR.',
    access: 'North mountain road · Rinjani trailhead · long from airport',
    water_type: 'Mountain / waterfall · no beach',
    zoning_note: 'Village / park-edge · trek tourism · agri conversion rules',
    invest: { land_appr_pct: 6, driver: 'Rinjani north gateway', years_to_2x: 12 },
  },
  sembalun: {
    notes:
      'Screening 2026-08: Sembalun highland crater valley — cool air, garlic farms, alternate Rinjani trailhead. Agricultural + thin homestay thesis. Land is farm-priced with scenic uplift on view pads; not coastal multipliers. Wet-season access and cold nights shape the product. Relationship village land.',
    access: 'East highland roads · Rinjani east trailhead',
    water_type: 'Highland valley · cool climate · no beach',
    zoning_note: 'Agri highland · tourism overlay thin · village consent',
    invest: { land_appr_pct: 6, driver: 'Highland crater agri + trek', years_to_2x: 12 },
  },
  tetebatu: {
    notes:
      'Screening 2026-08: Tetebatu east foothills under Rinjani — rice-terrace tourism, cool climate, monkey forest day-trips. Land is village/agricultural conversion, not beach bands. Homestay and quiet lodge thesis; freehold village process common. Screen as lifestyle foothills, not Kuta Lombok economics.',
    access: 'East foothill roads · ~1.5–2 h from Mataram logic',
    water_type: 'Rice terrace / foothill · no beach',
    zoning_note: 'Agri / tourism village · terrace conversion diligence',
    invest: { land_appr_pct: 6, driver: 'Foothill terrace tourism', years_to_2x: 12 },
  },
  ekas: {
    notes:
      'Screening 2026-08: Ekas SE surf point — right-hand reef, remote. Land early; swell access and village infrastructure set the pace more than comps. Cheaper than Kuta/Mandalika corridor; liquidity thin. Surf-camp / boutique only; confirm power, water, and wet-season road.',
    access: 'SE coast roads — long and variable · boat access to reef',
    water_type: 'Right-hand reef break · SE swell',
    zoning_note: 'Remote surf village · early tourism · setback',
    invest: { land_appr_pct: 7, driver: 'SE remote surf point', years_to_2x: 10.3 },
  },
  pink_beach: {
    notes:
      'Screening 2026-08: SE pink-sand day-trip coast (Tangsi area). Thin resident market; land early and access-constrained. Tourism is coaches and Instagram stops, not dense STR. Approach road and zoning/public beach rights first; do not price as Kuta white-sand product.',
    access: 'SE day-trip roads from Kuta/Jerowaru logic',
    water_type: 'Pink sand beach · day-trip',
    zoning_note: 'Day-trip coast · public access · thin resident market',
    invest: { land_appr_pct: 6, driver: 'Pink sand day-trip', years_to_2x: 12 },
  },
  torok: {
    notes:
      'Screening 2026-08: Torok — two bays from Belanak, early premium cove. Large ocean-view parcels; resort-pipeline chatter (Samara-class and peers) is the catalyst narrative. Pre-crowding entry with thin comps — underwrite access and power first. Higher appreciation screen than pure agri south, higher execution risk than Belanak.',
    access: 'South coast west of Belanak · access improving with corridor',
    water_type: 'Premium cove / ocean view',
    zoning_note: 'Emerging south cove · tourism overlay early · setback',
    invest: { land_appr_pct: 12, driver: 'Emerging premium cove', years_to_2x: 6.1 },
  },
  mawun: {
    notes:
      'Screening 2026-08: Mawun crescent bay west of Belanak — quieter white sand. View hills above the bay trade above flat inland; F&B stack thinner than Belanak/Kuta. South-coast lifestyle product with room; confirm hill-road and setback. Strong picnic/day-trip traffic supports selective villa pads.',
    access: 'South coast · short from Belanak · day-trip beach traffic',
    water_type: 'White-sand crescent bay',
    zoning_note: 'South tourism beach · setback · hill-view pads premium',
    invest: { land_appr_pct: 11, driver: 'Quiet white-sand bay', years_to_2x: 6.6 },
  },
  are_guling: {
    notes:
      'Screening 2026-08: Are Guling — between Kuta Lombok and Belanak. Elevated ocean-view pads and surf access without Kuta village density; ~10 min to Kuta amenities. Early boutique corridor thesis. Confirm whether parcel is view hill or flat agri sold as “near coast.”',
    access: 'South belt between Kuta and Belanak · improving roads',
    water_type: 'Ocean-view / surf access nearby',
    zoning_note: 'South view belt · tourism early · setback on true coast',
    invest: { land_appr_pct: 12, driver: 'South view boutique belt', years_to_2x: 6.1 },
  },
  gerupuk: {
    notes:
      'Screening 2026-08: Gerupuk surf bay east of Kuta — right-hand reef, fishing village still present. Land cheaper than Kuta village core; boat access to the peak and village road are diligence items. Surf tourism real; infrastructure uneven. Good yield-adjacent thesis if you accept village-process title work.',
    access: 'East of Kuta Lombok · village road + boat to reef',
    water_type: 'Right-hand reef · fishing bay',
    zoning_note: 'Surf village · tourism/fishing mix · setback',
    invest: { land_appr_pct: 10, driver: 'Surf village east of Kuta', years_to_2x: 7.3 },
  },
  awang: {
    notes:
      'Screening 2026-08: Awang south-central bay east of Gerupuk. Quieter alternative to Kuta village pricing; confirm road and power before treating as ready-to-build. Early south-coast land with thin comps; fishing + light surf tourism. Patient capital, not flip liquidity.',
    access: 'South-central coast · longer from Kuta amenities',
    water_type: 'Bay / light surf',
    zoning_note: 'Early south bay · village infrastructure thin',
    invest: { land_appr_pct: 6, driver: 'Quiet south bay early', years_to_2x: 12 },
  },
};

const SUMBAWA_LAND = {
  taliwang: {
    notes:
      'Screening 2026-08: Taliwang west regency town — services hub for Maluk–Sekongkang surf belt. Residential/commercial bands, not beach premiums. Useful ops base (supplies, staff housing, notaris access); do not apply west-coast USD/m² surf comps to town lots. Freehold local deeper than villages.',
    access: 'West regency town · road to Maluk/Sekongkang',
    water_type: 'Inland town · no beach product',
    zoning_note: 'Urban residential/commercial · west services hub',
    tenure: 'Local freehold deeper · foreigners via PT PMA or lease',
    invest: { land_appr_pct: 6, driver: 'West regency services', years_to_2x: 12 },
  },
  benete: {
    notes:
      'Screening 2026-08: Benete — port/industrial adjacency on the west (mining logistics more than tourism). Land prices track industrial access, jetty, and haul roads — not swell. Environmental and industrial-buffer diligence heavy; wrong product for villa STR underwriting.',
    access: 'West port / industrial roads',
    water_type: 'Industrial harbour',
    zoning_note: 'Port / industrial corridor · heavy diligence',
    tenure: 'Industrial / local title mix · diligence heavy',
    invest: { land_appr_pct: 5, driver: 'Port logistics west', years_to_2x: 14.4 },
  },
  alas: {
    notes:
      'Screening 2026-08: Alas old harbour/market town on the straits road — agri and commerce pricing, jetty toward Bungin. Unglamorous and useful staging; not a villa strip. Early per-are; confirm flood/harbour setbacks. Local freehold/lease mix.',
    access: 'Straits road · market town · jetty traffic',
    water_type: 'Harbour / straits',
    zoning_note: 'Market harbour · commerce/agri mix',
    invest: { land_appr_pct: 5, driver: 'Straits market harbour', years_to_2x: 14.4 },
  },
  lunyuk: {
    notes:
      'Screening 2026-08: Lunyuk remote south coast — early agricultural/coastal pricing. Access road and fresh water are the deal, not F&B stack. Thin formal market; relationship village land. Surf/coast lifestyle only for patient capital with logistics budget.',
    access: 'Remote south roads — long and seasonal',
    water_type: 'Remote south coast',
    zoning_note: 'Early agri/coastal · water scarcity diligence',
    invest: { land_appr_pct: 5, driver: 'Remote south access', years_to_2x: 14.4 },
  },
  empang: {
    notes:
      'Screening 2026-08: Empang inland/agri belt — farmland conversion math only. No tourism premium and no beach product. Underwrite as agri or skip; foreign structures rarely pencil without a local agri thesis.',
    access: 'Inland agri roads · central Sumbawa',
    water_type: 'Farmland · no beach',
    zoning_note: 'Agricultural interior · conversion only with process',
    invest: { land_appr_pct: 4, driver: 'Agri interior only', years_to_2x: 18 },
  },
  labuhan_jambu: {
    notes:
      'Screening 2026-08: Labuhan Jambu community-managed tourism pocket. Partner with village cooperative rather than around it — thin formal listings, relationship market. Eco/community tourism thesis; freehold speculation conflicts with cooperative norms. Price access and trust first.',
    access: 'Community tourism roads · boat pockets nearby',
    water_type: 'Community coast / mangrove pockets',
    zoning_note: 'Village cooperative tourism · adat pathways common',
    tenure: 'Village cooperative / adat pathways common',
    invest: { land_appr_pct: 6, driver: 'Community tourism pocket', years_to_2x: 12 },
  },
  dompu_town: {
    notes:
      'Screening 2026-08: Dompu central regency town — local residential/commercial. Staging hub for Hu’u/Lakey more than a lifestyle market itself. Town-lot freehold/lease mix; do not apply Lakey beachfront comps. Useful staff housing and supply base for south surf ops.',
    access: 'Central highway · gateway toward Hu’u/Lakey',
    water_type: 'Inland town · no beach',
    zoning_note: 'Regency town urban · not tourism beach zoning',
    invest: { land_appr_pct: 5, driver: 'Central staging town', years_to_2x: 14.4 },
  },
  kilo: {
    notes:
      'Screening 2026-08: Kilo coastal fringe near Dompu corridor — thin comps, early pricing. Confirm sealed access and title before any premium to agri base. Not Lakey; not industrial. Selective early coast only.',
    access: 'Dompu-corridor coastal fringe roads',
    water_type: 'Coastal fringe · thin tourism',
    zoning_note: 'Early coastal · title and access first',
    invest: { land_appr_pct: 5, driver: 'Dompu-corridor coast early', years_to_2x: 14.4 },
  },
  calabai: {
    notes:
      'Screening 2026-08: Calabai inland village pricing — no tourism stack. Agricultural conversion only. Near Tambora approach lore for some itineraries, but land market remains village/agri. Skip unless you have a local agri or cultural project.',
    access: 'Inland village roads · Tambora approach logic long',
    water_type: 'Inland village · no beach',
    zoning_note: 'Agri village · no tourism premium',
    invest: { land_appr_pct: 4, driver: 'Inland agri village', years_to_2x: 18 },
  },
  kolo: {
    notes:
      'Screening 2026-08: Kolo east coastal pocket — early and thin. Long thesis is ferry/Flores spillover and east-coast tourism growth; current yield is weak. Access and water diligence dominate. Not a substitute for west surf coast comps.',
    access: 'East coast roads toward Bima/Sape logic',
    water_type: 'East coastal pocket',
    zoning_note: 'Early east coast · thin formal market',
    invest: { land_appr_pct: 5, driver: 'East coast early / Flores thesis', years_to_2x: 14.4 },
  },
  donggo: {
    notes:
      'Screening 2026-08: Donggo highland/interior — agri and village land only. Cooler elevation pockets exist; not a coastal product and no STR density. Underwrite as agri/cultural highland or skip for tourism capital.',
    access: 'Highland / interior roads · thin services',
    water_type: 'Highland · no beach',
    zoning_note: 'Interior agri · no tourism beach zoning',
    invest: { land_appr_pct: 4, driver: 'Highland agri only', years_to_2x: 18 },
  },
  wera: {
    notes:
      'Screening 2026-08: Wera east coast early strip — thin formal market. Access road and water dominate price more than brochure ocean photos. Long-dated east-coast optionality; near-term liquidity poor. Relationship village land.',
    access: 'East coast early roads — variable condition',
    water_type: 'East coast early strip',
    zoning_note: 'Early east tourism · setback · water diligence',
    invest: { land_appr_pct: 5, driver: 'East early strip', years_to_2x: 14.4 },
  },
  wawo: {
    notes:
      'Screening 2026-08: Wawo interior agri pricing — no tourism premium. Farmland and village conversion only. Freehold/lease local; foreigners rarely target this belt without an agri thesis. Screen as pure agri or exclude from tourism maps.',
    access: 'Interior agri roads east-central',
    water_type: 'Farmland · no beach',
    zoning_note: 'Agricultural interior · no tourism overlay',
    invest: { land_appr_pct: 4, driver: 'Interior agri only', years_to_2x: 18 },
  },
  sape: {
    notes:
      'Screening 2026-08: Sape east ferry gateway toward Komodo/Flores. Transit-town land — commercial, staging, and overnight logistics more than resort beachfront. Port-adjacent lots can trade above inland agri; pure villa STR is the wrong product. Ferry schedule risk is real.',
    access: 'East ferry port · road from Bima',
    water_type: 'Ferry harbour / east channel',
    zoning_note: 'Ferry / transit commercial · not resort beach zoning',
    tenure: 'Local freehold / lease mix',
    invest: { land_appr_pct: 6, driver: 'East ferry staging', years_to_2x: 12 },
  },
  poto_tano: {
    notes:
      'Screening 2026-08: Poto Tano — Lombok ferry door; every vehicle rolls off here. Approach-road land trades early/cheap on logistics, not lifestyle. Harbour commercial and truck staging dominate. Useful for operators who need west-island logistics; wrong map for beach villa yield.',
    access: 'West ferry terminal from Lombok · truck corridor',
    water_type: 'Ferry harbour',
    zoning_note: 'Ferry logistics · commercial staging',
    invest: { land_appr_pct: 5, driver: 'Lombok ferry door', years_to_2x: 14.4 },
  },
  kota_bima: {
    notes:
      'Screening 2026-08: Kota Bima east capital on the bay — scarce waterfront, ordinary provincial grid inland. Ferry/road hub for east Sumbawa and Flores access. Urban residential/commercial pricing; bay-front pockets thin and sticky. Different product from Maluk/Lakey surf coasts.',
    access: 'East capital · airport/road/ferry hub logic',
    water_type: 'Bay capital · limited true beach product',
    zoning_note: 'Urban capital · bay setback on waterfront lots',
    tenure: 'Town freehold local · foreigners via PT PMA or lease',
    invest: { land_appr_pct: 6, driver: 'East capital bay', years_to_2x: 12 },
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

function apply(path, map, defaultTenure) {
  let html = fs.readFileSync(path, 'utf8');
  // Lombok uses `  const PRICING =` sometimes
  let name = 'PRICING';
  let start = html.indexOf(`const ${name} = `);
  if (start < 0) {
    // try with leading spaces already in const
    const m = html.match(/const PRICING\s*=\s*/);
    if (!m) throw new Error('no PRICING in ' + path);
  }
  const { obj: pricing, start: jstart, end } = parseConstObj(html, 'PRICING');
  let updated = 0;
  const missing = [];
  for (const [key, meta] of Object.entries(map)) {
    const a = pricing.areas[key];
    if (!a || !a.land) {
      missing.push(key);
      continue;
    }
    a.land.notes = meta.notes;
    if (meta.tenure) a.land.tenure = meta.tenure;
    else if (!a.land.tenure && defaultTenure) a.land.tenure = defaultTenure;
    if (meta.zoning_note) a.land.zoning_note = meta.zoning_note;
    if (meta.access) a.land.access = meta.access;
    if (meta.water_type) a.land.water_type = meta.water_type;
    if (meta.invest) a.invest = meta.invest;
    updated++;
  }
  html = html.slice(0, jstart) + JSON.stringify(pricing) + html.slice(end + 1);
  fs.writeFileSync(path, html);

  let thin = 0,
    min = 9999;
  const still = [];
  for (const [k, a] of Object.entries(pricing.areas)) {
    const n = (a.land && a.land.notes) || '';
    if (n.length < 140) {
      thin++;
      still.push([k, n.length]);
    }
    if (n.length < min) min = n.length;
  }
  return { path, updated, missing, thin, min, still, areas: Object.keys(pricing.areas).length };
}

function syntaxOk(f) {
  const h = fs.readFileSync(f, 'utf8');
  const scripts = [...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (let i = 0; i < scripts.length; i++) {
    try {
      new Function(scripts[i]);
    } catch (e) {
      return { ok: false, err: `${i}: ${e.message}` };
    }
  }
  return { ok: true, n: scripts.length };
}

const r1 = apply(LOMBOK, LOMBOK_LAND, LO_LEASE);
const r2 = apply(SUMBAWA, SUMBAWA_LAND, null);
console.log('lombok', r1, syntaxOk(LOMBOK));
console.log('sumbawa', r2, syntaxOk(SUMBAWA));
