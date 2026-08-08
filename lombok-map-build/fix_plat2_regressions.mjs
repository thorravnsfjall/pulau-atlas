/**
 * Fix Plat II regressions:
 * - Sumba shipped Bali's PLAT2_LINKS + always injects broken plat2.html links
 * - openArea fallback always showed Plat II even without a key / without plat2.html
 * - Land panels should only emit CTA when a real keyed link exists
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OPEN_AREA_INJECT_OLD = `  // Phase 6.15 — cross-link into the all-Bali zoning sheet (Plat II)
  const zc = PLAT2_LINKS[key];
  article.insertAdjacentHTML('beforeend', zc
    ? '<a class="plat2link" href="plat2.html?lat=' + zc[0] + '&lon=' + zc[1] + '&z=' + zc[2] + '">▤ Land zoning here · Plat II → <span class="plat2link__approx">±1 km</span></a>'
    : '<a class="plat2link" href="plat2.html">▤ Land zoning · open Plat II →</a>');
`;

const OPEN_AREA_INJECT_NEW = `  // Plat II — only when this sheet ships zoning coords for the area (never a dead link)
  if (typeof PLAT2_LINKS === 'object' && PLAT2_LINKS && !article.querySelector('.plat2link')) {
    const zc = PLAT2_LINKS[key];
    if (zc) {
      article.insertAdjacentHTML('beforeend',
        '<a class="plat2link" href="plat2.html?lat=' + zc[0] + '&lon=' + zc[1] + '&z=' + zc[2] + '">▤ Land zoning here · Plat II → <span class="plat2link__approx">±1 km</span></a>');
    }
  }
`;

const PLAT_LINK_OLD = `  const platLink = (typeof PLAT2_LINKS === 'object' && PLAT2_LINKS[key])
    ? (() => {
        const zc = PLAT2_LINKS[key];
        return '<a class="plat2link" href="plat2.html?lat=' + zc[0] + '&lon=' + zc[1] + '&z=' + zc[2] + '">▤ Zoning map here · Plat II → <span class="plat2link__approx">±1 km</span></a>';
      })()
    : (typeof PLAT2_LINKS === 'object'
        ? '<a class="plat2link" href="plat2.html">▤ Open land zoning · Plat II →</a>'
        : '');
`;

const PLAT_LINK_NEW = `  const platLink = (typeof PLAT2_LINKS === 'object' && PLAT2_LINKS && PLAT2_LINKS[key])
    ? (() => {
        const zc = PLAT2_LINKS[key];
        return '<a class="plat2link" href="plat2.html?lat=' + zc[0] + '&lon=' + zc[1] + '&z=' + zc[2] + '">▤ Zoning map here · Plat II → <span class="plat2link__approx">±1 km</span></a>';
      })()
    : '';
`;

function syntaxCheck(H, label) {
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        console.error('SYNTAX FAIL', label, e.message.slice(0, 140));
        return false;
      }
    }
    i = b + 1;
  }
  return true;
}

function patchPlatLink(H) {
  if (H.includes(PLAT_LINK_OLD)) return { H: H.replace(PLAT_LINK_OLD, PLAT_LINK_NEW), hit: true };
  const re =
    /const platLink = \(typeof PLAT2_LINKS === 'object' && PLAT2_LINKS\[key\]\)\s*\?[\s\S]*?:\s*\(typeof PLAT2_LINKS === 'object'\s*\?[\s\S]*?:\s*''\);/;
  if (re.test(H)) return { H: H.replace(re, PLAT_LINK_NEW.trim()), hit: 're' };
  return { H, hit: false };
}

// ── Sumba ────────────────────────────────────────────────────────
{
  const file = path.join(ROOT, 'pulau-sumba/index.html');
  let H = fs.readFileSync(file, 'utf8');
  const before = H.length;

  const start = H.indexOf('/* ---- Plat II deep links (Phase 6.15)');
  // Find end of PLAT2_LINKS object: "};\n\nfunction openArea" or similar
  let end = -1;
  if (start >= 0) {
    const after = H.indexOf('const PLAT2_LINKS = {', start);
    if (after >= 0) {
      // brace match
      let i = H.indexOf('{', after);
      let depth = 0;
      for (; i < H.length; i++) {
        if (H[i] === '{') depth++;
        else if (H[i] === '}') {
          depth--;
          if (depth === 0) {
            end = i + 1; // after }
            // skip semicolon
            if (H[end] === ';') end++;
            break;
          }
        }
      }
    }
  }

  if (start >= 0 && end > start) {
    const replacement = `/* ---- Plat II --------------------------------------------------------
   Sumba does not ship a Plat II zoning sheet. Keep the hook null so
   land panels never emit dead plat2.html links (Bali-only feature). */
