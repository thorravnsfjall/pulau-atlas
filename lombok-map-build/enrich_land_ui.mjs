// One-shot polish for Lombok land UI strings + atlas cover blurb.
import fs from 'fs';

const path = new URL('../pulau-lombok-cloudflare-ready/index.html', import.meta.url);
let H = fs.readFileSync(path, 'utf8');
const before = H.length;

H = H.replace(
  "land:     'Fifty-three places.<br/>The price of the ground.'",
  "land:     'Fifty-three places.<br/>Land bands · tenure · product segments.'"
);

const oldSeg = "let SEG_SUB = { inland: 'Village / interior plots', near_coast: 'Main road / partial view', beachfront: 'Prime waterfront strip' };";
const newSeg = "let SEG_SUB = { inland: 'Village / interior · conversion risk', near_coast: 'Main road / partial view · ops-ready', beachfront: 'Prime waterfront strip · scarce' };";
if (H.includes(oldSeg)) H = H.replace(oldSeg, newSeg);
else console.warn('SEG_SUB pattern not found');

// Land panel title — screening language if plain
H = H.replace(
  "land:   { title: 'Land per are (USD)', suffix: '/are' }",
  "land:   { title: 'Land per are · screening (USD)', suffix: '/are' }"
);

fs.writeFileSync(path, H);
console.log('Lombok UI polish:', before, '->', H.length);
console.log('tagline', H.includes('Land bands · tenure · product segments'));
console.log('seg', H.includes('ops-ready'));

// Atlas cover: Lombok blurb + land deep-link chip
const atlasPath = new URL('../index.html', import.meta.url);
let A = fs.readFileSync(atlasPath, 'utf8');
const ab = A.length;
A = A.replace(
  "blurb:'Fifty-three places across the strait — the widest survey in the field guide.'",
  "blurb:'Fifty-three places across the strait — land bands and tenure notes deepening on the south and west coasts.'"
);
// Add Lombok land chip if not present
if (!A.includes('sheet=lombok&mode=land')) {
  A = A.replace(
    "lc.innerHTML='<span class=\"dot\">◆</span> Land mode';\nchipbar.appendChild(lc);",
    "lc.innerHTML='<span class=\"dot\">◆</span> Bali land';\nchipbar.appendChild(lc);\nconst llc = document.createElement('a');\nllc.className='chip zone'; llc.href='view.html?sheet=lombok&mode=land';\nllc.innerHTML='<span class=\"dot\">◆</span> Lombok land';\nchipbar.appendChild(llc);"
  );
}
fs.writeFileSync(atlasPath, A);
console.log('Atlas cover:', ab, '->', A.length, 'lombok land chip', A.includes('sheet=lombok&mode=land'));
