/**
 * Land mode map visuals: terrain depth + legend polish (all island sheets).
 * Preserves elegant hover (no dasharray) and ocean blue.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
];

const OLD_TERRAIN_BLOCK = `/* Land mode: stronger terrain presence */
body[data-mode="land"] .highlands { opacity: 0.88; }
body[data-mode="land"] .terrain-line { opacity: 0.42; }
body[data-mode="land"] .land-wash { opacity: 0.5; }
body[data-mode="land"] .kabupaten-outline { stroke-opacity: 0.78; }
body[data-mode="land"] .frame__legend-note::after {
  content: ' · Inland / near-coast / beachfront where known';
}`;

const NEW_TERRAIN_BLOCK = `/* Land mode: terrain depth + earth choropleth + legend */
body[data-mode="land"] .highlands { opacity: 0.94; }
body[data-mode="land"] .terrain-line {
  opacity: 0.58;
  stroke: rgba(90, 62, 32, 0.55);
  stroke-width: 0.55;
}
body[data-mode="land"] .land-wash { opacity: 0.64; }
body[data-mode="land"] .kabupaten-outline {
  stroke-opacity: 0.88;
  stroke: rgba(72, 52, 28, 0.55);
}
body[data-mode="land"] .island-fill,
body[data-mode="land"] .island-base,
body[data-mode="land"] .land-base {
  filter: saturate(0.9) brightness(0.985);
}
/* Earth-toned land bands (distinct from rental/buying teak scale) */
body[data-mode="land"] .area-shape {
  stroke: rgba(62, 44, 24, 0.34) !important;
  stroke-width: 0.42 !important;
  stroke-dasharray: none !important;
}
body[data-mode="land"] .area-shape[data-tier="S"] { fill: #5c2e14 !important; fill-opacity: 0.64 !important; }
body[data-mode="land"] .area-shape[data-tier="A"] { fill: #8a4a28 !important; fill-opacity: 0.60 !important; }
body[data-mode="land"] .area-shape[data-tier="B"] { fill: #b06e3c !important; fill-opacity: 0.54 !important; }
body[data-mode="land"] .area-shape[data-tier="C"] { fill: #c99662 !important; fill-opacity: 0.52 !important; }
body[data-mode="land"] .area-shape[data-tier="D"] { fill: #c4b089 !important; fill-opacity: 0.56 !important; }
body[data-mode="land"] .area-shape[data-tier="E"] { fill: #ddd2b4 !important; fill-opacity: 0.62 !important; }
body[data-mode="land"] .area-shape:hover {
  fill-opacity: 0.74 !important;
  filter: brightness(1.05) !important;
  stroke-dasharray: none !important;
  transform: none !important;
}
body[data-mode="land"] .area-shape.active {
  fill-opacity: 0.90 !important;
  filter: brightness(1.03) !important;
  stroke: rgba(42, 30, 18, 0.7) !important;
  stroke-width: 0.65 !important;
  stroke-dasharray: none !important;
}
body[data-mode="land"] .map-marker { opacity: 0.26; }
body[data-mode="land"] .region-label { opacity: 0.82; }
body[data-mode="land"] .frame__legend {
  border-color: rgba(122, 62, 31, 0.32);
  background: linear-gradient(165deg, rgba(255,251,242,0.94), rgba(245,232,208,0.9));
  box-shadow: 0 18px 42px rgba(62, 42, 22, 0.16), inset 0 1px 0 rgba(255,255,255,0.7);
  max-width: 304px;
}
body[data-mode="land"] .frame__legend-title {
  color: #6b3418;
  letter-spacing: 0.2em;
}
body[data-mode="land"] .frame__legend-title::after { content: none; }
body[data-mode="land"] .frame__legend-note::after { content: none; }
.frame__legend-segkey {
  display: none;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 4px;
  margin: 0 0 10px;
  padding-bottom: 9px;
  border-bottom: 1px dashed rgba(184, 164, 120, 0.55);
}
body[data-mode="land"] .frame__legend-segkey { display: grid; }
.frame__legend-segkey span {
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: var(--mono);
  font-size: 7.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-faint);
}
.frame__legend-segkey i {
  display: inline-block;
  width: 11px;
  height: 8px;
  border-radius: 2px;
  border: 1px solid rgba(42,36,32,0.18);
  flex-shrink: 0;
}
.frame__legend-segkey .sk-in { background: #ddd2b4; }
.frame__legend-segkey .sk-nc { background: #b06e3c; }
.frame__legend-segkey .sk-bf { background: #5c2e14; }
.frame__legend-tier em {
  display: block;
  font-style: normal;
  font-weight: 400;
  font-size: 7.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-top: 1px;
}
body[data-mode="land"] .frame__legend-row {
  grid-template-columns: 16px 54px 1fr;
}
body[data-mode="land"] .frame__legend-note {
  color: #6b5a48;
  border-top: 1px solid rgba(184, 164, 120, 0.35);
  padding-top: 8px;
  margin-top: 8px;
}`;

// buildLegend land enhancements — match common block patterns
function patchBuildLegend(H) {
  // Title for land
  const oldTitle = "land:   { title: 'Land per are · screening (USD)', suffix: '/are' },";
  const newTitle = "land:   { title: 'Land · USD / are · screening', suffix: '/are' },";
  if (H.includes(oldTitle)) H = H.replace(oldTitle, newTitle);

  // Also double-quote variants unlikely

  // Enhance rows + colors + note — replace the core of buildLegend after title.textContent
  const oldCore = `    title.textContent = cfg.title;

    const rows = TIER_ORDER.map(tier => {
      const t = PRICING.tiers[tier];
      if (!t) return '';
      let range;
      if (mode === 'rental')     range = t.rental_nightly[currentBR];
      else if (mode === 'buying') range = t.villa[currentBR];
      else                        range = t.land_per_are;
      const rangeStr = fmtRange(range) + (cfg.suffix ? ' ' + cfg.suffix : '');
      return \`
        <div class="frame__legend-row">
          <span class="frame__legend-swatch" data-tier="\${tier}"></span>
          <span class="frame__legend-tier">\${tier}</span>
          <span class="frame__legend-range">\${rangeStr}</span>
        </div>\`;
    }).join('');
    wrap.innerHTML = rows;

    const colors = { S:'#7a3e1f', A:'#a85c36', B:'#c48450', C:'#d4a878', D:'#c8b896', E:'#e0d5b5' };
    wrap.querySelectorAll('.frame__legend-swatch').forEach(sw => {
      const t = sw.getAttribute('data-tier');
      sw.style.backgroundColor = colors[t] || '#ccc';
    });
  }`;

  const newCore = `    title.textContent = cfg.title;

    const TIER_LABEL = { S: 'Premium', A: 'High', B: 'Mid', C: 'Value', D: 'Rural', E: 'Agri' };
    const rows = TIER_ORDER.map(tier => {
      const t = PRICING.tiers[tier];
      if (!t) return '';
      let range;
      if (mode === 'rental')     range = t.rental_nightly[currentBR];
      else if (mode === 'buying') range = t.villa[currentBR];
      else                        range = t.land_per_are;
      const rangeStr = fmtRange(range) + (cfg.suffix ? ' ' + cfg.suffix : '');
      const lab = mode === 'land' ? \`<em>\${TIER_LABEL[tier] || ''}</em>\` : '';
      return \`
        <div class="frame__legend-row">
          <span class="frame__legend-swatch" data-tier="\${tier}"></span>
          <span class="frame__legend-tier">\${tier}\${lab}</span>
          <span class="frame__legend-range">\${rangeStr}</span>
        </div>\`;
    }).join('');
    const segKey = mode === 'land'
      ? \`<div class="frame__legend-segkey" aria-hidden="true">
          <span><i class="sk-in"></i>Inland</span>
          <span><i class="sk-nc"></i>Near</span>
          <span><i class="sk-bf"></i>Beach</span>
        </div>\`
      : '';
    wrap.innerHTML = segKey + rows;

    const colors = mode === 'land'
      ? { S:'#5c2e14', A:'#8a4a28', B:'#b06e3c', C:'#c99662', D:'#c4b089', E:'#ddd2b4' }
      : { S:'#7a3e1f', A:'#a85c36', B:'#c48450', C:'#d4a878', D:'#c8b896', E:'#e0d5b5' };
    wrap.querySelectorAll('.frame__legend-swatch').forEach(sw => {
      const t = sw.getAttribute('data-tier');
      sw.style.backgroundColor = colors[t] || '#ccc';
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
  }`;

  if (H.includes(oldCore)) {
    H = H.replace(oldCore, newCore);
    return { H, ok: true };
  }
  // Already patched?
  if (H.includes('frame__legend-segkey') && H.includes("TIER_LABEL = { S: 'Premium'")) {
    return { H, ok: 'already' };
  }
  return { H, ok: false };
}

for (const rel of FILES) {
  const file = path.join(ROOT, rel);
  let H = fs.readFileSync(file, 'utf8');
  const before = H.length;
  const hits = [];

  if (H.includes(OLD_TERRAIN_BLOCK)) {
    H = H.replace(OLD_TERRAIN_BLOCK, NEW_TERRAIN_BLOCK);
    hits.push('terrain');
  } else if (H.includes('/* Land mode: terrain depth + earth choropleth')) {
    hits.push('terrain-already');
  } else if (H.includes('/* Land mode: stronger terrain presence */')) {
    // partial / whitespace drift — try looser
    H = H.replace(
      /\/\* Land mode: stronger terrain presence \*\/[\s\S]*?body\[data-mode="land"\] \.frame__legend-note::after \{[\s\S]*?\n\}/,
      NEW_TERRAIN_BLOCK
    );
    hits.push(H.includes('earth choropleth') ? 'terrain-loose' : 'terrain-fail');
  } else {
    hits.push('terrain-missing');
  }

  // Remove bali-only title::after segments if present (superseded)
  if (H.includes("body[data-mode=\"land\"] .frame__legend-title::after {\n  content: ' · segments';")) {
    H = H.replace(
      /body\[data-mode="land"\] \.frame__legend-title::after \{\n  content: ' · segments';\n  font-weight: 400;\n  opacity: 0\.7;\n\}\n?/,
      ''
    );
    hits.push('drop-title-after');
  }

  const r = patchBuildLegend(H);
  H = r.H;
  hits.push('legend:' + r.ok);

  fs.writeFileSync(file, H);

  // syntax check
  let i = 0;
  let fail = false;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        console.error('FAIL', rel, e.message.slice(0, 140));
        fail = true;
      }
    }
    i = b + 1;
  }
  console.log(rel, 'delta', H.length - before, hits.join(','), fail ? 'SYNTAX_FAIL' : 'ok');
  if (fail) process.exitCode = 1;
}

console.log('DONE');
