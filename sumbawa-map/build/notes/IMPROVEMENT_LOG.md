# Improvement log — PULAU Sumbawa

## 2026-07-07 · v1 (initial build)
- Sourced real boundaries: OSM relations ksb r13263884, sumbawa r13263883, dompu r13263885,
  bima r13263886, kota_bima r13263887 (full geometry via Overpass, shared-arc simplified,
  zero pairwise overlap; island total 15,040 km²; areas within ~4% of BPS references).
- 5 regions (the kabupaten/kota), 30 areas with full editorial + tiered pricing
  (verified:false everywhere — placeholder ranges from market knowledge, to be researched).
- Area polygons: Voronoi cells within real kabupaten borders.
- Decor: Tambora/Batulanteh/Sangeang Api volcanoes, Teluk Saleh + strait labels,
  Lombok/Komodo hint lands, trans-island road sketch, Moyo satellite label.
- Verified: JS syntax (node --check), slug consistency, no Bali leftovers/mojibake,
  overview render eyeballed (4 iterations of label placement fixes).

### Handy snippets
Extract+check JS:
    python3 - <<'PY'
    import re; h=open('index.html',encoding='utf-8').read()
    for i,s in enumerate(re.findall(r'<script>(.*?)</script>',h,re.S)):
        open(f'/sessions/relaxed-practical-turing/mnt/outputs/s{i}.js','w').write(s)
    PY
    node --check /sessions/relaxed-practical-turing/mnt/outputs/s0.js && node --check /sessions/relaxed-practical-turing/mnt/outputs/s1.js

Render overview PNG (run from sumbawa-map/): see build/notes/render_overview.py

## 2026-07-07 · run 2
- **Tambora elevation corrected 2,722 → 2,851 m** in area stats, volcano decor label
  (map_layout), and story ("blew a kilometre" → "nearly a kilometre and a half";
  4,300→2,851). Sources: Balai TN Tambora route guide via jelajahtambora.wordpress.com,
  manusialembah.com trek table (true peak 2.851 mdpl), detik.com travel. Caveat logged:
  gunungbagging.com headline still shows 2,722 m (old Bakosurtanal map) — went with the
  park's figure, which the majority of sources use.
- **Added area #31 `pancasila`** (region dompu, tier E, pricing null → Discover fallback).
  Editorial: transmigrant village named by the NTB governor mid-1980s for its ethnic mix
  (kompas.com, caritra.org); ~600 m, last village, NP registration post by the field,
  2–3 days via Pos 1–5 to the rim, ojek to forest line, Tambora coffee (manusialembah,
  gunungbagging). Marker (298.8, 168.0) = (-8.252, 117.809) triangulated from Calabai
  anchor -8.2178,117.7158 (ban.wikipedia) + documented ~1 h / ~11 km ESE road; est.
  accuracy ±3 px; shapely-verified inside dompu, 13 px clear of the bima border.
  AREA_ORDER (after calabai) + all six site count strings thirty → thirty-one.
- **render_overview.py** no longer hardcodes a dead session path; output via QA_OUT env
  (default /tmp/overview_qa.png).
- Fact-checks with no change needed: Benete story's Amman smelter claim is current
  (inaugurated 2024, first cathodes Mar 2025, still ramping — jakartaglobe.id,
  indonesiabusinesspost.com). Backlog add: verify Sape "Daily to Labuan Bajo & Waikelo"
  ferry stat next run.
- Verified: build OK ×2 (446 KB, 31 areas, sha 33de4a6687a6), node --check both script
  blocks, overview PNG eyeballed twice (first render caught the stale decor elevation),
  cloudflare zip regenerated (128 KB), JSON/py tails re-read intact.

## 2026-07-07 · run 3
- **Sape ferry stat corrected** "Daily to Labuan Bajo & Waikelo" → "Daily Labuan Bajo · 3×/wk Waikelo".
  Labuan Bajo leg confirmed daily (~09:00 WITA, ~7 h): kataomed.com jadwal-kapal, asdp.id/pelabuhan/pelabuhan-sape,
  reporta.id. Waikelo (Sumba) leg is NOT daily: 3×/week (Sape dep. Mon/Wed/Fri — lombokinsider.com, kataomed.com,
  sumba-information.com), and was suspended for Waikelo port works until reopening ~24 May 2026
  (kupang.tribunnews.com/pos-kupang 955284). Steady-state schedule used; weather cancellations common (log-only caveat).
- **Moyo nightly-rate stat corrected** "$190 – $340 (village to camp)" → "$20 – $1,800+ (village to Aman)".
  Old top end was ~5× too low. Amanwana open through 2026, from ~US$1,841/night all-inclusive, 5-night min
  (kayak.com Amanwana 373286, aman.com/resorts/amanwana, mrandmrssmith.com offers). Village low end: Labuan Aji
  homestays IDR 175k–500k ≈ $11–31, Davi Homestay Rp300–350k pp incl. meals; Traveloka "from USD 18.41"
  (kataomed.com penginapan, traveloka.com moyo-island, penginapan.net). Land-pricing spec untouched (verified:false).
- Backlog housekeeping: **Mata Jitu already covered** in moyo (story + Icon stat) — struck from add-areas list.
  **Batu Gong attempted, deferred**: severe name collision (Konawe/Sulawesi + North Sumatra beaches dominate sources)
  and conflicting placement ("13 km west of Sumbawa Besar" vs "Desa Labuhan Sumbawa"); Sumbawa-specific articles
  (ksmtour, jurnalflores) fetch empty via proxy. Needs COD-AB desa polygon or OSM node before adding — noted in backlog.
  New observation: "Teluk Saleh" water label clips under the Dompu coast at overview zoom — candidate small fix.
- Verified: build OK (446 KB, 31 areas, sha ec904c160472), node --check ×2, overview PNG re-rendered & eyeballed
  (regions/labels/volcanoes unchanged, Tambora 2,851 m intact), cloudflare zip regenerated same run (130,832 B),
  areas_content.json + log tails re-read intact. Sandbox note: shapely & cairosvg needed pip reinstall this session.

## 2026-07-07 · run 4
- **"Teluk Saleh" label fixed** (backlog item from run 3): a horizontal fit is impossible —
  shapely scan of open-water spans showed max ~68 units clean width vs ~85-unit label.
  Rotated 38° along the bay axis instead: (283,207) → (296,216, rotate 38), placement chosen
  by rotated-rectangle clearance search against real coast geometry (~10.5 units clear all
  sides vs overlap before). Engine passes arbitrary rotate through (build.py L254).
- **Added area #32 `sanggar`** (region bima, tier E, pricing null): the kingdom that survived
  Tambora 1815. Story verified: raja's eyewitness account via Lt. Owen Phillips on Raffles'
  relief mission (en.wikipedia 1815_eruption_of_Mount_Tambora, lrb.co.uk v37/n03 Thomas Jones);
  seat moved Boro → Kore, refuge at Bedi, last raja Abdullah Daeng Manggalai r. 1900–1926,
  house-museum opposite Masjid Al Munawar, survived because winds carried ejecta west
  (regional.kompas.com 2023/04/11 Tapak Tilas series, quoting adat-council chair Tajuddin Nur);
  Kore language nearly extinct (kambalidompumantoi.wordpress.com; id.wiki Sanggar,_Bima).
  Marker (403.2, 205.8) = klikresi.com desa-Kore point (-8.4099557, 118.2500573) via the
  transform; shapely-verified inside bima, 6.2 units off the dompu border. CAVEAT: point is
  likely the desa centroid (elev 321 m), maybe ~5 km inland of the bay-head kampung — logged
  a backlog item to refine when a settlement-level source is reachable (BMKG desa page renders
  without coords; Nominatim/Overpass still blocked; wikimapia/jadesta/sanggar.bimakab fetch empty).
  Label anchor flipped start→end after zoom render showed it ending ~4 units from DONGGO's
  label (same region, co-visible). AREA_ORDER after satonda; all 8 count strings 31→32.
