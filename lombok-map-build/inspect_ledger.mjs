import fs from 'fs';
const H = fs.readFileSync(new URL('../pulau-bali/index.html', import.meta.url), 'utf8');
const markers = ["id:'land'", "land:     { cols:", "function rowVal", "function cellHtml", "case 'land'", "case 'lappr'", "case 'driver'"];
for (const m of markers) {
  const i = H.indexOf(m);
  console.log('\n====', m, i, '====');
  if (i >= 0) console.log(H.slice(Math.max(0, i - 80), i + 900));
}
// find ALL_COLS definition
const j = H.indexOf('const ALL_COLS');
console.log('\n==== ALL_COLS ====', j);
console.log(H.slice(j, j + 2500));
