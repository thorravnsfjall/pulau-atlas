/* Auto-extracted from live pulau-sumba/index.html — injected by build_sumba.py
 * Product-aware land panel (SW prestige, east savanna, highland, cultural, …).
 * Do not hand-edit Bali canggu keys back in; edit live then re-extract, or edit here.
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
  const SW_PRESTIGE = new Set(['nihiwatu','pero','ratenggaro','weekuri','kerewe','tarimbang','wanokaka']);
  const EAST_SAVANNA = new Set(['purukambera','walakiri','wairinding','watu_parunu','baing','bwanna','londalima']);
  const URBAN_PRIME_AREAS = new Set(['waingapu_town','tambolaka_town','waikabubak_town']);
  const PORT_HARBOUR = new Set(['waikelo']);
  const CULTURAL = new Set(['praijing','melolo','kaliuda','wunga','mondu','gallubakul','praingkareha']);
  const HIGHLAND_FALLS = new Set(['lapopu','tanggedu','waimarang','matayangu','kolamjodoh','lewa','lukuwingir','cendana','tanarara','wanggameti','mamboro']);
  const WEST_TRANSITION = new Set(['wewewa','lamboya','mananga_aba','konda_maloba','waimangura','anakalang','persaudaraan']);
  const OFFSHORE = new Set(['salura']);
  const isSw = SW_PRESTIGE.has(key);
  const isEast = EAST_SAVANNA.has(key);
  const isUrbanPrime = !!(l.is_urban) || URBAN_PRIME_AREAS.has(key);
  const isPort = PORT_HARBOUR.has(key);
  const isCultural = CULTURAL.has(key);
  const isHighland = HIGHLAND_FALLS.has(key);
  const isWestTrans = WEST_TRANSITION.has(key);
  const isOffshore = OFFSHORE.has(key);
  const isCliff = !!(l.is_cliff) || key === 'nihiwatu';
  const isCoastal = !!l.has_beachfront || isSw || isEast || isOffshore;

  // --- segment labels (product-aware) ---
  let SEG_LABEL = { inland: 'Inland', near_coast: 'Near coast', beachfront: 'Beachfront' };
  let SEG_SUB = { inland: 'Village / interior · conversion risk', near_coast: 'Main road / partial view · ops-ready', beachfront: 'Prime waterfront strip · scarce' };
  let productKind = 'default';
  if (isSw) {
    productKind = 'sw';
    if (isCliff || key === 'nihiwatu') {
      SEG_LABEL.beachfront = 'Surf / cliff-front';
      SEG_SUB.beachfront = "Occy's Left / Nihi-class front · ultra-scarce";
      SEG_LABEL.near_coast = 'Headland corridor';
      SEG_SUB.near_coast = 'Resort & view pads · setback critical';
      SEG_LABEL.inland = 'Savanna / hill edge';
      SEG_SUB.inland = 'Dry land behind the prestige belt';
    } else if (key === 'weekuri') {
      SEG_LABEL.beachfront = 'Lagoon edge';
      SEG_SUB.beachfront = 'Tidal lagoon swim product · scarce front';
      SEG_LABEL.near_coast = 'Lagoon-road fringe';
      SEG_SUB.near_coast = 'Kodi access / day-trip staging';
      SEG_LABEL.inland = 'Savanna interior';
      SEG_SUB.inland = 'Dry land · conversion risk';
    } else {
      SEG_LABEL.beachfront = 'SW beach / point front';
      SEG_SUB.beachfront = 'Pero–Ratenggaro–Kerewe class · scarce';
      SEG_LABEL.near_coast = 'SW corridor core';
      SEG_SUB.near_coast = 'Kodi–Lamboya surf & lodge grade';
      SEG_LABEL.inland = 'Savanna / hill edge';
      SEG_SUB.inland = 'Dry land & secondary tracks';
    }
  } else if (isEast) {
    productKind = 'east';
    SEG_LABEL.near_coast = 'Savanna coast road';
    SEG_SUB.near_coast = 'East Sumba beach & kite corridor';
    SEG_LABEL.inland = 'Hill / village back';
    SEG_SUB.inland = 'Savanna hills · not beach resort product';
    SEG_LABEL.beachfront = 'East beach / mangrove edge';
    SEG_SUB.beachfront = 'White sand / sunset mangrove · thin comps';
  } else if (isOffshore) {
    productKind = 'offshore';
    SEG_LABEL.near_coast = 'Island access staging';
    SEG_SUB.near_coast = 'Day-trip / reef logistics · not freehold market';
    SEG_LABEL.inland = 'Islet interior';
    SEG_SUB.inland = 'Screening only · park / remote';
    SEG_LABEL.beachfront = 'Reef / cove edge';
    SEG_SUB.beachfront = 'Public / non-tradeable fringe thesis';
  } else if (isUrbanPrime) {
    productKind = 'urban';
    SEG_LABEL.near_coast = 'Prime streets';
    SEG_SUB.near_coast = key === 'tambolaka_town' ? 'Airport-town core · airlift premium' : 'Capital / kabupaten core · street premium';
    SEG_LABEL.inland = 'Back blocks';
    SEG_SUB.inland = 'Side streets / quieter compounds';
    SEG_LABEL.beachfront = 'Harbour / esplanade';
    SEG_SUB.beachfront = 'Waterfront fringe when present';
  } else if (isPort) {
    productKind = 'port';
    SEG_LABEL.near_coast = 'Harbour / channel fringe';
    SEG_SUB.near_coast = 'Waikelo ferry & logistics adjacency';
    SEG_LABEL.inland = 'Town back lots';
    SEG_SUB.inland = 'Residential / service fringe';
    SEG_LABEL.beachfront = 'Harbour edge';
    SEG_SUB.beachfront = 'Channel waterfront · not lifestyle beach';
  } else if (isHighland) {
    productKind = 'highland';
    SEG_LABEL.near_coast = 'View ridge / trailhead';
    SEG_SUB.near_coast = 'Road-front overlook · falls / cloud-sea';
    SEG_LABEL.inland = 'Interior plateau';
    SEG_SUB.inland = 'Savanna / farm / park-edge lots';
    SEG_LABEL.beachfront = 'Falls / viewpoint prime';
    SEG_SUB.beachfront = 'Absolute view or water edge when present';
  } else if (isCultural) {
    productKind = 'cultural';
    SEG_LABEL.near_coast = 'Road-front / village core';
    SEG_SUB.near_coast = 'Cultural tourism adjacency · adat diligence';
    SEG_LABEL.inland = 'Village interior';
    SEG_SUB.inland = 'Compound & agri lots · relationship land';
    SEG_LABEL.beachfront = 'Premium edge';
    SEG_SUB.beachfront = 'Rare view / water edge';
  } else if (isWestTrans) {
    productKind = 'west';
    SEG_LABEL.near_coast = 'West-corridor road';
    SEG_SUB.near_coast = 'Tambolaka–SW transition · access grade';
    SEG_LABEL.inland = 'Highland / agri interior';
    SEG_SUB.inland = 'Wewewa–Lamboya conversion risk';
    SEG_LABEL.beachfront = 'Distant coast edge';
    SEG_SUB.beachfront = 'When present · not SW prestige front';
  } else if (!isCoastal) {
    productKind = 'interior';
    SEG_LABEL.near_coast = 'Road-front / premium';
    SEG_SUB.near_coast = 'Higher demand / better access';
    SEG_LABEL.inland = 'Interior';
    SEG_SUB.inland = 'Quieter back plots';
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
      // Urban + highland + cultural + port: “near_coast” is the product (street/ridge/road).
      const premiumIsNear = isUrbanPrime || isHighland || isCultural || isPort || isWestTrans;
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
    sw: 'Land price · per are · SW prestige / surf bands',
    east: 'Land price · per are · east savanna-coast bands',
    offshore: 'Land price · per are · offshore / reef screening',
    urban: 'Land price · per are · urban / street premium',
    port: 'Land price · per are · harbour / channel fringe',
    highland: 'Land price · per are · highland / falls bands',
    cultural: 'Land price · per are · cultural village bands',
    west: 'Land price · per are · west-transition bands',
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
