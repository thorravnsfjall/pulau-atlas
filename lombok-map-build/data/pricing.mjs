// pricing.mjs — Lombok tier tables (USD) + per-area config. All figures are
// research placeholders (verified:false) pending the improvement loop.
export const TIERS = {
  S: { label: 'Premium',      occupancy: 70, n2: [140, 380], v2: [180000, 450000], land: [25000, 70000] },
  A: { label: 'High',         occupancy: 62, n2: [90, 240],  v2: [140000, 320000], land: [12000, 30000] },
  B: { label: 'Mid',          occupancy: 55, n2: [60, 150],  v2: [90000, 220000],  land: [6000, 15000] },
  C: { label: 'Value',        occupancy: 48, n2: [40, 100],  v2: [60000, 150000],  land: [2500, 8000] },
  D: { label: 'Rural',        occupancy: 40, n2: [25, 65],   v2: [35000, 90000],   land: [1000, 4000] },
  E: { label: 'Agricultural', occupancy: 34, n2: [18, 45],   v2: [25000, 60000],   land: [400, 1800] },
};
export const BR_FACTORS = { '1br': 0.62, '2br': 1.0, '3br': 1.7, '4br+': 2.6 };
export const MONTHLY_NIGHTS = 22;
export const IDR_PER_USD = 16500;
export const BEACHFRONT = new Set(['senggigi','mangsit','batulayar','sire','medana','gili_trawangan','gili_meno','gili_air','gili_gede','sekotong','torok','are_guling','selong_belanak','mawun','kuta_lombok','tanjung_aan','gerupuk','ekas','pink_beach','awang','sambelia','tanjung_ringgit','obel_obel']);
export const FACTORS = { kuta_lombok: 1.15, gili_trawangan: 1.2, senggigi: 0.9, sire: 1.1, tanjung_aan: 1.1, selong_belanak: 1.05, ekas: 0.9, pemenang: 0.9 };
// Per-area LIVE-VERIFIED overrides (research loop). n2/v2 = 2br nightly / 2br villa-sale
// base ranges USD (BR_FACTORS derive the rest); land = per-are near-coast base USD
// (segments derive via standard 0.6x / 2.6x). FACTORS are NOT applied on top.
// verified = 'YYYY-MM' date string (truthy -> UI badge shows it).
export const OVERRIDES = {
  kuta_lombok: {
    n2: [65, 230], v2: [150000, 400000], land: [15000, 50000], occupancy: 65,
    verified: '2026-07',
    note: 'Live-market verified 2026-07: prime-zone land USD 215–500/m² (SEZ core 185–490/m²; entry plots from IDR 250M/are); 2BR managed villas USD 150–400k, prime 3BR to ~550k+; pool villas ~USD 97–200/night mid-range, luxury 400+. Long-stay local contracts (IDR 10–30M/mo) sit below the managed band. Mandalika SEZ core — land inside the bypass repricing fast.',
  },
  // Land-calibrated 2026-08 (comps loop). land = near-coast USD/are; beachfront derives ×2.6.
  gili_trawangan: {
    land: [12000, 26000],
    verified: '2026-08',
    note: 'Screening 2026-08: freehold asks near-beach ~USD 10–17k/are (listing comps), prime strip higher; little freehold trades — foreigners mostly 25–30 yr leasehold at a fraction of freehold lump sums. Beachfront scarcity drives the top of band. No cars — logistics premium on build cost.',
  },
  gili_air: {
    land: [9000, 18000],
    verified: '2026-08',
    note: 'Screening 2026-08: softer than Trawangan; freehold near-beach often ~USD 9–17k/are on recent asks, inland lower. Leasehold is the foreign default. Harbour / east-coast strips price above west. Dive + long-stay demand, thinner nightlife premium than Gili T.',
  },
  gili_meno: {
    land: [6000, 14000],
    verified: '2026-08',
    note: 'Screening 2026-08: quiet middle Gili — land below Air/Trawangan. Freehold thin; leasehold dominates. Conservation / low-rise character caps density. Patient lifestyle capital, not flip volume.',
  },
  selong_belanak: {
    land: [9000, 22000],
    verified: '2026-08',
    note: 'Screening 2026-08: south-coast comps ~IDR 1.5–3.5M/m² near-coast (~USD 9–21k/are); beachfront and view pads step up. White-sand family bay + gentle lefts. Villa inventory USD ~130–250k for managed 2BR band. Strong 2022–25 appreciation; still below Kuta/Mandalika core.',
  },
  senggigi: {
    // Near-coast screening (live sheet); ≈ FACTORS 0.9 × tier A — keep explicit so
    // verified-only overrides do not drop the factor and re-inflate the band.
    land: [11000, 27000],
    verified: '2026-08',
    note: 'Screening 2026-08: west-coast incumbent strip — hotels, F&B, sunset frontage. Post-2018 quake discount still shows in some rebuild pockets vs view quality. Beachfront scarce and sticky; inland/main-road lots much cheaper. Lower growth than south SEZ but deeper tourism stack and easier ops.',
  },
  sekotong: {
    verified: '2026-08',
    note: 'Screening 2026-08: SW entry coast — land still a fraction of Kuta/Senggigi. Flat parcels ~500 m from beach with road + power appear often; Hak Milik in local names common, foreigners via leasehold or PT PMA/HGB. Gili Nanggu/Gede day-trip cluster is the tourism hook. Early infrastructure — water & access diligence required.',
  },
  praya: {
    verified: '2026-08',
    note: 'Central capital + Lombok International Airport on the edge; Kuta bypass runs south. Airport-adjacent services, logistics, and residential are the product — 15 minutes from Mandalika demand without paying SEZ sand prices. Strong structural location, mixed title quality on fringe parcels.',
  },
};
export const AREA_NOTES = {
  "kuta_lombok": "Live-market verified 2026-07: prime-zone land USD 215–500/m² (SEZ core 185–490/m²; entry plots from IDR 250M/are); 2BR managed villas USD 150–400k, prime 3BR to ~550k+; pool villas ~USD 97–200/night mid-range, luxury 400+. Long-stay local contracts (IDR 10–30M/mo) sit below the managed band. Mandalika SEZ core — land inside the bypass repricing fast.",
  "tanjung_aan": "SEZ-perimeter white-sand headland next to Kuta. Tracks Mandalika demand with a slight discount to core bypass lots. Cliff/bay view pads price above flat inland.",
  "gerupuk": "Screening 2026-08: Gerupuk surf bay east of Kuta — right-hand reef, fishing village still present. Land cheaper than Kuta village core; boat access to the peak and village road are diligence items. Surf tourism real; infrastructure uneven. Good yield-adjacent thesis if you accept village-process title work.",
  "mawun": "Screening 2026-08: Mawun crescent bay west of Belanak — quieter white sand. View hills above the bay trade above flat inland; F&B stack thinner than Belanak/Kuta. South-coast lifestyle product with room; confirm hill-road and setback. Strong picnic/day-trip traffic supports selective villa pads.",
  "are_guling": "Screening 2026-08: Are Guling — between Kuta Lombok and Belanak. Elevated ocean-view pads and surf access without Kuta village density; ~10 min to Kuta amenities. Early boutique corridor thesis. Confirm whether parcel is view hill or flat agri sold as “near coast.”",
  "torok": "Screening 2026-08: Torok — two bays from Belanak, early premium cove. Large ocean-view parcels; resort-pipeline chatter (Samara-class and peers) is the catalyst narrative. Pre-crowding entry with thin comps — underwrite access and power first. Higher appreciation screen than pure agri south, higher execution risk than Belanak.",
  "senggigi": "Screening 2026-08: west-coast incumbent strip — hotels, F&B, sunset frontage. Post-2018 quake discount still shows in some rebuild pockets vs view quality. Beachfront scarce and sticky; inland/main-road lots much cheaper. Lower growth than south SEZ but deeper tourism stack and easier ops.",
  "mangsit": "Screening 2026-08: north of Senggigi toward Bangsal — calmer water, thinner F&B stack, land still below Senggigi beachfront. Soft tailwind from Gili ferry catchment (Pemenang/Bangsal). Near-coast villa pads for long-stay and quiet west-coast ops; confirm setback and hill-road grade. Not a party-strip thesis.",
  "batulayar": "Screening 2026-08: Batu Layar — Senggigi–Mangsit shoulder. Mixed hillside and coast; lifestyle west coast without full Senggigi beachfront pricing. Road grade, drainage, and cliff/setback diligence matter more than headline are price. Good middle for operators who want west-coast brand with room to build.",
  "gili_trawangan": "Screening 2026-08: freehold asks near-beach ~USD 10–17k/are (listing comps), prime strip higher; little freehold trades — foreigners mostly 25–30 yr leasehold at a fraction of freehold lump sums. Beachfront scarcity drives the top of band. No cars — logistics premium on build cost.",
  "gili_air": "Screening 2026-08: softer than Trawangan; freehold near-beach often ~USD 9–17k/are on recent asks, inland lower. Leasehold is the foreign default. Harbour / east-coast strips price above west. Dive + long-stay demand, thinner nightlife premium than Gili T.",
  "gili_meno": "Screening 2026-08: quiet middle Gili — land below Air/Trawangan. Freehold thin; leasehold dominates. Conservation / low-rise character caps density. Patient lifestyle capital, not flip volume.",
  "gili_gede": "Screening 2026-08: Gili Gede (SW off Sekotong) — larger island, thinner market than Gili T/Air/Meno. Boat logistics dominate build cost; no car grid, cart/boat materials. Early boutique/villa plays; comps thin. Lease/adat structures common; freehold via nominee fragile. Price freer than Gilis main three only if you accept liquidity risk.",
  "sekotong": "Screening 2026-08: SW entry coast — land still a fraction of Kuta/Senggigi. Flat parcels ~500 m from beach with road + power appear often; Hak Milik in local names common, foreigners via leasehold or PT PMA/HGB. Gili Nanggu/Gede day-trip cluster is the tourism hook. Early infrastructure — water & access diligence required.",
  "bangko_bangko": "Screening 2026-08: Bangko-Bangko / Desert Point approach — remote SW Lombok. Land is agricultural/coastal cheap; access road, dry season, and swell seasonality dominate the thesis. World-class left is the demand story; services stack is almost zero. Patient capital / surf-camp only — not liquid STR.",
  "sire": "North luxury pocket (Sire beach / Tanjung). Calm water, resort-grade strip. Freehold scarce on the sand; leasehold and branded residences common. Premium lifestyle, not SEZ growth math.",
  "medana": "Screening 2026-08: Medana — Sire/Tanjung belt neighbour. Bay and headland mix; tracks Sire beachfront at a discount off absolute waterfront. Quieter north Lombok lifestyle product; golf/resort adjacency in the wider belt. Confirm mangrove/setback and road to Tanjung services.",
  "pemenang": "Screening 2026-08: Pemenang / Bangsal — harbour gateway to the Gilis. Commercial and harbour plots behave differently from pure villa land; ferry footfall is the demand engine. Near-harbour pads can price above quiet north villages; pure beach villa math understates logistics value. Confirm public pier easements.",
  "pink_beach": "Screening 2026-08: SE pink-sand day-trip coast (Tangsi area). Thin resident market; land early and access-constrained. Tourism is coaches and Instagram stops, not dense STR. Approach road and zoning/public beach rights first; do not price as Kuta white-sand product.",
  "ekas": "Screening 2026-08: Ekas SE surf point — right-hand reef, remote. Land early; swell access and village infrastructure set the pace more than comps. Cheaper than Kuta/Mandalika corridor; liquidity thin. Surf-camp / boutique only; confirm power, water, and wet-season road.",
  "awang": "Screening 2026-08: Awang south-central bay east of Gerupuk. Quieter alternative to Kuta village pricing; confirm road and power before treating as ready-to-build. Early south-coast land with thin comps; fishing + light surf tourism. Patient capital, not flip liquidity.",
  "lembar": "Screening 2026-08: Bali ferry port town (Lembar) — commercial/logistics spine more than lifestyle beach. Approach-road and warehouse/staging land trade on truck traffic; beach premium is secondary. Early/cheap per-are vs tourist south; underwrite as port economy, not STR yield.",
  "mataram_city": "Screening 2026-08: Mataram admin capital — urban residential/commercial bands, not villa-coast math. Freehold local market deeper than tourist coasts; foreigners still structure via PT PMA/lease for clean ops. Useful services base for island-wide portfolios; do not apply Senggigi or Kuta Lombok multipliers to town lots.",
  "tetebatu": "Screening 2026-08: Tetebatu east foothills under Rinjani — rice-terrace tourism, cool climate, monkey forest day-trips. Land is village/agricultural conversion, not beach bands. Homestay and quiet lodge thesis; freehold village process common. Screen as lifestyle foothills, not Kuta Lombok economics.",
  "senaru": "Screening 2026-08: Senaru — Rinjani north gateway. Trekking economy (waterfall + summit trailheads); land cheap vs coast, demand seasonal around dry-season climbs. Homestay/lodge conversion on village land; freehold local, foreigners lease/PMA. Not a beach product — underwrite occupancy as trek season, not year-round STR.",
  "sembalun": "Screening 2026-08: Sembalun highland crater valley — cool air, garlic farms, alternate Rinjani trailhead. Agricultural + thin homestay thesis. Land is farm-priced with scenic uplift on view pads; not coastal multipliers. Wet-season access and cold nights shape the product. Relationship village land.",
  "ampenan": "Old harbour quarter — Dutch warehouses, Arab/Chinese kampungs, black-sand esplanade. Urban residential/commercial bands, not villa-coast math. Heritage fabric + flood/setback diligence on the waterfront strip. Local freehold market deeper than tourist coasts.",
  "cakranegara": "Balinese royal-grid quarter of Mataram (Taman Mayura, Meru temples). Dense residential/shophouse demand from local middle class — services and culture, not STR beach yield. Plot sizes small; assembly risk on larger plays.",
  "gunungsari": "Bamboo-craft villages climbing toward Pusuk pass. Agri + workshop land; the monkey-forest road is a north-coast shortcut, not a beach premium. Conversion plots near the main road trade above pure paddy.",
  "lingsar": "Pura Lingsar dual-faith spring temple anchors day-trip demand. Village and orchard land — cultural tourism fringe, not a villa strip. Sacred-spring buffers matter more than beach setbacks.",
  "narmada": "1727 water-palace gardens still pull domestic tourism. Surrounding land is town-fringe residential and agri — garden gravity, not coastal pricing. Homestay/cafe conversions near the park edge are the micro-theme.",
  "suranadi": "Holy-eel temple + residual lowland forest reserve. Cooler air than the coast; land is village/orchard with conservation sensitivity. Thin foreign buyer set — lifestyle and cultural, not yield.",
  "banyumulek": "Major pottery village shipping clay goods island-wide and to Bali. Workshop and residential lanes — industrial-craft pricing, not beachfront. Useful ops base; not a land-appreciation story.",
  "tanjung": "North Lombok regency seat and Sunday-market hub (cattle, cocoa, coconut). Services backbone for Sire/Medana luxury strip — town residential/commercial bands, not sand-front premiums. Buy services adjacency, not “beach” labels inland.",
  "gangga": "Cocoa and waterfall district between coast road and caldera rim (Tiu Pupus, Kerta Gangga). Cooler foothill land — agri + thin eco-homestay demand. Access and water are diligence items; not a liquid villa market.",
  "bayan": "Wetu Telu heartland and Bayan Beleq mosque — adat law still shapes land deals. Cultural sensitivity high; not a speculative beach product. Rinjani-north gateway villages trade on agriculture and pilgrimage more than STR.",
  "sapit": "Terrace-and-tobacco village on Rinjani’s east shoulder with Sumbawa views. One viewpoint + thin homestays — agricultural pricing with a scenic premium on ridge pads only. Frontier appreciation thesis, low liquidity.",
  "obel_obel": "Remote NE desa on the coast road — large land area, low density, full day’s drive from Mataram logic. Early coastal/agri pricing; infrastructure thin. Patient capital only; water and access dominate underwriting.",
  "sambelia": "NE dive coast facing Gili Lawang & Gili Sulat (uninhabited reef). Mangrove channels and empty-island day-trips are the hook. Land still early vs south Mandalika; boat logistics and mangrove rules matter. Screening band is coastal entry, not Kuta comps.",
  "labuan_lombok": "East ferry port to Sumbawa — fish, cattle, transit. Trade-town commercial and residential bands; hooked spit shelters the harbour. Logistics thesis, not lifestyle beachfront.",
  "pringgabaya": "Dry east-coast market town — tobacco barns, corn depots, big weekly market. Working agricultural pricing; almost no foreign villa stack. Buy only for local commerce or land-bank patience.",
  "kotaraja": "400-year royal-era village — gateway on the road up to Tetebatu. Craft and residential lanes; foothill tourism spillover is modest. Not beach math — rice-terrace approach land.",
  "masbagik": "Lively east commercial town — Penakak pottery, large morning market, shophouse strip growing. Local trade momentum; foreign lifestyle demand thin. Urban-fringe bands.",
  "selong": "East Lombok capital — colonial grid, offices, schools, civil-service housing. Administrative demand underwrites residential more than tourism. Different product from Selong Belanak (south beach).",
  "keruak": "SE working junction — roads fork to Tanjung Luar harbour, Jerowaru bays, Pink Beach approaches. Market-town land; buy staging logistics, not sand. Thin foreign inventory.",
  "jerowaru": "Dry SE district that “owns” Ekas Bay, pink beaches, Ringgit cliffs — villages still early. Speculative coastal land-banking more than operating STR today. Water scarcity and access are underwriting gates.",
  "tanjung_ringgit": "Far SE limestone cape — white cliffs, end-of-island drama, ~2.5 h from Mataram. Ultra-thin comps; cliff stability, access track, and water dominate. Lifestyle/scarcity thesis, not yield.",
  "praya": "Central capital + Lombok International Airport on the edge; Kuta bypass runs south. Airport-adjacent services, logistics, and residential are the product — 15 minutes from Mandalika demand without paying SEZ sand prices. Strong structural location, mixed title quality on fringe parcels.",
  "kopang": "Mid-island junction where Mataram–Selong road splits toward southern Rinjani villages. Rice barns and tobacco — working plain pricing. Transit utility, not tourism premium.",
  "bonjeruk": "Dutch-era village turned slow-food/cacao garden stop (1933 heritage gates). Domestic F&B tourism fringe — charming, thin foreign land market. Village residential and garden plots.",
  "benang_stokel": "Trailhead hamlet for twin falls (Stokel threads + Kelambu curtain) on Rinjani’s south slope. Day-trip parking/warung land only — agricultural base pricing. Not a villa corridor.",
  "bilebante": "Ex-sand-mining village reinvented as model green tourism village (cycling lanes since ~2016). Central-plain agri with a thin domestic eco-tourism premium on well-presented plots. Early and local.",
  "selong_belanak": "Screening 2026-08: south-coast comps ~IDR 1.5–3.5M/m² near-coast (~USD 9–21k/are); beachfront and view pads step up. White-sand family bay + gentle lefts. Villa inventory USD ~130–250k for managed 2BR band. Strong 2022–25 appreciation; still below Kuta/Mandalika core."
};

