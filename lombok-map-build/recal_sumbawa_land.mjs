/**
 * Mild Sumbawa land band recalibration against 2025–26 market reporting:
 * - West corridor (Maluk/Sekongkang): tourism land often ~USD 12–42/m²
 *   (= ~1.2–4.2k USD/are) for hill-view / flat near-coast; beachfront step-up.
 * - Lakey/Hu'u: resort-scale raw beachfront often cited ~USD 25–30/m²
 *   (= ~2.5–3k/are) with front-row premiums above that.
 * Segments: inland 0.55× near, beachfront ~2.2× near (tighter than old 3.2× stack).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDR = 16400;

const nice = (n) =>
  n >= 10000 ? Math.round(n / 100) * 100
  : n >= 1000 ? Math.round(n / 50) * 50
  : n >= 100 ? Math.round(n / 10) * 10
  : Math.round(n);
const pair = (a, b) => [nice(a), nice(b)];
const idr = ([a, b]) => [Math.round((a * IDR) / 1e5) * 1e5, Math.round((b * IDR) / 1e5) * 1e5];

function segs(near, hasBf) {
  const nc = pair(near[0], near[1]);
  const inland = pair(nc[0] * 0.55, nc[1] * 0.55);
  const segments = {
    inland: { usd_per_are: inland, idr_per_are: idr(inland) },
    near_coast: { usd_per_are: nc, idr_per_are: idr(nc) },
  };
  let per = nc;
  if (hasBf) {
    const bf = pair(nc[0] * 2.2, nc[1] * 2.2);
    segments.beachfront = { usd_per_are: bf, idr_per_are: idr(bf) };
    per = bf; // display premium band convention
  }
  return { segments, per_are_usd: per, has_beachfront: hasBf };
}

/** near-coast USD/are screening bands */
const OVERRIDES = {
  maluk: {
    near: [1200, 4500],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): west-coast mining + surf (Supersuck). Broker corridor for hill-view / flat tourism land often ~USD 12–42/m² (~1.2–4.5k/are near-coast); beach-road and true beachfront step above. Much SPPT/adat rather than clean SHM — certificate diligence first.',
    verified: '2026-08',
  },
  sekongkang: {
    near: [1300, 4500],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): Yoyo’s / Tropicals / Rantung. Ridge-view and flat tourism land often listed ~USD 12–42/m² (~1.3–4.5k/are near-coast); true beachfront scarce on short bays and prices a step up. Mine-era hill villas brought early power/water — most liveable SW corner.',
    verified: '2026-08',
  },
  jelenga: {
    near: [1000, 3800],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): west surf pocket between Kertasari and Maluk. Thinner inventory than Maluk town; near-coast tracks the same 12–40/m² corridor at a discount. Beachfront scarce. Patient surf-capital thesis.',
    verified: '2026-08',
  },
  kertasari: {
    near: [700, 2800],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): NW ferry-side / west approach. Early tourism + kite/foil flats; still closer to agri/entry pricing than Maluk beach road. Near-coast ~USD 7–28/m² screening. Infrastructure uneven.',
    verified: '2026-08',
  },
  lakey: {
    near: [1200, 4000],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): Hu’u / Lakey Peak cluster. Resort-scale raw beachfront often cited ~USD 25–30/m² (~2.5–3k/are) for large parcels; village front row higher and tightly held; second-row paddy conversions are where deals print. Near-coast band ~1.2–4k/are. Long road from airport constrains flip speed.',
    verified: '2026-08',
  },
  moyo: {
    near: [5000, 16000],
    hasBf: true,
    notes:
      'Screening 2026-08 (recal): reserve / one-resort island. Supply capped; positions trade rarely by relationship. Bands are scarcity screens, not deep comps — treat top-of-band cautiously. Boat/heli access only.',
    verified: '2026-08',
  },
};

const file = path.join(ROOT, 'sumbawa-map/index.html');
let H = fs.readFileSync(file, 'utf8');
const re = /const PRICING = (\{[\s\S]*?\});\s*\n/;
const m = H.match(re);
if (!m) throw new Error('PRICING not found');
const P = new Function('return (' + m[1] + ')')();

const before = {};
for (const [id, ov] of Object.entries(OVERRIDES)) {
  const a = P.areas[id];
  if (!a) {
    console.warn('missing', id);
    continue;
  }
  before[id] = {
    per: [...(a.land.per_are_usd || [])],
    nc: a.land.segments?.near_coast?.usd_per_are,
  };
  const built = segs(ov.near, ov.hasBf);
  a.land = {
    ...a.land,
    per_are_usd: built.per_are_usd,
    segments: built.segments,
    has_beachfront: built.has_beachfront,
    notes: ov.notes,
  };
  if (ov.verified) a.verified = ov.verified;
  console.log(
    id,
    'was per',
    before[id].per,
    'nc',
    before[id].nc,
    '→ per',
    built.per_are_usd,
    'nc',
    built.segments.near_coast.usd_per_are,
    'bf',
    built.segments.beachfront?.usd_per_are
  );
}

P.meta = P.meta || {};
P.meta.land_recal = '2026-08 west+Lakey vs USD/m² comps (12–42/m² corridor; Lakey 25–30/m² beach raw)';

H = H.replace(re, 'const PRICING = ' + JSON.stringify(P) + ';\n\n');
fs.writeFileSync(file, H);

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

