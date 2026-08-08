import fs from 'fs';
const H = fs.readFileSync('../sumbawa-map/index.html', 'utf8');
const checks = {
  ledger: H.includes('id="ledger"'),
  compareBtn: H.includes('data-mode-btn="compare"'),
  initLedger: H.includes('(function initLedger()'),
  segmid: H.includes("id:'segmid'"),
  tenure: H.includes('const tenureChip'),
  key5: H.includes("'5': 'compare'"),
  urlCompare: H.includes("'compare']") && H.includes('requestedMode'),
  tagline: H.includes('honest ledger') || H.includes("compare:"),
  buildLegend: H.includes("mode !== 'compare') buildLegend") || H.includes("mode !== 'compare'"),
  css: H.includes('body[data-mode="compare"] .ledger'),
};
console.log(checks);

// TAGLINES
const t = H.indexOf('TAGLINES');
console.log(H.slice(t, t + 500));

// mode URL allowlist
const u = H.indexOf('requestedMode');
console.log('URL', H.slice(u, u + 250));

// modeMap
const m = H.indexOf('modeMap');
console.log('modeMap', H.slice(m, m + 120));

// DOM refs
const jsStart = H.indexOf('(function initLedger()');
const jsEnd = H.indexOf('\n})();', jsStart);
const js = H.slice(jsStart, jsEnd);
const refs = [...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((x) => x[1]);
const missing = [...new Set(refs)].filter((id) => !H.includes(`id="${id}"`));
console.log('missing DOM', missing);

// data
const P = new Function('return (' + H.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
let tenure = 0,
  segs = 0;
for (const a of Object.values(P.areas)) {
  if (a.land?.tenure) tenure++;
  if (a.land?.segments) segs++;
}
console.log('areas', Object.keys(P.areas).length, { tenure, segs });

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
      console.error('SYNTAX', e.message.slice(0, 150));
      process.exitCode = 1;
    }
  }
  i = b + 1;
}
console.log('syntax ok');
