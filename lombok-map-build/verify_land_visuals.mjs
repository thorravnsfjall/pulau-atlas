import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of [
  'pulau-bali/index.html',
  'pulau-lombok-cloudflare-ready/index.html',
  'sumbawa-map/index.html',
  'pulau-sumba/index.html',
  'gili-islands/index.html',
]) {
  const H = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const checks = {
    terrain: H.includes('earth choropleth'),
    segkey: H.includes('frame__legend-segkey'),
    tierLabel: H.includes("TIER_LABEL = { S: 'Premium'"),
    landFill: H.includes('#5c2e14'),
    hoverNoDash: /data-mode="land"\][^{]*\.area-shape:hover[\s\S]{0,200}stroke-dasharray:\s*none/.test(H),
    oceanGuard: H.includes('Ocean must stay blue') || H.includes('#2a6278'),
  };
  // syntax
  let ok = true;
  let i = 0;
  while ((i = H.indexOf('<script', i)) >= 0) {
    const a = H.indexOf('>', i) + 1;
    const b = H.indexOf('</script>', a);
    const s = H.slice(a, b);
    if (s.length > 200 && !H.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        ok = false;
        console.error(f, e.message.slice(0, 100));
      }
    }
    i = b + 1;
  }
  console.log(f, checks, ok ? 'syntax-ok' : 'SYNTAX-FAIL');
}
