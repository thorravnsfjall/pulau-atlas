/**
 * Deepen remaining short Bali core corridor land notes with comps-style detail.
 */
import fs from 'fs';

const PATH = 'pulau-bali/index.html';

const NOTES = {
  ungasan: {
    notes:
      'Screening 2026-08: Bukit ridge freehold with wide Indian Ocean views; lots run larger than cliff-edge Bingin/Padang strips. Golf and gated luxury residential gravity (New Kuta / Pecatu) underwrite demand. Near-coast/view pads screen well above interior Pecatu agri. Diligence: water supply, road grade, and cliff-side geology on lower terraces.',
    access: '40 min to airport · Bukit ridge roads',
    water_type: 'Cliff coves / ridge views',
  },
  ubud_central: {
    notes:
      'Screening 2026-08: Monkey Forest edge and central Ubud hospitality land — values track access, noise, and tourist footfall, not beach. Rice-view freehold north/west of centre still sought for villas; pure town lots are commercial/hospitality. Confirm non-sawah status and temple setbacks. Airport runs 60–90 min traffic-dependent.',
    access: '70 min to airport · central Ubud lanes',
    water_type: 'Inland · rice / river valleys nearby',
  },
  kerobokan: {
    notes:
      'Screening 2026-08: Petitenget fringe still tourism-grade; deep inner Kerobokan residential softens fast. Better freehold stock than pure lease-heavy beach towns. Good long-stay / family villa product between Seminyak and Canggu. Check seasonal drainage (wet-season flooding in low pockets) and road width for construction access.',
    access: '30 min to airport · Petitenget–Kerobokan grid',
    water_type: 'Inland tourism residential · not beachfront',
  },
  jimbaran: {
    notes:
      'Screening 2026-08: two markets — bay-row seafood/tourism strip vs hill villas with airport-adjacent views. Airport adjacency (20 min) is the structural tailwind for both hospitality and long-stay. View freehold on the hill can outpace flat inland residential. Confirm setback from bay and flight-path noise on some pads.',
    access: '20 min to airport · bay + hill roads',
    water_type: 'Calm Jimbaran bay',
  },
  tegallalang: {
    notes:
      'Screening 2026-08: terrace tourism belt — land prices follow Instagram density and day-trip coach traffic more than rental yield. Productive agricultural conversion is restricted; buy only parcels already tourism-legal or long-converted. View pads command premiums; pure sawah should be priced as farmland forever.',
    access: '85 min to airport · north of Ubud',
    water_type: 'Rice terraces · no beach',
  },
  kuta: {
    notes:
      'Screening 2026-08: legacy tourism core — beachfront and Sunset Road still liquid; inland blocks less so. Redevelopment of tired hotels and lease structure drive more deals than greenfield. Subway/tunnel optionality is a long kicker, not a 2026 cash-flow thesis. Night economy and flood pockets are neighbour risks.',
    access: '15 min to airport · densest south grid',
    water_type: 'Surf + swim · busy beach',
  },
  suluban: {
    notes:
      'Screening 2026-08: Uluwatu temple approach + cave beach tourism. Land values track temple-road traffic and cliff scarcity more than pure residential amenity. Strict cultural setbacks near pura; cliff geology and access stairs dominate diligence. Thin inventory — relationship market at the top of band.',
    access: '45 min to airport · Uluwatu temple road',
    water_type: 'Cliff surf · cave beach',
  },
  sangeh: {
    notes:
      'Screening 2026-08: further inland than Mengwi, still green monkey-forest day-trip gravity. Typical main-road villa plot offers ~IDR 150–250M/are on 2026-01 inland listings (working ~200M mean). Working agricultural conversion; not a beach product. Quiet long-stay / wellness fringe thesis.',
    access: '60 min to airport · Mengwi–Sangeh corridor',
    water_type: 'Inland forest / agri',
  },
  sanur: {
    notes:
      'Screening 2026-08: medical SEZ tailwind (hospital + cancer centre) plus calm bay walkability. Beachside lanes hold strong for long-stay and medical tourism adjacency; inland residential is a different, softer product. More family/expat than Canggu party yield. Confirm coastal setback on beach-row leases.',
    access: '35 min to airport · east Denpasar bay',
    water_type: 'Calm bay · cycle path',
  },
  nusadua: {
    notes:
      'Screening 2026-08: ITDC / enclave dynamics — structured tourism zone, higher compliance, more institutional buyers. Scarcity + infrastructure, not a bargain market. Lease expiry and enclave rules dominate diligence more than open-market freehold comps. Resort-grade waterfront is thin inventory.',
    access: '30 min to airport · ITDC enclave roads',
    water_type: 'Swim / reef lagoons',
  },
  tuban: {
    notes:
      'Screening 2026-08: airport district, pink/mixed commercial zoning. Working mean ~IDR 800M/are for airport-proximate tourism/commercial land (2026-01 commercial listings). Utility and logistics product more than lifestyle beach. Flight noise and setback from airport ops are real constraints.',
    access: '8 min to airport · Tuban commercial strip',
    water_type: 'Calm bay fringe · airport adjacency',
  },
  seminyak: {
    notes:
      'Screening 2026-08: Oberoi / beachside lanes remain lifestyle prime. Land scarce and fragmented; stickier downside than Canggu’s faster cycle. Commercial-capable plots (restaurant/retail frontage) trade above pure villa pads. Lease stacks and neighbour height risk are diligence staples.',
    access: '25 min to airport · Seminyak beach grid',
    water_type: 'Surf + swim · lifestyle beach',
  },
  legian: {
    notes:
      'Screening 2026-08: Double Six / main-road belt — tourism commercial first, villa second. Land values track footfall and night economy more than pure ocean frontage. Redevelopment of older stock common; neighbour noise and lease structure matter. Cheaper entry than Seminyak beachside for commercial-capable lots.',
    access: '20 min to airport · Legian main strip',
    water_type: 'Surf + swim · night economy',
  },
  berawa: {
    notes:
      'Screening 2026-08: beach-club belt prices like Canggu fringe. Walk-to-club access holds premium; inner grid restaurant/villa lots trade below beachside. High STR density — noise covenants and access roads matter. Schools + clubs driver supports family long-stay as well as party yield.',
    access: '40 min to airport · Berawa beach road',
    water_type: 'Surf · beach clubs',
  },
  umalas: {
    notes:
      'Screening 2026-08: Bumbak / Umalas II / Dukuh Indah — quieter yield than Canggu beach, stronger long-stay and family product. Not beachfront; value is access + school/restaurant cluster. Typical 5–12 are villa lots. Freehold more available than pure beach towns; drainage on low pads still a wet-season check.',
    access: '30 min to airport · Umalas inland grid',
    water_type: 'Inland villa belt · no beach',
  },
  bingin: {
    notes:
      'Screening 2026-08: west Bukit cliff row — cliff-front is a thin inventory market. Setbacks and geology dominate; premium is view + privacy, not walkability. Rebuild-after-failure stories make engineering surveys non-optional. Access stairs and parking can kill otherwise “prime” pads.',
    access: '40 min to airport · west Bukit cliff access',
    water_type: 'Cliff surf · private coves',
  },
  nyangnyang: {
    notes:
      'Screening 2026-08: southern tip cliff (Nyang Nyang). Mostly cliff/coast land — “inland” here is interior Pecatu. Development still boutique; screens lower than Bingin/Padang Padang. 2026-01 Nyang Nyang + Pecatu listings support early-cycle cliff thesis. Access tracks and water logistics are first-class costs.',
    access: '50 min to airport · south Pecatu tracks',
    water_type: 'Cliff surf · remote south tip',
  },
  pererenan: {
    notes:
      'Screening 2026-08: beachside almost Canggu-core; freehold beachside often IDR 1.5–2.5B/are on small plots. North-side / rice-view still ~half. Lease rates confirm the ~2× beach vs inland split. Verify access roads, flood pockets, and remaining lease term. Prime momentum corridor westward of Canggu proper.',
    access: '50 min to airport · Pererenan beach / rice lanes',
    water_type: 'Surf · beachside + rice view',
  },
};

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

let html = fs.readFileSync(PATH, 'utf8');
const { obj: pricing, start, end } = parseConstObj(html, 'PRICING');
let updated = 0;
for (const [k, meta] of Object.entries(NOTES)) {
  const a = pricing.areas[k];
  if (!a?.land) {
    console.warn('missing', k);
    continue;
  }
  a.land.notes = meta.notes;
  if (meta.access) a.land.access = meta.access;
  if (meta.water_type) a.land.water_type = meta.water_type;
  updated++;
}
html = html.slice(0, start) + JSON.stringify(pricing) + html.slice(end + 1);
fs.writeFileSync(PATH, html);

let thin = 0,
  min = 9999,
  under200 = 0;
for (const a of Object.values(pricing.areas)) {
  const n = (a.land?.notes || '').length;
  if (n < 140) thin++;
  if (n < 200) under200++;
  if (n < min) min = n;
}
console.log({ updated, thin, under200, minNote: min, sample: pricing.areas.seminyak.land.notes.slice(0, 90) });
