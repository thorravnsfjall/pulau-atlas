/**
 * Port Compare ledger (Core mid + Tenure) → Gili Islands live sheet.
 * Source: Lombok (has full ledger + land columns).
 *
 * Preferred rebuild path for build/index.html: gili-islands/build/inject_ledger.mjs
 * (fragments in build/ledger/, called by gen_page.py after write).
 * Use this one-shot only when re-seeding live from Lombok.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = fs.readFileSync(path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html'), 'utf8');
const DST_PATH = path.join(ROOT, 'gili-islands/index.html');
let DST = fs.readFileSync(DST_PATH, 'utf8');

if (DST.includes('id="ledger"') && DST.includes('(function initLedger()')) {
  console.log('Gili already has ledger');
  process.exit(0);
}

function between(H, a, b) {
  const i = H.indexOf(a);
  if (i < 0) throw new Error('missing ' + a.slice(0, 40));
  const j = H.indexOf(b, i);
  if (j < 0) throw new Error('missing end ' + b.slice(0, 40));
  return H.slice(i, j);
}

// CSS: THE LEDGER → </style> on Lombok
const cssStart = SRC.indexOf('/* ============================================================\n   THE LEDGER');
const cssEnd = SRC.indexOf('</style>', cssStart);
const CSS = SRC.slice(cssStart, cssEnd);
if (!CSS.includes('.ledger') || !CSS.includes('body[data-mode="compare"]')) {
  throw new Error('CSS weak');
}
DST = DST.slice(0, DST.lastIndexOf('</style>')) + '\n' + CSS + '\n' + DST.slice(DST.lastIndexOf('</style>'));
console.log('CSS', CSS.length);

// Compare button after land
const landBtn = DST.indexOf('data-mode-btn="land"');
const landClose = DST.indexOf('</button>', landBtn) + '</button>'.length;
DST =
  DST.slice(0, landClose) +
  `
    <button class="pagenav__btn" data-mode-btn="compare" role="tab" aria-selected="false">
      <span class="pagenav__label">Compare</span>
      <span class="pagenav__sub">the ledger</span>
    </button>` +
  DST.slice(landClose);
console.log('Compare btn');

// HTML ledger
let html = between(SRC, '<section class="ledger" id="ledger"', '</section>') + '</section>\n';
html = html
  .replace(/Fifty-three/g, 'Nineteen')
  .replace(/fifty-three/g, 'nineteen')
  .replace(/Lombok/g, 'Gili');

const modeScript = DST.indexOf('function initModeSwitcher');
const scriptTag = DST.lastIndexOf('<script', modeScript);
DST = DST.slice(0, scriptTag) + '\n' + html + '\n' + DST.slice(scriptTag);
console.log('HTML', html.length);

// initLedger JS
const jsStart = SRC.indexOf('(function initLedger()');
const jsEnd = SRC.indexOf('\n})();', jsStart);
let js = SRC.slice(jsStart, jsEnd + 6);
js = js
  .replace(/Fifty-three places/g, 'Nineteen places')
  .replace(/fifty-three places/g, 'nineteen places')
  .replace(/Lombok/g, 'Gili')
  .replace(/#baliMap/g, '#giliMap')
  .replace(/#lombokMap/g, '#giliMap')
  .replace(/#sumbawaMap/g, '#giliMap');

const mapId = (DST.match(/id="([^"]*[Mm]ap)"/) || [])[1] || 'giliMap';
js = js.replace(/#giliMap/g, '#' + mapId);

const scriptEnd = DST.indexOf('</script>', modeScript);
DST = DST.slice(0, scriptEnd) + '\n' + js + '\n' + DST.slice(scriptEnd);
console.log('JS', js.length, 'mapId', mapId);

// Mode wiring
if (!DST.includes("mode !== 'compare') buildLegend") && !DST.includes("mode !== 'compare' && mode")) {
  // multiple discover-only buildLegend calls
  let n = 0;
  DST = DST.replace(/if \(mode !== 'discover'\) buildLegend\(mode\);/g, () => {
    n++;
    return "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);";
  });
  console.log('buildLegend patches', n);
}

// TAGLINES
const oldTag = `        land:     'Nineteen places.<br/>The price of the sand.',
      };`;
const newTag = `        land:     'Nineteen places.<br/>The price of the sand.',
        compare:  'Every place, every number.<br/>One honest ledger.',
      };`;
if (DST.includes(oldTag)) {
  DST = DST.replace(oldTag, newTag);
  console.log('tagline');
} else {
  // try land bands copy
  const m = DST.match(/land:\s*'Nineteen places\.[^']*',\s*\n\s*\};/);
  if (m) {
    DST = DST.replace(m[0], m[0].replace(/\};/, "compare:  'Every place, every number.<br/>One honest ledger.',\n      };"));
    console.log('tagline alt');
  } else console.warn('tagline miss');
}

// modeMap keyboard
DST = DST.replace(
  /const modeMap = \{ '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land'\s*\};/,
  "const modeMap = { '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land', '5': 'compare' };"
);
// URL allowlist — various spacing
DST = DST.replace(
  /\['discover',\s*'rental',\s*'buying',\s*'land'\]\.includes\(requestedMode\)/,
  "['discover', 'rental', 'buying', 'land', 'compare'].includes(requestedMode)"
);
// also without spaces variant
DST = DST.replace(
  "['discover','rental','buying','land'].includes(requestedMode)",
  "['discover','rental','buying','land','compare'].includes(requestedMode)"
);
console.log('modeMap/url', DST.includes("'5': 'compare'"), DST.includes("'compare']"));

// Atlas chip for Gili ledger
const atlasPath = path.join(ROOT, 'index.html');
let A = fs.readFileSync(atlasPath, 'utf8');
if (!A.includes('sheet=gili&mode=compare')) {
  // After sumbawa ledger or gili-related chips
  if (A.includes("sheet=sumbawa&mode=compare") && !A.includes('sheet=gili&mode=compare')) {
    A = A.replace(
      "scc.innerHTML='<span class=\"dot\">◆</span> Sumbawa ledger';\nchipbar.appendChild(scc);",
      "scc.innerHTML='<span class=\"dot\">◆</span> Sumbawa ledger';\nchipbar.appendChild(scc);\nconst gcc = document.createElement('a');\ngcc.className='chip zone'; gcc.href='view.html?sheet=gili&mode=compare';\ngcc.innerHTML='<span class=\"dot\">◆</span> Gili ledger';\nchipbar.appendChild(gcc);"
    );
    fs.writeFileSync(atlasPath, A);
    console.log('atlas chip');
  } else if (A.includes("sheet=gili") || A.includes("gili-islands")) {
    // append before end of chip creation block
    const mark = "chipbar.appendChild(sulc);";
    if (A.includes(mark) && !A.includes('sheet=gili&mode=compare')) {
      A = A.replace(
        mark,
        mark +
          "\nconst gcc = document.createElement('a');\ngcc.className='chip zone'; gcc.href='view.html?sheet=gili&mode=compare';\ngcc.innerHTML='<span class=\"dot\">◆</span> Gili ledger';\nchipbar.appendChild(gcc);"
      );
      fs.writeFileSync(atlasPath, A);
      console.log('atlas chip via sulc');
    } else {
      // last chipbar.appendChild
      const last = A.lastIndexOf('chipbar.appendChild');
      if (last > 0 && !A.includes('sheet=gili&mode=compare')) {
        const lineEnd = A.indexOf(';', last) + 1;
        A =
          A.slice(0, lineEnd) +
          "\nconst gcc = document.createElement('a');\ngcc.className='chip zone'; gcc.href='view.html?sheet=gili&mode=compare';\ngcc.innerHTML='<span class=\"dot\">◆</span> Gili ledger';\nchipbar.appendChild(gcc);" +
          A.slice(lineEnd);
        fs.writeFileSync(atlasPath, A);
        console.log('atlas chip append last');
      }
    }
  }
}

// Land tagline polish while here
DST = DST.replace(
  "land:     'Nineteen places.<br/>The price of the sand.',",
  "land:     'Nineteen places.<br/>Land bands · tenure · product segments.',"
);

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
      console.error('SYNTAX', e.message.slice(0, 160));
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
  tagline: DST.includes("compare:  'Every place") || DST.includes('honest ledger'),
  key5: DST.includes("'5': 'compare'"),
  url: DST.includes('compare') && DST.includes('requestedMode'),
  syn: ok,
  areas: Object.keys(P.areas).length,
});
