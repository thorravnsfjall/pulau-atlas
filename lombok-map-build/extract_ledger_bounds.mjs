import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');

// CSS block
const cssStart = H.indexOf('/* ============================================================\n   THE LEDGER');
if (cssStart < 0) {
  // alt
  console.log('cssStart alt', H.indexOf('THE LEDGER'));
}
// find end of ledger CSS — after radar styles, before next major section
const anchors = [
  '/* Land mode:',
  '/* Plat II',
  '/* ---- Comprehensive land',
  'body[data-mode="land"] .highlands',
  '</style>',
];
for (const a of anchors) console.log('anchor', a, H.indexOf(a, cssStart));

// Show 200 chars before </style> that might end ledger
const styleEnd = H.indexOf('</style>', cssStart);
console.log('styleEnd', styleEnd);
// find last ledger-related rule before styleEnd
const chunk = H.slice(cssStart, styleEnd);
console.log('css chunk len', chunk.length);
console.log('css starts', chunk.slice(0, 120));
console.log('css ends', chunk.slice(-300));

// HTML ledger
const htmlStart = H.indexOf('id="ledger"');
console.log('html ledger id', htmlStart, H.slice(htmlStart - 80, htmlStart + 400));
// find closing of ledger
const htmlOpen = H.lastIndexOf('<div', htmlStart);
console.log('div open', htmlOpen, H.slice(htmlOpen, htmlOpen + 100));

// compare button
const btn = H.indexOf('data-mode-btn="compare"');
console.log('btn', H.slice(btn - 100, btn + 250));

// initLedger full
const jsStart = H.indexOf('(function initLedger()');
const jsEnd = H.indexOf('\n})();', jsStart);
console.log('initLedger', jsStart, jsEnd, 'len', jsEnd - jsStart);
// what comes after
console.log('after ledger IIFE', H.slice(jsEnd, jsEnd + 80));

// setMode compare handling in sumba
const sm = H.indexOf('function setMode');
console.log('setMode slice', H.slice(sm, sm + 900));
