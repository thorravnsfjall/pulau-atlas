/* Auto-extracted from live pulau-lombok-cloudflare-ready/index.html — inject via assemble.mjs
 * Product-aware land panel (Mandalika, west resort, Gilis, Rinjani, urban…).
 * Edit live then re-extract, or edit here. Do not reintroduce Bali Canggu keys.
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
  const SOUTH_SURF = new Set(['kuta_lombok','tanjung_aan','selong_belanak','mawun','gerupuk','are_guling','torok','awang','ekas','pink_beach','jerowaru','tanjung_ringgit']);
  const WEST_RESORT = new Set(['senggigi','mangsit','batulayar']);
  const SEKOTONG_BELT = new Set(['sekotong','bangko_bangko','gili_gede']);
  const GILI_ISLANDS = new Set(['gili_trawangan','gili_air','gili_meno']);
  const NORTH_COAST = new Set(['sire','medana','tanjung','gangga','bayan','pemenang']);
  const RINJANI_HIGH = new Set(['senaru','sembalun','sapit','tetebatu']);
  const URBAN_PRIME_AREAS = new Set(['mataram_city','ampenan','cakranegara','praya']);
  const EAST_COAST = new Set(['obel_obel','sambelia','labuan_lombok','pringgabaya','selong','masbagik','keruak']);
  const CRAFT_SHOULDER = new Set(['gunungsari','banyumulek','lingsar','narmada','suranadi','kotaraja']);
  const CENTRAL_PLAIN = new Set(['kopang','bonjeruk','benang_stokel','bilebante']);
  const PORT_GATEWAY = new Set(['lembar']);
  const isUrbanPrime = !!(l.is_urban) || URBAN_PRIME_AREAS.has(key);
  const isSouth = SOUTH_SURF.has(key);
  const isWest = WEST_RESORT.has(key);
  const isSekotong = SEKOTONG_BELT.has(key);
  const isGili = GILI_ISLANDS.has(key);
  const isNorth = NORTH_COAST.has(key);
  const isHighland = RINJANI_HIGH.has(key);
  const isEast = EAST_COAST.has(key);
  const isCraft = CRAFT_SHOULDER.has(key);
  const isPlain = CENTRAL_PLAIN.has(key);
  const isPort = PORT_GATEWAY.has(key);
  const isCoastal = !!l.has_beachfront || isSouth || isWest || isSekotong || isGili || isNorth || isEast;

  // --- segment labels (product-aware) ---
  let SEG_LABEL = { inland: 'Inland', near_coast: 'Near coast', beachfront: 'Beachfront' };
  let SEG_SUB = { inland: 'Village / interior · conversion risk', near_coast: 'Main road / partial view · ops-ready', beachfront: 'Prime waterfront strip · scarce' };
  let productKind = 'default';
  if (isGili) {
    productKind = 'gili';
    SEG_LABEL.near_coast = 'Village core';
    SEG_SUB.near_coast = 'Harbour / bicycle-path grade · leasehold norm';
    SEG_LABEL.inland = 'Interior plots';
    SEG_SUB.inland = 'One–two blocks off the beach path';
    SEG_LABEL.beachfront = 'Beach row';
    SEG_SUB.beachfront = 'Absolute sand front · freehold-near scarce';
  } else if (isSouth) {
    productKind = 'south';
    SEG_LABEL.near_coast = 'Mandalika corridor';
    SEG_SUB.near_coast = 'Circum / circuit-road villa grade · ops-ready';
    SEG_LABEL.inland = 'Savanna / hill edge';
    SEG_SUB.inland = 'Dry land & secondary tracks · conversion risk';
    SEG_LABEL.beachfront = 'Bay / beachfront';
    SEG_SUB.beachfront = 'Aan–Belanak–Mawun class front · scarce';
  } else if (isWest) {
    productKind = 'west';
    SEG_LABEL.near_coast = 'Coast-road core';
    SEG_SUB.near_coast = 'Senggigi strip / walk-to-beach villa grade';
    SEG_LABEL.inland = 'Hill / back lots';
    SEG_SUB.inland = 'Ridge & secondary access above the strip';
    SEG_LABEL.beachfront = 'Beach & bay front';
    SEG_SUB.beachfront = 'Absolute front row · thin freehold';
  } else if (isSekotong) {
    productKind = 'sekotong';
    SEG_LABEL.near_coast = 'Peninsula road';
    SEG_SUB.near_coast = 'West-peninsula access / early surf thesis';
    SEG_LABEL.inland = 'Dry hill interior';
    SEG_SUB.inland = 'Savanna & secondary tracks';
    SEG_LABEL.beachfront = 'Bay / beachfront';
    SEG_SUB.beachfront = 'Quiet bay front · sparse comps';
  } else if (isNorth) {
    productKind = 'north';
    SEG_LABEL.near_coast = 'Coast / golf fringe';
    SEG_SUB.near_coast = 'Sire–Medana corridor · ferry-side access';
    SEG_LABEL.inland = 'Foothill interior';
    SEG_SUB.inland = 'Village & plantation lots';
    SEG_LABEL.beachfront = 'Beach / mangrove edge';
    SEG_SUB.beachfront = 'Absolute front · thin market';
  } else if (isHighland) {
    productKind = 'highland';
    SEG_LABEL.near_coast = 'View ridge';
    SEG_SUB.near_coast = 'Road-front / valley overlook · cool climate';
    SEG_LABEL.inland = 'Cool-climate interior';
    SEG_SUB.inland = 'Plantation & village lots';
    SEG_LABEL.beachfront = 'Viewpoint prime';
    SEG_SUB.beachfront = 'Absolute view edge when present';
  } else if (isUrbanPrime) {
    productKind = 'urban';
    SEG_LABEL.near_coast = 'Prime streets';
    SEG_SUB.near_coast = 'Commercial / residential core · street premium';
    SEG_LABEL.inland = 'Back blocks';
    SEG_SUB.inland = 'Side streets / quieter compounds';
    SEG_LABEL.beachfront = 'Waterfront strip';
    SEG_SUB.beachfront = 'Ampenan / lagoon edge when present';
  } else if (isEast) {
    productKind = 'east';
    SEG_LABEL.near_coast = 'Coast road';
    SEG_SUB.near_coast = 'East Lombok ferry & beach corridor';
    SEG_LABEL.inland = 'Village back';
    SEG_SUB.inland = 'Inland of the coast road';
    SEG_LABEL.beachfront = 'East beachfront';
    SEG_SUB.beachfront = 'Quiet front row · thin comps';
  } else if (isCraft) {
    productKind = 'craft';
    SEG_LABEL.near_coast = 'Road-front / craft belt';
    SEG_SUB.near_coast = 'Mataram shoulder · pottery & access';
    SEG_LABEL.inland = 'Village interior';
    SEG_SUB.inland = 'Quieter residential / agri lots';
    SEG_LABEL.beachfront = 'Premium edge';
    SEG_SUB.beachfront = 'Rare water / view edge';
  } else if (isPlain || isPort) {
    productKind = isPort ? 'port' : 'plain';
    SEG_LABEL.near_coast = isPort ? 'Port / ferry fringe' : 'Bypass / road-front';
    SEG_SUB.near_coast = isPort ? 'Lembar staging · logistics adjacency' : 'Airport / Praya bypass grade';
    SEG_LABEL.inland = 'Interior plain';
    SEG_SUB.inland = 'Agri & village conversion risk';
    SEG_LABEL.beachfront = isPort ? 'Harbour edge' : 'Premium road edge';
    SEG_SUB.beachfront = isPort ? 'Waterfront industrial / ferry' : 'Absolute access premium';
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
      // Urban + highland + craft + plain: “near_coast” is the product (street/ridge/road).
      const premiumIsNear = isUrbanPrime || isHighland || isCraft || isPlain || isPort;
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
    gili: 'Land price · per are · island beach & village bands',
    south: 'Land price · per are · Mandalika south-coast bands',
    west: 'Land price · per are · Senggigi strip bands',
    sekotong: 'Land price · per are · west-peninsula bands',
    north: 'Land price · per are · north-coast bands',
    highland: 'Land price · per are · ridge & cool-climate bands',
    urban: 'Land price · per are · urban / street premium',
    east: 'Land price · per are · east-coast bands',
    craft: 'Land price · per are · Mataram shoulder bands',
    plain: 'Land price · per are · central-plain bands',
    port: 'Land price · per are · port / ferry fringe',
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
