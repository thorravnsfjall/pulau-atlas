/**
 * Re-export product-aware land panels from live island sheets → land_product.js sources.
 * Rebuilds (assemble / build_sumba.py / sumbawa build.py) inject these over Bali templates.
 *
 *   node export_land_product.mjs           # dry-run (report drift)
 *   node export_land_product.mjs --write   # write sources from live
 *   node export_land_product.mjs --lombok --write
 *   npm run export:land-product / export:land-product:dry
 *
 * Never overwrites live island index.html.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const WRITE = args.includes('--write') || args.includes('-w');
const want = {
  lombok: args.includes('--lombok'),
  sumba: args.includes('--sumba'),
  sumbawa: args.includes('--sumbawa'),
};
if (!want.lombok && !want.sumba && !want.sumbawa) {
  want.lombok = want.sumba = want.sumbawa = true;
}

const TARGETS = [
  {
    key: 'lombok',
    live: 'pulau-lombok-cloudflare-ready/index.html',
    out: 'lombok-map-build/land_product.js',
    header: [
      '/**',
      ' * Lombok product-aware land panel — injected by assemble.mjs over Bali SRC.',
      ' * Source of truth extracted from live pulau-lombok-cloudflare-ready/index.html.',
      ' * Sets: SOUTH_SURF · WEST_RESORT · GILI · RINJANI · urban · east · craft · plain · port.',
      ' * Keep in sync with live; re-export: npm run export:land-product -- --write',
      ' */',
      '',
      '',
    ].join('\n'),
    probes: ['SOUTH_SURF', 'Mandalika', 'function renderLandPanel'],
    ban: /Canggu-belt|CANGGU_PRIME/,
  },
  {
    key: 'sumba',
    live: 'pulau-sumba/index.html',
    out: 'pulau-sumba/build/land_product.js',
    header: [
      '/**',
      ' * Sumba product-aware land panel — injected by build_sumba.py over Bali template.',
      ' * Source of truth extracted from live pulau-sumba/index.html.',
      ' * Sets: SW prestige · east savanna · highland · cultural · west-transition · port · offshore.',
      ' * Keep in sync with live; re-export: npm run export:land-product -- --write',
      ' */',
      '',
      '',
    ].join('\n'),
    probes: ['function renderLandPanel', 'nihiwatu', 'takeover__share'],
    ban: /Canggu-belt|CANGGU_PRIME/,
  },
  {
    key: 'sumbawa',
    live: 'sumbawa-map/index.html',
    out: 'sumbawa-map/build/land_product.js',
    header: [
      '/**',
      ' * Sumbawa product-aware land panel — injected by build/build.py over Bali template.',
      ' * Source of truth extracted from live sumbawa-map/index.html.',
      ' * Sets: WEST_SURF · LAKEY · MOYO · marine · south · east · port · urban · highland · farm · savanna.',
      ' * Keep in sync with live; re-export: npm run export:land-product -- --write',
      ' */',
      '',
      '',
    ].join('\n'),
    probes: ['WEST_SURF', 'maluk', 'function renderLandPanel'],
    ban: /Canggu-belt|CANGGU_PRIME|Echo Beach/,
  },
];

function extractRenderLandPanel(src) {
  const i = src.indexOf('function renderLandPanel');
  if (i < 0) return null;
  let depth = 0;
  let started = false;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') {
      depth++;
      started = true;
    } else if (c === '}') {
      depth--;
      if (started && depth === 0) return src.slice(i, j + 1);
    }
  }
  return null;
}

function norm(s) {
  return String(s || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .trim();
}

function bodyFromSourceFile(txt) {
  return extractRenderLandPanel(txt);
}

const rows = [];
let hard = 0;

for (const t of TARGETS) {
  if (!want[t.key]) continue;
  const livePath = path.join(ROOT, t.live);
  const outPath = path.join(ROOT, t.out);
  if (!fs.existsSync(livePath)) {
    rows.push({ key: t.key, error: 'live missing', wrote: false });
    hard++;
    continue;
  }
  const liveHtml = fs.readFileSync(livePath, 'utf8');
  const body = extractRenderLandPanel(liveHtml);
  if (!body) {
    rows.push({ key: t.key, error: 'renderLandPanel not found in live', wrote: false });
    hard++;
    continue;
  }
  let probeFail = null;
  for (const p of t.probes) {
    if (!body.includes(p)) {
      probeFail = p;
      break;
    }
  }
  if (probeFail) {
    rows.push({ key: t.key, error: 'live panel missing probe: ' + probeFail, wrote: false });
    hard++;
    continue;
  }
  if (t.ban && t.ban.test(body)) {
    rows.push({ key: t.key, error: 'live panel has banned Bali product keys', wrote: false });
    hard++;
    continue;
  }

  const next = t.header + body + '\n';
  let prevBody = null;
  let exists = fs.existsSync(outPath);
  if (exists) {
    prevBody = bodyFromSourceFile(fs.readFileSync(outPath, 'utf8'));
  }
  const equal = exists && norm(prevBody) === norm(body);
  let wrote = false;
  if (WRITE && !equal) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, next, 'utf8');
    wrote = true;
  } else if (WRITE && equal) {
    // refresh header comments even when body equal
    const cur = fs.readFileSync(outPath, 'utf8');
    if (norm(extractRenderLandPanel(cur)) === norm(body) && cur !== next) {
      fs.writeFileSync(outPath, next, 'utf8');
      wrote = true;
    }
  }
  rows.push({
    key: t.key,
    out: t.out,
    liveLen: body.length,
    equal,
    drift: !equal,
    wrote,
    mode: WRITE ? 'write' : 'dry-run',
  });
}

const summary = {
  root: ROOT,
  mode: WRITE ? 'write' : 'dry-run',
  hard,
  drifted: rows.filter((r) => r.drift).map((r) => r.key),
  rows,
};
console.log(JSON.stringify(summary, null, 2));
if (hard) {
  console.error('EXPORT LAND PRODUCT FAILED');
  process.exit(1);
}
if (!WRITE && rows.some((r) => r.drift)) {
  console.log('DRIFT: live ≠ land_product.js — run: npm run export:land-product');
} else if (!WRITE) {
  console.log('EXPORT DRY-RUN OK (live ≡ land_product for selected islands)');
} else {
  console.log(
    'EXPORT WRITE OK',
    rows.map((r) => r.key + (r.wrote ? ':wrote' : ':noop')).join(' ')
  );
}
