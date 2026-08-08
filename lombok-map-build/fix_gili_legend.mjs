import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../gili-islands/index.html');
let H = fs.readFileSync(file, 'utf8');

H = H.replace(
  "land:   { title: 'Land per are (USD)', suffix: '/are' },",
  "land:   { title: 'Land · USD / are · screening', suffix: '/are' },"
);

const start = H.indexOf('    title.textContent = cfg.title;\n    wrap.innerHTML = TIER_ORDER.map');
const end = H.indexOf('  function setMode(mode)', start);
if (start < 0 || end < 0) {
  console.error('anchors missing', start, end);
  process.exit(1);
}

const newBlock = `    title.textContent = cfg.title;
    const TIER_LABEL = { S: 'Premium', A: 'High', B: 'Mid', C: 'Value', D: 'Rural', E: 'Agri' };
    const rows = TIER_ORDER.map(tier => {
      const t = PRICING.tiers[tier];
      if (!t) return '';
      let range;
      if (mode === 'rental')      range = t.rental_nightly[currentBR];
      else if (mode === 'buying') range = t.villa[currentBR];
      else                        range = t.land_per_are;
      const rangeStr = fmtRange(range) + (cfg.suffix ? ' ' + cfg.suffix : '');
      const lab = mode === 'land' ? \`<em>\${TIER_LABEL[tier] || ''}</em>\` : '';
      return \`<div class="frame__legend-row"><span class="frame__legend-swatch" data-tier="\${tier}"></span><span class="frame__legend-tier">\${tier}\${lab}</span><span class="frame__legend-range">\${rangeStr}</span></div>\`;
    }).join('');
    const segKey = mode === 'land'
      ? \`<div class="frame__legend-segkey" aria-hidden="true"><span><i class="sk-in"></i>Inland</span><span><i class="sk-nc"></i>Near</span><span><i class="sk-bf"></i>Beach</span></div>\`
      : '';
    wrap.innerHTML = segKey + rows;
    const colors = mode === 'land'
      ? { S:'#5c2e14', A:'#8a4a28', B:'#b06e3c', C:'#c99662', D:'#c4b089', E:'#ddd2b4' }
      : { S:'#7a3e1f', A:'#a85c36', B:'#c48450', C:'#d4a878', D:'#c8b896', E:'#e0d5b5' };
    wrap.querySelectorAll('.frame__legend-swatch').forEach(sw => {
      sw.style.backgroundColor = colors[sw.getAttribute('data-tier')] || '#ccc';
    });
    const noteEl = document.querySelector('#legend .frame__legend-note') || document.querySelector('.frame__legend-note');
    if (noteEl) {
      noteEl.textContent = mode === 'land'
        ? '◆ Screening bands · inland / near-coast / beachfront in the place panel · not appraisals'
        : mode === 'rental'
          ? '◆ Screening nightly bands · not a booking quote'
          : mode === 'buying'
            ? '◆ Screening villa sale bands · not an offer'
            : noteEl.textContent;
    }
  }

`;

H = H.slice(0, start) + newBlock + H.slice(end);
fs.writeFileSync(file, H);

// syntax
let i = 0;
while ((i = H.indexOf('<script', i)) >= 0) {
  const a = H.indexOf('>', i) + 1;
  const b = H.indexOf('</script>', a);
  const s = H.slice(a, b);
  if (s.length > 200 && !H.slice(i, a).includes('src=')) {
    try { new Function(s); console.log('script OK', s.length); }
    catch (e) { console.error('FAIL', e.message); process.exit(1); }
  }
  i = b + 1;
}
console.log('gili legend patched', H.includes('frame__legend-segkey') && H.includes("TIER_LABEL"));