- **MAINTENANCE.md transform formula corrected**: stray "·(-1)" inverted y (would place
  markers in the Flores Sea); verified correct form against Tambora volcano + pancasila marker.
- Env notes: web_fetch now provenance-gated — URLs must come from WebSearch results or prior
  fetches (search first, then fetch). /tmp not writable this session; QA JS extracts went to
  the outputs mount instead (stale /tmp files from a prior session can false-pass node --check).
- Verified: build OK ×2 (448 KB, 32 areas, final sha 1f239660fd42), node --check both blocks
  post-flip, overview PNG eyeballed (bay label clean, no regressions) + region-zoom marker QA,
  cloudflare zip regenerated 17:15 with index.html, all edited file tails re-read intact.

## 2026-07-07 · run 5
- **Added area #33 `moyo_hulu`** (region sumbawa, tier E, pricing null → Discover fallback):
  inland heritage pocket filling the central-Sumbawa gap — Ai Renung megalithic sarcophagi
  (Batu Tering) + Ai Beling "talking water" falls (Sempe). Facts verified: 5 sites / carved
  sarcophagi (squatting figures, masks, crocodile guardians = fertility & protection), sedeka
  orong rice ritual still held at sacred Site 2, 39 km from Sumbawa Besar with last 5 km rough
  4WD (pulausumbawanews.net 2023/11/12 situs-ai-renung + BRIN Naditira Widya 11(2) 2017,
  Retno Handini, ejournal.brin.go.id/nw/5704; amarmedia.co.id counts 8 sarcophagi across the
  5 sites — total left out of copy since per-site sums are ambiguous). Ai Beling: Dusun Kuang
  Amo, Desa Sempe, Kec. Moyo Hulu; name = "talking water", roar said to carry ~5 km, ~1–1.5 h
  trek from Sempe parking (kabarsumbawa.com 2023/01/03, thelangkahtravel.com,
  mandalika.pikiran-rakyat.com rute-ai-beling). No numeric age claimed for the sarcophagi
  ("prehistoric" only) — popular "ribuan tahun SM" claim looks journalistic; BRIN treats them
  as megalithic/ancestor-ritual media.
- Marker (220.7, 267.2) = SDN Batu Tering point (-8.6667, 117.4789) from the official
  Kemendikdasmen NPSN registry (referensi.data.kemendikdasmen.go.id/pendidikan/npsn/50203494)
  via the transform — village-level government anchor. Shapely-verified inside sumbawa,
  43.8 units clear of the region boundary; nearest marker sumbawa_besar 44.6 units,
  label-centre gaps ≥49 units (no collision). AREA_ORDER after tepal; all 8 site count
  strings thirty-two → thirty-three.
- Backlog: struck "Ai Beling falls" from add-areas (now covered in moyo_hulu). Semongkat,
  Plampang/Maci etc. remain.
- Verified: build OK (450 KB, 33 areas, sha 1bc4ef0be6c7), node --check both script blocks
  (fresh extracts to outputs mount), overview PNG re-rendered & eyeballed (coastline, region
  labels, Teluk Saleh rotation, volcanoes all clean), cloudflare zip regenerated 18:47
  (132,009 B), JSON/py tails re-read intact after every write.

