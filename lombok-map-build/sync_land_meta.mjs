/**
 * Export / re-sync live land enrichment → source builders.
 * Pair with parity_land_meta.mjs (check) and this file (fix drift).
 *
 *   node sync_land_meta.mjs              # dry-run all islands
 *   node sync_land_meta.mjs --write      # write source files
 *   node sync_land_meta.mjs --gili --write
 *   node sync_land_meta.mjs --sumba --sumbawa --write
 *   node sync_land_meta.mjs --lombok --write
 *   npm run sync:meta / sync:meta:dry
 *
 * Islands:
 *   gili     → gili-islands/build/land_meta.json (full PRICING.areas)
 *   sumba    → pulau-sumba/build/land_meta.json (notes/tenure/invest/…)
 *   sumbawa  → sumbawa-map/build/data/areas_content.json (land + invest + land_near_usd)
 *   lombok   → lombok-map-build/data/pricing.mjs AREA_NOTES + LAND_META
 *
 * Never overwrites live island index.html.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const WRITE = args.includes('--write') || args.includes('-w');
const want = {
  gili: args.includes('--gili'),
  sumba: args.includes('--sumba'),
  sumbawa: args.includes('--sumbawa'),
  lombok: args.includes('--lombok'),
};
const ANY = want.gili || want.sumba || want.sumbawa || want.lombok;
if (!ANY) {
  want.gili = want.sumba = want.sumbawa = want.lombok = true;
}

const results = [];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function writeJson(rel, obj) {
  const p = path.join(ROOT, rel);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  return p;
}

function extractPricing(html, label) {
  const m = html.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  if (!m) throw new Error(`${label}: PRICING not found`);
  return new Function('return (' + m[1] + ')')();
}

function nearOf(area) {
  return (
    area?.land?.segments?.near_coast?.usd_per_are ||
    area?.land?.per_are_usd ||
    null
  );
}

function pairEq(a, b) {
  if (!a || !b) return !a && !b;
  return a[0] === b[0] && a[1] === b[1];
}

function deepNotes(a) {
  return (a?.land?.notes || a?.notes || '').length;
}

// ── Gili ─────────────────────────────────────────────────────────
function syncGili() {
  const label = 'gili';
  const rel = 'gili-islands/build/land_meta.json';
  const live = extractPricing(read('gili-islands/index.html'), label);
  const prev = JSON.parse(read(rel));
  const prevAreas = prev.areas || prev;
  const out = {};
  let added = 0,
    bandDrift = 0,
    notesDrift = 0;
  for (const [k, a] of Object.entries(live.areas || {})) {
    out[k] = a;
    if (!prevAreas[k]) added++;
    const ln = nearOf(a);
    const mn =
      prevAreas[k]?.land?.segments?.near_coast?.usd_per_are ||
      prevAreas[k]?.land?.per_are_usd;
    if (ln && mn && !pairEq(ln, mn)) bandDrift++;
    if (Math.abs(deepNotes(a) - deepNotes(prevAreas[k])) > 20) notesDrift++;
  }
  const missing = Object.keys(prevAreas).filter((k) => !out[k]).length;
  const row = {
    key: label,
    target: rel,
    areas: Object.keys(out).length,
    added,
    removed: missing,
    bandDrift,
    notesDrift,
    wrote: false,
  };
  if (WRITE) {
    writeJson(rel, out);
    row.wrote = true;
  }
  results.push(row);
}

// ── Sumba ────────────────────────────────────────────────────────
function pickSumbaMeta(area) {
  const L = area.land || {};
  const m = {};
  if (L.notes) m.notes = L.notes;
  if (L.tenure) m.tenure = L.tenure;
  if (L.zoning_note) m.zoning_note = L.zoning_note;
  if (L.access) m.access = L.access;
  if (L.water_type) m.water_type = L.water_type;
  if (area.invest) m.invest = area.invest;
  if (area.verified) m.verified = area.verified;
  if (L.plot_are_typical) m.plot_are_typical = L.plot_are_typical;
  if (L.buildable_pct != null) m.buildable_pct = L.buildable_pct;
  if (L.has_beachfront != null) m.has_beachfront = L.has_beachfront;
  if (L.is_cliff != null) m.is_cliff = L.is_cliff;
  if (L.is_urban != null) m.is_urban = L.is_urban;
  return m;
}

function syncSumba() {
  const label = 'sumba';
  const rel = 'pulau-sumba/build/land_meta.json';
  const live = extractPricing(read('pulau-sumba/index.html'), label);
  const prev = JSON.parse(read(rel));
  const prevAreas = prev.areas || prev;
  const out = {};
  let added = 0,
    tenureDrift = 0,
    notesDrift = 0,
    verifiedDrift = 0;
  for (const [k, a] of Object.entries(live.areas || {})) {
    out[k] = pickSumbaMeta(a);
    if (!prevAreas[k]) added++;
    else {
      if ((a.land?.tenure || '') !== (prevAreas[k].tenure || prevAreas[k].land?.tenure || ''))
        tenureDrift++;
      if (Math.abs(deepNotes(a) - deepNotes(prevAreas[k])) > 20) notesDrift++;
      const lv = a.verified ? String(a.verified) : '';
      const mv = prevAreas[k].verified ? String(prevAreas[k].verified) : '';
      if (lv !== mv) verifiedDrift++;
    }
  }
  const missing = Object.keys(prevAreas).filter((k) => !out[k]).length;
  const row = {
    key: label,
    target: rel,
    areas: Object.keys(out).length,
    added,
    removed: missing,
    tenureDrift,
    notesDrift,
    verifiedDrift,
    wrote: false,
  };
  if (WRITE) {
    writeJson(rel, out);
    row.wrote = true;
  }
  results.push(row);
}

// ── Sumbawa ──────────────────────────────────────────────────────
function syncSumbawa() {
  const label = 'sumbawa';
  const rel = 'sumbawa-map/build/data/areas_content.json';
  const live = extractPricing(read('sumbawa-map/index.html'), label);
  const content = JSON.parse(read(rel));
  let landNearWrite = 0,
    tenureDrift = 0,
    notesDrift = 0,
    investWrite = 0,
    missingContent = 0;

  for (const [k, a] of Object.entries(live.areas || {})) {
    if (!content[k]) {
      missingContent++;
      continue;
    }
    const L = a.land || {};
    const C = content[k];
    if (!C.land) C.land = {};
    if (!C.pricing) C.pricing = {};

    const ln = L.segments?.near_coast?.usd_per_are;
    const cn = C.pricing.land_near_usd;
    if (ln) {
      if (!cn || !pairEq(ln, cn)) landNearWrite++;
      if (WRITE) {
        C.pricing.land_near_usd = ln;
      }
    }
    if (L.notes) {
      if ((C.land.notes || '').length !== L.notes.length) notesDrift++;
      if (WRITE) {
        C.land.notes = L.notes;
        if (!C.pricing.notes || C.pricing.notes.length < L.notes.length * 0.5) {
          C.pricing.notes = L.notes;
        }
      }
    }
    if (L.tenure) {
      if ((C.land.tenure || '') !== L.tenure) tenureDrift++;
      if (WRITE) C.land.tenure = L.tenure;
    }
    if (WRITE) {
      if (L.zoning_note) C.land.zoning_note = L.zoning_note;
      if (L.access) C.land.access = L.access;
      if (L.water_type) C.land.water_type = L.water_type;
      if (L.plot_are_typical) C.land.plot_are_typical = L.plot_are_typical;
      if (L.buildable_pct != null) C.land.buildable_pct = L.buildable_pct;
      if (L.has_beachfront != null) C.land.has_beachfront = L.has_beachfront;
      if (L.is_cliff != null) C.land.is_cliff = L.is_cliff;
      if (L.is_urban != null) C.land.is_urban = L.is_urban;
      if (a.invest) {
        C.invest = a.invest;
        investWrite++;
      }
      if (a.verified) C.verified = a.verified;
    } else if (a.invest) {
      investWrite++;
    }
  }

  const row = {
    key: label,
    target: rel,
    areas: Object.keys(live.areas || {}).length,
    missingContent,
    landNearWouldUpdate: landNearWrite,
    tenureDrift,
    notesDrift,
    investTouched: investWrite,
    wrote: false,
  };
  if (WRITE) {
    writeJson(rel, content);
    row.wrote = true;
  }
  results.push(row);
}

// ── Lombok (pricing.mjs AREA_NOTES + LAND_META) ─────────────────
function syncLombok() {
  const label = 'lombok';
  const rel = 'lombok-map-build/data/pricing.mjs';
  // Prefer dedicated full sync when writing (handles ESM block rewrite)
  if (WRITE) {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'sync_lombok_land_meta.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    results.push({
      key: label,
      target: rel,
      wrote: r.status === 0,
      exit: r.status,
      stdout: (r.stdout || '').trim().slice(0, 200),
      stderr: (r.stderr || '').trim().slice(0, 200),
    });
    if (r.status !== 0) {
      console.error('lombok sync failed', r.status, r.stderr || r.stdout);
    }
    return;
  }

  // Dry-run: compare live vs exported LAND_META without mutating
  const live = extractPricing(read('pulau-lombok-cloudflare-ready/index.html'), label);
  let pm = read(rel);
  // crude extract LAND_META object
  const m = pm.match(/export const LAND_META = (\{[\s\S]*?\});\s*\n/);
  const n = pm.match(/export const AREA_NOTES = (\{[\s\S]*?\});\s*\n/);
  let meta = {},
    notes = {};
  try {
    if (m) meta = new Function('return (' + m[1] + ')')();
    if (n) notes = new Function('return (' + n[1] + ')')();
  } catch (e) {
    results.push({ key: label, target: rel, error: 'parse pricing.mjs: ' + e.message });
    return;
  }
  let missingMeta = 0,
    tenureDrift = 0,
    notesDrift = 0,
    liveKeys = 0;
  for (const [k, a] of Object.entries(live.areas || {})) {
    liveKeys++;
    if (!meta[k]) missingMeta++;
    else if ((a.land?.tenure || '') !== (meta[k].tenure || '')) tenureDrift++;
    const ln = (a.land?.notes || '').length;
    const nn = (notes[k] || '').length;
    if (ln >= 140 && Math.abs(ln - nn) > 40) notesDrift++;
  }
  results.push({
    key: label,
    target: rel,
    areas: liveKeys,
    metaKeys: Object.keys(meta).length,
    notesKeys: Object.keys(notes).length,
    missingMeta,
    tenureDrift,
    notesDrift,
    wrote: false,
  });
}

if (want.gili) syncGili();
if (want.sumba) syncSumba();
if (want.sumbawa) syncSumbawa();
if (want.lombok) syncLombok();

const summary = {
  root: ROOT,
  mode: WRITE ? 'write' : 'dry-run',
  results,
};

console.log(JSON.stringify(summary, null, 2));

if (WRITE) {
  // Re-check parity after write
  const p = spawnSync(process.execPath, [path.join(__dirname, 'parity_land_meta.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  console.log((p.stdout || '').trim().split('\n').slice(-3).join('\n'));
  if (p.status !== 0) {
    console.error('post-sync parity_land_meta failed');
    process.exit(p.status || 1);
  }
  // Lombok pricing parity when lombok written
  if (want.lombok) {
    const lp = spawnSync(process.execPath, [path.join(__dirname, 'parity_pricing.mjs')], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    console.log((lp.stdout || '').trim().split('\n').slice(-2).join('\n'));
    if (lp.status !== 0) {
      console.error('post-sync parity_pricing failed');
      process.exit(lp.status || 1);
    }
  }
}

const failed = results.some((r) => r.error || (r.exit != null && r.exit !== 0));
console.log(
  WRITE ? 'SYNC WRITE OK' : 'SYNC DRY-RUN OK',
  results.map((r) => r.key + (r.wrote ? ':wrote' : ':check')).join(' ')
);
process.exit(failed ? 1 : 0);
