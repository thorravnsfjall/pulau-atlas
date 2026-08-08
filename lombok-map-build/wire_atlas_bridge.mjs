/**
 * Inject / upgrade notifyAtlasParent bridge into island sheets so view.html can
 * mirror ?mode= and ?area= (and areaName display labels) as the user navigates.
 *
 * Safe to re-run: upgrades HELPER body if areaName is missing.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const files = [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
  // builder outputs / templates that may be served or rebuilt
  'gili-islands/build/index.html',
  'sumbawa-map/build/template/pulau-engine.html',
];

const HELPER = `
/* Atlas parent bridge — sheet URL + framed view.html ?mode=&area= */
function notifyAtlasParent(partial) {
  try {
    const mode = (partial && partial.mode) || document.body.getAttribute('data-mode') || 'discover';
    const area = (partial && Object.prototype.hasOwnProperty.call(partial, 'area'))
      ? partial.area
      : (window._openAreaKey || null);
    // Real place label for atlas title bar (falls back to key prettify in view.html)
    let areaName = null;
    if (area && typeof AREAS === 'object' && AREAS[area] && AREAS[area].name) {
      areaName = String(AREAS[area].name).slice(0, 80);
    } else if (partial && partial.areaName) {
      areaName = String(partial.areaName).slice(0, 80);
    }
    // Standalone refresh + iframe mirror: keep this sheet's query honest
    try {
      const u = new URL(location.href);
      const m = String(mode || 'discover').toLowerCase().replace(/[\\s_]+/g, '-');
      if (['rental', 'buying', 'land', 'compare'].includes(m)) u.searchParams.set('mode', m);
      else u.searchParams.delete('mode');
      const key = area == null ? '' : String(area).toLowerCase().trim();
      if (key && /^[a-z0-9_]{2,48}$/.test(key)) u.searchParams.set('area', key);
      else u.searchParams.delete('area');
      u.searchParams.delete('place');
      const next = u.pathname + u.search + u.hash;
      const cur = location.pathname + location.search + location.hash;
      if (next !== cur) history.replaceState({ mode: m, area: key || null }, '', next);
    } catch (_) {}
    if (!window.parent || window.parent === window) return;
    window.parent.postMessage({ source: 'pulau-sheet', type: 'atlas-state', mode: mode, area: area, areaName: areaName }, window.location.origin);
  } catch (e) {}
}
`;

const HELPER_RE =
  /\/\* Atlas parent bridge[\s\S]*?function notifyAtlasParent\(partial\) \{[\s\S]*?\n\}\n?/;

function ensureHooks(h, rel) {
  let hits = [];
  if (!h.includes('function openArea(key)') && !h.includes('function openArea(key) {')) {
    return { h, hits, skip: 'no openArea' };
  }

  const hasUrlMirror = /history\.replaceState/.test(h) && /notifyAtlasParent/.test(h) &&
    /searchParams\.set\(\s*['"]area['"]/.test(h);
  if (!h.includes('function notifyAtlasParent')) {
    h = h.replace(/function openArea\(key\) \{/, HELPER + 'function openArea(key) {');
    hits.push('inject-helper');
  } else if (
    !hasUrlMirror ||
    (!h.includes('areaName: areaName') && !h.includes('areaName:areaName'))
  ) {
    if (HELPER_RE.test(h)) {
      h = h.replace(HELPER_RE, HELPER.trim() + '\n');
      hits.push(hasUrlMirror ? 'upgrade-helper' : 'upgrade-url-mirror');
    } else {
      // bare function without comment banner
      const re =
        /function notifyAtlasParent\(partial\) \{[\s\S]*?\n\}/;
      if (re.test(h)) {
        h = h.replace(re, HELPER.replace(/^[\s\S]*?function notifyAtlasParent/, 'function notifyAtlasParent').trim());
        hits.push(hasUrlMirror ? 'upgrade-bare-helper' : 'upgrade-bare-url-mirror');
      } else {
        return { h, hits, skip: 'bridge shape unknown' };
      }
    }
  }

  if (!h.includes('window._openAreaKey = key')) {
    const needle = "document.body.classList.add('takeover-open');";
    const first = h.indexOf(needle);
    if (first >= 0) {
      h =
        h.slice(0, first + needle.length) +
        "\n  window._openAreaKey = key;\n  notifyAtlasParent({ area: key });" +
        h.slice(first + needle.length);
      hits.push('open-hook');
    }
  } else if (!h.includes("notifyAtlasParent({ area: key })") && !h.includes('notifyAtlasParent({ area: key })')) {
    // has key but maybe no notify on open
    const k = h.indexOf('window._openAreaKey = key');
    if (k >= 0 && !h.slice(k, k + 80).includes('notifyAtlasParent')) {
      h =
        h.slice(0, k) +
        "window._openAreaKey = key;\n  notifyAtlasParent({ area: key });" +
        h.slice(k + 'window._openAreaKey = key'.length);
      hits.push('open-notify');
    }
  }

  const closeNeedle = 'function closeArea() {';
  const ci = h.indexOf(closeNeedle);
  if (ci >= 0) {
    const insertAt = ci + closeNeedle.length;
    if (!h.slice(insertAt, insertAt + 120).includes('_openAreaKey = null')) {
      h =
        h.slice(0, insertAt) +
        "\n  window._openAreaKey = null;\n  notifyAtlasParent({ area: null });" +
        h.slice(insertAt);
      hits.push('close-hook');
    }
  }

  const sm = h.indexOf('function setMode(mode)');
  if (sm >= 0) {
    const attr = "document.body.setAttribute('data-mode', mode);";
    const ai = h.indexOf(attr, sm);
    if (ai >= 0 && !h.slice(ai, ai + 200).includes('notifyAtlasParent({ mode')) {
      h =
        h.slice(0, ai + attr.length) +
        "\n    notifyAtlasParent({ mode: mode, area: window._openAreaKey || null });" +
        h.slice(ai + attr.length);
      hits.push('setMode-hook');
    }
  }

  return { h, hits };
}

for (const f of files) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) {
    console.log('skip missing', f);
    continue;
  }
  let h = fs.readFileSync(p, 'utf8');
  const beforeUrl =
    /history\.replaceState/.test(h) &&
    /function notifyAtlasParent/.test(h) &&
    /searchParams\.set\(\s*['"]area['"]/.test(
      (h.match(/function notifyAtlasParent\(partial\) \{[\s\S]*?\n\}/) || [''])[0]
    );
  const { h: out, hits, skip } = ensureHooks(h, f);
  if (skip) {
    console.log(f, 'skip', skip);
    continue;
  }
  if (hits.length === 0 && beforeUrl) {
    console.log(f, 'ok (url mirror present)');
    continue;
  }
  // syntax check scripts
  let fails = 0,
    i = 0;
  while ((i = out.indexOf('<script', i)) >= 0) {
    const a = out.indexOf('>', i) + 1;
    const b = out.indexOf('</script>', a);
    if (b < 0) break;
    const s = out.slice(a, b);
    if (s.length > 200 && !out.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        fails++;
        console.error('FAIL', f, e.message.slice(0, 100));
      }
    }
    i = b + 1;
  }
  if (fails) {
    console.error('abort write', f);
    continue;
  }
  fs.writeFileSync(p, out, 'utf8');
  console.log(f, 'patched', hits.join(',') || 'areaName-upgrade');
}

console.log('DONE wire_atlas_bridge');
