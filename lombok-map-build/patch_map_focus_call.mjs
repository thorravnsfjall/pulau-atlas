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
const results = [];
for (const rel of SHEETS) {
  const p = path.join(ROOT, rel);
  let h = fs.readFileSync(p, 'utf8');
  // Already has a real call (not just function def)?
  const hasCall = /focusMapOnArea\(\s*key\s*\)/.test(h.replace(/function focusMapOnArea\(\s*key\s*\)/g, ''));
  if (hasCall) {
    results.push({ rel, call: 'had' });
    continue;
  }
  // Insert after notifyAtlasParent({ area: key });
  const needle = 'notifyAtlasParent({ area: key });';
  const idx = h.indexOf(needle);
  if (idx < 0) {
    results.push({ rel, call: 'MISS notify' });
    continue;
  }
  // Only first occurrence (openArea)
  const insert = needle + "\n  if (typeof focusMapOnArea === 'function') focusMapOnArea(key);";
  h = h.slice(0, idx) + insert + h.slice(idx + needle.length);
  // syntax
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
  if (fails) {
    results.push({ rel, fail: err });
    continue;
  }
  fs.writeFileSync(p, h);
  results.push({ rel, call: true });
}
console.log(JSON.stringify(results, null, 2));
