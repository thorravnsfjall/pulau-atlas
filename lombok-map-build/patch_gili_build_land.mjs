/**
 * Patch gili-islands/build/index.html:
 * 1) Merge land_meta.json into PRICING.areas
 * 2) Upgrade renderLandPanel + land dossier CSS (parity with gen_page.py)
 * Run after live land edits, or after gen_page when Python unavailable.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const buildHtml = path.join(root, 'gili-islands/build/index.html');
const metaPath = path.join(root, 'gili-islands/build/land_meta.json');

let html = fs.readFileSync(buildHtml, 'utf8');
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));

// --- merge land_meta into PRICING ---
const pi = html.indexOf('const PRICING =');
if (pi < 0) throw new Error('PRICING not found');
const start = html.indexOf('{', pi);
let depth = 0;
let end = -1;
for (let j = start; j < html.length; j++) {
  if (html[j] === '{') depth++;
  else if (html[j] === '}') {
    depth--;
    if (depth === 0) {
      end = j;
      break;
    }
  }
}
if (end < 0) throw new Error('PRICING brace match fail');

// PRICING uses JS object literal (keys unquoted) — eval carefully via Function
const lit = html.slice(start, end + 1);
let pricing;
try {
  pricing = new Function('return (' + lit + ')')();
} catch (e) {
  throw new Error('PRICING parse: ' + e.message);
}

let merged = 0;
for (const [k, v] of Object.entries(meta)) {
  if (!v || typeof v !== 'object') continue;
  const base = pricing.areas[k] || { tier: v.tier };
  pricing.areas[k] = { ...base, ...v, tier: v.tier || base.tier };
  if (v.beachfront != null) pricing.areas[k].beachfront = v.beachfront;
  else if (base.beachfront != null) pricing.areas[k].beachfront = base.beachfront;
  merged++;
}

const newLit = JSON.stringify(pricing);
html = html.slice(0, start) + newLit + html.slice(end + 1);

// --- CSS for land dossier ---
const cssNeedle =
  '.takeover__notes { margin-top: 12px; font-family: var(--serif); font-style: italic; font-size: 11px; line-height: 1.5; color: var(--ink-dim); padding: 8px 0; }\n/* ============ THE MAP STAGE ============ */';
const cssInsert = `.takeover__notes { margin-top: 12px; font-family: var(--serif); font-style: italic; font-size: 11px; line-height: 1.5; color: var(--ink-dim); padding: 8px 0; }
.takeover__land-lede { font-family: var(--serif); font-style: italic; font-weight: 300; font-size: 15px; color: var(--ink-dim); margin-top: 8px; max-width: 520px; line-height: 1.45; }
.takeover__land-dossier { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 28px 0 18px; max-width: 620px; }
.takeover__land-card { background: rgba(250, 244, 228, 0.55); border: 1px solid rgba(184, 164, 120, 0.45); border-radius: 8px; padding: 14px 14px 12px; }
.takeover__land-card-k { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--ink-faint); margin-bottom: 6px; }
.takeover__land-card-v { font-family: var(--serif); font-style: italic; font-size: 18px; color: var(--ink); line-height: 1.2; }
.takeover__land-card-s { font-family: var(--mono); font-size: 9px; letter-spacing: 0.04em; color: var(--ink-faint); margin-top: 5px; }
.takeover__land-callouts { display: flex; flex-direction: column; gap: 10px; margin: 8px 0 18px; max-width: 620px; }
.takeover__land-callout { border-left: 2px solid var(--teak); padding: 6px 0 6px 14px; }
.takeover__land-callout-k { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--teak); margin-bottom: 4px; }
.takeover__land-callout-v { font-family: var(--serif); font-weight: 300; font-size: 14px; color: var(--ink-dim); line-height: 1.5; }
@media (max-width: 720px) { .takeover__land-dossier { grid-template-columns: 1fr; } }
/* ============ THE MAP STAGE ============ */`;

if (html.includes(cssNeedle) && !html.includes('takeover__land-dossier')) {
  html = html.replace(cssNeedle, cssInsert);
} else if (!html.includes('takeover__land-dossier')) {
  console.warn('CSS needle miss — dossier styles may already differ');
}

// --- replace renderLandPanel ---
const fnStart = html.indexOf('function renderLandPanel(d, key) {');
if (fnStart < 0) throw new Error('renderLandPanel not found');
// find matching close: next function at same indent level "function openArea"
const fnEnd = html.indexOf('\nfunction openArea(', fnStart);
if (fnEnd < 0) throw new Error('openArea after renderLandPanel not found');

