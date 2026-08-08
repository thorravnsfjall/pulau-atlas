// patch.mjs — regenerate data-driven blocks of the DEPLOYED Lombok index.html.
// Usage: node patch.mjs baseline|real
// baseline: use out/geo-baseline.json + 41-area order, diff against deployed (expect no-op)
// real:     use out/geo.json + full order, write out/site-patched.html
// Never writes the atlas live sheet — only out/site-patched.html (or baseline diffs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PLACES, AREA_ORDER as FULL_ORDER } from './data/places.mjs';
import { AREAS_1 } from './data/content1.mjs';
import { AREAS_2 } from './data/content2.mjs';
import { TIERS, BR_FACTORS, MONTHLY_NIGHTS, IDR_PER_USD, BEACHFRONT, FACTORS, AREA_NOTES, LAND_META, OVERRIDES } from './data/pricing.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ATLAS_ROOT = path.resolve(__dirname, '..');

/** Prefer DEPLOYED env, then work-dir copy, then live atlas Lombok sheet. */
function resolveDeployed() {
  const candidates = [
    process.env.DEPLOYED,
    path.join(__dirname, 'deployed-index.html'),
    path.join(ATLAS_ROOT, 'pulau-lombok-cloudflare-ready', 'index.html'),
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (fs.existsSync(c) && fs.statSync(c).size > 50_000) return path.resolve(c);
    } catch { /* skip */ }
  }
  throw new Error(
    'Deployed Lombok sheet not found. Set DEPLOYED=/path/to/index.html or keep pulau-lombok-cloudflare-ready/index.html.'
  );
}

const MODE = process.argv[2];
if (MODE !== 'baseline' && MODE !== 'real') {
  console.error('Usage: node patch.mjs baseline|real');
  process.exit(1);
}
const NEW_IDS = ['suranadi', 'kopang'];
const AREA_ORDER = MODE === 'baseline' ? FULL_ORDER.filter(id => !NEW_IDS.includes(id)) : FULL_ORDER;
const geoPath = path.join(__dirname, MODE === 'baseline' ? 'out/geo-baseline.json' : 'out/geo.json');
const geo = JSON.parse(fs.readFileSync(geoPath, 'utf8'));
const DEPLOYED = resolveDeployed();
console.log('patch DEPLOYED:', DEPLOYED, 'mode:', MODE);
let H = fs.readFileSync(DEPLOYED, 'utf8');
const AREAS_CONTENT = { ...AREAS_1, ...AREAS_2 };
const fail = m => { console.error('FAIL:', m); process.exit(1); };

// ---- pricing (same as assemble.mjs) ----
const nice = n => n >= 100000 ? Math.round(n / 5000) * 5000 : n >= 10000 ? Math.round(n / 500) * 500 : n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 5) * 5 : Math.round(n);
const mul = (pair, f) => [nice(pair[0] * f), nice(pair[1] * f)];
const brRange = (base2, br, f = 1) => mul(base2, BR_FACTORS[br] * f);
const tiersOut = {};
for (const [t, cfg] of Object.entries(TIERS)) {
  const rental_nightly = {}, rental_monthly = {}, villa = {};
  for (const br of Object.keys(BR_FACTORS)) {
    rental_nightly[br] = brRange(cfg.n2, br);
    rental_monthly[br] = mul(rental_nightly[br], MONTHLY_NIGHTS * 0.82);
    villa[br] = brRange(cfg.v2, br);
  }
  tiersOut[t] = { label: cfg.label, rental_nightly, rental_monthly, occupancy: cfg.occupancy, villa, land_per_are: cfg.land };
}
const areasOut = {};
for (const id of AREA_ORDER) {
  const pl = PLACES[id];
  const cfg = TIERS[pl.tier];
  const ov = OVERRIDES[id];
  // Only skip FACTORS when that field is explicitly overridden (verified-only
  // OVERRIDES must not re-inflate land/rent by zeroing the area factor).
  const fBase = FACTORS[id] || 1;
  const fR = ov?.n2 ? 1 : fBase;
  const fV = ov?.v2 ? 1 : fBase;
  const fL = ov?.land ? 1 : fBase;
  const n2 = ov?.n2 || cfg.n2, v2 = ov?.v2 || cfg.v2;
  const rental_nightly = {}, rental_monthly = {}, villa = {};
  for (const br of Object.keys(BR_FACTORS)) {
    rental_nightly[br] = brRange(n2, br, fR);
    rental_monthly[br] = mul(rental_nightly[br], MONTHLY_NIGHTS * 0.82);
    villa[br] = brRange(v2, br, fV);
  }
  const landBase = mul(ov?.land || cfg.land, fL);
  const lm = LAND_META[id] || {};
  const hasBf = lm.has_beachfront != null ? !!lm.has_beachfront : BEACHFRONT.has(id);
  const segments = {
    inland: { usd_per_are: mul(landBase, 0.6), idr_per_are: mul(landBase, 0.6 * IDR_PER_USD) },
    near_coast: { usd_per_are: landBase, idr_per_are: mul(landBase, IDR_PER_USD) },
  };
  if (hasBf) segments.beachfront = { usd_per_are: mul(landBase, 2.6), idr_per_are: mul(landBase, 2.6 * IDR_PER_USD) };
  const land = {
    per_are_usd: landBase,
    segments,
    has_beachfront: hasBf,
    is_cliff: !!lm.is_cliff,
    is_urban: !!lm.is_urban,
    notes: AREA_NOTES[id] || ov?.note || 'Tier-default screening band · verify on the ground · not a comps note',
  };
  if (lm.tenure) land.tenure = lm.tenure;
  if (lm.zoning_note) land.zoning_note = lm.zoning_note;
  if (lm.access) land.access = lm.access;
  if (lm.water_type) land.water_type = lm.water_type;
  if (lm.plot_are_typical) land.plot_are_typical = lm.plot_are_typical;
  if (lm.buildable_pct) land.buildable_pct = lm.buildable_pct;
  const entry = {
    tier: pl.tier, verified: ov?.verified || false,
    rental: { nightly_usd_by_br: rental_nightly, monthly_usd_by_br: rental_monthly, occupancy_pct: ov?.occupancy ?? cfg.occupancy },
    buying: { villa_usd_by_br: villa },
    land,
  };
  if (lm.invest) entry.invest = lm.invest;
  areasOut[id] = entry;
}
const PRICING = { tiers: tiersOut, areas: areasOut, meta: { idr_per_usd: IDR_PER_USD, land_segments: ['inland','near_coast','beachfront'], provenance: `v1 tier model + live-listing overrides; ${Object.keys(OVERRIDES).length} of ${AREA_ORDER.length} areas verified — see CHANGELOG` } };

