#!/usr/bin/env python3
"""dict_lint.py  (pipeline integrity guard)

Structural integrity linter for data-in/zone_dictionary.json -- the single most
delivery-critical artifact in the pipeline. normalize.py already fails loud on an
UNKNOWN zone code at ingest, but nothing guards the dictionary's OWN internal
consistency. The meta.history records why that matters: a concurrent-session
collision once overwrote the flat v1 with a nested draft and silently broke the
pipeline contract. This lint makes that class of corruption fatal on demand and
before any delivery.

Contract asserted (all verified true against the live dict on 2026-07-12):
  top-level  : keys {meta, verdict_scale, aliases, zones} present; meta.version numeric;
               verdict_scale keys == {yes, conditional, no}.
  every zone : required fields {group,name_id,name_en,verdict,vt,note,pit,color,
               confidence} present; group in {lindung,budidaya}; verdict in
               verdict_scale; confidence in {standard,provisional}; color a valid
               rgba(r,g,b,a) string (the viewer's rgbaParts parser depends on it);
               key matches ^[A-Z]+(-\\d+)?$.
  parents    : (no 'parent' field) carry subzone_policy in {inherit,enumerated}.
  subzones   : (have 'parent') parent exists and is itself a parent (no chained
               parents); verdict AND group equal the parent's (meta: subzones
               inherit verdict/guidance); must NOT carry subzone_policy.
  aliases    : every non-comment target in common_source_variants + demo_zoning_html
               resolves to a real zone key; no common_source_variants SOURCE key
               shadows an existing zone key (dead entry -- direct lookup wins first
               per meta.resolution_order).

Run:  python3 dict_lint.py                    # lints ../data-in/zone_dictionary.json
      python3 dict_lint.py <path>             # explicit path
      python3 dict_lint.py --selftest         # synthetic pass + fail fixtures
Exit 0 = clean . 1 = a contract violation . 2 = file/JSON problem.
"""
import json, sys, os, re

REQUIRED = ("group", "name_id", "name_en", "verdict", "vt", "note", "pit",
            "color", "confidence")
GROUPS = {"lindung", "budidaya"}
CONFID = {"standard", "provisional"}
POLICY = {"inherit", "enumerated"}
COLOR_RE = re.compile(r'^rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,'
                      r'\s*(?:0|1|0?\.\d+)\s*\)$')
KEY_RE = re.compile(r'^[A-Z]+(?:-\d+)?$')


def check_dict(d):
    """Yield (ok:bool, msg:str) for each contract assertion."""
    # ---- top level ----
    for k in ("meta", "verdict_scale", "aliases", "zones"):
        yield (k in d, f"top-level key present: {k}")
    if not all(k in d for k in ("meta", "verdict_scale", "aliases", "zones")):
        return  # structural: further checks would just KeyError-spam
    yield (isinstance(d["meta"].get("version"), (int, float)),
           f"meta.version is numeric (got {d['meta'].get('version')!r})")
    vscale = set(d["verdict_scale"].keys())
    yield (vscale == {"yes", "conditional", "no"},
           f"verdict_scale == {{yes,conditional,no}} (got {sorted(vscale)})")

    z = d["zones"]
    yield (len(z) > 0, f"zones non-empty ({len(z)} entries)")

    for k, v in z.items():
        tag = f"zone {k}"
        yield (bool(KEY_RE.match(k)), f"{tag}: key grammar [A-Z]+(-N)?")
        miss = [f for f in REQUIRED if f not in v]
        yield (not miss, f"{tag}: required fields present"
               + (f" (missing {miss})" if miss else ""))
        if miss:
            continue
        yield (v["group"] in GROUPS, f"{tag}: group in {GROUPS} (got {v['group']!r})")
        yield (v["verdict"] in vscale,
               f"{tag}: verdict in verdict_scale (got {v['verdict']!r})")
        yield (v["confidence"] in CONFID,
               f"{tag}: confidence in {CONFID} (got {v['confidence']!r})")
        yield (bool(COLOR_RE.match(str(v["color"]))),
               f"{tag}: color is valid rgba() (got {v['color']!r})")

        if "parent" in v:
            p = v["parent"]
            has_p = p in z
            yield (has_p, f"{tag}: parent {p!r} exists")
            if has_p:
                yield ("parent" not in z[p],
                       f"{tag}: parent {p!r} is not itself a subzone (no chaining)")
                yield (v["verdict"] == z[p]["verdict"],
                       f"{tag}: verdict inherits parent "
                       f"({v['verdict']!r} vs {z[p]['verdict']!r})")
                yield (v.get("group") == z[p].get("group"),
                       f"{tag}: group inherits parent")
            yield ("subzone_policy" not in v,
                   f"{tag}: subzone (has parent) carries no subzone_policy")
        else:
            yield (v.get("subzone_policy") in POLICY,
                   f"{tag}: parent has subzone_policy in {POLICY} "
                   f"(got {v.get('subzone_policy')!r})")

    # ---- aliases ----
    al = d["aliases"]
    for scope in ("common_source_variants", "demo_zoning_html"):
        m = al.get(scope, {})
        for src, tgt in m.items():
            if src.startswith("_"):
                continue
            yield (tgt in z,
                   f"alias {scope}[{src!r}] -> {tgt!r} resolves to a zone")
    for src in al.get("common_source_variants", {}):
        if src.startswith("_"):
            continue
        yield (src not in z,
               f"alias source {src!r} does not shadow a zone key (dead entry)")


