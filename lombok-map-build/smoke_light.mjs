/**
 * Light atlas regression smoke — place counts, ocean/hover guards, bridges,
 * land honesty microcopy, product/segkey markers, optional HTTP deep-links.
 *
 * Run from repo root or this folder:
 *   node lombok-map-build/smoke_light.mjs
 *   node smoke_light.mjs
 *
 * Env:
 *   SMOKE_HTTP=0   skip localhost:8765 checks (default: try HTTP)
 *   SMOKE_PORT=8765
 */
import fs from 'fs';
import http from 'http';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRoot() {
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), '..'),
    path.resolve(__dirname, '..'),
    __dirname,
  ];
  for (const c of candidates) {
    if (
      fs.existsSync(path.join(c, 'view.html')) &&
      fs.existsSync(path.join(c, 'index.html')) &&
      fs.existsSync(path.join(c, 'pulau-bali', 'index.html'))
    ) {
      return c;
    }
  }
  throw new Error('Cannot find pulau-atlas root (need view.html + index.html + pulau-bali/)');
}

const ROOT = findRoot();
const PORT = Number(process.env.SMOKE_PORT || 8765);
const DO_HTTP = process.env.SMOKE_HTTP !== '0';

const SHEETS = [
  { key: 'bali', file: 'pulau-bali/index.html', places: 78, sample: 'canggu' },
  { key: 'lombok', file: 'pulau-lombok-cloudflare-ready/index.html', places: 53, sample: 'kuta_lombok' },
  { key: 'sumbawa', file: 'sumbawa-map/index.html', places: 41, sample: 'maluk' },
  { key: 'sumba', file: 'pulau-sumba/index.html', places: 44, sample: 'nihiwatu' },
  { key: 'gili', file: 'gili-islands/index.html', places: 19, sample: 'tra_sunset' },
];

const hard = [];
const soft = [];
const rows = [];

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function syntaxOk(html, label) {
  for (const sc of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    if (!sc[1] || !sc[1].trim()) continue;
    try {
      new Function(sc[1]);
    } catch (e) {
      hard.push(`${label} syntax: ${e.message}`);
    }
  }
}

