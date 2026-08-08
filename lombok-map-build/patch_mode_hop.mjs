/**
 * Land UX: reliable setMode re-render via _openAreaKey; close on compare;
 * re-render open panel on bedroom change; prev/next place hop when takeover open.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHEETS = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  'gili-islands/build/index.html',
  'sumbawa-map/build/template/pulau-engine.html',
];

const OLD_RERENDER_VARIANTS = [
  `// If a takeover is open, re-render its content for the new mode
    const takeover = document.getElementById('takeover');
    if (takeover && takeover.classList.contains('open')) {
      const activeShape = document.querySelector('.area-shape.active');
      if (activeShape) {
        const key = activeShape.getAttribute('data-area');
        if (key) openArea(key);
      }
    }`,
  `const takeover = document.getElementById('takeover');
    if (takeover && takeover.classList.contains('open')) {
      const activeShape = document.querySelector('.area-shape.active');
      if (activeShape) {
        const key = activeShape.getAttribute('data-area');
        if (key) openArea(key);
      }
    }`,
];

const NEW_RERENDER = `// If a takeover is open: compare closes it; else re-render for new mode via _openAreaKey
    const takeover = document.getElementById('takeover');
    if (takeover && takeover.classList.contains('open')) {
      if (mode === 'compare') {
        if (typeof closeArea === 'function') closeArea();
      } else {
        const key = window._openAreaKey
          || (document.querySelector('.area-shape.active') && document.querySelector('.area-shape.active').getAttribute('data-area'))
          || (document.querySelector('.map-marker.active') && document.querySelector('.map-marker.active').getAttribute('data-area'));
        if (key && typeof openArea === 'function') openArea(key);
      }
    }`;

const HOP_HELPER = `
/* Prev / next place while takeover is open (screening hop) */
function hopAdjacentArea(delta) {
  try {
    if (!window._openAreaKey || typeof AREA_ORDER === 'undefined' || !AREA_ORDER.length) return false;
    if (typeof openArea !== 'function') return false;
    const takeover = document.getElementById('takeover');
    if (!takeover || !takeover.classList.contains('open')) return false;
    const mode = document.body.getAttribute('data-mode') || 'discover';
    if (mode === 'compare') return false;
    let i = AREA_ORDER.indexOf(window._openAreaKey);
    if (i < 0) i = 0;
    const n = AREA_ORDER.length;
    const next = AREA_ORDER[(i + delta % n + n) % n];
    if (next) openArea(next);
    return true;
  } catch (e) { return false; }
}
if (!window._pulauHopBound) {
  window._pulauHopBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const takeover = document.getElementById('takeover');
    if (!takeover || !takeover.classList.contains('open')) return;
    if (e.key === 'ArrowLeft' || e.key === '[') {
      if (hopAdjacentArea(-1)) { e.preventDefault(); e.stopPropagation(); }
    } else if (e.key === 'ArrowRight' || e.key === ']') {
      if (hopAdjacentArea(1)) { e.preventDefault(); e.stopPropagation(); }
    }
  });
}
`;

const results = [];

for (const rel of SHEETS) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) {
    results.push({ rel, skip: 'missing' });
    continue;
  }
  let h = fs.readFileSync(p, 'utf8');
  const row = { rel, rerender: false, bedroom: false, hop: false };

  if (h.includes('hopAdjacentArea')) {
    row.hop = 'had';
  } else if (h.includes('function openArea')) {
    // inject before openArea or after placeShare block
    if (h.includes('function placeShareUrl')) {
      // after copyPlaceShare binding block ends with openArea
      h = h.replace(/function openArea\(key\) \{/, HOP_HELPER.trim() + '\nfunction openArea(key) {');
    } else {
      h = h.replace(/function openArea\(key\) \{/, HOP_HELPER.trim() + '\nfunction openArea(key) {');
    }
    row.hop = h.includes('hopAdjacentArea');
  }

  if (h.includes('_openAreaKey') && h.includes("mode === 'compare'") && h.includes('closeArea') && /If a takeover is open: compare closes/.test(h)) {
    row.rerender = 'had';
  } else {
    let hit = false;
    for (const old of OLD_RERENDER_VARIANTS) {
      if (h.includes(old)) {
        h = h.replace(old, NEW_RERENDER);
        hit = true;
        break;
      }
    }
    if (!hit) {
      // looser match
      const re = /const takeover = document\.getElementById\('takeover'\);\s*if \(takeover && takeover\.classList\.contains\('open'\)\) \{\s*const activeShape = document\.querySelector\('\.area-shape\.active'\);\s*if \(activeShape\) \{\s*const key = activeShape\.getAttribute\('data-area'\);\s*if \(key\) openArea\(key\);\s*\}\s*\}/;
      if (re.test(h)) {
        h = h.replace(re, NEW_RERENDER.replace(/^\s*\/\/[^\n]*\n\s*/, ''));
        hit = true;
      }
    }
    row.rerender = hit;
  }

  // setBedroom re-render open panel
  if (h.includes('setBedroom') && !h.includes('/* bedroom panel refresh */')) {
    const brRe = /(function setBedroom\(br\) \{[\s\S]*?if \(mode !== 'discover'[^\n]*buildLegend\(mode\);\s*)/;
    if (brRe.test(h)) {
      h = h.replace(
        brRe,
        `$1
    /* bedroom panel refresh */
    const tk = document.getElementById('takeover');
    if (tk && tk.classList.contains('open') && window._openAreaKey && (mode === 'rental' || mode === 'buying') && typeof openArea === 'function') {
      openArea(window._openAreaKey);
    }
`
      );
      row.bedroom = h.includes('/* bedroom panel refresh */');
    } else {
      // bali may have slightly different setBedroom
      const br2 = /(function setBedroom\(br\) \{[\s\S]{0,400}?buildLegend\(mode\);\s*)/;
      if (br2.test(h) && h.includes('function setBedroom')) {
        // try after first buildLegend in setBedroom only - careful
        row.bedroom = 'shape-miss';
      }
    }
  } else if (h.includes('/* bedroom panel refresh */')) {
    row.bedroom = 'had';
  }

  // syntax check
  let fails = 0;
  let i = 0;
  while ((i = h.indexOf('<script', i)) >= 0) {
    const a = h.indexOf('>', i) + 1;
    const b = h.indexOf('</script>', a);
    if (b < 0) break;
    const tag = h.slice(i, a);
    const s = h.slice(a, b);
    if (!tag.includes('src=') && s.length > 100) {
      try {
        new Function(s);
      } catch (e) {
        fails++;
        row.err = e.message.slice(0, 120);
      }
    }
    i = b + 1;
  }
  if (fails) {
    row.fail = fails;
    results.push(row);
    continue;
  }
  fs.writeFileSync(p, h, 'utf8');
  results.push(row);
}

console.log(JSON.stringify(results, null, 2));
