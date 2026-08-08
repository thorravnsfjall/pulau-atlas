// assemble.mjs — splice Lombok data into the Bali single-file app.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PLACES, AREA_ORDER } from './data/places.mjs';
import { AREAS_1 } from './data/content1.mjs';
import { AREAS_2 } from './data/content2.mjs';
import { TIERS, BR_FACTORS, MONTHLY_NIGHTS, IDR_PER_USD, BEACHFRONT, FACTORS, AREA_NOTES, LAND_META, OVERRIDES } from './data/pricing.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ATLAS_ROOT = path.resolve(__dirname, '..');

/** Prefer BALI_SRC env, then docker-session path, then live atlas Bali sheet. */
function resolveBaliSrc() {
  const candidates = [
    process.env.BALI_SRC,
    '/sessions/eager-amazing-knuth/mnt/outputs/bali-map/index.html',
    path.join(ATLAS_ROOT, 'pulau-bali', 'index.html'),
    path.join(__dirname, '..', 'pulau-bali', 'index.html'),
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (fs.existsSync(c) && fs.statSync(c).size > 50_000) return path.resolve(c);
    } catch { /* skip */ }
  }
  throw new Error(
    'Bali template not found. Set BALI_SRC=/path/to/bali/index.html or keep pulau-bali/index.html in the atlas root.'
  );
}

const SRC = resolveBaliSrc();
console.log('assemble SRC:', SRC);
let H = fs.readFileSync(SRC, 'utf8');
const geo = JSON.parse(fs.readFileSync(path.join(__dirname, 'out/geo.json'), 'utf8'));
const AREAS_CONTENT = { ...AREAS_1, ...AREAS_2 };
// Product-aware land panel (Mandalika / west / Gilis / Rinjani…) — not Bali Canggu labels
const LAND_PRODUCT = fs.readFileSync(path.join(__dirname, 'land_product.js'), 'utf8');
// Honest land hover (front / core / interior) — never Canggu product chips on map hover
const LAND_HOVER_PATH = path.join(__dirname, 'land_hover.js');
const LAND_HOVER = fs.existsSync(LAND_HOVER_PATH)
  ? fs.readFileSync(LAND_HOVER_PATH, 'utf8')
  : '';

const fail = msg => { console.error('ASSEMBLY FAILURE:', msg); process.exit(1); };
const mustReplace = (str, find, repl, label) => {
  if (typeof find === 'string') {
    if (!str.includes(find)) fail(`anchor not found: ${label}`);
    return str.split(find).join(repl);
  }
  if (!find.test(str)) fail(`regex anchor not found: ${label}`);
  return str.replace(find, repl);
};

/** Replace function renderLandPanel(...) { … } by brace match. */
function replaceRenderLandPanel(html, nextFn) {
  const start = html.indexOf('function renderLandPanel(d, key)');
  if (start < 0) fail('renderLandPanel not found (cannot inject land_product.js)');
  let i = start, depth = 0, started = false, end = -1;
  for (; i < html.length; i++) {
    const c = html[i];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') {
      depth--;
      if (started && depth === 0) { end = i + 1; break; }
    }
  }
  if (end < 0) fail('renderLandPanel brace match failed');
  // Strip leading block-comment from land_product.js if present; keep a one-line marker
  let body = nextFn.replace(/^\/\*[\s\S]*?\*\/\s*/, '');
  if (!body.startsWith('function renderLandPanel')) fail('land_product.js missing renderLandPanel');
  return html.slice(0, start) + body.trim() + html.slice(end);
}

/** Inject honest land hover branch (front / core / interior) after initFloatingLabel. */
function injectLandHover(html, hoverSrc) {
  if (!hoverSrc) fail('land_hover.js missing — cannot inject honest hover');
  let body = hoverSrc.replace(/^\/\*[\s\S]*?\*\/\s*/, '').trim();
  if (!body.startsWith("else if (mode === 'land')") && !body.startsWith('else if (mode === "land")')) {
    fail('land_hover.js must start with else if (mode === \'land\')');
  }
  if (!body.includes('★ front') || !body.includes('core') || !body.includes('interior')) {
    fail('land_hover.js missing front/core/interior tags');
  }
  const fl = html.indexOf('initFloatingLabel');
  if (fl < 0) fail('initFloatingLabel not found (cannot inject land_hover.js)');
  const hs = html.indexOf("else if (mode === 'land') {", fl);
  const hs2 = hs < 0 ? html.indexOf('else if (mode === "land") {', fl) : hs;
  if (hs2 < 0) fail('land hover branch not found after initFloatingLabel');
  const he = html.indexOf('if (priceStr) text +=', hs2);
  if (he < 0 || he - hs2 > 6000) fail('land hover end anchor not found');
  return html.slice(0, hs2) + body + '\n          ' + html.slice(he);
}