function countLandBlocks(html) {
  return (html.match(/"land"\s*:\s*\{/g) || []).length;
}

let placeSum = 0;
for (const s of SHEETS) {
  const html = read(s.file);
  syntaxOk(html, s.key);
  const land = countLandBlocks(html);
  const tenure = (html.match(/"tenure"\s*:/g) || []).length;
  placeSum += land;

  const usu = (html.match(/userSpaceOnUse/g) || []).length;
  const obb = (html.match(/objectBoundingBox/g) || []).length;
  const dash = /stroke-dasharray\s*:\s*none/.test(html);
  const moji = (html.match(/â€|â†|â—†|Ã¢/g) || []).length;
  const placeholder = (html.match(/Placeholder/g) || []).length;
  const areaName = /areaName/.test(html);
  const bridge = /atlas-state|notifyAtlasParent/.test(html);
  const product =
    /HEADER_BY_KIND|productKind|WEST_SURF|Harbour strip|Paddy edge|Mandalika|Surf-road corridor|cliff-front/.test(
      html
    );
  const landTag = /Land bands\s*[·•]\s*tenure\s*[·•]\s*product segments/.test(html);
  const segkey =
    /legend-segkey/.test(html) ||
    (/Interior/.test(html) && /Core/.test(html) && /Front/.test(html) && /sk-in/.test(html));
  const coreMid = /Core mid|segmid/.test(html);
  const screening = /Screening bands\s*[·•,]\s*not appraisals/.test(html);
  const staleComps = /tenure & comps/.test(html);
  const sampleHit =
    html.includes(`"${s.sample}"`) ||
    html.includes(`'${s.sample}'`) ||
    html.includes(`${s.sample}:`) ||
    html.includes(`"${s.sample}":`);

  if (land !== s.places) hard.push(`${s.key}: land blocks ${land} expected ${s.places}`);
  if (tenure < s.places) hard.push(`${s.key}: tenure ${tenure} < ${s.places}`);
  if (usu < 1) hard.push(`${s.key}: missing userSpaceOnUse`);
  if (obb > 0) hard.push(`${s.key}: objectBoundingBox=${obb}`);
  if (!dash) hard.push(`${s.key}: missing stroke-dasharray:none`);
  if (moji > 0) hard.push(`${s.key}: mojibake=${moji}`);
  if (placeholder > 0) hard.push(`${s.key}: Placeholder=${placeholder}`);
  if (!areaName) hard.push(`${s.key}: missing areaName`);
  if (!bridge) hard.push(`${s.key}: missing atlas bridge`);
  if (!/history\.replaceState/.test(html)) soft.push(`${s.key}: sheet URL mirror (replaceState) missing`);
  if (!/hopAdjacentArea/.test(html)) soft.push(`${s.key}: missing place hop (prev/next)`);
  if (!/takeover__hop|compare closes/.test(html)) soft.push(`${s.key}: missing folio hop or setMode re-render`);
  if (!/id="folioName"|folio-name/.test(html)) soft.push(`${s.key}: missing folio place name`);
  if (!/function focusMapOnArea/.test(html)) soft.push(`${s.key}: missing focusMapOnArea`);
  if (!/focusMapOnArea\(\s*key\s*\)/.test(html.replace(/function focusMapOnArea\(\s*key\s*\)/g, ''))) {
    soft.push(`${s.key}: focusMapOnArea not called from openArea`);
  }
  if (!/pulau-atlas|hop-area/.test(html)) soft.push(`${s.key}: missing atlas hop-area listener`);
  if (!/close-area/.test(html)) soft.push(`${s.key}: missing atlas close-area listener`);
  if (!sampleHit) soft.push(`${s.key}: sample key ${s.sample} not found in sheet`);
  if (!product) soft.push(`${s.key}: product-aware labels weak`);
  if (!landTag) soft.push(`${s.key}: land tagline product segments missing`);
  if (!segkey) soft.push(`${s.key}: legend segkey weak`);
  if (!coreMid) soft.push(`${s.key}: Core mid/segmid missing`);
  if (!screening) soft.push(`${s.key}: screening honesty note weak`);
  if (staleComps) hard.push(`${s.key}: stale tenure & comps tagline`);

  rows.push({
    key: s.key,
    land,
    usu,
    obb,
    dash: dash ? 'ok' : 'NO',
    moji,
    placeholder,
    bridge: bridge && areaName ? 'ok' : 'NO',
    product: product ? 'ok' : 'weak',
    segkey: segkey ? 'ok' : 'weak',
  });
}

// Atlas chrome
const index = read('index.html');
const view = read('view.html');
const serve = read('serve.json');
syntaxOk(index, 'index');
syntaxOk(view, 'view');
if (!/235/.test(index)) hard.push('index: missing 235 places');
if (!/modepill land/.test(index)) hard.push('index: missing plate Land pills');
if (!/Screening bands\s*·\s*not appraisals/i.test(index)) soft.push('index: cover fine print should say Screening bands · not appraisals');
if (!/placeCountTip|updateHopTitles/.test(view)) hard.push('view: missing hop place-count tips');
if (!/id="copyLink"|copyShareLink|shareUrl/.test(view)) hard.push('view: missing copy shareable link control');
if (!/navigator\.share|canNativeShare/.test(view)) soft.push('view: native share not wired');
if (!/postPlaceHop|hop-area|pulau-atlas/.test(view)) soft.push('view: missing place hop postMessage');
if (!/postClosePlace|close-area|placePanelOpen|Shift/.test(view)) soft.push('view: missing Esc close-place / Shift island hop');
// Land panel place-share on live sheets
for (const [lab, rel] of [
  ['bali', 'pulau-bali/index.html'],
  ['lombok', 'pulau-lombok-cloudflare-ready/index.html'],
  ['sumbawa', 'sumbawa-map/index.html'],
  ['sumba', 'pulau-sumba/index.html'],
  ['gili', 'gili-islands/index.html'],
]) {
  const h = read(rel);
  if (!/data-place-share|placeShareUrl|takeover__share/.test(h)) {
    soft.push(lab + ': missing land panel place share');
  }
}
if (!/"cleanUrls"\s*:\s*false/.test(serve)) hard.push('serve.json: cleanUrls must be false');
// Local serve must mirror Cloudflare _redirects friendly paths (/bali → view.html…)
if (!/"redirects"\s*:/.test(serve) || !serve.includes('/view.html?sheet=bali')) {
  hard.push('serve.json: missing friendly-path redirects (/bali → view.html)');
}
for (const island of ['bali', 'lombok', 'sumbawa', 'sumba', 'gili', 'zoning']) {
  if (!serve.includes(`"/${island}"`) && !serve.includes(`'/${island}'`)) {
    soft.push(`serve.json: missing redirect for /${island}`);
  }
}
try {
  const redir = read('_redirects');
  if (!/\/bali\s+\/view\.html\?sheet=bali/.test(redir)) {
    soft.push('_redirects: missing /bali friendly path');
  }
  if (!/\/gili\s+\/view\.html\?sheet=gili/.test(redir)) {
    soft.push('_redirects: missing /gili friendly path');
  }
} catch (e) {
  soft.push('_redirects unreadable: ' + e.message);
}
if (placeSum !== 235) hard.push(`place sum ${placeSum} !== 235`);

// Island package READMEs must not ship stale "placeholder / unverified only" honesty
for (const [lab, rel, must] of [
  ['lombok-readme', 'pulau-lombok-cloudflare-ready/README-CLOUDFLARE.md', /53 places|fifty-three/i],
  ['sumba-readme', 'pulau-sumba/README-CLOUDFLARE.md', /44 places|forty-four/i],
  ['gili-readme', 'gili-islands/README.md', /19 places|nineteen/i],
  ['sumbawa-readme', 'sumbawa-map/README-CLOUDFLARE.md', /compare/i],
]) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) {
    soft.push(`${lab}: missing ${rel}`);
    continue;
  }
  const txt = fs.readFileSync(p, 'utf8');
  if (/Placeholder data\s*[·•]\s*unverified/i.test(txt) || /tier-model placeholder/i.test(txt)) {
    soft.push(`${lab}: stale placeholder/unverified honesty`);
  }
  if (must && !must.test(txt)) soft.push(`${lab}: place-count / mode honesty weak`);
  if (!/screening|not appraisals/i.test(txt) && lab !== 'sumbawa-readme') {
    soft.push(`${lab}: missing screening-not-appraisals language`);
  }
}