const newFn = `function renderLandPanel(d, key) {
  /* land_meta-enriched PRICING.areas (segments/notes/tenure/invest) when present */
  const p = PRICING.areas[key];
  if (!p) return renderDiscoverPanel(d, AREA_ORDER.indexOf(key) + 1);
  const l = p.land || {};
  const t = PRICING.tiers[p.tier] || {};
  const tierLabel = t.label || p.tier;
  const inv = p.invest || {};
  const snap = p.snapshot || {};
  const isHarbour = /harbour|sentral|kampung/i.test(key);
  const isCoastal = !!(l.has_beachfront || p.beachfront || (l.segments && l.segments.beachfront));

  let SEG_LABEL = { inland: 'Inland', near_coast: 'Near coast', beachfront: 'Beachfront' };
  let SEG_SUB = {
    inland: 'Village & grove',
    near_coast: 'One lane back / partial sea',
    beachfront: 'Front beach row · rare'
  };
  if (isHarbour) {
    SEG_LABEL.near_coast = 'Harbour strip';
    SEG_SUB.near_coast = 'Pier / commercial core';
    SEG_LABEL.inland = 'Village core';
    SEG_SUB.inland = 'Back lanes & family compounds';
    SEG_LABEL.beachfront = 'Beach row';
    SEG_SUB.beachfront = 'Absolute front · scarce';
  } else if (!isCoastal) {
    SEG_LABEL.near_coast = 'Road-front / premium';
    SEG_SUB.near_coast = 'Higher demand / better access';
    SEG_LABEL.inland = 'Interior';
    SEG_SUB.inland = 'Quieter back plots';
  }

  const SEG_ORDER = ['inland', 'near_coast', 'beachfront'];
  const segs = l.segments || {};
  const segCount = SEG_ORDER.filter(k => segs[k]).length;
  const segRows = SEG_ORDER.map(seg => {
    const s = segs[seg];
    if (!s) return '';
    const usd = s.usd_per_are || [0, 0];
    const idr = s.idr_per_are || [Math.round(usd[0] * 16000), Math.round(usd[1] * 16000)];
    let isPremium = false;
    if (segCount >= 2) {
      isPremium = (seg === 'beachfront') || (!segs.beachfront && seg === 'near_coast');
    }
    const idrStr = (idr[0] / 1e6).toFixed(0) + 'M – ' + (idr[1] / 1e6).toFixed(0) + 'M';
    const usdStr = '$' + Number(usd[0]).toLocaleString() + ' – $' + Number(usd[1]).toLocaleString();
    const midUsd = Math.round((usd[0] + usd[1]) / 2);
    return \`
      <div class="takeover__seg-row \${isPremium ? 'is-beachfront' : ''}">
        <div class="takeover__seg-label">
          <div class="takeover__seg-title">\${SEG_LABEL[seg] || seg}\${isPremium ? ' <span class="takeover__seg-star">★</span>' : ''}</div>
          <div class="takeover__seg-sub">\${SEG_SUB[seg] || ''}</div>
        </div>
        <div class="takeover__seg-primary">
          <div class="takeover__seg-idr">\${idrStr} <span>IDR/are</span></div>
          <div class="takeover__seg-usd">\${usdStr} USD/are · mid $\${midUsd.toLocaleString()}</div>
        </div>
      </div>\`;
  }).join('');

  const perAre = l.per_are_usd || t.land_per_are || [0, 0];
  let singleBlock = '';
  if (!segRows) {
    if (p.beachfront && perAre[0]) {
      const hi = perAre[1] || perAre[0];
      const lo = perAre[0];
      const bf = [Math.round(hi * 1.5), Math.round(hi * 2.6)];
      const nc = [Math.round((lo + hi) / 2), Math.round(hi * 1.3)];
      singleBlock = \`
    <div class="takeover__seg-grid">
      <div class="takeover__seg-row is-beachfront">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Beachfront <span class="takeover__seg-star">★</span></div><div class="takeover__seg-sub">front row · extrapolated</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">\${fmtRange(bf)}<span> USD/are</span></div></div>
      </div>
      <div class="takeover__seg-row">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Near coast</div><div class="takeover__seg-sub">one lane back</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">\${fmtRange(nc)}<span> USD/are</span></div></div>
      </div>
      <div class="takeover__seg-row">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Inland</div><div class="takeover__seg-sub">village & grove</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">\${fmtRange([lo, hi])}<span> USD/are</span></div></div>
      </div>
    </div>\`;
    } else {
      singleBlock = \`
    <div class="takeover__price">\${fmtRange(perAre)}</div>
    <div class="takeover__price-range">per are (100 m²) · freehold-basis screening</div>\`;
    }
  }

  const appr = inv.land_appr_pct || 6;
  const y2x = inv.years_to_2x || (appr > 0 ? +(72 / appr).toFixed(1) : '—');
  const driver = inv.driver || '—';
  const plot = l.plot_are_typical || [2, 8];
  const build = l.buildable_pct || [40, 60];
  const tenure = l.tenure || 'Leasehold 25–30 yr common for foreigners · freehold basis in bands';
  const zoning = l.zoning_note || 'Confirm tourism/residential use and setback from high-water line';
  const access = l.access || (snap.airport_min != null ? snap.airport_min + ' min to airport' : 'Boat access · no cars');
  const water = l.water_type || snap.beach || 'Island';
  const best = snap.best_for || '—';
  const verifiedBadge = p.verified
    ? '<div class="takeover__verified">✓ Verified · research-backed screening · 2026</div>'
    : '<div class="takeover__unverified">◆ Screening band · freehold-basis asks · lease is the foreign norm</div>';
  const notesBlock = l.notes
    ? '<div class="takeover__notes">' + l.notes + '</div>'
    : '<div class="takeover__notes">One are = 100 m², freehold-basis asks — foreigners typically hold 25–30-year leases instead.</div>';
  const headerLabel = isCoastal
    ? 'Land price · per are · coast & inland bands'
    : 'Land price · per are · road-front vs interior';
  const lede = (best !== '—' ? best + ' · ' : '') + (water !== '—' ? water + ' · ' : '') + access;

  return \`
    <div class="takeover__eyebrow">\${d.eyebrow} · LAND</div>
    <h1 class="takeover__name">\${d.name}</h1>
    <div class="takeover__tier-badge">\${tierLabel} · Tier \${p.tier}</div>
    <p class="takeover__land-lede">\${lede}</p>
    <div class="takeover__price-label" style="margin-top:18px">\${headerLabel}</div>
    <div class="takeover__seg-grid">\${segRows}</div>
    \${singleBlock}
    <div class="takeover__land-dossier">
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Appreciation</div>
        <div class="takeover__land-card-v">≈\${appr}% / yr</div>
        <div class="takeover__land-card-s">Rule of 72 → ~\${y2x} yr to 2×</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Driver</div>
        <div class="takeover__land-card-v">\${driver}</div>
        <div class="takeover__land-card-s">2026 outlook screening</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Typical plot</div>
        <div class="takeover__land-card-v">\${plot[0]}–\${plot[1]} are</div>
        <div class="takeover__land-card-s">Buildable ~\${build[0]}–\${build[1]}%</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Access</div>
        <div class="takeover__land-card-v">\${access}</div>
        <div class="takeover__land-card-s">Water: \${water}</div>
      </div>
    </div>
    <div class="takeover__land-callouts">
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Tenure</div>
        <div class="takeover__land-callout-v">\${tenure}</div>
      </div>
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Zoning & compliance</div>
        <div class="takeover__land-callout-v">\${zoning}</div>
      </div>
    </div>
    \${notesBlock}
    \${verifiedBadge}
    <div class="takeover__end">◆ ◆ ◆</div>\`;
}
`;

