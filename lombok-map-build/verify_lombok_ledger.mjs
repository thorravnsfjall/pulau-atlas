import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = fs.readFileSync(path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html'), 'utf8');

const checks = {
  ledger: H.includes('id="ledger"'),
  compareBtn: H.includes('data-mode-btn="compare"'),
  initLedger: H.includes('(function initLedger()'),
  segmid: H.includes("id:'segmid'"),
  tenureChip: H.includes('const tenureChip'),
  pickSeg: H.includes('const pickSeg'),
  buildLegendSkip: H.includes("mode !== 'compare'"),
  cssCompare: H.includes('body[data-mode="compare"] .ledger'),
  ledgerCount: H.includes('id="ledgerCount"'),
  ledgerViews: H.includes('id="ledgerViews"'),
  ledgerTable: H.includes('id="ledgerTable"') || H.includes('ledgerTable'),
};

// Required DOM ids used by initLedger
const ids = [
  'ledger',
  'ledgerCount',
  'ledgerViews',
  'ledgerTable',
  'ledgerSearch',
  'ledgerBody',
  'ledgerHead',
  'ledgerInsights',
  'ledgerChart',
];
const missingIds = ids.filter((id) => !H.includes(`id="${id}"`) && !H.includes(`id='${id}'`));
console.log('checks', checks);
console.log('missing DOM ids', missingIds);

// TAGLINES
const tagIdx = H.indexOf('TAGLINES');
console.log('TAGLINES sample', H.slice(tagIdx, tagIdx + 500));

// setMode click wiring
const click = H.indexOf('data-mode-btn');
console.log('has mode click handler', H.includes('data-mode-btn') && H.includes('setMode'));

// Extract HTML ledger and list ids
const sec = H.slice(H.indexOf('<section class="ledger"'), H.indexOf('</section>', H.indexOf('<section class="ledger"')) + 10);
const foundIds = [...sec.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
console.log('ledger section ids', foundIds);

// Compare initLedger references to DOM
const jsStart = H.indexOf('(function initLedger()');
const jsEnd = H.indexOf('\n})();', jsStart);
const js = H.slice(jsStart, jsEnd);
const dollarIds = [...js.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
const getIds = [...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
const allRef = [...new Set([...dollarIds, ...getIds])];
const missingRef = allRef.filter((id) => !H.includes(`id="${id}"`));
console.log('JS DOM refs', allRef);
console.log('missing refs', missingRef);

// syntax
let i = 0;
while ((i = H.indexOf('<script', i)) >= 0) {
  const a = H.indexOf('>', i) + 1;
  const b = H.indexOf('</script>', a);
  const s = H.slice(a, b);
  if (s.length > 200 && !H.slice(i, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      console.error('SYNTAX', e.message);
      process.exitCode = 1;
    }
  }
  i = b + 1;
}
console.log('syntax ok');
