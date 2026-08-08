/**
 * Folio place name on open/hop + Sumbawa template hop buttons durability.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const LIVE = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  'gili-islands/build/index.html',
  'sumbawa-map/build/template/pulau-engine.html',
];

const NAME_CSS = `
.takeover__folio-name {
  color: var(--ink-dim, #6b5f4f);
  letter-spacing: 0.06em;
  text-transform: none;
  font-size: 11px;
  max-width: min(42vw, 280px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
`;

const results = [];

function syntaxOk(h, rel) {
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
  return { fails, err };
}

for (const rel of LIVE) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) { results.push({ rel, skip: 'missing' }); continue; }
  let h = fs.readFileSync(p, 'utf8');
  const row = { rel, nameSpan: false, openSet: false, css: false, tplHop: false };

  // CSS
  if (!h.includes('takeover__folio-name')) {
    if (h.includes('.takeover__hop:hover')) {
      h = h.replace(/(\.takeover__hop:hover\s*\{[^}]+\})/, '$1\n' + NAME_CSS.trim());
      row.css = true;
    } else if (h.includes('.takeover__hop')) {
      h = h.replace(/(\.takeover__hop\s*\{[^}]+\})/, '$1\n' + NAME_CSS.trim());
      row.css = true;
    } else {
      h = h.replace('</style>', NAME_CSS + '\n</style>');
      row.css = true;
    }
  } else row.css = 'had';

  // Folio HTML: inject name span after folioNum em
  if (!h.includes('id="folioName"')) {
    // Pattern: <em id="folioNum">...</em>
    if (/<em id="folioNum">[^<]*<\/em>/.test(h)) {
      h = h.replace(
        /(<em id="folioNum">[^<]*<\/em>)/,
        '$1<span class="takeover__folio-name" id="folioName"></span>'
      );
      row.nameSpan = true;
    } else {
      row.nameSpan = 'MISS';
    }
  } else row.nameSpan = 'had';

  // Sumbawa template: add hop buttons if missing
  if (rel.includes('pulau-engine.html') && !h.includes('takeover__hop')) {
    const oldFolio = `<div class="takeover__folio">
    ◆ <em id="folioNum">No. 01</em> of Twenty-One
  </div>`;
    const newFolio = `<div class="takeover__folio"><button type="button" class="takeover__hop" onclick="hopAdjacentArea(-1)" aria-label="Previous place" title="Previous place (←)">‹</button> ◆ <em id="folioNum">No. 01</em><span class="takeover__folio-name" id="folioName"></span> of Twenty-One <button type="button" class="takeover__hop" onclick="hopAdjacentArea(1)" aria-label="Next place" title="Next place (→)">›</button></div>`;
    if (h.includes(oldFolio)) {
      h = h.replace(oldFolio, newFolio);
      row.tplHop = true;
      row.nameSpan = true;
    } else if (h.includes('of Twenty-One')) {
      h = h.replace(
        /<div class="takeover__folio">\s*◆\s*<em id="folioNum">No\. 01<\/em>\s*of Twenty-One\s*<\/div>/,
        newFolio
      );
      row.tplHop = h.includes('takeover__hop');
    }
    // hop CSS if missing
    if (!h.includes('.takeover__hop') && h.includes('.takeover__folio')) {
      const hopCss = `
.takeover__folio { display: flex; align-items: center; gap: 10px; }
.takeover__hop {
  appearance: none; border: 1px solid var(--line-2, #c8b791); background: var(--paper, #f4ecdc);
  color: var(--ink-dim, #6b5f4f); font-family: var(--mono); font-size: 14px; line-height: 1;
  width: 28px; height: 28px; border-radius: 4px; cursor: pointer; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
}
.takeover__hop:hover { border-color: var(--teak, #b8612e); color: var(--teak-deep, #965025); }
`;
      h = h.replace(/(\.takeover__folio em\s*\{[^}]+\})/, '$1\n' + hopCss.trim());
    }
  }

  // openArea: set folioName after folioNum
  if (!h.includes("getElementById('folioName')") && !h.includes('getElementById("folioName")')) {
    // variants of folioNum set
    const patterns = [
      {
        re: /document\.getElementById\('folioNum'\)\.textContent = 'No\. ' \+ String\(idx\)\.padStart\(2, '0'\);/,
        rep: `document.getElementById('folioNum').textContent = 'No. ' + String(idx).padStart(2, '0');\n  {\n    const _fn = document.getElementById('folioName');\n    if (_fn) _fn.textContent = (d && d.name) ? (' · ' + d.name) : '';\n  }`,
      },
      {
        re: /document\.getElementById\('folioNum'\)\.textContent = 'No\. ' \+ pad;/,
        rep: `document.getElementById('folioNum').textContent = 'No. ' + pad;\n  {\n    const _fn = document.getElementById('folioName');\n    if (_fn) _fn.textContent = (d && d.name) ? (' · ' + d.name) : '';\n  }`,
      },
    ];
    for (const { re, rep } of patterns) {
      if (re.test(h)) {
        h = h.replace(re, rep);
        row.openSet = true;
        break;
      }
    }
    if (!row.openSet) row.openSet = 'MISS';
  } else row.openSet = 'had';

  // clear name on close
  if (h.includes("function closeArea") && !h.includes('/* folio name clear */')) {
    h = h.replace(
      /(function closeArea\(\) \{\s*window\._openAreaKey = null;)/,
      `$1\n  /* folio name clear */\n  { const _fn = document.getElementById('folioName'); if (_fn) _fn.textContent = ''; }`
    );
    row.closeClear = h.includes('/* folio name clear */');
  }

  // fix hop math to be explicit
  if (h.includes('hopAdjacentArea')) {
    h = h.replace(
      /const next = AREA_ORDER\[\(i \+ delta % n \+ n\) % n\];/g,
      'const next = AREA_ORDER[(i + delta + n * 50) % n];'
    );
    row.math = h.includes('(i + delta + n * 50) % n');
  }

  const syn = syntaxOk(h, rel);
  if (syn.fails) {
    row.fail = syn.err;
    results.push(row);
    continue;
  }
  fs.writeFileSync(p, h, 'utf8');
  results.push(row);
}

console.log(JSON.stringify(results, null, 2));
