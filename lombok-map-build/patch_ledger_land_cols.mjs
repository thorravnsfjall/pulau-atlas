/**
 * Add land ledger columns: Core mid (segment) + Tenure chip.
 * Aligns with legend Interior / Core / Front (SEG_SHORT tags).
 * Patches island index.html files that share the compare ledger.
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

const CSS_BLOCK = `
/* Land ledger — tenure chips + segment mid */
.ltable td.c-tenure { padding-top: 6px; padding-bottom: 6px; }
.ltable td.c-tenure .tn {
  display: inline-block;
  font-family: var(--mono);
  font-size: 8.5px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 3px 7px 2px;
  border-radius: 99px;
  border: 1px solid var(--line-2);
  background: rgba(250, 244, 228, 0.7);
  color: var(--ink-dim);
  max-width: 9.5em;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.ltable td.c-tenure .tn-lease { color: #3d5a4c; border-color: rgba(42,93,78,0.35); background: rgba(42,93,78,0.08); }
.ltable td.c-tenure .tn-mix { color: #6b4a2e; border-color: rgba(184,97,46,0.4); background: rgba(184,97,46,0.1); }
.ltable td.c-tenure .tn-pma { color: #2a4a6b; border-color: rgba(93,146,177,0.45); background: rgba(93,146,177,0.12); }
.ltable td.c-tenure .tn-fh { color: #2a5d4e; border-color: rgba(42,93,78,0.45); background: rgba(42,93,78,0.12); }
.ltable td.c-tenure .tn-adat { color: #7a3b2e; border-color: rgba(154,70,50,0.4); background: rgba(154,70,50,0.1); }
.ltable td.c-tenure .tn-con { color: #4a4a5a; border-color: rgba(80,80,100,0.35); background: rgba(80,80,100,0.08); }
.ltable td.c-tenure .tn-unk { color: var(--ink-faint); }
.ltable td.c-segmid { font-family: var(--mono); font-size: 10.5px; }
.ltable td.c-segmid .seg-tag {
  display: block;
  font-size: 7.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-top: 1px;
}
`;

function patchFile(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    console.warn('skip missing', rel);
    return;
  }
  let H = fs.readFileSync(file, 'utf8');
  if (!H.includes("land:     { cols:") && !H.includes('land:     { cols:[')) {
    // try alternate
    if (!H.includes("id:'land'") || !H.includes("id:'lappr'")) {
      console.warn('skip no ledger', rel);
      return;
    }
  }
  if (H.includes("id:'segmid'") && H.includes("id:'tenure'")) {
    console.log('already patched', rel);
    return;
  }

  const before = H.length;
  let hits = [];

  // 1) CSS after .ltable td.c-air or c-driver area
  if (!H.includes('.ltable td.c-tenure')) {
    const cssAnchor = '.ltable tbody tr:last-child td { border-bottom: none; }';
    if (H.includes(cssAnchor)) {
      H = H.replace(cssAnchor, cssAnchor + '\n' + CSS_BLOCK);
      hits.push('css');
    } else {
      // inject before </style> last occurrence related to ledger - append after c-air
      const a = '.ltable td.c-air { font-family: var(--mono); font-size: 10px; color: var(--ink-dim); }';
      if (H.includes(a)) {
        H = H.replace(a, a + '\n' + CSS_BLOCK);
        hits.push('css-air');
      } else {
        console.warn('css anchor missing', rel);
      }
    }
  }

  // 2) COLS — insert after land column
  const colLand = "    { id:'land',   label:'Land / are',     num:true, bar:'land' },";
  const colNew =
    "    { id:'land',   label:'Land / are',     num:true, bar:'land', tip:'Premium band (beachfront or top of range) USD per are' },\n" +
    "    { id:'segmid', label:'Core mid',       num:true, tip:'Core-band midpoint USD/are (ops-ready corridor / street); falls back to best available segment · tag shows interior · core · front' },\n" +
    "    { id:'tenure', label:'Tenure',         tip:'Title structure chip — screening only, not legal advice' },";
  if (H.includes(colLand) && !H.includes("id:'segmid'")) {
    H = H.replace(colLand, colNew);
    hits.push('cols');
  } else if (!H.includes("id:'segmid'")) {
    // looser match
    const re = /\{ id:'land',\s*label:'Land \/ are',\s*num:true,\s*bar:'land' \},/;
    if (re.test(H)) {
      H = H.replace(re, colNew.trim().replace(/\n/g, '\n    ') + ',');
      // fix - better do exact
      hits.push('cols-re');
    } else console.warn('COLS land not found', rel);
  }

  // 3) VIEWS.land cols
  const viewOld = "land:     { cols:['pick','name','sec','tier','land','lappr','x2','driver','air'],";
  const viewNew = "land:     { cols:['pick','name','sec','tier','land','segmid','tenure','lappr','x2','driver'],";
  if (H.includes(viewOld)) {
    H = H.replace(viewOld, viewNew);
    hits.push('view');
  } else {
    // sumba might use double quotes in TAGLINES but views use single
    const re2 = /land:\s*\{\s*cols:\s*\['pick','name','sec','tier','land','lappr','x2','driver','air'\]/;
    if (re2.test(H)) {
      H = H.replace(re2, "land:     { cols:['pick','name','sec','tier','land','segmid','tenure','lappr','x2','driver']");
      hits.push('view-re');
    } else console.warn('VIEWS.land not found', rel);
  }

  // Update land view note
  H = H.replace(
    "note:'Appreciation is a 2026-outlook screening estimate · Doubling via rule of 72 · Mind the moratorium districts' }",
    "note:'Core mid = core segment (ops-ready) · tag = interior / core / front · Tenure chip is screening only · Appreciation is a 2026-outlook estimate · Rule of 72 for 2×' }"
  );
  H = H.replace(
    /note:'Appreciation is a 2026-outlook screening estimate[^']*' \}/,
    "note:'Core mid = core segment (ops-ready) · tag = interior / core / front · Tenure chip is screening only · Appreciation is a 2026-outlook estimate · Rule of 72 for 2×' }"
  );

  // 4) Helper + row fields — inject after `const mid = r =>`
  const midLine = "  const mid = r => (Array.isArray(r) && r.length === 2) ? (r[0] + r[1]) / 2 : (typeof r === 'number' ? r : -1);";
  const helpers =
    midLine +
    `
  const tenureChip = (s) => {
    const t = String(s || '').toLowerCase();
    if (/adat|customary|marapu|wetu/.test(t)) return { label: 'Adat', cls: 'tn-adat', full: s };
    if (/concession|reserve|park|partnership/.test(t)) return { label: 'Concession', cls: 'tn-con', full: s };
    if (/lease/.test(t) && /(pma|hgb|freehold|hak milik)/.test(t)) return { label: 'Lease·PMA', cls: 'tn-mix', full: s };
    if (/lease/.test(t)) return { label: 'Lease', cls: 'tn-lease', full: s };
    if (/(pma|hgb)/.test(t)) return { label: 'PMA/HGB', cls: 'tn-pma', full: s };
    if (/(freehold|hak milik|\\bshm\\b)/.test(t)) return { label: 'Freehold', cls: 'tn-fh', full: s };
    return { label: 'Verify', cls: 'tn-unk', full: s || 'Verify title before offer' };
  };
  const SEG_SHORT = { inland: 'interior', near_coast: 'core', beachfront: 'front', band: 'band' };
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
`;
  if (H.includes(midLine) && !H.includes('const tenureChip')) {
    H = H.replace(midLine, helpers);
    hits.push('helpers');
  } else if (!H.includes('const tenureChip')) {
    console.warn('mid helper missing', rel);
  }

  // 5) rows map — add segmid, segKey, tenure fields
  const rowLand =
    "      land: (p.land && p.land.per_are_usd) || t.land_per_are,\n" +
    "      lappr, vappr: clampN(Math.round(lappr * 0.6), 2, 12),";
  const rowLandNew =
    "      land: (p.land && p.land.per_are_usd) || t.land_per_are,\n" +
    "      ...((() => { const sg = pickSeg(p, t); return { seg: sg.range, segKey: sg.key, segmid: mid(sg.range) }; })()),\n" +
    "      tenure: (p.land && p.land.tenure) || '',\n" +
    "      tenureChip: tenureChip((p.land && p.land.tenure) || ''),\n" +
    "      lappr, vappr: clampN(Math.round(lappr * 0.6), 2, 12),";
  if (H.includes(rowLand) && !H.includes('segmid: mid')) {
    H = H.replace(rowLand, rowLandNew);
    hits.push('rows');
  } else if (!H.includes('segKey:')) {
    // alternate formatting
    const re = /land:\s*\(p\.land && p\.land\.per_are_usd\) \|\| t\.land_per_are,\s*\n\s*lappr,/;
    if (re.test(H)) {
      H = H.replace(re, rowLandNew.replace(/\n/g, '\n').trim() + '\n      ');
      // messy - try simpler inject after land line only
      hits.push('rows-re-attempt');
    } else console.warn('rows land field not found', rel);
  }

  // Fix if rows-re-attempt broke things — prefer clean second path
  if (!H.includes('segKey:') && H.includes('land: (p.land && p.land.per_are_usd) || t.land_per_are,')) {
    H = H.replace(
      'land: (p.land && p.land.per_are_usd) || t.land_per_are,',
      `land: (p.land && p.land.per_are_usd) || t.land_per_are,
      ...((() => { const sg = pickSeg(p, t); return { seg: sg.range, segKey: sg.key, segmid: mid(sg.range) }; })()),
      tenure: (p.land && p.land.tenure) || '',
      tenureChip: tenureChip((p.land && p.land.tenure) || ''),`
    );
    hits.push('rows-inject');
  }

  // 6) cellValue cases
  const cvLand = "      case 'land':  return mid(r.land);";
  const cvNew =
    "      case 'land':  return mid(r.land);\n" +
    "      case 'segmid': return r.segmid;\n" +
    "      case 'tenure': return (r.tenureChip && r.tenureChip.label) || '';";
  if (H.includes(cvLand) && !H.includes("case 'segmid'")) {
    H = H.replace(cvLand, cvNew);
    hits.push('cellValue');
  }

  // 7) cellHtml cases
  const chLand = "      case 'land':  return `<td class=\"num\">${rng(r.land, money)}${rangeBar(r.land, EXT.land)}</td>`;";
  const chNew =
    "      case 'land':  return `<td class=\"num\">${rng(r.land, money)}${rangeBar(r.land, EXT.land)}</td>`;\n" +
    "      case 'segmid': return `<td class=\"num c-segmid\" title=\"${esc(SEG_SHORT[r.segKey] || r.segKey)} segment mid\">${r.segmid > 0 ? money(r.segmid) : '—'}<span class=\"seg-tag\">${esc(SEG_SHORT[r.segKey] || '')}</span></td>`;\n" +
    "      case 'tenure': { const tc = r.tenureChip || tenureChip(r.tenure); return `<td class=\"c-tenure\" title=\"${esc(tc.full || r.tenure || '')}\"><span class=\"tn ${tc.cls}\">${esc(tc.label)}</span></td>`; }";
  if (H.includes(chLand) && !H.includes("case 'segmid': return")) {
    H = H.replace(chLand, chNew);
    hits.push('cellHtml');
  }

  // 8) search filter include tenure
  const filterOld = "r.driver.toLowerCase().includes(q) || r.tags.includes(q))";
  const filterNew =
    "r.driver.toLowerCase().includes(q) || r.tags.includes(q) ||\n" +
    "       (r.tenure || '').toLowerCase().includes(q) || (r.tenureChip && r.tenureChip.label.toLowerCase().includes(q)))";
  if (H.includes(filterOld) && !H.includes("(r.tenure || '').toLowerCase()")) {
    H = H.replace(filterOld, filterNew);
    hits.push('filter');
  }

  // 9) radar/export trays that list land fields — optional
  // Include tenure in pick tray labels if present
  if (H.includes("['Driver', r => r.driver, null],") && !H.includes("['Tenure'")) {
    H = H.replace(
      "['Driver', r => r.driver, null],",
      "['Driver', r => r.driver, null],\n      ['Core mid', r => r.segmid > 0 ? money(r.segmid) : '—', null],\n      ['Tenure', r => (r.tenureChip && r.tenureChip.label) || '—', null],"
    );
    hits.push('tray');
  }

  fs.writeFileSync(file, H);
  console.log(rel, 'delta', H.length - before, 'hits', hits.join(','));

  // syntax check scripts
  const scripts = [];
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) scripts.push(s);
    i = b + 1;
  }
  for (let n = 0; n < scripts.length; n++) {
    try {
      new Function(scripts[n]);
    } catch (e) {
      console.error('FAIL', rel, 'script', n, e.message.slice(0, 150));
      process.exitCode = 1;
    }
  }
}

for (const f of FILES) patchFile(f);
console.log('DONE');