// ---------------- 1. pricing data generation (parity with patch.mjs) ----------------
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
const verifiedN = Object.keys(OVERRIDES).filter(k => OVERRIDES[k]?.verified).length;
const PRICING = { tiers: tiersOut, areas: areasOut, meta: { idr_per_usd: IDR_PER_USD, land_segments: ['inland','near_coast','beachfront'], provenance: `v1 tier model + live-listing overrides; ${verifiedN} of ${AREA_ORDER.length} areas verified — see CHANGELOG` } };

// ---------------- 2. REGIONS + AREAS serialization ----------------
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

// ---------------- 3. build the SVG ----------------
const defsStart = H.indexOf('<defs>'), defsEnd = H.indexOf('</defs>') + 7;
if (defsStart < 0 || defsEnd < 7) fail('defs');
let defs = H.slice(defsStart, defsEnd);
// retune island gradient to Lombok bbox
defs = mustReplace(defs, /x1="80" y1="145" x2="500" y2="370"/, `x1="${geo.island.x0}" y1="${geo.island.y0}" x2="${(geo.island.x0 + geo.island.w).toFixed(1)}" y2="${(geo.island.y0 + geo.island.h).toFixed(1)}"`, 'islandGradient coords');
// replace land clips (keep historical ids so CSS/JS stay untouched)
defs = mustReplace(defs, /<clipPath id="baliLandClip">[\s\S]*?<\/clipPath>/, `<clipPath id="baliLandClip"><path d="${geo.mainlandPath}"/></clipPath>`, 'land clip');
defs = mustReplace(defs, /<clipPath id="baliAllLandClip">[\s\S]*?<\/clipPath>/, `<clipPath id="baliAllLandClip"><path d="${geo.mainlandPath}"/>${geo.satellitePaths.map(p => `<path d="${p}"/>`).join('')}</clipPath>`, 'all-land clip');
defs = defs.replace(/<clipPath id="bukitZoningClip">[\s\S]*?<\/clipPath>/, '');

const I = geo.island;
const v = geo.volcanoes[0];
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
const kabEls = geo.kabPaths.map(k => `      <path class="kabupaten-outline" data-regency="${k.regency}" clip-path="url(#baliLandClip)" d="${k.path}"/>`).join('\n');
const satEls = geo.satellitePaths.map(p => `    <path class="satellite-island" d="${p}"/>`).join('\n');
const roadEls = geo.roads.map(r => `      <path class="road" d="${r}"/>`).join('\n');
const cx = I.x0 + I.w / 2, cy = I.y0 + I.h / 2;