## 2026-07-10 · run 6
- **Added area #34 `sili_maci`** (region sumbawa, tier E, pricing null → Discover fallback): the
  Tarano south-coast twin bays, Sili & Maci. Merges two backlog items — "Plampang/Maci" was misfiled:
  Maci is in Desa Tolo Oi, Kec. Tarano, NOT Plampang (sumbawatrans.com keindahan-pantai-maci, spells
  "Teloi"; id.wikipedia Tolo_Oi,_Tarano,_Sumbawa). Village facts: border desa with Dompu, farming
  (coffee/candlenut/cocoa/coconut), transmigration area, road access to "Seli Maci" + Panobu beaches
  (id.wiki; liputanntb.net desa-di-kecamatan-tarano 2025/08). Surf facts: Maci Point right-hander over
  coral-rock ledge, best higher tide, picks up plenty of swell, the fallback for Lakey camps when the
  Peak is small (thesurfatlas.com sumbawa-surfing; perfectwavetravel.com sumbawa-surf-guide); surf
  houses across the bay US$30–80/night — The Peak Surf House, Rock Pool Homestay (beach-on-map.com/maci).
  Caveats logged: sand-quality claims conflict (sumbawatrans "white/soft" vs beach-on-map "mediocre,
  sand+stones") → story avoids sand superlatives; 2015 pulausumbawanews "Bima + 1 h" access claim looks
  optimistic → not used; 2020 suarasemesta has both kades still asking for asphalt → no road-surface claim.
- Marker (413.0, 284.3) = beach point -8.737769, 118.291174 (beach-on-map.com/maci dedicated page) via
  the transform; shapely-verified inside sumbawa, 10.0 units clear of the dompu border (consistent with
  "border desa" sources), 0.15 units off the simplified coast (it is the beach itself); nearest
  same-region marker labuhan_jambu 57.2 units. Label "SILI & MACI" — & passes esc() (line 83) fine,
  confirmed as &amp; in SVG and in a marker-visible zoom render (clear of LABUHAN JAMBU / EMPANG).
  AREA_ORDER after labuhan_jambu; all 8 site count strings thirty-three → thirty-four.
- Backlog: struck "Plampang/Maci" and "Tarano coast" from add-areas (both covered by sili_maci).
- Verified: build OK (452 KB, 34 areas, sha c6ff3f5f8606), node --check both script blocks (fresh
  extracts to outputs mount), overview PNG re-rendered & eyeballed (coastline, 5 region labels,
  Teluk Saleh rotation, volcanoes clean — no regressions), region-zoom marker QA render, cloudflare
  zip regenerated 23:24 (132,521 B), JSON/py/md tails re-read intact after every write.

## 2026-07-10 · run 7
- **Satonda moved to the correct kabupaten: bima → dompu** (fact fix). All authoritative sources place
  the island in Desa Nangamiro, Kec. Pekat, Kab. Dompu: id.wikipedia Pulau_Satonda, en.wikipedia
  Satonda_Island, BPK NTB (ntb.bpk.go.id/kabupaten-dompu), PN-Dompu jurisdiction page, corongrakyat.co.id
  "Pulau Satonda Milik Dompu". The OSM bima relation (r13263884-6 era import) contained the island ring —
  outlier vs the government/encyclopedic consensus, so this is a deliberate single-ring correction, not a
  regeneration: the 9-vertex, 22.1 px² (≈4.7 km² ≈ its real 472 ha) ring was cut from bima's path and
  appended to dompu's in regions_700x500.json; total land union unchanged (70,006.6 px², Δ0.0, no overlap).
- Knock-on data kept honest: satonda.region='dompu' in areas_content.json; dompu viewbox_svg extended north
  (y 142.04→126.94, h 178.5→193.6 — island + SATONDA label now in frame; engine adds 15–60u zoom padding,
  verified in s0.js fitRegion, so no label clipping live); bima viewbox tightened west (x 281.35→288.5 —
  the island had been setting its bounds); area_km2 4208→4203 / 2273→2278; vertices 1070→1061 / 433→442.
- Voronoi side effects (eyeballed in 3 renders): satonda's cell = island + a 56.3 px² sliver of the
  Nangamiro tip (its boat jump-off; inner cells are estimates by design — optional island_cell flag noted
  in backlog if it ever bothers); tambora's cell absorbed the NW exclave corner it should always have had
  (that land is Kec. Tambora, Kab. Bima — previously shaded as satonda); bima zoom, dompu zoom and
  overview all clean, no other movement.
- Angel Reef research banked for the reef-marker backlog item: site is off Moyo's WEST coast near Amanwana,
  near-vertical wall to ~40 m (aman.com Amanwana dive pages, dive.site angel-reef-moyo-66M7,
  diveindonesia.com/highlights/angel-reef); dive.site publishes no coords in HTML (JS map) — "west coast"
  suffices for a decor arc/label. Satonda outer reef corroborated by its 1999 TWAL marine-park designation.
- Verified: build OK (452 KB, 34 areas, 5 regions, sha b35286237fbd), node --check both script blocks
  (fresh extracts), overview + dompu-zoom + bima-NW-zoom PNGs eyeballed, cloudflare zip regenerated this
  run, JSON/md tails re-read intact after every write. Sandbox note: shapely & cairosvg reinstall needed again.

## 2026-07-11 · run 8
- **Dive-site decor layer added** (backlog item, research banked run 7): new optional `dive_labels`
  list in map_layout.json, rendered by a 3-line build.py generator after satellite_label —
  reuses .satellite-label with inline font-size (default 4.6px), optional anchor/rotate/size.
- **First label: "◆ Angel Reef"** at (215, 158) anchor=end — off Moyo's WEST coast near Amanwana,
  per run-7 sources (aman.com Amanwana dive pages, dive.site angel-reef-moyo-66M7,
  diveindonesia.com/highlights/angel-reef; wall to ~40 m). No public coords exist (dive.site map
  is JS-only) so this is deliberate "west coast" decor placement, consistent with the existing
  moyo story mention of Angel Reef. Placement chosen programmatically: shapely confirms open water
  x 150→221 at y 158 (Moyo west coast x≈221–223, Medang bottom y≤146.1); label box sits ~3u above
  the PULAU MOYO zoom marker-label top (baseline 165), ~6u offshore, below the Medang→Satonda
  reef-arc start (208,150).
- **Satonda outer-reef label attempted in planning, BLOCKED by congestion** around the 22 px²
  island: SATONDA marker label owns (284.4, 127.4); island→mainland channel is only ~7.7u
  (y 136.1–143.8); water west at the same latitude is taken by the "Pulau Moyo" satellite label
  (228,141). Options for a future run: region-zoom-only visibility for dive labels, or accept a
  stacked "reef" line under SATONDA. Backlog updated accordingly.
- Verified: build OK (452 KB, 34 areas, sha 1547db573c42), node --check both script blocks (fresh
  extracts), overview PNG + Moyo-zoom marker-QA render (one-off cairosvg crop, viewBox 180 118 130 95,
  markers unhidden) both eyeballed — label clear of coast/labels/arc, coastline & 5 region labels &
  volcanoes & Teluk Saleh rotation unchanged. Cloudflare zip regenerated by build.py this run.
  JSON/py/md tails re-read intact after every write. Sandbox note: shapely & cairosvg reinstall again.

## 2026-07-11 · run 9
- **Added area #35 `lawata_amahami`** (region kota_bima, tier D, pricing null → Discover fallback):
  Kota Bima's sunset waterfront, splitting the city coverage per backlog ("Lawata/Amahami"). Kota Bima
  region grows 2→3 areas. Facts verified: Lawata a resort spot since 1961, name from "Lawang Ita"
  (Jawa-Bima mix, "your door" — the Ncuhi greeting to the wanderer Sang Bima), Japanese wartime cave +
  Dutch-era bridge on the headland (pariwisata.bimakota.go.id detail-berita/106 & /198,
  direktoripariwisata.id/unit/834 Kemenparekraf, dndsandyra.com); Amahami esplanade on reclaimed land —
  built 2016–18, contested since (PTUN Mataram 53/G/2018 via eprints2.undip.ac.id, detik.com d-7830719
  2025 fencing dispute, postkotantb.com 2025/11) → story says "reclaimed through the 2010s and still
  argued over", no sides taken; sunset food stalls + Sunday crowds (ranselhitam.com, kahaba.net,
  lombok.tribunnews.com/travel/94989); Masjid Terapung Amahami inaugurated 10 Apr 2018, built to the
  Nggusu Waru concept — eight virtues of a Mbojo leader (kominfotik.bimakota.go.id/2559,
  singgahkemasjid.blogspot.com 2019/06, kupi.com amahami-floating-mosque, indonesia.travel). Caveat:
  earlier draft's "five towers" claim from a search snippet was WRONG (that's a different mosque
  concept) — corrected to nggusu waru before shipping; also avoided claiming the literal octagon shape.
- Marker (512.3, 220.6) = Pantai Lawata official point (-8.4717, 118.7111) from Kemenparekraf's
  direktoripariwisata.id (gov source) via the transform; shapely-verified inside kota_bima, 0.22u off
  the simplified coast (it is the beach), 5.8u from the bima border. Label: full "LAWATA & AMAHAMI"
  at font 5.5px/0.22em would span ~74u > the 47u region viewbox → marker label shortened to "LAWATA"
  (panel name keeps the full pairing), anchor start, lx 515 ly 223.6 — zoom QA render (viewBox
  484 172 97 80, true font metrics, markers unhidden) shows it clear of KOLO / KOTA BIMA label /
  BIMA region label / WAWO. City marker is 4.6u away — dots render distinct with halos.
- AREA_ORDER after kota_bima; all 8 site count strings thirty-four → thirty-five.
- Verified: build OK ×2 (454 KB, 35 areas, final sha 39610455ec19), node --check both script blocks
  after FINAL build, overview PNG re-rendered & eyeballed (coastline, 5 region labels, Teluk Saleh
  rotation, volcanoes, Angel Reef label — no regressions), kota_bima zoom QA ×2 (caught the label
  overflow), cloudflare zip regenerated 00:51 with index.html, JSON/py/md tails re-read intact.
  Sandbox note: shapely & cairosvg reinstall needed again; regions_700x500.json paths parse with
  space-separated coords (not comma) — parser snippet matters for shapely checks.

