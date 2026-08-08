/**
 * Sumbawa product-aware land panel — injected by build/build.py over Bali template.
 * Source of truth extracted from live sumbawa-map/index.html.
 * Sets: WEST_SURF · LAKEY · MOYO · marine · south · east · port · urban · highland · farm · savanna.
 * Keep in sync with live; re-export after live land-panel edits.
 */

function renderLandPanel(d, key) {
  const p = PRICING.areas[key];
  if (!p) return renderDiscoverPanel(d);
  const l = p.land || {};
  const t = PRICING.tiers[p.tier] || {};
  const tierLabel = t.label || p.tier;
  const inv = p.invest || {};
  const snap = p.snapshot || {};

  // Product-type sets drive segment labels (comps language, not just inland/near/beach).
  const WEST_SURF = new Set(['maluk','sekongkang','jelenga','kertasari']);
  const LAKEY_BELT = new Set(['lakey','sili_maci']);
  const SOUTH_REMOTE = new Set(['lunyuk','wane']);
  const MOYO_RESERVE = new Set(['moyo']);
  const MARINE_PARK = new Set(['kenawa','rakit','satonda','sangeang','medang','bungin']);
  const URBAN_PRIME_AREAS = new Set(['sumbawa_besar','kota_bima','taliwang','dompu_town']);
  const PORT_FERRY = new Set(['poto_tano','sape','alas','benete','rhee_buer']);
  const EAST_COAST = new Set(['wera','kolo','labuhan_jambu','kilo','kalaki','lawata_amahami']);
  const HIGHLAND = new Set(['donggo','tepal','semongkat','pancasila','moyo_hulu','tambora']);
  const BAY_SANGGAR = new Set(['sanggar','calabai']);
  const FARM_INTERIOR = new Set(['empang','wawo']);
  const SAVANNA_FRINGE = new Set(['doro_ncanga']);
  const isWestSurf = WEST_SURF.has(key);
  const isLakey = LAKEY_BELT.has(key);
  const isSouth = SOUTH_REMOTE.has(key);
  const isMoyo = MOYO_RESERVE.has(key);
  const isMarine = MARINE_PARK.has(key);
  const isUrbanPrime = !!(l.is_urban) || URBAN_PRIME_AREAS.has(key);
  const isPort = PORT_FERRY.has(key);
  const isEast = EAST_COAST.has(key);
  const isHighland = HIGHLAND.has(key);
  const isBay = BAY_SANGGAR.has(key);
  const isFarm = FARM_INTERIOR.has(key);
  const isSavanna = SAVANNA_FRINGE.has(key);
  const isCoastal = !!l.has_beachfront || isWestSurf || isLakey || isSouth || isMoyo || isMarine || isEast || isBay;

  // --- segment labels (product-aware) ---
  let SEG_LABEL = { inland: 'Inland', near_coast: 'Near coast', beachfront: 'Beachfront' };
  let SEG_SUB = { inland: 'Village / interior · conversion risk', near_coast: 'Main road / partial view · ops-ready', beachfront: 'Prime waterfront strip · scarce' };
  let productKind = 'default';
  if (isWestSurf) {
    productKind = 'west';
    SEG_LABEL.near_coast = 'Surf-road corridor';
    SEG_SUB.near_coast = 'Maluk–Sekongkang villa grade · walk-to-break';
    SEG_LABEL.inland = 'Dry hill / mining fringe';
    SEG_SUB.inland = 'Secondary tracks · industrial adjacency risk';
    SEG_LABEL.beachfront = 'Bay / break front';
    SEG_SUB.beachfront = 'Supersuck–Yoyo class front · sparse freehold';
  } else if (isLakey) {
    productKind = 'lakey';
    SEG_LABEL.near_coast = "Hu'u / peak corridor";
    SEG_SUB.near_coast = 'Lakey Peak–Periscopes access · camp & villa';
    SEG_LABEL.inland = 'Village / savanna edge';
    SEG_SUB.inland = "Hu'u interior · conversion risk";
    SEG_LABEL.beachfront = 'Point / beachfront';
    SEG_SUB.beachfront = 'Absolute break-facing row · thin comps';
  } else if (isMoyo) {
    productKind = 'moyo';
    SEG_LABEL.near_coast = 'Resort / park fringe';
    SEG_SUB.near_coast = 'Dive & eco-lodge adjacency · scarce pads';
    SEG_LABEL.inland = 'Island interior';
    SEG_SUB.inland = 'Park / reserve buffer · non-tradeable pockets';
    SEG_LABEL.beachfront = 'Cove / dive front';
    SEG_SUB.beachfront = 'Absolute Flores Sea front · ultra-scarce';
  } else if (isMarine) {
    productKind = 'marine';
    SEG_LABEL.near_coast = 'Island / park access';
    SEG_SUB.near_coast = 'Day-trip / camp staging · not freehold market';
    SEG_LABEL.inland = 'Islet / crater interior';
    SEG_SUB.inland = 'Savanna or volcano core · screening only';
    SEG_LABEL.beachfront = 'Reef / snorkel edge';
    SEG_SUB.beachfront = 'Public / park fringe · non-tradeable thesis';
  } else if (isSouth) {
    productKind = 'south';
    SEG_LABEL.near_coast = 'South-coast road';
    SEG_SUB.near_coast = 'Early surf / dolphin coast · thin infrastructure';
    SEG_LABEL.inland = 'Remote interior';
    SEG_SUB.inland = 'Agri & secondary tracks';
    SEG_LABEL.beachfront = 'Ocean beachfront';
    SEG_SUB.beachfront = 'Indian Ocean white-sand / point · sparse comps';
  } else if (isEast) {
    productKind = 'east';
    SEG_LABEL.near_coast = 'East-coast road';
    SEG_SUB.near_coast = 'Bima–Wera fringe · early strip';
    SEG_LABEL.inland = 'Village back';
    SEG_SUB.inland = 'Inland of the coast road';
    SEG_LABEL.beachfront = 'Bay / beach edge';
    SEG_SUB.beachfront = 'Calm family bay or thin front · early market';
  } else if (isPort) {
    productKind = 'port';
    SEG_LABEL.near_coast = 'Port / ferry fringe';
    SEG_SUB.near_coast = 'Harbour staging · logistics adjacency';
    SEG_LABEL.inland = 'Town back lots';
    SEG_SUB.inland = 'Residential / service fringe';
    SEG_LABEL.beachfront = 'Harbour edge';
    SEG_SUB.beachfront = 'Waterfront industrial / ferry · not lifestyle beach';
  } else if (isUrbanPrime) {
    productKind = 'urban';
    SEG_LABEL.near_coast = 'Prime streets';
    SEG_SUB.near_coast = 'Capital / kabupaten core · street premium';
    SEG_LABEL.inland = 'Back blocks';
    SEG_SUB.inland = 'Side streets / quieter compounds';
    SEG_LABEL.beachfront = 'Waterfront strip';
    SEG_SUB.beachfront = 'Bay esplanade when present · not classic beach';
  } else if (isHighland) {
    productKind = 'highland';
    SEG_LABEL.near_coast = 'View ridge / trailhead';
    SEG_SUB.near_coast = 'Road-front overlook · cool climate';
    SEG_LABEL.inland = 'Highland interior';
    SEG_SUB.inland = 'Coffee / farm / park-edge lots';
    SEG_LABEL.beachfront = 'Crater / viewpoint prime';
    SEG_SUB.beachfront = 'Absolute view edge when present';
  } else if (isBay) {
    productKind = 'bay';
    SEG_LABEL.near_coast = 'Bay-road fringe';
    SEG_SUB.near_coast = 'Teluk Sanggar corridor · Tambora approach';
    SEG_LABEL.inland = 'Village interior';
    SEG_SUB.inland = 'Agri & secondary access';
    SEG_LABEL.beachfront = 'Bay front';
    SEG_SUB.beachfront = 'Calm bay edge · thin comps';
  } else if (isFarm) {
    productKind = 'farm';
    SEG_LABEL.near_coast = 'Road / market fringe';
    SEG_SUB.near_coast = 'Farm-town access · agri logistics';
    SEG_LABEL.inland = 'Farm interior';
    SEG_SUB.inland = 'Paddy / dry-field conversion risk';
    SEG_LABEL.beachfront = 'Premium edge';
    SEG_SUB.beachfront = 'Rare view / water edge when present';
  } else if (isSavanna) {
    productKind = 'savanna';
    SEG_LABEL.near_coast = 'Savanna / bay approach';
    SEG_SUB.near_coast = 'Grassland road · bay distance varies';
    SEG_LABEL.inland = 'Savanna interior';
    SEG_SUB.inland = 'Open dry land · thin settlement';
    SEG_LABEL.beachfront = 'Bay fringe';
    SEG_SUB.beachfront = 'When present · not a resort strip';
  } else if (!isCoastal) {
    productKind = 'interior';
    SEG_LABEL.near_coast = 'Road-front / premium';
    SEG_SUB.near_coast = 'Higher demand / better access';
    SEG_LABEL.inland = 'Interior';
    SEG_SUB.inland = 'Quieter back plots / farmland';
  }

  const SEG_ORDER = ['inland', 'near_coast', 'beachfront'];
  const segs = l.segments || {};
  const segCount = SEG_ORDER.filter(k => segs[k]).length;

  const segRows = SEG_ORDER.map(seg => {
    const s = segs[seg];
    if (!s) return '';
    const usd = s.usd_per_are || [0, 0];
    const idr = s.idr_per_are || [usd[0] * 16000, usd[1] * 16000];
    let isPremium = false;
    if (segCount >= 2) {
      // Urban + highland + port + farm + savanna: “near_coast” is the product (street/ridge/road).
      const premiumIsNear = isUrbanPrime || isHighland || isPort || isFarm || isSavanna;
      isPremium = premiumIsNear ? (seg === 'near_coast') : (seg === 'beachfront');
      if (!premiumIsNear && !segs.beachfront && seg === 'near_coast') isPremium = true;
      if (premiumIsNear && !segs.near_coast && seg === 'inland') isPremium = true;
    }
    const idrStr = (idr[0] / 1e6).toFixed(0) + 'M – ' + (idr[1] / 1e6).toFixed(0) + 'M';
    const usdStr = '$' + Number(usd[0]).toLocaleString() + ' – $' + Number(usd[1]).toLocaleString();
    const midUsd = Math.round((usd[0] + usd[1]) / 2);
    return `
      <div class="takeover__seg-row ${isPremium ? 'is-beachfront' : ''}">
        <div class="takeover__seg-label">
          <div class="takeover__seg-title">${SEG_LABEL[seg] || seg}${isPremium ? ' <span class="takeover__seg-star">★</span>' : ''}</div>
          <div class="takeover__seg-sub">${SEG_SUB[seg] || ''}</div>
        </div>
        <div class="takeover__seg-primary">
          <div class="takeover__seg-idr">${idrStr} <span>IDR/are</span></div>
          <div class="takeover__seg-usd">${usdStr} USD/are · mid $${midUsd.toLocaleString()}</div>
        </div>
      </div>`;
  }).join('');

  // fallback single band if no segments
  const perAre = l.per_are_usd || t.land_per_are || [0, 0];
  const singleBlock = segRows ? '' : `
    <div class="takeover__price">${fmtRange(perAre)}</div>
    <div class="takeover__price-range">per are (100 m²) · screening band</div>`;

  const appr = inv.land_appr_pct || 6;
  const y2x = inv.years_to_2x || (appr > 0 ? +(72 / appr).toFixed(1) : '—');
  const driver = inv.driver || '—';
  const plot = l.plot_are_typical || [5, 15];
  const build = l.buildable_pct || [40, 60];
  const tenure = l.tenure || 'Verify title structure before offer';
  const zoning = l.zoning_note || 'Confirm zoning / tourism zone before acquisition';
  const access = l.access || (snap.airport_min != null ? snap.airport_min + ' min to airport' : '—');
  const water = l.water_type || snap.beach || '—';
  const best = snap.best_for || '—';

  const verifiedBadge = p.verified
    ? '<div class="takeover__verified">✓ Verified · research-backed screening · 2026</div>'
    : '<div class="takeover__unverified">◆ Screening band · verify on the ground</div>';

  const notesBlock = l.notes ? '<div class="takeover__notes">' + l.notes + '</div>' : '';

  const platLink = (typeof PLAT2_LINKS === 'object' && PLAT2_LINKS && PLAT2_LINKS[key])
    ? (() => {
        const zc = PLAT2_LINKS[key];
        return '<a class="plat2link" href="plat2.html?lat=' + zc[0] + '&lon=' + zc[1] + '&z=' + zc[2] + '">▤ Zoning map here · Plat II → <span class="plat2link__approx">±1 km</span></a>';
      })()
    : '';

  const HEADER_BY_KIND = {
    west: 'Land price · per are · west-surf corridor bands',
    lakey: "Land price · per are · Lakey / Hu'u peak bands",
    moyo: 'Land price · per are · Moyo reserve / dive bands',
    marine: 'Land price · per are · marine-park / islet screening',
    south: 'Land price · per are · south remote-coast bands',
    east: 'Land price · per are · east-coast bands',
    port: 'Land price · per are · port / ferry fringe',
    urban: 'Land price · per are · urban / street premium',
    highland: 'Land price · per are · highland / view bands',
    bay: 'Land price · per are · Sanggar bay bands',
    farm: 'Land price · per are · farm / agri-interior bands',
    savanna: 'Land price · per are · savanna fringe bands',
    interior: 'Land price · per are · road-front vs interior',
    default: isCoastal
      ? 'Land price · per are · coast & inland bands'
      : 'Land price · per are · road-front vs interior'
  };
  const headerLabel = HEADER_BY_KIND[productKind] || HEADER_BY_KIND.default;

  return `
    <div class="takeover__eyebrow">${d.eyebrow} · LAND</div>
    <h1 class="takeover__name">${d.name}</h1>
    <div class="takeover__tier-badge">${tierLabel} · Tier ${p.tier}</div>
    <p class="takeover__land-lede">${best !== '—' ? best + ' · ' : ''}${water !== '—' ? water + ' · ' : ''}${access}</p>

    <div class="takeover__rule" style="margin-top:18px"></div>
    <div class="takeover__price-label">${headerLabel}</div>
    <div class="takeover__seg-grid">${segRows}</div>
    ${singleBlock}

    <div class="takeover__land-dossier">
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Appreciation</div>
        <div class="takeover__land-card-v">≈${appr}% / yr</div>
        <div class="takeover__land-card-s">Rule of 72 → ~${y2x} yr to 2×</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Driver</div>
        <div class="takeover__land-card-v">${driver}</div>
        <div class="takeover__land-card-s">2026 outlook screening</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Typical plot</div>
        <div class="takeover__land-card-v">${plot[0]}–${plot[1]} are</div>
        <div class="takeover__land-card-s">Buildable ~${build[0]}–${build[1]}%</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Access</div>
        <div class="takeover__land-card-v">${access}</div>
        <div class="takeover__land-card-s">Water: ${water}</div>
      </div>
    </div>

    <div class="takeover__land-callouts">
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Tenure</div>
        <div class="takeover__land-callout-v">${tenure}</div>
      </div>
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Zoning & compliance</div>
        <div class="takeover__land-callout-v">${zoning}</div>
      </div>
    </div>

    ${notesBlock}
    ${platLink}
    <button type="button" class="takeover__share" data-place-share="${key}" title="Copy shareable land link">⎘ Copy place link</button>
    ${verifiedBadge}
    <div class="takeover__end">· · ·</div>
  `;
}