// ---- REGIONS + AREAS ----
const REGIONS = {};
for (const rg of geo.regions) {
  REGIONS[rg.id] = { name: rg.name, vibe: rg.vibe, iconic: rg.iconic, iconic_display: rg.iconic_display,
    iconic_is_area: true, parent_regency: rg.parent_regency, path: rg.path,
    label_svg: rg.label_svg, viewbox_svg: rg.viewbox_svg, members: rg.members };
}
const AREAS = {};
for (const id of AREA_ORDER) {
  if (!AREAS_CONTENT[id]) fail('missing content for ' + id);
  AREAS[id] = AREAS_CONTENT[id];
}

// ---- SVG groups (same templates as assemble.mjs) ----
const esc = s => s.replace(/&/g, '&amp;');
const markerEls = geo.markers.map(m => `      <g class="map-marker" data-area="${m.id}" data-region="${m.region}" onclick="selectArea('${m.id}')">
        <circle class="map-marker-ring" cx="${m.x}" cy="${m.y}"/>
        <circle class="map-marker-dot" cx="${m.x}" cy="${m.y}" r="2.0"/>
        <text class="map-marker-label" x="${m.x + m.ldx}" y="${m.y - 6 + m.ldy}" text-anchor="${m.lanchor}">${esc(m.name.toUpperCase())}</text>
      </g>`).join('\n');
const annEls = geo.annotations.map(a => `      <g class="bukit-annotation" data-area="${a.id}" data-region="${a.region}">
        <line class="leader" x1="${a.lx}" y1="${a.ly}" x2="${a.x}" y2="${a.y}"/>
        <text class="leader-label" x="${a.lx}" y="${a.ly + (a.anchor === 'middle' ? 5 : 2)}" text-anchor="${a.anchor}">${esc(a.name)}</text>
      </g>
      <g class="map-marker map-marker--bukit" data-area="${a.id}" data-region="${a.region}" onclick="selectArea('${a.id}')">
        <circle class="map-marker-ring" cx="${a.x}" cy="${a.y}"/>
        <circle class="map-marker-dot" cx="${a.x}" cy="${a.y}" r="2.0"/>
      </g>`).join('\n');