const svgNew = `<svg class="bali-map map-mode-overview" id="baliMap" viewBox="0 0 700 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An illustrated field-guide map of Lombok">
  ${defs}
  <rect class="ocean-wash" x="0" y="0" width="700" height="500" fill="url(#oceanWash)" opacity="0.72"/>
  <path class="ocean-current" d="M 40 120 C 90 100, 150 92, 210 104" />
  <path class="ocean-current" d="M 620 380 C 660 350, 672 300, 664 250" />
  <path class="ocean-current" d="M 120 470 C 220 452, 380 460, 520 444" />
  <rect x="0" y="0" width="700" height="500" fill="url(#dots)" opacity="0.48"/>
  <text class="water-label" x="212" y="88">Bali Sea</text>
  <text class="water-label" x="84" y="262">Lombok Strait</text>
  <text class="water-label" x="636" y="240">Alas Strait</text>
  <text class="water-label" x="352" y="483">Indian Ocean</text>
  <path class="hint-land" d="${geo.hints.bali}"/>
  <text class="hint-land-label" x="70" y="176">BALI</text>
  <path class="hint-land" d="${geo.hints.sumbawa}"/>
  <text class="hint-land-label" x="648" y="318">SUMBAWA</text>
  <g clip-path="url(#baliLandClip)">
    <rect class="land-wash" x="${I.x0 - 5}" y="${I.y0 - 5}" width="${I.w + 10}" height="${I.h + 10}" fill="url(#landTexture)"/>
    <rect class="coastal-plain" x="${I.x0 - 5}" y="${I.y0 - 5}" width="${I.w + 10}" height="${I.h + 10}" fill="url(#coastalGlow)"/>
    <path class="terrain-line" d="M ${cx - 130} ${cy - 60} C ${cx - 60} ${cy - 110}, ${cx + 40} ${cy - 130}, ${cx + 130} ${cy - 96}"/>
    <path class="terrain-line" d="M ${cx - 150} ${cy + 10} C ${cx - 60} ${cy - 30}, ${cx + 70} ${cy - 40}, ${cx + 160} ${cy - 6}"/>
    <path class="terrain-line" d="M ${cx - 120} ${cy + 80} C ${cx - 30} ${cy + 46}, ${cx + 80} ${cy + 40}, ${cx + 150} ${cy + 70}"/>
    <ellipse class="highlands" cx="${v.x - 16}" cy="${v.y - 4}" rx="78" ry="46" fill="url(#highlandGradient)"/>
    <ellipse class="highlands-edge" cx="${v.x - 16}" cy="${v.y - 4}" rx="78" ry="46"/>
  </g>
  <path class="reef-line" d="M 300 128 C 330 112, 368 108, 400 118"/>
  <path class="reef-line" d="M 520 448 C 560 436, 596 420, 616 396"/>
  <path class="bali-main" d="${geo.mainlandPath}"/>
${satEls}
  <g clip-path="url(#baliLandClip)" class="roads">
${roadEls}
  </g>
  <g class="volcano" data-peak="rinjani">
    <path class="volcano-shadow" d="M ${v.x - 6.4} ${v.y + 4.6} L ${v.x + 1.2} ${v.y - 5.4} L ${v.x + 7.6} ${v.y + 4.6} Z"/>
    <path class="volcano-peak" d="M ${v.x - 5.5} ${v.y + 3.8} L ${v.x} ${v.y - 5.5} L ${v.x + 5.5} ${v.y + 3.8} Z"/>
    <line class="volcano-ridge" x1="${v.x - 2}" y1="${v.y + 0.5}" x2="${v.x + 2.4}" y2="${v.y + 0.5}"/>
    <text class="volcano-label" x="${v.x + 8}" y="${v.y + 2}" text-anchor="start">G. Rinjani</text>
    <text class="volcano-elev" x="${v.x + 8}" y="${v.y + 8.5}" text-anchor="start">3,726m</text>
  </g>
  <ellipse cx="${geo.lake.x}" cy="${geo.lake.y}" rx="5" ry="3" fill="#b7cfd6" stroke="#6b9bb8" stroke-width="0.45" opacity="0.9"/>
  <text class="water-label" x="${geo.lake.x - 8}" y="${geo.lake.y - 6}" font-size="6">Segara Anak</text>
  <g class="kabupaten-outlines">
${kabEls}
  </g>
  <g class="region-shapes">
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
</svg>`;

const svgStart = H.indexOf('<svg class="bali-map');
const svgEnd = H.indexOf('</svg>', svgStart) + 6;
if (svgStart < 0) fail('svg block');
H = H.slice(0, svgStart) + svgNew + H.slice(svgEnd);

