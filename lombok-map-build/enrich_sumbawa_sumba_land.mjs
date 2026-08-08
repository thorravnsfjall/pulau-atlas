/**
 * One-shot: fix Sumba inverted land bands + deepen Sumbawa/Sumba land notes,
 * tenure/access/water/invest for top corridors. Patches live index.html files.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDR_SUMBA = 16300;
const IDR_SUMBAWA = 16400;

const nice = (n) =>
  n >= 100000 ? Math.round(n / 5000) * 5000
  : n >= 10000 ? Math.round(n / 500) * 500
  : n >= 1000 ? Math.round(n / 100) * 100
  : n >= 100 ? Math.round(n / 5) * 5
  : Math.round(n);
const mul = (pair, f) => [nice(pair[0] * f), nice(pair[1] * f)];
const idr = (pair, fx) => [Math.round(pair[0] * fx / 1e6) * 1e6, Math.round(pair[1] * fx / 1e6) * 1e6];

function parsePricing(html) {
  const m = html.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  if (!m) throw new Error('PRICING not found');
  return { re: /const PRICING = (\{[\s\S]*?\});\s*\n/, P: new Function('return (' + m[1] + ')')() };
}

function writePricing(html, re, P) {
  return html.replace(re, 'const PRICING = ' + JSON.stringify(P) + ';\n\n');
}

function segsFromBase(landBase, hasBf, fx) {
  const inland = mul(landBase, 0.6);
  const near = landBase;
  const segments = {
    inland: { usd_per_are: inland, idr_per_are: idr(inland, fx) },
    near_coast: { usd_per_are: near, idr_per_are: idr(near, fx) },
  };
  if (hasBf) {
    const bf = mul(landBase, 2.6);
    segments.beachfront = { usd_per_are: bf, idr_per_are: idr(bf, fx) };
    return { segments, per_are_usd: bf };
  }
  return { segments, per_are_usd: near };
}

// ─── SUMBAWA enrichments ───────────────────────────────────────────
const SUMBAWA = {
  maluk: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: west-coast mining + surf town (Supersuck). Beach-road lots firm vs inland kampung; broker corridor for hill/flat tourism land often ~USD 12–42/m² (~1.2–4.2k/are) on secondary strips — true beach crescent premiums higher. Much SPPT/adat rather than clean SHM — certificate diligence first.',
    invest: { land_appr_pct: 9, driver: 'Surf + mining wages', years_to_2x: 8.0 },
    tenure: 'Leasehold common · freehold via PT PMA · many SPPT/adat — notaris + BPN check mandatory',
    zoning_note: 'Confirm tourism vs residential strip · coastal setback from high-water line',
    access: 'West coast road · ~2–3 h from Sumbawa Besar / ferry logic via Poto Tano',
    water_type: 'Surf · Supersuck / Maluk bay',
  },
  sekongkang: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: Yoyo’s / Tropicals / Rantung amphitheatre. Ridge-view and flat tourism land often listed ~USD 12–42/m²; true beachfront scarce (short bays). Mine-era hill villas brought early power/water — most liveable SW corner. Boutique resort + second-home demand.',
    invest: { land_appr_pct: 10, driver: 'SW surf liveable', years_to_2x: 7.3 },
    tenure: 'Leasehold common · freehold via PT PMA · verify ridge title chains',
    zoning_note: 'Tourism / residential mix on short bays · setback + cliff stability',
    access: 'SW coast road · hill roads variable in wet season',
    water_type: 'Reef rights · Yoyo’s / Tropicals',
  },
  lakey: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: Hu’u / Lakey Peak cluster — seven breaks in a small radius. Resort-scale raw beachfront often cited ~USD 25–30/m² (~2.5–3k/are) for large parcels; village front row tightly held; second-row paddy conversions are where deals print. ~6 h road from airport constrains near-term flip speed vs west coast.',
    invest: { land_appr_pct: 9, driver: 'Lakey surf cluster', years_to_2x: 8.0 },
    tenure: 'Leasehold common · freehold via PT PMA · village agreements common',
    zoning_note: 'Surf village tourism zone · paddy conversion permits matter',
    access: 'Central south · long road from Bima / Sumbawa Besar',
    water_type: 'Lakey Peak · Periscopes · Nungas',
  },
  kertasari: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: NW ferry-side / west approach corridor. Early tourism land — kite/foil on windy flats, gateway logic from Lombok. Still closer to agri pricing than Maluk/Sekongkang beach road. Infrastructure improving unevenly.',
    invest: { land_appr_pct: 8, driver: 'West gateway coast', years_to_2x: 9.0 },
    tenure: 'Leasehold dominant · verify hak status carefully',
    zoning_note: 'Confirm tourism zoning · wind sports vs agri',
    access: 'Near Poto Tano ferry logic · west coast road',
    water_type: 'Wind / kite flats · west coast',
  },
  jelenga: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: west surf pocket between Kertasari and Maluk belt. Thinner inventory than Maluk town; beachfront scarce. Patient surf-capital thesis, not volume STR yet.',
    invest: { land_appr_pct: 8, driver: 'West surf pocket', years_to_2x: 9.0 },
    tenure: 'Leasehold dominant · verify hak status carefully',
    zoning_note: 'Coastal tourism strip · setback diligence',
    access: 'West coast road · services thin vs Maluk',
    water_type: 'Surf · west rights',
  },
  moyo: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: reserve / one-resort island logic. Supply capped by conservation status; positions trade rarely and by relationship, not listing volume. Helicopter and boat access — not a bulk land market. Treat top-of-band as scarcity, not comps depth.',
    invest: { land_appr_pct: 6, driver: 'Reserve scarcity', years_to_2x: 12 },
    tenure: 'Concession / partnership structures · not open freehold market',
    zoning_note: 'National park / reserve overlays dominate — confirm every square metre',
    access: 'Boat / heli from Sumbawa Besar · weather dependent',
    water_type: 'Flores Sea · dive / resort',
  },
  sumbawa_besar: {
    notes:
      'Admin capital + airport underwrite guesthouse and services demand more than beach tourism. Land is urban/residential grid — not villa-coast math. Mining and government travel support occupancy more than Instagram.',
    invest: { land_appr_pct: 6, driver: 'Capital services', years_to_2x: 12 },
    tenure: 'Urban freehold local market deeper · foreigners via PT PMA/HGB or lease',
    zoning_note: 'Urban / commercial zoning · not coastal tourism RDTR',
    access: 'Airport town · highway hub',
    water_type: '— · inland capital',
  },
  kota_bima: {
    notes:
      'East capital on the bay — scarce waterfront, ordinary provincial grid inland. Ferry/road hub toward Flores. Services and local commerce thesis, thin foreign villa market.',
    invest: { land_appr_pct: 6, driver: 'East capital bay', years_to_2x: 12 },
    tenure: 'Urban freehold local · foreigners via PT PMA or lease',
    zoning_note: 'Bay frontage vs inland grid — different products',
    access: 'East highway · port / airport access',
    water_type: 'Bima bay',
  },
  poto_tano: {
    notes:
      'Lombok ferry door — every vehicle rolls off here. Approach-road land trades early/cheap on gateway logic. Not a lifestyle beach market; logistics and kiosk demand.',
    invest: { land_appr_pct: 7, driver: 'Ferry gateway', years_to_2x: 10.3 },
    tenure: 'Leasehold / local freehold mix · verify carefully',
    zoning_note: 'Port / commercial corridor',
    access: 'Ferry terminal · start of trans-island highway',
    water_type: 'Strait / harbour',
  },
  taliwang: {
    notes:
      'West regency town services Maluk–Sekongkang belt. Residential/commercial bands, not beach premiums. Useful base for ops, not the yield product.',
    invest: { land_appr_pct: 6, driver: 'West regency town', years_to_2x: 12 },
    tenure: 'Local freehold deeper · foreigners via PT PMA or lease',
    zoning_note: 'Town residential / commercial',
    access: 'West interior · road to coast',
    water_type: '— · inland town',
  },
  benete: {
    notes:
      'Port / industrial adjacency on the west — mining logistics more than tourism. Land prices track industrial access, not swell.',
    invest: { land_appr_pct: 5, driver: 'Port logistics', years_to_2x: 14.4 },
    tenure: 'Industrial / local title mix · diligence heavy',
    zoning_note: 'Port / industrial overlays',
    access: 'West port road',
    water_type: 'Harbour',
  },
  labuhan_jambu: {
    notes:
      'Community-managed tourism pocket — partner with village cooperative rather than around it. Thin formal listings; relationship market.',
    invest: { land_appr_pct: 6, driver: 'Community tourism', years_to_2x: 12 },
    tenure: 'Village cooperative / adat pathways common',
    zoning_note: 'Community tourism rules first',
    access: 'North/central coast — confirm last-km road',
    water_type: 'Coast / village beach',
  },
  sape: {
    notes:
      'East ferry gateway toward Komodo / Flores. Transit town land — commercial and staging more than resort beachfront.',
    invest: { land_appr_pct: 6, driver: 'East ferry staging', years_to_2x: 12 },
    tenure: 'Local freehold / lease mix',
    zoning_note: 'Port corridor zoning',
    access: 'Sape harbour · east terminus roads',
    water_type: 'Harbour / strait',
  },
  // soft notes for remaining generic
  alas: {
    notes:
      'Old harbour / market town on the straits road — agri and commerce pricing, jetty to Bungin. Unglamorous and useful; not a villa strip.',
    invest: { land_appr_pct: 5, driver: 'Market harbour', years_to_2x: 14.4 },
    access: 'North coast highway',
    water_type: 'Harbour / strait',
  },
  lunyuk: {
    notes:
      'Remote south coast — early agricultural/coastal pricing. Access and water are the deal, not F&B stack.',
    invest: { land_appr_pct: 5, driver: 'Remote south', years_to_2x: 14.4 },
    access: 'Long south road — seasonal condition',
    water_type: 'South coast',
  },
  empang: {
    notes:
      'Inland / agri belt — farmland conversion math only. No tourism premium.',
    invest: { land_appr_pct: 4, driver: 'Agri interior', years_to_2x: 18 },
    access: 'Interior roads',
    water_type: '—',
  },
  dompu_town: {
    notes:
      'Central regency town — local residential/commercial. Staging for Hu’u/Lakey more than a lifestyle market itself.',
    invest: { land_appr_pct: 5, driver: 'Central town services', years_to_2x: 14.4 },
    access: 'Central highway',
    water_type: '— · inland town',
  },
  kilo: {
    notes:
      'Coastal fringe near Dompu corridor — thin comps, early pricing. Confirm access and title before any premium.',
    access: 'Central-south roads',
    water_type: 'Coast fringe',
  },
  calabai: {
    notes:
      'Inland village pricing — no tourism stack. Agricultural conversion only.',
    access: 'Interior',
    water_type: '—',
  },
  kolo: {
    notes:
      'East coastal pocket — early and thin. Ferry/Flores spillover is the long thesis, not current yield.',
    access: 'East coast roads',
    water_type: 'East coast',
  },
  donggo: {
    notes:
      'Highland / interior — agri and village land only. Not a coastal product.',
    access: 'Mountain roads',
    water_type: '—',
  },
  wera: {
    notes:
      'East coast early strip — thin formal market. Access and water diligence dominate.',
    access: 'East coast',
    water_type: 'East coast',
  },
  wawo: {
    notes:
      'Interior agri pricing — no tourism premium.',
    access: 'Interior',
    water_type: '—',
  },
};

// ─── SUMBA enrichments (notes + meta; bands fixed separately) ──────
const SUMBA = {
  nihiwatu: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: Nihi Sumba gravity well — anything with a sightline prices on scarcity, not deep comps. Neighbor/cliff asks in the wider SW corridor can print ~EUR 30–50/m² on marketed plots; true resort-adjacent is thinner and stickier. Occy’s Left access capped. Very relationship-driven market.',
    invest: { land_appr_pct: 12, driver: 'Nihi scarcity halo', years_to_2x: 6.1 },
    tenure: 'Customary / leasehold common · freehold limited · Marapu & village consent critical',
    zoning_note: 'Resort perimeter + customary land — never skip adat + notaris chain',
    access: 'SW coast · ~1–1.5 h from Tambolaka logic',
    water_type: 'Surf · Occy’s Left / Nihi beach',
  },
  pero: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: Cap Karoso–Arya SW corridor. Listings 2025–26 often beachfront ~USD 7–22/m² (~700–2,200/are) on asks (SumbaSands / broker boards); inland Kodi still farm-priced. Asking ≠ closing — treat bands as screening only.',
    invest: { land_appr_pct: 12, driver: 'SW surf corridor', years_to_2x: 6.1 },
    tenure: 'Customary / leasehold common · freehold limited · cultural land rules apply',
    zoning_note: 'Tourism coast + adat · coastal setback',
    access: 'SW coast road from Tambolaka',
    water_type: 'Surf / beach · Kodi–Pero',
  },
  ratenggaro: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: iconic megalith village + headland/river-mouth plots trade on cultural fame. Adat title diligence is the product risk. Estimates from SW corridor comps — not a high-volume freehold market.',
    invest: { land_appr_pct: 10, driver: 'Icon village coast', years_to_2x: 7.3 },
    tenure: 'Adat / customary first · leasehold structures for foreigners',
    zoning_note: 'Cultural village buffers · tourism overlays',
    access: 'SW coast · village approach roads',
    water_type: 'Headland / river mouth',
  },
  weekuri: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: tidal lagoon is communal — the market is approach-road and nearby cove land, not the lagoon edge itself. Day-trip demand from Tambolaka/west itineraries. Estimates only.',
    invest: { land_appr_pct: 9, driver: 'Lagoon day-trip belt', years_to_2x: 8.0 },
    tenure: 'Customary / leasehold · communal lagoon edge off-limits',
    zoning_note: 'Communal lagoon · buy the approach not the water',
    access: 'West coast day-trip roads',
    water_type: 'Tidal lagoon · swim',
  },
  tambolaka_town: {
    verified: '2026-08',
    notes:
      'Screening 2026-08: west airport town — airlift is the structural thesis (intl flight upgrades can reprice land 20–40% on announcement in comparable markets). Urban/residential bands, not beachfront. Services hub for Nihi–Pero–Weekuri corridor.',
    invest: { land_appr_pct: 11, driver: 'Airport airlift bet', years_to_2x: 6.6 },
    tenure: 'Town freehold local deeper · foreigners via PT PMA/HGB or lease',
    zoning_note: 'Urban residential / commercial near TMC',
    access: 'Tambolaka airport · west highway',
    water_type: '— · airport town',
  },
  waikelo: {
    notes:
      'North-west ferry/port logic (Sape–Waikelo). Staging and logistics more than lifestyle beach. Land early; confirm industrial vs residential zoning.',
    invest: { land_appr_pct: 7, driver: 'Ferry / port west', years_to_2x: 10.3 },
    tenure: 'Local freehold / lease mix',
    zoning_note: 'Port corridor',
    access: 'NW port · ferry link',
    water_type: 'Harbour',
  },
  wanokaka: {
    notes:
      'South-west beach belt near traditional villages — between cultural tourism and emerging villa asks. Thinner than Pero beachfront strip; adat diligence essential.',
    invest: { land_appr_pct: 9, driver: 'SW cultural coast', years_to_2x: 8.0 },
    tenure: 'Customary / leasehold common',
    zoning_note: 'Village + tourism mix',
    access: 'SW roads from Tambolaka / Waikabubak',
    water_type: 'South beach',
  },
  lamboya: {
    notes:
      'SW interior-to-coast transition — farm and village land with occasional view pads. Not the Pero beach market.',
    invest: { land_appr_pct: 7, driver: 'SW transition', years_to_2x: 10.3 },
    access: 'SW interior roads',
    water_type: '— / distant coast',
  },
  kerewe: {
    notes:
      'Single-resort coast (Alamayah anchors Kerewei bay). No deep public beachfront closings — ranges extrapolated from Lamboya/Wanokaka corridor asks. Estimates only.',
    invest: { land_appr_pct: 9, driver: 'Boutique bay', years_to_2x: 8.0 },
    tenure: 'Customary / leasehold · thin freehold',
    zoning_note: 'Low-density resort coast',
    access: 'South coast approach',
    water_type: 'Kerewei right-hander',
  },
  waingapu_town: {
    notes:
      'East capital — government, port, ikat markets. Urban residential/commercial; savanna approaches cheaper. Different product from SW surf coast.',
    invest: { land_appr_pct: 6, driver: 'East capital services', years_to_2x: 12 },
    tenure: 'Town freehold local · foreigners via PT PMA or lease',
    zoning_note: 'Urban grid',
    access: 'East airport / port',
    water_type: '— · capital',
  },
  tarimbang: {
    notes:
      'Remote south bay + cliff — access road is the entire thesis. Informal quotes only; build logistics dominate cost.',
    invest: { land_appr_pct: 8, driver: 'Remote bay access', years_to_2x: 9.0 },
    tenure: 'Customary / leasehold',
    zoning_note: 'Early tourism · cliff setback',
    access: 'Long south road — condition varies',
    water_type: 'Bay / point surf',
  },
  purukambera: {
    notes:
      'Sealed-road savanna east coast — large surveyed parcels, lower per-are than SW prestige strips. Estimates from local quotes.',
    invest: { land_appr_pct: 7, driver: 'East savanna coast', years_to_2x: 10.3 },
    access: 'East sealed coast road',
    water_type: 'Savanna coast',
  },
  bwanna: {
    notes:
      'Fallen sea-gate beach — day-trip photogenic coast. Land is approach and headland pads; thin formal market.',
    invest: { land_appr_pct: 7, driver: 'Photo coast early', years_to_2x: 10.3 },
    access: 'West/south day-trip roads',
    water_type: 'Sea gate beach',
  },
  waikabubak_town: {
    notes:
      'Interior west regency town — Pasola region services hub. Not coastal pricing; residential/commercial local market.',
    invest: { land_appr_pct: 5, driver: 'Interior regency town', years_to_2x: 14.4 },
    access: 'Interior highway west',
    water_type: '—',
  },
  mananga_aba: {
    notes:
      'West corridor between airport logic and coast — transitional pricing. Confirm whether parcel is town fringe or agri conversion.',
    invest: { land_appr_pct: 8, driver: 'West corridor', years_to_2x: 9.0 },
    access: 'West highway belt',
    water_type: '—',
  },
  // remaining soft one-liners for generic placeholders
  wewewa: { notes: 'Upland clove/candlenut plateau — agricultural Sumba. Cool elevation, almost no tourism premium.' },
  waimangura: { notes: 'West interior village/agri pricing — services thin, land plentiful.' },
  lapopu: { notes: 'Waterfall day-trip gravity — land is approach/homestay fringe, not a beach product.' },
  matayangu: { notes: 'Cave-mouth falls circuit — tourism is foot traffic; land stays village-priced.' },
  praijing: { notes: 'Model megalith village tourism — cultural buffer rules; not a freehold villa strip.' },
  anakalang: { notes: 'Interior village land — agri conversion only.' },
  gallubakul: { notes: 'Tomb/megalith tourism pocket — cultural land rules; thin residential market.' },
  konda_maloba: { notes: 'West-central transition — early pricing, confirm road and title.' },
  mamboro: { notes: 'Frontier interior — agri/frontier bands only.' },
  cendana: { notes: 'Savanna sunset hill day-trips — land around viewpoints still village-priced.' },
  tanarara: { notes: 'Red ridgeline viewpoints — scenic but not a developed land market.' },
  lukuwingir: { notes: 'Cloud-sea sunrise ridge — access tourism, agri land pricing.' },
  lewa: { notes: 'Highland east-central — cool plateau, homestay thin, agri land.' },
  londalima: { notes: 'Coast-adjacent fringe — early bands; confirm beach vs inland product.' },
  wunga: { notes: 'Origin kampung cultural site — heritage sensitivity high; not a development strip.' },
  persaudaraan: { notes: 'Hill sunset + WWII caves day-trip — town-fringe Waingapu logic.' },
  wairinding: { notes: 'Famous savanna folds — photo tourism; large parcels, early per-are.' },
  walakiri: { notes: 'Dancing mangrove beach — day-trip east coast; thin resident market.' },
  mondu: { notes: 'Stone-walled kampung tourism — cultural land, not beachfront math.' },
  tanggedu: { notes: 'Canyon waterfall trek — approach land only; frontier pricing.' },
  melolo: { notes: 'Royal tomb district east — cultural tourism, village land pricing.' },
  waimarang: { notes: 'Cave-bowl waterfall — day-trip land, agri base.' },
  kaliuda: { notes: 'East ikat village belt — cultural craft economy, not resort land.' },
  watu_parunu: { notes: 'Chalk sea-arch coast — photogenic, early access-constrained land.' },
  baing: { notes: 'Kalala kite winds east-south — wind sports thesis, early land market.' },
  praingkareha: { notes: 'Sacred eel falls — cultural/tourism buffer; village pricing.' },
  wanggameti: { notes: 'Cloud forest / park edge — conservation overlays dominate.' },
  salura: { notes: 'Offshore reef day-trip island logic — boat access, not mainland beach bands.' },
  kolamjodoh: { notes: 'Swimming-pool falls day-trip — approach land only.' },
};

function applyMeta(area, meta) {
  if (!area.land) area.land = {};
  const L = area.land;
  if (meta.notes) L.notes = meta.notes;
  if (meta.tenure) L.tenure = meta.tenure;
  if (meta.zoning_note) L.zoning_note = meta.zoning_note;
  if (meta.access) L.access = meta.access;
  if (meta.water_type) L.water_type = meta.water_type;
  if (meta.invest) area.invest = { ...(area.invest || {}), ...meta.invest };
  if (meta.verified) area.verified = meta.verified;
}

function fixSumbaBands(P) {
  let fixed = 0;
  for (const [id, area] of Object.entries(P.areas)) {
    const L = area.land || {};
    const tierLand = (P.tiers[area.tier] && P.tiers[area.tier].land_per_are) || [50, 150];
    const p = L.per_are_usd || [0, 0];
    const segs = L.segments || {};
    const nc = segs.near_coast && segs.near_coast.usd_per_are;
    const inverted =
      (p[0] > p[1]) ||
      (nc && nc[0] > nc[1]) ||
      (p[0] === 500 && p[1] < 500) ||
      (nc && nc[0] === 500 && nc[1] < 900 && area.tier !== 'S' && area.tier !== 'A');

    // Areas with hand-authored SEGMENTS in sumba_content (keep structure, fix per_are only if needed)
    const curated = new Set(['pero', 'ratenggaro', 'weekuri', 'nihiwatu', 'tarimbang', 'kerewe', 'purukambera']);
    if (curated.has(id) && L.segments) {
      // Ensure per_are_usd matches premium segment
      if (L.segments.beachfront) L.per_are_usd = L.segments.beachfront.usd_per_are;
      else if (L.segments.near_coast) L.per_are_usd = L.segments.near_coast.usd_per_are;
      // ensure has_beachfront flag
      L.has_beachfront = !!L.segments.beachfront;
      continue;
    }

    if (inverted || !L.segments || !nc) {
      const hasBf = !!(L.has_beachfront || (L.segments && L.segments.beachfront));
      // For non-beach places default false
      const beach = hasBf;
      const { segments, per_are_usd } = segsFromBase(tierLand, beach, IDR_SUMBA);
      L.segments = segments;
      L.per_are_usd = per_are_usd;
      L.has_beachfront = beach;
      // Keep is_cliff/is_urban if present
      area.land = L;
      fixed++;
    } else if (p[0] > p[1]) {
      L.per_are_usd = nc;
      fixed++;
    }
  }
  return fixed;
}

// ─── run ───────────────────────────────────────────────────────────
function patchSumbawa() {
  const file = path.join(ROOT, 'sumbawa-map', 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const { re, P } = parsePricing(html);
  let n = 0;
  for (const [id, meta] of Object.entries(SUMBAWA)) {
    if (!P.areas[id]) {
      console.warn('Sumbawa missing', id);
      continue;
    }
    applyMeta(P.areas[id], meta);
    n++;
  }
  // tagline polish
  html = writePricing(html, re, P);
  html = html.replace(
    "land:     'Forty-one places.<br/>The price of the ground.'",
    "land:     'Forty-one places.<br/>Land bands · tenure · product segments.'"
  );
  // count in tagline may say Forty-one while areas=23 — leave as sheet copy
  fs.writeFileSync(file, html);
  const ph = Object.values(P.areas).filter((a) => /screening band calibrated/i.test((a.land && a.land.notes) || '')).length;
  const ver = Object.values(P.areas).filter((a) => a.verified).length;
  console.log('Sumbawa: enriched', n, 'areas; verified', ver, '; still generic notes', ph, '; bytes', html.length);
}

function patchSumba() {
  const file = path.join(ROOT, 'pulau-sumba', 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const { re, P } = parsePricing(html);
  const fixed = fixSumbaBands(P);
  let n = 0;
  for (const [id, meta] of Object.entries(SUMBA)) {
    if (!P.areas[id]) {
      console.warn('Sumba missing', id);
      continue;
    }
    applyMeta(P.areas[id], meta);
    n++;
  }
  // ensure default tenure remains sensible
  for (const a of Object.values(P.areas)) {
    if (!a.land.tenure) {
      a.land.tenure = 'Customary / leasehold common · freehold limited · cultural land rules apply';
    }
  }
  html = writePricing(html, re, P);
  html = html.replace(
    '"land": "Forty-four places.<br/>The price of the ground."',
    '"land": "Forty-four places.<br/>Land bands · tenure · product segments."'
  );
  html = html.replace(
    "land:     'Forty-four places.<br/>The price of the ground.'",
    "land:     'Forty-four places.<br/>Land bands · tenure · product segments.'"
  );
  fs.writeFileSync(file, html);

  // sanity
  let inv = 0;
  for (const [id, a] of Object.entries(P.areas)) {
    const p = a.land.per_are_usd || [];
    if (p[0] > p[1]) {
      inv++;
      console.log('STILL INV', id, p);
    }
  }
  const ver = Object.values(P.areas).filter((a) => a.verified).length;
  const ph = Object.values(P.areas).filter((a) => /screening band calibrated/i.test((a.land && a.land.notes) || '')).length;
  console.log('Sumba: band fixes', fixed, 'enriched', n, 'verified', ver, 'still inv', inv, 'generic notes', ph, 'bytes', html.length);
}

// Also push key notes into sumba_content.py SEGMENTS for rebuild durability
function patchSumbaSource() {
  const file = path.join(ROOT, 'pulau-sumba', 'build', 'sumba_content.py');
  let src = fs.readFileSync(file, 'utf8');
  const replacements = [
    [
      'notes="Anything with a Nihi sightline is priced on scarcity, not comps. Very thin market — estimates only."',
      'notes="Screening 2026-08: Nihi gravity well — sightline plots price on scarcity. SW neighbor/cliff asks can print ~EUR 30–50/m² on marketed plots; resort-adjacent thinner. Relationship market — estimates only."',
    ],
    [
      'notes="Corridor listings 2025–26: beachfront $7–22/m² between Cap Karoso and the Arya corridor (SumbaSands, FazWaz, BVR, IP Investments). Inland Kodi still farm-priced. All figures are asking prices, not closings — treat as estimates."',
      'notes="Screening 2026-08: Cap Karoso–Arya corridor. Beachfront asks ~USD 7–22/m² (~700–2,200/are); inland Kodi farm-priced. Asking ≠ closing — screening only."',
    ],
  ];
  let hits = 0;
  for (const [a, b] of replacements) {
    if (src.includes(a)) {
      src = src.replace(a, b);
      hits++;
    }
  }
  // Fix default land for non-SEGMENTS: ensure build always emits proper segments
  if (!src.includes('def _tier_land_segments')) {
    const needle = '    areas_js = {}\n    for k, a in AREAS.items():';
    const inject = `    def _tier_land_segments(tier_land, has_bf=False):
        lo, hi = tier_land
        def s(a0, a1):
            return {"usd_per_are": [a0, a1],
                    "idr_per_are": [int(round(a0*IDR_PER_USD, -6)), int(round(a1*IDR_PER_USD, -6))]}
        segs = {"inland": s(int(round(lo*0.6)), int(round(hi*0.6))),
                "near_coast": s(lo, hi)}
        per = [lo, hi]
        if has_bf:
            segs["beachfront"] = s(int(round(lo*2.6)), int(round(hi*2.6)))
            per = [int(round(lo*2.6)), int(round(hi*2.6))]
        return {"per_are_usd": per, "segments": segs, "has_beachfront": has_bf,
                "notes": "Tier-derived screening band. Verify title (adat/customary) and zone before offer."}

    areas_js = {}
    for k, a in AREAS.items():
`;
    if (src.includes(needle)) {
      src = src.replace(needle, inject);
      hits++;
      // replace bare per_are_usd default
      src = src.replace(
        '        land = SEGMENTS.get(k, {"per_are_usd": list(t["land"])})',
        '        land = SEGMENTS.get(k) or _tier_land_segments(list(t["land"]), has_bf=False)'
      );
      hits++;
    }
  }
  fs.writeFileSync(file, src);
  console.log('sumba_content.py source patches', hits);
}

// Sumbawa source notes for rebuild durability
function patchSumbawaSource() {
  const file = path.join(ROOT, 'sumbawa-map', 'build', 'data', 'areas_content.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  let n = 0;
  for (const [id, meta] of Object.entries(SUMBAWA)) {
    if (!data[id]) continue;
    if (!data[id].pricing) data[id].pricing = {};
    if (meta.notes) {
      data[id].pricing.notes = meta.notes;
      n++;
    }
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log('areas_content.json notes updated', n);
}

patchSumbawa();
patchSumba();
patchSumbaSource();
patchSumbawaSource();

// atlas cover chips for sumbawa/sumba land if easy
const atlas = path.join(ROOT, 'index.html');
let A = fs.readFileSync(atlas, 'utf8');
if (!A.includes('sheet=sumbawa&mode=land')) {
  A = A.replace(
    "llc.innerHTML='<span class=\"dot\">◆</span> Lombok land';\nchipbar.appendChild(llc);",
    "llc.innerHTML='<span class=\"dot\">◆</span> Lombok land';\nchipbar.appendChild(llc);\nconst slc = document.createElement('a');\nslc.className='chip zone'; slc.href='view.html?sheet=sumbawa&mode=land';\nslc.innerHTML='<span class=\"dot\">◆</span> Sumbawa land';\nchipbar.appendChild(slc);\nconst sulc = document.createElement('a');\nsulc.className='chip zone'; sulc.href='view.html?sheet=sumba&mode=land';\nsulc.innerHTML='<span class=\"dot\">◆</span> Sumba land';\nchipbar.appendChild(sulc);"
  );
  // blurbs
  A = A.replace(
    "blurb:'Forty-one places along the long, dry volcanic arc east of Lombok.'",
    "blurb:'Forty-one places on the long volcanic arc — west surf coast land notes deepening (Maluk–Sekongkang–Lakey).'"
  );
  A = A.replace(
    "blurb:'Forty-four places on the far southern island of ikat weaving and open savannah.'",
    "blurb:'Forty-four places — SW coast comps and adat tenure notes; land bands repaired for screening.'"
  );
  fs.writeFileSync(atlas, A);
  console.log('Atlas cover updated with Sumbawa/Sumba land chips');
} else {
  console.log('Atlas already has sumbawa land chip');
}

console.log('DONE');
