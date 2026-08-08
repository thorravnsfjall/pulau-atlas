import fs from 'fs';

const build = fs.readFileSync('sumbawa-map/build/build.py', 'utf8');
console.log({
  mergesLandNotes: build.includes("land_meta.get(\"notes\")") || build.includes("land_meta.get('notes')"),
  mergesInvest: build.includes("content[a].get(\"invest\")") || build.includes("content[a].get('invest')"),
  mergesTenure: build.includes('"tenure"') || build.includes("'tenure'"),
  land_meta_block: build.includes('land_meta = content[a].get("land")') || build.includes("land_meta = content[a].get('land')"),
});

const ac = JSON.parse(fs.readFileSync('sumbawa-map/build/data/areas_content.json', 'utf8'));
const missingNotes = Object.entries(ac)
  .filter(([, a]) => !(a.land && a.land.notes && a.land.notes.length > 100))
  .map(([k]) => k);
const missingInv = Object.entries(ac).filter(([, a]) => !a.invest).map(([k]) => k);
const missingPrice = Object.entries(ac).filter(([, a]) => !a.pricing).map(([k]) => k);
console.log({
  total: Object.keys(ac).length,
  missingNotes,
  missingInv,
  missingPrice,
});

const h = fs.readFileSync('sumbawa-map/index.html', 'utf8');
const scripts = [...h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
for (let i = 0; i < scripts.length; i++) {
  try {
    new Function(scripts[i]);
  } catch (e) {
    console.log('syntax fail', i, e.message);
    process.exit(1);
  }
}
console.log('html syntax OK');
console.log('banner 23 of 41 still?', h.includes('23 of 41'));
