import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const rel of ['pulau-bali/index.html', 'pulau-sumba/index.html']) {
  const H = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const checks = {
    cols_segmid: H.includes("id:'segmid'"),
    cols_tenure: H.includes("id:'tenure'"),
    view: H.includes("'segmid','tenure'"),
    helpers: H.includes('const tenureChip') && H.includes('const pickSeg'),
    rows: H.includes('segKey:') && H.includes('tenureChip:'),
    cellValue: H.includes("case 'segmid': return r.segmid"),
    cellHtml: H.includes('c-segmid') && H.includes('c-tenure'),
    css: H.includes('.ltable td.c-tenure'),
  };
  console.log(rel, checks);
  // extract pickSeg block and simulate with eval of PRICING sample
  const Pm = H.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  const P = new Function('return (' + Pm[1] + ')')();
  const keys = Object.keys(P.areas).slice(0, 3);
  // recreate helpers
  const mid = (r) => (Array.isArray(r) && r.length === 2 ? (r[0] + r[1]) / 2 : typeof r === 'number' ? r : -1);
  const tenureChip = (s) => {
    const t = String(s || '').toLowerCase();
    if (/adat|customary|marapu|wetu/.test(t)) return { label: 'Adat', cls: 'tn-adat' };
    if (/concession|reserve|park|partnership/.test(t)) return { label: 'Concession', cls: 'tn-con' };
    if (/lease/.test(t) && /(pma|hgb|freehold|hak milik)/.test(t)) return { label: 'Lease·PMA', cls: 'tn-mix' };
    if (/lease/.test(t)) return { label: 'Lease', cls: 'tn-lease' };
    if (/(pma|hgb)/.test(t)) return { label: 'PMA/HGB', cls: 'tn-pma' };
    if (/(freehold|hak milik|\bshm\b)/.test(t)) return { label: 'Freehold', cls: 'tn-fh' };
    return { label: 'Verify', cls: 'tn-unk' };
  };
  const pickSeg = (p, t) => {
    const segs = (p.land && p.land.segments) || null;
    if (segs) {
      for (const k of ['near_coast', 'beachfront', 'inland']) {
        const u = segs[k] && (segs[k].usd_per_are || segs[k]);
        if (Array.isArray(u) && u.length === 2) return { range: u, key: k };
      }
    }
    const land = (p.land && p.land.per_are_usd) || t.land_per_are || [0, 0];
    return { range: land, key: 'band' };
  };
  for (const k of Object.keys(P.areas).slice(0, 5)) {
    const p = P.areas[k];
    const t = P.tiers[p.tier] || {};
    const sg = pickSeg(p, t);
    const tc = tenureChip(p.land && p.land.tenure);
    console.log(' ', k, 'seg', sg.key, mid(sg.range), 'tn', tc.label, (p.land && p.land.tenure || '').slice(0, 40));
  }
  // count tenure presence
  let withT = 0;
  for (const a of Object.values(P.areas)) if (a.land && a.land.tenure) withT++;
  console.log('  areas with tenure field', withT, '/', Object.keys(P.areas).length);
}