// health script should run full preferred suite
try {
  const pkg = read('lombok-map-build/package.json');
  if (!/"health"\s*:\s*"/.test(pkg)) soft.push('package.json missing health script');
  else if (!pkg.includes('smoke_atlas_bridge') || !pkg.includes('parity_pricing') || !pkg.includes('wire_place_ux')) {
    soft.push('package.json health suite incomplete (want bridge + parity + wire)');
  }
  if (!pkg.includes('wire:bridge') || !pkg.includes('wire_atlas_bridge')) {
    soft.push('package.json missing wire:bridge → wire_atlas_bridge.mjs');
  }
  if (!pkg.includes('export:land-product') || !pkg.includes('export_land_product')) {
    soft.push('package.json missing export:land-product → export_land_product.mjs');
  }
  if (!fs.existsSync(path.join(ROOT, 'lombok-map-build/wire_atlas_bridge.mjs'))) {
    hard.push('wire_atlas_bridge.mjs missing');
  }
  if (!fs.existsSync(path.join(ROOT, 'lombok-map-build/export_land_product.mjs'))) {
    hard.push('export_land_product.mjs missing');
  }
  if (!pkg.includes('export_land_product.mjs')) {
    soft.push('package.json health suite incomplete (want export_land_product dry-run)');
  }
} catch (e) {
  soft.push('package.json health check: ' + e.message);
}

// Atlas root docs / convenience scripts
try {
  const atlasReadme = read('ATLAS-README.md');
  if (!/235/.test(atlasReadme)) soft.push('ATLAS-README missing 235 places');
  if (!/Screening bands|not appraisals/i.test(atlasReadme)) {
    soft.push('ATLAS-README missing screening-not-appraisals honesty');
  }
  if (!/mode=land|place hop|wire:place|npm run health/i.test(atlasReadme)) {
    soft.push('ATLAS-README missing land deep-link / place hop / health notes');
  }
  const rootPkg = path.join(ROOT, 'package.json');
  if (!fs.existsSync(rootPkg)) soft.push('root package.json missing (npm run health convenience)');
  else {
    const rp = fs.readFileSync(rootPkg, 'utf8');
    if (!/"health"\s*:/.test(rp) || !rp.includes('lombok-map-build')) {
      soft.push('root package.json health should proxy lombok-map-build');
    }
  }
} catch (e) {
  soft.push('atlas root docs: ' + e.message);
}

// Build durability snapshots (soft if missing files)
// Sumbawa rebuild durability: land tagline must stay product-aware
try {
  const layout = JSON.parse(read('sumbawa-map/build/data/map_layout.json'));
  const landTl = layout?.site?.taglines?.land || '';
  if (!/product segments/i.test(landTl)) {
    soft.push('sumbawa map_layout land tagline missing product segments');
  }
  if (!layout?.site?.taglines?.compare) {
    soft.push('sumbawa map_layout missing compare tagline');
  }
} catch (e) {
  soft.push('sumbawa map_layout unreadable: ' + e.message);
}

const builders = [
  ['gili-build', 'gili-islands/build/index.html'],
  ['gili-gen', 'gili-islands/build/gen_page.py'],
  ['sumbawa-tpl', 'sumbawa-map/build/template/pulau-engine.html'],
];
for (const [lab, rel] of builders) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) {
    soft.push(`${lab}: missing ${rel}`);
    continue;
  }
  const h = fs.readFileSync(p, 'utf8');
  if (/Placeholder data|Indicative bands · calibrated/.test(h)) soft.push(`${lab}: stale legend microcopy`);
  if (/â€”|â—†|â†/.test(h)) soft.push(`${lab}: mojibake left`);
  if (lab.startsWith('gili') && !h.includes('legend-segkey')) soft.push(`${lab}: missing segkey`);
  if (lab.startsWith('gili') && !h.includes('product segments in the place panel')) {
    soft.push(`${lab}: missing land noteEl honesty`);
  }
}

