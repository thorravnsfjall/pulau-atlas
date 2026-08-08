/**
 * Port Compare ledger (with Near mid + Tenure) from Sumba sheet → Lombok.
 * Surgical: CSS chunks, nav button, HTML section, initLedger IIFE, mode wiring.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');
const DST_PATH = path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html');
let DST = fs.readFileSync(DST_PATH, 'utf8');

if (DST.includes('id="ledger"') && DST.includes('(function initLedger()')) {
  console.log('Already has ledger — abort');
  process.exit(0);
}

function between(H, startMark, endMark) {
  const a = H.indexOf(startMark);
  if (a < 0) throw new Error('missing start ' + startMark.slice(0, 40));
  const b = H.indexOf(endMark, a);
  if (b < 0) throw new Error('missing end ' + endMark.slice(0, 40));
  return H.slice(a, b);
}

// ── 1) CSS: three ledger-related chunks from Sumba ───────────────
const css1 = between(
  SRC,
  '/* ============================================================\n   THE LEDGER',
  '/* ============================================================\n   ACTIVITY BADGES'
);
const css2 = between(
  SRC,
  '/* Ledger section tabs */',
  '/* ============================================================\n   FLOURISHES'
);
const css3 = between(
  SRC,
  '/* Ledger v3 — charts, insights, picks, radar */',
  '/* Plat II cross-link inside the area takeover'
);

const CSS = `\n${css1}\n${css2}\n${css3}\n`;

// Insert before </style>
if (!DST.includes('THE LEDGER')) {
  const si = DST.lastIndexOf('</style>');
  if (si < 0) throw new Error('no </style>');
  DST = DST.slice(0, si) + CSS + DST.slice(si);
  console.log('CSS inserted', CSS.length);
} else console.log('CSS already present');

// ── 2) Compare nav button after Land ─────────────────────────────
const landBtnEnd = DST.indexOf('data-mode-btn="land"');
if (landBtnEnd < 0) throw new Error('no land btn');
// find closing </button> of land, then insert compare
const landBtnClose = DST.indexOf('</button>', landBtnEnd);
const afterLand = landBtnClose + '</button>'.length;
if (!DST.includes('data-mode-btn="compare"')) {
  const compareBtn = `
    <button class="pagenav__btn" data-mode-btn="compare" role="tab" aria-selected="false">
      <span class="pagenav__label">Compare</span>
      <span class="pagenav__sub">the ledger</span>
    </button>`;
  DST = DST.slice(0, afterLand) + compareBtn + DST.slice(afterLand);
  console.log('Compare button added');
}

// ── 3) Ledger HTML section from Sumba ────────────────────────────
const html = between(
  SRC,
  '<section class="ledger" id="ledger"',
  '</section>'
) + '</section>\n';

// Insert before closing body or after main stage — prefer after .frame or before scripts
// Sumba places it near end of body content; Lombok: before first <script> that is large, after stage
if (!DST.includes('id="ledger"')) {
  // insert before the primary application script — look for <script> after </main> or after stage
  let insertAt = DST.indexOf('</main>');
  if (insertAt > 0) insertAt = DST.indexOf('>', insertAt) + 1;
  else {
    // after frame
    insertAt = DST.indexOf('</div><!-- /frame');
    if (insertAt < 0) {
      // before first inline script with PRICING
      insertAt = DST.indexOf('const PRICING');
      insertAt = DST.lastIndexOf('<script', insertAt);
    } else {
      insertAt = DST.indexOf('>', insertAt) + 1;
    }
  }
  // safer: insert right before `<script>` that contains initModeSwitcher
  const modeScript = DST.indexOf('function initModeSwitcher');
  const scriptTag = DST.lastIndexOf('<script', modeScript);
  insertAt = scriptTag;
  DST = DST.slice(0, insertAt) + '\n' + html + '\n' + DST.slice(insertAt);
  console.log('HTML ledger inserted at', insertAt, 'len', html.length);
}

// ── 4) initLedger IIFE from Sumba ────────────────────────────────
let ledgerJs = between(SRC, '(function initLedger() {', '\n})();');
ledgerJs = '(function initLedger() {' + ledgerJs.slice('(function initLedger() {'.length);
// close IIFE
const fullJs = ledgerJs + '\n})();\n';