def summarize(d):
    z = d.get("zones", {})
    from collections import Counter
    fam = [k for k, v in z.items() if "parent" not in v]
    sub = [k for k, v in z.items() if "parent" in v]
    verd = Counter(v.get("verdict") for v in z.values())
    prov = [k for k, v in z.items() if v.get("confidence") == "provisional"]
    print(f"  zones={len(z)}  families={len(fam)}  subzones={len(sub)}  "
          f"verdicts={dict(verd)}  provisional={len(prov)}"
          + (f" {prov}" if prov else ""))


def run_file(path):
    if not os.path.isfile(path):
        print(f"FAIL  file not found: {path}")
        return 2
    try:
        with open(path, encoding="utf-8") as fh:
            d = json.load(fh)
    except json.JSONDecodeError as e:
        print(f"FAIL  invalid JSON: {e}")
        return 2
    ok_all = True
    n = 0
    for ok, msg in check_dict(d):
        n += 1
        if not ok:
            print(f"FAIL  {msg}")
        ok_all &= ok
    print(f"{'ok  ' if ok_all else 'FAIL'}  {n} contract checks, "
          f"{'all pass' if ok_all else 'SEE ABOVE'}  [{os.path.basename(path)}]")
    summarize(d)
    return 0 if ok_all else 1


# ---- selftest fixtures ----------------------------------------------------
def _good():
    return {
        "meta": {"version": 9.0},
        "verdict_scale": {"yes": "y", "conditional": "c", "no": "n"},
        "aliases": {
            "common_source_variants": {"_comment": "x", "XX": "R-1"},
            "demo_zoning_html": {"_comment": "x", "K": "R"},
        },
        "zones": {
            "R": {"group": "budidaya", "name_id": "a", "name_en": "a",
                  "verdict": "yes", "vt": "v", "note": "n", "pit": "p",
                  "color": "rgba(1,2,3,0.9)", "confidence": "standard",
                  "subzone_policy": "enumerated"},
            "R-1": {"group": "budidaya", "parent": "R", "name_id": "a",
                    "name_en": "a", "verdict": "yes", "vt": "v", "note": "n",
                    "pit": "p", "color": "rgba(1,2,3,0.9)",
                    "confidence": "standard"},
        },
    }


def _mut(fn):
    d = _good()
    fn(d)
    return d


def selftest():
    def all_ok(d):
        return all(ok for ok, _ in check_dict(d))
    cases = [
        ("good fixture passes", _good(), True),
        ("missing parent", _mut(lambda d: d["zones"]["R-1"].__setitem__("parent", "Z")), False),
        ("verdict not inheriting", _mut(lambda d: d["zones"]["R-1"].__setitem__("verdict", "no")), False),
        ("verdict off-scale", _mut(lambda d: d["zones"]["R"].__setitem__("verdict", "maybe")), False),
        ("bad group", _mut(lambda d: d["zones"]["R"].__setitem__("group", "other")), False),
        ("bad color", _mut(lambda d: d["zones"]["R"].__setitem__("color", "#ff0000")), False),
        ("alias target missing", _mut(lambda d: d["aliases"]["common_source_variants"].__setitem__("XX", "NOPE")), False),
        ("alias shadows zone key", _mut(lambda d: d["aliases"]["common_source_variants"].__setitem__("R", "R")), False),
        ("parent missing subzone_policy", _mut(lambda d: d["zones"]["R"].pop("subzone_policy")), False),
        ("subzone carries subzone_policy", _mut(lambda d: d["zones"]["R-1"].__setitem__("subzone_policy", "inherit")), False),
        ("verdict_scale wrong", _mut(lambda d: d["verdict_scale"].__setitem__("perhaps", "?")), False),
    ]
    n_pass = n_fail = 0
    for name, d, want in cases:
        got = all_ok(d)
        good = (got == want)
        print(f"{'ok  ' if good else 'FAIL'}  selftest: {name} (all_ok={got}, want={want})")
        n_pass += good; n_fail += (not good)
    here = os.path.dirname(os.path.abspath(__file__))
    real = os.path.join(here, "..", "data-in", "zone_dictionary.json")
    if os.path.isfile(real):
        rc = run_file(real)
        good = (rc == 0)
        print(f"{'ok  ' if good else 'FAIL'}  selftest: real zone_dictionary.json clean (rc={rc})")
        n_pass += good; n_fail += (not good)
    print(f"\n{n_pass}/{n_pass + n_fail} selftest checks passed")
    return 0 if n_fail == 0 else 1


def main(argv):
    if "--selftest" in argv:
        return selftest()
    paths = [a for a in argv[1:] if not a.startswith("-")]
    if not paths:
        here = os.path.dirname(os.path.abspath(__file__))
        paths = [os.path.join(here, "..", "data-in", "zone_dictionary.json")]
    rc = 0
    for p in paths:
        rc = max(rc, run_file(p))
    return rc


if __name__ == "__main__":
    sys.exit(main(sys.argv))