// Lombok assemble durability: product panel source + inject wiring
try {
  const lp = read('lombok-map-build/land_product.js');
  if (!lp.includes('Mandalika') || !lp.includes('SOUTH_SURF')) {
    hard.push('lombok land_product.js missing Mandalika / SOUTH_SURF');
  }
  if (/Canggu-belt|CANGGU_PRIME/.test(lp)) hard.push('lombok land_product.js has Bali product keys');
  const hvPath = path.join(ROOT, 'lombok-map-build/land_hover.js');
  if (!fs.existsSync(hvPath)) hard.push('lombok land_hover.js missing');
  else {
    const hv = fs.readFileSync(hvPath, 'utf8');
    if (!hv.includes('★ front') || !hv.includes('core') || !hv.includes('interior')) {
      hard.push('lombok land_hover.js missing front/core/interior tags');
    }
  }
  const asm = read('lombok-map-build/assemble.mjs');
  if (!asm.includes('land_product.js') || !asm.includes('replaceRenderLandPanel')) {
    hard.push('assemble.mjs missing land_product inject');
  }
  if (!asm.includes('land_hover.js') || !asm.includes('injectLandHover') || !asm.includes('land hover OK')) {
    hard.push('assemble.mjs missing land_hover inject');
  }
  if (!asm.includes('place UX') || !asm.includes('hopAdjacentArea') || !asm.includes('focusMapOnArea')) {
    hard.push('assemble.mjs missing place UX post-assert (hop/focus/folio/close)');
  }
  if (!asm.includes('placeShareUrl') || !asm.includes('data-place-share') || !asm.includes('place share')) {
    hard.push('assemble.mjs missing place-share post-assert');
  }
  if (!asm.includes('notifyAtlasParent') || !asm.includes('atlasBridge') || !asm.includes('areaName')) {
    hard.push('assemble.mjs missing atlas bridge post-assert');
  }
  if (!asm.includes('OVERRIDES') || !/verified:\s*ov\?\.verified/.test(asm)) {
    hard.push('assemble.mjs missing OVERRIDES / verified parity with patch.mjs');
  }
  // Chrome remaps must track live Bali (78 places, Compare, no zoning required)
  if (!asm.includes('seventy-eight places') || !asm.includes('Seventy-Eight')) {
    hard.push('assemble.mjs missing seventy-eight / Seventy-Eight chrome remaps');
  }
  if (!asm.includes('resolveBaliSrc') || !asm.includes('BALI_SRC')) {
    hard.push('assemble.mjs missing local Bali SRC resolve (BALI_SRC / pulau-bali)');
  }
  // OVERRIDES field-scoped FACTORS (verified-only must not zero land factor)
  if (!asm.includes('fL = ov?.land') && !asm.includes('const fL = ov?.land')) {
    hard.push('assemble.mjs missing field-scoped FACTORS (fL/fR/fV)');
  }
  try {
    const pricing = read('lombok-map-build/data/pricing.mjs');
    if (!/praya:\s*\{[\s\S]*?verified:\s*'2026-08'/.test(pricing)) {
      hard.push('pricing.mjs missing praya verified override');
    }
    if (!/senggigi:[\s\S]*?land:\s*\[\s*11000\s*,\s*27000\s*\]/.test(pricing)) {
      soft.push('pricing.mjs senggigi land override not 11–27k near-coast');
    }
  } catch (e) {
    soft.push('pricing.mjs check: ' + e.message);
  }
  if (asm.includes("mustReplace(H, /<button[^>]*data-mode-btn=\"zoning\"") &&
      !asm.includes('data-mode-btn="zoning"/.test')) {
    soft.push('assemble.mjs still hard-requires zoning nav button');
  }
  if (asm.includes("grid-template-columns: repeat(4, minmax(0, 1fr))") &&
      !asm.includes('Keep 5-col')) {
    soft.push('assemble.mjs may collapse nav to 4 cols (drops Compare)');
  }
  // Live Bali anchors the builders expect
  const bali = read('pulau-bali/index.html');
  if (!bali.includes('from seventy-eight places') && !bali.includes('from thirteen places')) {
    soft.push('Bali masthead place-count string unknown to assemble');
  }
  // Optional dry-run artifact from local assemble
  const outP = path.join(ROOT, 'lombok-map-build/out/site/index.html');
  if (fs.existsSync(outP)) {
    const out = fs.readFileSync(outP, 'utf8');
    if (!out.includes('Mandalika corridor') || !out.includes('SOUTH_SURF')) {
      soft.push('assemble out/site missing Lombok product panel (re-run assemble.mjs)');
    }
    if (!/Fifty-three places|fifty-three places/.test(out) || /Seventy-eight places/.test(out)) {
      soft.push('assemble out/site place-count chrome wrong');
    }
    // Stale assemble artifacts (pre place-UX era) should not be promoted to live
    if (!/function hopAdjacentArea/.test(out) || !/function focusMapOnArea/.test(out)) {
      soft.push('assemble out/site missing place UX (re-run npm run assemble)');
    }
    if (!/id="folioName"/.test(out) || !/close-area/.test(out)) {
      soft.push('assemble out/site missing folioName / close-area (re-run assemble)');
    }
  }
} catch (e) {
  hard.push('lombok assemble durability: ' + e.message);
}

// Sumba build: folio remap + Compare ledger inject (survives Bali template strip)
try {
  const py = read('pulau-sumba/build/build_sumba.py');
  if (!py.includes('Seventy-Eight') || !py.includes('Seventy-eight places')) {
    hard.push('build_sumba.py missing Seventy-Eight / seventy-eight remaps');
  }
  if (!py.includes('id="ledger"') || !py.includes('initLedger')) {
    hard.push('build_sumba.py missing ledger post-build guard');
  }
  if (!py.includes('inject_ledger.mjs')) {
    hard.push('build_sumba.py missing inject_ledger post-step');
  }
  if (!py.includes('place UX') || !py.includes('wire_place_ux') || !py.includes('hopAdjacentArea')) {
    hard.push('build_sumba.py missing place UX / wire_place_ux post-assert');
  }
  if (!py.includes('placeShare') || !py.includes('placeShareUrl') || !py.includes('data-place-share')) {
    hard.push('build_sumba.py missing place-share in place UX post-assert');
  }
  if (!py.includes('wire_atlas_bridge') || !py.includes('replaceState')) {
    hard.push('build_sumba.py missing atlas bridge / wire_atlas_bridge post-assert');
  }
  if (!py.includes('land_product.js') || !py.includes('renderLandPanel')) {
    hard.push('build_sumba.py missing land_product.js inject');
  }
  if (!py.includes('land_hover.js') || !py.includes('injected honest land hover')) {
    hard.push('build_sumba.py missing land_hover.js inject');
  }
  // Ocean USU stack on rebuild (never width=100% / paper % wash)
  if (!py.includes('ocean-stack') || !py.includes('oceanHorizon') || !py.includes('-400')) {
    hard.push('build_sumba.py missing USU ocean-stack SVG emit');
  }
  if (!py.includes('gradientUnits="userSpaceOnUse"') || !py.includes('#6aadc0')) {
    hard.push('build_sumba.py missing USU blue oceanWash');
  }
  // Bad emit patterns (not validator source strings)
  if (/id="oceanWash"\s+cx="50%"/.test(py) || /id="oceanWash"[^>]*r="70%"/.test(py)) {
    hard.push('build_sumba.py still emits % oceanWash (evaporates under zoom)');
  }
  if (/id="oceanWash"[\s\S]{0,200}stop-color="#f8f0dc"/.test(py)) {
    hard.push('build_sumba.py oceanWash still paper-tone');
  }
  if (/class="ocean-wash"[^>]*width="100%"/.test(py)) {
    hard.push('build_sumba.py still emits 100% ocean-wash rect');
  }
  if (!py.includes('oceanWash missing') || !py.includes('100% size')) {
    hard.push('build_sumba.py missing ocean USU post-validate');
  }
  const injPath = path.join(ROOT, 'pulau-sumba/build/inject_ledger.mjs');
  if (!fs.existsSync(injPath)) hard.push('sumba inject_ledger.mjs missing');
  else {
    const inj = fs.readFileSync(injPath, 'utf8');
    if (!inj.includes('ledger.css') || !inj.includes('init_ledger.js')) {
      hard.push('sumba inject_ledger.mjs missing fragment refs');
    }
  }
  for (const frag of ['ledger.css', 'ledger.html', 'init_ledger.js', 'compare_btn.html']) {
    const p = path.join(ROOT, 'pulau-sumba/build/ledger', frag);
    if (!fs.existsSync(p)) hard.push(`sumba ledger fragment missing: ${frag}`);
  }
  const initJsPath = path.join(ROOT, 'pulau-sumba/build/ledger/init_ledger.js');
  if (fs.existsSync(initJsPath)) {
    const initJs = fs.readFileSync(initJsPath, 'utf8');
    if (!initJs.includes('Core mid') && !initJs.includes('segmid')) {
      hard.push('sumba init_ledger.js missing Core mid / segmid');
    }
  }
  const liveSumba = read('pulau-sumba/index.html');
  if (!liveSumba.includes('id="ledger"') || !liveSumba.includes('(function initLedger()')) {
    hard.push('sumba live missing Compare ledger');
  }
  const lpPath = path.join(ROOT, 'pulau-sumba/build/land_product.js');
  if (!fs.existsSync(lpPath)) hard.push('sumba land_product.js missing');
  else {
    const lp = fs.readFileSync(lpPath, 'utf8');
    if (!lp.includes('function renderLandPanel') || !lp.includes('takeover__share')) {
      hard.push('sumba land_product.js missing renderLandPanel / place-share');
    }
    if (/Canggu-belt|CANGGU_PRIME/.test(lp)) hard.push('sumba land_product.js has Bali product keys');
  }
  const hvPath = path.join(ROOT, 'pulau-sumba/build/land_hover.js');
  if (!fs.existsSync(hvPath)) hard.push('sumba land_hover.js missing');
  else {
    const hv = fs.readFileSync(hvPath, 'utf8');
    if (!hv.includes('★ front') || !hv.includes('core') || !hv.includes('interior')) {
      hard.push('sumba land_hover.js missing front/core/interior tags');
    }
  }
} catch (e) {
  hard.push('sumba folio durability: ' + e.message);
}

// Live ↔ land_product.js drift (rebuild inject would wipe unexported live edits)
try {
  const exp = path.join(ROOT, 'lombok-map-build/export_land_product.mjs');
  if (!fs.existsSync(exp)) {
    hard.push('export_land_product.mjs missing (land_product re-export harness)');
  } else {
    const r = spawnSync(process.execPath, [exp], {
      encoding: 'utf8',
      cwd: ROOT,
    });
    if (r.status !== 0) {
      hard.push(
        'export_land_product dry-run failed: ' +
          ((r.stderr || r.stdout || '') + '').toString().slice(0, 240)
      );
    } else {
      const out = (r.stdout || '') + (r.stderr || '');
      if (/DRIFT:|\"drift\":\s*true/.test(out) || /"drifted":\s*\[[^\]]+/.test(out) && !/"drifted":\s*\[\s*\]/.test(out)) {
        soft.push('land_product drift vs live — run npm run export:land-product');
      }
    }
  }
} catch (e) {
  soft.push('land_product drift check: ' + e.message);
}

// Lombok patch.mjs: local DEPLOYED resolve (live sheet fallback) + place UX
try {
  const patch = read('lombok-map-build/patch.mjs');
  if (!patch.includes('resolveDeployed') || !patch.includes('pulau-lombok-cloudflare-ready')) {
    hard.push('patch.mjs missing resolveDeployed → live Lombok fallback');
  }
  if (!patch.includes('fL = ov?.land') && !patch.includes('const fL = ov?.land')) {
    hard.push('patch.mjs missing field-scoped FACTORS (fL)');
  }
  if (!patch.includes('site-patched.html')) {
    soft.push('patch.mjs output path unexpected');
  }
  if (!patch.includes('place UX') || !patch.includes('hopAdjacentArea') || !patch.includes('focusMapOnArea')) {
    hard.push('patch.mjs missing place UX post-assert (hop/focus/folio/close)');
  }
  if (!patch.includes('placeShareUrl') || !patch.includes('data-place-share') || !patch.includes('place share')) {
    hard.push('patch.mjs missing place-share post-assert');
  }
  if (!patch.includes('notifyAtlasParent') || !patch.includes('atlasBridge') || !patch.includes('areaName')) {
    hard.push('patch.mjs missing atlas bridge post-assert');
  }
  if (!patch.includes('land_hover.js') || !patch.includes('land hover') || !patch.includes('★ front')) {
    hard.push('patch.mjs missing land_hover inject / assert');
  }
  // Optional dry-run artifact — stale pre-place-UX patches must not be promoted
  const patchedP = path.join(ROOT, 'lombok-map-build/out/site-patched.html');
  if (fs.existsSync(patchedP)) {
    const phtml = fs.readFileSync(patchedP, 'utf8');
    if (!/function hopAdjacentArea/.test(phtml) || !/function focusMapOnArea/.test(phtml)) {
      soft.push('patch out/site-patched missing place UX (re-run npm run patch)');
    }
    if (!/id="folioName"/.test(phtml) || !/close-area/.test(phtml)) {
      soft.push('patch out/site-patched missing folioName / close-area (re-run patch)');
    }
  }
} catch (e) {
  hard.push('lombok patch durability: ' + e.message);
}

// Lombok pricing.mjs ↔ live PRICING parity (near bands + verified)
try {
  const parityPath = path.join(ROOT, 'lombok-map-build/parity_pricing.mjs');
  if (!fs.existsSync(parityPath)) {
    soft.push('parity_pricing.mjs missing');
  } else {
    const r = spawnSync(process.execPath, [parityPath], {
      encoding: 'utf8',
      cwd: path.join(ROOT, 'lombok-map-build'),
    });
    if (r.status !== 0) {
      hard.push('parity_pricing failed: ' + (r.stderr || r.stdout || '').toString().slice(0, 240));
    }
  }
} catch (e) {
  soft.push('parity_pricing run: ' + e.message);
}

// Gili / Sumba / Sumbawa land_meta & areas_content ↔ live
try {
  const metaPath = path.join(ROOT, 'lombok-map-build/parity_land_meta.mjs');
  if (!fs.existsSync(metaPath)) {
    soft.push('parity_land_meta.mjs missing');
  } else {
    const r = spawnSync(process.execPath, [metaPath], {
      encoding: 'utf8',
      cwd: path.join(ROOT, 'lombok-map-build'),
    });
    if (r.status !== 0) {
      hard.push('parity_land_meta failed: ' + (r.stderr || r.stdout || '').toString().slice(0, 280));
    }
  }
} catch (e) {
  soft.push('parity_land_meta run: ' + e.message);
}

// Place UX wire harness (hop / focus / folio / close-area / place-share durability)
try {
  const wirePath = path.join(ROOT, 'lombok-map-build/wire_place_ux.mjs');
  if (!fs.existsSync(wirePath)) soft.push('wire_place_ux.mjs missing');
  else {
    const pkg = read('lombok-map-build/package.json');
    if (!pkg.includes('wire:place')) soft.push('package.json missing wire:place script');
    const wireSrc = read('lombok-map-build/wire_place_ux.mjs');
    if (!wireSrc.includes('patch_land_share') || !wireSrc.includes('placeShare')) {
      hard.push('wire_place_ux.mjs missing place-share audit / patch_land_share');
    }
    if (!fs.existsSync(path.join(ROOT, 'lombok-map-build/patch_land_share.mjs'))) {
      hard.push('patch_land_share.mjs missing');
    }
    // Dry audit only via running wire (noop if present)
    const r = spawnSync(process.execPath, [wirePath], {
      encoding: 'utf8',
      cwd: ROOT,
    });
    if (r.status !== 0) {
      soft.push('wire_place_ux failed: ' + (r.stderr || r.stdout || '').toString().slice(0, 200));
    }
  }
} catch (e) {
  soft.push('wire_place_ux check: ' + e.message);
}

// Live → source re-sync harness (fixes drift flagged by parity_land_meta)
try {
  const syncPath = path.join(ROOT, 'lombok-map-build/sync_land_meta.mjs');
  if (!fs.existsSync(syncPath)) soft.push('sync_land_meta.mjs missing');
  else {
    const pkg = read('lombok-map-build/package.json');
    if (!pkg.includes('sync:meta')) soft.push('package.json missing sync:meta script');
    // Dry-run: soft-warn if source has drifted from live (parity may still pass)
    const r = spawnSync(process.execPath, [syncPath], {
      encoding: 'utf8',
      cwd: ROOT,
    });
    if (r.status !== 0) soft.push('sync_land_meta dry-run exit ' + r.status);
    else {
      const out = (r.stdout || '') + (r.stderr || '');
      if (
        /"bandDrift":\s*[1-9]/.test(out) ||
        /"verifiedDrift":\s*[1-9]/.test(out) ||
        /"landNearWouldUpdate":\s*[1-9]/.test(out) ||
        /"missingMeta":\s*[1-9]/.test(out) ||
        /"tenureDrift":\s*[1-9]/.test(out)
      ) {
        soft.push('sync_land_meta dry-run: source drift vs live — run npm run sync:meta');
      }
    }
  }
} catch (e) {
  soft.push('sync_land_meta check: ' + e.message);
}

// Sumbawa rebuild durability: Compare ledger must survive build.py via inject_ledger
try {
  const inj = read('sumbawa-map/build/inject_ledger.mjs');
  const py = read('sumbawa-map/build/build.py');
  if (!inj.includes('ledger.css') || !inj.includes('init_ledger.js')) {
    hard.push('sumbawa inject_ledger.mjs missing fragment refs');
  }
  if (!py.includes('inject_ledger.mjs')) {
    hard.push('sumbawa build.py missing inject_ledger post-step');
  }
  if (!py.includes('wire_place_ux') || !py.includes('place UX')) {
    hard.push('sumbawa build.py missing place UX / wire_place_ux post-step');
  }
  if (!py.includes('placeShare') || !py.includes('placeShareUrl') || !py.includes('data-place-share')) {
    hard.push('sumbawa build.py missing place-share in place UX post-assert');
  }
  if (!py.includes('wire_atlas_bridge') || !py.includes('replaceState') || !py.includes('atlas bridge')) {
    hard.push('sumbawa build.py missing atlas bridge / wire_atlas_bridge post-assert');
  }
  // Product-aware land panel inject (mirrors Sumba land_product / Lombok assemble)
  const lpPath = path.join(ROOT, 'sumbawa-map/build/land_product.js');
  if (!fs.existsSync(lpPath)) {
    hard.push('sumbawa land_product.js missing');
  } else {
    const lp = fs.readFileSync(lpPath, 'utf8');
    if (!lp.includes('WEST_SURF') || !lp.includes('maluk') || !lp.includes('function renderLandPanel')) {
      hard.push('sumbawa land_product.js missing WEST_SURF / maluk / renderLandPanel');
    }
    if (/Canggu-belt|CANGGU_PRIME|Echo Beach/.test(lp)) {
      hard.push('sumbawa land_product.js has Bali product keys');
    }
  }
  if (!py.includes('land_product.js') || !py.includes('WEST_SURF') || !py.includes('injected product-aware')) {
    hard.push('sumbawa build.py missing land_product.js inject');
  }
  // Ocean USU stack on rebuild (never width=100% / paper % wash)
  if (!py.includes('ocean-stack') || !py.includes('oceanHorizon') || !py.includes('-400')) {
    hard.push('sumbawa build.py missing USU ocean-stack SVG emit');
  }
  if (/ocean-wash"[^>]*width="100%"/.test(py) || py.includes("width=\"100%\" height=\"100%\"")) {
    // gen_svg must not use 100% ocean rects
    if (/ocean-wash.*width=.100%|width=.100%.*height=.100%.*dots/.test(py.replace(/\s+/g, ' '))) {
      hard.push('sumbawa build.py still emits 100% ocean rects');
    }
  }
  if (!py.includes('userSpaceOnUse') || !py.includes('oceanWash missing')) {
    hard.push('sumbawa build.py missing ocean USU post-validate');
  }
  const tpl = read('sumbawa-map/build/template/pulau-engine.html');
  if (!/id="oceanWash"[^>]*gradientUnits="userSpaceOnUse"/.test(tpl)) {
    hard.push('sumbawa template oceanWash missing userSpaceOnUse');
  }
  if (/id="oceanWash"[^>]*(cx="50%"|r="70%")/.test(tpl) || /oceanWash[\s\S]{0,180}#f8f0dc/.test(tpl)) {
    hard.push('sumbawa template oceanWash still % or paper-tone');
  }
  if (!tpl.includes('class="ocean-stack"') || !tpl.includes('oceanHorizon')) {
    hard.push('sumbawa template missing ocean-stack / oceanHorizon');
  }
  // Honest land hover inject (front / core / interior) — same as Sumba
  const hoverPath = path.join(ROOT, 'sumbawa-map/build/land_hover.js');
  if (!fs.existsSync(hoverPath)) {
    hard.push('sumbawa land_hover.js missing');
  } else {
    const hv = fs.readFileSync(hoverPath, 'utf8');
    if (!hv.includes('★ front') || !hv.includes('core') || !hv.includes('interior')) {
      hard.push('sumbawa land_hover.js missing front/core/interior tags');
    }
  }
  if (!py.includes('land_hover.js') || !py.includes('injected honest land hover')) {
    hard.push('sumbawa build.py missing land_hover.js inject');
  }
  for (const frag of ['ledger.css', 'ledger.html', 'init_ledger.js', 'compare_btn.html']) {
    const p = path.join(ROOT, 'sumbawa-map/build/ledger', frag);
    if (!fs.existsSync(p)) hard.push(`sumbawa ledger fragment missing: ${frag}`);
  }
  const initJs = read('sumbawa-map/build/ledger/init_ledger.js');
  if (!initJs.includes('Core mid') && !initJs.includes('segmid')) {
    hard.push('sumbawa init_ledger.js missing Core mid / segmid');
  }
  // live must still have ledger (atlas sheet)
  const sw = read('sumbawa-map/index.html');
  if (!sw.includes('id="ledger"') || !sw.includes('(function initLedger()')) {
    hard.push('sumbawa live missing Compare ledger');
  }
  // Chrome remaps accept frozen tpl (13/77) AND live-Bali 78 if template rebased
  if (!py.includes('seventy-eight places') || !py.includes('Seventy-Eight')) {
    hard.push('sumbawa build.py missing seventy-eight / Seventy-Eight chrome remaps');
  }
  if (!py.includes('The price of the ground') || !py.includes('product segments')) {
    soft.push('sumbawa build.py land tagline remap coverage weak');
  }
  if (!py.includes('Seventy-eight') || !/leftover:.*Seventy-eight|Seventy-eight/.test(py)) {
    // validation list should reject leftover 78 chrome
    if (!py.includes('"Seventy-eight"') && !py.includes("'Seventy-eight'")) {
      soft.push('sumbawa build.py validate may not catch Seventy-eight leftovers');
    }
  }
} catch (e) {
  hard.push('sumbawa ledger durability: ' + e.message);
}

