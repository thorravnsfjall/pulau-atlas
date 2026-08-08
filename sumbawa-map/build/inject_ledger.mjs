/**
 * Post-build: inject Compare / Ledger into sumbawa-map/index.html if missing.
 * Fragments live in build/ledger/ (extracted from a known-good live sheet).
 *
 * Run from anywhere:
 *   node sumbawa-map/build/inject_ledger.mjs
 *   node inject_ledger.mjs   (cwd = build/)
 *
 * Idempotent: exits 0 when id="ledger" + initLedger already present.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..'); // sumbawa-map/
const DST_PATH = path.join(ROOT, 'index.html');
const LEDGER_DIR = path.join(HERE, 'ledger');

function mustRead(rel) {
  const p = path.join(LEDGER_DIR, rel);
  if (!fs.existsSync(p)) throw new Error('missing fragment ' + p);
  return fs.readFileSync(p, 'utf8');
}

let DST = fs.readFileSync(DST_PATH, 'utf8');

if (DST.includes('id="ledger"') && DST.includes('(function initLedger()')) {
  console.log('inject_ledger: already present — skip');
  process.exit(0);
}

const CSS = mustRead('ledger.css');
const HTML = mustRead('ledger.html');
const JS = mustRead('init_ledger.js');
const BTN = mustRead('compare_btn.html');

if (!CSS.includes('.ledger') || !CSS.includes('body[data-mode="compare"]')) {
  throw new Error('ledger.css weak');
}
if (!JS.includes('segmid') && !JS.includes('Core mid')) {
  throw new Error('init_ledger.js missing Core mid / segmid');
}

// ── CSS before </style> ──────────────────────────────────────────
const si = DST.lastIndexOf('</style>');
if (si < 0) throw new Error('no </style>');
DST = DST.slice(0, si) + '\n' + CSS + '\n' + DST.slice(si);
console.log('CSS', CSS.length);

// ── Compare nav button after Land ────────────────────────────────
if (!DST.includes('data-mode-btn="compare"')) {
  const landBtn = DST.indexOf('data-mode-btn="land"');
  if (landBtn < 0) throw new Error('land nav button missing');
  const landClose = DST.indexOf('</button>', landBtn) + '</button>'.length;
  DST = DST.slice(0, landClose) + '\n' + BTN + DST.slice(landClose);
  console.log('Compare btn');
}

// ── HTML section before main script ──────────────────────────────
const modeScript = DST.indexOf('function initModeSwitcher');
if (modeScript < 0) throw new Error('initModeSwitcher not found');
const scriptTag = DST.lastIndexOf('<script', modeScript);
if (scriptTag < 0) throw new Error('script tag before initModeSwitcher not found');
DST = DST.slice(0, scriptTag) + '\n' + HTML + '\n' + DST.slice(scriptTag);
console.log('HTML', HTML.length);

// ── initLedger JS before </script> of mode script block ──────────
// Re-find after HTML insert
const modeScript2 = DST.indexOf('function initModeSwitcher');
const scriptEnd = DST.indexOf('</script>', modeScript2);
if (scriptEnd < 0) throw new Error('script end not found');
// Fix map id if fragment hard-codes a map selector
let js = JS;
const mapId = (DST.match(/id="([^"]*[Mm]ap)"/) || [])[1] || 'baliMap';
js = js
  .replace(/#baliMap/g, '#' + mapId)
  .replace(/#lombokMap/g, '#' + mapId)
  .replace(/#sumbawaMap/g, '#' + mapId);
DST = DST.slice(0, scriptEnd) + '\n' + js + '\n' + DST.slice(scriptEnd);
console.log('JS', js.length, 'mapId', mapId);

// ── Mode wiring ──────────────────────────────────────────────────
if (!DST.includes("mode !== 'compare') buildLegend")) {
  if (DST.includes("if (mode !== 'discover') buildLegend(mode);")) {
    DST = DST.replace(
      "if (mode !== 'discover') buildLegend(mode);",
      "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);"
    );
    console.log('buildLegend skip compare');
  }
}
DST = DST.replace(
  "if (mode !== 'discover') buildLegend(mode);\n    // Don't re-render takeover",
  "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);\n    // Don't re-render takeover"
);

// TAGLINES compare
if (!/\bcompare\s*:/.test(DST.slice(DST.indexOf('const TAGLINES') || 0, (DST.indexOf('const TAGLINES') || 0) + 600))) {
  const landLine =
    "land:     'Forty-one places.<br/>Land bands · tenure · product segments.',";
  if (DST.includes(landLine) && !DST.includes("compare:  'Every place")) {
    DST = DST.replace(
      landLine,
      landLine + "\n        compare:  'Every place, every number.<br/>One honest ledger.',"
    );
    console.log('tagline compare');
  }
}

// Keyboard + URL deep-link
if (DST.includes("const modeMap = { '1': 'discover'")) {
  DST = DST.replace(
    /const modeMap = \{ '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land',?\s*\};/,
    "const modeMap = { '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land', '5': 'compare' };"
  );
  console.log('modeMap 5');
}
if (DST.includes("['discover','rental','buying','land'].includes(requestedMode)")) {
  DST = DST.replace(
    "['discover','rental','buying','land'].includes(requestedMode)",
    "['discover','rental','buying','land','compare'].includes(requestedMode)"
  );
  console.log('URL compare');
}

fs.writeFileSync(DST_PATH, DST);

// syntax check
let ok = true;
let i = 0;
while ((i = DST.indexOf('<script', i)) >= 0) {
  const a = DST.indexOf('>', i) + 1;
  const b = DST.indexOf('</script>', a);
  if (b < 0) break;
  const s = DST.slice(a, b);
  if (s.length > 200 && !DST.slice(i, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      ok = false;
      console.error('SYNTAX', e.message.slice(0, 200));
    }
  }
  i = b + 1;
}

console.log('DONE', {
  size: DST.length,
  ledger: DST.includes('id="ledger"'),
  compare: DST.includes('data-mode-btn="compare"'),
  init: DST.includes('(function initLedger()'),
  coreMid: DST.includes('Core mid'),
  segmid: DST.includes("id:'segmid'") || DST.includes('segmid'),
  syn: ok,
});
if (!ok) process.exit(1);
if (!DST.includes('id="ledger"') || !DST.includes('(function initLedger()')) process.exit(1);