## 2026-07-11 · run 10
- **Added area #36 `semongkat`** (region sumbawa, tier E, pricing null → Discover fallback): forest
  bathing pocket on the Batulanteh road — TWA Semongkat, 100.5 ha, BKSDA-managed (ksdae.kehutanan.go.id
  Gerakan-Menanam item 5620; UNSA e-journal 2131 "Analisis Potensi TWA Semongkat… Desa Kelungkung";
  lombokita.com; yourtrip.id ~450 m asl). Facts: 19 km / ±30 min from Sumbawa Besar (detik.com d-7355788
  2024; sumbawa.indonesia-tourism.com says 19.1 km); spring-fed river over grey boulders; old public pool
  filled through canals straight from the river, no pipes (indonesia-tourism.com/semongkat.html,
  andrigunanta.blogspot 2015 — blog also: Semongkat honey, minyak Sumbawa); berugas; protected elang
  bondol + koakiau, Ficus/kukin/kumis kucing flora; free entry, parking Rp 5–15k (detik). DROPPED claim:
  "Dutch-era pool" appears only in the 2015 blog — two targeted searches found no second source, so the
  story says "old public pool" with no dating. Desa-attribution conflict logged: school registry + UNSA
  journal + lombokita put Semongkat in Desa Kelungkung; detik & indonesia-tourism say Batudulang —
  story names only the road and neighbours (Batudulang, Tepal), no desa.
- Marker (183.2, 244.5) = SDN Semongkat (-8.5716, 117.3203), NPSN 50203213, alamat "Semongkat", Desa
  Kelungkung, Kec. Batulanteh (referensi.data.kemendikdasmen.go.id/pendidikan/npsn/50203213) via the
  transform; corroborated ~1 km by detik's embedded Street View point (-8.5739, 117.3139).
  Shapely-verified inside sumbawa, 27.3u off the region boundary; distances: sumbawa_besar 30.6,
  tepal 31.6, moyo_hulu 43.8. Label anchor start (lx 186.2, ly 247.0) — sumbawa-zoom QA render
  (viewBox 140 195 130 95, markers unhidden) clear of SUMBAWA BESAR / TEPAL / MOYO HULU.
  AREA_ORDER between moyo and tepal (road order); all 8 count strings → thirty-six/Thirty-six
  (2 lowercase + 6 capitalized: og_description, count_word_cap, folio_total, 3 mode taglines —
  first sed pass missed the capitalized 4; asserts caught it).