// Gili build path durability: gen_page → inject_ledger (Core mid)
try {
  const inj = read('gili-islands/build/inject_ledger.mjs');
  const gen = read('gili-islands/build/gen_page.py');
  if (!inj.includes('ledger.css') || !inj.includes('init_ledger.js')) {
    hard.push('gili inject_ledger.mjs missing fragment refs');
  }
  if (!gen.includes('inject_ledger.mjs')) {
    hard.push('gili gen_page.py missing inject_ledger post-step');
  }
  if (!gen.includes('place UX') || !gen.includes('wire_place_ux') || !gen.includes('hopAdjacentArea')) {
    hard.push('gili gen_page.py missing place UX / wire_place_ux post-assert');
  }
  if (!gen.includes('placeShare') || !gen.includes('placeShareUrl') || !gen.includes('data-place-share')) {
    hard.push('gili gen_page.py missing place-share in place UX post-assert');
  }
  if (!gen.includes('wire_atlas_bridge') || !gen.includes('replaceState') || !gen.includes('atlas bridge')) {
    hard.push('gili gen_page.py missing atlas bridge / wire_atlas_bridge post-assert');
  }
  for (const frag of ['ledger.css', 'ledger.html', 'init_ledger.js', 'compare_btn.html']) {
    const p = path.join(ROOT, 'gili-islands/build/ledger', frag);
    if (!fs.existsSync(p)) hard.push(`gili ledger fragment missing: ${frag}`);
  }
  const initJs = read('gili-islands/build/ledger/init_ledger.js');
  if (!initJs.includes('Core mid') && !initJs.includes('segmid')) {
    hard.push('gili init_ledger.js missing Core mid / segmid');
  }
  const live = read('gili-islands/index.html');
  if (!live.includes('id="ledger"') || !live.includes('(function initLedger()')) {
    hard.push('gili live missing Compare ledger');
  }
  // build/ sheet (if present) should have ledger after inject + place UX from template
  const buildP = path.join(ROOT, 'gili-islands/build/index.html');
  if (fs.existsSync(buildP)) {
    const b = fs.readFileSync(buildP, 'utf8');
    if (!b.includes('id="ledger"') || !b.includes('(function initLedger()')) {
      soft.push('gili build/index.html missing ledger (run inject_ledger.mjs)');
    } else if (!b.includes('Core mid') && !b.includes('segmid')) {
      soft.push('gili build/index.html ledger missing Core mid');
    }
    if (!/function hopAdjacentArea/.test(b) || !/function focusMapOnArea/.test(b)) {
      soft.push('gili build/index.html missing place UX hop/focus');
    }
    if (!/id="folioName"/.test(b) || !/close-area/.test(b)) {
      soft.push('gili build/index.html missing folioName / close-area');
    }
    if (!/function notifyAtlasParent/.test(b) || !/history\.replaceState/.test(b)) {
      soft.push('gili build/index.html missing atlas bridge');
    }
    if (!/function placeShareUrl/.test(b) || !/data-place-share/.test(b)) {
      soft.push('gili build/index.html missing place-share');
    }
    if (!/★ front/.test(b) || !/· core/.test(b)) {
      soft.push('gili build/index.html missing honest land hover tags');
    }
    // Ocean under zoom: USU blue wash, never paper-tone % OBB gradient
    if (!/id="oceanWash"[^>]*gradientUnits="userSpaceOnUse"/.test(b)) {
      hard.push('gili build/index.html oceanWash missing userSpaceOnUse');
    }
    if (/id="oceanWash"[^>]*(cx="50%"|r="70%")/.test(b) || /oceanWash[\s\S]{0,180}#f8f0dc/.test(b)) {
      hard.push('gili build/index.html oceanWash still % or paper-tone (rebuild ocean regression)');
    }
    if (!b.includes('class="ocean-stack"') || !b.includes('oceanHorizon')) {
      soft.push('gili build/index.html missing full ocean-stack (horizon/shallow)');
    }
  }
  // gen_page must emit USU ocean (not paper % wash)
  if (!gen.includes('gradientUnits="userSpaceOnUse"') || !gen.includes('ocean-stack')) {
    hard.push('gili gen_page.py missing USU ocean-stack emit');
  }
  if (gen.includes('cx="50%" cy="48%" r="70%"') && gen.includes('oceanWash')) {
    hard.push('gili gen_page.py still emits % oceanWash (evaporates under zoom)');
  }
  if (gen.includes('#f8f0dc') && /oceanWash[\s\S]{0,120}#f8f0dc/.test(gen)) {
    hard.push('gili gen_page.py oceanWash still paper-tone');
  }
} catch (e) {
  hard.push('gili ledger durability: ' + e.message);
}

