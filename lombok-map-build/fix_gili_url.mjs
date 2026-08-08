import fs from 'fs';
const p = '../gili-islands/index.html';
let H = fs.readFileSync(p, 'utf8');
const a = "if (['discover', 'rental', 'buying', 'land'].includes(requested))";
const b = "if (['discover', 'rental', 'buying', 'land', 'compare'].includes(requested))";
if (!H.includes(a)) {
  console.log('miss');
  process.exit(1);
}
H = H.replace(a, b);
fs.writeFileSync(p, H);
console.log('ok', H.includes("'land', 'compare'].includes(requested)"));
