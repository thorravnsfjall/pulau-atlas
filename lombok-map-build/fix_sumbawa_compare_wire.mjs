import fs from 'fs';
const p = '../sumbawa-map/index.html';
let H = fs.readFileSync(p, 'utf8');

// tagline
const oldTag = `        land:     'Forty-one places.<br/>Land bands · tenure · product segments.',
      };`;
const newTag = `        land:     'Forty-one places.<br/>Land bands · tenure · product segments.',
        compare:  'Every place, every number.<br/>One honest ledger.',
      };`;
if (H.includes(oldTag)) {
  H = H.replace(oldTag, newTag);
  console.log('tagline ok');
} else {
  console.warn('tagline miss');
  console.log(H.slice(H.indexOf('land:'), H.indexOf('land:') + 150));
}

// URL mode allowlist (spaces after commas)
const oldUrl = "if (['discover', 'rental', 'buying', 'land'].includes(requestedMode))";
const newUrl = "if (['discover', 'rental', 'buying', 'land', 'compare'].includes(requestedMode))";
if (H.includes(oldUrl)) {
  H = H.replace(oldUrl, newUrl);
  console.log('url ok');
} else console.warn('url miss', H.includes('requestedMode'));

// bedroom legend skip compare if needed
H = H.replace(
  "if (mode !== 'discover') buildLegend(mode);\n    // Don't re-render takeover",
  "if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);\n    // Don't re-render takeover"
);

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
      console.error(e.message);
      process.exit(1);
    }
  }
  i = b + 1;
}
console.log('done', {
  tagline: H.includes("compare:  'Every place"),
  url: H.includes("'land', 'compare']"),
});
