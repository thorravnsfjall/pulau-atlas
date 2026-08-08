import fs from 'fs';
const H = fs.readFileSync('../gili-islands/index.html', 'utf8');
const P = new Function('return (' + H.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
let tenure = 0,
  segs = 0,
  invest = 0;
for (const a of Object.values(P.areas)) {
  if (a.land?.tenure) tenure++;
  if (a.land?.segments) segs++;
  if (a.invest) invest++;
}
console.log({
  areas: Object.keys(P.areas).length,
  tenure,
  segs,
  invest,
  hasCompare: H.includes('data-mode-btn="compare"'),
  hasLedger: H.includes('id="ledger"'),
  hasREGIONS: H.includes('const REGIONS'),
  hasAREAS: H.includes('const AREAS'),
  modes: [...H.matchAll(/data-mode-btn="([^"]+)"/g)].map((m) => m[1]),
  mapId: (H.match(/id="([^"]*[Mm]ap)"/) || [])[1],
  size: H.length,
});
const k = Object.keys(P.areas)[0];
console.log('sample', k, {
  land: P.areas[k].land && Object.keys(P.areas[k].land),
  invest: P.areas[k].invest,
  snapshot: P.areas[k].snapshot,
  tier: P.areas[k].tier,
});
// list areas missing tenure/segments
const thin = Object.entries(P.areas)
  .filter(([, a]) => !a.land?.tenure || !a.land?.segments)
  .map(([id]) => id);
console.log('thin land', thin);
// mode switcher patterns
const i = H.indexOf('function initModeSwitcher');
console.log('modeMap', H.slice(H.indexOf('modeMap', i), H.indexOf('modeMap', i) + 100));
console.log('requestedMode', H.slice(H.indexOf('requestedMode', i), H.indexOf('requestedMode', i) + 200));
console.log('TAGLINES', H.slice(H.indexOf('TAGLINES', i), H.indexOf('TAGLINES', i) + 400));