function get(urlPath) {
  return new Promise((resolve) => {
    const req = http.get(
      { hostname: '127.0.0.1', port: PORT, path: urlPath, timeout: 4000 },
      (res) => {
        res.resume();
        resolve(res.statusCode);
      }
    );
    req.on('error', () => resolve(0));
    req.on('timeout', () => {
      req.destroy();
      resolve(0);
    });
  });
}

async function httpSmoke() {
  if (!DO_HTTP) return { skipped: true, results: [] };
  const urls = [
    '/',
    '/index.html',
    '/view.html?sheet=bali&mode=land&area=canggu',
    '/view.html?sheet=lombok&mode=land&area=kuta_lombok',
    '/view.html?sheet=sumbawa&mode=land&area=maluk',
    '/view.html?sheet=sumba&mode=land&area=nihiwatu',
    '/view.html?sheet=gili&mode=land&area=tra_sunset',
    '/view.html?sheet=bali&mode=compare',
    '/view.html?sheet=lombok&mode=compare',
    '/view.html?sheet=sumbawa&mode=compare',
    '/view.html?sheet=sumba&mode=compare',
    '/view.html?sheet=gili&mode=compare',
    '/view.html?sheet=bali-zoning&lat=-8.6597&lon=115.1300&z=600&area=canggu&key=canggu',
    '/gili-islands/build/index.html?mode=land',
  ];
  // Friendly paths (serve.json + Cloudflare _redirects) — expect 302 (or 301)
  const friendly = ['/bali', '/lombok', '/sumbawa', '/sumba', '/gili', '/zoning'];
  const results = [];
  for (const u of urls) {
    const code = await get(u);
    results.push({ u, code });
    if (code !== 200) hard.push(`HTTP ${code} ${u}`);
  }
  for (const u of friendly) {
    const code = await get(u);
    results.push({ u, code });
    if (code !== 302 && code !== 301 && code !== 200) {
      // 0 = serve down (other checks already soft/hard elsewhere via 200 list)
      if (code === 0) soft.push(`HTTP friendly path unreachable (serve down?): ${u}`);
      else hard.push(`HTTP ${code} friendly ${u} (want 302 via serve.json redirects)`);
    }
  }
  return { skipped: false, results };
}

const httpResult = await httpSmoke();

const summary = {
  root: ROOT,
  places: placeSum,
  hard: hard.length,
  soft: soft.length,
  rows,
  hardIssues: hard,
  softIssues: soft,
  http: httpResult.skipped
    ? 'skipped'
    : {
        // 200 pages + 302/301 friendly-path redirects both count as healthy
        ok: httpResult.results.filter((r) => r.code === 200 || r.code === 302 || r.code === 301).length,
        fail: httpResult.results.filter((r) => r.code !== 200 && r.code !== 302 && r.code !== 301).length,
      },
};

console.log(JSON.stringify(summary, null, 2));
for (const r of rows) {
  console.log(
    r.key.padEnd(8),
    `land=${r.land}`,
    `usu=${r.usu}`,
    `obb=${r.obb}`,
    `dash=${r.dash}`,
    `bridge=${r.bridge}`,
    `product=${r.product}`,
    `segkey=${r.segkey}`
  );
}
console.log(
  `SUMMARY places=${placeSum} hard=${hard.length} soft=${soft.length}` +
    (httpResult.skipped
      ? ' http=skipped'
      : ` http=${summary.http.ok}/${summary.http.ok + summary.http.fail}`)
);

if (hard.length) process.exitCode = 1;