// ---------------- 4. CSS: regenerate per-region visibility rules ----------------
const ruleRe = /\.bali-map\.map-mode-region-\w+ \.area-shape\[data-region="\w+"\],\s*\.bali-map\.map-mode-region-\w+ \.map-marker\[data-region="\w+"\],\s*\.bali-map\.map-mode-region-\w+ \.bukit-annotation\[data-region="\w+"\]\s*\{[^}]*\}\s*/g;
const matches = [...H.matchAll(ruleRe)];
if (!matches.length) fail('region visibility rules');
const first = matches[0].index, last = matches[matches.length - 1];
const newRules = geo.regions.map(rg => `.bali-map.map-mode-region-${rg.id} .area-shape[data-region="${rg.id}"],
.bali-map.map-mode-region-${rg.id} .map-marker[data-region="${rg.id}"],
.bali-map.map-mode-region-${rg.id} .bukit-annotation[data-region="${rg.id}"] {
  opacity: 1;
  pointer-events: auto;
}
`).join('');
H = H.slice(0, first) + newRules + H.slice(last.index + last[0].length);
// tabanan dense-label shrink rule -> repurpose for our densest region (senggigi_coast)
H = H.replace(/\.bali-map\.map-mode-region-tabanan([^{]*)\{/g, '.bali-map.map-mode-region-senggigi_coast$1{');

// ---------------- 5. data consts ----------------
const iAREAS = H.indexOf('const AREAS = {'); if (iAREAS < 0) fail('AREAS');
const iPRICING = H.indexOf('const PRICING = '); if (iPRICING < 0) fail('PRICING');
const iORDER = H.indexOf('const AREA_ORDER = '); if (iORDER < 0) fail('AREA_ORDER');
const iREGIONS = H.indexOf('const REGIONS = '); if (iREGIONS < 0) fail('REGIONS');
const iAfterRegions = H.indexOf('\n', iREGIONS);
H = H.slice(0, iAREAS)
  + 'const AREAS = ' + JSON.stringify(AREAS, null, 2) + ';\n\n  '
  + 'const PRICING = ' + JSON.stringify(PRICING) + ';\n\n  '
  + 'const AREA_ORDER = ' + JSON.stringify(AREA_ORDER) + ';\n\n  '
  + 'const REGIONS = ' + JSON.stringify(REGIONS) + ';'
  + H.slice(iAfterRegions);

// ---------------- 6. strings & chrome ----------------
// Bali live chrome is 78 places + Compare (was 13/21 + zoning). Tolerate legacy strings.
H = mustReplace(H, /<title>[^<]*<\/title>/, '<title>PULAU — A map of Lombok</title>', 'title');
H = H.replace(/PULAU — A map of Bali/g, 'PULAU — A map of Lombok');
H = H.replace(
  /(?:Twenty-one|Seventy-eight|Seventy-seven) places on one small island\. Drawn from field notes\./g,
  'Fifty-three places on the island next door. Drawn from field notes.'
);
{
  const mastTargets = [
    'A map of Bali, drawn<br/>from seventy-eight places',
    'A map of Bali, drawn<br/>from seventy-seven places',
    'A map of Bali, drawn<br/>from thirteen places',
  ];
  let hit = false;
  for (const t of mastTargets) {
    if (H.includes(t)) {
      H = H.split(t).join('A map of Lombok, drawn<br/>from fifty-three places');
      hit = true;
      break;
    }
  }
  if (!hit) fail('anchor not found: masthead tagline (Bali place-count string drifted)');
}
H = mustReplace(H, /const TAGLINES = \{[\s\S]*?\};/, `const TAGLINES = {
        discover: 'A map of Lombok, drawn<br/>from fifty-three places.',
        rental:   'Fifty-three places.<br/>What they rent for.',
        buying:   'Fifty-three places.<br/>What villas cost.',
        land:     'Fifty-three places.<br/>Land bands · tenure · product segments.',
        compare:  'Every place, every number.<br/>One honest ledger.',
      };`, 'TAGLINES');
// Folio static fallback (JS also rewrites from AREA_ORDER.length)
H = H.replace(/of (?:Twenty-One|Seventy-Seven|Seventy-Eight)/g, 'of Fifty-Three');
H = H.replace(/id="folioTotal">(?:Twenty-One|Seventy-Seven|Seventy-Eight)</g, 'id="folioTotal">Fifty-Three<');
H = mustReplace(H, />BALI</, '>LOMBOK<', 'breadcrumb');
H = H.replace(/Vol\. I(?!I)/g, 'Vol. II');
// Drop zoning only if still present (modern Bali has Compare, no zoning tab)
if (/data-mode-btn="zoning"/.test(H)) {
  H = mustReplace(H, /<button[^>]*data-mode-btn="zoning"[\s\S]*?<\/button>/, '', 'zoning nav button');
}
// Keep 5-col grid for discover/rental/buying/land/compare (do not collapse to 4)
// Neutralize leftover zoning branches only — never strip compare
H = H.replace(/if \(mode === 'zoning'\)/g, "if (false)");
H = H.replace(/mode === 'zoning' \|\|/g, '');
H = H.replace(/\|\| mode === 'zoning'/g, '');
H = H.replace(/'zoning-new':\s*'zoning',?/g, '');
H = H.replace(/'zoning-new'/g, "'__disabled'");
H = H.replace(/'5':\s*'zoning',?/g, "'5': 'compare',");
H = H.replace(/,\s*'zoning'\s*\]/g, ']');
// Ensure compare stays in mode allow-lists
H = H.replace(
  /\[\s*'discover'\s*,\s*'rental'\s*,\s*'buying'\s*,\s*'land'\s*\]/g,
  "['discover','rental','buying','land','compare']"
);
// Hint / spelled counts — current Bali + legacy
H = H.replace(/Seventy-eight places/g, 'Fifty-three places');
H = H.replace(/seventy-eight places/g, 'fifty-three places');
H = H.replace(/Seventy-seven places/g, 'Fifty-three places');
H = H.replace(/seventy-seven places/g, 'fifty-three places');
H = H.replace(/Thirteen places/g, 'Fifty-three places');
H = H.replace(/thirteen places/g, 'fifty-three places');
H = H.replace(/Twenty-one places/g, 'Fifty-three places');
H = H.replace(/twenty-one places/g, 'fifty-three places');
// region fit tuning sets
H = mustReplace(H, /const NARROW_STRIP_SECTIONS = new Set\(\[[^\]]*\]\);/, "const NARROW_STRIP_SECTIONS = new Set(['mataram', 'senggigi_coast']);", 'narrow set');
H = mustReplace(H, /const WIDE_LABEL_SECTIONS\s*=\s*new Set\(\[[^\]]*\]\);[^\n]*/, "const WIDE_LABEL_SECTIONS   = new Set(['kuta_coast', 'sekotong', 'gili_pemenang', 'southeast']);", 'wide set');

