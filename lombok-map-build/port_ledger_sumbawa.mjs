/** Port ledger UI to Sumbawa (41 priced places). Place-count remaps target forty-one. */
/**
 * Port Compare ledger (Core mid + Tenure) → Sumbawa sheet.
 * Source of CSS/HTML/JS: Lombok (already has segmid/tenure + 53-area patterns).
 *
 * Preferred rebuild path: sumbawa-map/build/inject_ledger.mjs (fragments in build/ledger/)
 * is called by build.py after write. Use this one-shot only when re-seeding from Lombok.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html'), 'utf8');
const DST_PATH = path.join(ROOT, 'sumbawa-map/index.html');
let DST = fs.readFileSync(DST_PATH, 'utf8');

if (DST.includes('id="ledger"') && DST.includes('(function initLedger()')) {
  console.log('Sumbawa already has ledger');
  process.exit(0);
}

function between(H, startMark, endMark) {
  const a = H.indexOf(startMark);
  if (a < 0) throw new Error('missing start ' + startMark.slice(0, 50));
  const b = H.indexOf(endMark, a);
  if (b < 0) throw new Error('missing end ' + endMark.slice(0, 50));
  return H.slice(a, b);
}

// ── CSS: THE LEDGER block through </style> on Lombok (ledger-only tail) ──
function extractCssFrom(H) {
  const p1s = H.indexOf('/* ============================================================\n   THE LEDGER');
  const alt = H.indexOf('THE LEDGER — compare mode');
  const start = p1s >= 0 ? p1s : H.lastIndexOf('/*', alt);
  if (start < 0) throw new Error('no THE LEDGER css');
  // On Lombok, ledger CSS runs to just before </style> (platlink styles ok to copy)
  const styleEnd = H.indexOf('</style>', start);
  if (styleEnd < 0) throw new Error('no style end');
  return H.slice(start, styleEnd);
}

const CSS = extractCssFrom(SRC);
if (!CSS.includes('.ledger') || !CSS.includes('body[data-mode="compare"]')) {
  console.error('CSS extraction weak', CSS.length, CSS.includes('.ledger'));
  process.exit(1);
}
console.log('CSS markers', {
  len: CSS.length,
  tabs: CSS.includes('Ledger section tabs'),
  v3: CSS.includes('Ledger v3'),
  tenure: CSS.includes('c-tenure'),
});

const si = DST.lastIndexOf('</style>');
DST = DST.slice(0, si) + '\n' + CSS + '\n' + DST.slice(si);
console.log('CSS', CSS.length);

// ── Compare button ───────────────────────────────────────────────
const landBtn = DST.indexOf('data-mode-btn="land"');
const landClose = DST.indexOf('</button>', landBtn) + '</button>'.length;
if (!DST.includes('data-mode-btn="compare"')) {
  DST =
    DST.slice(0, landClose) +
    `
    <button class="pagenav__btn" data-mode-btn="compare" role="tab" aria-selected="false">
      <span class="pagenav__label">Compare</span>
      <span class="pagenav__sub">the ledger</span>
    </button>` +
    DST.slice(landClose);
  console.log('Compare btn');
}

// ── HTML section ─────────────────────────────────────────────────
const html =
  between(SRC, '<section class="ledger" id="ledger"', '</section>') + '</section>\n';
// Retitle for Sumbawa count
const htmlSw = html
  .replace(/Fifty-three/g, 'Forty-one')
  .replace(/fifty-three/g, 'forty-one')
  .replace(/Lombok/g, 'Sumbawa');

const modeScript = DST.indexOf('function initModeSwitcher');
const scriptTag = DST.lastIndexOf('<script', modeScript);
DST = DST.slice(0, scriptTag) + '\n' + htmlSw + '\n' + DST.slice(scriptTag);
console.log('HTML', htmlSw.length);

// ── initLedger JS ────────────────────────────────────────────────
const jsStart = SRC.indexOf('(function initLedger()');
const jsEnd = SRC.indexOf('\n})();', jsStart);
let js = SRC.slice(jsStart, jsEnd + 6);
js = js
  .replace(/Fifty-three places/g, 'Forty-one places')
  .replace(/fifty-three places/g, 'forty-one places')
  .replace(/Lombok/g, 'Sumbawa')
  .replace(/#baliMap/g, '#sumbawaMap')
  .replace(/#lombokMap/g, '#sumbawaMap');

// Detect map id on sumbawa
const mapId = (DST.match(/id="([^"]*[Mm]ap)"/) || [])[1] || 'sumbawaMap';
js = js.replace(/#sumbawaMap/g, '#' + mapId);

const scriptEnd = DST.indexOf('</script>', modeScript);
DST = DST.slice(0, scriptEnd) + '\n' + js + '\n' + DST.slice(scriptEnd);
console.log('JS', js.length, 'mapId', mapId);

// ── Mode wiring ──────────────────────────────────────────────────
const rewires = [
  [
    "if (mode !== 'discover') buildLegend(mode);",
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);",
  ],
  [
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);",
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);", // idempotent
  ],
];
// Only first if not already
if (!DST.includes("mode !== 'compare') buildLegend")) {
  DST = DST.replace(
    "if (mode !== 'discover') buildLegend(mode);",
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);"
  );
  console.log('buildLegend skip compare');
}

// TAGLINES
if (!DST.includes('compare:') && !DST.includes('"compare"')) {
  const patterns = [
    [
      "land:     'Forty-one places.<br/>Land bands · tenure · product segments.',",
      "land:     'Forty-one places.<br/>Land bands · tenure · product segments.',\n        compare:  'Every place, every number.<br/>One honest ledger.',",
    ],
    [
      "land:     'Forty-one places.<br/>Land bands · tenure · product segments.',",
      "land:     'Forty-one places.<br/>Land bands · tenure · product segments.',\n        compare:  'Every place, every number.<br/>One honest ledger.',",
    ],
  ];
  // Also try actual sumbawa tagline
  const ti = DST.indexOf('TAGLINES');
  console.log('TAGLINES peek', DST.slice(ti, ti + 450));
  let hit = false;
  for (const [a, b] of patterns) {
    if (DST.includes(a)) {
      DST = DST.replace(a, b);
      hit = true;
      break;
    }
  }
  if (!hit) {
    // inject after land line in TAGLINES object
    const m = DST.match(/land:\s*'[^']*',\s*\n\s*\};/);
    if (m) {
      DST = DST.replace(
        m[0],
        m[0].replace(
          /\};/,
          "compare:  'Every place, every number.<br/>One honest ledger.',\n      };"
        )
      );
      hit = true;
    }
  }
  // object form with double quotes
  if (!hit && DST.includes('"land":')) {
    DST = DST.replace(
      /"land":\s*"[^"]*"/,
      (s) => s + ',\n        "compare": "Every place, every number.<br/>One honest ledger."'
    );
    hit = true;
  }
  console.log('tagline', hit);
}

// Keyboard + URL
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
// bedroom rebuild legend
DST = DST.replace(
  "if (mode !== 'discover') buildLegend(mode);\n    // Don't re-render takeover",
  "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);\n    // Don't re-render takeover"
);

// Atlas chip
const atlasPath = path.join(ROOT, 'index.html');
let A = fs.readFileSync(atlasPath, 'utf8');
if (!A.includes('sheet=sumbawa&mode=compare')) {
  const needle =
    "slc.innerHTML='<span class=\"dot\">◆</span> Sumbawa land';\nchipbar.appendChild(slc);";
  if (A.includes(needle)) {
    A = A.replace(
      needle,
      needle +
        "\nconst scc = document.createElement('a');\nscc.className='chip zone'; scc.href='view.html?sheet=sumbawa&mode=compare';\nscc.innerHTML='<span class=\"dot\">◆</span> Sumbawa ledger';\nchipbar.appendChild(scc);"
    );
    fs.writeFileSync(atlasPath, A);
    console.log('atlas chip');
  } else {
    // try after sumbawa land chip alternate
    if (A.includes("sheet=sumbawa&mode=land") && !A.includes('sheet=sumbawa&mode=compare')) {
      A = A.replace(
        "llc.innerHTML='<span class=\"dot\">◆</span> Lombok ledger';\nchipbar.appendChild(lcc);",
        "llc.innerHTML='<span class=\"dot\">◆</span> Lombok ledger';\nchipbar.appendChild(lcc);\nconst scc = document.createElement('a');\nscc.className='chip zone'; scc.href='view.html?sheet=sumbawa&mode=compare';\nscc.innerHTML='<span class=\"dot\">◆</span> Sumbawa ledger';\nchipbar.appendChild(scc);"
      );
      fs.writeFileSync(atlasPath, A);
      console.log('atlas chip alt');
    } else console.warn('atlas chip miss');
  }
}

fs.writeFileSync(DST_PATH, DST);

// syntax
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
      console.error('SYNTAX', e.message.slice(0, 180));
    }
  }
  i = b + 1;
}

const P = new Function('return (' + DST.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
console.log('DONE', {
  size: DST.length,
  ledger: DST.includes('id="ledger"'),
  compare: DST.includes('data-mode-btn="compare"'),
  init: DST.includes('(function initLedger()'),
  segmid: DST.includes("id:'segmid'"),
  syn: ok,
  areas: Object.keys(P.areas).length,
});
