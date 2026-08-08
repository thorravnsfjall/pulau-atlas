import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function check(rel, name) {
  const H = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const P = new Function('return (' + H.match(/const PRICING = (\{[\s\S]*?\});\s*\n/)[1] + ')')();
  let inv = 0, ph = 0;
  const ver = [];
  for (const [k, a] of Object.entries(P.areas)) {
    const p = a.land.per_are_usd || [];
    if (p[0] > p[1]) inv++;
    if (/screening band calibrated|Tier-derived placeholder|Pending listing/i.test(a.land.notes || '')) ph++;
    if (a.verified) ver.push(k);
  }
  const scripts = [];
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 50 && !H.slice(i, a).includes('src=')) scripts.push(s);
    i = b + 1;
  }
  for (let n = 0; n < scripts.length; n++) {
    try {
      new Function(scripts[n]);
      console.log(name, 'script', n, 'OK', scripts[n].length);
    } catch (e) {
      console.log(name, 'script', n, 'FAIL', e.message.slice(0, 120));
    }
  }
  console.log(name, { areas: Object.keys(P.areas).length, inv, ph, verified: ver });
  for (const k of ver) {
    console.log(' ', k, P.areas[k].land.per_are_usd, (P.areas[k].land.notes || '').slice(0, 72));
  }
  return P;
}

check('sumbawa-map/index.html', 'SUMBAWA');
const SP = check('pulau-sumba/index.html', 'SUMBA');
console.log('tambolaka segs', SP.areas.tambolaka_town.land.segments);
console.log('waikelo', SP.areas.waikelo.land.per_are_usd);
console.log('atlas land modes', (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/mode=land/g) || []).length);