// ---------------- 7. drop zoning legend + zone-info markup + script 2 ----------------
H = H.replace(/<div class="zone-info"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, '');
const zlIdx = H.indexOf('<div class="zoning-legend"');
if (zlIdx > -1) {
  const tailIdx = H.lastIndexOf('</body>');
  H = H.slice(0, zlIdx) + H.slice(tailIdx);
}
// any straggler script2 markers should be gone:
if (H.includes('ZONE_META')) fail('script2 survived');

// ---------------- 7b. product-aware land panel (overwrite Bali Canggu taxonomy) ----------------
if (!LAND_PRODUCT.includes('Mandalika') || !LAND_PRODUCT.includes('SOUTH_SURF')) {
  fail('land_product.js missing Lombok product sets (Mandalika / SOUTH_SURF)');
}
if (/Canggu-belt|Echo.Batu Bolong|CANGGU_PRIME/.test(LAND_PRODUCT)) {
  fail('land_product.js still has Bali product keys');
}
H = replaceRenderLandPanel(H, LAND_PRODUCT);
if (!H.includes('Mandalika corridor') || !H.includes('SOUTH_SURF')) {
  fail('land panel inject failed — Mandalika / SOUTH_SURF missing from output');
}

// ---------------- 7c. honest land hover (front / core / interior) ----------------
// Same durability idea as Sumba land_hover.js / Sumbawa land_hover.js inject.
// Bali SRC may already be honest; inject guarantees rebuilds never ship product chips on hover.
H = injectLandHover(H, LAND_HOVER);
if (!H.includes('★ front') || !H.includes('· core') || !H.includes('· interior')) {
  fail('land hover inject failed — missing front/core/interior tags');
}
console.log('land hover OK (front · core · interior)');

