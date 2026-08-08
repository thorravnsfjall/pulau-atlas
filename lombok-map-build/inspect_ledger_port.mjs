import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const bali = fs.readFileSync(path.join(ROOT, 'pulau-bali/index.html'), 'utf8');
const lomb = fs.readFileSync(path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html'), 'utf8');
const sumba = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');

console.log('sizes', { bali: bali.length, lomb: lomb.length, sumba: sumba.length });
console.log('ledger HTML', {
  bali: bali.includes('id="ledger"') || bali.includes("class=\"ledger\""),
  lomb: lomb.includes('id="ledger"') || lomb.includes("class=\"ledger\""),
  sumba: sumba.includes('id="ledger"') || sumba.includes("class=\"ledger\""),
});
console.log('compare btn', {
  bali: bali.includes('data-mode-btn="compare"'),
  lomb: lomb.includes('data-mode-btn="compare"'),
  sumba: sumba.includes('data-mode-btn="compare"'),
});
console.log('segmid tenure', {
  bali: bali.includes("id:'segmid'"),
  sumba: sumba.includes("id:'segmid'"),
  lomb: lomb.includes("id:'segmid'"),
});

// Extract markers for ledger in sumba (smaller / cleaner?)
const markers = [
  'THE LEDGER',
  'class="ledger"',
  "const COLS = [",
  "const VIEWS = {",
  "id:'segmid'",
  'function cellHtml',
  'initModeSwitcher',
  'data-mode-btn="compare"',
];
for (const m of markers) {
  console.log(m, { bali: bali.indexOf(m), sumba: sumba.indexOf(m), lomb: lomb.indexOf(m) });
}

// pagenav modes
for (const [name, H] of [['bali', bali], ['lomb', lomb], ['sumba', sumba]]) {
  const modes = [...H.matchAll(/data-mode-btn="([^"]+)"/g)].map((x) => x[1]);
  console.log(name, 'modes', modes);
}

// How much ledger CSS (from THE LEDGER to next major section)
const cssA = bali.indexOf('/* ============================================================\n   THE LEDGER');
const cssA2 = bali.indexOf('THE LEDGER');
console.log('css THE LEDGER', cssA, cssA2);
// Find ledger HTML block
const htmlL = bali.indexOf('<div class="ledger"');
const htmlL2 = bali.indexOf('id="ledger"');
console.log('ledger div', htmlL, htmlL2, bali.slice(Math.max(0, htmlL), Math.max(0, htmlL) + 200));

// Measure JS from const COLS to end of ledger IIFE
const cols = bali.indexOf('  const COLS = [');
console.log('COLS context', bali.slice(cols - 80, cols + 40));
// find wrapping IIFE
const iife = bali.lastIndexOf('(function', cols);
console.log('IIFE before COLS', iife, bali.slice(iife, iife + 80));
