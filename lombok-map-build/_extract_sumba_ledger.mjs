/**
 * One-shot: extract Sumba Compare/Ledger fragments from live sheet
 * into pulau-sumba/build/ledger/ for inject_ledger.mjs durability.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');
const outDir = path.join(ROOT, 'pulau-sumba/build/ledger');
fs.mkdirSync(outDir, { recursive: true });

// CSS: THE LEDGER through frame__platlink--sub (same shape as Sumbawa/Gili fragments)
const cssStart = H.indexOf(
  '/* ============================================================\n   THE LEDGER'
);
if (cssStart < 0) throw new Error('css start missing');
const platEndMark =
  '.frame__platlink--sub { display: block; margin-top: 6px; font-size: 7.5px; opacity: 0.7; }';
const platEnd = H.indexOf(platEndMark, cssStart);
if (platEnd < 0) throw new Error('platlink end missing');
const css = H.slice(cssStart, platEnd + platEndMark.length) + '\n';
if (css.includes('Comprehensive land dossier') || css.includes('takeover__land-lede')) {
  throw new Error('css over-extracted into land dossier');
}
if (!css.includes('.ledger') || !css.includes('body[data-mode="compare"]')) {
  throw new Error('css weak');
}

// HTML section
const sec = H.indexOf('<section class="ledger" id="ledger"');
if (sec < 0) throw new Error('section missing');
const secEnd = H.indexOf('</section>', sec) + '</section>'.length;
const html = H.slice(sec, secEnd) + '\n';
if (!html.includes('ledgerCount') || !html.includes('ledgerTable')) {
  throw new Error('html weak');
}

// initLedger IIFE
const jsStart = H.indexOf('(function initLedger()');
if (jsStart < 0) throw new Error('initLedger missing');
const after = H.slice(jsStart);
let i = after.indexOf('{');
let depth = 0;
let end = -1;
for (let j = i; j < after.length; j++) {
  if (after[j] === '{') depth++;
  else if (after[j] === '}') {
    depth--;
    if (depth === 0) {
      end = j;
      break;
    }
  }
}
if (end < 0) throw new Error('initLedger brace mismatch');
if (after.slice(end, end + 5) !== '})();') {
  throw new Error('initLedger close: ' + JSON.stringify(after.slice(end, end + 8)));
}
const js = after.slice(0, end + 5) + '\n';
if (!js.includes('Core mid') && !js.includes('segmid')) {
  throw new Error('init_ledger missing Core mid / segmid');
}

// Compare nav button
const bm = H.match(
  /<button class="pagenav__btn" data-mode-btn="compare"[\s\S]*?<\/button>/
);
if (!bm) throw new Error('compare btn missing');
const btn = bm[0] + '\n';

fs.writeFileSync(path.join(outDir, 'ledger.css'), css);
fs.writeFileSync(path.join(outDir, 'ledger.html'), html);
fs.writeFileSync(path.join(outDir, 'init_ledger.js'), js);
fs.writeFileSync(path.join(outDir, 'compare_btn.html'), btn);
fs.writeFileSync(
  path.join(outDir, 'README.txt'),
  [
    'Ledger fragments extracted from live pulau-sumba/index.html.',
    'inject_ledger.mjs applies them to ../index.html after build_sumba.py if missing.',
    'Re-extract after intentional ledger UX edits on live.',
    '',
  ].join('\n')
);

console.log(
  JSON.stringify(
    {
      out: path.relative(ROOT, outDir),
      css: css.length,
      html: html.length,
      js: js.length,
      btn: btn.length,
      coreMid: js.includes('Core mid'),
      segmid: js.includes("id:'segmid'") || js.includes('segmid'),
      segShort: /SEG_SHORT/.test(js),
      mapRefs: [...new Set(js.match(/#[a-zA-Z]*[Mm]ap/g) || [])],
    },
    null,
    2
  )
);