const areaEls = AREA_ORDER.map(id => {
  const d = geo.areaShapes[id]; if (!d) fail('no shape ' + id);
  const pl = PLACES[id];
  return `      <path class="area-shape" data-area="${id}" data-region="${pl.region}" data-tier="${pl.tier}" clip-path="url(#baliAllLandClip)" onclick="selectArea('${id}')" d="${d}"/>`;
}).join('\n');
const regionShapeEls = geo.regions.map(rg => `      <path class="region-shape" data-region="${rg.id}" clip-path="url(#baliAllLandClip)" onclick="selectRegion('${rg.id}')" d="${rg.path}"/>`).join('\n');
const regionLabelEls = geo.regions.map(rg => `      <g class="region-label" data-region="${rg.id}" data-parent="${rg.parent_regency}" onclick="selectRegion('${rg.id}')">
        <text class="region-label-name" x="${rg.label_svg[0]}" y="${rg.label_svg[1]}" text-anchor="middle">${esc(rg.name)}</text>
        <text class="region-label-iconic" x="${rg.label_svg[0]}" y="${rg.label_svg[1] + 9}" text-anchor="middle">${esc(rg.iconic_display)}</text>
      </g>`).join('\n');

const newSvgSegment = `<g class="region-shapes">
${regionShapeEls}
  </g>
  <g class="area-shapes">
${areaEls}
  </g>
  <g class="place-markers">
${markerEls}
  </g>
  <g class="bukit-annotations">
${annEls}
  </g>
  <g class="region-labels">
${regionLabelEls}
  </g>
`;
const segStart = H.indexOf('<g class="region-shapes">');
const segEnd = H.indexOf('</svg>', segStart);
if (segStart < 0 || segEnd < 0) fail('svg segment anchors');
const oldSvgSegment = H.slice(segStart, segEnd);

const newConsts = 'const AREAS = ' + JSON.stringify(AREAS, null, 2) + ';\n\n  '
  + 'const PRICING = ' + JSON.stringify(PRICING) + ';\n\n  '
  + 'const AREA_ORDER = ' + JSON.stringify(AREA_ORDER) + ';\n\n  '
  + 'const REGIONS = ' + JSON.stringify(REGIONS) + ';';
const iAREAS = H.indexOf('const AREAS = {'); if (iAREAS < 0) fail('AREAS anchor');
const iREGIONS = H.indexOf('const REGIONS = '); if (iREGIONS < 0) fail('REGIONS anchor');
const iAfterRegions = H.indexOf('\n', iREGIONS);
const oldConsts = H.slice(iAREAS, iAfterRegions);

if (MODE === 'baseline') {
  const svgOk = oldSvgSegment === newSvgSegment;
  const constsOk = oldConsts === newConsts;
  console.log('svg segment identical:', svgOk, '| consts identical:', constsOk);
  if (!svgOk) {
    fs.writeFileSync('./out/diff-svg-old.txt', oldSvgSegment);
    fs.writeFileSync('./out/diff-svg-new.txt', newSvgSegment);
  }
  if (!constsOk) {
    fs.writeFileSync('./out/diff-consts-old.txt', oldConsts);
    fs.writeFileSync('./out/diff-consts-new.txt', newConsts);
  }
  process.exit(svgOk && constsOk ? 0 : 2);
}

// ---- real mode: splice + count strings ----
H = H.slice(0, segStart) + newSvgSegment + H.slice(segEnd);
// consts indices shift after svg splice — relocate
const jAREAS = H.indexOf('const AREAS = {');
const jREGIONS = H.indexOf('const REGIONS = ');
const jAfterRegions = H.indexOf('\n', jREGIONS);
H = H.slice(0, jAREAS) + newConsts + H.slice(jAfterRegions);
// counts — dynamic: spell AREA_ORDER.length, replace any previously spelled count
const SPELLED = { 41:'forty-one',42:'forty-two',43:'forty-three',44:'forty-four',45:'forty-five',46:'forty-six',47:'forty-seven',48:'forty-eight',49:'forty-nine',50:'fifty',51:'fifty-one',52:'fifty-two',53:'fifty-three',54:'fifty-four',55:'fifty-five',56:'fifty-six',57:'fifty-seven',58:'fifty-eight',59:'fifty-nine',60:'sixty' };
const target = SPELLED[AREA_ORDER.length];
if (!target) fail('no spelling for area count ' + AREA_ORDER.length);
const capW = s => s[0].toUpperCase() + s.slice(1);
const titleW = s => s.split('-').map(capW).join('-');
const replLog = {};
for (const w of Object.values(SPELLED)) {
  if (w === target) continue;
  for (const [from, to] of [[w, target], [capW(w), capW(target)], [titleW(w), titleW(target)]]) {
    const re = new RegExp('(?<![\\w-])' + from + '(?![\\w-])', 'g');
    const n = (H.match(re) || []).length;
    if (n) { H = H.replace(re, to); replLog[from] = n; }
  }
}
console.log('count strings replaced:', replLog, '->', target);

