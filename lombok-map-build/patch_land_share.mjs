/**
 * Inject land-panel place share control on all 5 live island sheets.
 * Framed: copies parent atlas URL (sheet·mode·area). Standalone: sheet ?mode=&area=.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SHEETS = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  // rebuild durability
  'sumbawa-map/build/template/pulau-engine.html',
  'gili-islands/build/index.html',
];

const CSS = `
/* Place share — copy deep-link from land panel */
.takeover__share {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 9px 14px;
  border: 1px dashed var(--line-2, #c8b791);
  border-radius: 4px;
  background: var(--paper-soft, #faf4e4);
  color: var(--ink-dim, #6b5f4f);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition: border-color .15s, color .15s, background .15s;
}
.takeover__share:hover {
  border-color: var(--teak, #b8612e);
  color: var(--teak-deep, #965025);
  background: var(--paper-warm, #f0e6d0);
}
.takeover__share.ok {
  border-style: solid;
  border-color: var(--jungle, #2a5d4e);
  color: var(--jungle, #2a5d4e);
}
`;

const HELPERS = `
/* Place deep-link share (land panel) — atlas parent URL when framed */
function placeShareUrl(areaKey, mode) {
  mode = (mode || document.body.getAttribute('data-mode') || 'land').toLowerCase();
  if (!['discover','rental','buying','land','compare'].includes(mode)) mode = 'land';
  const key = (areaKey || window._openAreaKey || '').toLowerCase();
  try {
    if (window.parent && window.parent !== window) {
      const pu = new URL(window.parent.location.href);
      if (mode === 'discover') pu.searchParams.delete('mode');
      else pu.searchParams.set('mode', mode);
      if (key && /^[a-z0-9_]{2,48}$/.test(key)) pu.searchParams.set('area', key);
      else pu.searchParams.delete('area');
      pu.searchParams.delete('place');
      pu.hash = '';
      return pu.toString();
    }
  } catch (e) {}
  const u = new URL(location.href);
  if (mode === 'discover') u.searchParams.delete('mode');
  else u.searchParams.set('mode', mode);
  if (key && /^[a-z0-9_]{2,48}$/.test(key)) u.searchParams.set('area', key);
  else u.searchParams.delete('area');
  u.searchParams.delete('place');
  u.hash = '';
  return u.toString();
}
async function copyPlaceShare(areaKey, btn) {
  const url = placeShareUrl(areaKey, 'land');
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      ok = true;
    }
  } catch (e) { ok = false; }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e2) { ok = false; }
  }
  if (btn) {
    const prev = btn.textContent;
    btn.classList.toggle('ok', ok);
    btn.textContent = ok ? '✓ Link copied' : 'Copy failed';
    btn.title = ok ? url : (prev + ' · failed');
    clearTimeout(btn._shareT);
    btn._shareT = setTimeout(() => {
      btn.classList.remove('ok');
      btn.textContent = prev;
      btn.title = 'Copy shareable land link';
    }, 1600);
  }
  return ok;
}
if (!window._pulauShareBound) {
  window._pulauShareBound = true;
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-place-share]');
    if (!b) return;
    e.preventDefault();
    copyPlaceShare(b.getAttribute('data-place-share') || window._openAreaKey, b);
  });
}
`;

const SHARE_HTML = "${platLink}\n    <button type=\"button\" class=\"takeover__share\" data-place-share=\"${key}\" title=\"Copy shareable land link\">⎘ Copy place link</button>\n    ${verifiedBadge}";

// Note: in file we need template literal markers as they appear in source
const NEEDLE = '${platLink}\n    ${verifiedBadge}';
const REPL = '${platLink}\n    <button type="button" class="takeover__share" data-place-share="${key}" title="Copy shareable land link">⎘ Copy place link</button>\n    ${verifiedBadge}';

const results = [];

for (const rel of SHEETS) {
  const p = path.join(ROOT, rel);
  let html = fs.readFileSync(p, 'utf8');
  const row = { rel, css: false, share: false, helpers: false };

  if (!html.includes('takeover__share')) {
    // inject CSS before </style> of first big style, or after takeover__unverified block
    if (html.includes('.takeover__unverified')) {
      html = html.replace(
        /(\.takeover__unverified\s*\{[^}]+\})/,
        '$1\n' + CSS.trim()
      );
      row.css = true;
    } else if (html.includes('</style>')) {
      html = html.replace('</style>', CSS + '\n</style>');
      row.css = true;
    }
  } else row.css = 'had';

  if (!html.includes('data-place-share')) {
    if (!html.includes(NEEDLE)) {
      // try CRLF
      const n2 = NEEDLE.replace(/\n/g, '\r\n');
      const r2 = REPL.replace(/\n/g, '\r\n');
      if (html.includes(n2)) {
        html = html.replace(n2, r2);
        row.share = true;
      } else {
        // looser: platLink then verifiedBadge on nearby lines
        const loose = /(\$\{platLink\})\s*\n(\s*)(\$\{verifiedBadge\})/;
        if (loose.test(html)) {
          html = html.replace(
            loose,
            '$1\n$2<button type="button" class="takeover__share" data-place-share="${key}" title="Copy shareable land link">⎘ Copy place link</button>\n$2$3'
          );
          row.share = true;
        } else {
          row.share = 'MISS';
        }
      }
    } else {
      html = html.replace(NEEDLE, REPL);
      row.share = true;
    }
  } else row.share = 'had';

  if (!html.includes('function placeShareUrl')) {
    // insert after notifyAtlasParent function block if present, else before openArea
    if (html.includes('function notifyAtlasParent')) {
      // insert after the whole notifyAtlasParent function (ends with }\nfunction openArea)
      if (html.includes('function openArea')) {
        html = html.replace(
          /(function notifyAtlasParent[\s\S]*?\n\}\n)(function openArea)/,
          '$1' + HELPERS.trim() + '\n$2'
        );
        row.helpers = html.includes('function placeShareUrl');
      }
    }
    if (!row.helpers && html.includes('function openArea')) {
      html = html.replace(
        'function openArea',
        HELPERS.trim() + '\nfunction openArea'
      );
      row.helpers = html.includes('function placeShareUrl');
    }
  } else row.helpers = 'had';

  fs.writeFileSync(p, html, 'utf8');
  results.push(row);
}

console.log(JSON.stringify(results, null, 2));
