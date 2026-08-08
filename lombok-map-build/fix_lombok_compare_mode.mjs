import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const p = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../pulau-lombok-cloudflare-ready/index.html');
let H = fs.readFileSync(p, 'utf8');

const reps = [
  [
    "const modeMap = { '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land',  };",
    "const modeMap = { '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land', '5': 'compare' };",
  ],
  [
    "if (['discover','rental','buying','land'].includes(requestedMode)) {",
    "if (['discover','rental','buying','land','compare'].includes(requestedMode)) {",
  ],
  [
    "if (mode !== 'discover') buildLegend(mode);\n    // Don't re-render takeover",
    "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);\n    // Don't re-render takeover",
  ],
];

for (const [a, b] of reps) {
  if (!H.includes(a)) console.warn('MISS', a.slice(0, 70));
  else {
    H = H.replace(a, b);
    console.log('OK', a.slice(0, 60));
  }
}

// atlas cover: ensure Lombok land chip still works; add compare deep link optional
const atlas = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html');
let A = fs.readFileSync(atlas, 'utf8');
if (!A.includes('sheet=lombok&mode=compare')) {
  // after Lombok land chip
  const needle = "llc.innerHTML='<span class=\"dot\">◆</span> Lombok land';\nchipbar.appendChild(llc);";
  if (A.includes(needle)) {
    A = A.replace(
      needle,
      needle +
        "\nconst lcc = document.createElement('a');\nlcc.className='chip zone'; lcc.href='view.html?sheet=lombok&mode=compare';\nlcc.innerHTML='<span class=\"dot\">◆</span> Lombok ledger';\nchipbar.appendChild(lcc);"
    );
    fs.writeFileSync(atlas, A);
    console.log('atlas Lombok ledger chip added');
  } else console.warn('atlas chip needle miss');
}

fs.writeFileSync(p, H);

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
console.log('final', {
  key5: H.includes("'5': 'compare'"),
  urlCompare: H.includes("'compare'].includes(requestedMode)"),
  buildLegend: H.includes("mode !== 'compare') buildLegend"),
});
