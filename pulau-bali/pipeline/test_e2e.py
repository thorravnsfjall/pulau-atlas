#!/usr/bin/env python3
"""
PULAU Plat II - end-to-end pipeline integration test (Phase 2 hardening).

Exercises the REAL seam normalize.py -> merge.py that the two selftests do not
cover: INSPECT proposal -> mapping fill (simulated operator, synthetic legend)
-> normalize -> merge -> master/splits/QA, all against the REAL
data-in/zone_dictionary.json.

Synthetic fixtures only - never real zoning data. Everything runs under /tmp;
real data-in/, mappings/ and out/ are never touched. Source ids use the
reserved "_" prefix so no artifact can be mistaken for a delivery.

Usage: python3 test_e2e.py     (exit 0 = all pass)
"""
import json, os, shutil, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import normalize as N
import merge as M

results = []
def check(name, ok, note=""):
    results.append((name, ok))
    print(f"  [{'PASS' if ok else 'FAIL'}] {name} {note}", flush=True)

def sq(lon, lat, d):
    return {"type": "Polygon", "coordinates": [[[lon, lat], [lon+d, lat], [lon+d, lat+d], [lon, lat+d], [lon, lat]]]}

def ft(zona, kec, geom, **extra):
    p = {"ZONA": zona, "KEC": kec}
    p.update(extra)
    return {"type": "Feature", "properties": p, "geometry": geom}

def wdrop(path, feats):
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": feats}, f)

def run(fn, *a, **kw):
    """call fn capturing SystemExit; returns (rc, aborted)."""
    try:
        return fn(*a, **kw), False
    except SystemExit as e:
        return e.code, True

D = 0.001  # ~110 m edge -> ~12,200 m2, safely above the 0.5-are sliver rule

