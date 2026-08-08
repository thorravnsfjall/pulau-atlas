/**
 * Sumba land quality pass — close remaining thin/interior notes.
 * All 44 areas get comps-style notes + pocket tenure/zoning/access/water/invest.
 * Adat diligence is the product risk island-wide; SW prestige already verified.
 */
import fs from 'fs';

const PATH = 'pulau-sumba/index.html';

const ADAT =
  'Customary (adat) / leasehold common · freehold limited · village + Marapu consent often required';
const ADAT_Z =
  'Respect customary claims · village consent before build · not a freehold villa grid by default';

const LAND = {
  // ——— West / SW transition ———
  bwanna: {
    notes:
      'Screening 2026-08: fallen sea-gate / Mbawana photogenic west coast — day-trip gravity from Tambolaka itineraries. Land is approach-road and headland pads, not a deep freehold beach market. Near-coast screens ~USD 50–150/are; thin formal asks. Adat + access dominate; do not price as Pero beachfront.',
    tenure: ADAT,
    zoning_note: 'Photo-coast day-trip · adat approach land · setback from cliff/sea gate',
    access: 'West/south day-trip roads from Tambolaka logic',
    water_type: 'Sea-gate beach · swim/photo',
    invest: { land_appr_pct: 7, driver: 'Photo coast early', years_to_2x: 10.3 },
  },
  mananga_aba: {
    notes:
      'Screening 2026-08: west corridor between Tambolaka airport logic and the coast — transitional pricing (~USD 300–750/are near-road). Confirm whether the parcel is town fringe, agri conversion, or true coast-adjacent. Better liquidity than pure interior; still not SW prestige beach math.',
    tenure: ADAT,
    zoning_note: 'West highway belt · town fringe vs agri conversion — verify use rights',
    access: 'West highway · airport / coast axis',
    water_type: 'Inland corridor · not beach product',
    invest: { land_appr_pct: 8, driver: 'West corridor airlift spill', years_to_2x: 9 },
  },
  waikelo: {
    notes:
      'Screening 2026-08: NW ferry/port node (Sape–Waikelo link to Sumbawa). Staging, logistics, and local commerce more than lifestyle beach. Near-coast/harbour screens ~USD 120–350/are. Industrial vs residential zoning and port-buffer rules matter; early market, thin tourist STR.',
    tenure: 'Local freehold / lease mix · port corridor commerce common',
    zoning_note: 'Port / ferry corridor · confirm industrial vs residential before villa thesis',
    access: 'NW port · ferry to Sape · road to Tambolaka',
    water_type: 'Harbour / channel',
    invest: { land_appr_pct: 7, driver: 'Ferry / port west', years_to_2x: 10.3 },
  },
  wewewa: {
    notes:
      'Screening 2026-08: Wewewa upland plateau — clove, candlenut, cool elevation. Agricultural Sumba with almost no tourism premium. Near-road screens ~USD 50–150/are; interior cheaper. Underwrite as agri/lifestyle highland, not coast. Title is customary-heavy; conversion to lodge needs village process.',
    tenure: ADAT,
    zoning_note: 'Upland agri · almost no tourism overlay · village consent for any lodge conversion',
    access: 'Interior west plateau roads · services thin vs Tambolaka',
    water_type: 'Highland / no beach',
    invest: { land_appr_pct: 5, driver: 'Upland agri plateau', years_to_2x: 14.4 },
  },
  waimangura: {
    notes:
      'Screening 2026-08: west-interior village belt — services thin, land plentiful. Screening ~USD 50–150/are near-lane. No beach product; occasional homestay conversion only. Liquidity low; adat diligence and road condition set the real cost of ownership.',
    tenure: ADAT,
    zoning_note: ADAT_Z,
    access: 'West interior village roads · long haul to airport',
    water_type: 'Interior village · no beach',
    invest: { land_appr_pct: 5, driver: 'West interior village', years_to_2x: 14.4 },
  },
  lamboya: {
    notes:
      'Screening 2026-08: Lamboya–Marosi SW interior-to-coast transition. Farm and village land with occasional view pads (~USD 300–750/are near better access). Not the Pero beach market and not Nihi scarcity — middle SW thesis. Adat + road quality dominate; selective boutique lodge conversion possible.',
    tenure: ADAT,
    zoning_note: 'SW village/farm · selective tourism conversion · adat first',
    access: 'SW interior roads from Tambolaka / Waikabubak',
    water_type: 'Distant coast / valley — not beachfront product',
    invest: { land_appr_pct: 7, driver: 'SW farm-to-coast transition', years_to_2x: 10.3 },
  },
  lapopu: {
    notes:
      'Screening 2026-08: Lapopu waterfall day-trip gravity (west interior). Land is approach/homestay fringe only — screening ~USD 15–60/are. Tourism is foot traffic and day coaches, not a residential villa grid. Price as agri + approach optionality; environmental and village buffers apply at the falls.',
    tenure: ADAT,
    zoning_note: 'Waterfall approach · day-trip buffer · not buildable falls edge',
    access: 'Day-trip roads from west itineraries · rough in wet season',
    water_type: 'Waterfall / river — not coastal',
    invest: { land_appr_pct: 4, driver: 'Falls day-trip fringe', years_to_2x: 18 },
  },
  matayangu: {
    notes:
      'Screening 2026-08: Matayangu cave-mouth falls circuit — same day-trip economics as Lapopu. Village-priced land (~USD 15–60/are); tourism is trail and photo traffic. No deep comps; underwrite as agri with seasonal visitor spillover only.',
    tenure: ADAT,
    zoning_note: 'Cave/falls approach · cultural/natural buffer · village consent',
    access: 'Interior trail/road day-trips · limited services',
    water_type: 'Cave-mouth falls · freshwater',
    invest: { land_appr_pct: 4, driver: 'Cave-falls day-trip', years_to_2x: 18 },
  },
  waikabubak_town: {
    notes:
      'Screening 2026-08: Waikabubak — west-central regency town and Pasola-region services hub. Residential/commercial local market (~USD 50–150/are near-town), not coastal tourism pricing. Useful as base for SW coast ops; freehold more common in town lots than villages. Different product from Pero/Nihi.',
    tenure: 'Town freehold local deeper · foreigners via PT PMA/HGB or lease · village edge still adat',
    zoning_note: 'Urban residential / commercial · Pasola-region services hub',
    access: 'Interior west highway · services for SW coast',
    water_type: 'Inland town · no beach',
    invest: { land_appr_pct: 5, driver: 'Interior regency town', years_to_2x: 14.4 },
  },
  praijing: {
    notes:
      'Screening 2026-08: Praijing model megalith village — cultural tourism showcase. Land around the kampung is buffer/approach, not freehold villa strip. Screens ~USD 50–150/are village logic. Heritage sensitivity high; build rules are social as much as cadastral. Do not underwrite as STR density.',
    tenure: ADAT,
    zoning_note: 'Cultural village buffer · megalith / heritage sensitivity · village consent mandatory',
    access: 'Near Waikabubak tourism circuit',
    water_type: 'Inland cultural village',
    invest: { land_appr_pct: 5, driver: 'Model village tourism buffer', years_to_2x: 14.4 },
  },
  anakalang: {
    notes:
      'Screening 2026-08: Anakalang interior — megalith/tomb landscape and agri village land. Screening ~USD 50–150/are. Conversion to tourist lodge is possible only with strong village process; default is agri. No beach premium; cultural land rules dominate price more than per-are math.',
    tenure: ADAT,
    zoning_note: 'Interior megalith landscape · agri conversion only with consent',
    access: 'Interior roads · services from Waikabubak',
    water_type: 'Inland village · no beach',
    invest: { land_appr_pct: 5, driver: 'Interior agri + megalith', years_to_2x: 14.4 },
  },
  gallubakul: {
    notes:
      'Screening 2026-08: Gallubakul–Pasunga tomb/megalith tourism pocket. Day-trip cultural economy; residential market thin. Land ~USD 50–150/are village-priced. Sacred/tomb buffers and adat process are first-class risks — not a speculative villa strip.',
    tenure: ADAT,
    zoning_note: 'Tomb/megalith cultural buffer · thin residential market',
    access: 'Cultural tourism circuit west-central',
    water_type: 'Inland cultural pocket',
    invest: { land_appr_pct: 5, driver: 'Tomb tourism pocket', years_to_2x: 14.4 },
  },
  konda_maloba: {
    notes:
      'Screening 2026-08: west-central transition between plateau agri and better-served west corridor. Early pricing (~USD 120–350/are near better roads). Confirm sealed vs dirt access and whether title is surveyed. Not SW beach; optional long-stay / agri-lodge thesis only.',
    tenure: ADAT,
    zoning_note: 'Transition agri/tourism early · road and title first',
    access: 'West-central roads — quality varies by pocket',
    water_type: 'Inland transition · no beach',
    invest: { land_appr_pct: 6, driver: 'West-central transition', years_to_2x: 12 },
  },
  mamboro: {
    notes:
      'Screening 2026-08: Mamboro frontier interior — agri/frontier bands only (~USD 15–60/are). Services minimal; liquidity near zero for foreign structures. Underwrite only as long-hold agri or cultural relationship land. No tourism density thesis.',
    tenure: ADAT,
    zoning_note: ADAT_Z + ' · frontier density',
    access: 'Frontier interior — rough roads, thin services',
    water_type: 'Interior frontier · no beach',
    invest: { land_appr_pct: 4, driver: 'Frontier agri only', years_to_2x: 18 },
  },

  // ——— Central hills / savanna viewpoints ———
  cendana: {
    notes:
      'Screening 2026-08: Bukit Cendana savanna sunset hill — day-trip viewpoints. Land around the ridge stays village-priced (~USD 15–60/are). Photo tourism does not create a deep residential market; view corridors can be blocked. Price as approach/agri with scenic optionality.',
    tenure: ADAT,
    zoning_note: 'Viewpoint / savanna ridge · public path lore · agri base pricing',
    access: 'Day-trip from Waingapu / east circuits',
    water_type: 'Savanna hill · no beach',
    invest: { land_appr_pct: 4, driver: 'Sunset hill day-trip', years_to_2x: 18 },
  },
  tanarara: {
    notes:
      'Screening 2026-08: Bukit Tanarara red ridgeline viewpoints — iconic savanna folds for photos, not a developed land market. Screening ~USD 15–60/are. Large parcels possible; per-are low because there is no services or STR stack. Relationship and access first.',
    tenure: ADAT,
    zoning_note: 'Scenic ridge · undeveloped market · adat + access',
    access: 'East/central day-trip tracks',
    water_type: 'Red savanna ridge · no beach',
    invest: { land_appr_pct: 4, driver: 'Ridgeline photo tourism', years_to_2x: 18 },
  },
  lukuwingir: {
    notes:
      'Screening 2026-08: Luku Wingir cloud-sea sunrise ridge — access tourism and agri land. Screens ~USD 15–60/are. Morning mist economy is day-trip; overnight product is homestay-thin. Elevation cool; roads can close in wet season. Not a beach or airport-town product.',
    tenure: ADAT,
    zoning_note: 'Highland viewpoint · agri + access tourism only',
    access: 'Highland tracks · seasonal road risk',
    water_type: 'Cloud-sea ridge · no beach',
    invest: { land_appr_pct: 4, driver: 'Sunrise ridge access tourism', years_to_2x: 18 },
  },
  lewa: {
    notes:
      'Screening 2026-08: Lewa highland east-central — cool plateau, thin homestay, agri land (~USD 15–60/are). Almost no foreign buyer comps. Thesis is climate/space, not tourism yield. Title customary; services sparse vs Waingapu.',
    tenure: ADAT,
    zoning_note: 'Highland agri · thin tourism overlay',
    access: 'East-central highland roads',
    water_type: 'Cool plateau · no beach',
    invest: { land_appr_pct: 4, driver: 'Highland agri cool climate', years_to_2x: 18 },
  },
  londalima: {
    notes:
      'Screening 2026-08: Londa Lima coast-adjacent fringe — early bands (~USD 50–150/are near). Confirm whether the parcel is true beach product or inland savanna sold as “coast.” Thin market; setback and access decide value more than brochure photos.',
    tenure: ADAT,
    zoning_note: 'Coast-adjacent early · verify beach vs inland product',
    access: 'East/south coast approach roads — variable',
    water_type: 'Coast-adjacent · confirm beach access',
    invest: { land_appr_pct: 5, driver: 'Coast fringe early', years_to_2x: 14.4 },
  },
  wunga: {
    notes:
      'Screening 2026-08: Wunga origin-kampung cultural site — heritage sensitivity very high. Not a development strip. Land nearby is village/agri (~USD 15–60/are) with cultural buffer rules. Relationship capital only; skip if you need clean freehold exit liquidity.',
    tenure: ADAT,
    zoning_note: 'Origin kampung heritage · development highly constrained',
    access: 'Cultural site approach · limited commercial access',
    water_type: 'Cultural interior · no beach product',
    invest: { land_appr_pct: 4, driver: 'Heritage buffer only', years_to_2x: 18 },
  },

  // ——— East capital / savanna coast ———
  waingapu_town: {
    notes:
      'Screening 2026-08: Waingapu — east capital (government, port, ikat markets, airport). Urban residential/commercial (~USD 120–350/are near-town); savanna approaches cheaper. Completely different product from SW surf prestige. Foreign structures via PT PMA/lease more practical in town lots than villages.',
    tenure: 'Town freehold local · foreigners via PT PMA or lease',
    zoning_note: 'Urban grid · commercial/residential · capital services',
    access: 'East airport + port · sealed town roads',
    water_type: 'Capital inland / harbour fringe',
    invest: { land_appr_pct: 6, driver: 'East capital services', years_to_2x: 12 },
  },
  persaudaraan: {
    notes:
      'Screening 2026-08: Bukit Persaudaraan — hill sunset + WWII caves day-trip on Waingapu fringe. Town-fringe logic (~USD 50–150/are), not beach. Photo/tour demand is local; residential market tracks capital spillover more than tourism STR.',
    tenure: ADAT,
    zoning_note: 'Town-fringe hill · day-trip caves · residential spill from Waingapu',
    access: 'Waingapu fringe day-trip',
    water_type: 'Hill / caves · no beach',
    invest: { land_appr_pct: 5, driver: 'Waingapu hill fringe', years_to_2x: 14.4 },
  },
  wairinding: {
    notes:
      'Screening 2026-08: Wairinding famous savanna folds — Instagram-grade hills, large parcels, early per-are. Beachfront-extrapolated band in data is scarcity/view logic (~USD 130–390 display); true tradable land is often inland savanna much cheaper. Photo tourism ≠ liquid villa market. Adat + huge plot sizes dominate.',
    tenure: ADAT,
    zoning_note: 'Savanna photo landscape · large parcels · thin formal market',
    access: 'East savanna roads from Waingapu',
    water_type: 'Savanna hills · not beach resort product',
    invest: { land_appr_pct: 5, driver: 'Savanna photo tourism', years_to_2x: 14.4 },
  },
  purukambera: {
    notes:
      'Screening 2026-08: Puru Kambera sealed-road savanna east coast. Large surveyed parcels; near-coast ~USD 120–400/are — lower than SW prestige strips (Pero/Nihi). Estimates from local quotes (prior corridor notes). Better title hygiene than pure village inland, still adat diligence. Horse/beach day-trip economy.',
    tenure: ADAT,
    zoning_note: 'Savanna coast · large surveyed parcels common · setback still applies',
    access: 'East sealed coast road from Waingapu',
    water_type: 'Savanna coast beach',
    invest: { land_appr_pct: 7, driver: 'East sealed savanna coast', years_to_2x: 10.3 },
  },
  walakiri: {
    notes:
      'Screening 2026-08: Walakiri dancing mangrove beach — iconic east-coast sunset day-trip. Resident market thin; near-coast screens ~USD 120–350/are. Value is photo access and mangrove fringe, not dense STR. Confirm public path and mangrove protection before pricing as private beach pad.',
    tenure: ADAT,
    zoning_note: 'Mangrove / public sunset path sensitivity · thin resident market',
    access: 'East coast day-trip from Waingapu',
    water_type: 'Mangrove beach · sunset',
    invest: { land_appr_pct: 6, driver: 'Mangrove sunset day-trip', years_to_2x: 12 },
  },
  mondu: {
    notes:
      'Screening 2026-08: Mondu & Prailiang stone-walled kampung tourism — cultural east villages. Land is cultural/village (~USD 50–150/are), not beachfront math. Guest stays are homestay-scale; freehold villa grids conflict with kampung fabric. Relationship capital.',
    tenure: ADAT,
    zoning_note: 'Stone-walled kampung · cultural land rules · not resort zoning',
    access: 'East cultural village circuit',
    water_type: 'Village inland / near coast variable',
    invest: { land_appr_pct: 5, driver: 'Stone kampung tourism', years_to_2x: 14.4 },
  },
  tanggedu: {
    notes:
      'Screening 2026-08: Tanggedu canyon waterfall trek — approach land only, frontier pricing (~USD 15–60/are). Tourism is trek day-trips; no services stack. Do not underwrite as beach or town land. Access and wet-season road risk are the real costs.',
    tenure: ADAT,
    zoning_note: 'Canyon/falls approach · frontier · conservation-leaning practice',
    access: 'Long trek/road approach · rough access',
    water_type: 'Canyon waterfall · freshwater',
    invest: { land_appr_pct: 4, driver: 'Canyon trek approach', years_to_2x: 18 },
  },
  melolo: {
    notes:
      'Screening 2026-08: Melolo & Rende royal tomb district east — cultural tourism, village land pricing (~USD 50–150/are). Sacred tomb landscape; development buffers apply. Craft/cultural visits, not resort density. Adat process is the product.',
    tenure: ADAT,
    zoning_note: 'Royal tomb cultural district · sacred buffers · village pricing',
    access: 'East cultural roads from Waingapu',
    water_type: 'Inland cultural district',
    invest: { land_appr_pct: 5, driver: 'Royal tomb cultural', years_to_2x: 14.4 },
  },
  waimarang: {
    notes:
      'Screening 2026-08: Waimarang cave-bowl waterfall — day-trip land on agri base (~USD 15–60/are). Same pattern as other falls: buy approach/homestay optionality, not the falls edge. Thin formal market.',
    tenure: ADAT,
    zoning_note: 'Falls day-trip · agri base · approach only',
    access: 'Day-trip track from east circuits',
    water_type: 'Cave-bowl waterfall',
    invest: { land_appr_pct: 4, driver: 'Falls day-trip agri', years_to_2x: 18 },
  },
  kaliuda: {
    notes:
      'Screening 2026-08: Kaliuda east ikat village belt — craft economy (weaving), not resort land. Screens ~USD 50–150/are village. Tourism is cultural purchase visits; residential market is local. Do not apply SW beach multipliers.',
    tenure: ADAT,
    zoning_note: 'Craft village · cultural economy · not resort zoning',
    access: 'East ikat village roads',
    water_type: 'Village belt · no beach resort product',
    invest: { land_appr_pct: 5, driver: 'Ikat craft village', years_to_2x: 14.4 },
  },
  watu_parunu: {
    notes:
      'Screening 2026-08: Watu Parunu chalk sea-arch coast — highly photogenic, access-constrained. Near-coast screens ~USD 120–350/are early. Thin resident market; build logistics and cliff/setback risk dominate. Day-trip photo product more than STR density.',
    tenure: ADAT,
    zoning_note: 'Chalk cliff/arch coast · setback + access constraints',
    access: 'East/south coast approach — often rough',
    water_type: 'Chalk sea-arch coast',
    invest: { land_appr_pct: 6, driver: 'Sea-arch photo coast', years_to_2x: 12 },
  },
  baing: {
    notes:
      'Screening 2026-08: Baing & Kalala — east-south kite winds. Wind-sports thesis (kite/wind) with early land market (~USD 120–350/are near-coast). Seasonality is the underwrite; infrastructure thinner than SW resort coast. Confirm beach access rights and wind-season logistics.',
    tenure: ADAT,
    zoning_note: 'Wind-sports coast early · setback · thin infrastructure',
    access: 'East-south coast roads — long from Waingapu',
    water_type: 'Kite / wind beach',
    invest: { land_appr_pct: 6, driver: 'Kalala kite winds', years_to_2x: 12 },
  },
  tarimbang: {
    notes:
      'Screening 2026-08: Tarimbang remote south bay + cliff — access road is the entire thesis. Beachfront screens ~USD 120–450/are on informal quotes; inland much cheaper. Build logistics (materials over bad road) often exceed land cost. Surf/point lifestyle, not liquid STR. Estimates only.',
    tenure: 'Customary / leasehold · freehold rare',
    zoning_note: 'Early tourism · cliff setback · remote south',
    access: 'Long south road — condition varies seasonally',
    water_type: 'Bay / point surf',
    invest: { land_appr_pct: 8, driver: 'Remote bay access bet', years_to_2x: 9 },
  },
  praingkareha: {
    notes:
      'Screening 2026-08: Praingkareha sacred eel falls — cultural/tourism buffer with village pricing (~USD 50–150/are). Sacred water lore means build constraints beyond normal zoning. Day-trip gravity only; approach land, not falls edge.',
    tenure: ADAT,
    zoning_note: 'Sacred eel falls · cultural buffer · village consent mandatory',
    access: 'Cultural day-trip roads',
    water_type: 'Sacred falls · freshwater',
    invest: { land_appr_pct: 5, driver: 'Sacred falls buffer', years_to_2x: 14.4 },
  },
  wanggameti: {
    notes:
      'Screening 2026-08: Wanggameti cloud forest / park edge — conservation overlays dominate. Screening ~USD 15–60/are outside protected core. Do not underwrite buildable tourism density near park boundaries without formal permits. Birding/trek day-trips, not villa grids.',
    tenure: ADAT,
    zoning_note: 'Park / cloud-forest edge · conservation overlays dominate',
    access: 'Park-edge tracks · limited services',
    water_type: 'Cloud forest · no beach',
    invest: { land_appr_pct: 4, driver: 'Park-edge conservation', years_to_2x: 18 },
  },
  salura: {
    notes:
      'Screening 2026-08: Salura offshore reef day-trip island logic — boat access only, not mainland beach bands. Screening figures are notional (~USD 15–60/are display); true deal structure is boat logistics, desa permission, and reef protection. Not a freehold villa math problem.',
    tenure: ADAT,
    zoning_note: 'Offshore island · reef protection · boat-access only',
    access: 'Boat from east/south mainland · no road',
    water_type: 'Offshore reef / day-trip island',
    invest: { land_appr_pct: 4, driver: 'Offshore reef logistics', years_to_2x: 18 },
  },
  kolamjodoh: {
    notes:
      'Screening 2026-08: Kolam Jodoh swimming-pool falls — day-trip approach land only (~USD 15–60/are). Same waterfall-fringe pattern: tourism is tickets and photos; residential market is village agri. Wet-season access risk.',
    tenure: ADAT,
    zoning_note: 'Falls day-trip approach · agri base',
    access: 'Day-trip track · seasonal',
    water_type: 'Pool falls · freshwater swim',
    invest: { land_appr_pct: 4, driver: 'Pool falls day-trip', years_to_2x: 18 },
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
const missing = [];
for (const [key, meta] of Object.entries(LAND)) {
  const a = pricing.areas[key];
  if (!a || !a.land) {
    missing.push(key);
    continue;
  }
  a.land.notes = meta.notes;
  if (meta.tenure) a.land.tenure = meta.tenure;
  if (meta.zoning_note) a.land.zoning_note = meta.zoning_note;
  if (meta.access) a.land.access = meta.access;
  if (meta.water_type) a.land.water_type = meta.water_type;
  if (meta.invest) a.invest = meta.invest;
  // strip accidental junk keys
  delete a.land.dual_invest;
  updated++;
}

html = html.slice(0, start) + JSON.stringify(pricing) + html.slice(end + 1);
fs.writeFileSync(PATH, html);

let thin = 0,
  deep = 0,
  verified = 0,
  minLen = 9999;
const stillThin = [];
for (const [k, a] of Object.entries(pricing.areas)) {
  const n = (a.land && a.land.notes) || '';
  if (n.length < 140) {
    thin++;
    stillThin.push([k, n.length]);
  }
  if (n.length >= 180) deep++;
  if (a.verified) verified++;
  if (n.length < minLen) minLen = n.length;
}
console.log({
  updated,
  missing,
  total: Object.keys(pricing.areas).length,
  thinUnder140: thin,
  stillThin,
  deepNotes: deep,
  verified,
  minNoteLen: minLen,
});
