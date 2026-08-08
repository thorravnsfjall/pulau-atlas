/**
 * 1) focusMapOnArea(key) — pan/zoom map to marker/shape on open/hop
 * 2) listen for pulau-atlas hop-area postMessage from view.html
 * Applied to live 5 + gili build + sumbawa template.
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

const FOCUS_HELPER = `
/* Pan/zoom map to place marker or shape (screening hop / open) */
function focusMapOnArea(key) {
  try {
    if (!key || typeof mapAnimateTo !== 'function') return;
    const el =
      document.querySelector('.area-shape[data-area="' + key + '"]') ||
      document.querySelector('.map-marker[data-area="' + key + '"]') ||
      document.querySelector('[data-area="' + key + '"]');
    if (!el || typeof el.getBBox !== 'function') return;
    const b = el.getBBox();
    if (!isFinite(b.x) || !isFinite(b.y)) return;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const pad = Math.max(48, Math.max(b.width, b.height) * 3);
    let w = Math.max(pad * 2, b.width + pad * 2);
    let h = Math.max(pad * 2 * (500 / 700), b.height + pad * 2);
    const ar = 700 / 500;
    if (w / h > ar) h = w / ar;
    else w = h * ar;
    // Keep inside world when possible (700×500 atlas frame)
    let x = cx - w / 2;
    let y = cy - h / 2;
    if (w <= 700) x = Math.max(0, Math.min(700 - w, x));
    if (h <= 500) y = Math.max(0, Math.min(500 - h, y));
    if (typeof _mapInterruptAnimation === 'function') _mapInterruptAnimation();
    mapAnimateTo({ x: x, y: y, w: w, h: h });
  } catch (e) {}
}
if (!window._pulauAtlasHopListen) {
  window._pulauAtlasHopListen = true;
  window.addEventListener('message', (e) => {
    try {
      if (e.origin !== location.origin) return;
      const d = e.data;
      if (!d || d.source !== 'pulau-atlas') return;
      if (d.type === 'hop-area' && typeof hopAdjacentArea === 'function') {
        hopAdjacentArea(d.delta === -1 ? -1 : 1);
      }
    } catch (_) {}
  });
}
`;

const results = [];

function syntaxOk(h) {
  let fails = 0, err = '';
  let i = 0;
  while ((i = h.indexOf('<script', i)) >= 0) {
    const a = h.indexOf('>', i) + 1;
    const b = h.indexOf('</script>', a);
    if (b < 0) break;
    if (!h.slice(i, a).includes('src=') && h.slice(a, b).length > 80) {
      try { new Function(h.slice(a, b)); } catch (e) { fails++; err = e.message; }
    }
    i = b + 1;
  }
  return { fails, err };
}

for (const rel of SHEETS) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { results.push({ rel, skip: 'missing' }); continue; }
  let h = fs.readFileSync(p, 'utf8');
  const row = { rel, focus: false, call: false };

  if (!h.includes('function focusMapOnArea')) {
    // inject before hopAdjacentArea if present, else before openArea
    if (h.includes('function hopAdjacentArea')) {
      h = h.replace('function hopAdjacentArea', FOCUS_HELPER.trim() + '\nfunction hopAdjacentArea');
    } else if (h.includes('function openArea(key)')) {
      h = h.replace('function openArea(key)', FOCUS_HELPER.trim() + '\nfunction openArea(key)');
    }
    row.focus = h.includes('function focusMapOnArea');
  } else row.focus = 'had';

  // Call from openArea after active marker set
  if (!h.includes('focusMapOnArea(key)') && !h.includes('focusMapOnArea( key')) {
    // after notifyAtlasParent({ area: key }) is ideal
    if (h.includes("notifyAtlasParent({ area: key })")) {
      h = h.replace(
        /notifyAtlasParent\(\{ area: key \}\);/g,
        "notifyAtlasParent({ area: key });\n  if (typeof focusMapOnArea === 'function') focusMapOnArea(key);"
      );
      // only first openArea occurrence ideally - replace_all might hit other things; should be fine once
      row.call = h.includes('focusMapOnArea(key)');
    } else if (h.includes("window._openAreaKey = key;")) {
      h = h.replace(
        /window\._openAreaKey = key;\s*\n\s*notifyAtlasParent\(\{ area: key \}\);/,
        "window._openAreaKey = key;\n  notifyAtlasParent({ area: key });\n  if (typeof focusMapOnArea === 'function') focusMapOnArea(key);"
      );
      row.call = h.includes('focusMapOnArea(key)');
    } else {
      row.call = 'MISS';
    }
  } else row.call = 'had';

  const syn = syntaxOk(h);
  if (syn.fails) {
    row.fail = syn.err;
    results.push(row);
    continue;
  }
  fs.writeFileSync(p, h, 'utf8');
  results.push(row);
}
console.log(JSON.stringify(results, null, 2));
