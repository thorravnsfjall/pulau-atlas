#!/usr/bin/env python3
"""audit_coords_check.py  (Phase 5 support)

Static consistency guard for AUDIT-CHECKLIST.md's 25 ground-truth probe points.

NOT a ground-truth check and NOT zoning data: probe coords are +/-150 m navigation
aids whose real verification is a GISTARU capture by Thor (checklist section C). What
this DOES catch, today and before any merge exists, is drift the checklist can
silently grow under copy-editing:

  1. every probe row parses (expected count present),
  2. the permalink lat/lon (plat2.html?lat=..&lon=..) equals the row's "~lat, lon"
     column  -- the two are hand-maintained separately, so they drift,
  3. every coord sits inside the Bali frame 114.40..115.75 / -8.90..-8.00
     (the same frame normalize.py enforces as a bbox gate), and
  4. no two probes share an identical coord (a duplicate = a paste slip).

Run:  python3 audit_coords_check.py                 # checks ../AUDIT-CHECKLIST.md
      python3 audit_coords_check.py <path> ...      # explicit path(s)
      python3 audit_coords_check.py --selftest      # synthetic pass+fail fixtures
Exit 0 = all pass . 1 = a consistency violation . 2 = file/parse problem.
"""
import re, sys, os

# Bali frame -- identical bounds to normalize.py's output-bbox gate.
LON_MIN, LON_MAX = 114.40, 115.75
LAT_MIN, LAT_MAX = -8.90, -8.00
EXPECTED_POINTS = 25  # checklist section A declares 25; a changed count is a finding.

# A probe row: | N | [label](permalink) | ~lat, lon | check |
ROW_RE = re.compile(
    r'^\|\s*(\d+)\s*\|.*?plat2\.html\?lat=(-?\d+\.?\d*)&lon=(-?\d+\.?\d*)[^|]*\|'
    r'\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\|')


def parse_points(text):
    """Return list of dicts {n, link_lat, link_lon, col_lat, col_lon, line}."""
    pts = []
    for ln, line in enumerate(text.splitlines(), 1):
        m = ROW_RE.match(line.strip())
        if not m:
            continue
        pts.append(dict(
            n=int(m.group(1)),
            link_lat=float(m.group(2)), link_lon=float(m.group(3)),
            col_lat=float(m.group(4)), col_lon=float(m.group(5)),
            line=ln))
    return pts


def check_text(text, label="<text>", expected=EXPECTED_POINTS):
    """Yield (ok:bool, msg:str) for each assertion over one checklist body.

    `expected` is the probe count to assert (25 for the real checklist; small
    fixtures in --selftest pass their own count)."""
    pts = parse_points(text)
    yield (len(pts) == expected,
           f"[{label}] parsed {len(pts)} probe points (expect {expected})")

    seen = {}
    nums = []
    for p in pts:
        tag = f"#{p['n']}(L{p['line']})"
        nums.append(p['n'])
        # 2. permalink == column, to the decimals the column carries (5 dp).
        lat_ok = round(p['link_lat'], 5) == round(p['col_lat'], 5)
        lon_ok = round(p['link_lon'], 5) == round(p['col_lon'], 5)
        yield (lat_ok and lon_ok,
               f"{tag} permalink==column "
               f"(link {p['link_lat']},{p['link_lon']} vs col {p['col_lat']},{p['col_lon']})")
        # 3. inside Bali frame (use the permalink pair as the authority).
        in_frame = (LON_MIN <= p['link_lon'] <= LON_MAX and
                    LAT_MIN <= p['link_lat'] <= LAT_MAX)
        yield (in_frame, f"{tag} inside Bali frame")
        # 4. duplicate-coord slip.
        key = (round(p['link_lat'], 5), round(p['link_lon'], 5))
        dup = key in seen
        yield (not dup, f"{tag} coord unique"
               + (f" (dup of #{seen[key]})" if dup else ""))
        seen.setdefault(key, p['n'])

    # numbering is 1..N contiguous with no gaps/repeats
    yield (nums == list(range(1, len(pts) + 1)),
           f"[{label}] probe numbering contiguous 1..{len(pts)}")


def run_file(path):
    if not os.path.isfile(path):
        print(f"FAIL  file not found: {path}")
        return 2
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    ok_all = True
    for ok, msg in check_text(text, os.path.basename(path)):
        print(f"{'ok  ' if ok else 'FAIL'}  {msg}")
        ok_all &= ok
    return 0 if ok_all else 1


GOOD_FIX = """\
## A
| # | Point | ~lat, lon | Check |
|---|-------|-----------|-------|
| 1 | [A](plat2.html?lat=-8.80650&lon=115.11200&z=600) | -8.8065, 115.1120 | x |
| 2 | [B](plat2.html?lat=-8.36900&lon=115.13100&z=200) | -8.3690, 115.1310 | y |
"""
# permalink lat mismatches the column on row 2 -> must fail assertion 2
BAD_MISMATCH = GOOD_FIX.replace("-8.3690, 115.1310", "-8.3699, 115.1310")
# row 2 lon pushed west of the frame -> must fail the frame assertion
BAD_FRAME = """\
| 1 | [A](plat2.html?lat=-8.80650&lon=115.11200&z=600) | -8.8065, 115.1120 | x |
| 2 | [B](plat2.html?lat=-8.36900&lon=114.10000&z=200) | -8.3690, 114.1000 | y |
"""


def selftest():
    n_pass = n_fail = 0
    cases = [
        ("good-2pt all-pass", GOOD_FIX, True),
        ("permalink!=column", BAD_MISMATCH, False),
        ("out-of-frame lon", BAD_FRAME, False),
    ]
    for name, body, want_all_ok in cases:
        got_all_ok = all(ok for ok, _ in check_text(body, name, expected=2))
        good = (got_all_ok == want_all_ok)
        print(f"{'ok  ' if good else 'FAIL'}  selftest: {name} "
              f"(all_ok={got_all_ok}, want={want_all_ok})")
        n_pass += good
        n_fail += (not good)
    # real-file smoke if present alongside
    here = os.path.dirname(os.path.abspath(__file__))
    real = os.path.join(here, "..", "AUDIT-CHECKLIST.md")
    if os.path.isfile(real):
        rc = run_file(real)
        good = (rc == 0)
        print(f"{'ok  ' if good else 'FAIL'}  selftest: real AUDIT-CHECKLIST.md passes (rc={rc})")
        n_pass += good
        n_fail += (not good)
    total = n_pass + n_fail
    print(f"\n{n_pass}/{total} selftest checks passed")
    return 0 if n_fail == 0 else 1


def main(argv):
    if "--selftest" in argv:
        return selftest()
    paths = [a for a in argv[1:] if not a.startswith("-")]
    if not paths:
        here = os.path.dirname(os.path.abspath(__file__))
        paths = [os.path.join(here, "..", "AUDIT-CHECKLIST.md")]
    rc = 0
    for p in paths:
        rc = max(rc, run_file(p))
    return rc


if __name__ == "__main__":
    sys.exit(main(sys.argv))