// ---------------- 8. place UX (hop / focus / folio / close-area) ----------------
// Inherited from live Bali SRC. Bare rebuilds must not ship without framed screening chrome.
// Same durability idea as Sumba build_sumba.py + Sumbawa build.py wire_place_ux post-step.
const placeUxNeed = [
  ['hopAdjacentArea', 'function hopAdjacentArea'],
  ['focusMapOnArea', 'function focusMapOnArea'],
  ['folioName', 'id="folioName"'],
  ['folioHop', 'takeover__hop'],
  ['hop-area', 'hop-area'],
  ['close-area', 'close-area'],
];
let placeUxMissing = placeUxNeed.filter(([, probe]) => !H.includes(probe)).map(([n]) => n);
// focusMapOnArea must be called from openArea (not only defined)
const focusStripped = H.replace(/function focusMapOnArea\(\s*key\s*\)/g, '');
if (!/focusMapOnArea\(\s*key\s*\)/.test(focusStripped)) placeUxMissing.push('focusCall');
if (placeUxMissing.length) {
  // Attempt restore via wire_place_ux against live sheets, then re-check SRC inheritance.
  // Assemble output itself is not a wire target; fail hard if SRC lacked place UX.
  fail(
    'assembled sheet missing place UX: ' +
      placeUxMissing.join(', ') +
      ' — update Bali SRC (pulau-bali) or run npm run wire:place before assemble'
  );
}
console.log('place UX OK (hop · focus · folio · close-area)');

// Land panel place-share (Copy place link) — inherited from Bali SRC + land_product button
const placeShareOk =
  H.includes('function placeShareUrl') &&
  H.includes('data-place-share') &&
  H.includes('takeover__share');
if (!placeShareOk) {
  fail(
    'assembled sheet missing land place-share (placeShareUrl / data-place-share) — update Bali SRC or run patch_land_share / npm run wire:place'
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
    'assembled sheet missing atlas bridge (notifyAtlasParent · replaceState · areaName) — update Bali SRC or run npm run wire:bridge'
  );
}
console.log('atlas bridge OK (notify · areaName · URL mirror)');

// ---------------- 9. write + sanity ----------------
const outDir = path.join(__dirname, 'out');
const outSite = path.join(outDir, 'site');
fs.mkdirSync(outSite, { recursive: true });
fs.writeFileSync(path.join(outSite, 'index.html'), H);
const checks = {
  src: SRC,
  regionsInCss: geo.regions.every(rg => H.includes(`map-mode-region-${rg.id} .area-shape`)),
  areasCount: (H.match(/class="area-shape"/g) || []).length,
  markersCount: (H.match(/class="map-marker"/g) || []).length,
  annCount: (H.match(/class="bukit-annotation"/g) || []).length,
  scriptsBalanced: (H.match(/<script>/g) || []).length === (H.match(/<\/script>/g) || []).length,
  zoningGone: !H.includes('bukit_zoning.geojson') && !H.includes('ZONE_META'),
  titleOk: H.includes('A map of Lombok'),
  landProduct: H.includes('Mandalika corridor') && H.includes('SOUTH_SURF'),
  compare: H.includes('data-mode-btn="compare"') && H.includes("compare:"),
  fiftyThree: H.includes('fifty-three places') || H.includes('Fifty-three places'),
  noSeventyEight: !/Seventy-eight places|seventy-eight places/.test(H),
  placeUx: placeUxMissing.length === 0,
  placeShare: placeShareOk,
  atlasBridge: atlasBridgeOk,
  landHover: H.includes('★ front') && H.includes('· core') && H.includes('· interior'),
  bytes: H.length,
};
console.log(JSON.stringify(checks, null, 1));
// syntax-check inline scripts
let si = 0, n = 0;
while ((si = H.indexOf('<script>', si)) !== -1) {
  const se = H.indexOf('</script>', si);
  fs.writeFileSync(path.join(outDir, `script${n}.js`), H.slice(si + 8, se));
  si = se; n++;
}
console.log('scripts extracted:', n);
if (!checks.landProduct) fail('assembled sheet missing Lombok product land panel');
if (!checks.fiftyThree || !checks.noSeventyEight) fail('assembled sheet place-count chrome wrong');
if (!checks.titleOk) fail('assembled title not Lombok');
if (!checks.placeUx) fail('assembled sheet missing place UX');
if (!checks.placeShare) fail('assembled sheet missing place share');
if (!checks.atlasBridge) fail('assembled sheet missing atlas bridge');
if (!checks.landHover) fail('assembled sheet missing honest land hover');
