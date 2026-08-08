/**
 * Place-UX durability harness — hop / focus / folio name / atlas close-area /
 * land panel place-share.
 * Safe to re-run (patches are idempotent). Does not rewrite live if already present.
 *
 *   node wire_place_ux.mjs
 *   npm run wire:place
 *
 * Features checked / restored on live sheets + key builders:
 *   hopAdjacentArea, focusMapOnArea, folioName, takeover__hop,
 *   hop-area + close-area listeners, openArea → focusMapOnArea call,
 *   placeShareUrl / data-place-share / takeover__share
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const TARGETS = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  'gili-islands/build/index.html',
  'sumbawa-map/build/template/pulau-engine.html',
];

const CHECKS = [
  ['hopAdjacentArea', /function hopAdjacentArea/],
  ['focusMapOnArea', /function focusMapOnArea/],
  ['focusCall', /focusMapOnArea\(\s*key\s*\)/],
  ['folioName', /id="folioName"/],
  ['folioHop', /takeover__hop/],
  ['hopAreaMsg', /hop-area/],
  ['closeAreaMsg', /close-area/],
  ['placeShare', /function placeShareUrl/],
  ['placeShareBtn', /data-place-share/],
];

function audit(rel) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return { rel, missing: ['file'], ok: false };
  const h = fs.readFileSync(p, 'utf8');
  // focusCall must not only match the function signature
  const stripped = h.replace(/function focusMapOnArea\(\s*key\s*\)/g, '');
  const missing = [];
  for (const [name, re] of CHECKS) {
    if (name === 'focusCall') {
      if (!/focusMapOnArea\(\s*key\s*\)/.test(stripped)) missing.push(name);
    } else if (!re.test(h)) {
      missing.push(name);
    }
  }
  return { rel, missing, ok: missing.length === 0 };
}

const before = TARGETS.map(audit);
const needHop = before.some((r) =>
  r.missing.some((m) => !['placeShare', 'placeShareBtn'].includes(m) && m !== 'file')
);
const needShare = before.some((r) =>
  r.missing.includes('placeShare') || r.missing.includes('placeShareBtn')
);
const needPatch = needHop || needShare;

const hopPatches = [
  'patch_mode_hop.mjs',
  'patch_folio_hop.mjs',
  'patch_folio_name.mjs',
  'patch_map_focus.mjs',
  'patch_map_focus_call.mjs',
  'patch_close_area.mjs',
];

const ran = [];
function runPatch(script) {
  const sp = path.join(__dirname, script);
  if (!fs.existsSync(sp)) {
    ran.push({ script, skip: 'missing' });
    return;
  }
  const r = spawnSync(process.execPath, [sp], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  ran.push({
    script,
    status: r.status,
    out: ((r.stdout || '') + (r.stderr || '')).trim().slice(0, 160),
  });
  if (r.status !== 0) {
    console.error('patch failed', script, r.status, r.stderr || r.stdout);
  }
}

if (needHop) {
  for (const script of hopPatches) runPatch(script);
}
if (needShare) {
  runPatch('patch_land_share.mjs');
}

const after = TARGETS.map(audit);
const stillBad = after.filter((r) => !r.ok);

const summary = {
  root: ROOT,
  patched: needPatch,
  ran: needPatch
    ? ran.map((x) => x.script + (x.skip || ':' + x.status))
    : ['noop — all present'],
  before: before.map((r) =>
    r.ok ? r.rel.split('/')[0] + ':ok' : r.rel + ' missing ' + r.missing.join(',')
  ),
  after: after.map((r) =>
    r.ok
      ? r.rel.split('/')[0] +
        (r.rel.includes('build') || r.rel.includes('template')
          ? '/' + path.basename(path.dirname(r.rel))
          : '') +
        ':ok'
      : r.rel + ' missing ' + r.missing.join(',')
  ),
  hard: stillBad.length,
  share: after.every((r) => r.ok || !r.missing.some((m) => m.startsWith('placeShare'))),
};

console.log(JSON.stringify(summary, null, 2));
if (stillBad.length) {
  console.error('PLACE UX WIRE FAIL', stillBad.length);
  process.exit(1);
}
console.log('PLACE UX OK', after.length + ' targets (hop · focus · folio · close · share)');
process.exit(0);