// Land-panel enrichment consumed by patch.mjs / assemble.mjs (tenure, invest, access…)
export const LAND_META = {
  "senggigi": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "Established west coast",
      "years_to_2x": 10.3
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Mature tourism strip · setback from high-water line",
    "access": "45–60 min to AMI / Mataram corridor",
    "water_type": "Sunset beach · swim",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "mangsit": {
    "invest": {
      "land_appr_pct": 8,
      "driver": "Quiet west north of Senggigi",
      "years_to_2x": 9
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "West-coast tourism/residential · coastal setback · confirm hill-cut road rights",
    "access": "West coast road · 20–40 min north of Senggigi · Bangsal ferry catchment",
    "water_type": "Calmer west bay · thinner night economy",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "batulayar": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "West belt shoulder",
      "years_to_2x": 10.3
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Mixed hillside tourism · setback + slope stability",
    "access": "West coast belt between Senggigi and Mangsit",
    "water_type": "Hillside / partial coast views",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "ampenan": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Harbour urban grid",
      "years_to_2x": 12
    },
    "tenure": "Local freehold common · foreigners via PT PMA (HGB) or long lease",
    "zoning_note": "Urban / heritage harbour overlays · waterfront setback",
    "access": "Mataram west · ~30–45 min to AMI corridor",
    "water_type": "Black sand esplanade · harbour",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "mataram_city": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "Capital urban services",
      "years_to_2x": 10.3
    },
    "tenure": "Town freehold local deeper · foreigners via PT PMA/HGB or lease",
    "zoning_note": "Urban grid · commercial/residential · not tourism pink-coast thesis",
    "access": "Island capital · airport ~30–50 min depending on traffic",
    "water_type": "Urban inland · no beach product",
    "plot_are_typical": [
      3,
      10
    ],
    "buildable_pct": [
      50,
      70
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": true
  },
  "cakranegara": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Urban culture quarter",
      "years_to_2x": 12
    },
    "tenure": "Local freehold deeper · foreigners via PT PMA or lease",
    "zoning_note": "Urban residential / cultural precinct",
    "access": "East Mataram grid · airport ~40–55 min",
    "water_type": "— · inland city",
    "plot_are_typical": [
      3,
      10
    ],
    "buildable_pct": [
      50,
      70
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": true
  },
  "gunungsari": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Craft fringe agri",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / leasehold mix · verify agricultural conversion",
    "zoning_note": "Village / agri · confirm non-greenbelt before build",
    "access": "Mataram edge · Pusuk road to north coast",
    "water_type": "— · hills / craft villages",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "lingsar": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Temple day-trip fringe",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / customary respect near temple land",
    "zoning_note": "Cultural / village · temple buffer diligence",
    "access": "East of Mataram · day-trip roads",
    "water_type": "Spring / temple pools",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "narmada": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Garden tourism fringe",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold common · foreigners via PT PMA or lease",
    "zoning_note": "Town fringe / tourism garden buffers",
    "access": "East Mataram belt · highway access",
    "water_type": "Palace gardens · springs",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "suranadi": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Temple forest fringe",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold · leasehold for foreigners · reserve edges sensitive",
    "zoning_note": "Forest reserve adjacency · temple buffers",
    "access": "Hills east of Mataram",
    "water_type": "Spring pools · forest",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "banyumulek": {
    "invest": {
      "land_appr_pct": 4,
      "driver": "Craft village ops",
      "years_to_2x": 18
    },
    "tenure": "Local freehold / workshop titles · verify carefully",
    "zoning_note": "Village craft / residential",
    "access": "South-west of Mataram · craft road",
    "water_type": "— · pottery village",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "lembar": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Ferry port logistics",
      "years_to_2x": 14.4
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Port / commercial corridor · industrial vs residential diligence",
    "access": "SW ferry port to Bali · truck corridor",
    "water_type": "Harbour / ferry channel",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "sekotong": {
    "invest": {
      "land_appr_pct": 9,
      "driver": "Affordable SW coast",
      "years_to_2x": 8
    },
    "tenure": "Hak Milik local names common · foreigners via leasehold or PT PMA/HGB",
    "zoning_note": "Confirm yellow/pink tourism zone · utility maps thin",
    "access": "Via Lembar SW · last-km roads variable",
    "water_type": "Multi-bay · Gili day-trips",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "gili_gede": {
    "invest": {
      "land_appr_pct": 8,
      "driver": "SW Gili early boutique",
      "years_to_2x": 9
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Offshore island · coastal setback · thin infrastructure",
    "access": "Boat from Sekotong / SW Lombok · no car island logistics",
    "water_type": "SW Gili waters · quieter than Trawangan",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "bangko_bangko": {
    "invest": {
      "land_appr_pct": 4,
      "driver": "Desert Point access bet",
      "years_to_2x": 18
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Remote agri/coastal · early tourism · setback + water scarcity",
    "access": "Remote SW roads — condition varies · long from Mataram",
    "water_type": "Desert Point swell corridor",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "gili_trawangan": {
    "invest": {
      "land_appr_pct": 9,
      "driver": "Gili prime scarcity",
      "years_to_2x": 8
    },
    "tenure": "Leasehold 25–30 yr is the foreign norm · freehold scarce & local",
    "zoning_note": "Island tourism rules · no cars · height/density limits",
    "access": "Boat from Bangsal / Teluk Nare · 30–90 min",
    "water_type": "Reef · swim / dive",
    "plot_are_typical": [
      3,
      12
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "gili_meno": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "Quiet Gili",
      "years_to_2x": 10.3
    },
    "tenure": "Leasehold foreign norm · freehold scarce",
    "zoning_note": "Conservation-leaning island character · low density",
    "access": "Boat from Bangsal · 45–90 min",
    "water_type": "Reef · snorkel",
    "plot_are_typical": [
      3,
      12
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "gili_air": {
    "invest": {
      "land_appr_pct": 9,
      "driver": "Gili dive demand",
      "years_to_2x": 8
    },
    "tenure": "Leasehold 25–30 yr foreign norm · freehold scarce",
    "zoning_note": "Island tourism rules · low-rise character",
    "access": "Boat from Bangsal · 45–90 min",
    "water_type": "Reef · dive / swim",
    "plot_are_typical": [
      3,
      12
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "pemenang": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Gili ferry gateway",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Harbour commercial mix · public access easements",
    "access": "Bangsal public boats to Gilis · north coast road",
    "water_type": "Harbour / Gili ferry channel",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "medana": {
    "invest": {
      "land_appr_pct": 8,
      "driver": "North bay Sire discount",
      "years_to_2x": 9
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "North tourism/residential · setback · mangrove pockets",
    "access": "North bay belt · Tanjung services · ~1.5–2 h Mataram logic",
    "water_type": "Bay / headland · calm north water",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "sire": {
    "invest": {
      "land_appr_pct": 8,
      "driver": "North luxury strip",
      "years_to_2x": 9
    },
    "tenure": "Leasehold & branded structures common · freehold scarce on sand",
    "zoning_note": "Resort-grade tourism strip · coastal setback critical",
    "access": "North coast road · ~90 min Mataram",
    "water_type": "Calm · swim",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "tanjung": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "North services hub",
      "years_to_2x": 10.3
    },
    "tenure": "Local freehold deeper · foreigners via PT PMA or lease",
    "zoning_note": "Urban regency seat · mixed residential/commercial",
    "access": "North coast road · ~90 min Mataram · Gili ferry catchment nearby",
    "water_type": "— · inland county seat (coast nearby)",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "gangga": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Foothill eco fringe",
      "years_to_2x": 12
    },
    "tenure": "Local freehold / leasehold · village agreements common",
    "zoning_note": "Agri / eco-tourism fringe · slope buildability",
    "access": "North foothills · last-km roads variable",
    "water_type": "Waterfalls / irrigation",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "bayan": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Adat highland gateway",
      "years_to_2x": 14.4
    },
    "tenure": "Adat-influenced · local freehold · foreigners need careful structure + community consent",
    "zoning_note": "Cultural / village adat buffers",
    "access": "North Rinjani approach · long from Mataram",
    "water_type": "— · cultural highland fringe",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "senaru": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Rinjani north gateway",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Village / park-edge · trek tourism · agri conversion rules",
    "access": "North mountain road · Rinjani trailhead · long from airport",
    "water_type": "Mountain / waterfall · no beach",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "sembalun": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Highland crater agri + trek",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Agri highland · tourism overlay thin · village consent",
    "access": "East highland roads · Rinjani east trailhead",
    "water_type": "Highland valley · cool climate · no beach",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "sapit": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Highland viewpoint",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / leasehold · thin formal market",
    "zoning_note": "Agri highland · viewpoint buffers",
    "access": "East Rinjani shoulder · long road",
    "water_type": "Highland / terrace",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "obel_obel": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Remote NE coast",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / adat mix · leasehold for foreigners",
    "zoning_note": "Remote coast · confirm tourism vs agri designation",
    "access": "NE coast road · ~85 km+ from Mataram corridor",
    "water_type": "Remote NE coast",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "sambelia": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "NE dive coast early",
      "years_to_2x": 10.3
    },
    "tenure": "Leasehold common · freehold via PT PMA · village deals frequent",
    "zoning_note": "Coastal / mangrove sensitivity · tourism zone check",
    "access": "NE coast road · long from airport",
    "water_type": "Reef / mangrove · dive day-trips",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "labuan_lombok": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "East ferry port",
      "years_to_2x": 12
    },
    "tenure": "Local freehold / commercial lease mix",
    "zoning_note": "Port / commercial corridor",
    "access": "East highway terminus · ferry ramps",
    "water_type": "Harbour / sand spit",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "pringgabaya": {
    "invest": {
      "land_appr_pct": 4,
      "driver": "East agri market",
      "years_to_2x": 18
    },
    "tenure": "Local freehold dominant",
    "zoning_note": "Agri market town",
    "access": "East coast highway",
    "water_type": "— · dry east interior-coast",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "tetebatu": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Foothill terrace tourism",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Agri / tourism village · terrace conversion diligence",
    "access": "East foothill roads · ~1.5–2 h from Mataram logic",
    "water_type": "Rice terrace / foothill · no beach",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "kotaraja": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Tetebatu gateway village",
      "years_to_2x": 12
    },
    "tenure": "Local freehold / leasehold · village title diligence",
    "zoning_note": "Village / foothill tourism fringe",
    "access": "East foothills · Tetebatu approach",
    "water_type": "Rivers / terrace irrigation",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "masbagik": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "East commerce town",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / shophouse titles",
    "zoning_note": "Commercial town grid",
    "access": "East Lombok highway belt",
    "water_type": "— · market town",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "selong": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "East admin capital",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold deeper · foreigners via PT PMA or lease",
    "zoning_note": "Urban capital residential/commercial",
    "access": "East highway hub",
    "water_type": "— · inland capital (not Belanak beach)",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "keruak": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "SE road junction",
      "years_to_2x": 12
    },
    "tenure": "Local freehold / leasehold mix",
    "zoning_note": "Market junction · commercial fringe",
    "access": "SE road fork · long from LOP",
    "water_type": "— · junction (coast nearby)",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "jerowaru": {
    "invest": {
      "land_appr_pct": 8,
      "driver": "SE empty coast bank",
      "years_to_2x": 9
    },
    "tenure": "Leasehold common · freehold via PT PMA · village deals",
    "zoning_note": "Tourism coast emerging · confirm district plan",
    "access": "SE coast roads · variable condition",
    "water_type": "Bays / pink sand approaches",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "ekas": {
    "invest": {
      "land_appr_pct": 7,
      "driver": "SE remote surf point",
      "years_to_2x": 10.3
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Remote surf village · early tourism · setback",
    "access": "SE coast roads — long and variable · boat access to reef",
    "water_type": "Right-hand reef break · SE swell",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "pink_beach": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Pink sand day-trip",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Day-trip coast · public access · thin resident market",
    "access": "SE day-trip roads from Kuta/Jerowaru logic",
    "water_type": "Pink sand beach · day-trip",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "tanjung_ringgit": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Remote cliff scarcity",
      "years_to_2x": 12
    },
    "tenure": "Leasehold / village · freehold scarce on cliff edge",
    "zoning_note": "Cliff setback · remote tourism fringe",
    "access": "Long SE track · 4×4 logic in places",
    "water_type": "Limestone cliffs · Indian Ocean",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "torok": {
    "invest": {
      "land_appr_pct": 12,
      "driver": "Emerging premium cove",
      "years_to_2x": 6.1
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Emerging south cove · tourism overlay early · setback",
    "access": "South coast west of Belanak · access improving with corridor",
    "water_type": "Premium cove / ocean view",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "selong_belanak": {
    "invest": {
      "land_appr_pct": 13,
      "driver": "South surf corridor",
      "years_to_2x": 5.7
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Community-sensitive coast · confirm tourism zone & height limits",
    "access": "45–70 min to LOP · improving south roads",
    "water_type": "White sand · gentle beach break",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "mawun": {
    "invest": {
      "land_appr_pct": 11,
      "driver": "Quiet white-sand bay",
      "years_to_2x": 6.6
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "South tourism beach · setback · hill-view pads premium",
    "access": "South coast · short from Belanak · day-trip beach traffic",
    "water_type": "White-sand crescent bay",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "are_guling": {
    "invest": {
      "land_appr_pct": 12,
      "driver": "South view boutique belt",
      "years_to_2x": 6.1
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "South view belt · tourism early · setback on true coast",
    "access": "South belt between Kuta and Belanak · improving roads",
    "water_type": "Ocean-view / surf access nearby",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "kuta_lombok": {
    "invest": {
      "land_appr_pct": 14,
      "driver": "Mandalika SEZ",
      "years_to_2x": 5.3
    },
    "tenure": "Leasehold 25–30 yr common · freehold via PT PMA (HGB) for foreigners",
    "zoning_note": "SEZ + district tourism overlays · confirm ITDC / RDTR before offer",
    "access": "20–35 min to LOP · inside/near Mandalika bypass",
    "water_type": "Surf · Mandalika beaches",
    "plot_are_typical": [
      5,
      20
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "tanjung_aan": {
    "invest": {
      "land_appr_pct": 12,
      "driver": "SEZ perimeter",
      "years_to_2x": 6.1
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Tourism zone on SEZ edge · check coastal setback & cliff stability",
    "access": "25–40 min to LOP · Kuta village amenities nearby",
    "water_type": "White sand · swim / light surf",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "gerupuk": {
    "invest": {
      "land_appr_pct": 10,
      "driver": "Surf village east of Kuta",
      "years_to_2x": 7.3
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Surf village · tourism/fishing mix · setback",
    "access": "East of Kuta Lombok · village road + boat to reef",
    "water_type": "Right-hand reef · fishing bay",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "awang": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Quiet south bay early",
      "years_to_2x": 12
    },
    "tenure": "Leasehold common · freehold via PT PMA for foreigners",
    "zoning_note": "Early south bay · village infrastructure thin",
    "access": "South-central coast · longer from Kuta amenities",
    "water_type": "Bay / light surf",
    "plot_are_typical": [
      5,
      15
    ],
    "buildable_pct": [
      40,
      60
    ],
    "has_beachfront": true,
    "is_cliff": false,
    "is_urban": false
  },
  "praya": {
    "invest": {
      "land_appr_pct": 9,
      "driver": "Airport + bypass hub",
      "years_to_2x": 8
    },
    "tenure": "Local freehold common · foreigners via PT PMA/HGB or lease",
    "zoning_note": "Airport / urban / bypass corridor — confirm height & noise overlays",
    "access": "LOP airport edge · highway to Kuta & Mataram",
    "water_type": "— · central plain",
    "plot_are_typical": [
      3,
      10
    ],
    "buildable_pct": [
      50,
      70
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": true
  },
  "kopang": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Central road junction",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold / agri lease mix",
    "zoning_note": "Agri market junction",
    "access": "Central highway split",
    "water_type": "— · rice plain",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "bonjeruk": {
    "invest": {
      "land_appr_pct": 5,
      "driver": "Slow-food village fringe",
      "years_to_2x": 14.4
    },
    "tenure": "Local freehold · cooperative/village deals common",
    "zoning_note": "Heritage village / agri tourism",
    "access": "Central plain · day-trip from Praya/Mataram",
    "water_type": "— · garden village",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "benang_stokel": {
    "invest": {
      "land_appr_pct": 4,
      "driver": "Falls trailhead",
      "years_to_2x": 18
    },
    "tenure": "Local freehold / leasehold · thin market",
    "zoning_note": "Falls approach · forest edge sensitivity",
    "access": "South Rinjani slope roads · Aik Berik logic",
    "water_type": "Waterfalls / highland stream",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  },
  "bilebante": {
    "invest": {
      "land_appr_pct": 6,
      "driver": "Green village model",
      "years_to_2x": 12
    },
    "tenure": "Local freehold / village cooperative pathways",
    "zoning_note": "Green tourism village rules",
    "access": "Central plain · Praya catchment",
    "water_type": "— · green village plain",
    "plot_are_typical": [
      8,
      30
    ],
    "buildable_pct": [
      30,
      55
    ],
    "has_beachfront": false,
    "is_cliff": false,
    "is_urban": false
  }
};

