/**
 * Price Sumbawa's 18 previously unpriced map places.
 * Updates areas_content.json + live sumbawa-map/index.html PRICING.
 * Follows build.py segment model; land notes/tenure/invest for panel quality.
 */
import fs from 'fs';

const HTML = 'sumbawa-map/index.html';
const CONTENT = 'sumbawa-map/build/data/areas_content.json';
const IDR = 16400;

const TIERS = {
  S: {
    label: 'Premium',
    rental_nightly: { '1br': [150, 260], '2br': [190, 340], '3br': [260, 480], '4br+': [380, 900] },
    rental_monthly: { '1br': [2600, 4500], '2br': [3400, 6000], '3br': [4800, 8500], '4br+': [7000, 15000] },
    villa: { '1br': [180000, 300000], '2br': [240000, 480000], '3br': [320000, 650000], '4br+': [450000, 1200000] },
    occupancy: 52,
    land_per_are: [6000, 20000],
  },
  A: {
    label: 'High',
    rental_nightly: { '1br': [55, 110], '2br': [75, 150], '3br': [100, 210], '4br+': [150, 320] },
    rental_monthly: { '1br': [900, 1800], '2br': [1300, 2600], '3br': [1800, 3600], '4br+': [2600, 5200] },
    villa: { '1br': [90000, 160000], '2br': [130000, 260000], '3br': [180000, 360000], '4br+': [260000, 550000] },
    occupancy: 58,
    land_per_are: [2500, 9000],
  },
  B: {
    label: 'Mid',
    rental_nightly: { '1br': [35, 70], '2br': [45, 95], '3br': [65, 130], '4br+': [90, 190] },
    rental_monthly: { '1br': [550, 1100], '2br': [750, 1500], '3br': [1000, 2100], '4br+': [1500, 3000] },
    villa: { '1br': [60000, 110000], '2br': [85000, 170000], '3br': [120000, 240000], '4br+': [170000, 380000] },
    occupancy: 48,
    land_per_are: [1200, 4500],
  },
  C: {
    label: 'Value',
    rental_nightly: { '1br': [20, 45], '2br': [28, 60], '3br': [40, 85], '4br+': [55, 120] },
    rental_monthly: { '1br': [320, 700], '2br': [450, 950], '3br': [600, 1300], '4br+': [850, 1900] },
    villa: { '1br': [35000, 70000], '2br': [50000, 105000], '3br': [70000, 150000], '4br+': [100000, 220000] },
    occupancy: 40,
    land_per_are: [500, 2000],
  },
  D: {
    label: 'Rural',
    rental_nightly: { '1br': [12, 28], '2br': [16, 38], '3br': [24, 55], '4br+': [34, 80] },
    rental_monthly: { '1br': [180, 420], '2br': [250, 570], '3br': [350, 800], '4br+': [500, 1150] },
    villa: { '1br': [20000, 45000], '2br': [28000, 65000], '3br': [40000, 90000], '4br+': [55000, 130000] },
    occupancy: 30,
    land_per_are: [200, 900],
  },
  E: {
    label: 'Frontier',
    rental_nightly: { '1br': [8, 20], '2br': [10, 26], '3br': [15, 38], '4br+': [22, 55] },
    rental_monthly: { '1br': [120, 280], '2br': [160, 380], '3br': [220, 520], '4br+': [320, 750] },
    villa: { '1br': [12000, 28000], '2br': [16000, 38000], '3br': [22000, 55000], '4br+': [32000, 80000] },
    occupancy: 18,
    land_per_are: [60, 350],
  },
};

const ADAT = 'Early market · leasehold dominant · verify hak status carefully';
const PARK =
  'Park / marine-park / non-tradeable status likely · screening band only — not an offer market';