- Verified: build OK (455 KB, 36 areas, sha 8bc447857f76), node --check both script blocks (fresh
  extracts to outputs mount), overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation,
  volcanoes, Angel Reef — no regressions), zoom marker QA eyeballed, cloudflare zip regenerated 01:10
  (133,603 B), JSON/py/md tails re-read intact after every write. Sandbox notes: shapely & cairosvg
  reinstall again; shapely region checks must UNION the path's M-sub-rings (islands are separate rings,
  not holes) or containment false-negatives; one-off zoom renders need the render_overview.py-style
  inline stylesheet (page CSS vars don't apply in cairosvg).

## 2026-07-11 · run 11
- **Added area #37 `rakit`** (region sumbawa, tier E, pricing null → Discover fallback): Pulau Rakit,
  the ~10-km uninhabited island closing Saleh Bay's SE corner. Facts verified: 10 km length + Kab. Sumbawa
  (id.wikipedia Pulau_Rakit,_Nusa_Tenggara_Barat); uninhabited, white-sand, coral, mangrove, shorebirds
  incl. burung gosong (megapodes), locals cross to farm corn plots and graze buffalo, KPHL Ampang holds it
  as state forest, boat access from Tarano-coast villages incl. Labuhan Jambu (kphlampang.wordpress.com
  2016/09/02 identifikasi-potensi-wisata-gili-rakit, UNRAM PKL survey on the KPH's own blog); waters =
  TWP Pulau Lipan dan Pulau Rakit, 26,670.80 ha, Kepmen KP 105/2023, spanning Kec. Tarano + Plampang
  (kawanusa.ntbprov.go.id/pages/twp-pulau-lipan-dan-pulau-rakit; desa-teluksantong.sumbawakab.go.id 2024
  sosialisasi; samawarea.com 2018 candidacy). Saleh Bay whale-shark context (≥99 individuals, 2nd-largest
  documented aggregation in Indonesia — antaranews via KKP kick-off coverage) kept to one clause; the
  encounter itself stays labuhan_jambu's story. DROPPED source: sumbawatrans.com "Gili Rakit" article
  claims the island is a MAN-MADE FLOATING RAFT platform — AI-slop etymology from rakit="raft",
  contradicts id.wiki/KPHL/geometry; site already flagged run 6 for conflicting claims. Dropped the KPHL
  article's "megapode endemic to NTB" line too (Megapodius reinwardt ranges Wallacea–Australia).
- Marker placed WITHOUT external coords: the island's 74-vertex ring already exists in the sumbawa path
  of regions_700x500.json — ring centroid (340.0,263.5) ↔ inverse transform (-8.651, 117.983), longest
  chord 22.8 px ≈ 10.6 km ✓ matches the sourced "10 km" (the Liang/Ngali pair sits far NW at x≈263–282,
  so identification is unambiguous). Dot at north-lobe polylabel (340.9, 261.2), 1.8u inside the ring;
  label "RAKIT" anchor middle (340.0, 251.0) over open bay water above the island. First placement
  (island-wide polylabel 343.4,268.7) collided with LABUHAN JAMBU's label band y≈268.5–274 — caught in
  zoom QA, moved north (gaps now: 8u to RAKIT label, 5.3u to LJ text top, 24u to LJ dot). LJ/EMPANG/
  SILI & MACI placements untouched. AREA_ORDER after labuhan_jambu; all 8 count strings → thirty-seven.
- QA-render gotcha logged: cairosvg ignores paint-order, so the .map-marker-label cream halo paints OVER
  the dark fill — labels over water vanish (cream-on-cream) while labels over land read white. First zoom
  render "lost" RAKIT this way. For marker QA, style labels with fill only (no stroke); the live engine
  uses paint-order:stroke and is unaffected.
- Verified: build OK ×2 (457 KB, 37 areas, final sha 310d2c2dc682), node --check both script blocks from
  the FINAL build, overview PNG ×2 eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes,
  Angel Reef — no regressions; markers hidden at overview so the nudge is zoom-only), SE-bay zoom QA ×3
  (caught halo gotcha, then the LJ collision, then clean), cloudflare zip regenerated 01:45 with final
  index.html (134,076 B), JSON/py/md tails re-read intact after every write.

## 2026-07-11 · run 12
- **Added area #38 `kalaki`** (region bima, tier D, pricing null → Discover fallback): Pantai Kalaki,
  Kabupaten Bima's family beach at Teluk Bima's SE corner — covers the "Panda beach" backlog item
  (Kalaki IS the beach of Desa Panda, Kec. Palibelo). Facts verified: location, ±10 min from Kota Bima /
  ±5 from Sultan Muhammad Salahuddin airport, calm swimmable water, Rumah Adat Bima replicas in the taman
  wisata, free entry + parking Rp 2k/5k + warungs 08.00–17.00 WITA (detik.com bali/nusra d-6994074);
  Desa Panda is a Kemenparekraf-VERIFIED desa wisata, kategori Berkembang, whose official jadesta profile
  lists pacuan kuda among its attractions and morning-low-tide racehorse training on the beach itself
  (ntb.jadesta.com/desa/panda_1 — story's "racehorses train on the wet flats" comes from there);
  gentle-shelving seabed + brown sand (yourtrip.id/pantai-kalaki). Sand-colour conflict (fajarmediabima
  "white" vs yourtrip "brown") → story avoids sand claims, per run-6 practice. Jadesta's Google-Maps link
  is a Jakarta default coordinate — ignored as a coord source.
- Marker (510.3, 230.7) = SDN Panda (-8.5142, 118.7026), NPSN 50203914, alamat Jalan Sultan Muhammad
  Salahuddin, Desa Panda (referensi.data.kemendikdasmen.go.id/pendidikan/npsn/50203914) via the transform —
  third use of the school-registry anchor pattern. Shapely: inside bima, 4.94u south of the kota_bima
  border (Panda borders the city ✓ consistent), 1.34u off the simplified coast (shore-road point);
  nearest bima-region markers wawo 33.6u, donggo 35.5u. Label: first placement anchor=start FAILED zoom
  QA — "KALAKI" text ended ~2u short of wawo's dot and read as one unit → flipped anchor=end
  (lx 507.3, ly 233.2), label sits over the bay-head, clear all sides in QA2. AREA_ORDER
  kolo→kalaki→donggo (clockwise around Teluk Bima); all 8 count strings thirty-seven → thirty-eight.
- QA-render gotcha logged (adds to run-11's halo note): an abbreviated inline stylesheet in a one-off
  zoom render left .highlands-edge unstyled → SVG default BLACK FILL painted the Donggo highlands as a
  huge dark octagon. Not a map bug — canonical render_overview.py output was clean. One-off zoom QA
  stylesheets must style or hide EVERY decor class present in the crop.
- Verified: build OK ×2 (459 KB, 38 areas, final sha 3e98ce3ca5b7), node --check both script blocks from
  the FINAL build, overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes,
  Angel Reef — no regressions), bima zoom QA ×2 (caught the wawo-dot collision), cloudflare zip
  regenerated by the final build, JSON/md tails re-read intact after every write. Sandbox note: shapely &
  cairosvg pip reinstall needed again this session.

## 2026-07-11 · run 13
- **Added area #39 `rhee_buer`** (region sumbawa, tier E, pricing null → Discover fallback): the NW
  ferry-approach coast, covering the "Rhee/Buer coast" backlog item. Two hooks, both current + official:
  (1) Pantai Gelora, Desa Rhee Loka, Kec. Rhee — Kemenpar-listed, Dinas-verified attraction on Jl. Lintas
  Sumbawa Tano, operating since 2020 (sisparnas.com/dtw_32289; its Google-Maps link is the Jakarta-default
  coord trap again — ignored, run-12 precedent); Disparpora head Dedy Heriwibowo pushing Gelora + west coast
  as kawasan strategis pariwisata maritim nasional, framing "Mandalika west, Labuan Bajo east, Sumbawa gets
  leapt over" (suarantb.com 2024/09/17; ekbisntb.com 2024/11/12 "hub destinasi wilayah barat"; UMMAT thesis
  repository.ummat.ac.id/8543 confirms Desa Rhee Loka attribution). (2) Pulau Kaung, Kec. Buer — Kampung
  Perikanan Budidaya, komoditas siput mutiara, Kepmen KP 16/2022 (kabarsumbawa.com 2022/12/08 quoting Kadis
  DKP Rahmat Hidayat; kanalaspirasi.com 2022/04); official DKP Sumbawa 2026/04/01: surveyed as KNMP Penyangga
  because it's the desa nearest Pulau Bungin (already KNMP/Kalaju), would become nelayan "landing base"
  supplying Bungin; 840 m² plot measured, KKP Tahap-III survey pending (dislutkan.sumbawakab.go.id berita).
  Story says "bidding to be" — survey stage, not settled. DROPPED: Pulau Kaung boat-building (sources are
  about Labuhan Jambu's bego boats), Bajo-settlement claim (blogspot-only), Gelora facility minutiae
  (sisparnas field mapping is visibly jumbled), Pantai Mutiara "78 km from Sumbawa city" (kompasiana,
  implausible vs geometry ~35 km).
- Marker: desa point for Rhee Loka -8.432358, 117.234152 (kodewilayah.id 52.04.21 / wiki infobox; alt source
  -8.4374,117.2195 agrees within 3.6u) → transform (162.8, 211.2) sat 5.4u inland (centroid), so dot
  projected to shore = (166.1, 207.7), 0.62u inside coast (beach-point precedent, runs 6/12). Shapely:
  inside sumbawa, nearest markers semongkat 39u / sumbawa_besar 46u / bungin 58u. Label: full "RHEE & BUER"
  (~47u) doesn't fit the water notch — coast band-scan showed land at x152-176/y198-204 margins — shortened
  marker label to "RHEE" anchor=middle (166.1, 202.4) over open water (run-9 LAWATA precedent; panel
  name/eyebrow keep "Rhee & Buer"). AREA_ORDER alas→bungin→rhee_buer→sumbawa_besar; all 8 count strings
  thirty-eight → thirty-nine (2 lower + 6 capitalized).
- Verified: build OK (461 KB, 39 areas, sha cc7f9d0d96ae), node --check both script blocks (fresh extracts
  to outputs mount), overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes,
  Angel Reef — no regressions; markers hidden at overview), NW-coast zoom QA (viewBox 95 175 135 95,
  markers unhidden, fill-only labels per run-11 gotcha, full decor stylesheet per run-12 gotcha) — RHEE
  clear of BUNGIN/ALAS/SEMONGKAT/SUMBAWA BESAR, dot on shore. Cloudflare zip regenerated by build.py this
  run (05:29, 135,059 B). JSON/py/md tails re-read intact after every write. Sandbox: shapely & cairosvg
  reinstall needed again.

## 2026-07-11 · run 14
- **Sape ferry stat updated** "Daily Labuan Bajo · 3×/wk Waikelo" → "… 2×/wk Waikelo": the Waikelo
  leg RESUMED 24 May 2026 (run-3 caveat resolved — suspended since 19 Nov 2023 dermaga damage) but at a
  reduced two-crossings-per-week schedule, not the old 3×/wk. Sources: rakyatntt.id 2026/05/24 reopening
  report (KMP Cakalang perdana, GM ASDP Sape Suryanto Purnomo) + companion headline "Jadwal KMP Cakalang
  Waikelo-Sape Resmi Dibuka Dua Kali Seminggu"; sbdkab.go.id 2026/06/09 official bupati inauguration
  notice; kupang.tribunnews.com 955284 (earlier April-2026 plan). kataomed schedule page now fetches
  empty (JS) — not used. Caveat: schedule weather-dependent, frequency may grow; re-check next quarter.
- **Benete/Amman smelter re-verified, no copy change**: story claims only the smelter's existence +
  payroll effect — still accurate. Context banked: smelter halted late 2025, resumed operations Jan 2026,
  Q1-2026 cathode 27,670 t (≈50% run rate), full operation targeted 2H 2026, concentrate export quota
  deliberately under-used for ramp-up (jawapos.com 2605010287, liputan6.com 6326840, tambang.co.id Q1
  net-profit US$163M, ogindonesia.com 2026/04, mediaenergi.co.id 1203448, bloombergtechnoz.com 108009).
- **Story-length audit** (backlog "trim > ~110 words"): all 39 stories ≤108 words (top: sanggar 108,
  moyo_hulu 107, rhee_buer 106) — no trims needed; backlog line updated (panel mobile QA itself still open).
- Verified: build OK (461 KB, 39 areas, sha 501ba5b1e58f), node --check both script blocks (fresh
  extracts to outputs mount), generated html grep 2×/wk present / 3×/wk gone, overview PNG eyeballed
  (coastline, 5 region labels, Teluk Saleh rotation, volcanoes, Angel Reef — no regressions), cloudflare
  zip regenerated 05:56 (135,058 B), JSON/md tails re-read intact. Sandbox: shapely & cairosvg reinstall again.

## 2026-07-11 · run 15
- **Taliwang story corrected — ayam Taliwang origin** (v1-era claim "origin of ayam bakar Taliwang"
  was the common misconception): the dish was born in Karang Taliwang, Cakranegara, MATARAM (Lombok),
  among descendants of envoys/cooks Taliwang town sent to Lombok during the Selaparang–Karangasem war;
  commercialized in Cakranegara/Mataram 1960s–70s (warung lineage: Nini Manawiyah → H. Moerad 1967 →
  H. Abdul Hamid warung tenda ~1975). Sources: kebudayaan.kemdikbud.go.id/bpnbbali
  sejarah-dan-perkembangan-kuliner-ayam-taliwang (BPNB official history), kikomunal-indonesia.dgip.go.id
  origin/31476, rri.co.id 820810, tribratanews.polri.go.id 62052. en.wikipedia Ayam_Taliwang is
  self-contradictory (infobox "Taliwang" vs body "named after Karang Taliwang in Mataram") — Indonesian
  official sources preferred. Story now: "namesake of ayam Taliwang — though the chilli-split chicken
  was actually born in Karang Taliwang, the Mataram kampung settled by envoys and cooks this town sent
  across to Lombok." Vibe "The town that named a chicken." kept — now literally accurate. 70 words.
- **Same story: "surf coast twenty minutes south" → "half an hour south"**: marker geometry gives
  taliwang→jelenga 14.5 km straight-line (→maluk 20.2 km); with road factor ~1.4 the nearest surf is
  ~20 km by road, so twenty minutes was optimistic. Geometry-based softening, no external source needed.
- Verified: build OK (461 KB, 39 areas, sha 9e9386300b8b), node --check both script blocks (fresh
  extracts to outputs mount), html grep old-claim-gone/new-claim-present, overview PNG eyeballed
  (coastline, 5 region labels, Teluk Saleh rotation, volcanoes, Angel Reef — no regressions),
  cloudflare zip regenerated 06:15 (135,100 B), JSON/md tails re-read intact after every write.
  Sandbox: shapely & cairosvg reinstall needed again.

## 2026-07-11 · run 16
- **Added area #40 `wane`** (region bima, tier E, pricing null → Discover fallback): Pantai Wane,
  Dusun Wane, Desa Tolotangga, Kec. Monta — fills the empty south-Bima Indian Ocean coast (nearest
  markers were 66.8u+ away). Facts verified: 8 km rough narrow road from the desa induk through trees
  and alang-alang; white sand; entry per vehicle Rp 10k motor / Rp 20k car; seafood warungs (lobster,
  shrimp, crab); gazebos + toilets built swadaya, run antarwarga on bagi-hasil; 2015-era crime
  (pencurian/pemalakan/pembegalan) then pungli posts, community turnaround since 2025; steward
  Juliansyah Dermawan's tally since Lebaran 2025: ~18k motorbikes, 6.9k cars, ~512k local visitors +
  10 foreign, weekends ~3,000 (detik.com bali/wisata d-7943459, 1 Jun 2025 — figure attributed to his
  count in the story, not stated as objective; internal caveat: 512k in ~2 months vs 3k weekend peaks
  reads high). Surfing + dolphins by fishing boat ±30 min + bring-your-own-board (ntb.idntimes.com
  liburan-ke-pantai-wane); neighbour coves Soro/Sarae Mee/Woro ±15 min (detik quote); no hotels, fishing
  village, "pleasant white sand, strong waves, popular local family spot" + Sarae Mee to the west
  corroborated (beach-on-map.com/wane). Jadesta desa-wisata profile exists (jadesta.kemenpar.go.id/desa/
  pantai_wane). DROPPED: turtle-nesting assumption (searched, no sources); break-type/surf-quality
  claims (no reputable surf-guide coverage found — story says only that surfers bring boards).
- Marker (500.3, 301.0) = beach point -8.807789, 118.660224 (beach-on-map dedicated page, run-6 Maci
  precedent; cross-checks: its "41 km west to Maci" matches our maci marker to <1 km, "Sarae Mee west"
  matches detik). Shapely: inside bima, 0.05u off the simplified coast (it is the beach), dompu border
  37.6u; nearest marker lakey 66.8u (cross-region). Label "WANE" anchor=middle BELOW the dot over the
  ocean (lx 500.3, ly 310.0 — sili_maci precedent); open-water band scan clear from y≥307; fits bima
  viewbox (y max 319.8). AREA_ORDER after sape; all 8 count strings thirty-nine → forty (2 lower +
  6 capitalized; html shows 5× "Forty places" + lowercase uses).
- Build bug caught: first AREA_ORDER patch used adjacent Python string literals ('"sape""wane",' →
  "sapewane") — build.py's slug assert FAILED LOUDLY as designed; fixed to '"sape","wane",'.
- Verified: build OK (462 KB, 40 areas, sha afa54013d159), node --check both script blocks (fresh
  extracts to outputs mount), overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation,
  volcanoes, Angel Reef — no regressions; markers hidden at overview), SE-Bima zoom QA (viewBox
  440 225 150 100, markers unhidden, fill-only labels per run-11 gotcha, full decor stylesheet per
  run-12 gotcha) — WANE dot on shoreline, label clear over ocean, KALAKI/WAWO/LAKEY far. Cloudflare
  zip regenerated 10:16 (135,606 B). JSON/py/md tails re-read intact after every write. Sandbox:
  shapely & cairosvg pip reinstall needed again.

