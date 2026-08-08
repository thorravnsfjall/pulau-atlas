import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const p = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../pulau-lombok-cloudflare-ready/index.html');
let H = fs.readFileSync(p, 'utf8');

const old = `        land:     'Fifty-three places.<br/>Land bands · tenure · product segments.',
      };`;
const neu = `        land:     'Fifty-three places.<br/>Land bands · tenure · product segments.',
        compare:  'Every place, every number.<br/>One honest ledger.',
      };`;
if (!H.includes(old)) {
  console.error('tagline pattern miss');
  process.exit(1);
}
H = H.replace(old, neu);

// Deep-link ?mode=compare if URL bootstrap exists
// Look for initial mode from query
if (!H.includes("params.get('mode')") && !H.includes('params.get("mode")')) {
  // common pattern: body data-mode discover on load
  const boot = H.indexOf("function initModeSwitcher");
  // after initModeSwitcher definition, find the call or end that binds buttons
  const bind = H.indexOf("document.querySelectorAll('.pagenav__btn')", boot);
  // Find where buttons get click listeners
  const clickRe = /pagenav__btn[\s\S]{0,200}addEventListener\(\s*['"]click['"]/;
  console.log('has click bind', clickRe.test(H.slice(boot, boot + 3000)));
}

// Ensure initial mode from URL is honored — search for existing
if (H.includes('URLSearchParams') && !H.includes("get('mode')")) {
  // inject after initModeSwitcher IIFE starts button bind — lighter: at end of initModeSwitcher before closing
  const marker = "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);";
  // Add URL mode restore near end of IIFE
  const endMarker = H.indexOf('})();', H.indexOf('function initModeSwitcher'));
  // find last setMode or button binding in that IIFE
  const iifeStart = H.indexOf('(function initModeSwitcher');
  const iifeEnd = H.indexOf('\n})();', iifeStart);
  const chunk = H.slice(iifeStart, iifeEnd);
  if (!chunk.includes('URLSearchParams') && !chunk.includes("get('mode')")) {
    const inject = `
  // Deep-link: ?mode=land|rental|buying|compare|discover
  try {
    const _m = new URLSearchParams(location.search).get('mode');
    if (_m && ['discover','rental','buying','land','compare'].includes(_m)) setMode(_m);
  } catch (e) {}
`;
    H = H.slice(0, iifeEnd) + inject + H.slice(iifeEnd);
    console.log('URL mode bootstrap injected');
  }
} else {
  console.log('mode URL handling check', H.includes("get('mode')"));
}

fs.writeFileSync(p, H);

// syntax
let i = 0;
while ((i = H.indexOf('<script', i)) >= 0) {
  const a = H.indexOf('>', i) + 1;
  const b = H.indexOf('</script>', a);
  const s = H.slice(a, b);
  if (s.length > 200 && !H.slice(i, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      console.error('SYNTAX', e.message);
      process.exit(1);
    }
  }
  i = b + 1;
}
console.log('ok compare tagline', H.includes("compare:  'Every place"));
console.log('modes', [...H.matchAll(/data-mode-btn="([^"]+)"/g)].map((m) => m[1]));
