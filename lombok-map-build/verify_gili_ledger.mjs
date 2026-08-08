import fs from 'fs';
const H = fs.readFileSync('../gili-islands/index.html', 'utf8');
const A = fs.readFileSync('../index.html', 'utf8');
const jsStart = H.indexOf('(function initLedger()');
const jsEnd = H.indexOf('\n})();', jsStart);
const js = H.slice(jsStart, jsEnd);
const refs = [...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
const missing = [...new Set(refs)].filter((id) => !H.includes(`id="${id}"`));
let syn = true;
let i = 0;
while ((i = H.indexOf('<script', i)) >= 0) {
  const a = H.indexOf('>', i) + 1;
  const b = H.indexOf('</script>', a);
  const s = H.slice(a, b);
  if (s.length > 200 && !H.slice(i, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      syn = false;
      console.error(e.message);
    }
  }
  i = b + 1;
}
console.log({
  ledger: H.includes('id="ledger"'),
  compare: H.includes('data-mode-btn="compare"'),
  segmid: H.includes("id:'segmid'"),
  tenure: H.includes('const tenureChip'),
  key5: H.includes("'5': 'compare'"),
  url: H.includes("'land', 'compare'].includes(requested)"),
  tagline: H.includes("compare:  'Every place"),
  atlas: A.includes('sheet=gili&mode=compare'),
  missingDOM: missing,
  modes: [...H.matchAll(/data-mode-btn="([^"]+)"/g)].map((m) => m[1]),
  syn,
});
