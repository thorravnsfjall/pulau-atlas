import fs from 'fs';
const H = fs.readFileSync('../pulau-lombok-cloudflare-ready/index.html', 'utf8');
const v = H.indexOf('/* Ledger v3');
const styleEnd = H.indexOf('</style>', v);
console.log('v3 to style', styleEnd - v);
console.log(H.slice(v, Math.min(v + 500, styleEnd)));
console.log('---END---');
console.log(H.slice(styleEnd - 400, styleEnd + 20));
// find comments
const slice = H.slice(v, styleEnd);
let idx = 0;
while ((idx = slice.indexOf('/*', idx)) >= 0 && idx < slice.length) {
  console.log(idx, slice.slice(idx, idx + 70).replace(/\n/g, ' '));
  idx += 2;
}
