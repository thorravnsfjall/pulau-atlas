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
];

for (const f of files) {
  const H = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const oceanUser = (H.match(/gradientUnits="userSpaceOnUse"/g) || []).length;
  const oceanObj = (H.match(/gradientUnits="objectBoundingBox"/g) || []).length;
  // bad: hover introduces animated dasharray numbers
  const badHoverDash = /area-shape:hover[^}]*stroke-dasharray:\s*[0-9]/.test(H);
  const landHoverNone = H.includes('data-mode="land"] .area-shape:hover') &&
    /data-mode="land"\] \.area-shape:hover[\s\S]{0,250}stroke-dasharray:\s*none/.test(H);
  const elegantHover = H.includes('no blink') || H.includes('elegant pricing hover') || H.includes('gentle lift');
  const oceanGuard = H.includes('Ocean must stay blue') || H.includes('#2a6278');
  const bgBlue = /background-color:\s*#2a6278/.test(H);

  let platKeys = 0;
  const pm = H.match(/const PLAT2_LINKS\s*=\s*(\{[\s\S]*?\});/);
  if (pm) {
    try {
      platKeys = Object.keys(new Function('return (' + pm[1] + ')')()).length;
    } catch (e) {
      platKeys = -1;
    }
  }
  let areas = 0;
  const pr = H.match(/const PRICING = (\{[\s\S]*?\});\s*\n/);
  if (pr) {
    try {
      areas = Object.keys(new Function('return (' + pr[1] + ')')().areas || {}).length;
    } catch (_) {}
  }
  // syntax
  let syn = true;
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        syn = false;
        console.error(f, 'SYNTAX', e.message.slice(0, 120));
      }
    }
    i = b + 1;
  }
  console.log(JSON.stringify({ f, oceanUser, oceanObj, badHoverDash, landHoverNone, elegantHover, oceanGuard, bgBlue, platKeys, areas, syn }));
}