/** Specs for the 18 missing keys */
const SPECS = {
  kenawa: {
    tier: 'E',
    coast: 'near',
    factor: 0.55,
    pricing_notes: 'Gili Balu marine-park islet — day-trip camping only. No private land market; band is notional screening.',
    land: {
      notes:
        'Screening 2026-08: Pulau Kenawa (Gili Balu) — day-trip savanna islet off Poto Tano. Marine-park / undeveloped status: there is effectively no private freehold market. Notional frontier band only for comparison; underwrite as tourism concession or skip. Boat access 15–20 min from Poto Tano.',
      tenure: PARK,
      zoning_note: 'Marine park / conservation — private villa thesis usually fails',
      access: '15–20 min boat from Poto Tano',
      water_type: 'Savanna islet · snorkel / camp',
    },
    invest: { land_appr_pct: 3, driver: 'Marine-park day-trip only', years_to_2x: 24 },
  },
  bungin: {
    tier: 'E',
    coast: 'near',
    factor: 0.85,
    pricing_notes: 'Bajau stilt village on coral-rubble growth — dense human geography, not beach villa math.',
    land: {
      notes:
        'Screening 2026-08: Pulau Bungin — densest Bajau stilt settlement; land is coral-rubble expansion and family plots, not a resort strip. Photo-essay and cultural tourism, not STR yield. Title is village/customary complexity; freehold villa grids conflict with fabric. Frontier village pricing.',
      tenure: 'Village / customary Bajau plots · freehold villa thesis poor fit',
      zoning_note: 'Dense stilt village · cultural fabric · not resort zoning',
      access: 'Boat / short crossing from Alas bay shore',
      water_type: 'Stilt village over reef · no classic beach',
    },
    invest: { land_appr_pct: 4, driver: 'Cultural village density', years_to_2x: 18 },
  },
  rhee_buer: {
    tier: 'E',
    coast: 'near',
    factor: 0.9,
    pricing_notes: 'Ferry-coast road out of Poto Tano — almost nobody stops. Early agri/coastal, pearl-farm adjacency.',
    land: {
      notes:
        'Screening 2026-08: Rhee & Buer ferry coast — first shore after Poto Tano on the trans-Sumbawa road. Almost nobody stops; fishing villages and pearl-farm lore. Land is early agri/coastal; access is excellent, tourism stack near zero. Patient logistics/shoulder thesis, not Maluk comps.',
      tenure: ADAT,
      zoning_note: 'Ferry-coast villages · early tourism · setback',
      access: 'Trans-Sumbawa road from Poto Tano ferry',
      water_type: 'Ferry coast / fishing shore',
    },
    invest: { land_appr_pct: 4, driver: 'Ferry-coast early shoulder', years_to_2x: 18 },
  },
  medang: {
    tier: 'E',
    coast: 'near',
    factor: 0.8,
    pricing_notes: 'Flat island west of Moyo — Bajo/Bugis villages, snorkel, seaweed. Thin formal market.',
    land: {
      notes:
        'Screening 2026-08: Pulau Medang — flat island west of Moyo with Bajo and Bugis villages. Snorkel and seaweed/grouper economy; solar-island lore. Land is village/coastal early; boat logistics dominate. Not Moyo resort scarcity — community island pricing.',
      tenure: ADAT,
      zoning_note: 'Island villages · boat access · thin formal market',
      access: 'Boat from Saleh Bay / Moyo approaches',
      water_type: 'Snorkel / village coast',
    },
    invest: { land_appr_pct: 4, driver: 'Island village early', years_to_2x: 18 },
  },
  semongkat: {
    tier: 'E',
    coast: 'none',
    factor: 0.85,
    pricing_notes: 'Forest river pools above Sumbawa Besar — day-trip cool air, protected-forest adjacency.',
    land: {
      notes:
        'Screening 2026-08: Semongkat forest pools — cool river day-trip above Sumbawa Besar. Land is approach/homestay fringe and protected-forest edge, not beach. Agri/village base with day-trip gravity; conversion constrained near forest. Underwrite as cool-air weekend product only.',
      tenure: ADAT,
      zoning_note: 'Protected-forest edge · day-trip pools · village consent',
      access: '~30 min mountain road from Sumbawa Besar',
      water_type: 'River pools · cool highland air',
    },
    invest: { land_appr_pct: 4, driver: 'Forest-pool day-trip', years_to_2x: 18 },
  },
  tepal: {
    tier: 'E',
    coast: 'none',
    factor: 0.75,
    pricing_notes: 'Coffee highlands Batulanteh — rough road, robusta/arabica, traditional houses.',
    land: {
      notes:
        'Screening 2026-08: Tepal coffee highlands on Batulanteh — rough access road, cool air, traditional houses. Land is agri/coffee estate pricing with thin trekking homestay. Not coastal; not liquid. Relationship village land; foreign structures rare without agri thesis.',
      tenure: ADAT,
      zoning_note: 'Coffee agri highland · village process · no beach zoning',
      access: 'Dare of a mountain road from Sumbawa Besar belt',
      water_type: 'Highland coffee · no beach',
    },
    invest: { land_appr_pct: 4, driver: 'Coffee highland agri', years_to_2x: 18 },
  },
  moyo_hulu: {
    tier: 'E',
    coast: 'none',
    factor: 0.8,
    pricing_notes: 'Megalith country south of capital — farm valleys, waterfalls, heritage.',
    land: {
      notes:
        'Screening 2026-08: Moyo Hulu megalith country — farm valleys south of Sumbawa Besar, waterfalls and deep-time heritage. Land is agri/village with cultural sensitivity around megaliths. Day-trip gravity from capital; not a villa coast. Heritage buffers apply.',
      tenure: ADAT,
      zoning_note: 'Megalith / heritage sensitivity · agri base',
      access: 'South of Sumbawa Besar · farm valley roads',
      water_type: 'Waterfalls / farm valley · no beach',
    },
    invest: { land_appr_pct: 4, driver: 'Megalith heritage agri', years_to_2x: 18 },
  },
  rakit: {
    tier: 'E',
    coast: 'near',
    factor: 0.6,
    pricing_notes: 'Empty Saleh Bay island — marine park lore, buffalo/corn, no village. Concession not freehold.',
    land: {
      notes:
        'Screening 2026-08: Pulau Rakit seals Saleh Bay SE — white coves, mangroves, megapodes; no village. Marine-park character; corn/buffalo from mainland farmers. Private freehold market essentially absent — notional band for screening only. Boat logistics and park rules dominate.',
      tenure: PARK,
      zoning_note: 'Marine park / empty island · concession logic not freehold grid',
      access: 'Boat across Saleh Bay · no road',
      water_type: 'Empty-island coves · snorkel',
    },
    invest: { land_appr_pct: 3, driver: 'Empty-island park logic', years_to_2x: 24 },
  },
  sili_maci: {
    tier: 'E',
    coast: 'beach',
    factor: 1.05,
    pricing_notes: 'SE swell frontier twin bays past Empang — early surf, transmigration farms inland.',
    land: {
      notes:
        'Screening 2026-08: Sili & Maci SE swell frontier — twin bays past Empang on Dompu line. Early surf product; transmigration farm hills behind. Access and power thin; land early vs Lakey. Patient surf-camp thesis; village process title. Not Maluk depth of comps.',
      tenure: ADAT,
      zoning_note: 'Early surf coast · setback · thin infrastructure',
      access: 'SE arm past Empang · long from west ferry',
      water_type: 'Twin-bay swell / surf',
    },
    invest: { land_appr_pct: 6, driver: 'SE swell frontier', years_to_2x: 12 },
  },
  pancasila: {
    tier: 'E',
    coast: 'none',
    factor: 0.85,
    pricing_notes: 'Tambora NP trailhead village — coffee estates, multi-ethnic transmigrants, homestays.',
    land: {
      notes:
        'Screening 2026-08: Pancasila trailhead for Tambora NP — coffee-estate transmigrant village (Balinese, Sasak, Javanese, Bimanese). Homestay and trek staging, not beach. Land agri/village at park edge; conservation overlays near the mountain. Useful ops base for Tambora, not a yield strip.',
      tenure: ADAT,
      zoning_note: 'NP trailhead · coffee agri · park-edge diligence',
      access: 'End of Calabai road · Tambora approach',
      water_type: 'Highland trailhead · no beach',
    },
    invest: { land_appr_pct: 5, driver: 'Tambora trailhead staging', years_to_2x: 14.4 },
  },
  doro_ncanga: {
    tier: 'E',
    coast: 'near',
    factor: 0.9,
    pricing_notes: 'Tambora foot savanna — free-range herds, jeep tracks, photogenic grassland.',
    land: {
      notes:
        'Screening 2026-08: Doro Ncanga savanna at Tambora’s foot — free-range cattle/buffalo/horses on golden grassland along Saleh Bay road. Photogenic jeep-track product; land is large-parcel agri/grazing early. Thin formal residential market. Buy space and views, not STR density.',
      tenure: ADAT,
      zoning_note: 'Savanna grazing · large parcels · early formal market',
      access: 'Saleh Bay road · jeep tracks under Tambora',
      water_type: 'Savanna grassland · bay distance varies',
    },
    invest: { land_appr_pct: 4, driver: 'Savanna photo / grazing', years_to_2x: 18 },
  },
  tambora: {
    tier: 'E',
    coast: 'none',
    factor: 0.4,
    pricing_notes: 'National park volcano — caldera history, not private land. Notional only.',
    land: {
      notes:
        'Screening 2026-08: Gunung Tambora national park — VEI-7 caldera, not a private land market. Band is notional for atlas completeness only. Buildable interest sits at trailheads (Pancasila, Calabai approaches), not on the mountain. Park rules dominate; skip as freehold thesis.',
      tenure: PARK,
      zoning_note: 'National park · no private villa grid on the volcano',
      access: 'Park approaches via Calabai / Pancasila',
      water_type: 'Caldera / park · no beach product',
    },
    invest: { land_appr_pct: 2, driver: 'National park only', years_to_2x: 36 },
  },
  satonda: {
    tier: 'E',
    coast: 'near',
    factor: 0.55,
    pricing_notes: 'Crater-lake islet off Tambora — day-trip geology/snorkel. Non-tradeable character.',
    land: {
      notes:
        'Screening 2026-08: Pulau Satonda — volcanic ring with salt crater lake off Tambora coast. Day-trip geology and snorkel; private land market effectively absent. Notional frontier band only. Boat day-trips from Tambora coast villages.',
      tenure: PARK,
      zoning_note: 'Day-trip geology islet · conservation character',
      access: 'Boat from Tambora coast',
      water_type: 'Crater lake + reef fringe',
    },
    invest: { land_appr_pct: 3, driver: 'Crater-lake day-trip', years_to_2x: 24 },
  },
  sanggar: {
    tier: 'E',
    coast: 'near',
    factor: 0.95,
    pricing_notes: 'Old Sanggar kingdom bay under Tambora — history/museum, frontier coast.',
    land: {
      notes:
        'Screening 2026-08: Sanggar old kingdom under Tambora — 1815 eyewitness history, museum lore, frontier bay. Land early village/coastal; tourism is history + nature, not dense STR. Access long from both west ferry and Bima. Patient frontier capital only.',
      tenure: ADAT,
      zoning_note: 'Frontier bay · history tourism · thin infrastructure',
      access: 'Tambora north/west approaches · long from capitals',
      water_type: 'Teluk Sanggar bay',
    },
    invest: { land_appr_pct: 5, driver: 'Tambora-history frontier bay', years_to_2x: 14.4 },
  },
  lawata_amahami: {
    tier: 'D',
    coast: 'near',
    factor: 1.1,
    pricing_notes: 'Bima bay esplanade / city gate — sunset road, street food, urban-fringe residential.',
    land: {
      notes:
        'Screening 2026-08: Lawata & Amahami — Bima bay esplanade and southern city gate. Sunset road, street food, urban-fringe residential/commercial. Tracks Kota Bima services more than beach resort math. Local freehold deeper than villages; foreigners still via PT/lease for clean ops.',
      tenure: 'Town freehold local deeper · foreigners via PT PMA or lease',
      zoning_note: 'Urban bay esplanade · residential/commercial fringe',
      access: 'Bima bay road · city services',
      water_type: 'Bay esplanade · sunset',
    },
    invest: { land_appr_pct: 5, driver: 'Bima bay urban fringe', years_to_2x: 14.4 },
  },
  kalaki: {
    tier: 'D',
    coast: 'beach',
    factor: 1.05,
    pricing_notes: 'Bima family beach / taman wisata — calm bay, local weekends, airport-road water.',
    land: {
      notes:
        'Screening 2026-08: Kalaki family beach on Bima bay SE — shaded taman wisata, gazebos, calm water, airport-road adjacency. Local weekend product, not foreign STR density. Land early residential/tourism fringe; public beach character limits pure private waterfront. Useful lifestyle for Bima ops staff.',
      tenure: ADAT,
      zoning_note: 'Family beach / public taman · setback · local tourism',
      access: 'Airport road along Bima bay',
      water_type: 'Calm family bay beach',
    },
    invest: { land_appr_pct: 5, driver: 'Bima family beach fringe', years_to_2x: 14.4 },
  },
  sangeang: {
    tier: 'E',
    coast: 'near',
    factor: 0.5,
    pricing_notes: 'Active volcano island — resettlement history, muck dive day-trips. Not a freehold market.',
    land: {
      notes:
        'Screening 2026-08: Sangeang Api — active 1,949 m cone; islanders resettled after eruptions. Muck-diving and spectacle day-trips; private freehold market effectively none. Notional band only. Ash-risk and park/resettlement rules dominate. Skip as villa thesis.',
      tenure: PARK,
      zoning_note: 'Active volcano island · resettlement / hazard · not villa zoning',
      access: 'Boat day-trips from Wera / east coast',
      water_type: 'Volcano island / muck dive',
    },
    invest: { land_appr_pct: 2, driver: 'Volcano day-trip only', years_to_2x: 36 },
  },
  wane: {
    tier: 'E',
    coast: 'beach',
    factor: 1.0,
    pricing_notes: 'South Bima Indian Ocean white sand — local weekender, dolphins, early surf access.',
    land: {
      notes:
        'Screening 2026-08: Wane south Bima — potholed track to white Indian Ocean sand. Local weekender and dolphin lore; early surf access. Land early coastal/village; infrastructure thin. Not Lakey depth; patient south-coast lifestyle only. Confirm road and water before build.',
      tenure: ADAT,
      zoning_note: 'South coast early · setback · thin access',
      access: 'Rough track below Tolotangga · local weekender',
      water_type: 'Indian Ocean white sand · surf / dolphins',
    },
    invest: { land_appr_pct: 5, driver: 'South Bima early beach', years_to_2x: 14.4 },
  },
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
function idrPair(usd) {
  return [usd[0] * IDR, usd[1] * IDR];
}

function buildEntry(tier, coast, factor, landMeta, invest) {
  const t = TIERS[tier];
  const f = factor ?? 1;
  const land_base = scaled(t.land_per_are, f);
  const segments = {
    inland: { usd_per_are: land_base, idr_per_are: idrPair(land_base) },
  };
  if (coast === 'near' || coast === 'beach' || coast === 'urban') {
    const nc = scaled(land_base, 1.8);
    segments.near_coast = { usd_per_are: nc, idr_per_are: idrPair(nc) };
  }
  if (coast === 'beach') {
    const bf = scaled(land_base, 3.2);
    segments.beachfront = { usd_per_are: bf, idr_per_are: idrPair(bf) };
  }
  let display = land_base;
  if (coast === 'beach') display = segments.beachfront.usd_per_are;
  else if (segments.near_coast) display = segments.near_coast.usd_per_are;

  return {
    tier,
    verified: false,
    rental: {
      nightly_usd_by_br: Object.fromEntries(
        Object.entries(t.rental_nightly).map(([k, v]) => [k, scaled(v, f)])
      ),
      monthly_usd_by_br: Object.fromEntries(
        Object.entries(t.rental_monthly).map(([k, v]) => [k, scaled(v, f)])
      ),
      occupancy_pct: t.occupancy,
    },
    buying: {
      villa_usd_by_br: Object.fromEntries(Object.entries(t.villa).map(([k, v]) => [k, scaled(v, f)])),
    },
    land: {
      per_are_usd: display,
      segments,
      has_beachfront: coast === 'beach',
      is_cliff: false,
      is_urban: coast === 'urban',
      notes: landMeta.notes,
      tenure: landMeta.tenure,
      zoning_note: landMeta.zoning_note,
      access: landMeta.access,
      water_type: landMeta.water_type,
    },
    invest,
  };
}

function parseConstObj(html, name) {
  const start = html.indexOf(`const ${name} = `);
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

// --- update content ---
const content = JSON.parse(fs.readFileSync(CONTENT, 'utf8'));
let contentN = 0;
for (const [key, spec] of Object.entries(SPECS)) {
  if (!content[key]) {
    console.warn('content missing', key);
    continue;
  }
  content[key].pricing = {
    coast: spec.coast,
    factor: spec.factor,
    notes: spec.pricing_notes,
  };
  content[key].land = { ...spec.land };
  content[key].invest = { ...spec.invest };
  // keep tier from content if present, else spec
  if (!content[key].tier) content[key].tier = spec.tier;
  contentN++;
}
fs.writeFileSync(CONTENT, JSON.stringify(content, null, 2) + '\n');

// --- patch live PRICING ---
let html = fs.readFileSync(HTML, 'utf8');
const { obj: pricing, start, end } = parseConstObj(html, 'PRICING');
let added = 0;
for (const [key, spec] of Object.entries(SPECS)) {
  const tier = content[key]?.tier || spec.tier;
  pricing.areas[key] = buildEntry(tier, spec.coast, spec.factor, spec.land, spec.invest);
  added++;
}

html = html.slice(0, start) + JSON.stringify(pricing) + html.slice(end + 1);

// update honesty copy now that 41/41 priced
html = html.replace(
  /Twenty-three priced places<br\/>of forty-one on the map\./g,
  'Forty-one places.<br/>What they rent for.'
);
// buying might be same string
html = html.replace(
  /Twenty-three priced places<br\/>of forty-one on the map\./g,
  'Forty-one places.<br/>What villas cost.'
);
// land line different
html = html.replace(
  /Twenty-three priced places<br\/>of forty-one — land bands & tenure\./g,
  'Forty-one places.<br/>Land bands · tenure · product segments.'
);
// fix if first replace already changed rental only - do explicit TAGLINES block
html = html.replace(
  /rental:\s*'Twenty-three priced places[\s\S]*?',\s*\n\s*buying:\s*'Twenty-three priced places[\s\S]*?',\s*\n\s*land:\s*'Twenty-three priced places[\s\S]*?',/,
  `rental:   'Forty-one places.<br/>What they rent for.',
        buying:   'Forty-one places.<br/>What villas cost.',
        land:     'Forty-one places.<br/>Land bands · tenure · product segments.',`
);

// update unpriced banner text in openArea
html = html.replace(
  /No ' \+ mode \+ ' band yet for this place · 23 of 41 places are priced · discover notes only/g,
  "Pricing band loading… · if you still see this, reload — 41 of 41 places are priced"
);

// simplify openArea back to normal path if we fully price - keep safety fallback but update message
html = html.replace(
  /No ' \+ mode \+ ' band yet for this place · 23 of 41 places are priced · discover notes only/g,
  "No ' + mode + ' band for this place · discover notes only"
);

fs.writeFileSync(HTML, html);

// verify
const h2 = fs.readFileSync(HTML, 'utf8');
const { obj: p2 } = parseConstObj(h2, 'PRICING');
const a2 = parseConstObj(h2, 'AREAS').obj;
const missing = Object.keys(a2).filter((k) => !p2.areas[k]);
const thin = Object.entries(p2.areas).filter(([, a]) => ((a.land && a.land.notes) || '').length < 140);
console.log({
  contentN,
  added,
  priced: Object.keys(p2.areas).length,
  areas: Object.keys(a2).length,
  missing,
  thin: thin.map(([k]) => k),
  sample: p2.areas.wane.land.notes.slice(0, 80),
  taglines: (h2.match(/Forty-one places/g) || []).length,
  twentyThree: (h2.match(/Twenty-three/g) || []).length,
});
