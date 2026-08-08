# PULAU — Sumba · improvement backlog & change log

The recurring task picks 1–3 items per run, does them, verifies, and logs below.
Keep the Bali template's design language. Prices stay marked "estimate/unverified"
unless backed by a cited listing. Every geometry edit must re-pass
`verify_geometry.py` (coast deviation < 1 px).

## How to build
- Edit `build/sumba_content.py` (content/areas/regions/pricing) and/or `build/build_sumba.py`.
- Run `python3 build_sumba.py` from `build/` → regenerates `../index.html`.
- Compare / Ledger: post-build `inject_ledger.mjs` re-applies fragments in `build/ledger/`
  (Core mid · tenure) if the Bali template lost them. Re-extract with
  `node lombok-map-build/_extract_sumba_ledger.mjs` after intentional ledger UX edits.
- Ocean: `svg_stage()` emits userSpaceOnUse blue ocean-stack (oversized rects -400..1500).
  Never paper-tone `%` wash or `width/height=100%` — post-build validates or hard-fails.
- IMPORTANT: write large files from the Linux shell side (bash), not the file tools —
  the OneDrive mount truncates tool-writes above ~22 KB. `index.html` is written by
  the build script (safe). For big edits to build scripts, patch via bash python.
  CAUTION (seen 2026-07-07 v3): the mount can also serve RECENTLY-EDITED files
  truncated to bash READS for a while — before patching a file the previous run
  touched, compare bash `wc -c` with a Windows-side Read; if they disagree,
  rebuild the file from the Read-side content.
- Validate: `node --check` each `<script>`, JSON-parse the four consts, run
  `verify_geometry.py`, and if a renderer is available, render + eyeball labels.
- Visual check: `python3 render_flat.py` (build/) → reference_render_v2.png —
  flat cairosvg render, real font sizes, fallback fonts (gross collisions only).
- Label-box collision sweep (v3): parse `<text>` elems from the built SVG, box them
  with the flat-CSS char widths, report pairwise overlaps — 0 overlaps is the bar.
- REAL-metrics gate (v16, fonts fixed v17): `python3 gate_v16.py` (build/) — fonts
  now live in build/fonts/ (antonio_400.ttf, fraunces_i300_o11.ttf, jbmono_400.ttf),
  no per-session download; if missing the gate prints the refetch recipe.
  Method: fontTools advance widths + glyf-INK vertical bounds (typoAscender
  overstates mixed-case tops ~2.5 px — don't use it), sweeps texts + badges + DOTS,
  bar = 1.5 px in both dims. Font recipe if refetching: css2 with curl UA → static
  TTFs; Chrome UA → variable woff2 for instancer axis-pinning (wght 300, opsz 11).

## Backlog (highest value first)
1. ~~Real-browser verification~~ ✓ v9 (headless-shell recipe below; entire §9
   watchlist v3–v8 verified CLEAR at real metrics; 2 real defects found+fixed:
   breadcrumb-behind-pagenav, volcano-elev graze). Re-run after major label churn —
   recipe: pip playwright; chrome-headless-shell zip from cdn.playwright.dev (ver via
   `playwright install chromium --dry-run`); extract libxdamage1 .deb → LD_LIBRARY_PATH;
   Google-fonts css2 with curl UA → ttf files into ~/.fonts + fc-cache; screenshots to
   ~/ (NOT /tmp — stale dirs owned by nobody persist across sessions); getBoundingClientRect
   sweep + checkVisibility(checkOpacity) beats parsing; drive UI via [data-region] click
   events + window.setMapMode; keep each browser call ≤40 s, print incrementally.
   LANE STATUS v10 (2026-07-11 afternoon): direct curl of cdn.playwright.dev now
   307s to playwright.download.prss.microsoft.com which the gateway blocks (curl -L
   gets 'GatewayExceptionResponse') — but `python3 -m playwright install
   chromium-headless-shell` still downloads fine (114 MB, may need 2 invocations —
   the 45 s cap kills extraction; it resumes). HOWEVER the extracted shell
   SIGSEGV'd on EVERY launch flavor this session (playwright pipe mode, manual
   --remote-debugging-port, even --dump-dom which had just worked once) — same-day
   flakiness, v9 morning session ran it fine. FALLBACK THAT WORKS: fontTools
   instanced-variable-font metric sweep (woff2 via Google css2 + curl UA, pip
   brotli; instancer pins wght/opsz; width = hmtx advances + letter-spacing,
   height = capHeight for uppercase / typoAsc-Desc else; beware Google's
   per-script subset files — pick the face whose cmap covers ASCII). Real-metrics
   text+badge sweep ≈ browser numbers minus halo forgiveness.
   LANE STATUS v17 (2026-07-11 evening): lane HEALED — the SIGSEGV was same-day
   sandbox flakiness, not a permanent break. Fastest path: STALE ZIPS PERSIST in
   /tmp across sessions (nobody-owned but readable) — /tmp/chs.zip is the full
   chrome-headless-shell-1228 archive and /tmp/xdlib/... has libXdamage.so.1
   already extracted; `unzip /tmp/chs.zip` to ~/chs + LD_LIBRARY_PATH=/tmp/xdlib/
   usr/lib/x86_64-linux-gnu and the shell launches clean every call (playwright
   sync API, executable_path=..., args --no-sandbox --disable-gpu). NB
   `playwright install chromium-headless-shell` still re-downloads 114 MB and the
   45 s cap kills EXTRACTION every time (download completes, binary never
   appears) — don't bother, use the stale zip. Don't write scratch to /tmp
   (nobody-owned collisions) — use ~. Fonts: css2 static TTFs into ~/.fonts +
   fc-cache; the self-contained page falls back to local families of the same
   name. Sweep driver: sweep_v17 pattern — viewport 1600×1000, window.setMapMode
   per mode, selectRegion()/deselectRegion() per region (top-level fns), 900 ms
   settle, getBoundingClientRect on text + g.activity + .map-marker-dot filtered
   by checkVisibility({checkOpacity:true}), gaps normalized to SVG px via
   svg.getBoundingClientRect().width/viewBox.width. Two calls (modes; 6+6 zooms)
   each fit the 40 s budget. CAUTION: dots pop in with staggered --pop delays —
   sweep <2.5 s after load can miss dots mid-animation (saw run-to-run flag
   drift); wait ≥2.5 s or sweep twice.