## 2026-07-11 · run 17
- **Surf-coast land pricing corrected against real 2026 asks — lakey, maluk, sekongkang re-tiered A→B**
  (first pass at the long-untouched "verify pricing" backlog item). The tier-A beach band floor
  ($9,000–9,600/are ≈ $90/m²) exceeded EVERY ask found, including the largest premium oceanfront
  parcels, so tier A was wrong for all three. Evidence: Lakey/Hu'u beachfront 4,336 m² between
  Nengas & Periscopes, freehold, IDR 65 jt/are ≈ $3,960/are (luxindoproperty.com FHL455); Periscopes-
  front 80 are, SHM, 57 m frontage, IDR 70 jt/are ≈ $4,350/are, total 5.6 B (giliproperties.com
  GP0309); Sekongkang oceanfront 94,310 m² @ $72/m² = $7,200/are and ocean-view 2,500–3,167 m² @
  $42/m² (sumbawaproperty.com, local KSB agency, 2026 site). New bands: lakey B f1.1→1.0 (beach
  $3,800–14,000 — contains both asks near the floor, headroom for small front-row plots), maluk B
  f1.1 (beach $4,200–16,000), sekongkang B f1.2 (beach $4,500–17,000 — bulk-oceanfront ask mid-band).
  Ordering stays sekongkang > maluk > lakey ≈ jelenga (all B now — coherent, same KSB/Lakey surf market).
- Cross-checks with NO change needed: kertasari (C f0.9, beach $1,400–5,800) contains the observed
  asks — 28-ha beachfront tourism zone @ $25–30/m² (sumbawaproperty.com) and Tuananga-near-Kertasari
  8,000 m² @ IDR 40 jt/are (luxindoproperty.com FHL514); jelenga (B f1.0) consistent by market position.
  Villa Price stats for the three areas ($100k–$350k ranges) sit inside tier-B villa bands — unchanged.
  Side benefit: tier-B nightly rates (1br $35–84 across the three) match the actual surf-lodge market
  better than tier A's $61–132.