// Persist into areas_content.json notes + land_near for future build
const contentPath = path.join(ROOT, 'sumbawa-map/build/data/areas_content.json');
const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));
for (const [id, ov] of Object.entries(OVERRIDES)) {
  if (!content[id]) continue;
  if (!content[id].pricing) content[id].pricing = {};
  content[id].pricing.notes = ov.notes;
  content[id].pricing.land_near_usd = ov.near;
  content[id].pricing.land_recal = '2026-08';
}
fs.writeFileSync(contentPath, JSON.stringify(content, null, 2) + '\n');

// Teach build.py to honor land_near_usd (small surgical insert)
const buildPath = path.join(ROOT, 'sumbawa-map/build/build.py');
let build = fs.readFileSync(buildPath, 'utf8');
if (!build.includes('land_near_usd')) {
  const needle = '    land_base = scaled(t["land_per_are"], f)\n';
  const insert = `    # land_near_usd: explicit near-coast USD/are from comps (optional)
    if spec.get("land_near_usd"):
        nc0, nc1 = spec["land_near_usd"][0], spec["land_near_usd"][1]
        land_base = scaled([nc0, nc1], 0.55)  # temp inland; rewritten below
    else:
        land_base = scaled(t["land_per_are"], f)
    _explicit_near = spec.get("land_near_usd")
    if False:  # placeholder kept for patch structure
        land_base = scaled(t["land_per_are"], f)
`;
  // cleaner approach: replace the pricing loop land section more carefully
  const oldBlock = `    tier = content[a]["tier"]; t = TIERS[tier]; f = spec.get("factor", 1.0)
    land_base = scaled(t["land_per_are"], f)
    segments = {"inland": {"usd_per_are": land_base,
                           "idr_per_are": [land_base[0]*IDR, land_base[1]*IDR]}}
    coast = spec.get("coast", "none")
    if coast in ("near", "beach", "urban"):
        nc = scaled(land_base, 1.8)
        segments["near_coast"] = {"usd_per_are": nc, "idr_per_are": [nc[0]*IDR, nc[1]*IDR]}
    if coast == "beach":
        bf = scaled(land_base, 3.2)
        segments["beachfront"] = {"usd_per_are": bf, "idr_per_are": [bf[0]*IDR, bf[1]*IDR]}
    entry = {
        "tier": tier, "verified": False,
        "rental": {
            "nightly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_nightly"].items()},
            "monthly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_monthly"].items()},
            "occupancy_pct": t["occupancy"],
        },
        "buying": {"villa_usd_by_br": {k: scaled(v, f) for k, v in t["villa"].items()}},
        "land": {
            "per_are_usd": land_base, "segments": segments,
            "has_beachfront": coast == "beach",
        },
    }
    if spec.get("notes"): entry["land"]["notes"] = spec["notes"]`;

  const newBlock = `    tier = content[a]["tier"]; t = TIERS[tier]; f = spec.get("factor", 1.0)
    coast = spec.get("coast", "none")
    # Optional comps override: land_near_usd = [lo, hi] near-coast USD/are
    if spec.get("land_near_usd"):
        nc = [_round_sig(spec["land_near_usd"][0]), _round_sig(spec["land_near_usd"][1])]
        inland = scaled(nc, 0.55)
        segments = {
            "inland": {"usd_per_are": inland, "idr_per_are": [inland[0]*IDR, inland[1]*IDR]},
            "near_coast": {"usd_per_are": nc, "idr_per_are": [nc[0]*IDR, nc[1]*IDR]},
        }
        if coast == "beach":
            bf = scaled(nc, 2.2)
            segments["beachfront"] = {"usd_per_are": bf, "idr_per_are": [bf[0]*IDR, bf[1]*IDR]}
        display = segments["beachfront"]["usd_per_are"] if coast == "beach" else nc
    else:
        land_base = scaled(t["land_per_are"], f)
        segments = {"inland": {"usd_per_are": land_base,
                               "idr_per_are": [land_base[0]*IDR, land_base[1]*IDR]}}
        if coast in ("near", "beach", "urban"):
            nc = scaled(land_base, 1.8)
            segments["near_coast"] = {"usd_per_are": nc, "idr_per_are": [nc[0]*IDR, nc[1]*IDR]}
        if coast == "beach":
            bf = scaled(land_base, 3.2)
            segments["beachfront"] = {"usd_per_are": bf, "idr_per_are": [bf[0]*IDR, bf[1]*IDR]}
        if coast == "beach":
            display = segments["beachfront"]["usd_per_are"]
        elif "near_coast" in segments:
            display = segments["near_coast"]["usd_per_are"]
        else:
            display = land_base
    entry = {
        "tier": tier, "verified": spec.get("land_recal") or False,
        "rental": {
            "nightly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_nightly"].items()},
            "monthly_usd_by_br": {k: scaled(v, f) for k, v in t["rental_monthly"].items()},
            "occupancy_pct": t["occupancy"],
        },
        "buying": {"villa_usd_by_br": {k: scaled(v, f) for k, v in t["villa"].items()}},
        "land": {
            "per_are_usd": display, "segments": segments,
            "has_beachfront": coast == "beach",
        },
    }
    if spec.get("notes"): entry["land"]["notes"] = spec["notes"]`;

  if (build.includes(oldBlock)) {
    build = build.replace(oldBlock, newBlock);
    fs.writeFileSync(buildPath, build);
    console.log('build.py: land_near_usd support added');
  } else {
    console.warn('build.py: block not found — live HTML + areas_content still updated');
  }
}

console.log('DONE');