// Adapt Sumba-specific strings if any
let js = fullJs
  .replace(/Forty-four places/g, 'Fifty-three places')
  .replace(/forty-four places/g, 'fifty-three places')
  .replace(/Sumba/g, 'Lombok')
  .replace(/sumba-map/g, 'lombok-map')
  .replace(/#sumbaMap/g, '#baliMap'); // lombok often reuses baliMap id

// Check map id on lombok
const mapId = (DST.match(/id="([^"]*Map)"/) || [])[1] || 'baliMap';
js = js.replace(/#baliMap/g, '#' + mapId);

if (!DST.includes('(function initLedger()')) {
  // insert before </script> that contains initModeSwitcher
  const modeI = DST.indexOf('function initModeSwitcher');
  const scriptEnd = DST.indexOf('</script>', modeI);
  DST = DST.slice(0, scriptEnd) + '\n' + js + '\n' + DST.slice(scriptEnd);
  console.log('initLedger JS inserted', js.length);
}

// ── 5) Wire TAGLINES + setMode for compare ───────────────────────
// Add compare tagline if missing
if (!DST.includes("compare:") && !DST.includes("'compare'")) {
  // try common TAGLINES object patterns
  const patterns = [
    [
      "land:     'Fifty-three places.<br/>Land bands · tenure · product segments.',",
      "land:     'Fifty-three places.<br/>Land bands · tenure · product segments.',\n        compare:  'Every place, every number.<br/>One honest ledger.',",
    ],
    [
      'land:     \'Fifty-three places.<br/>Land bands · tenure · product segments.\',',
      'land:     \'Fifty-three places.<br/>Land bands · tenure · product segments.\',\n        compare:  \'Every place, every number.<br/>One honest ledger.\',',
    ],
  ];
  let hit = false;
  for (const [a, b] of patterns) {
    if (DST.includes(a)) {
      DST = DST.replace(a, b);
      hit = true;
      break;
    }
  }
  // TAGLINES as JSON-like in sumba style
  if (!hit && DST.includes('"land": "Fifty-three places')) {
    DST = DST.replace(
      '"land": "Fifty-three places.<br/>Land bands · tenure · product segments."',
      '"land": "Fifty-three places.<br/>Land bands · tenure · product segments.",\n        "compare": "Every place, every number.<br/>One honest ledger."'
    );
    hit = true;
  }
  console.log('tagline compare', hit);
}

// buildLegend: skip compare mode (no tier legend)
// if (mode !== 'discover') buildLegend(mode);
// → if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);
if (DST.includes("if (mode !== 'discover') buildLegend(mode);")) {
  DST = DST.replace(
    "if (mode !== 'discover') buildLegend(mode);",
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);"
  );
  console.log('buildLegend skip compare');
}

// mode deep-link support — check URL ?mode=compare
if (!DST.includes("mode === 'compare'") && DST.includes('URLSearchParams')) {
  // optional
}

// Ensure legend hidden / ledger shown via CSS body[data-mode=compare] — already in CSS

// ── 6) Write + syntax check ──────────────────────────────────────
fs.writeFileSync(DST_PATH, DST);

let ok = true;
let i = 0;
while ((i = DST.indexOf('<script', i)) >= 0) {
  const a = DST.indexOf('>', i) + 1;
  const b = DST.indexOf('</script>', a);
  const s = DST.slice(a, b);
  if (s.length > 200 && !DST.slice(i, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      ok = false;
      console.error('SYNTAX FAIL script@' + i, e.message.slice(0, 200));
    }
  }
  i = b + 1;
}

console.log('Final size', DST.length, {
  ledger: DST.includes('id="ledger"'),
  compareBtn: DST.includes('data-mode-btn="compare"'),
  initLedger: DST.includes('(function initLedger()'),
  segmid: DST.includes("id:'segmid'"),
  tenure: DST.includes("id:'tenure'"),
  syn: ok,
});

// quick dry-run of row building deps
const P = new Function('return (' + DST.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
const withTenure = Object.values(P.areas).filter((a) => a.land && a.land.tenure).length;
const withSeg = Object.values(P.areas).filter((a) => a.land && a.land.segments).length;
console.log('data', { areas: Object.keys(P.areas).length, withTenure, withSeg });
console.log('DONE');