- **verified stays false everywhere** — deliberately NOT flipped: evidence is asking prices, mostly on
  bulk parcels (0.4–9.4 ha), not closed transactions, and covers only the land segment (not rental/villa).
  The "✓ Verified · Research data" badge would overclaim. No build.py change needed this run.
- Housekeeping: areas_content.json re-dumped via json.dumps indent=2 (50,452 → 50,827 B — cosmetic
  array re-wrapping only, content-identical apart from the three tier/factor fields).
- Verified: build OK (462 KB, 40 areas, sha bb8a39ca3b92), node --check both script blocks (fresh
  extracts to outputs mount), PRICING const spot-checked in generated html (tiers/bands/verified as
  intended), overview PNG re-rendered & eyeballed (coastline, 5 region labels, Teluk Saleh rotation,
  volcanoes, Angel Reef — no regressions; tier change invisible at overview as expected), cloudflare
  zip regenerated 10:46 (135,593 B), JSON/md tails re-read intact after every write. Sandbox: shapely
  & cairosvg pip reinstall needed again.

## 2026-07-11 · run 18
- **Added area #41 `medang`** (region sumbawa, tier E, pricing null → Discover fallback): Pulau Medang,
  the flat Bajo–Bugis island 8 km west of Moyo in the Flores Sea — the last DRAWN-but-unnamed inhabited
  island on the map. Facts verified: two desa, Bajo Medang (8.65 km²) & Bugis Medang (19.0 km²), Kec.
  Labuan Badas, avg elevation ~10 m ("cukup datar"), seaweed/grouper/lobster culture + sampan fishing,
  access via Pelabuhan Alas 1–1.5 h by chartered perahu/kapal cepat Rp 500k–1jt PP (detik.com bali/wisata
  d-8154064, 10 Oct 2025; en.wikipedia Medang ~28 km², ~3,000 pop 2022); Bajo majority who "depend on
  fishing", flush vs lean seasons, 493 households in the desa (UNRAM Sosiologi, RESIPROKAL 6(1) 2024 via
  researchgate 382509298); **lighthouse DSI 4210, built 1970, flashing white sector light, 18 Nm range**
  (disnavbenoa.id official SBNP page — position 8°8'0.74"S 117°23'15.76"E lands at (199.1,139.6), inside
  the ring ✓); **PLN 12-jam (18.00–06.00 WITA) → 24-jam listrik Aug 2022** via 314 kWp PLTS + 550 kWh
  battery hybrid with the island PLTD, 720 PLN customers, shopkeeper daytime-genset anecdote (PLN release
  via manado.antaranews.com 210113 + ntbsatu.com headline; PLN's own lede "2.574 keluarga / 4,35 km²"
  is internally inconsistent with its "720 pelanggan" and the island's size — those figures NOT used);
  Dermaga Bugis Medang, Rp 10.9 B, finished Feb 2020 (pulausumbawanews.net 2020/03/17 — banked, not in
  copy). DROPPED: "two islands Medang Besar/Kecil" (en.wiki claim; geometry + detik treat it as one
  island — story says "one small island" only implicitly via "the island"); Bugis "trading heritage"
  (only AI-aggregator sourced); population number (en.wiki ~3,000 in 2022 vs detik ~2,097 — conflict,
  omitted); name etymology (detik marks it legend — omitted).
- Marker: run-11 rakit pattern, no external coords needed — the 27-vertex, 49.4 px² (≈10.5 km² at the
  satonda px²→km² scale; sources say ~28 km² for the two desa — simplified ring is smaller, logged, not
  user-visible) Medang ring already exists in the sumbawa path; centroid (198.2,142.2) ↔ inverse
  transform (-8.144, 117.384) ✓ matches real Medang; disnav lighthouse coord falls inside ✓ identification
  double-anchored. Dot at shapely polylabel (199.5,140.9), 1.87u inside; label "MEDANG" anchor=end
  (186.9,143.9) over open water west, 2u off the west tip — zoom QA (viewBox 150 118 120 80, markers
  unhidden, fill-only labels per run-11 gotcha, full decor stylesheet per run-12 gotcha) clear of
  "Pulau Moyo" satellite label (starts ~206), Angel Reef, PULAU MOYO/CALABAI marker labels. Voronoi cell
  measured from generated html: 50.4 px² = island + 1.0 px² sliver of Moyo's NW tip (0.1% of Moyo —
  50× smaller than the accepted satonda sliver, run 7; island_cell flag stays on backlog). Pre-existing
  non-regression noted: the italic "Pulau Moyo" satellite label (228,141, anchor middle) has always
  kissed Medang's east tip; left as is (v1 decor, 4-iteration placement).
- AREA_ORDER moyo→medang→semongkat; all 8 site count strings forty → forty-one (verified in html:
  6 capitalized + 2 lowercase, 0 stray "forty"). Sumbawa viewbox untouched — island top y 138.5 vs
  viewbox top 138.46 ✓ in frame; label baseline 143.9 in frame.
- Verified: build OK (464 KB, 41 areas, 17 satellite islands, sha c6b7383dc324), node --check both
  script blocks (fresh extracts to outputs mount), overview PNG eyeballed (coastline, 5 region labels,
  Teluk Saleh rotation, volcanoes, Angel Reef — no regressions; Medang correctly unlabeled at overview),
  NW zoom QA eyeballed, no mojibake, cloudflare zip regenerated 11:19 (136,097 B), JSON/py/md tails
  re-read intact after every write. Sandbox: shapely & cairosvg pip reinstall needed again.

## 2026-07-11 · run 19
- **island_cell generator flag shipped** (backlog item; sliver notes from runs 7/18): areas whose
  marker sits on a satellite island now own whole rings only — their home ring plus any ring ≥95%
  inside their all-seed Voronoi cell; the region remainder is re-partitioned among non-flagged seeds.
  Flagged all five pure-island areas in areas_content.json: satonda, medang, rakit, moyo, sangeang.
  Measured fixes (px², before→after): satonda 78.4→22.1 (56.3 Nangamiro-tip mainland sliver gone,
  run-7 note), medang 50.4→49.4 (Moyo NW-tip nibble gone, run-18 note), rakit 558.2→116.5 (351 of
  Ampang-peninsula mainland released; keeps the 9.7 Lipan islet — its TWP partner island), moyo
  1667.6→1551.7 (46.5 mainland + partial slices of the 154.1/110.2 Saleh-Bay islets released; keeps
  its 14.4 south islet), sangeang 794.5→722.4 (its 59% slice of 121.8 px² Gili Banta released — Banta
  now shades wholly with sape, whose boats serve it). Saleh-Bay islets no longer split 2–3 ways.
- Guards (a false positive found in planning forced them): bima's mainland is TWO disconnected chunks
  (kota_bima splits it), so sanggar's seed sits on a "non-main" ring — auto-detection would misfire.
  Flag is explicit JSON only; build.py asserts home ring < 0.5× largest ring, kept rings pairwise
  disjoint (union-area check), and ≥1 non-flagged member per region. Regions without flags take the
  identical single-pass code path as before (ksb, kota_bima unchanged).