// Place UX (hop / focus / folio / close-area) — inherited from live DEPLOYED.
// Same durability idea as assemble.mjs / Sumba build_sumba.py / Sumbawa build.py.
// A pre-place-UX DEPLOYED must not produce a promotable site-patched.html.
const placeUxNeed = [
  ['hopAdjacentArea', 'function hopAdjacentArea'],
  ['focusMapOnArea', 'function focusMapOnArea'],
  ['folioName', 'id="folioName"'],
  ['folioHop', 'takeover__hop'],
  ['hop-area', 'hop-area'],
  ['close-area', 'close-area'],
];
let placeUxMissing = placeUxNeed.filter(([, probe]) => !H.includes(probe)).map(([n]) => n);
const focusStripped = H.replace(/function focusMapOnArea\(\s*key\s*\)/g, '');
if (!/focusMapOnArea\(\s*key\s*\)/.test(focusStripped)) placeUxMissing.push('focusCall');
if (placeUxMissing.length) {
  fail(
    'patched sheet missing place UX: ' +
      placeUxMissing.join(', ') +
      ' — update DEPLOYED (live Lombok) or run npm run wire:place before patch'
  );
}
console.log('place UX OK (hop · focus · folio · close-area)');

// Land panel place-share — inherited from live DEPLOYED
const placeShareOk =
  H.includes('function placeShareUrl') &&
  H.includes('data-place-share') &&
  H.includes('takeover__share');
if (!placeShareOk) {
  fail(
    'patched sheet missing land place-share — update DEPLOYED or run npm run wire:place (patch_land_share)'
  );
}
console.log('place share OK (land panel Copy place link)');

// Atlas bridge (notifyAtlasParent + areaName + sheet URL mirror) — framed chrome
const bridgeChunk = (H.split('function notifyAtlasParent')[1] || '').slice(0, 1200);
const atlasBridgeOk =
  H.includes('function notifyAtlasParent') &&
  H.includes('history.replaceState') &&
  bridgeChunk.includes('areaName');
if (!atlasBridgeOk) {
  fail(
    'patched sheet missing atlas bridge (notifyAtlasParent · replaceState · areaName) — update DEPLOYED or run npm run wire:bridge'
  );
}
console.log('atlas bridge OK (notify · areaName · URL mirror)');

// Honest land hover (front / core / interior) — inject from land_hover.js if SRC/DEPLOYED drifted
const landHoverPath = path.join(__dirname, 'land_hover.js');
if (fs.existsSync(landHoverPath)) {
  let hoverBody = fs.readFileSync(landHoverPath, 'utf8').replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
  if (!hoverBody.includes('★ front') || !hoverBody.includes('core') || !hoverBody.includes('interior')) {
    fail('land_hover.js missing front/core/interior tags');
  }
  const fl = H.indexOf('initFloatingLabel');
  const hs = fl >= 0 ? H.indexOf("else if (mode === 'land') {", fl) : -1;
  const he = hs >= 0 ? H.indexOf('if (priceStr) text +=', hs) : -1;
  if (fl >= 0 && hs >= 0 && he > hs && he - hs < 6000) {
    H = H.slice(0, hs) + hoverBody + '\n          ' + H.slice(he);
    console.log('land hover injected (front · core · interior)');
  } else {
    fail('patched sheet: could not locate land hover branch for honesty inject');
  }
} else {
  fail('land_hover.js missing — cannot guarantee honest land hover on patch');
}
const landHoverOk =
  H.includes('★ front') && H.includes('· core') && H.includes('· interior');
if (!landHoverOk) fail('patched sheet missing honest land hover tags after inject');
console.log('land hover OK (front · core · interior)');

const outPatched = path.join(__dirname, 'out/site-patched.html');
fs.mkdirSync(path.dirname(outPatched), { recursive: true });
fs.writeFileSync(outPatched, H);
// Quick durability guards (does not touch live)
const guards = {
  areas: AREA_ORDER.length,
  mandalika: H.includes('Mandalika corridor') || H.includes('SOUTH_SURF'),
  coreMid: H.includes('Core mid') || H.includes('segmid'),
  fiftyThree: /fifty-three|Fifty-three|Fifty-Three/.test(H),
  placeUx: placeUxMissing.length === 0,
  placeShare: placeShareOk,
  atlasBridge: atlasBridgeOk,
  landHover: landHoverOk,
  prayaVerified: /"praya"\s*:\s*\{[^}]*"verified"\s*:\s*"2026-08"/.test(H) || H.includes('"praya"') && /praya[\s\S]{0,200}verified/.test(H),
};
console.log('written', outPatched, H.length, 'bytes', guards);
if (!guards.placeUx) fail('patched sheet missing place UX');
if (!guards.placeShare) fail('patched sheet missing place share');
if (!guards.atlasBridge) fail('patched sheet missing atlas bridge');
if (!guards.landHover) fail('patched sheet missing honest land hover');
if (!guards.mandalika) fail('patched sheet missing Lombok product land panel');
if (!guards.coreMid) fail('patched sheet missing Core mid / segmid ledger cols');