html = html.slice(0, fnStart) + newFn + html.slice(fnEnd);

fs.writeFileSync(buildHtml, html);

// verify
const html2 = fs.readFileSync(buildHtml, 'utf8');
const s2 = html2.indexOf('{', html2.indexOf('const PRICING'));
let d2 = 0,
  e2 = -1;
for (let j = s2; j < html2.length; j++) {
  if (html2[j] === '{') d2++;
  else if (html2[j] === '}') {
    d2--;
    if (!d2) {
      e2 = j;
      break;
    }
  }
}
const pr = JSON.parse(html2.slice(s2, e2 + 1));
const keys = Object.keys(pr.areas);
let withNotes = 0,
  withSeg = 0,
  withTenure = 0;
for (const k of keys) {
  const a = pr.areas[k];
  if (a.land && a.land.notes && a.land.notes.length > 100) withNotes++;
  if (a.land && a.land.segments) withSeg++;
  if (a.land && a.land.tenure) withTenure++;
}
console.log(
  JSON.stringify(
    {
      merged,
      areas: keys.length,
      withNotes,
      withSeg,
      withTenure,
      hasDossierCss: html2.includes('takeover__land-dossier'),
      hasNewPanel: html2.includes('land_meta-enriched') || html2.includes('Harbour strip'),
      sample: (pr.areas.tra_sentral.land && pr.areas.tra_sentral.land.notes || '').slice(0, 100),
    },
    null,
    2
  )
);