2. **Add sections (keep going until ~Bali density, 40+ areas)** — candidates:
   ~~Kerewe/Patiala Bawa coast (Alamayah)~~ ✓ v4, ~~Waikelo port~~ ✓ v5 (dots land 9.6 px apart, leaders diverge),
   ~~Mondu~~ ✓ v3 (~~Londa Lima~~ ✓ v12), Maru beach (v13 search: nothing citable — try Pantai Larawali or Pantai Kapal Pecah, Kuta/Kanatang), ~~the Tanjung Sasar–Wunga origin coast, Haharu~~ ✓ v14 (as wunga; mapcarta/OSM-node lane), ~~Salura island~~ ✓ v5,
   ~~Matayangu falls~~ ✓ v3,
   ~~Praigoli~~ (v15: already in wanokaka's Pasola story — a separate area double-counts), ~~Bwanna arch beach~~ ✓ v11 (as bwanna; NB its Batu Bolong arch COLLAPSED late 2020 — copy says so), ~~Bukit Persaudaraan~~ ✓ v10 (NB: entry is FREE per 2020s sources — the Rp5k here was a bad guess), ~~Watumbaka (1001-horse parade)~~ ✓ v13 (folded into walakiri — the parade savanna IS desa Watumbaka; a separate area would double-count the shore), ~~Gallubakul/Pasunga split (Anakalang)~~ ✓ v6, ~~Tanggedu falls~~ ✓ v7 (Wikidata coord via search-summary lane), Mahaniwa highlands (v15: Wikidata search-summary coord 120.178,-10.040 found, but 3.8 km from the wanggameti peak anchor — would crowd the peak-label stack; DEFERRED), ~~Kolam Jodoh falls (Lewa Tidahu)~~ ✓ v15 (first 2nd member for the Lewa region), ~~Cendana cape (Mamboro east)~~ ✓ v8 (as Bukit Cendana; DERIVED anchor — see §facts),
   ~~Lapopu falls~~ ✓ v2, ~~Baing & Kalala bay~~ ✓ v2,
   ~~Waimangura market town (split Wewewa)~~ ✓ v4, Wanukaka airportstrip?; each needs
   AREAS entry + PRICING + anchor in sumba_content.py (voronoi does the rest).
3. **Split regions as areas densify** — ~~waingapu city vs north savanna coast~~
   ✓ v10 (new `kanatang` region); ~~wewewa out of tambolaka~~ ✓ v16 (new
   `wewewa_plateau` region); still open: Karera/Baing out of east_cape or tarimbang.
4. **Kecamatan-true zone borders** — Sumba Timur has 18 kecamatan relations in OSM
   (Overpass `rel[admin_level=6]` in bbox); snap voronoi cuts to real lines where they exist.
5. **Hint-lands** — Flores' south coast could peek at the top-right corner like Bali's
   JAVA/LOMBOK hints; verify true offsets first (Sumba Strait ~45–60 km).
6. **Pricing verification** — replace estimates with cited listings per area
   (SumbaSands, FazWaz, BVR, Lazudi, rumah123, IP Investments); when solid, set
   `verified: true` + `segments` + `notes` (follow the Bali file's verified format).
7. **More terrain truth** — second peak (e.g. Yawila ~1,000 m — verify name/elevation
   before adding; v11 checked: only Facebook videos surface — still gated), waterfall glyphs for Lapopu/Laputi/Matayangu, mangrove marks at
   Walakiri/Mamboro.
8. **Roads** — trunk only today; add primary spurs (Waikabubak→Wanokaka,
   Waingapu→Melolo→Baing, Tarimbang spur) from Overpass `highway=primary`.
9. **Micro-typography** — leader-line label kerning, region label nudges at true
   metrics, marker collision at region-zoom level (check every region). Known
   spots (flat render, 2026-07-07): ~~Lamboya/Nihiwatu label stack~~ fixed v3;
   Tambolaka cluster still snug (WEWEWA moved below→right in v2, cleared
   at fallback metrics — recheck with real Antonio/Fraunces); nihi_coast &
   east_cape region-zoom now have 4 markers each, unverified in a real browser.
   v3 watchlist: LAPOPU ·|· MATAYANGU twin dots 4 px apart with flanked labels
   (intentional — check ring touch in a browser); MONDU vs PURU KAMBERA 14 px;
   anakalang region label nudged to (24,30); waingapu region-zoom now 5 markers.
   v4 watchlist: nihi_coast region-zoom now 5 markers — lamboya·kerewe·nihiwatu dots
   chain 13–19 px apart, check rings in a browser; WAIMANGURA label lives in the
   ~7 px channel between "The Northwest" name and TAMBOLAKA iconic (knife-edge at
   fallback widths, ~1.5–6 px at real metrics); sweep still flags Waikabubak Hills
   vs Lamboya-leader & vs Anakalang Valley at fallback serif widths only — real
   Fraunces widths clear both (verify in browser); peak label + elev is a designed
   stack (perennial sweep false positive). v5 watchlist: WAIKELO · MANANGA ABA
   twin dots 9.6 px apart (rings ~1.6 px gap at overview — check in browser);
   tambolaka region-zoom now 5 markers, tarimbang 4; SALURA label sits in open
   sea below the islet (satellite-label removed — marker owns the name).
   v6 watchlist: GALLUBAKUL right-label clears MATAYANGU's fallback box by only
   ~0.7 px (real Antonio widths give ~3 px; verify in a browser); anakalang
   region-zoom now 4 markers (anakalang·gallubakul dots 20 px apart); sweep
   baseline is 14 pairs at fallback metrics — all known §9 stacks, 0 new.
   v7 watchlist: MONDU label flipped below→right (its old below-box would have
   clipped TANGGEDU's ring by ~2.6 px); MONDU·TANGGEDU dots 18.2 px apart,
   flanked like LAPOPU·MATAYANGU; MONDU right-label has ~2.5 px air under
   PURU KAMBERA's ring at fallback metrics — check in a real browser;
   waingapu region-zoom now 6 markers.
   v8 watchlist: CENDANA right-label vs 'Mamboro Coast' region name — the
   region polylabel drifted east into the new cell (now ~338,146); ~2 px
   horizontal air at fallback metrics, rows offset vertically — verify in a
   browser. mamboro region-zoom now 2 markers. Sweep baseline: 3 pairs
   (all the known Tambolaka §9 stack; reimplemented sweep widths, 0 involving
   CENDANA).
   v9 RESOLUTION (real browser, real fonts): every watchlist item above is
   CLEAR — overview, all 5 modes and all 10 region zooms sweep 0 true overlaps
   at real Fraunces/Antonio metrics (rings are hover-only, so ring-gap worries
   were moot; the only flagged pair was the designed peak stack, now +2.5 px).
   Fallback-metric sweep flags in render_flat are FALSE POSITIVES when real
   metrics clear them — trust the browser sweep.
   v10 watchlist: region split moved two region labels — 'Kanatang Coast' now
   sits on the empty NE cape at (452,130) (nudge 40,-53; iconic clears PURU
   KAMBERA's above-label by ~2.5 px at fallback, more at real metrics) and
   'Waingapu & Kambera' at (545,265) (nudge 50,4), threaded ABOVE the
   tanarara/melolo badge row — its name box sits between PERSAUDARAAN's label
   (N), TANARARA badge (SW, ~4 px) and MELOLO badge (SE); verify in a browser
   when the lane heals. New pair WAINGAPU·PERSAUDARAAN dots 12.5 px apart
   (town label above, persaudaraan right — Waikelo·Mananga-Aba pattern).
   fontTools real-metrics sweep v10: 0 overlaps involving ANY v10-touched
   element; residual = the known Tambolaka stack (browser-cleared v9) at
   ≤0.7 px ink-graze. waingapu region-zoom now 5 markers + 3 badges,
   kanatang 3 markers + 1 badge. New: TANARARA below-label in
   open savanna, nearest neighbour ≥25 km; waingapu region-zoom now 7 markers.
   v12 watchlist: east_cape region-zoom now 5 markers + 2 act badges —
   WAIMARANG is a designed stack (falls badge 9 px above label, dot between);
   'East Cape' region label re-nudged (0,-2)→(16,10) after its polylabel
   drifted W into waimarang's new inland cell (was 2.0 px under the label at
   fallback, now 14 px; iconic WATU PARUNU 18 px above KALIUDA's label).
   kanatang region-zoom now 4 markers; LONDA LIMA above-label sits 7.6 px
   under MONDU's right-label row and its dot 3.7 px above WAINGAPU's
   above-label top (fallback metrics; rings hover-only per v9) — verify all
   in the next real-browser sweep.
   v13 watchlist: LUKU WINGIR left-label ↔ 'Lewa Savanna': 1.09 px at real
   instanced-fontTools metrics pre-fix → 'lewa' region nudge (14,32)→(6,32) →
   9.09 px clear (first productive use of the §1 fontTools lane as a GATE, not
   just a sweep). lukuwingir view-badge (0,-10) has ~1.9 px fallback /
   ~4.4 px real air over its own left-label caps; label straddles the
   lewa|waingapu cell line (cosmetic, precedented); waingapu region-zoom now
   6 markers + 4 act badges — verify all in the next real-browser sweep.
   v14 watchlist: WUNGA above-label alone on the north cape — nearest box its
   own uma badge 8.8 px SE; badge ↔ 'Mamboro Coast' name 4.9 px bbox air at
   fallback metrics (ink gap larger: badge is a r≈6 circle, text corner 7.2 px
   from its centre; the first try (0,10) bbox-grazed 1.1×0.5 px so the badge
   sits at (6,10)); 'Kanatang Coast' name box ~28 px E of WUNGA's label;
   kanatang polylabel did NOT move despite the cell growing over the cape
   (nudge 40,-53 kept); kanatang region-zoom now 5 markers + 3 badges
   (mondu uma, tanggedu falls, wunga uma) — verify in the next browser sweep.
   v15 watchlist: KOLAM JODOH (new, lewa cell) sits alone in open savanna —
   nearest marker the LEWA town dot 46 px NE; its below-label (baseline
   y274.8) clears the relocated 'Lewa Savanna' region name (y265, x375) by a
   ~4 px VERTICAL gap (font-size-fixed, width-independent) and 26–35 px
   horizontally, and its falls badge (dot +0,-11) has ~13 px air under the
   LEWA town label; the 2nd lewa seed moved the lewa polylabel E to (375,265)
   (nudge 6,32 kept). Full-map flat text-box sweep = 0 overlaps (71 boxes; 0
   involving KOLAM JODOH or Lewa Savanna). Real-browser sweep STILL BLOCKED
   this session (chrome-headless-shell 1228: SIGSEGV → GPU-launch-fail →
   V8-startup-snapshot FATAL across every flag combo) — verify KOLAM JODOH +
   the v10–v14 queue when the browser lane heals.
   v16 watchlist: the SBD split moved both NW region labels — 'The Northwest'
   floats over the north cape/sea pocket (nudge (-2,-4)→(62,-16), kanatang-cape
   precedent; iconic↔town-label separated in y by ~2.8 px real, ↔MAMBORO x 3.4)
   and 'Wewewa Highlands' sits in the plateau pocket (nudge (-23,13)); name tail
   ↔ WAIKABUBAK label = 6.5 px at REAL instanced metrics but KISSES at flat-serif
   fallback (the v4-WAIMANGURA pattern — ignore flat render, verify in browser);
   name left tip straddles into kodi's cell over RATENGGARO's iconic (y-ink air
   2.7 px; cosmetic, v13-precedented). kolamjodoh falls badge (0,-11)→(+9,-8):
   the v15 placement's box overlapped KONDA MALOBA's label ~4.3×2.9 px (ink
   ~2.7×1.3 — REAL defect, dots/badges were never box-swept together before);
   now 4.7 px clear of it, 6.3 of 'Lewa Savanna', 4.6 of ANAKALANG iconic.
   Residual known-tights (all pre-v16, ink-forgiven or designed): KONDA MALOBA
   caps ↔ kolamjodoh dot 0.8 px y-air; region names over member dots in Barat
   (Waikabubak Hills / PRAIJING iconic / RATENGGARO iconic vs lamboya·wanokaka·
   nihiwatu·pero·kerewe dots — 9+ versions old, browser-cleared v9); twin-falls
   dot pair; luku-wingir & kerewe own-badge stacks; tanggedu↔wairinding badges;
   'Waingapu & Kambera'↔tanarara badge (v10-documented ~4 px ink). Verify the
   whole v10–v16 queue when the browser lane heals.
   v17 RESOLUTION (real browser, real fonts, full pass): the ENTIRE v10–v16
   queue is CLEAR — overview x 4 modes + all 12 region zooms sweep 0 true
   overlaps at real Fraunces/Antonio metrics (incl. waingapu zoom 7 markers +
   4 badges, kanatang 5+3, east_cape, lewa/kolamjodoh, both v16 SBD splits).
   One REAL defect found & fixed: 'Wewewa Highlands' name top grazed
   RATENGGARO's caps row 23.7x1.4 px (browser boxes; the v16 'y-ink air 2.7'
   straddle was tighter than fontTools suggested) — wewewa_plateau nudge
   (-23,13)->(-23,17), now 2.6 px browser-box air, WAIKABUBAK x-gap 5.7 px
   unchanged, WAIMANGURA town label 21 px above. gate_v16 census v17: 15
   under-bar pairs = the 13 known v16 residuals + 2 NEW-BY-NUDGE, both safe:
   (a) name x bwanna badge glyf-box gap +0.13 px — contact zone is under
   'Wewewa' (no descenders; the box bottom is set by 'g' in Highlands ~60 px
   E; ink air ~2.5 px; crop render_check_v17_wewewa.png), (b) 'Praijing'
   leader-label x WAIMANGURA iconic -8.9x-1.2 px — PHANTOM, never co-visible
   (leaders render only at region zoom, where foreign region labels fade;
   browser: overview didn't flag it, waikabubak zoom = 0 pairs). Barat
   dot-under-name grazes (5 pairs) re-seen in browser at overview-discover
   once dots finish popping — still ink-forgiven (r~1.7 dots under italic
   names, 9+ versions old, reads clean in render). Peak name x elev stack
   0.4 px box graze at nihi zoom = designed, perennial.
10. **Meta polish** — og:image (render of the map), ~~Sumba-silhouette favicon~~ ✓ v6 (generated from OSM coast in build_sumba.py),
    localized spellings audit (Waikelo vs Waikelo, Wewewa vs Wejewa, Praijing vs Prai Ijing).

## Facts to preserve (grounding)
- 4 kabupaten: Sumba Barat Daya, Sumba Barat, Sumba Tengah, Sumba Timur (NTT).
- Coast render accuracy 2026-07-07: max deviation 0.24 km (0.7 px), area diff 0.35%.
- Scale: 0.3465 km/px → 40 km = 115 px (CSS scale bar width set accordingly).
- Kodi corridor beachfront asks 2025–26: $7–22/m²; Nihi $1,000+/nt; Cap Karoso
  $600–1,400/nt; town hotels from ~$14. IDR rate used: 16,300/USD.
- P. Salura sits at 10.316°S 120.197°E (off Karera, ~60 km W of Watu Parunu) —
  matches the 6.34 km² OSM islet we render; the smaller 1.4 km² islet at
  120.117°E is its neighbour (Mengkudu/Kotak group). Don't re-link Salura to
  Watu Parunu copy.
- Lapopu falls: 119.4927°E 9.6789°S, in Sumba Barat (Wanokaka kec., park
  straddles the Tengah border — sources conflict on regency; OSM polygon says
  Barat). ~90 m tiered drop; PLTMH Lapopu 2×800 kW downstream.
- Matayangu falls: 119.5047°E 9.6733°S (OSM) — inside the Sumba Tengah polygon,
  ~1.3 km E of Lapopu (same park, opposite side of the regency line). 75 m
  perennial fall issuing from a cave mouth + ~130 m seasonal curtain beside it;
  Marapu-sacred ("spring of life"); ≈1 hr forest trek + ~500 steps down from
  Waimanu village (Katikutana Selatan). Srcs: indonesiajuara.asia, indonesia-tourism.com.
- Mondu: desa in Kanatang, village node 120.1131°E 9.5235°S (OSM), ~20 km /
  ≈45 min NE of Waingapu. Hilltop kampung adat Prailiang (Prainatang) — stone
  walls, megalith tombs — overlooks the strait; Kanatang-pattern ikat; same road
  continues to Tanggedu falls; Puru Kambera casuarina beaches below. Srcs:
  sumba-information.com, Kompas, pesonasumba.com, Tripadvisor.
- Waimangura: desa 53.18.04.2001 at 119.2429°E 9.5064°S, 505 m (klikresi/BPS);
  pasar itself at plus-code F6RP+99R ≈ 119.2359°E 9.5091°S. Old market sheds
  demolished May 2025, rebuild pushed through Jul 2025 (kupang.tribunnews
  2025-05-14 & 2025-07-09); first SBD market on QRIS stall fees (victorynews).
  Map seed (119.2469, -9.5091) — nudged ~E for label air, still desa Waimangura.
- Kerewei / Patiala Bawa: desa 53.12.12.2004 at 119.3307°E 9.7564°S, 81 m
  (klikresi); kec. Lamboya, Sumba BARAT (not Kodi/SBD as backlog guessed).
  Alamayah: six suites, Kerewe village, Watu Bella beach 6-min walk, Marosi
  1.6 mi, TMC 43 mi (booking.com); founders Jess & Dan (sumbasands.com 2026
  guide); long clean right-hand wave (travels.id). Map seed lon 119.3267.
- Omba Rade (wewewa plateau seed source): desa 53.18.10.2008 at 119.3010°E
  9.5680°S, 526 m (klikresi); map seed (119.3060, -9.5780) for label air.
- Waikelo port (Kota Tambolaka kec.): cargo wharf since 2003; Kemenhub ferry
  refit 2015 — concrete pier, 1,500 GRT, 400 m² terminal; Sape–Waikelo ferry
  hist. Wed & Sat 11:00 WITA; route dark for years, revived 24 May 2026 with
  KMP Cakalang, inaugurated by Bupati SBD Ratu Ngadu B. Wulla — logistics
  lifeline for farm/livestock/fish trade. Srcs: tripsumba.com,
  infopublik.id 971641, kupang.tribunnews 955284, rri.co.id 2440734,
  ntb.idntimes. Map seed (119.2199, -9.3728), marker snaps to the headland.
- Salura: desa Praisalura, kec. Karera; ~700 people, majority Muslim, fishing
  kampung; reefs intact (snorkel/dive); neighbours Mengkudu/Mangudu (on the
  official outermost-islands list, facing Australia) + Kotak (Kambing);
  border-police post. Srcs: timesindonesia 497694 & 555056, kumparan travel,
  rri.co.id 960506, tribratanewssumbatimur. Anchor (120.197, -10.316) = the
  6.34 km² islet; its voronoi cell = islet group + facing Karera shore, and it
  sits in the TARIMBANG region cell (nearer than east_cape) — hence Wild South.
- Waibakul (Sumba Tengah seat): 119.61914°E 9.62941°S, 439 m (Wikidata Q7959920).
  Megalith road runs S from the Pasunga junction on the trans-Sumba highway:
  Pasunga (junction, carved slab tombs, bus stop) → +1 km Kabunduk (regency
  chairman's house; nearby hilltop Makatakeri & Lai Tarung) → +2.5 km
  Gallubakul, desa Malinjak, kec. Katikutana Selatan — Umbu Sawola tomb,
  Sumba's largest single-stone grave (~5×4×1 m, ~70 t, hauled ~3 km on rollers;
  worker/year counts vary by source: LP "6,000 workers, 3 yrs", Berkmoes "6
  yrs"; 1926 Pasunga/Kabunduk slab burial took 150 buffalo). Srcs:
  en.wikipedia Anakalang (cites OSM node 1434095957), sumba-information.com
  where-to-go5, galerisumba, tripsumba, Lonely Planet POI. AREA ANCHOR seeded
  mid-corridor at (119.6205, -9.6335) — between Pasunga and Kabunduk — purely
  for label air vs the MATAYANGU row and LAPOPU·MATAYANGU flanked pair; the
  tomb itself sits ≈3.5 km S of the junction at ≈ -9.661. Cell still contains
  the whole corridor (nearest rival seeds ≥5 km).
- Tanggedu FACT-PACK (ADDED v7 · seed = falls point (120.0884, -9.5748):
  Wikidata Q38296095 coords 9°34'29.41"S 120°5'18.14"E surfaced in a WebSearch
  result summary 2026-07-11 — the Qxxx page itself still fetches empty;
  cross-checked: 6.3 km SSW of the Mondu OSM node, consistent with 'via Mondu
  & Prainatang, <46 km road from Waingapu'. Kompas 2025-12-02 places the falls
  in desa Ndapayami (adjacent, also Kanatang) vs older sources' desa persiapan
  Tanggedu — map copy stays at kecamatan level): falls on the Tanggedu river, desa persiapan Tanggedu (still
  under desa Mondu), kec. Kanatang, ~46-50 km / 1.5-2 h N of Waingapu via
  Mondu & Prainatang, last stretch rough; park at Tanggedu village bridge,
  then ~2.5 km walk or ojek + ~250-421 steps down (counts vary); a.k.a. Air
  Terjun Kakaruk Loku, "Grand Canyon of East Sumba"; low broad falls (~8 m)
  over carved white/pink stone, turquoise pools (stays green even in rains);
  formalised as Objek Wisata Alam by Perdes Mondu No. 05/2022 — Rp10,000
  entry (tourists report 25k + 10k parking 2024), 60% of takings to the
  community, rest Bumdes; Kemendesa built Rp500 M of stairs/bridge/toilets;
  ~300 people / 110 KK, Pokdarwis Kakaruk Loku; clarity credited to Wundut
  customary forest upstream (Lewa); drowning lore ("Priest of Tanggedu") and
  a warden with a whistle. Srcs: coaction.id 2024/2025, id.wikipedia,
  kupang.tribunnews via wiki refs, freestyletraveling 2024, londonerinsydney
  2023, tripsumba 2023.
- Bukit Cendana FACT-PACK (ADDED v8 · seed (119.6135, -9.4005) is DERIVED,
  ±2–3 km — no hard coord source passed the gate for desa Cendana
  (Nominatim/Overpass blocked; Wikidata Q24641745 surfaces no P625 in search
  summaries; klikresi has no page; BPS kecamatan PDFs exceed the fetch cap;
  plus-code lane empty). Chain: Sumba Tengah polygon's north-coast cape bulge
  peaks at ≈(119.62, -9.3456); seed placed on the inland lip 8.4 km ESE of
  the Mamboro marker; straight-line to Waibakul 25.6 km × 1.64 winding-road
  factor ≈ 42 km = Kompas' road distance; 'east of Mamboro' per backlog
  phrasing + Cendana-Barat/Cendana desa-pair naming. Nudge the seed when a
  browser run can read the Google-Maps POI.): savanna sunset hill in desa
  Cendana (53.17.03.2005, kodepos 87258, 27.44 km² = 8.21% of kec. Mamboro
  per BPS-quoted search summary), km-42 / ~38 min on the asphalted
  Waibakul–Mamboro road; Rp 5,000 entry, pondok shelter; dry-season gold
  grass, ridgelines W & E, sun 'larger than usual', sea shimmer N over the
  kec.-Mamboro shore; Sangumata paddies directly N of the hill. Sangumata
  kampung keeps Danau Kalitta Wawi: annual gong-opened rite ending in
  'Karekat Tamma Kallita Wawi', the Mamboru clans' communal fish harvest in
  thanks to Marapu; three kabisu (Muri Tana, Ana Pasoka, Karoku); origin
  lore from Wunga/Tanjung Sasar. Srcs: travel.kompas 2021-07-31,
  kupang.tribunnews 963972 (2026-05-19) & 2024-12-11 piece, tripsumba
  bukit-terindah-di-sumba-tengah, exploresumbatengah.blogspot 2016-09.
- Tanarara FACT-PACK (ADDED v9 · anchor (120.3223, -9.8775) decoded from the
  plus code 48FC+2W6 in trip.com's server-rendered address block ("48FC+2W6,
  Katiku Luku, Matawai La Pawu") — area context 6Q22 from desa location; decode
  chain documented here since no OSM/Wikidata point exists. Cross-checks: desa
  Katiku Luku is 57 km road from Waingapu (id.wiki/BPS via search summary) vs
  25.7 km straight-line to the waingapu_town anchor (winding factor 2.2, mountain
  road); idntimes says ±1 jam drive. NOTE trip.com lists alt name "Bukit
  Hiliwuku" — tripsumba covers Hiliwuku as a separate hill, so the alias stayed
  OFF map copy pending a better source): savanna ridge cluster in desa Katiku
  Luku (131.9 km², 1,216 people 2023), kec. Matawai La Pawu (6 desa incl.
  Wangga Meti — the kecamatan reaches the Wanggameti massif); name = "tanah
  merah/tanah liat" (red earth/clay) in the local tongue; locals hold the
  hills were coral rock lifted from an old sea; green in the rains, brown-
  copper Jul–Oct; stages BOTH sunrise and sunset; free, 24 h, minimal
  facilities (bring everything); trekking terrain; a ticket-inquiry phone
  exists (+62-85241459321, trip.com). Srcs: idntimes 2023-11-03 (Siti
  Marliah), tripsumba 2020-07-27, trip.com attraction 138058977, poskupang
  desa list, id.wikipedia Katiku Luku stub.
- Bukit Persaudaraan FACT-PACK (ADDED v10 · anchor (120.2953, -9.6756) decoded
  from plus code 87FW+Q44 quoted in two independent WebSearch summaries
  (evendo/mapcarta lane + wanderboat, which files it under 'kelurahan-mauhau');
  full code 6Q22 87FW+Q44 → cell centre -9.67556, 120.29531; cross-checks:
  ~4.3 km SE of the waingapu_town anchor ≈ '±20 menit dari pusat kota'
  (tripsumba says 3 km — likely from the town's east edge), 'dekat Bandara
  Mau Hau' — the strip at ≈120.302°E is ~1 km E): a.k.a. Bukit Persaudaraan
  Mau Hau / TripAdvisor 'Brotherhood Hills'; kelurahan Mauliru, kec. Kambera.
  Grass-covered LIMESTONE dome; summit views = Mauliru rice terraces,
  Kambaniru river, Waingapu city + the sea; gazebos; dozens of horses/cattle/
  buffalo grazing (local livestock economy); WWII JAPANESE CAVES dug into the
  summit (Sumba staged Japan's watch on N Australia; climbable a few metres —
  travelfish, updated 2025-10-22, Sally Arnold); free entry & open 24 h
  (radarupdate.id; NOT Rp5k as the old backlog guessed), no warungs (BYO),
  no signposts in 2020, ojek from town ≈Rp 20,000 return, bemo drop past the
  airport + 30-min walk up, torch needed after sunset; gold-purple sunsets,
  goats on weekdays, crowds at weekend golden hour. Srcs: travelfish.org
  sight 3701, tripsumba.com bukit-persaudaraan-sumba (2020-07-13),
  radarupdate.id 105314139928, rri.co.id 959083, kompas 2020-12-01 (fetches
  empty — title/summary only), matain.id 2020-12-09.
- Bwanna / Mbawana FACT-PACK (ADDED v11 · anchor (119.0682, -9.6997) decoded
  from plus code 8329+476 “Panenggo Ede, Kodi Bangedo” quoted in WebSearch
  summaries (postcard.inc + sandee lane); area context 6P2X computed for the
  119°E/-9.7°S 1° cell; decode re-run programmatically; point lands INSIDE
  the SBD polygon 22 m from the OSM coast (= the beach under the cliff),
  10.6 km SE of the Ratenggaro anchor — consistent with “59 km from TMC” vs
  Ratenggaro's ~42): a.k.a. Pantai Mbawana / Bawana / Batu Bolong, desa
  Panenggo Ede, kec. Kodi Balaghar (trip.com city slug kodi-balaghar +
  travelink tag + betantt “west of Kahale village”; indonesiajuara & the
  trip.com address line say Kodi Bangedo — Balaghar split from Bangedo, so
  older copy varies); ~59 km / ~1.5 h (tripsumba: 1 h 22 min) from Tambolaka,
  winding + rough at the end; ~300 steep steps down; THE 6 m PIERCED SEA-CLIFF
  GATE (Batu Cincin / Batu Bolong) COLLAPSED LATE 2020 — waves + quake
  suspected (Detik d-5259201, cited by indonesiajuara 2022-11) — never show
  or claim the arch as standing; API (Anugerah Pesona Indonesia) II 2017
  nominee “Tujuan Wisata Baru Terpopuler”; Swedish RES Magazine Sept 2017
  listed exploring Mbawana among 3 things to do on Sumba; surf-size waves,
  sunset stage; Rp 10,000 entry, 24 h, facilities = parking + bins, no
  warungs; day-trip circuit with Mandorak & Ratenggaro. Srcs:
  indonesiajuara.asia blog 2022-11, tripsumba.com 2022-10, travelinkmagz.com
  2019-03, betantt.com, detik d-5259201 (2020) via IJ, detik-bali d-7460131
  (2024), trip.com attraction 50561177.
- Waimarang FACT-PACK (ADDED v12 · anchor (120.6016, -9.9641) decoded from
  plus code 2JP2+8J8 in the evendo/trip.com address block quoted by a WebSearch
  summary (“2JP2+8J8 … Ngaru Kanoru, Umalulu”); 6Q22 area context; decoded
  programmatically; point lands inside Sumba Timur 11.1 km from the coast and
  11.1 km SSW of the melolo anchor — consistent with detik's 'turn S at Melolo,
  17 min sealed + 4 km side road'. Desa varies by source: detik says desa
  Waimarang / kel. Watu Hadang, trip.com says Ngaru Kanoru — copy stays at kec.
  Umalulu): ~2-m chute into a cave-shadowed turquoise bowl; jump ledges but
  shallow edges (~1 m near the entry gap) — phrase care in copy; FREE entry,
  parking Rp 10k motor / 20k car, 08.00–17.00 WITA (detik 2024-07-26); ~87 km /
  ~2 h from Waingapu (detik says 3.5 jam — generous), 1 km forest trek 15–30
  min, slippery rock-cut steps + stream crossing; warung noodles & toilets at
  the carpark. Discovery: detik credits 13-yo Erikson Hapu Hamapinda Kamanula
  of desa Watu Hadang, 2015; londonerinsydney 2023 on-site interview with
  father Dominigos ('Papa Eric') — grandparents visited 1912, wife went into
  labour at the falls (Eric b. 2001), a FRIEND posted the viral swim, Papa Eric
  now guides; he claims 1–2 bigger same-shape holes hidden nearby. Srcs: detik
  d-7457795, londonerinsydney the-real-story…, traveloka trp/464258, kumparan,
  goodnewsfromindonesia 2026-03-31, waturandatrip ('2 meters'), tripadvisor
  d11875782.
- Londa Lima FACT-PACK (ADDED v12 · anchor (120.2297, -9.5940) decoded from
  plus code C64H+9VX in trip.com attraction 142965652's address (“C64H+9VX,
  Kuta, Waingapu City”); 6Q22 context; point 44 m from the OSM coast inside
  Sumba Timur, 7.4 km straight / ±15 km road from Waingapu — tripsumba's
  'barat laut' bearing checks out NNW): desa Kuta (tripsumba spells 'Kutta'),
  kec. Kanatang → kanatang region (seam-true); name = 'bergandengan tangan /
  beramai-ramai' (hand in hand / together); village-head tourism push made it
  official early 2000s; dawn nickname 'Cermin Dunia' (world's mirror); calm
  swimmable bay, white sand, gazebos + parking + small jetty ('iconic wooden
  dock', wisata.app), dawn fishermen, hire horses with handlers; Pohon Jomblo
  ('bachelor tree') lone tree 5–7 m into the shallows, submerged at high tide,
  green in rains / orange-gold in the dry; Rp 5,000 entry (utiket older:
  2.5k), open 24 h; still Waingapu's favourite weekend beach (TIMES). Srcs:
  tripsumba 2020-07-10, wisata.app diary/331752, pantainesia, utiket 108,
  sisparnas kemenparekraf p/94440, trip.com 142965652, sumbawa.times.co.id.
- Luku Wingir FACT-PACK (ADDED v13 · anchor (120.2328, -9.8203) decoded from
  plus code 56HM+V4 in trip.com attraction 142740648's server-rendered address
  block (fetched directly this run — "56HM+V4, Luku Wingir, Kec. Kambata
  Mapambuhang"); 6Q22 context; cross-checks: 18.9 km straight-line S of the
  waingapu_town anchor vs iNews '±35 km / ±1 jam' road (winding 1.85) and
  kampungkb '38 km desa→capital'): Bukit Negeri di Atas Awan, desa Lukuwingir
  (BPS spells it one word; 898 people Aug 2019, 173 KK; borders N Mauliru/
  Kambera, E Waimbidi, W Maradamundi, S Mahubokul; farm valleys Ngaru Kahiri,
  Paumeti, Tamma), kec. Kambata Mapambuhang (iNews once types 'Mampabuhang');
  viral since 2023; dawn cloud-sea over ridge savanna, peak ~05.30, leave
  Waingapu 03.00–04.00; road half asphalt half rock; campers' tents +
  car-sleepers, villagers sell hot drinks in the pre-dawn wind; NO ticket
  price in any source (trip.com lists no hours/tickets — stats say 'none
  reported', re-check when a source appears). Srcs: sumba.inews.id 303791
  (2023-06-02, Dion Umbu Ana Lodu), goodnewsfromindonesia.id 2023-10-22
  (Aprita Kambu, first-person), travel.kompas 2023-04-22 (kabut Luku Wingir,
  title via search), trip.com 142740648, kampungkb.kemendukbangga 11874,
  galerisumba, hiling.indozone, sumba.pikiran-rakyat.
- Walakiri × Watumbaka parade (v13): Walakiri beach lies in desa Watumbaka,
  kec. Pandawai; the Parade 1.001 Kuda Sandelwood (national-agenda festival
  editions, 2017–2018 era) crossed the Watumbaka savanna ~3 km to finish at
  Walakiri, riders and mounts in ikat, paired with the Festival Tenun Ikat.
  Story copy uses 'parades have crossed' — post-2018 scheduling unverified;
  don't claim it as annual/current. Srcs: travel.kompas 2018-07-13,
  antaranews 726307, liputan6 3590235, inews.id travel destinasi.
- Wunga FACT-PACK (ADDED v14 · anchor (119.9636, -9.3692) = OSM desa node
  2019419867 (place=village, pop 857, 326 m, plus code 6P2XJXJ7+8C, GeoNames
  7417114, Wikidata Q14754562) via mapcarta.com/27179906 — NEW COORD LANE:
  mapcarta place pages are server-rendered and expose lat/lon + OSM node id +
  plus code + Wikidata id even when every other lane fails; surfaced by a
  WebSearch on 'mapcarta OR evendo OR wanderboat OR sandee'. The Wunga HAMLET
  node 5267047102 sits 2.6 km WSW at (119.9405, -9.3759) with the 'Kampung
  Adat Wunga' POI beside it — the kampung itself is there; desa node kept as
  seed (best provenance; cell covers both). CAUTION: a GeoNames 'Wunga'
  homonym (mapcarta 27566798, no OSM node) sits 3.5 km from Waingapu port —
  wrong one): desa Wunga, kec. Haharu, 22.4 km², 843 people 2023 (id.wiki/
  BPS) vs 857 (OSM), 11 km from the kec. seat, 63 km / '±1 jam' from Waingapu
  (tripsumba 2023; kompasiana agrees on 63 km), desa fixed 1958 with the
  regency's founding (kemdikbud BPNB). Origin canon (Umbu Pura Woha 2007,
  Sejarah… Sumba Timur, via BPNB Bali-NTB-NTT): 8 ancestors — 4 named couples
  — crossed Kataka Lindiwatu, the stone bridge from the Flores side, landed
  at Tanjung Sasar, camped at Muara Kadahang → Lay Mbaya → Mburu Mbaku (their
  children kept dying — the site unblessed) → Prai Ngilu → Ratu Bara / Luku
  Katabi, until a dream said: build where the whirlwind (kaputi ahu) drops a
  bundle (hayubul) of alang grass — found at Matawai Wunga (spring + turi
  tree) → Prai Wunga → Wunga; 'kawunga' = beginning (muda.kompas 2016-09-01,
  Kompasiana 2022). Travelfish variant (Sally Arnold, 2016-11-22): ladder of
  buffalo horn from the sky, Marapu heaven of 8 levels / 'seven seas & eight
  islands'; the wave-pattern carved atop central house poles island-wide
  symbolises the crossing; the village mostly BURNED in 2010, rebuilt in
  traditional materials around salvaged carved poles; hilltop at the end of a
  rocky stair; omen rites (chicken intestines, pig liver) — don't imply old
  buildings survive. Genetics: Lansing-team surveys find Sumba's most
  complete Austronesian ancestry at Wunga (sains.kompas 2016-08-03
  16291471, NatGeo Indonesia 13306207) — myth and genome agree. Frans W.
  Hebi records oral memory of pre-Sumbanese inhabitants who ate food raw
  (Kompasiana). In-desa sights (tripsumba 2023-09-15): Bata Wacu stone
  bridge at Tanjung Sasar, Lendu stair-spring, La Ngorana, Pangora Mbandul,
  Awu Jawa sacred bamboos, Danau Waimulung (crocodile lake the village
  protects, ~50 km from town) and Danau Kalambar Cuna (the eel legend that
  'explains' why Lewa/Tengah have springs); nearest beds Puru Kambera or
  Waingapu town; warungs ~5 km out. Srcs: kebudayaan.kemdikbud.go.id
  bpnbbali, travelfish.org sight 3703, tripsumba.com kampung-wunga,
  sains.kompas.com 16291471, muda.kompas.id 2016-09-01, kompasiana
  alexjapalatu 6302330b, mapcarta 27179906 & 27169776 & 27566798.
- Baing/Kalala: 120.5758°E 10.2413°S (Wula Waijelu); reef breaks + dry-season
  kite winds; one rustic beachfront resort; road from Waingapu mostly sealed.
- Kolam Jodoh FACT-PACK (ADDED v15 · anchor (119.7846, -9.8109) DUAL-SOURCED,
  cross-checked to 0.24 km: (a) trip.com attraction 137407938 address block
  '5QQM+MV2, Umamanu, Lewa Tidahu' → full plus code 6P2X5QQM+MV2 →
  (119.78464, -9.81086); (b) the Google-Maps embed on tripsumba's page
  (!2d119.78246!3d-9.81087). Both land on land in Sumba Timur, 8.6 km inland,
  16 km SW of the lewa town anchor → lands in the lewa voronoi cell (fills the
  sparse Lewa region, 1→2 members): Air Terjun Kolam Jodoh ('couples' pool'),
  Umamanu, kec. Lewa Tidahu (kec. Lewa was split into Lewa / Lewa Tidahu /
  Katala Hamu Lingu), high in the cool ~600 m Lewa grasslands just off the
  trans-Sumba highway between Waikabubak and Waingapu; clear green swimmable
  forest basin, year-round, open 24 h, Rp 15,000 ticket (tripsumba's
  '15.000.000' is an obvious typo; weekday=weekend), best dawn/dusk with a
  clear sunset; skull-shaped wildflowers by the pool; wet-season track is
  slippery. On the national tourism registry (sisparnas kemenparekraf
  p/132473). CAUTION: two different 'Tanarara' exist — the MAPPED tanarara is
  the Matawai La Pawu red-earth hill, NOT the Lewa desa Tana Rara that has its
  own (different) falls. Srcs: tripsumba 2020-07-20 (Google-embed coord),
  trip.com attraction 137407938 (plus code), sisparnas.kemenparekraf p/132473,
  rri.co.id 1084153, instagram location 102506977058081 (Umamanu, Lewa Tidahu).

## Change log
- 2026-07-07 · v1 — Built from pulau-bali template. OSM regency boundaries (4),
  voronoi zone/area cells (10 regions, 25 areas), trans-Sumba trunk road,
  Wanggameti peak, Salura islet, 4 pricing modes (all estimates), mojibake of the
  template repaired (ftfy), raw `&` in SVG labels escaped, scale bar recalibrated.
- 2026-07-07 · v2 — +2 areas (27 total): **Lapopu** (nihi_coast, tier E — park
  waterfall, micro-hydro fact cited) and **Baing / Kalala** (east_cape, tier C —
  reef breaks, kite winds, sealed access); coords cross-checked against OSM
  polygons. Factual fix: Watu Parunu story claimed Salura lay offshore — it's
  ~60 km west (label was right, story was wrong); tags updated. Label fix:
  WEWEWA below→right, clearing the Tambolaka region-iconic collision.
  Wanokaka story/tag de-duplicated (Lapopu owns the falls now). Counters,
  taglines, hint, og:description 25→27. New tool: build/render_flat.py.
  Verified: coast 0.70 px PASS, node --check 3/3, four consts JSON-parse,
  27 areas × (shape+marker+pricing+1 region), all pricing `verified:false`.
  index.html 260 KB.
- 2026-07-07 · v3 — +2 areas (29 total): **Matayangu** (anakalang, tier E —
  75 m cave-mouth falls + 130 m seasonal twin, Marapu-sacred; OSM point verified
  inside Sumba Tengah, 1.3 km E of Lapopu) and **Mondu / Prailiang** (waingapu,
  tier D — stone-walled hilltop kampung, Kanatang ikat, Tanggedu road, coast
  below). Label fixes: Lamboya leader label stacked on Nihiwatu's → horizontal-
  west (-30,8); LAPOPU above→left + MATAYANGU right = flanked twin-falls pair;
  anakalang region label nudge (26,24)→(24,30) after collision sweep (new
  label-box checker: 0 overlaps at fallback metrics). anakalang vibe updated
  (falls). Counters/taglines/hint/og 27→29. Verified: coast 0.70 px PASS,
  node --check 3/3, 4 consts JSON-parse, 29 × (shape+marker+pricing+1 region),
  all pricing verified:false. index.html 291 KB.
- 2026-07-10 · v4 — +2 areas (31 total): **Kerewei / Patiala Bawa** (nihi_coast,
  tier A — Alamayah's six-suite boutique retreat, the long right-hander, Watu
  Bella cove; SEGMENTS pricing note added) and **Waimangura** (tambolaka, tier
  D — the west's biggest market, 2025 demolition/rebuild + QRIS-first stall
  fees, all cited). Wewewa anchor moved to the plateau centre (Omba Rade, 526 m)
  with story de-duped from Waimangura; lamboya story hands its boutique-retreat
  mention to Kerewei; tambolaka region vibe/members updated. Labels: KEREWEI
  leader (-30,34,end) threads the Nihi Coast-name / NIHIWATU-iconic /
  Nihiwatu-leader gap; WEWEWA → above; WAIMANGURA → left (two seed nudges for
  Kodi-name / Northwest-name air). Counters/taglines/hint/og 29→31. Verified:
  coast 0.70 px PASS, node --check 3/3, 4 consts JSON-parse, 31 ×
  (shape+marker+pricing+1 region+order), all pricing verified:false, label
  sweep 0 new collisions (3 pre-existing false-positives logged in §9),
  flat render refreshed. index.html 302 KB.
- 2026-07-10 · v5 — +2 areas (33 total): **Waikelo** (tambolaka, tier C — the
  west's ferry & cargo gate: 2003 wharf, 2015 Kemenhub refit, Sape route
  revived 24 May 2026 with KMP Cakalang, all cited) and **Salura** (tarimbang,
  tier E — 700-person Muslim fishing island off the far south, Mangudu
  outermost group, border post; placed in Wild South because the islet falls
  in tarimbang's voronoi cell). Mananga Aba story hands the port to Waikelo;
  tarimbang vibe += the last island; satellite 'P. Salura' label removed from
  builder (the marker label owns the name now). Labels: WAIKELO leader
  (12,-13,start) diverging from MANANGA ABA's; SALURA below, label in open
  sea. Counters/taglines/hint/og 31→33. Verified: coast 0.70 px PASS,
  node --check 3/3, 4 consts JSON-parse, 33 × (shape+marker+pricing+1
  region+order), all pricing verified:false, sweep: no new collisions (13
  flags = known §9 fallback-metric false positives), flat render refreshed.
  index.html 306 KB.
- 2026-07-11 · v6 — +1 area (34 total): **Gallubakul & Pasunga** (anakalang,
  tier D — the megalith road: Pasunga slabs on the highway, Kabunduk, the
  70-tonne Umbu Sawola record stone, Makatakeri/Lai Tarung hill kampungs;
  anchor chain Wikidata-Waibakul → sumba-information distances, seed placed
  mid-corridor for label air, documented in §facts). anakalang story hands
  the record tomb to Gallubakul (kept Purung Takadonga + Pasunga roadside
  slabs). Favicon replaced: generic template blob → true Sumba silhouette
  generated from the OSM coast at build time (backlog §10, ~670 B data URI).
  Tanggedu falls researched end-to-end but NOT added — no coordinate source
  passes the fetch proxy (details + full fact-pack in §facts/§2); queued as
  the next add once a browser/Overpass run can pin the OSM node. Label work:
  GALLUBAKUL below→above→right + seed walked up the megalith road
  (-9.662 → -9.6335) to clear the MATAYANGU fallback box and region-label
  strip; sweep now 14 pairs (= known §9 stacks, 0 involving GALLUBAKUL).
  Counters/taglines/hint/og 33→34. Verified: coast 0.70 px PASS, node --check
  3/3, 4 consts JSON-parse, 34 × (shape+marker+pricing+1 region+order), all
  pricing verified:false, flat render refreshed, favicon rendered & eyeballed.
  index.html 302 KB.
- 2026-07-11 · v7 — +1 area (35 total): **Tanggedu** (waingapu, tier E — the
  'grand canyon of East Sumba': carved white-pink slot canyon, turquoise pools
  credited to the Wundut customary forest, local name Kakaruk Loku, Perdes
  05/2022 community tickets with 60% to the village, Kemendesa-built stairs &
  bridge — all from the v6 fact-pack). The blocking coordinate finally pinned:
  Wikidata Q38296095 quoted inside a WebSearch summary → (-9.57484, 120.08837),
  plausibility-checked against the Mondu node and road narrative; §facts
  updated (incl. Kompas' desa-Ndapayami variance). Labels: MONDU below→right +
  TANGGEDU left = flanked pair (dots 18.2 px; old MONDU below-box would have
  clipped TANGGEDU's ring ~2.6 px); waingapu vibe += canyon falls; region-zoom
  now 6 markers. Counters/taglines/hint/og 34→35. Verified: coast 0.70 px
  PASS, node --check 3/3, 4 consts JSON-parse, 35 × (shape+marker+pricing+1
  region+order), all pricing verified:false, label sweep 0 overlaps, flat
  render refreshed. index.html 311 KB.
- 2026-07-11 · v8 — +1 area (36 total): **Bukit Cendana** (mamboro, tier E —
  the north's golden-hour savanna dome: km-42 pondok viewpoint on the
  Waibakul–Mamboro road, Rp 5,000 community tickets, Sangumata paddies and
  the gong-opened Kalitta Wawi fish-harvest rite below; Kompas, Pos-Kupang
  2026-05, tripsumba, exploresumbatengah all cited — mamboro region finally
  has a second member). Anchor DERIVED ±2–3 km — every coordinate lane
  failed for desa Cendana; full chain + retry note in §facts. mamboro region
  vibe += the sunset savanna. Labels: CENDANA right; 'Mamboro Coast'
  polylabel drifted east into the new cell and clears CENDANA (sweep: 3
  flags = known §9 Tambolaka stack at fallback widths, 0 involving CENDANA;
  MAMBORO·CENDANA dots 23.8 px). Counters/taglines/hint/og 35→36.
  Verified: coast 0.70 px PASS, node --check 3/3, 4 consts JSON-parse, 36 ×
  (shape+marker+pricing+1 region+order), all pricing verified:false, flat
  render refreshed (render_check_v8.png duplicate left behind — mount denies
  deletes). index.html 313 KB.
- 2026-07-11 · v9 — **Backlog §1 done: real-browser verification** (in-sandbox
  playwright chrome-headless-shell 149 + real woff→ttf Fraunces/Antonio/JB Mono,
  1500×1000 @1.5x): getBoundingClientRect sweep over overview + 5 modes + all 10
  region zooms = **0 true collisions at real metrics** — the entire §9 watchlist
  v3–v8 (WAIMANGURA channel, GALLUBAKUL·MATAYANGU, MONDU·PURU KAMBERA, CENDANA
  vs region name, WAIKELO·MANANGA ABA, Waikabubak-Hills pairs, Tambolaka stack)
  verified CLEAR; rings proved hover-only so overview ring-gap worries were moot.
  Two real defects found & fixed in the builder: breadcrumb pill sat 25 px
  behind .pagenav at region zoom (template-wide — measured identically in Bali;
  Sumba-only fix, top 48→84 px, now 11 px clear) and volcano-elev grazing
  G. Wanggameti's italic descenders (dy 25→27.5). Folded in + verified the
  crashed prior run's unlogged builder edits (dead Bali platlinks removed,
  plate caption PULAU BALI→PULAU SUMBA). +1 area (37 total): **Tanarara**
  (waingapu, tier E — red-earth ridge savanna off the Wanggameti road: coral-
  lift lore, two-season coat, sunrise+sunset stage; anchor via trip.com
  plus-code decode, full chain in §facts; new 'view' badge → THINGS TO DO
  13→14). Counters/taglines/hint/og 36→37. Verified: coast 0.70 px PASS,
  node --check 3/3, 4 consts JSON-parse, 37 × (shape+marker+pricing+1 region+
  order), verified:true count 0, post-rebuild browser sweep 0 overlaps,
  breadcrumb 11 px clear, TANARARA + badge confirmed in region zoom, flat
  render refreshed. index.html 318 KB.
- 2026-07-11 · v10 — **Backlog §3: first region split** + 1 area (38 total).
  `waingapu` (7 markers, the densest) split at the kecamatan-true seam: new
  **Kanatang Coast** region (anchor 120.11,-9.50) takes purukambera + mondu +
  tanggedu (all kec. Kanatang; iconic PURU KAMBERA, vibe 'wild-horse beaches,
  stone villages & canyon falls'); Waingapu & Kambera keeps town/wairinding/
  walakiri/tanarara, anchor re-seated (120.26,-9.66), vibe hands the canyon
  falls to Kanatang; 11 regions now, kanatang added to NARROW_STRIP_SECTIONS,
  bisector membership checked numerically for all 8 sumba_timur areas. New
  area: **Bukit Persaudaraan** (waingapu, tier D — the city's balcony over the
  Mauliru paddies: WWII Japanese summit caves, gazebos-and-goats golden hour,
  free/24 h, ojek Rp 20k return; anchor via plus-code 87FW+Q44 decode, ×2
  search-summary confirmation; full pack + sources in §facts). waingapu_town
  story hands the sunset-hill mention over; new 'view' badge → THINGS TO DO
  14→15. Labels: PERSAUDARAAN right (WAINGAPU·PERSAUDARAAN dots 12.5 px,
  Waikelo-pattern); 'Kanatang Coast' placed on the empty NE cape (nudge
  40,-53); 'Waingapu & Kambera' re-nudged (50,4) above the tanarara·melolo
  badge row after a badge-aware sweep caught both flank grazes. Verification:
  coast 0.70 px PASS, node --check 3/3, 4 consts JSON-parse, 38 ×
  (shape+marker+pricing+1 region+order), verified:true = 0, flat sweep = 5
  known FPs + 0 badge hits, and a NEW real-metrics lane — fontTools-instanced
  Fraunces/Antonio/JB-Mono advance-width sweep (browser lane broke; see §1
  lane status): 0 overlaps touching any v10 element. index.html 321 KB.
- 2026-07-11 · v11 — +1 area (39 total): **Bwanna / Mbawana** (kodi, tier D —
  far-south Kodi's 300-step sunset beach; copy states plainly that the famous
  Batu Bolong ring-gate FELL in late 2020 (waves + quake per Detik) — honesty
  over postcard nostalgia; API II 2017 nominee + Swedish RES Sept-2017
  mention, Rp 10k ticket, no facilities; anchor via plus-code 8329+476 decode
  cross-checked inside the SBD polygon 22 m off the OSM coast; full pack in
  §facts). New 'cam' lm badge (FAMOUS SIGHTS → 8; badge above dot, label
  below in open sea). kodi region-zoom now 4 markers. Yawila second peak
  (§7) stays gated — only Facebook sources surface. Sweep NOTE: rebuilt the
  inline overview sweep with stack-based transform parsing after catching the
  quick version mis-attributing group translates (it flagged impossible
  cross-island pairs); correct version: 0 overlapping pairs (89 boxes, badges
  included), BWANNA elements ≥ 14 px air. Counters/taglines/hint/og 38→39.
  Verified: coast 0.70 px PASS, node --check 3/3, 4 consts JSON-parse, 39 ×
  (shape+marker+pricing+1 region+order), verified:true = 0, flat render
  refreshed (kodi crop + overview eyeballed). index.html 323 KB.
- 2026-07-11 · v12 — +2 areas (41 total): **Waimarang** (east_cape, tier E —
  the cave-bowl swimming hole south of Melolo: two-metre chute, turquoise
  limestone bowl, the 2015 viral-find story corrected by the on-site family
  interview (Papa Eric, grandparents 1912), free entry / paid parking; anchor
  via plus-code 2JP2+8J8 decode, 11.1-km-inland cross-check; new falls act
  badge → THINGS TO DO 16) and **Londa Lima** (kanatang, tier D — Waingapu's
  own calm-water beach in desa Kuta: 'hand-in-hand' name, early-2000s village
  push, the bachelor tree, Rp 5k tickets, horses on the sand; anchor via
  plus-code C64H+9VX decode, 44 m off the OSM coast; kanatang's 4th member,
  kecamatan-true). east_cape vibe += a cave pool; 'East Cape' region label
  re-nudged (0,-2)→(16,10) after its polylabel drifted west into waimarang's
  new inland cell (2.0 px → 14 px under the WAIMARANG label). Counters/
  taglines/hint/og 39→41. Verified: coast 0.70 px PASS, node --check 3/3,
  4 consts JSON-parse, 41 × (shape+marker+pricing+1 region+order),
  verified:true = 0, text+badge sweep 0 overlaps (transform-stack parser,
  68 texts + 24 badges), flat render refreshed — both neighbourhoods
  eyeballed clean. Region-zoom counts queued for the next browser run.
  index.html 335 KB.
- 2026-07-11 · v13 — +1 area (42 total): **Luku Wingir** (waingapu, tier E —
  <em>Negeri di Atas Awan</em>: the dawn cloud-sea hill of the Kambaniru
  hinterland; 4 AM start, half-rock road, tents & hot-drink sellers, no
  ticket yet; anchor via plus-code 56HM+V4 decoded from trip.com's address
  block fetched directly, triple distance cross-check, desa profile from
  kampungkb/BPS — full pack in §facts). Walakiri story+tag enriched with the
  1,001-horse sandalwood parades and §2's 'Watumbaka' candidate folded in
  (the parade savanna IS Walakiri's desa). New view badge (18 act / 11 lm).
  Label gate upgrade: LUKU WINGIR left-label vs 'Lewa Savanna' measured
  1.09 px at REAL instanced-fontTools metrics (Antonio 5.5px/0.22em +
  Fraunces ital 300/opsz 11) → lewa region nudge (14,32)→(6,32) → 9.09 px
  — fallback flat sweep alone would have called it clear-ish; real-metrics
  gating now precedes logging. Sweep: 0 new pairs (3 known Tambolaka FPs).
  Counters/taglines/hint/og 41→42. Verified: coast 0.70 px PASS, node
  --check 3/3, 4 consts JSON-parse, 42 × (shape+marker+pricing+1 region+
  order), verified:true = 0, flat render refreshed, both neighbourhoods
  eyeballed. index.html 338 KB. Watchlist → §9 v13.
- 2026-07-11 · v14 — +1 area (43 total): **Wunga** (kanatang, tier E — the
  island's ORIGIN kampung on the Haharu cape: the stone-bridge / buffalo-horn-
  ladder landing at Tanjung Sasar, the whirlwind-dropped alang bundle that
  named Matawai Wunga ('kawunga' = the beginning), genetics agreeing with the
  myth (Sumba's most complete Austronesian ancestry), the 2010 fire and the
  old-way rebuild around salvaged wave-carved posts, the crocodile lake below;
  BPNB-kemdikbud, travelfish, Kompas ×2, tripsumba, kompasiana all cited —
  full pack in §facts). NEW COORD LANE: mapcarta.com place pages (server-
  rendered OSM mirror: lat/lon + node id + plus code + Wikidata id) — anchor
  = desa node 2019419867 / Q14754562; GeoNames homonym near Waingapu port
  dodged (§facts caution). kanatang members 4→5, vibe hands 'stone villages'
  to its members and takes 'the island's first kampung'; new uma lm badge
  (18 act / 12 lm): first placement (0,10) bbox-grazed 'Mamboro Coast'
  1.1×0.5 px at fallback metrics (ink gap 7.2 px vs r 6 — a corner artifact)
  → moved to (6,10), 4.9 px bbox air. Kanatang polylabel unmoved by the cell
  growth; nudge kept. Counters/taglines/hint/og 42→43. Verified: coast
  0.70 px PASS, node --check 3/3, 4 consts JSON-parse, 43 × (shape+marker+
  pricing+1 region+order), verified:true = 0, sweep 96 boxes (70 texts +
  26 badges) 0 overlaps, flat render refreshed + cape crop eyeballed
  (render_check_v14_cape.png left behind — mount denies deletes). kanatang
  region-zoom 5 markers + 3 badges queued for the next browser sweep.
  index.html 341 KB. Watchlist → §9 v14.

- 2026-07-11 · v15 — +1 area (44 total): **Kolam Jodoh** (lewa, tier E — the
  Lewa savanna's swimming-hole waterfall off the trans-Sumba highway: clear
  green forest basin, Rp 15,000, 24 h, skull-shaped wildflowers; honest
  real-estate framing — ranch/farm ground, not resort frontage). FIRST 2nd
  member for the sparse **Lewa Savanna** region (1→2). Anchor DUAL-SOURCED to
  0.24 km — trip.com plus code 5QQM+MV2 (→6P2X5QQM+MV2) AND the tripsumba
  Google-Maps embed — 8.6 km inland, 16 km SW of the lewa anchor in its
  voronoi cell; full pack + two-Tanarara caution in §facts. New falls act
  badge → THINGS TO DO 18→19 (19 act / 12 lm). Three candidates researched &
  REJECTED as double-counts/misfits: Rende/Praiyawang (already in melolo's
  'Melolo & Rende' story), Praigoli (already in wanokaka's Pasola story),
  Watu Maladong (turns out Kodi Balaghar, next to bwanna); Mahaniwa/Pinupahar
  got a coord but sits 3.8 km from the wanggameti peak stack — deferred (§2).
  Labels: KOLAM JODOH 'below'; the new seed shifted the lewa polylabel to
  (375,265), ~4 px vertical clearance to the marker label (§9 v15). Verified:
  coast 0.70 px PASS, node --check 3/3, 4 consts JSON-parse (AREAS 44 /
  REGIONS 11 / AREA_ORDER 44), 44 × (shape+marker+pricing+1 region+order),
  verified:true = 0, full-map flat text sweep 0 overlaps, flat render
  refreshed + Lewa crop eyeballed clean. Browser lane down all session
  (SIGSEGV/GPU/V8-snapshot). index.html 344 KB (342,983 chars / 344,331
  UTF-8 bytes). Watchlist → §9 v15.
- 2026-07-11 · v16 — **Backlog §3: second region split — Wewewa out of The
  Northwest.** SBD now voronois 3 ways: new **Wewewa Highlands** region
  (`wewewa_plateau`, anchor (119.28,-9.54), iconic WAIMANGURA, vibe 'clove
  gardens, spring pools & the west's market town') takes wewewa + waimangura
  (both Wewewa-kecamatan ground, kecamatan-true-ish seam ≈ the plateau rim);
  The Northwest keeps town/mananga_aba/waikelo, vibe hands the market plateau
  to the new region ('…& the ferry quay'). 12 regions; REGION_ORDER, CSS
  mode-rules, region-zoom viewboxes all regenerate (tambolaka zoom pad 19.2 px
  still covers its sea-side leaders; membership re-checked numerically for all
  3 SBD cells). Label work (browser lane STILL down — SIGSEGV on every flag
  combo incl. --single-process/--no-zygote/--in-process-gpu; fontTools lane
  gated instead, now with glyf-INK vertical boxes): 'The Northwest' → the
  empty NW sea pocket, 'Wewewa Highlands' → plateau pocket after the 16-char
  name measured 94.3 px real (fallback est. 88) and missed the first pocket by
  0.5 px; final air ≥2.7 px real on every flank. Sweep upgrade caught a REAL
  v15 defect: the kolamjodoh falls badge box sat 4.3×2.9 px into KONDA
  MALOBA's label (ink ~2.7×1.3) — badge moved (0,-11)→(+9,-8), all sides
  ≥4.6 px now. gate_v16.py kept as the canonical real-metrics sweep (texts +
  badges + dots). Verified: coast 0.70 px PASS, node --check 3/3, 4 consts
  JSON-parse (REGIONS 12 / AREAS 44 / AREA_ORDER 44), 44 × (shape+marker+
  pricing+1 region+order), verified:true = 0, real-metrics sweep: 0 pairs
  under 1.5 px involving any v16-touched element (13 residual = pre-v16
  designed/ink-forgiven, itemised in §9 v16), flat render + NW & kolamjodoh
  crops eyeballed. index.html 345,660 bytes. Watchlist → §9 v16.

- 2026-07-11 · v17 — **Backlog §1: browser lane HEALED — full v10–v16
  verification queue CLEARED in a real browser.** Stale-zip lane (/tmp/chs.zip
  + /tmp/xdlib persist across sessions, nobody-owned but readable; playwright
  re-download works but 45 s cap kills extraction — recipe in §1 v17). Real
  Chrome + real Fraunces/Antonio/JBMono, viewport 1600×1000: overview × 4
  modes + ALL 12 region zooms, sweeping visible texts + activity badges +
  marker dots at SVG-px normalized gaps → **0 true overlaps** after one fix.
  The one REAL defect (in the browser, not just boxes): 'Wewewa Highlands'
  name top grazed RATENGGARO's caps 23.7×1.4 px — wewewa_plateau region nudge
  (-23,13)→(-23,17) (+4 px down), now 2.6 px air, WAIKABUBAK 5.7 px x-gap
  kept, town label 21 px above; crop render_check_v17_wewewa.png. gate_v16
  made PORTABLE: fonts relocated to build/fonts/ (antonio_400, fraunces_i300_
  o11 instanced from variable woff2, jbmono_400; graceful exit + recipe if
  missing) — census 15 under-bar = 13 known v16 residuals + 2 new-by-nudge
  both analyzed safe (§9 v17: no-descender ink corner; never-co-visible
  phantom). Verified: coast 0.70 px PASS, node --check 3/3, 4 consts
  JSON-parse (AREAS 44 / REGIONS 12 / AREA_ORDER 44), 44 markers (35 + 9
  bukit) / shapes / pricing / one-region-each, verified:true = 0. index.html
  345,660 bytes (touched only by the rebuild: one nudge). No new areas this
  run — the standing browser-verification debt was the pick.
