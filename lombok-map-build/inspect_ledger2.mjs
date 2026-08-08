import fs from 'fs';
const H = fs.readFileSync(new URL('../pulau-bali/index.html', import.meta.url), 'utf8');

// cellHtml land/lappr/x2/driver cases
const i = H.indexOf("case 'land':");
console.log('=== cellHtml land area ===');
// find all case 'land' in cellHtml - second one is display
let idx = 0, n = 0;
while ((idx = H.indexOf("case 'land'", idx)) >= 0 && n < 5) {
  console.log('\n--- at', idx, '---');
  console.log(H.slice(idx, idx + 400));
  idx += 10; n++;
}

// rows construction
const j = H.indexOf('const rows =');
console.log('\n=== rows ===', j);
console.log(H.slice(j, j + 2000));

// CSS for chips if any
const k = H.indexOf('c-tenure');
console.log('\n c-tenure', k);
const l = H.indexOf('tenure-chip');
console.log(' tenure-chip', l);
const m = H.indexOf('.c-land');
console.log(' .c-land', m);
if (m > 0) console.log(H.slice(m, m + 200));
