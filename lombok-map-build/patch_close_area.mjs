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
const OLD = `if (d.type === 'hop-area' && typeof hopAdjacentArea === 'function') {
        hopAdjacentArea(d.delta === -1 ? -1 : 1);
      }`;
const NEW = `if (d.type === 'hop-area' && typeof hopAdjacentArea === 'function') {
        hopAdjacentArea(d.delta === -1 ? -1 : 1);
      }
      if (d.type === 'close-area' && typeof closeArea === 'function') {
        closeArea();
      }`;
const results = [];
for (const rel of SHEETS) {
  const p = path.join(ROOT, rel);
  let h = fs.readFileSync(p, 'utf8');
  if (h.includes("type === 'close-area'") || h.includes('type === "close-area"')) {
    results.push({ rel, status: 'had' });
    continue;
  }
  if (!h.includes(OLD)) {
    // looser
    if (/d\.type === 'hop-area'/.test(h) && /hopAdjacentArea/.test(h)) {
      h = h.replace(
        /(if \(d\.type === 'hop-area' && typeof hopAdjacentArea === 'function'\) \{\s*hopAdjacentArea\(d\.delta === -1 \? -1 : 1\);\s*\})/,
        NEW
      );
    } else {
      results.push({ rel, status: 'MISS' });
      continue;
    }
  } else {
    h = h.replace(OLD, NEW);
  }
  if (!h.includes("close-area")) {
    results.push({ rel, status: 'FAIL replace' });
    continue;
  }
  // also: hopAdjacentArea should work if panel closed but key set (re-open)
  h = h.replace(
    `const takeover = document.getElementById('takeover');
    if (!takeover || !takeover.classList.contains('open')) return false;
    const mode = document.body.getAttribute('data-mode') || 'discover';
    if (mode === 'compare') return false;`,
    `const mode = document.body.getAttribute('data-mode') || 'discover';
    if (mode === 'compare') return false;
    // openArea re-opens panel if needed (atlas chrome hop / deep-link)`
  );
  let fails = 0, err = '';
  let i = 0;
  while ((i = h.indexOf('<script', i)) >= 0) {
    const a = h.indexOf('>', i) + 1;
    const b = h.indexOf('</script>', a);
    if (b < 0) break;
    if (!h.slice(i, a).includes('src=')) {
      try { new Function(h.slice(a, b)); } catch (e) { fails++; err = e.message; }
    }
    i = b + 1;
  }
  if (fails) { results.push({ rel, fail: err }); continue; }
  fs.writeFileSync(p, h);
  results.push({ rel, status: 'ok' });
}
console.log(JSON.stringify(results, null, 2));
