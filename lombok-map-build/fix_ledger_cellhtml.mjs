import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CH_LAND =
  "      case 'land':  return `<td class=\"num\">${rng(r.land, money)}${rangeBar(r.land, EXT.land)}</td>`;";
const CH_NEW =
  "      case 'land':  return `<td class=\"num\">${rng(r.land, money)}${rangeBar(r.land, EXT.land)}</td>`;\n" +
  "      case 'segmid': return `<td class=\"num c-segmid\" title=\"${esc(SEG_SHORT[r.segKey] || r.segKey)} segment mid\">${r.segmid > 0 ? money(r.segmid) : '—'}<span class=\"seg-tag\">${esc(SEG_SHORT[r.segKey] || '')}</span></td>`;\n" +
  "      case 'tenure': { const tc = r.tenureChip || tenureChip(r.tenure); return `<td class=\"c-tenure\" title=\"${esc(tc.full || r.tenure || '')}\"><span class=\"tn ${tc.cls}\">${esc(tc.label)}</span></td>`; }";

for (const rel of ['pulau-bali/index.html', 'pulau-sumba/index.html']) {
  const file = path.join(ROOT, rel);
  let H = fs.readFileSync(file, 'utf8');
  // Count how many times land cell appears as display cell
  const needle = CH_LAND;
  if (!H.includes(needle)) {
    // try find approximate
    const i = H.indexOf("case 'land':  return `<td class=\"num\">${rng(r.land");
    console.log(rel, 'exact miss, near', i, i > 0 ? JSON.stringify(H.slice(i, i + 140)) : '');
    continue;
  }
  if (H.includes("case 'segmid': return `<td class=\"num c-segmid\"")) {
    console.log(rel, 'cellHtml already ok');
    continue;
  }
  // Only replace the cellHtml one — which is followed by case 'occ'
  const withOcc = needle + "\n      case 'occ':";
  if (H.includes(withOcc)) {
    H = H.replace(withOcc, CH_NEW + "\n      case 'occ':");
  } else {
    H = H.replace(needle, CH_NEW);
  }
  fs.writeFileSync(file, H);
  // syntax
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) {
      try {
        new Function(s);
        console.log(rel, 'script OK', s.length);
      } catch (e) {
        console.error(rel, 'FAIL', e.message);
        process.exitCode = 1;
      }
    }
    i = b + 1;
  }
  console.log(rel, 'cellHtml patched', H.includes('c-segmid'));
}