- Verified: build OK (464 KB, 41 areas, sha b665f8dd0bd0, no leftover warnings), node --check both
  script blocks (fresh extracts to outputs mount), generated-html cell audit — all five cells match
  their expected ring unions to <0.1 px², per-region leftover ≤0.17 / overshoot ≤0.03 px²; overview
  PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes, Angel Reef — no
  regressions; cells invisible at overview as expected); full-island per-area-colour cell render
  eyeballed (islands single-colour, no black holes). QA-render gotcha logged: cairosvg silently
  paints hsl() fills BLACK — use hex. Cloudflare zip regenerated 11:49 (135,932 B). JSON/py/md tails
  re-read intact after every write. Sandbox: shapely & cairosvg pip reinstall needed again.

## 2026-07-11 · run 20
- **"◆ Satonda reef" dive label shipped** (backlog item blocked since run 8): placed at (284.4, 119.5)
  anchor=middle size 4.6 in map_layout.json dive_labels — STACKED ABOVE the SATONDA marker label rather
  than beside the island, which run 8 correctly found impossible (channel ~7.7u, "Pulau Moyo" label west).
  Data-only change; no build.py or engine edits. Reef facts already banked runs 7–8 (TWAL marine
  recreation park since 1999; outer fringing reef corroborated) — label text makes no new claims.
- Placement verified programmatically before committing: shapely box scan vs all-region land union
  (≥9.1u clear at y≤121), Flores Sea water-label box 26u above, Medang→Satonda reef arc clear,
  est. 2.4–2.8u gap to SATONDA text-box top (confirmed visually in zoom render). Key engine fact
  established from generated s0.js: fitRegion pad = max(15, min(60, minDim*0.35)) → dompu minDim
  193.6 ⇒ pad 60u, so the label (7.4u above dompu's stored viewbox top 126.94) is comfortably in
  frame at region zoom — no viewbox_svg change needed.
- Observation logged (pre-existing, NOT a regression, left alone): at dompu zoom the 22 px² island is
  almost entirely covered by its own marker dot+ring (island barely pokes out at the dot's NW edge);
  live engine renders the same geometry. If it ever bothers: smaller dot r for island_cell areas.
- Verified: build OK (464 KB, 41 areas, 17 satellite islands, sha 85a0cc4e9307), node --check both
  script blocks (fresh extracts to outputs mount), label element grep-confirmed in html (no mojibake),
  overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes, Angel Reef —
  no regressions; new label floats NW of the island speck, reads as an offshore dive callout),
  Satonda zoom-crop QA render + overview 2× crop both eyeballed (stack order: dive label / SATONDA /
  dot, gaps clean), cloudflare zip regenerated 12:27 (135,959 B), JSON/md tails re-read intact after
  every write. Sandbox: shapely & cairosvg pip reinstall needed again; one-off zoom crops must match
  the svg tag with class="bali-map map-mode-overview" (no closing quote after bali-map in the regex).

## 2026-07-11 · run 21
- **Wera story enriched with Pulau Ular** (fact-checked addition, 47→92 words): the ~800 m² rock
  islet off Desa Pai, Kec. Wera — two frangipani (jendemawa) trees, banded sea kraits (Laticauda
  colubrina, "erabu"), venomous but placid with visitors; legend = crew of a Flores warship cursed
  by the Raja of Bima, the trees its masts. Sources: detik.com bali/wisata d-7595767 (Oct 2024,
  fetched full text — also has oi caba tidal spring, Rp 50k/15-min crossing, Terminal Tawali route),
  corroborated ntb.idntimes.com (ribuan ular jinak), koranntb.com 2025/06/21, lombok.tribunnews.com
  2025/05/27, 1001indonesia.net. Copy hedges: "800-odd square metres", "by local telling" for the
  legend; DROPPED the "venom stronger than a king cobra" journalistic superlative and snakes-return-
  home myth (kept story tight). Stats untouched (4 already, shipwright identity leads).
- **"Pulau Moyo" satellite label nudged off Medang** (run-18 observation resolved): x 228→233 in
  map_layout.json. Font is 7px italic +0.05em → half-width ~18–22u, so old left end ~206–210 kissed
  Medang's east tip (ring x_max 207.7); new left end ~211+ gives ~3u of clear water, right end ~255
  stays over open water N of Moyo (island top y 142.2 vs baseline 141), 26u short of Satonda's area.
  Verified in zoom crop (viewBox 170 110 130 70) + canonical overview: gap visible, no new collisions
  (MEDANG marker label anchors end/west; Satonda reef & Angel Reef labels unaffected).
- Verified: build OK (464 KB, 41 areas, 17 satellite islands, sha 804e6ff65878), node --check both
  script blocks (fresh extracts to outputs mount), html grep (x="233" present, Pulau Ular ×1, no
  mojibake), overview PNG eyeballed (coastline, 5 region labels, Teluk Saleh rotation, volcanoes,
  Angel Reef + Satonda reef — no regressions), cloudflare zip regenerated this run, JSON/md tails
  re-read intact after every write. Sandbox: shapely & cairosvg pip reinstall needed again.

## 2026-07-11 · run 22
- **Poto Tano ferry duration corrected** story "about ninety minutes from Kayangan" → "an hour and a
  half to two from Kayangan"; stat "± 90 min from Lombok, 24 hours" → "1.5 – 2 h from Lombok, 24 hours".
  Current sources agree on 1.5–2 h (pantaipedia.com/pelabuhan-kayangan "rata-rata 2 jam", reviews 1.5–2 h;
  astraotoshop.com pelabuhan articles "1,5 hingga 2 jam"). 24-jam operation re-confirmed (pantaipedia,
  astraotoshop; departures every ~30–60 min). asdp.id fetches empty (JS) — not used. medang's "hour to
  ninety minutes" charter stat is a different, run-18-verified claim — untouched.
- **Kenawa facts corrected + enriched**: "fifteen-hectare islet" → "A dozen hectares" — official size is
  11.83 ha per the KKP 2014 conservation-area profile (id.wikipedia Pulau_Kenawa citing Dermawan/Lubis/
  Suraji 2014 p.350; travel articles' "15 ha" was the source of the v1 figure). Story now names the
  conservation status: "Kenawa is one of the eight islets of the Gili Balu marine park"; stat Status
  "Undeveloped — keep it that way" → "Gili Balu marine park — undeveloped". TWP Gugusan Gili Balu':
  8 islands (Belang, Kenawa, Paserang, Namo, Kambing, Kalong, Ular, Mandil), Kepmen KP 74/2021,
  5,846.67 ha total / 608.69 ha core zone (mongabay.co.id 2024/01/27, kawanusa.ntbprov.go.id
  profil-kawasan gili-balu, kkji.kp3k.kkp.go.id basisdata 1/114). Kenawa story 71 words. No pricing
  fields touched (kenawa has none; poto_tano spec untouched).
- Verified: build OK (464 KB, 41 areas, 17 satellite islands, sha 3f86d711d01d), node --check both
  script blocks (fresh extracts to outputs mount), html grep old-claims-gone/new-claims-present
  ("Gili Balu marine park" ×2 = story+stat), overview PNG re-rendered & eyeballed (coastline, 5 region
  labels, Teluk Saleh rotation, volcanoes, Angel Reef + Satonda reef — no regressions; edits invisible
  at overview as expected), cloudflare zip regenerated 13:19 (136,113 B), JSON/md tails re-read intact
  after every write. Sandbox: shapely & cairosvg pip reinstall needed again.
