import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
];
for (const rel of files) {
  const H = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  console.log('\n====', rel, '====');
  console.log('has lappr col', H.includes("id:'lappr'"));
  console.log('has segmid', H.includes("id:'segmid'"));
  console.log('has tenureChip fn', H.includes('const tenureChip'));
  console.log('has case segmid cellHtml', H.includes("case 'segmid': return"));
  console.log('has case segmid value', H.includes("case 'segmid': return r.segmid"));
  // find land cellHtml
  let idx = H.indexOf("case 'land':  return `<td");
  if (idx < 0) idx = H.indexOf("case 'land':");
  // find second occurrence in cellHtml
  const all = [];
  let i = 0;
  while ((i = H.indexOf("case 'land'", i)) >= 0) {
    all.push(i);
    i += 10;
  }
  console.log('case land positions', all);
  if (all[1]) console.log(JSON.stringify(H.slice(all[1], all[1] + 180)));
  // VIEWS
  const v = H.indexOf('land:     { cols:');
  console.log('view land', v >= 0 ? H.slice(v, v + 120) : 'none');
  // compare mode
  console.log('compare mode', H.includes('data-mode="compare"') || H.includes("mode === 'compare'") || H.includes('ledger'));
}
