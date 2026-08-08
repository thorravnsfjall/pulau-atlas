(function initLedger() {
  const TIER_COLORS = { S:'#7a3e1f', A:'#a85c36', B:'#c48450', C:'#d4a878', D:'#c8b896', E:'#e0d5b5' };
  const TIER_INFO = [
    ['S','Premium','the proven prime — deepest demand, priciest ground'],
    ['A','High','strong tourist economies one notch off prime'],
    ['B','Mid','established growth corridors & islands'],
    ['C','Value','real bookings, land still reasonable'],
    ['D','Rural','local economies, thin tourist demand'],
    ['E','Agricultural','farm & frontier — buy the view, not the yield'],
  ];
  const TIERS = TIER_INFO.map(t => t[0]);
  const BRS = ['1br','2br','3br','4br+'];
  const BR_SHORT = { '1br':'1BR', '2br':'2BR', '3br':'3BR', '4br+':'4BR+' };
  const NET_FACTOR = 0.55;
  const PICK_COLORS = ['#b8612e', '#2a5d4e', '#5d92b1'];

  const COLS = [
    { id:'pick',   label:'◇',              always:true, nosort:true },
    { id:'name',   label:'Place',          always:true },
    { id:'sec',    label:'Section' },
    { id:'tier',   label:'Tier',           tip:'Market-strength band: S Premium · A High · B Mid · C Value · D Rural · E Agricultural — click "Tiers ?" above' },
    { id:'night',  label:'Nightly',        num:true, br:true, bar:'night' },
    { id:'month',  label:'Monthly',        num:true, br:true, off:true },
    { id:'villa',  label:'Villa',          num:true, br:true, bar:'villa' },
    { id:'land',   label:'Land / are',     num:true, bar:'land', tip:'Premium band (beachfront or top of range) USD per are' },
    { id:'segmid', label:'Core mid',       num:true, tip:'Core-band midpoint USD/are (ops-ready corridor / street); falls back to best available segment · tag shows interior · core · front' },
    { id:'tenure', label:'Tenure',         tip:'Title structure chip — screening only, not legal advice' },
    { id:'occ',    label:'Occupancy',      num:true },
    { id:'beach',  label:'Water' },
    { id:'air',    label:'Airport',        num:true },
    { id:'best',   label:'In a phrase' },
    { id:'roi',    label:'Net yield est.', num:true, br:true, tint:true, tip:'Nightly mid × 365 × occupancy × 55% (≈45% running costs), over villa mid price' },
    { id:'opt',    label:'Optimal buy',    num:true, tip:'The bedroom count with the best net yield — the ideal villa price for ROI' },
    { id:'vappr',  label:'Value appr.',    num:true, tip:'Screening estimate: villa value growth ≈ 60% of land appreciation' },
    { id:'payback',label:'Payback',        num:true, tip:'Years of net rent to recover the villa mid price' },
    { id:'lappr',  label:'Appreciation',   num:true, tint:true, tip:'Screening estimate, 2026 outlook, % per year' },
    { id:'x2',     label:'Years to 2×',    num:true, tip:'Rule of 72: years for land value to double at the estimated rate' },
    { id:'driver', label:'Driver' },
  ];
  const VIEWS = {
    overview: { cols:['pick','name','sec','tier','night','month','villa','land','occ','beach','air','best'],
                sort:{ col:'land', dir:-1 }, chart:false,
                note:'Screening bands, not appraisals · IDR 16,000 / USD · Refreshed 2026-07' },
    villa:    { cols:['pick','name','sec','tier','villa','night','occ','roi','opt','vappr','payback'],
                sort:{ col:'roi', dir:-1 }, chart:true,
                note:'Yield & ROI are screening estimates — net of ~45% running costs · Not investment advice' },
    land:     { cols:['pick','name','sec','tier','land','segmid','tenure','lappr','x2','driver'],
                sort:{ col:'lappr', dir:-1 }, chart:true,
                note:'Core mid = core segment (ops-ready) · tag = interior / core / front · Tenure chip is screening only · Appreciation is a 2026-outlook estimate · Rule of 72 for 2×' },
  };
  const DEFAULT_OFF = new Set(COLS.filter(c => c.off).map(c => c.id));

  const regionOf = {};
  document.querySelectorAll('.area-shape[data-area], .map-marker[data-area]').forEach(el => {
    const a = el.getAttribute('data-area'), r = el.getAttribute('data-region');
    if (a && r && !regionOf[a]) regionOf[a] = r;
  });

  const mid = r => (Array.isArray(r) && r.length === 2) ? (r[0] + r[1]) / 2 : (typeof r === 'number' ? r : -1);
  const tenureChip = (s) => {
    const t = String(s || '').toLowerCase();
    if (/adat|customary|marapu|wetu/.test(t)) return { label: 'Adat', cls: 'tn-adat', full: s };
    if (/concession|reserve|park|partnership/.test(t)) return { label: 'Concession', cls: 'tn-con', full: s };
    if (/lease/.test(t) && /(pma|hgb|freehold|hak milik)/.test(t)) return { label: 'Lease·PMA', cls: 'tn-mix', full: s };
    if (/lease/.test(t)) return { label: 'Lease', cls: 'tn-lease', full: s };
    if (/(pma|hgb)/.test(t)) return { label: 'PMA/HGB', cls: 'tn-pma', full: s };
    if (/(freehold|hak milik|\bshm\b)/.test(t)) return { label: 'Freehold', cls: 'tn-fh', full: s };
    return { label: 'Verify', cls: 'tn-unk', full: s || 'Verify title before offer' };
  };
  const SEG_SHORT = { inland: 'interior', near_coast: 'core', beachfront: 'front', band: 'band' };
  const pickSeg = (p, t) => {
    const segs = (p.land && p.land.segments) || null;
    if (segs) {
      for (const k of ['near_coast', 'beachfront', 'inland']) {
        const u = segs[k] && (segs[k].usd_per_are || segs[k]);
        if (Array.isArray(u) && u.length === 2) return { range: u, key: k };
      }
    }
    const land = (p.land && p.land.per_are_usd) || t.land_per_are || [0, 0];
    return { range: land, key: 'band' };
  };

  const money = n => (n >= 1e6) ? '$' + (n/1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/,'') + 'M'
                   : (n >= 1e3) ? '$' + Math.round(n/1e3) + 'k' : '$' + Math.round(n);
  const rng = (r, f) => Array.isArray(r) ? f(r[0]) + '–' + f(r[1]) : '—';
  const clampN = (n, a, b) => Math.max(a, Math.min(b, n));
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');

  const rows = Object.keys(PRICING.areas).map(key => {
    const p = PRICING.areas[key];
    const a = AREAS[key] || {};
    const t = PRICING.tiers[p.tier] || {};
    const snap = p.snapshot || {};
    const inv = p.invest || {};
    const nightly = {}, monthly = {}, villa = {}, roi = {};
    const occ = (p.rental && p.rental.occupancy_pct) || t.occupancy || 0;
    BRS.forEach(br => {
      nightly[br] = (p.rental && p.rental.nightly_usd_by_br && p.rental.nightly_usd_by_br[br]) || (t.rental_nightly || {})[br];
      monthly[br] = (p.rental && p.rental.monthly_usd_by_br && p.rental.monthly_usd_by_br[br]) || (t.rental_monthly || {})[br];
      villa[br]   = (p.buying && p.buying.villa_usd_by_br && p.buying.villa_usd_by_br[br]) || (t.villa || {})[br];
      const nm = mid(nightly[br]), vm = mid(villa[br]);
      roi[br] = (nm > 0 && vm > 0) ? +(nm * 365 * (occ/100) * NET_FACTOR / vm * 100).toFixed(1) : 0;
    });
    let optBr = BRS[0];
    BRS.forEach(br => { if (roi[br] > roi[optBr]) optBr = br; });
    const lappr = inv.land_appr_pct || 0;
    return {
      key, name: a.name || key,
      regionKey: regionOf[key],
      region: (typeof REGIONS === 'object' && REGIONS[regionOf[key]]) ? REGIONS[regionOf[key]].name : '—',
      tier: p.tier, verified: !!p.verified,
      nightly, monthly, villa, roi, occ, optBr,
      land: (p.land && p.land.per_are_usd) || t.land_per_are,
      ...((() => { const sg = pickSeg(p, t); return { seg: sg.range, segKey: sg.key, segmid: mid(sg.range) }; })()),
      tenure: (p.land && p.land.tenure) || '',
      tenureChip: tenureChip((p.land && p.land.tenure) || ''),
      lappr, vappr: clampN(Math.round(lappr * 0.6), 2, 12),
      x2: lappr > 0 ? +(72 / lappr).toFixed(1) : 99,
      driver: inv.driver || '—',
      beach: snap.beach || '—', air: snap.airport_min || 0, best: snap.best_for || '',
      tags: (a.tags || []).join(' ').toLowerCase(),
    };
  });

  // percentile helpers over ALL rows (stable scales)
  const sorted = arr => [...arr].sort((a, b) => a - b);
  const S_LAND = sorted(rows.map(r => mid(r.land)));
  const S_AIR  = sorted(rows.map(r => r.air));
  const S_OCC  = sorted(rows.map(r => r.occ));
  const S_LAP  = sorted(rows.map(r => r.lappr));
  const pctl = (arr, v) => {
    let i = 0; while (i < arr.length && arr[i] <= v) i++;
    return i / arr.length;
  };
  const EXT = {};
  ['night','villa','land'].forEach(id => {
    const vals = [];
    rows.forEach(r => {
      const v = id === 'land' ? r.land : null;
      if (id === 'land') { vals.push(r.land[0], r.land[1]); }
      else BRS.forEach(br => { const x = (id === 'night' ? r.nightly : r.villa)[br]; if (x) vals.push(x[0], x[1]); });
    });
    EXT[id] = [Math.min(...vals), Math.max(...vals)];
  });
  const logPos = (v, lo, hi) => (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));

  const state = {
    view: 'overview', q: '', region: 'all', tiers: new Set(TIERS), br: '2br',
    sort: { ...VIEWS.overview.sort }, cols: {}, picks: [], chartOpen: true, built: false,
  };
  Object.keys(VIEWS).forEach(v => state.cols[v] = new Set(VIEWS[v].cols.filter(c => !DEFAULT_OFF.has(c))));
  try {
    const saved = JSON.parse(localStorage.getItem('pulau_ledger_v3') || 'null');
    if (saved) {
      if (saved.br) state.br = saved.br;
      if (saved.view && VIEWS[saved.view]) { state.view = saved.view; state.sort = { ...VIEWS[saved.view].sort }; }
      if (saved.cols) Object.keys(VIEWS).forEach(v => { if (saved.cols[v]) state.cols[v] = new Set(saved.cols[v]); });
      if (saved.chartOpen === false) state.chartOpen = false;
    }
  } catch (e) {}
  const persist = () => { try {
    const cols = {}; Object.keys(state.cols).forEach(v => cols[v] = [...state.cols[v]]);
    localStorage.setItem('pulau_ledger_v3', JSON.stringify({ br: state.br, view: state.view, cols, chartOpen: state.chartOpen }));
  } catch (e) {} };

  const $ = id => document.getElementById(id);
  const activeCols = () => COLS.filter(c => VIEWS[state.view].cols.includes(c.id) && (c.always || state.cols[state.view].has(c.id)));

  function cellValue(r, col) {
    switch (col) {
      case 'name':  return r.name.toLowerCase();
      case 'sec':   return r.region.toLowerCase();
      case 'tier':  return TIERS.indexOf(r.tier);
      case 'night': return mid(r.nightly[state.br]);
      case 'month': return mid(r.monthly[state.br]);
      case 'villa': return mid(r.villa[state.br]);
      case 'land':  return mid(r.land);
      case 'segmid': return r.segmid;
      case 'tenure': return (r.tenureChip && r.tenureChip.label) || '';
      case 'occ':   return r.occ;
      case 'beach': return r.beach.toLowerCase();
      case 'air':   return r.air;
      case 'best':  return r.best.toLowerCase();
      case 'roi':   return r.roi[state.br];
      case 'opt':   return r.roi[r.optBr];
      case 'vappr': return r.vappr;
      case 'payback': return r.roi[state.br] > 0 ? 100 / r.roi[state.br] : 999;
      case 'lappr': return r.lappr;
      case 'x2':    return r.x2;
      case 'driver': return r.driver.toLowerCase();
      default: return 0;
    }
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let out = rows.filter(r =>
      state.tiers.has(r.tier) &&
      (state.region === 'all' || r.regionKey === state.region) &&
      (!q || r.name.toLowerCase().includes(q) || r.region.toLowerCase().includes(q) ||
       r.best.toLowerCase().includes(q) || r.beach.toLowerCase().includes(q) ||
       r.driver.toLowerCase().includes(q) || r.tags.includes(q) ||
       (r.tenure || '').toLowerCase().includes(q) || (r.tenureChip && r.tenureChip.label.toLowerCase().includes(q)))
    );
    const { col, dir } = state.sort;
    out.sort((a, b) => {
      const va = cellValue(a, col), vb = cellValue(b, col);
      if (va < vb) return -dir;
      if (va > vb) return dir;
      return a.name < b.name ? -1 : 1;
    });
    return out;
  }

  /* ---------- table ---------- */
  function headHtml() {
    return '<tr>' + activeCols().map(c => {
      const sorted = state.sort.col === c.id;
      const arrow = sorted ? (state.sort.dir === 1 ? '▲' : '▼') : '▼';
      const label = c.br ? (c.label + ' · ' + BR_SHORT[state.br]) : c.label;
      const tip = c.tip ? ` title="${c.tip}"` : '';
      return `<th data-col="${c.id}" class="${c.num ? 'num' : ''} ${sorted ? 'sorted' : ''}"${tip}>${label}${c.nosort ? '' : `<span class="arr">${arrow}</span>`}</th>`;
    }).join('') + '</tr>';
  }

  function rangeBar(range, ext) {
    if (!Array.isArray(range)) return '';
    const a = clampN(logPos(Math.max(range[0], 1), ext[0], ext[1]), 0, 1);
    const b = clampN(logPos(Math.max(range[1], 1), ext[0], ext[1]), 0, 1);
    return `<span class="rngbar"><i style="left:${(a*100).toFixed(1)}%;width:${Math.max((b-a)*100, 3).toFixed(1)}%"></i></span>`;
  }
  const tint = p => ` style="background:rgba(42,93,78,${(0.02 + p * 0.13).toFixed(3)})"`;

  function cellHtml(r, id) {
    switch (id) {
      case 'pick': { const on = state.picks.includes(r.key);
        return `<td class="c-pick"><button class="pickbtn ${on ? 'on' : ''}" data-pick="${r.key}" title="Pick to compare (up to 3)">${on ? '◆' : '◇'}</button></td>`; }
      case 'name':  return `<td class="c-name">${esc(r.name)}${r.verified ? '<span class="v" title="Research-verified">✓</span>' : ''}</td>`;
      case 'sec':   return `<td class="c-sec">${esc(r.region)}</td>`;
      case 'tier':  return `<td class="c-tier"><span class="sw" style="background:${TIER_COLORS[r.tier]}"></span>${r.tier}</td>`;
      case 'night': return `<td class="num">${rng(r.nightly[state.br], n => '$' + Math.round(n))}${rangeBar(r.nightly[state.br], EXT.night)}</td>`;
      case 'month': return `<td class="num">${rng(r.monthly[state.br], money)}</td>`;
      case 'villa': return `<td class="num">${rng(r.villa[state.br], money)}${rangeBar(r.villa[state.br], EXT.villa)}</td>`;
      case 'land':  return `<td class="num">${rng(r.land, money)}${rangeBar(r.land, EXT.land)}</td>`;
      case 'segmid': return `<td class="num c-segmid" title="${esc(SEG_SHORT[r.segKey] || r.segKey)} segment mid">${r.segmid > 0 ? money(r.segmid) : '—'}<span class="seg-tag">${esc(SEG_SHORT[r.segKey] || '')}</span></td>`;
      case 'tenure': { const tc = r.tenureChip || tenureChip(r.tenure); return `<td class="c-tenure" title="${esc(tc.full || r.tenure || '')}"><span class="tn ${tc.cls}">${esc(tc.label)}</span></td>`; }
      case 'occ':   return `<td class="num c-occ">${r.occ}%<span class="bar"><i style="width:${r.occ}%"></i></span></td>`;
      case 'beach': return `<td class="c-beach">${esc(r.beach)}</td>`;
      case 'air':   return `<td class="num c-air">${r.air ? r.air + ' min' : '—'}</td>`;
      case 'best':  return `<td class="c-best">${esc(r.best)}</td>`;
      case 'roi':   return `<td class="num c-roi"${tint(pctl(sorted(rows.map(x => x.roi[state.br])), r.roi[state.br]))}><b>${r.roi[state.br]}%</b></td>`;
      case 'opt':   return `<td class="num c-opt">${BR_SHORT[r.optBr]} · ${money(mid(r.villa[r.optBr]))} → ${r.roi[r.optBr]}%</td>`;
      case 'vappr': return `<td class="num">≈${r.vappr}%/yr</td>`;
      case 'payback': { const y = r.roi[state.br] > 0 ? (100 / r.roi[state.br]).toFixed(1) : '—'; return `<td class="num">${y} yr</td>`; }
      case 'lappr': return `<td class="num c-roi"${tint(pctl(S_LAP, r.lappr))}><b>≈${r.lappr}%</b>/yr</td>`;
      case 'x2':    return `<td class="num c-x2"><b>${r.x2}</b> yr</td>`;
      case 'driver': return `<td class="c-driver">${esc(r.driver)}</td>`;
      default: return '<td></td>';
    }
  }

  function rowHtml(r, i) {
    const picked = state.picks.includes(r.key) ? ' pickedrow' : '';
    return `<tr data-key="${r.key}" class="enter${picked}" style="--i:${Math.min(i, 30)}">` +
      activeCols().map(c => cellHtml(r, c.id)).join('') + '</tr>';
  }

  /* ---------- insights ---------- */
  function renderInsights() {
    const el = $('ledgerInsights');
    const br = state.br;
    const byRoi = [...rows].sort((a, b) => b.roi[br] - a.roi[br])[0];
    const byX2  = [...rows].sort((a, b) => a.x2 - b.x2)[0];
    const byGap = [...rows].sort((a, b) =>
      (pctl(S_LAP, b.lappr) - pctl(S_LAND, mid(b.land))) - (pctl(S_LAP, a.lappr) - pctl(S_LAND, mid(a.land))))[0];
    const bySteady = rows.filter(r => r.verified).sort((a, b) => b.occ - a.occ)[0];
    const chips = [
      { k: byRoi.key,   view: 'villa', col: 'roi',   html: `◆ Best net yield — <b>${esc(byRoi.name)}</b> ${byRoi.roi[br]}% (${BR_SHORT[br]})` },
      { k: byX2.key,    view: 'land',  col: 'lappr', html: `◆ Fastest doubling — <b>${esc(byX2.name)}</b> ${byX2.x2} yr` },
      { k: byGap.key,   view: 'land',  col: 'lappr', html: `◆ Growth vs price — <b>${esc(byGap.name)}</b> ≈${byGap.lappr}%/yr at ${money(mid(byGap.land))}/are` },
      { k: bySteady.key, view: 'villa', col: 'occ',  html: `◆ Steadiest bookings — <b>${esc(bySteady.name)}</b> ${bySteady.occ}% occ ✓` },
    ];
    el.innerHTML = chips.map((c, i) => `<button class="ichip" data-k="${c.k}" data-view="${c.view}" data-col="${c.col}">${c.html}</button>`).join('');
    el.querySelectorAll('.ichip').forEach(b => b.addEventListener('click', () => {
      if (state.view !== b.dataset.view) setView(b.dataset.view);
      state.sort = { col: b.dataset.col, dir: -1 };
      render(true);
      setTimeout(() => {
        const tr = $('ledgerTable').querySelector(`tr[data-key="${b.dataset.k}"]`);
        if (tr) { tr.scrollIntoView({ block: 'center', behavior: 'smooth' }); tr.classList.add('rowpulse'); setTimeout(() => tr.classList.remove('rowpulse'), 1700); }
      }, 80);
    }));
  }

  /* ---------- scatter chart ---------- */
  function renderChart() {
    const wrap = $('ledgerChartWrap');
    const show = VIEWS[state.view].chart && state.chartOpen;
    wrap.classList.toggle('hidden', !show);
    $('ledgerChartBtn').style.display = VIEWS[state.view].chart ? '' : 'none';
    $('ledgerChartBtn').classList.toggle('on', state.chartOpen);
    if (!show) return;

    const svg = $('ledgerChart');
    const data = filtered();
    const isVilla = state.view === 'villa';
    const X = r => isVilla ? mid(r.villa[state.br]) : mid(r.land);
    const Y = r => isVilla ? r.roi[state.br] : r.lappr;
    const xs = data.map(X).filter(v => v > 0), ys = data.map(Y);
    if (!xs.length) { svg.innerHTML = ''; return; }
    const xlo = Math.min(...xs) * 0.9, xhi = Math.max(...xs) * 1.1;
    const ylo = 0, yhi = Math.max(...ys) * 1.15;
    const W = 760, H = 200, L = 46, R = 14, T = 14, B = 26;
    const px = v => L + logPos(v, xlo, xhi) * (W - L - R);
    const py = v => T + (1 - (v - ylo) / (yhi - ylo)) * (H - T - B);

    let out = '';
    // grid + ticks
    const yt = 4;
    for (let i = 0; i <= yt; i++) {
      const v = ylo + (yhi - ylo) * i / yt, y = py(v);
      out += `<line class="grid" x1="${L}" y1="${y}" x2="${W - R}" y2="${y}"/><text x="${L - 6}" y="${y + 3}" text-anchor="end">${v.toFixed(0)}%</text>`;
    }
    [0, 0.33, 0.66, 1].forEach(f => {
      const v = Math.exp(Math.log(xlo) + (Math.log(xhi) - Math.log(xlo)) * f), x = px(v);
      out += `<line class="grid" x1="${x}" y1="${T}" x2="${x}" y2="${H - B}"/><text x="${x}" y="${H - B + 14}" text-anchor="middle">${money(v)}</text>`;
    });
    out += `<line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/><line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>`;
    out += `<text x="${W - R}" y="${H - 4}" text-anchor="end">${isVilla ? 'villa price (mid, ' + BR_SHORT[state.br] + ') →' : 'land $/are (mid) →'}</text>`;
    out += `<text x="${L + 4}" y="${T - 2}" transform="rotate(0)">${isVilla ? 'net yield ↑' : 'appreciation ↑'}</text>`;

    // medians + quadrant hints (land view)
    const medOf = a => { const s = sorted(a); return s[Math.floor(s.length / 2)]; };
    const mx = px(medOf(xs)), my = py(medOf(ys));
    out += `<line class="med" x1="${mx}" y1="${T}" x2="${mx}" y2="${H - B}"/><line class="med" x1="${L}" y1="${my}" x2="${W - R}" y2="${my}"/>`;
    if (!isVilla) {
      out += `<text class="quad" x="${L + 8}" y="${T + 12}">cheap &amp; climbing — hunt here</text>`;
      out += `<text class="quad" x="${W - R - 8}" y="${T + 12}" text-anchor="end">dear &amp; climbing</text>`;
      out += `<text class="quad" x="${L + 8}" y="${H - B - 6}">cheap &amp; sleepy</text>`;
      out += `<text class="quad" x="${W - R - 8}" y="${H - B - 6}" text-anchor="end">paid up</text>`;
    } else {
      out += `<text class="quad" x="${L + 8}" y="${T + 12}">cheap &amp; hard-working</text>`;
      out += `<text class="quad" x="${W - R - 8}" y="${H - B - 6}" text-anchor="end">trophy money</text>`;
    }

    // dots
    data.forEach(r => {
      const x = X(r); if (!(x > 0)) return;
      const picked = state.picks.includes(r.key) ? ' picked' : '';
      out += `<circle class="dot${picked}" data-key="${r.key}" cx="${px(x).toFixed(1)}" cy="${py(Y(r)).toFixed(1)}" r="${picked ? 6.5 : 5}" fill="${TIER_COLORS[r.tier]}" fill-opacity="0.82"/>`;
    });
    svg.innerHTML = out;

    const tip = $('ledgerTip');
    svg.querySelectorAll('.dot').forEach(d => {
      const r = rows.find(x => x.key === d.dataset.key);
      d.addEventListener('mouseenter', () => {
        tip.innerHTML = `<b>${esc(r.name)}</b> · ${r.tier}<br>${isVilla
          ? money(mid(r.villa[state.br])) + ' → ' + r.roi[state.br] + '% net'
          : money(mid(r.land)) + '/are → ≈' + r.lappr + '%/yr · 2× in ' + r.x2 + ' yr'}`;
        tip.classList.add('on');
      });
      d.addEventListener('mousemove', e => {
        const wr = wrap.getBoundingClientRect();
        tip.style.left = Math.min(e.clientX - wr.left + 14, wr.width - 190) + 'px';
        tip.style.top = (e.clientY - wr.top - 14) + 'px';
      });
      d.addEventListener('mouseleave', () => tip.classList.remove('on'));
      d.addEventListener('click', () => { if (typeof openArea === 'function') openArea(r.key); });
    });
  }

  /* ---------- picks / tray / radar ---------- */
  function renderTray() {
    const tray = $('ledgerTray');
    tray.classList.toggle('on', state.picks.length > 0);
    if (!state.picks.length) { tray.innerHTML = ''; return; }
    tray.innerHTML = 'COMPARE: ' + state.picks.map((k, i) => {
      const r = rows.find(x => x.key === k);
      return `<span class="traychip"><span class="sw" style="background:${PICK_COLORS[i]}"></span>${esc(r.name)}<button data-un="${k}" title="Remove">✕</button></span>`;
    }).join('') +
    (state.picks.length >= 2 ? `<button class="traygo" id="trayGo">Side by side ▸</button>` : `<span style="opacity:.6">pick ${2 - state.picks.length} more…</span>`) +
    `<button class="trayclear" id="trayClear">Clear</button>`;
    tray.querySelectorAll('[data-un]').forEach(b => b.addEventListener('click', () => togglePick(b.dataset.un)));
    const go = $('trayGo'); if (go) go.addEventListener('click', openRadar);
    $('trayClear').addEventListener('click', () => { state.picks = []; closeRadar(); render(false); renderTray(); });
  }

  function togglePick(key) {
    const i = state.picks.indexOf(key);
    if (i >= 0) state.picks.splice(i, 1);
    else { if (state.picks.length >= 3) state.picks.shift(); state.picks.push(key); }
    render(false); renderTray();
  }

  const AXES = [
    { label: 'YIELD',  v: r => pctl(sorted(rows.map(x => x.roi[state.br])), r.roi[state.br]) },
    { label: 'GROWTH', v: r => pctl(S_LAP, r.lappr) },
    { label: 'BOOKINGS', v: r => pctl(S_OCC, r.occ) },
    { label: 'AFFORD', v: r => 1 - pctl(S_LAND, mid(r.land)) },
    { label: 'ACCESS', v: r => 1 - pctl(S_AIR, r.air) },
  ];
  function openRadar() {
    const panel = $('ledgerRadar');
    const picks = state.picks.map(k => rows.find(r => r.key === k));
    const R0 = 78, CX = 110, CY = 108;
    const pt = (i, f) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / AXES.length;
      return [(CX + Math.cos(a) * R0 * f).toFixed(1), (CY + Math.sin(a) * R0 * f).toFixed(1)];
    };
    let svg = '';
    [0.25, 0.5, 0.75, 1].forEach(f => {
      svg += `<polygon class="ring" points="${AXES.map((_, i) => pt(i, f).join(',')).join(' ')}"/>`;
    });
    AXES.forEach((ax, i) => {
      const [x, y] = pt(i, 1); const [lx, ly] = pt(i, 1.22);
      svg += `<line class="spoke" x1="${CX}" y1="${CY}" x2="${x}" y2="${y}"/>`;
      svg += `<text class="axlab" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle">${ax.label}</text>`;
    });
    picks.forEach((r, i) => {
      svg += `<polygon class="shape" points="${AXES.map((ax, j) => pt(j, Math.max(ax.v(r), 0.04)).join(',')).join(' ')}" fill="${PICK_COLORS[i]}" stroke="${PICK_COLORS[i]}"/>`;
    });
    const statRows = [
      ['Net yield · ' + BR_SHORT[state.br], r => r.roi[state.br] + '%', (a, b) => a > b],
      ['Optimal buy', r => BR_SHORT[r.optBr] + ' · ' + money(mid(r.villa[r.optBr])) + ' → ' + r.roi[r.optBr] + '%', null],
      ['Villa · ' + BR_SHORT[state.br], r => rng(r.villa[state.br], money), null],
      ['Land / are', r => rng(r.land, money), null],
      ['Appreciation', r => '≈' + r.lappr + '%/yr', (a, b) => a > b],
      ['Years to 2×', r => r.x2 + ' yr', (a, b) => a < b],
      ['Occupancy', r => r.occ + '%', (a, b) => a > b],
      ['Airport', r => r.air + ' min', (a, b) => a < b],
      ['Driver', r => r.driver, null],
      ['Core mid', r => r.segmid > 0 ? money(r.segmid) : '—', null],
      ['Tenure', r => (r.tenureChip && r.tenureChip.label) || '—', null],
    ];
    const winner = (vals, better) => {
      if (!better) return -1;
      let w = 0; for (let i = 1; i < vals.length; i++) if (better(vals[i], vals[w])) w = i;
      return w;
    };
    const numOf = s => parseFloat(String(s).replace(/[^\d.]/g, '')) || 0;
    let table = '<table class="rstat"><tr><th></th>' + picks.map((r, i) =>
      `<th><span class="sw" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${PICK_COLORS[i]};margin-right:5px"></span>${esc(r.name)}</th>`).join('') + '</tr>';
    statRows.forEach(([label, fn, better]) => {
      const raw = picks.map(fn);
      const w = winner(raw.map(numOf), better);
      table += `<tr><td>${label}</td>` + raw.map((v, i) => `<td class="${i === w ? 'win' : ''}">${v}</td>`).join('') + '</tr>';
    });
    table += '</table>';
    panel.innerHTML = `
      <button class="radar__close" id="radarClose">✕ CLOSE</button>
      <div class="radar__left">
        <div class="radar__title">Side by side</div>
        <div class="radar__sub">island percentiles · 0 centre → 100 edge</div>
        <svg class="radar__svg" viewBox="0 0 220 216">${svg}</svg>
      </div>
      <div class="radar__right">${table}
        <div class="tierpop__note">Every axis is this place's rank among all 78 — a full pentagon would beat the whole island on yield, growth, bookings, affordability and access at once.</div>
      </div>`;
    panel.classList.add('on');
    panel.setAttribute('aria-hidden', 'false');
    $('radarClose').addEventListener('click', closeRadar);
  }
  function closeRadar() {
    const panel = $('ledgerRadar');
    panel.classList.remove('on');
    panel.setAttribute('aria-hidden', 'true');
  }

  /* ---------- render ---------- */
  function render(withFlip) {
    const tbody = $('ledgerTable').querySelector('tbody');
    const thead = $('ledgerTable').querySelector('thead');
    let first = null;
    if (withFlip) {
      first = new Map();
      tbody.querySelectorAll('tr').forEach(tr => first.set(tr.dataset.key, tr.getBoundingClientRect().top));
    }
    const data = filtered();
    thead.innerHTML = headHtml();
    tbody.innerHTML = data.map((r, i) => rowHtml(r, withFlip ? -1 : i)).join('');
    if (withFlip) tbody.querySelectorAll('tr').forEach(tr => tr.classList.remove('enter'));
    const vlabel = { overview:'OVERVIEW', villa:'VILLA INVESTING', land:'LAND' }[state.view];
    $('ledgerCount').textContent = data.length + ' OF ' + rows.length + ' PLACES · ' + vlabel + (state.view !== 'land' ? ' · ' + BR_SHORT[state.br] : '');
    $('ledgerNote').textContent = VIEWS[state.view].note;

    if (withFlip && first.size && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tbody.querySelectorAll('tr').forEach(tr => {
        const prev = first.get(tr.dataset.key);
        if (prev == null) return;
        const dy = prev - tr.getBoundingClientRect().top;
        if (!dy) return;
        tr.style.transform = `translateY(${dy}px)`; tr.style.transition = 'none';
        requestAnimationFrame(() => {
          tr.style.transition = 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
          tr.style.transform = '';
          setTimeout(() => { tr.style.transition = ''; }, 500);
        });
      });
    }
    thead.querySelectorAll('th').forEach(th => th.addEventListener('click', () => {
      const col = th.dataset.col;
      const def = COLS.find(c => c.id === col);
      if (!def || def.nosort) return;
      if (state.sort.col === col) state.sort.dir *= -1;
      else { state.sort.col = col; state.sort.dir = def.num ? -1 : 1; }
      render(true);
    }));
    tbody.querySelectorAll('tr').forEach(tr => tr.addEventListener('click', () => {
      if (typeof openArea === 'function') openArea(tr.dataset.key);
    }));
    tbody.querySelectorAll('.pickbtn').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      togglePick(b.dataset.pick);
    }));
    renderChart();
    renderInsights();
  }

  function rebuildColPop() {
    const pop = $('ledgerColPop');
    pop.innerHTML = '';
    COLS.filter(c => VIEWS[state.view].cols.includes(c.id) && !c.always).forEach(c => {
      const l = document.createElement('label');
      l.innerHTML = `<input type="checkbox" ${state.cols[state.view].has(c.id) ? 'checked' : ''}/> ${c.label}`;
      l.querySelector('input').addEventListener('change', e => {
        e.target.checked ? state.cols[state.view].add(c.id) : state.cols[state.view].delete(c.id);
        persist(); render(false);
      });
      pop.appendChild(l);
    });
  }

  function setView(v, btn) {
    state.view = v;
    state.sort = { ...VIEWS[v].sort };
    document.querySelectorAll('#ledgerViews .lview').forEach(b => b.classList.toggle('on', b === btn || b.dataset.view === v));
    $('ledgerBr').style.display = (v === 'land') ? 'none' : '';
    closeRadar();
    rebuildColPop(); persist();
    render(true);
  }

  function chip(label, on, cb, sw) {
    const b = document.createElement('button');
    b.className = 'lchip' + (on ? ' on' : '');
    b.innerHTML = (sw ? `<span class="sw" style="background:${sw}"></span>` : '') + label;
    b.addEventListener('click', () => cb(b));
    return b;
  }

  function buildControls() {
    document.querySelectorAll('#ledgerViews .lview').forEach(b =>
      b.addEventListener('click', () => setView(b.dataset.view, b)));

    const sel = $('ledgerRegion');
    const seen = new Set();
    rows.forEach(r => { if (r.regionKey && !seen.has(r.regionKey)) { seen.add(r.regionKey);
      const o = document.createElement('option'); o.value = r.regionKey; o.textContent = r.region.toUpperCase(); sel.appendChild(o); } });
    sel.addEventListener('change', () => { state.region = sel.value; render(true); });

    TIERS.forEach(t => $('ledgerTiers').appendChild(chip(t, true, b => {
      if (state.tiers.has(t) && state.tiers.size === 1) { state.tiers = new Set(TIERS); $('ledgerTiers').querySelectorAll('.lchip').forEach(c => c.classList.add('on')); }
      else if (state.tiers.has(t)) { state.tiers.delete(t); b.classList.remove('on'); }
      else { state.tiers.add(t); b.classList.add('on'); }
      render(true);
    }, TIER_COLORS[t])));

    BRS.forEach(br => $('ledgerBr').appendChild(chip(BR_SHORT[br], br === state.br, b => {
      state.br = br; persist();
      $('ledgerBr').querySelectorAll('.lchip').forEach(c => c.classList.remove('on'));
      b.classList.add('on');
      render(true);
    })));

    // tier explainer
    const tpop = $('ledgerTierPop');
    tpop.innerHTML = '<div class="tierrow" style="opacity:.7"><b></b><span class="tl">TIER = market strength</span></div>' +
      TIER_INFO.map(([t, label, blurb]) => {
        const ex = rows.filter(r => r.tier === t).sort((a, b) => mid(b.land) - mid(a.land));
        const names = ex.slice(0, 2).map(r => r.name).join(', ');
        return `<div class="tierrow"><span class="sw" style="background:${TIER_COLORS[t]}"></span><b>${t}</b><span class="tl">${label}</span><span>${names}</span></div>`;
      }).join('') +
      `<div class="tierpop__note">Bands blend land value, nightly rates and demand depth — S is the proven prime; E is farmland with a view. Each place can still out- or under-perform its band; that's what the yield and appreciation columns are for.</div>`;
    $('ledgerTierBtn').addEventListener('click', e => { e.stopPropagation(); tpop.classList.toggle('open'); $('ledgerColPop').classList.remove('open'); });
    document.addEventListener('click', e => { if (!tpop.contains(e.target)) tpop.classList.remove('open'); });

    $('ledgerChartBtn').addEventListener('click', () => { state.chartOpen = !state.chartOpen; persist(); renderChart(); });

    const pop = $('ledgerColPop');
    rebuildColPop();
    $('ledgerColBtn').addEventListener('click', e => { e.stopPropagation(); pop.classList.toggle('open'); tpop.classList.remove('open'); });
    document.addEventListener('click', e => { if (!pop.contains(e.target)) pop.classList.remove('open'); });

    $('ledgerSearch').addEventListener('input', e => { state.q = e.target.value; render(false); });
    $('ledgerReset').addEventListener('click', () => {
      state.q = ''; $('ledgerSearch').value = '';
      state.region = 'all'; sel.value = 'all';
      state.tiers = new Set(TIERS);
      $('ledgerTiers').querySelectorAll('.lchip').forEach(c => c.classList.add('on'));
      state.sort = { ...VIEWS[state.view].sort };
      render(true);
    });

    const activeBtn = document.querySelector(`#ledgerViews .lview[data-view="${state.view}"]`);
    if (activeBtn) setView(state.view, activeBtn);
    renderTray();
  }

  const observer = new MutationObserver(() => {
    if (document.body.getAttribute('data-mode') === 'compare') {
      if (!state.built) { buildControls(); state.built = true; }
      else render(false);
    }
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (document.body.getAttribute('data-mode') !== 'compare') return;
    const takeover = document.getElementById('takeover');
    if (takeover && takeover.classList.contains('open')) return;
    const radar = $('ledgerRadar');
    if (radar && radar.classList.contains('on')) { closeRadar(); return; }
    if (typeof window.setMapMode === 'function') window.setMapMode('discover');
  });
})();