const PLAT2_LINKS = null;
`;
    H = H.slice(0, start) + replacement + H.slice(end);
  } else {
    console.error('Sumba: could not locate PLAT2_LINKS block', { start, end });
  }

  if (H.includes(OPEN_AREA_INJECT_OLD)) {
    H = H.replace(OPEN_AREA_INJECT_OLD, OPEN_AREA_INJECT_NEW);
  } else {
    console.warn('Sumba: openArea inject pattern not exact');
  }

  const pl = patchPlatLink(H);
  H = pl.H;

  // Drop masthead links to missing plat2.html
  H = H.replace(
    /<a class="frame__platlink"[^>]*href="plat2\.html"[^>]*>[\s\S]*?<\/a>\s*/g,
    ''
  );

  fs.writeFileSync(file, H);
  console.log('Sumba', {
    delta: H.length - before,
    platNull: H.includes('const PLAT2_LINKS = null'),
    noCanggu: !H.includes('canggu: [-8.6597'),
    openSafe: H.includes('never a dead link'),
    platLink: pl.hit,
    syn: syntaxCheck(H, 'sumba'),
  });
}

// ── Bali ─────────────────────────────────────────────────────────
{
  const file = path.join(ROOT, 'pulau-bali/index.html');
  let H = fs.readFileSync(file, 'utf8');
  const before = H.length;
  const hits = [];
  if (H.includes(OPEN_AREA_INJECT_OLD)) {
    H = H.replace(OPEN_AREA_INJECT_OLD, OPEN_AREA_INJECT_NEW);
    hits.push('openArea');
  }
  const pl = patchPlatLink(H);
  H = pl.H;
  if (pl.hit) hits.push('platLink:' + pl.hit);
  fs.writeFileSync(file, H);
  console.log('Bali', { delta: H.length - before, hits, syn: syntaxCheck(H, 'bali') });
}

// ── Other islands: no dead fallback CTA ──────────────────────────
for (const rel of [
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'gili-islands/index.html',
]) {
  const file = path.join(ROOT, rel);
  let H = fs.readFileSync(file, 'utf8');
  const before = H.length;
  const pl = patchPlatLink(H);
  H = pl.H;
  fs.writeFileSync(file, H);
  console.log(rel, { delta: H.length - before, platLink: pl.hit, syn: syntaxCheck(H, rel) });
}

// Final verify
{
  const sumba = fs.readFileSync(path.join(ROOT, 'pulau-sumba/index.html'), 'utf8');
  const bali = fs.readFileSync(path.join(ROOT, 'pulau-bali/index.html'), 'utf8');
  console.log('VERIFY', {
    sumbaBaliCoords: /canggu:\s*\[-8\.6597/.test(sumba),
    sumbaDeadOpen: sumba.includes('▤ Land zoning · open Plat II'),
    baliStillHasPlat2: /const PLAT2_LINKS = \{/.test(bali) && bali.includes('canggu:'),
    baliNoDeadFallback: !bali.includes("▤ Land zoning · open Plat II →</a>');"),
  });
}
console.log('DONE');