def main():
    tmp = tempfile.mkdtemp(prefix="plat2_e2e_")
    real_mappings = N.MAPPINGS_DIR
    N.MAPPINGS_DIR = os.path.join(tmp, "mappings")
    os.makedirs(N.MAPPINGS_DIR, exist_ok=True)
    try:
        zones, variants = N.load_dictionary()

        # -- 0. dictionary contract --
        bad_variant = {k: v for k, v in variants.items() if v not in zones}
        check("dictionary: every common_source_variant target is a real zone",
              not bad_variant, f"({bad_variant or 'all resolve'})")
        incomplete = [k for k, z in zones.items()
                      if not z.get("name_id") or not z.get("name_en")]
        check("dictionary: every zone has name_id + name_en", not incomplete,
              f"({incomplete or 'complete'})")
        missing_fix = [zc for zc in ("W", "R-2", "P", "PS") if zc not in zones]
        check("dictionary: fixture zones W/R-2/P/PS exist", not missing_fix,
              f"({missing_fix or 'all present'})")
        if missing_fix:
            return 1

        OUT = os.path.join(tmp, "out")

        # -- 1. INSPECT: first delivery for an unknown source proposes an EMPTY mapping --
        drop1 = os.path.join(tmp, "e2e_rdtr_kuta.geojson")
        wdrop(drop1, [
            ft("Zona Pariwisata", "Kuta Selatan", sq(115.150, -8.820, D), KDB="40", JUNK="x"),
            ft("SS", "Kuta Selatan", sq(115.170, -8.815, D)),                       # variant SS->PS
            ft("Zona Permukiman", "Kuta Utara", sq(115.155, -8.790, D)),
            ft("Zona Pariwisata", "Kuta Selatan", sq(115.152, -8.822, 0.00005)),    # ~30 m2 sliver
            {"type": "Feature", "properties": {"ZONA": "Zona Permukiman", "KEC": "Kuta Utara"},
             "geometry": {"type": "Polygon",  # bowtie -> make_valid
                          "coordinates": [[[115.16, -8.80], [115.161, -8.799],
                                           [115.161, -8.80], [115.16, -8.799], [115.16, -8.80]]]}},
        ])
        rc, _ = run(N.normalize, drop1, "_e2e-rdtr", "2026-07-07", {}, out_dir=OUT)
        prop_path = N.mapping_path("_e2e-rdtr") + ".PROPOSED"
        pj = json.load(open(prop_path, encoding="utf-8")) if os.path.exists(prop_path) else None
        check("inspect: rc 2 + .PROPOSED written", rc == 2 and pj is not None)
        check("inspect: proposed zone_map targets all blank (never assumed)",
              pj is not None and pj["zone_map"] and all(v == "" for v in pj["zone_map"].values()))

        # -- 2. operator fills mapping from the fixture's own (synthetic) legend --
        mapping = {
            "_source": "_e2e-rdtr", "_note": "SYNTHETIC E2E FIXTURE - not a portal",
            "source_crs": None,
            "field_map": {"ZONA": "zone_code_src", "KEC": "kecamatan", "KDB": "kdb"},
            "zone_map": {"Zona Pariwisata": "W", "Zona Permukiman": "R-2"},
            # "SS" deliberately NOT in zone_map -> must resolve via common_source_variants
            "defaults": {"authority": "rdtr", "regulation": "E2E-FIXTURE (synthetic)",
                         "vintage": "2026", "regency": "Badung",
                         "source_layer": "e2e_rdtr_layer"},
        }
        with open(N.mapping_path("_e2e-rdtr"), "w", encoding="utf-8") as f:
            json.dump(mapping, f)
        rc, _ = run(N.normalize, drop1, "_e2e-rdtr", "2026-07-07", {}, out_dir=OUT)
        np1 = os.path.join(OUT, "e2e_rdtr_kuta.normalized.geojson")
        fc1 = json.load(open(np1, encoding="utf-8")) if os.path.exists(np1) else {"features": []}
        check("normalize: rdtr drop -> 4 features (sliver dropped, bowtie fixed)",
              rc == 0 and len(fc1["features"]) == 4, f"(rc {rc}, got {len(fc1['features'])})")
        codes = sorted(p["properties"]["zone_code"] for p in fc1["features"])
        check("normalize: variant SS resolved to PS via dictionary", "PS" in codes, f"({codes})")
        if fc1["features"]:
            f0 = fc1["features"][0]["properties"]
            check("normalize: output keys exactly REQUIRED+OPTIONAL (viewer contract)",
                  sorted(f0) == sorted(N.REQUIRED + N.OPTIONAL))
            kdbs = [p["properties"].get("kdb") for p in fc1["features"]]
            check("normalize: kdb '40' cast to int", 40 in kdbs and "40" not in kdbs)

        # -- 3. second source: overlapping rtrw_kab (authority clip happens at merge) --
        drop2 = os.path.join(tmp, "e2e_rtrw_badung.geojson")
        wdrop(drop2, [
            ft("Pertanian", "Kuta Selatan", sq(115.149, -8.821, 3*D)),   # covers the rdtr W square
            ft("Pertanian", "Mengwi", sq(115.170, -8.700, D)),           # clear of rdtr
        ])
        mapping2 = dict(mapping, _source="_e2e-rtrw",
                        zone_map={"Pertanian": "P"},
                        defaults={"authority": "rtrw_kab", "regulation": "E2E-FIXTURE (synthetic)",
                                  "vintage": "2025", "regency": "Badung",
                                  "source_layer": "e2e_rtrw_layer"})
        with open(N.mapping_path("_e2e-rtrw"), "w", encoding="utf-8") as f:
            json.dump(mapping2, f)
        rc, _ = run(N.normalize, drop2, "_e2e-rtrw", "2026-07-07", {}, out_dir=OUT)
        check("normalize: rtrw drop ok", rc == 0)

        # -- 4. merge the real normalize outputs --
        rc, _ = run(M.merge, out_dir=OUT)
        mp = os.path.join(OUT, M.MASTER_NAME)
        check("merge: runs on real normalize output", rc == 0 and os.path.exists(mp), f"(rc {rc})")
        master = json.load(open(mp, encoding="utf-8")) if os.path.exists(mp) else {"features": []}
        feats = master["features"]
        check("merge: all 6 features survive (4 rdtr/PS + 2 rtrw)", len(feats) == 6,
              f"(got {len(feats)})")
        from shapely.geometry import shape
        big = [f for f in feats if f["properties"]["authority"] == "rtrw_kab"
               and f["properties"]["kecamatan"] == "Kuta Selatan"]
        okc = False
        if big:
            g = shape(big[0]["geometry"])
            aBIG = M.area_m2(shape(sq(115.149, -8.821, 3*D)))
            aW = M.area_m2(shape(sq(115.150, -8.820, D)))
            okc = abs(M.area_m2(g) - (aBIG - aW)) < 0.03 * (aBIG - aW)
        check("merge: rtrw clipped by rdtr coverage (geometry differenced, not redrawn)", okc)
        idxp = os.path.join(OUT, "kecamatan", "index.json")
        idx = json.load(open(idxp, encoding="utf-8")) if os.path.exists(idxp) else []
        names = sorted(e["file"] for e in idx)
        check("merge: kecamatan splits + index match", names == [
            "badung__kuta-selatan.geojson", "badung__kuta-utara.geojson", "badung__mengwi.geojson"],
            f"({names})")
        qa_p = os.path.join(OUT, "MERGE-QA.md")
        qa = open(qa_p, encoding="utf-8").read() if os.path.exists(qa_p) else ""
        check("merge: QA has 3.9 gate + coverage honesty", "Phase 3.9" in qa and "still missing:" in qa)
        b1 = open(mp, "rb").read()
        rc, _ = run(M.merge, out_dir=OUT)
        check("merge: deterministic re-run (byte-identical master)",
              rc == 0 and open(mp, "rb").read() == b1)

        # -- 5. chunked same-layer delivery (harvester saves per-kecamatan files, same day) --
        OUT2 = os.path.join(tmp, "out2")
        drop3a = os.path.join(tmp, "e2e_chunk_kuta.geojson")
        drop3b = os.path.join(tmp, "e2e_chunk_mengwi.geojson")
        wdrop(drop3a, [ft("Zona Pariwisata", "Kuta Selatan", sq(115.150, -8.820, D))])
        wdrop(drop3b, [ft("Zona Permukiman", "Mengwi", sq(115.170, -8.700, D))])
        rc1, _ = run(N.normalize, drop3a, "_e2e-rdtr", "2026-07-07", {}, out_dir=OUT2)
        rc2, _ = run(N.normalize, drop3b, "_e2e-rdtr", "2026-07-07", {}, out_dir=OUT2)
        rc, _ = run(M.merge, out_dir=OUT2)
        mp2 = os.path.join(OUT2, M.MASTER_NAME)
        m2 = json.load(open(mp2, encoding="utf-8")) if os.path.exists(mp2) else {"features": []}
        n2 = len(m2["features"])
        check("merge: same-source same-day kecamatan chunks BOTH kept (no false dedup)",
              rc1 == 0 and rc2 == 0 and rc == 0 and n2 == 2, f"(got {n2} of 2)")

        # -- 6. true re-delivery still deduped (same source/layer/regency/kecamatan) --
        OUT3 = os.path.join(tmp, "out3")
        os.makedirs(OUT3, exist_ok=True)
        src = os.path.join(OUT2, "e2e_chunk_kuta.normalized.geojson")
        fcA = json.load(open(src, encoding="utf-8"))
        old = json.loads(json.dumps(fcA)); old["_pipeline"]["normalized"] = "2026-07-01"
        with open(os.path.join(OUT3, "old.normalized.geojson"), "w", encoding="utf-8") as f:
            json.dump(old, f)
        with open(os.path.join(OUT3, "new.normalized.geojson"), "w", encoding="utf-8") as f:
            json.dump(fcA, f)
        rc, _ = run(M.merge, out_dir=OUT3)
        mp3 = os.path.join(OUT3, M.MASTER_NAME)
        m3 = json.load(open(mp3, encoding="utf-8")) if os.path.exists(mp3) else {}
        check("merge: true re-delivery deduped (newest wins)",
              rc == 0 and len(m3.get("features", [])) == 1
              and m3.get("_pipeline", {}).get("inputs") == ["new.normalized.geojson"],
              f"(inputs {m3.get('_pipeline', {}).get('inputs')})")
    finally:
        N.MAPPINGS_DIR = real_mappings
        shutil.rmtree(tmp, ignore_errors=True)

    fails = [r for r in results if not r[1]]
    print(f"\ne2e: {len(results)-len(fails)}/{len(results)} passed", flush=True)
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())
