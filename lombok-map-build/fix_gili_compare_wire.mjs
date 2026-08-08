import fs from 'fs';
const p = '../gili-islands/index.html';
let H = fs.readFileSync(p, 'utf8');

const i = H.indexOf('function initModeSwitcher');
const j = H.indexOf('\n})();', i);
const chunk = H.slice(i, j + 6);
console.log('--- tail of mode switcher ---');
console.log(chunk.slice(-1200));

// Fix URL if missing requestedMode
if (!chunk.includes('requestedMode') && !chunk.includes("get('mode')")) {
  const inject = `
  // Deep-link ?mode=
  try {
    const requestedRawMode = new URLSearchParams(window.location.search).get('mode') || window.location.hash.replace('#', '');
    let requestedMode = (requestedRawMode || '').replace(/[\\s_]+/g, '-');
    if (['discover','rental','buying','land','compare'].includes(requestedMode)) {
      window.setTimeout(() => setMode(requestedMode), 0);
    }
  } catch (e) {}
`;
  H = H.slice(0, j) + inject + H.slice(j);
  console.log('injected URL mode bootstrap');
} else {
  // patch allowlist
  const patterns = [
    [
      "if (['discover', 'rental', 'buying', 'land'].includes(requestedMode))",
      "if (['discover', 'rental', 'buying', 'land', 'compare'].includes(requestedMode))",
    ],
    [
      "if (['discover','rental','buying','land'].includes(requestedMode))",
      "if (['discover','rental','buying','land','compare'].includes(requestedMode))",
    ],
  ];
  for (const [a, b] of patterns) {
    if (H.includes(a)) {
      H = H.replace(a, b);
      console.log('url allowlist patched');
    }
  }
}

// ensure window.setMapMode
if (!H.includes('window.setMapMode')) {
  // may already export
  console.log('no setMapMode export?');
}

fs.writeFileSync(p, H);

// verify
const H2 = fs.readFileSync(p, 'utf8');
const i2 = H2.indexOf('function initModeSwitcher');
const j2 = H2.indexOf('\n})();', i2);
const c2 = H2.slice(i2, j2 + 6);
console.log({
  key5: H2.includes("'5': 'compare'"),
  compareBtn: H2.includes('data-mode-btn="compare"'),
  url: c2.includes('compare') && (c2.includes('URLSearchParams') || c2.includes('requestedMode')),
  tagline: H2.includes("compare:  'Every place"),
  initLedger: H2.includes('(function initLedger()'),
});

let k = 0;
while ((k = H2.indexOf('<script', k)) >= 0) {
  const a = H2.indexOf('>', k) + 1;
  const b = H2.indexOf('</script>', a);
  const s = H2.slice(a, b);
  if (s.length > 200 && !H2.slice(k, a).includes('src=')) {
    try {
      new Function(s);
    } catch (e) {
      console.error('SYNTAX', e.message);
      process.exit(1);
    }
  }
  k = b + 1;
}
console.log('syntax ok');
