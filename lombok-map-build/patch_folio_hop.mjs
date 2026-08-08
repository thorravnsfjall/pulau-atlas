import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheets = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  'gili-islands/build/index.html',
];
const CSS = `
.takeover__folio { display: flex; align-items: center; gap: 10px; }
.takeover__hop {
  appearance: none; border: 1px solid var(--line-2, #c8b791); background: var(--paper, #f4ecdc);
  color: var(--ink-dim, #6b5f4f); font-family: var(--mono); font-size: 14px; line-height: 1;
  width: 28px; height: 28px; border-radius: 4px; cursor: pointer; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
  transition: border-color .15s, color .15s, background .15s;
}
.takeover__hop:hover { border-color: var(--teak, #b8612e); color: var(--teak-deep, #965025); background: var(--paper-soft, #faf4e4); }
`;
const results = [];
for (const rel of sheets) {
  const p = path.join(ROOT, rel);
  let h = fs.readFileSync(p, 'utf8');
  const row = { rel, folio: false, css: false };
  if (!h.includes('takeover__hop')) {
    // CSS after takeover__folio rule if present
    if (/\.takeover__folio\s*\{[^}]+\}/.test(h) && !h.includes('.takeover__hop')) {
      h = h.replace(/(\.takeover__folio\s*\{[^}]+\})/, '$1\n' + CSS.trim());
      row.css = true;
    } else if (!h.includes('.takeover__hop')) {
      h = h.replace('</style>', CSS + '\n</style>');
      row.css = true;
    }
    // HTML folio
    const re = /<div class="takeover__folio">([\s\S]*?)<\/div>/;
    const m = h.match(re);
    if (m) {
      const inner = m[1].trim();
      // avoid double wrap
      if (!inner.includes('takeover__hop')) {
        const next = `<div class="takeover__folio"><button type="button" class="takeover__hop" onclick="hopAdjacentArea(-1)" aria-label="Previous place" title="Previous place (←)">‹</button> ${inner} <button type="button" class="takeover__hop" onclick="hopAdjacentArea(1)" aria-label="Next place" title="Next place (→)">›</button></div>`;
        h = h.replace(re, next);
        row.folio = true;
      }
    }
  } else {
    row.folio = 'had';
    row.css = 'had';
  }
  // syntax
  let fails = 0;
  let i = 0;
  while ((i = h.indexOf('<script', i)) >= 0) {
    const a = h.indexOf('>', i) + 1;
    const b = h.indexOf('</script>', a);
    if (b < 0) break;
    if (!h.slice(i, a).includes('src=')) {
      try { new Function(h.slice(a, b)); } catch { fails++; }
    }
    i = b + 1;
  }
  if (!fails) fs.writeFileSync(p, h);
  row.fails = fails;
  results.push(row);
}
console.log(JSON.stringify(results, null, 2));
