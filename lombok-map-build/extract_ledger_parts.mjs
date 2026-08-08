import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');

const cssStart = H.indexOf('/* ============================================================\n   THE LEDGER');
// End at comprehensive land dossier (not ledger) OR at .takeover__land-lede
const candidates = [
  H.indexOf('/* ---- Comprehensive land dossier', cssStart),
  H.indexOf('.takeover__land-lede', cssStart),
  H.indexOf('/* Plat II cross-link', cssStart),
  H.indexOf('/* Land mode: terrain', cssStart),
];
console.log('candidates', candidates);
// Use the first positive after cssStart that is a clean boundary
// Show comments between cssStart and 77000
const slice = H.slice(cssStart, cssStart + 28000);
const comments = [...slice.matchAll(/\/\*[\s\S]{0,80}/g)].slice(0, 40);
comments.forEach((m) => console.log(cssStart + m.index, m[0].replace(/\n/g, ' ').slice(0, 90)));

// HTML: section.ledger to closing section
const sec = H.indexOf('<section class="ledger"');
const secEnd = H.indexOf('</section>', sec);
console.log('section', sec, secEnd, 'len', secEnd - sec);
console.log(H.slice(secEnd, secEnd + 80));

// Check if REGIONS exists on lombok
const lomb = fs.readFileSync(path.join(ROOT, 'pulau-lombok-cloudflare-ready/index.html'), 'utf8');
console.log('lombok REGIONS', lomb.includes('const REGIONS'));
console.log('lombok AREA_ORDER', lomb.includes('const AREA_ORDER'));
console.log('lombok BR', lomb.includes('BRS') || lomb.includes("'2br'"));
// snapshot fields
const P = new Function('return (' + lomb.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
const sample = P.areas[Object.keys(P.areas)[0]];
console.log('sample keys', Object.keys(sample));
console.log('land keys', Object.keys(sample.land || {}));
console.log('invest', sample.invest);
console.log('snapshot', sample.snapshot);
console.log('areas', Object.keys(P.areas).length);
