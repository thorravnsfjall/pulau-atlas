#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GILI page generator — reads geometry.json, writes index.html.
The visual language mirrors the PULAU Bali field-guide map (same family, Vol. II)."""
import json
import re, os, re, math
HERE = os.path.dirname(os.path.abspath(__file__))
G = json.load(open(os.path.join(HERE, "geometry.json")))

CSS = r"""
:root {
  --paper:        #f4ecdc;
  --paper-deep:   #ebe1cb;
  --paper-soft:   #faf4e4;
  --paper-warm:   #f0e6d0;
  --line:         #d5c6a5;
  --line-2:       #b8a478;
  --ink:          #2a2420;
  --ink-dim:      #6b5f4f;
  --ink-faint:    #a89578;
  --jungle:       #2a5d4e;
  --jungle-deep:  #1a4536;
  --teak:         #b8612e;
  --teak-deep:    #965025;
  --sky:          #6b9bb8;
  --sand:         #c9b789;
  --serif:        'Fraunces', Georgia, serif;
  --display:      'Antonio', 'Oswald', sans-serif;
  --mono:         'JetBrains Mono', 'Courier New', monospace;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  background: var(--paper);
  color: var(--ink);
  font-family: var(--serif);
  font-weight: 300;
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
}
body::before {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 0; opacity: 0.35;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.16  0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0.04 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
body::after {
  content: '';
  position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background: radial-gradient(ellipse at center, transparent 40%, rgba(68,54,38,0.06) 80%, rgba(68,54,38,0.12) 100%);
}
/* ============ PAGE FRAME ============ */
.frame { position: fixed; inset: 0; z-index: 5; pointer-events: none; }
.frame > * { pointer-events: auto; }
.frame__masthead { position: absolute; top: 36px; left: 40px; max-width: 270px; padding-top: 48px; transition: transform 0.25s ease, opacity 0.25s ease; }
.frame__mark { font-family: var(--mono); font-size: 10px; letter-spacing: 0.35em; color: var(--teak); margin-bottom: 10px; }
.frame__name { font-family: var(--serif); font-weight: 200; font-style: italic; font-size: 38px; line-height: 1; letter-spacing: -0.01em; color: var(--ink); margin-bottom: 6px; }
.frame__tagline { font-family: var(--serif); font-weight: 300; font-style: italic; font-size: 14px; color: var(--ink-dim); line-height: 1.4; }
.frame__colophon { position: absolute; top: 36px; right: 40px; text-align: right; font-family: var(--mono); font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--ink-faint); line-height: 1.8; }
.frame__colophon em { color: var(--ink-dim); font-style: normal; }
.frame__scale { position: absolute; bottom: 38px; left: 40px; display: flex; align-items: flex-end; gap: 10px; color: var(--ink-dim); }
.frame__scale-bar { display: flex; flex-direction: column; width: 182px; }
.frame__scale-line { display: flex; height: 4px; }
.frame__scale-line span { flex: 1; height: 100%; border: 1px solid var(--ink-dim); }
.frame__scale-line span:nth-child(odd) { background: var(--ink-dim); }
.frame__scale-ticks { position: relative; display: flex; justify-content: space-between; margin-top: 4px; font-family: var(--mono); font-size: 8px; letter-spacing: 0.12em; color: var(--ink-dim); }
.frame__scale-ticks .tick-mid { position: absolute; left: 50%; transform: translateX(-50%); }
.frame__scale-label { font-family: var(--mono); font-size: 8px; letter-spacing: 0.28em; text-transform: uppercase; padding-bottom: 3px; }
.frame__compass { position: absolute; bottom: 36px; right: 40px; width: 78px; height: 78px; }
.frame__compass svg { width: 100%; height: 100%; }
.frame__hint { position: absolute; top: 200px; left: 40px; max-width: 220px; font-family: var(--serif); font-style: italic; font-size: 13px; line-height: 1.55; color: var(--ink-dim); opacity: 0.8; transition: opacity 0.6s ease; }
.frame__hint.dim { opacity: 0.18; }
.frame__hint em { color: var(--teak); font-style: normal; font-family: var(--mono); font-size: 10px; letter-spacing: 0.25em; text-transform: uppercase; }
/* ============ BREADCRUMB ============ */
.frame__breadcrumb { position: absolute; top: 80px; width: max-content; max-width: calc(100vw - 20px); left: 50%; transform: translateX(-50%) translateY(-8px); display: flex; align-items: center; gap: 14px; padding: 10px 18px; background: var(--paper-soft); border: 1px solid var(--line-2); opacity: 0; pointer-events: none; transition: opacity 0.4s ease, transform 0.4s ease; font-family: var(--mono); font-size: 10px; letter-spacing: 0.28em; text-transform: uppercase; box-shadow: 0 4px 14px rgba(42,36,32,0.06); z-index: 10; }
body.map-region-open .frame__breadcrumb { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.breadcrumb-back, .breadcrumb-current { white-space: nowrap; }
body.map-region-open:not([data-mode="discover"]) .frame__breadcrumb { top: 128px; }
.breadcrumb-back { display: flex; align-items: center; gap: 6px; background: transparent; border: none; font-family: inherit; font-size: inherit; letter-spacing: inherit; color: var(--ink-dim); cursor: pointer; padding: 2px 4px; transition: color 0.2s ease; }
.breadcrumb-back:hover { color: var(--teak); }
.breadcrumb-back-arrow { font-size: 13px; letter-spacing: 0; }
.breadcrumb-sep { color: var(--ink-faint); }
.breadcrumb-current { color: var(--jungle); font-weight: 500; }
body.map-region-open .frame__masthead,
body.map-region-open .frame__colophon,
body.map-region-open .frame__hint { opacity: 0.35; transition: opacity 0.4s ease; }
/* ============ PAGE NAV ============ */
.pagenav { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); z-index: 50; display: flex; justify-content: center; width: min(94vw, 760px); pointer-events: auto; }
.pagenav__inner { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); width: 100%; gap: 4px; background: rgba(250,244,228,0.86); border: 1px solid rgba(184,164,120,0.58); border-radius: 8px; padding: 5px; box-shadow: 0 14px 34px rgba(42,36,32,0.11), inset 0 1px 0 rgba(255,255,255,0.65); backdrop-filter: blur(14px) saturate(1.05); }
.pagenav__btn { position: relative; isolation: isolate; background: transparent; border: none; border-radius: 6px; padding: 9px 12px 8px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; font-family: var(--mono); letter-spacing: 0.20em; text-transform: uppercase; color: var(--ink-dim); transition: color 0.18s ease, background 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease; min-width: 0; }
.pagenav__btn::after { content: ''; position: absolute; left: 18px; right: 18px; bottom: 4px; height: 2px; border-radius: 999px; background: transparent; transform: scaleX(0.45); opacity: 0; transition: opacity 0.18s ease, transform 0.18s ease, background 0.18s ease; }
.pagenav__btn:hover { color: var(--ink); background: rgba(184,97,46,0.07); transform: translateY(-1px); }
.pagenav__btn:focus-visible, .subtabs__btn:focus-visible, .zoom-btn:focus-visible, .takeover__close:focus-visible { outline: 2px solid rgba(122,62,31,0.55); outline-offset: 2px; }
.pagenav__label { font-size: 10px; font-weight: 600; white-space: nowrap; }
.pagenav__sub { font-size: 7.5px; opacity: 0.66; letter-spacing: 0.10em; font-family: var(--serif); font-style: italic; text-transform: none; margin-top: 2px; white-space: nowrap; }
.pagenav__btn[aria-selected="true"] { color: var(--teak); background: linear-gradient(180deg, rgba(255,255,255,0.42), rgba(184,97,46,0.10)); box-shadow: inset 0 0 0 1px rgba(184,97,46,0.16), 0 6px 16px rgba(42,36,32,0.08); }
.pagenav__btn[aria-selected="true"]::after { opacity: 1; transform: scaleX(1); background: var(--teak); }
.pagenav__btn[aria-selected="true"] .pagenav__sub { opacity: 0.92; }
/* ============ SUBTABS ============ */
.subtabs { position: fixed; top: 76px; left: 50%; transform: translateX(-50%) translateY(-6px); z-index: 49; pointer-events: none; opacity: 0; transition: opacity 0.28s ease, transform 0.28s ease; }
body[data-mode="rental"] .subtabs, body[data-mode="buying"] .subtabs { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.subtabs__inner { display: flex; align-items: center; gap: 3px; background: rgba(250,244,228,0.90); border: 1px solid rgba(184,164,120,0.55); border-radius: 8px; padding: 5px 6px 5px 12px; box-shadow: 0 8px 24px rgba(42,36,32,0.09), inset 0 1px 0 rgba(255,255,255,0.62); backdrop-filter: blur(12px); }
.subtabs__label { font-family: var(--mono); font-size: 8px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--ink-faint); margin-right: 6px; }
.subtabs__btn { background: transparent; border: none; border-radius: 6px; padding: 7px 11px 6px; cursor: pointer; font-family: var(--mono); font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--ink-dim); transition: color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease; }
.subtabs__btn:hover { color: var(--ink); background: rgba(184,97,46,0.06); }
.subtabs__btn[aria-selected="true"] { color: var(--teak); background: rgba(184,97,46,0.11); box-shadow: inset 0 0 0 1px rgba(184,97,46,0.16); font-weight: 600; }
/* ============ LEGEND ============ */
.frame__legend { position: fixed; bottom: 26px; left: 26px; background: rgba(250,244,228,0.90); border: 1px solid rgba(184,164,120,0.58); border-radius: 8px; padding: 15px 18px 13px; z-index: 15; opacity: 0; transform: translateY(10px); pointer-events: none; transition: opacity 0.3s ease, transform 0.3s ease; box-shadow: 0 16px 34px rgba(42,36,32,0.12), inset 0 1px 0 rgba(255,255,255,0.62); backdrop-filter: blur(12px); max-width: 286px; }
body[data-mode="rental"] .frame__legend, body[data-mode="buying"] .frame__legend, body[data-mode="land"] .frame__legend { opacity: 1; pointer-events: auto; transform: translateY(0); }
.frame__legend-title { font-family: var(--mono); font-size: 9px; letter-spacing: 0.26em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 10px; padding-bottom: 7px; border-bottom: 1px solid rgba(184,164,120,0.45); }
.frame__legend-swatches { display: grid; gap: 6px; }
.frame__legend-row { display: grid; grid-template-columns: 16px 24px 1fr; align-items: center; gap: 8px; font-family: var(--mono); color: var(--ink-dim); }
.frame__legend-swatch { width: 16px; height: 12px; border-radius: 3px; border: 1px solid rgba(42,36,32,0.18); }
.frame__legend-tier { font-size: 9px; letter-spacing: 0.18em; color: var(--ink); }
.frame__legend-range { font-size: 9px; letter-spacing: 0.04em; text-align: right; }
.frame__legend-note { margin-top: 10px; font-family: var(--serif); font-size: 11px; line-height: 1.35; color: var(--ink-faint); font-style: italic; }

/* Land segments — Interior / Core / Front (product labels in place panel) */
.frame__legend-segkey {
  display: none;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 4px;
  margin: 0 0 10px;
  padding-bottom: 9px;
  border-bottom: 1px dashed rgba(184, 164, 120, 0.55);
}
body[data-mode="land"] .frame__legend-segkey { display: grid; }
.frame__legend-segkey span {
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: var(--mono);
  font-size: 7.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-faint);
}
.frame__legend-segkey i {
  display: inline-block;
  width: 11px;
  height: 8px;
  border-radius: 2px;
  border: 1px solid rgba(42,36,32,0.18);
  flex-shrink: 0;
}
.frame__legend-segkey .sk-in { background: #ddd2b4; }
.frame__legend-segkey .sk-nc { background: #b06e3c; }
.frame__legend-segkey .sk-bf { background: #5c2e14; }
.frame__legend-tier em {
  display: block;
  font-style: normal;
  font-weight: 400;
  font-size: 7.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-top: 1px;
}

"""

CSS2 = r"""
/* ============ CHOROPLETH (pricing modes) ============ */
body[data-mode="rental"] .area-shape, body[data-mode="buying"] .area-shape, body[data-mode="land"] .area-shape {
  opacity: 1 !important; pointer-events: auto !important; display: block !important;
  transition: fill 0.4s ease, fill-opacity 0.4s ease;
  stroke: rgba(83,68,43,0.28); stroke-width: 0.34; stroke-dasharray: none;
  stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke;
}
body[data-mode="rental"] .area-shape[data-tier="S"], body[data-mode="buying"] .area-shape[data-tier="S"], body[data-mode="land"] .area-shape[data-tier="S"] { fill: #7a3e1f; fill-opacity: 0.58; }
body[data-mode="rental"] .area-shape[data-tier="A"], body[data-mode="buying"] .area-shape[data-tier="A"], body[data-mode="land"] .area-shape[data-tier="A"] { fill: #a85c36; fill-opacity: 0.55; }
body[data-mode="rental"] .area-shape[data-tier="B"], body[data-mode="buying"] .area-shape[data-tier="B"], body[data-mode="land"] .area-shape[data-tier="B"] { fill: #c48450; fill-opacity: 0.50; }
body[data-mode="rental"] .area-shape[data-tier="C"], body[data-mode="buying"] .area-shape[data-tier="C"], body[data-mode="land"] .area-shape[data-tier="C"] { fill: #d4a878; fill-opacity: 0.50; }
body[data-mode="rental"] .area-shape[data-tier="D"], body[data-mode="buying"] .area-shape[data-tier="D"], body[data-mode="land"] .area-shape[data-tier="D"] { fill: #c8b896; fill-opacity: 0.55; }
body[data-mode="rental"] .area-shape[data-tier="E"], body[data-mode="buying"] .area-shape[data-tier="E"], body[data-mode="land"] .area-shape[data-tier="E"] { fill: #e0d5b5; fill-opacity: 0.60; }
body[data-mode="rental"] .area-shape:hover, body[data-mode="buying"] .area-shape:hover, body[data-mode="land"] .area-shape:hover { fill-opacity: 0.85 !important; cursor: pointer; }
body[data-mode="rental"] .area-shape.active, body[data-mode="buying"] .area-shape.active, body[data-mode="land"] .area-shape.active { fill-opacity: 0.92 !important; stroke: rgba(42,36,32,0.72); stroke-width: 0.62; }
body[data-mode="rental"] .map-marker, body[data-mode="buying"] .map-marker, body[data-mode="land"] .map-marker,
body[data-mode="rental"] .dive-annotation, body[data-mode="buying"] .dive-annotation, body[data-mode="land"] .dive-annotation { opacity: 0.4; pointer-events: none; }
body[data-mode="rental"] .map-marker .map-marker-label, body[data-mode="buying"] .map-marker .map-marker-label, body[data-mode="land"] .map-marker .map-marker-label { display: none; }
body[data-mode="rental"] .dive-annotation, body[data-mode="buying"] .dive-annotation, body[data-mode="land"] .dive-annotation { display: none; }
body[data-mode="rental"] .poi-glyph, body[data-mode="buying"] .poi-glyph, body[data-mode="land"] .poi-glyph { display: none; }
body[data-mode="rental"] .takeover, body[data-mode="buying"] .takeover, body[data-mode="land"] .takeover { max-width: none; }
/* ============ TAKEOVER pricing blocks ============ */
.takeover__price { font-family: var(--serif); font-size: 36px; line-height: 1.1; color: var(--ink); letter-spacing: -0.01em; margin: 4px 0 6px; }
.takeover__price-range { font-family: var(--mono); font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 18px; }
.takeover__price-label { font-family: var(--mono); font-size: 9px; letter-spacing: 0.32em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 4px; }
.takeover__tier-badge { display: inline-block; padding: 3px 10px; background: var(--ink); color: var(--paper); font-family: var(--mono); font-size: 9px; letter-spacing: 0.28em; text-transform: uppercase; margin-top: 12px; }
.takeover__br-grid { display: flex; flex-direction: column; gap: 0; margin-top: 10px; border-top: 1px solid var(--line-2); }
.takeover__br-row { display: grid; grid-template-columns: 110px 1fr; grid-template-rows: auto auto; gap: 2px 16px; padding: 14px 0; border-bottom: 1px solid var(--line-2); align-items: baseline; }
.takeover__br-label { grid-row: 1 / 3; align-self: center; font-family: var(--mono); font-size: 9px; letter-spacing: 0.32em; text-transform: uppercase; color: var(--ink-dim); }
.takeover__br-primary { font-family: var(--serif); font-size: 20px; color: var(--ink); line-height: 1.1; letter-spacing: -0.01em; }
.takeover__br-primary span { font-family: var(--mono); font-size: 9px; letter-spacing: 0.2em; color: var(--ink-faint); margin-left: 6px; text-transform: uppercase; }
.takeover__br-secondary { font-family: var(--mono); font-size: 9px; letter-spacing: 0.05em; color: var(--ink-faint); text-transform: uppercase; }
.takeover__seg-grid { display: flex; flex-direction: column; gap: 0; margin-top: 12px; border-top: 1px solid var(--line-2); }
.takeover__seg-row { display: grid; grid-template-columns: 140px 1fr; gap: 14px; padding: 16px 0; border-bottom: 1px solid var(--line-2); align-items: center; }
.takeover__seg-row.is-beachfront { background: linear-gradient(90deg, rgba(184,97,46,0.06) 0%, transparent 60%); padding-left: 10px; margin-left: -10px; padding-right: 10px; margin-right: -10px; }
.takeover__seg-label { display: flex; flex-direction: column; gap: 3px; }
.takeover__seg-title { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--ink-dim); font-weight: 500; }
.takeover__seg-row.is-beachfront .takeover__seg-title { color: var(--teak); }
.takeover__seg-star { color: var(--teak); font-size: 11px; margin-left: 2px; }
.takeover__seg-sub { font-family: var(--serif); font-style: italic; font-size: 9.5px; color: var(--ink-faint); letter-spacing: 0; }
.takeover__seg-primary { display: flex; flex-direction: column; gap: 3px; }
.takeover__seg-idr { font-family: var(--serif); font-size: 17px; color: var(--ink); line-height: 1.1; letter-spacing: -0.005em; }
.takeover__seg-idr span { font-family: var(--mono); font-size: 8px; letter-spacing: 0.22em; color: var(--ink-faint); text-transform: uppercase; margin-left: 4px; }
.takeover__seg-usd { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.05em; color: var(--ink-dim); font-weight: 400; }
.takeover__verified { margin-top: 20px; padding: 10px 14px; background: rgba(42,93,78,0.08); border-left: 2px solid var(--jungle); font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--jungle); }
.takeover__unverified { margin-top: 20px; padding: 10px 14px; background: rgba(184,97,46,0.06); border-left: 2px solid var(--teak); font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--teak); }
.takeover__share {
  display: inline-flex; align-items: center; gap: 8px; margin-top: 14px; padding: 9px 14px;
  border: 1px dashed var(--line-2, #c8b791); border-radius: 4px; background: var(--paper-soft, #faf4e4);
  color: var(--ink-dim, #6b5f4f); font-family: var(--mono); font-size: 10px; letter-spacing: 0.12em;
  text-transform: uppercase; cursor: pointer; transition: border-color .15s, color .15s, background .15s;
}
.takeover__share:hover { border-color: var(--teak, #b8612e); color: var(--teak-deep, #965025); background: var(--paper-warm, #f0e6d0); }
.takeover__share.ok { border-style: solid; border-color: var(--jungle, #2a5d4e); color: var(--jungle, #2a5d4e); }
.takeover__notes { margin-top: 12px; font-family: var(--serif); font-style: italic; font-size: 11px; line-height: 1.5; color: var(--ink-dim); padding: 8px 0; }
.takeover__land-lede { font-family: var(--serif); font-style: italic; font-weight: 300; font-size: 15px; color: var(--ink-dim); margin-top: 8px; max-width: 520px; line-height: 1.45; }
.takeover__land-dossier { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 28px 0 18px; max-width: 620px; }
.takeover__land-card { background: rgba(250, 244, 228, 0.55); border: 1px solid rgba(184, 164, 120, 0.45); border-radius: 8px; padding: 14px 14px 12px; }
.takeover__land-card-k { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--ink-faint); margin-bottom: 6px; }
.takeover__land-card-v { font-family: var(--serif); font-style: italic; font-size: 18px; color: var(--ink); line-height: 1.2; }
.takeover__land-card-s { font-family: var(--mono); font-size: 9px; letter-spacing: 0.04em; color: var(--ink-faint); margin-top: 5px; }
.takeover__land-callouts { display: flex; flex-direction: column; gap: 10px; margin: 8px 0 18px; max-width: 620px; }
.takeover__land-callout { border-left: 2px solid var(--teak); padding: 6px 0 6px 14px; }
.takeover__land-callout-k { font-family: var(--mono); font-size: 8.5px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--teak); margin-bottom: 4px; }
.takeover__land-callout-v { font-family: var(--serif); font-weight: 300; font-size: 14px; color: var(--ink-dim); line-height: 1.5; }
@media (max-width: 720px) { .takeover__land-dossier { grid-template-columns: 1fr; } }
/* ============ THE MAP STAGE ============ */
.stage { position: fixed; inset: 0; z-index: 2; display: grid; place-items: center; padding: 140px 60px 140px 60px; }
.gili-map { width: 100%; max-width: 1100px; height: 100%; max-height: calc(100vh - 240px); display: block; cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none; filter: drop-shadow(0 8px 24px rgba(42,36,32,0.08)); transition: filter 0.6s ease; }
.gili-map.panning { cursor: grabbing; }
/* ---- Ocean stack: fixed map coords (userSpaceOnUse), follows zoom — never % OBB ---- */
.ocean-stack { pointer-events: none; }
.ocean-wash { fill: url(#oceanWash); opacity: 1 !important; }
.ocean-horizon { opacity: 0.9; }
.ocean-shallow-ring { opacity: 0.7; }
.ocean-wave-tex { opacity: 0.32; mix-blend-mode: normal !important; }
.ocean-ripple-tex { opacity: 0.26; }
.ocean-vignette { opacity: 0.95; }
.ocean-swell {
  fill: none; stroke: rgba(210, 236, 242, 0.32); stroke-width: 0.65;
  stroke-linecap: round; stroke-dasharray: 2 12 1 16; opacity: 0.5;
}
.ocean-swell.s2 { stroke-width: 0.5; opacity: 0.38; stroke-dasharray: 1 14 3 18; }
.ocean-swell.s3 { stroke-width: 0.45; opacity: 0.32; stroke-dasharray: 3 16; }
.ocean-current { fill: none; stroke: #9ecfe0; stroke-width: 0.45; stroke-linecap: round; stroke-dasharray: 1 7; opacity: 0.22; }
.reef-line { fill: none; stroke: #7faeaa; stroke-width: 1.05; stroke-linecap: round; stroke-dasharray: 2 5; opacity: 0.34; }
.land-wash { fill: url(#landTexture); opacity: 0.38; }
.coastal-plain { fill: url(#coastalGlow); opacity: 0.45; }
.island-body { fill: url(#islandGradient); stroke: #a1844e; stroke-width: 0.95; stroke-linejoin: round; filter: url(#islandShadow); }
.hint-land { fill: #eadfbe; stroke: var(--line); stroke-width: 0.5; opacity: 0.42; }
.hint-land-label { font-family: var(--mono); font-size: 7px; fill: var(--ink-faint); letter-spacing: 0.35em; opacity: 0.6; transition: opacity 0.5s ease; }
.water-label { font-family: var(--serif); font-style: italic; font-size: 10px; fill: #4e86a3; opacity: 0.62; letter-spacing: 0.18em; paint-order: stroke; stroke: rgba(244,236,220,0.7); stroke-width: 2.2; }
.ferry-route { fill: none; stroke: #4e86a3; stroke-width: 0.5; stroke-linecap: round; stroke-dasharray: 0.6 3.4; opacity: 0.38; }
.hop-route { stroke-dasharray: 2 2.8; opacity: 0.3; }  /* island-hopping boat: longer dash = different service than Bangsal boats */
.speed-route { stroke-dasharray: 1.3 2.1; opacity: 0.34; }  /* Teluk Nare speedboat: tighter dash = charter service, not public boat */
.ferry-label { font-family: var(--serif); font-style: italic; font-size: 6.5px; fill: #4e86a3; opacity: 0.55; letter-spacing: 0.06em; }
.ferry-time { font-size: 6px; letter-spacing: 0.13em; opacity: 0.6; paint-order: stroke; stroke: rgba(244,236,220,0.78); stroke-width: 1.7; transition: opacity 0.5s ease; }
.gili-map[class*="map-mode-region"] .ferry-time { opacity: 0; }  /* overview furniture: keep crossing times out of region zooms */
.gili-map[class*="map-mode-region"] .hint-land-label { opacity: 0; }  /* overview furniture; wide stages otherwise reveal SIRE clipped to a lone "S" at air zoom (v14) */
.salt-lake { fill: #b9d4d6; stroke: #6f9fa3; stroke-width: 0.45; opacity: 0.9; }
.salt-lake-label { font-family: var(--serif); font-style: italic; font-size: 4.2px; fill: #4e7d86; letter-spacing: 0.08em; }
.pier { fill: none; stroke: #6b5f4f; stroke-width: 0.8; stroke-linecap: butt; opacity: 0.75; }
.hill-zone { fill: url(#hillGradient); opacity: 0.5; pointer-events: none; }
.hill-contour { fill: none; stroke: #806d47; stroke-width: 0.3; stroke-dasharray: 1.2 2.2; opacity: 0.45; }
.volcano-peak { fill: #fbf5df; stroke: #245747; stroke-width: 0.6; stroke-linejoin: miter; filter: drop-shadow(0 1px 0 rgba(42,36,32,0.16)); }
.volcano-shadow { fill: var(--ink-dim); opacity: 0.16; }
.volcano-ridge { stroke: #245747; stroke-width: 0.4; opacity: 0.52; }
.volcano-label { font-family: var(--serif); font-style: italic; font-weight: 400; font-size: 5.5px; fill: var(--jungle); letter-spacing: 0.04em; }
.volcano-elev { font-family: var(--mono); font-size: 4px; fill: var(--ink-faint); letter-spacing: 0.12em; }
.lanes { opacity: 0.55; }
.lane { fill: none; stroke: #a75029; stroke-width: 0.34; stroke-dasharray: 1.8 1.4; stroke-linecap: round; filter: drop-shadow(0 0.4px 0 rgba(250,244,228,0.8)); }
.feature-label { font-family: var(--serif); font-style: italic; font-weight: 300; fill: var(--ink-dim); opacity: 0.55; letter-spacing: 0.08em; pointer-events: none; }
"""

CSS3 = r"""
/* ============ REGIONS (level 1) ============ */
.region-shape { cursor: pointer; fill: var(--jungle); fill-opacity: 0; stroke: var(--line-2); stroke-opacity: 0; stroke-width: 0.5; stroke-dasharray: 2 1.5; stroke-linejoin: round; transition: fill-opacity 0.4s ease, stroke-opacity 0.4s ease; }
.region-shape:hover { fill-opacity: 0.12; stroke-opacity: 0.72; }
.region-shape.active { fill-opacity: 0.06; stroke-opacity: 0.9; stroke: var(--jungle); stroke-dasharray: none; stroke-width: 0.8; }
.region-labels { pointer-events: auto; }
.region-label { cursor: pointer; }
.region-label-name { font-family: var(--serif); font-weight: 300; font-style: italic; font-size: 11px; fill: #241f1b; letter-spacing: -0.005em; paint-order: stroke; stroke: rgba(250,244,228,0.86); stroke-width: 2.6; transition: fill 0.25s ease; }
.region-label-iconic { font-family: var(--mono); font-size: 6px; fill: #5a5144; letter-spacing: 0.28em; text-transform: uppercase; opacity: 0.7; paint-order: stroke; stroke: rgba(250,244,228,0.78); stroke-width: 1.8; transition: fill 0.25s ease, opacity 0.25s ease; }
.region-label:hover .region-label-name { fill: var(--jungle); }
.region-label:hover .region-label-iconic { fill: var(--teak); opacity: 1; }
/* ============ TWO-MODE VISIBILITY ============ */
.gili-map.map-mode-overview .region-shape, .gili-map:not([class*="map-mode-region"]) .region-shape { pointer-events: auto; }
.gili-map.map-mode-overview .area-shape, .gili-map:not([class*="map-mode-region"]) .area-shape { pointer-events: none; opacity: 0; }
.gili-map.map-mode-overview .map-marker, .gili-map:not([class*="map-mode-region"]) .map-marker { pointer-events: none; opacity: 0; }
.gili-map.map-mode-overview .dive-annotation, .gili-map:not([class*="map-mode-region"]) .dive-annotation { opacity: 0; pointer-events: none; }
.gili-map.map-mode-overview .region-label, .gili-map:not([class*="map-mode-region"]) .region-label { opacity: 1; pointer-events: auto; }
.gili-map[class*="map-mode-region"] .region-shape { pointer-events: none; opacity: 0; }
.gili-map[class*="map-mode-region"] .region-label { opacity: 0; pointer-events: none; }
.gili-map[class*="map-mode-region"] .area-shape, .gili-map[class*="map-mode-region"] .map-marker, .gili-map[class*="map-mode-region"] .dive-annotation { opacity: 0; pointer-events: none; }
.gili-map.map-mode-region-trawangan .area-shape[data-region="trawangan"], .gili-map.map-mode-region-trawangan .map-marker[data-region="trawangan"], .gili-map.map-mode-region-trawangan .dive-annotation[data-region="trawangan"] { opacity: 1; pointer-events: auto; }
.gili-map.map-mode-region-meno .area-shape[data-region="meno"], .gili-map.map-mode-region-meno .map-marker[data-region="meno"], .gili-map.map-mode-region-meno .dive-annotation[data-region="meno"] { opacity: 1; pointer-events: auto; }
.gili-map.map-mode-region-air .area-shape[data-region="air"], .gili-map.map-mode-region-air .map-marker[data-region="air"], .gili-map.map-mode-region-air .dive-annotation[data-region="air"] { opacity: 1; pointer-events: auto; }
.gili-map[class*="map-mode-region"] .dive-annotation { pointer-events: none !important; }
.gili-map.map-mode-overview .poi-glyph, .gili-map:not([class*="map-mode-region"]) .poi-glyph { opacity: 0; }
.gili-map[class*="map-mode-region"] .poi-glyph { opacity: 0; }
.gili-map.map-mode-region-trawangan .poi-glyph[data-region="trawangan"], .gili-map.map-mode-region-meno .poi-glyph[data-region="meno"], .gili-map.map-mode-region-air .poi-glyph[data-region="air"] { opacity: 1; }
/* ---- v21: ghost neighbour islands at region zoom. Neighbour land drawn at full strength read as an
   artifact wherever a frame reveals it (e.g. Trawangan's east tip poking ~1.7 units past the meno
   frame's west edge); fading all non-selected land/lake/lanes/reefs turns any revealed neighbour —
   hairline sliver or whole island, at any stage aspect — into deliberate faded context. */
.island-body, .salt-lake, .salt-lake-label, .lane, .reef-line, .hill-zone, .hill-contour { transition: opacity 0.55s ease; }
.gili-map.map-mode-region-trawangan .island-body:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .island-body:not([data-region="meno"]), .gili-map.map-mode-region-air .island-body:not([data-region="air"]) { opacity: 0.42; }
.gili-map.map-mode-region-trawangan .salt-lake:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .salt-lake:not([data-region="meno"]), .gili-map.map-mode-region-air .salt-lake:not([data-region="air"]) { opacity: 0.38; }
.gili-map.map-mode-region-trawangan .salt-lake-label:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .salt-lake-label:not([data-region="meno"]), .gili-map.map-mode-region-air .salt-lake-label:not([data-region="air"]) { opacity: 0.42; }
.gili-map.map-mode-region-trawangan .hill-zone:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .hill-zone:not([data-region="meno"]), .gili-map.map-mode-region-air .hill-zone:not([data-region="air"]) { opacity: 0.2; }
.gili-map.map-mode-region-trawangan .hill-contour:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .hill-contour:not([data-region="meno"]), .gili-map.map-mode-region-air .hill-contour:not([data-region="air"]) { opacity: 0.18; }
.gili-map.map-mode-region-trawangan .lane:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .lane:not([data-region="meno"]), .gili-map.map-mode-region-air .lane:not([data-region="air"]) { opacity: 0.42; }
.gili-map.map-mode-region-trawangan .pier:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .pier:not([data-region="meno"]), .gili-map.map-mode-region-air .pier:not([data-region="air"]) { opacity: 0.42; }
.gili-map.map-mode-region-trawangan .reef-line:not([data-region="trawangan"]), .gili-map.map-mode-region-meno .reef-line:not([data-region="meno"]), .gili-map.map-mode-region-air .reef-line:not([data-region="air"]) { opacity: 0.13; }
.gili-map.map-mode-region-meno .volcano, .gili-map.map-mode-region-air .volcano { opacity: 0.35; }
/* ============ AREAS (level 2) ============ */
.area-shape { cursor: pointer; fill: #2f6657; fill-opacity: 0; stroke: #9d8658; stroke-opacity: 0; stroke-width: 0.34; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; transition: fill-opacity 0.3s ease, stroke-opacity 0.3s ease, stroke-width 0.3s ease; }
.area-shape:hover, .area-shape.peer-hover { fill-opacity: 0.08; stroke: #8f7448; stroke-opacity: 0.58; stroke-width: 0.42; stroke-dasharray: 4 3.5; }
.area-shape.active { fill: #2f6657; stroke: #2f6657; fill-opacity: 0.16; stroke-opacity: 0.82; stroke-dasharray: none; stroke-width: 0.72; filter: drop-shadow(0 0.7px 0 rgba(250,244,228,0.75)); }
/* ============ MARKERS ============ */
.map-marker { cursor: pointer; }
.map-marker-dot { fill: #b9532b; stroke: var(--paper-soft); stroke-width: 0.7; filter: drop-shadow(0 1px 1px rgba(42,36,32,0.22)); transition: fill 0.25s ease, r 0.35s cubic-bezier(0.34,1.56,0.64,1), filter 0.25s ease; }
.map-marker-ring { fill: none; stroke: #b9532b; stroke-width: 0.8; opacity: 0; }
.map-marker:hover .map-marker-dot, .map-marker.peer-hover .map-marker-dot, .map-marker.active .map-marker-dot { fill: var(--jungle); r: 2.2; }
.map-marker.active .map-marker-ring { opacity: 1; animation: pulseRing 2.4s infinite; }
.map-marker:hover .map-marker-ring { opacity: 1; animation: pulseRing 1.8s ease-out infinite; }
@keyframes pulseRing { 0% { r: 3; opacity: 0.5; } 100% { r: 12; opacity: 0; } }
.map-marker-label { font-family: var(--display); font-size: 3.9px; fill: #241f1b; letter-spacing: 0.22em; text-transform: uppercase; pointer-events: none; font-weight: 400; paint-order: stroke; stroke: rgba(250,244,228,0.82); stroke-width: 1.3; transition: fill 0.2s ease, opacity 0.18s ease; }
.map-marker.active .map-marker-label, .map-marker:hover .map-marker-label { fill: var(--jungle); font-weight: 500; }
/* ---- POI glyphs: tiny field-guide symbols, region zoom only, non-interactive ---- */
.poi-glyph { pointer-events: none; transition: opacity 0.35s ease; }
.poi-ink path, .poi-ink circle, .poi-ink ellipse, .poi-ink line { fill: none; stroke: #4a4238; stroke-width: 0.42; stroke-linecap: round; stroke-linejoin: round; opacity: 0.88; }
.poi-glyph-label { font-family: var(--mono); font-size: 2.7px; fill: #5a5144; letter-spacing: 0.2em; text-transform: uppercase; paint-order: stroke; stroke: rgba(250,244,228,0.85); stroke-width: 1.1; transition: opacity 0.18s ease; }
/* ============ DIVE-SITE ANNOTATIONS ============ */
.dive-annotations { pointer-events: none; }
.leader { stroke: var(--ink-dim); stroke-width: 0.3; opacity: 0.45; }
.leader-label { font-family: var(--serif); font-style: italic; font-weight: 300; font-size: 5px; fill: var(--ink-dim); letter-spacing: 0; }
.leader-sub { font-family: var(--mono); font-size: 3.2px; fill: var(--ink-faint); letter-spacing: 0.24em; text-transform: uppercase; }
/* ============ FLOATING LABEL ============ */
.floating-label { position: fixed; pointer-events: none; z-index: 4; font-family: var(--serif); font-style: italic; font-weight: 300; font-size: 18px; color: var(--ink); background: rgba(250,244,228,0.92); padding: 6px 14px; border: 1px solid rgba(184,164,120,0.58); border-radius: 8px; opacity: 0; transform: translate(-50%, -140%) translateY(-14px); transition: opacity 0.2s ease, transform 0.2s ease; white-space: nowrap; box-shadow: 0 12px 26px rgba(42,36,32,0.12); backdrop-filter: blur(10px); }
.floating-label::before { content: ''; position: absolute; bottom: -5px; left: 50%; transform: translateX(-50%) rotate(45deg); width: 8px; height: 8px; background: var(--paper-soft); border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.floating-label.visible { opacity: 1; transform: translate(-50%, -140%) translateY(-20px); }
svg text.chip-dodge { opacity: 0.12; transition: opacity 0.18s ease; }
/* ============ ZOOM ============ */
.zoom-controls { position: fixed; bottom: 140px; right: 48px; z-index: 6; display: flex; flex-direction: column; background: var(--paper-soft); border: 1px solid var(--line-2); box-shadow: 0 3px 10px rgba(42,36,32,0.06); }
.zoom-btn { width: 32px; height: 32px; background: transparent; border: none; border-bottom: 1px solid var(--line); color: var(--ink-dim); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; padding: 0; }
.zoom-btn:last-child { border-bottom: none; }
.zoom-btn:hover:not(:disabled) { background: var(--paper-warm); color: var(--jungle); }
.zoom-btn:disabled { opacity: 0.3; cursor: default; }
.zoom-btn:active { transform: scale(0.9); }
.zoom-btn svg { width: 12px; height: 12px; }
.zoom-level { font-family: var(--mono); font-size: 8px; letter-spacing: 0.14em; color: var(--ink-faint); text-align: center; padding: 4px 0; border-bottom: 1px solid var(--line); text-transform: uppercase; background: var(--paper-warm); }
/* ============ TAKEOVER ============ */
.takeover { position: fixed; inset: 0; z-index: 20; background: var(--paper); opacity: 0; pointer-events: none; transition: opacity 0.45s ease; overflow-y: auto; backdrop-filter: blur(10px); }
.takeover.open { opacity: 1; pointer-events: auto; }
.takeover::before { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0.3; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.16  0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0.04 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.takeover__close { position: fixed; top: 40px; right: 48px; z-index: 22; background: transparent; border: none; font-family: var(--mono); font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--ink-dim); cursor: pointer; padding: 10px 14px; transition: color 0.2s ease; }
.takeover__close:hover { color: var(--teak); }
.takeover__close span { margin-left: 10px; font-size: 12px; }
.takeover__folio { position: fixed; top: 40px; left: 48px; z-index: 22; font-family: var(--mono); font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--ink-faint); display: flex; align-items: center; gap: 10px; }
.takeover__folio em { color: var(--teak); font-style: normal; }
.takeover__hop {
  appearance: none; border: 1px solid var(--line-2, #c8b791); background: var(--paper, #f4ecdc);
  color: var(--ink-dim, #6b5f4f); font-family: var(--mono); font-size: 14px; line-height: 1;
  width: 28px; height: 28px; border-radius: 4px; cursor: pointer; padding: 0;
  display: inline-flex; align-items: center; justify-content: center;
  transition: border-color .15s, color .15s, background .15s;
}
.takeover__hop:hover { border-color: var(--teak, #b8612e); color: var(--teak-deep, #965025); background: var(--paper-soft, #faf4e4); }
.takeover__folio-name {
  color: var(--ink-dim, #6b5f4f);
  letter-spacing: 0.06em;
  text-transform: none;
  font-size: 11px;
  max-width: min(42vw, 280px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.takeover__article { position: relative; max-width: 720px; margin: 0 auto; padding: 140px 40px 120px; z-index: 21; }
.takeover__eyebrow { font-family: var(--mono); font-size: 10px; letter-spacing: 0.4em; text-transform: uppercase; color: var(--teak); margin-bottom: 36px; }
.takeover__name { font-family: var(--serif); font-weight: 300; font-style: italic; font-size: clamp(56px, 9vw, 112px); line-height: 0.92; letter-spacing: -0.025em; color: var(--ink); margin-bottom: 36px; }
.takeover__pullquote { font-family: var(--serif); font-weight: 300; font-style: italic; font-size: clamp(20px, 2.3vw, 26px); line-height: 1.4; color: var(--ink-dim); padding-left: 24px; border-left: 2px solid var(--teak); margin-bottom: 56px; max-width: 580px; }
.takeover__pullquote::before { content: '\201C'; }
.takeover__pullquote::after { content: '\201D'; }
.takeover__rule { width: 64px; height: 1px; background: var(--line-2); margin: 48px 0; }
.takeover__prose { font-family: var(--serif); font-weight: 300; font-size: 17px; line-height: 1.85; color: var(--ink); max-width: 620px; }
.takeover__prose p { margin-bottom: 1.3em; }
.takeover__prose p:first-child::first-letter { font-family: var(--serif); font-weight: 400; font-style: normal; font-size: 5.2em; float: left; line-height: 0.85; padding: 7px 14px 0 0; color: var(--jungle); }
.takeover__prose em { color: var(--jungle); font-style: italic; }
.takeover__prose strong { font-weight: 500; color: var(--ink); }
.takeover__stats { margin: 56px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 32px 48px; padding: 40px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); max-width: 620px; }
.takeover__stat-label { font-family: var(--mono); font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--ink-faint); margin-bottom: 8px; }
.takeover__stat-value { font-family: var(--serif); font-weight: 300; font-style: italic; font-size: 18px; color: var(--ink); line-height: 1.3; }
.takeover__tags { margin-top: 48px; font-family: var(--mono); font-size: 9px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--ink-dim); line-height: 2; }
.takeover__tags span { margin-right: 6px; }
.takeover__tags span + span::before { content: '\00B7'; color: var(--teak); margin-right: 10px; }
.takeover__end { display: flex; justify-content: center; margin-top: 72px; font-family: var(--serif); font-size: 18px; color: var(--ink-faint); letter-spacing: 0.6em; }
body.takeover-open .gili-map { filter: blur(6px) drop-shadow(0 8px 24px rgba(42,36,32,0.08)); transform: scale(0.98); transition: transform 0.6s ease, filter 0.6s ease; }
/* ============ RESPONSIVE ============ */
@media (max-width: 720px) {
  .frame__masthead { left: 22px; max-width: 250px; }
  .frame__name { font-size: 28px; }
  .frame__hint { left: 22px; font-size: 12px; }
  .frame__compass { display: none; }
  /* v19: compact scale bar returns on phones (discover; pricing modes cover it with the legend, same as desktop) */
  .frame__scale { bottom: 14px; left: 16px; gap: 8px; }
  .stage { padding: 120px 14px 40px; }
  .zoom-controls { bottom: 32px; right: 22px; }
  .takeover__close { top: 22px; right: 22px; }
  .takeover__folio { top: 22px; left: 22px; }
  .takeover__article { padding: 100px 24px 80px; }
  .takeover__name { font-size: clamp(42px, 12vw, 72px); }
  .takeover__stats { grid-template-columns: 1fr; }
}
@media (max-width: 760px) {
  .pagenav { top: 10px; width: calc(100vw - 20px); transition: opacity 0.35s ease, transform 0.35s ease; }
  .pagenav__inner { overflow-x: auto; grid-template-columns: repeat(4, minmax(88px, 1fr)); scrollbar-width: none; }
  .pagenav__inner::-webkit-scrollbar { display: none; }
  .pagenav__btn { padding: 8px 10px 7px; }
  .pagenav__label { font-size: 9px; }
  .pagenav__sub { font-size: 7px; }
  .subtabs { top: 66px; width: calc(100vw - 24px); }
  .subtabs__inner { justify-content: center; overflow-x: auto; }
  .frame__masthead { padding-top: 54px; top: 64px; }
  .frame__colophon { display: none; }
  .frame__breadcrumb { top: 68px; }
  body.map-region-open:not([data-mode="discover"]) .frame__breadcrumb { top: 118px; }
  body.map-region-open:not([data-mode="discover"]) .frame__masthead { opacity: 0; }
  .frame__hint { top: 236px; }
  .frame__legend { left: 14px; right: 118px; bottom: 14px; max-width: none; }
  body.takeover-open .pagenav { opacity: 0; pointer-events: none; transform: translateX(-50%) translateY(-130%); }
  body.takeover-open .subtabs { opacity: 0; pointer-events: none; }
}
@media (pointer: coarse) {
  .zoom-btn { width: 44px; height: 44px; }
  .zoom-btn svg { width: 15px; height: 15px; }
  .zoom-level { padding: 5px 0; }
  .breadcrumb-back { padding: 12px 10px; margin: -10px -6px; }
  .subtabs__btn { padding: 12px 13px 11px; }
  .takeover__close { padding: 16px 18px; }
}
/* ============ MOTION ============ */
.area-shape, .map-marker, .dive-annotation, .region-shape { transition: fill 0.18s ease, opacity 0.18s ease, stroke 0.18s ease, filter 0.18s ease, transform 0.18s ease; }
.area-shape:hover, .area-shape.active { filter: drop-shadow(0 8px 12px rgba(92,70,38,0.18)); stroke: rgba(96,69,35,0.66); stroke-width: 0.9; }
/* v21: no transform:scale on SVG dots — transform-origin defaults to user-space (0,0), which painted hovered dots ~28 units SE of their spot (blinking teal disc + hover flicker loop); the r 1.6->2.2 grow in the marker block is the intended effect */
.map-marker:hover .map-marker-dot, .map-marker.active .map-marker-dot { filter: drop-shadow(0 5px 10px rgba(116,62,31,0.28)); }
.dive-annotation.peer-hover .leader, .dive-annotation.active .leader { stroke: var(--jungle); stroke-width: 0.5; opacity: 0.9; }
.dive-annotation.peer-hover .leader-label, .dive-annotation.active .leader-label { fill: var(--jungle); font-weight: 500; }
@media (prefers-reduced-motion: no-preference) {
  .ocean-current { animation: currentDrift 34s linear infinite; }
  .ocean-current:nth-of-type(2) { animation-duration: 44s; animation-delay: -16s; }
  .ocean-current:nth-of-type(3) { animation-duration: 56s; animation-delay: -28s; }
  .reef-line { animation: currentDrift 64s linear infinite reverse; }
  .ferry-route { animation: currentDrift 90s linear infinite; }
  @keyframes currentDrift { to { stroke-dashoffset: -96; } }
  body:not(.intro-play) .frame__compass { animation: compassFloat 7s ease-in-out infinite; }
  @keyframes compassFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
  body.intro-play .pagenav         { animation: riseIn 0.9s cubic-bezier(0.22,1,0.36,1) 0.10s both; }
  body.intro-play .frame__masthead { animation: riseIn 0.9s cubic-bezier(0.22,1,0.36,1) 0.24s both; }
  body.intro-play .frame__colophon { animation: riseIn 0.9s cubic-bezier(0.22,1,0.36,1) 0.34s both; }
  body.intro-play .frame__hint     { animation: riseIn 0.9s cubic-bezier(0.22,1,0.36,1) 0.48s both; }
  body.intro-play .frame__scale, body.intro-play .frame__compass, body.intro-play .zoom-controls { animation: riseIn 0.9s cubic-bezier(0.22,1,0.36,1) 0.60s both; }
  body.intro-play .gili-map        { animation: mapReveal 1.5s cubic-bezier(0.22,1,0.36,1) 0.05s both; }
  body.intro-play .map-marker, body.intro-play .volcano { transform-box: fill-box; transform-origin: center; animation: markerPop 0.65s cubic-bezier(0.34,1.56,0.64,1) both; animation-delay: var(--pop, 0.8s); }
  body.intro-play .water-label, body.intro-play .feature-label, body.intro-play .hint-land-label, body.intro-play .salt-lake-label { animation: inkIn 1.6s ease 1.15s both; }
  @keyframes riseIn    { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes mapReveal { from { opacity: 0; transform: scale(0.984) translateY(6px); } to { opacity: 1; transform: none; } }
  @keyframes markerPop { from { opacity: 0; transform: scale(0.25); } to { opacity: 1; transform: scale(1); } }
  @keyframes inkIn     { from { opacity: 0; } }
  .frame__legend-row { animation: rowIn 0.45s cubic-bezier(0.22,1,0.36,1) both; }
  .frame__legend-row:nth-child(2) { animation-delay: 0.05s; }
  .frame__legend-row:nth-child(3) { animation-delay: 0.10s; }
  .frame__legend-row:nth-child(4) { animation-delay: 0.15s; }
  .frame__legend-row:nth-child(5) { animation-delay: 0.20s; }
  .frame__legend-row:nth-child(6) { animation-delay: 0.25s; }
  @keyframes rowIn { from { opacity: 0; transform: translateX(-6px); } }
  .takeover.open .takeover__article { animation: articleRise 0.65s cubic-bezier(0.22,1,0.36,1) both; }
  @keyframes articleRise { from { opacity: 0; transform: translateY(22px); } }
}
"""

# ================================================================ SVG STAGE
ISLANDS = ["trawangan", "meno", "air"]
REGION_META = {
  "trawangan": {"name": "Gili Trawangan", "vibe": "The lively one", "iconic": "tra_sentral", "iconic_display": "SENTRAL", "label": (176, 190), "iconic_dy": 13},
  "meno":      {"name": "Gili Meno",      "vibe": "The quiet one",  "iconic": "meno_lake",   "iconic_display": "SALT LAKE", "label": (312, 220), "iconic_dy": 13},
  "air":       {"name": "Gili Air",       "vibe": "The easy one",   "iconic": "air_harbour", "iconic_display": "HARBOUR", "label": (465, 242), "iconic_dy": 13},
}
# marker: key -> (x, y, LABEL, anchor, lx, ly)  (lx/ly = label pos)
PT = G["points"]; CENT = G["area_centroids"]
def _c(k): return CENT[k]
MARKERS = {
 "tra_harbour":   (PT["ferry_trawangan"][0], PT["ferry_trawangan"][1], "HARBOUR", "start", 6, 1.5),
 "tra_sentral":   (226.5, 204.5, "SENTRAL", "start", 5, 1.5),
 "tra_village":   (_c("tra_village")[0], _c("tra_village")[1], "KAMPUNG", "middle", 0, -5),
 "tra_northeast": (221.5, 181.0, "NORTH-EAST", "end", -5, 1.5),  # v7: label flipped inland; offshore NE water now carries the biorock cluster
 "tra_turtle":    (216.6, 147.5, "TURTLE POINT", "start", 5, 1.5),
 "tra_northend":  (168.0, 136.0, "NORTH END", "middle", 0, -5),
 "tra_sunset":    (134.0, 210.0, "SUNSET COAST", "end", -5, 1.5),
 "tra_hill":      (182.0, 244.0, "THE HILL", "middle", 0, 7),
 "tra_southend":  (176.0, 265.0, "SOUTH END", "middle", 0, 8),
 "meno_north":    (313.0, 152.0, "NORTH POINT", "middle", 0, -5),
 "meno_lake":     (PT["salt_lake_pt"][0], PT["salt_lake_pt"][1]+11, "SALT LAKE", "start", 5, 1.5),
 "meno_harbour":  (PT["ferry_meno"][0], PT["ferry_meno"][1], "HARBOUR", "start", 5, 1.5),
 "meno_west":     (287.8, 223.0, "WEST BEACH", "end", -5, 1.5),  # v20: moved S along the beach (was 283,208) to free the water over Meno Slope n2395669755
 "meno_south":    (316.0, 243.0, "SOUTH POINT", "middle", 0, 8),
 "air_harbour":   (PT["ferry_air"][0], PT["ferry_air"][1], "HARBOUR", "middle", 0, 9),
 "air_east":      (503.0, 238.0, "SUNRISE COAST", "start", 5, 1.5),
 "air_north":     (468.0, 204.0, "NORTH END", "middle", 0, -5),
 "air_west":      (433.0, 246.0, "SUNSET WEST", "end", -5, 1.5),
 "air_village":   (_c("air_village")[0], _c("air_village")[1], "KAMPUNG", "middle", 0, -4),
}
# dive annotations: (region, label, sub, label_x, label_y, anchor, site lat, lon)
# Site positions = OSM sport=scuba_diving nodes (pulled 2026-07-11, overpass-api.de):
#   Halik n2395669750 | Shark Point n2395669759 | Meno Wall n2395669756 | Bounty n2395669747
#   Turtle Heaven n4934705522 | Air Wall n2395669745 | Hans Reef n4582484893 | Frog Fish Point n2395669749
#   v17 (2026-07-11) adds: Jack Point n2395669751 | Manta Point n2395669753 | Mirkos Reef n2395669757 | Meno Corner n2395669754
#   v20 (2026-07-11) adds: Meno Slope n2395669755 (unblocked by moving the WEST BEACH marker south).
#   (Simons Reef / Segaluh / Malang lie far outside the region frames - kept archived in data/gili_dive.json.)
#   Nest Statues: NO OSM node - kept at v1 approximate spot off Meno west shore (BASK Nest sculpture).
# Labels sit in open water; leader line runs label -> site. v1 sites were directional guesses 106-1542 m off.
DIVES = [
 ("trawangan", "Halik Reef",    "DIVE SITE",  193, 97,  "middle", -8.33624, 116.03831),
 ("trawangan", "Shark Point",   "DIVE SITE",  97,  157, "middle", -8.34254, 116.02366),
 ("trawangan", "Jack Point",    "DIVE SITE",  108, 105, "middle", -8.33768, 116.02558),
 ("trawangan", "Manta Point",   "DIVE SITE",  110, 292, "middle", -8.36333, 116.02660),
 ("meno",      "Meno Wall",     "DIVE SITE",  262, 160, "end",    -8.34520, 116.04990),
 ("meno",      "Nest Statues",  "48 FIGURES", 268, 190, "end",    -8.35096, 116.05169),
 ("meno",      "Meno Slope",    "DIVE SITE",  262.5, 210, "end",  -8.3517823, 116.0500957),
 ("meno",      "Bounty Wreck",  "DIVE SITE",  269, 248, "end",    -8.35683, 116.05127),
 ("meno",      "Turtle Heaven", "DIVE SITE",  340, 140, "start",  -8.34246, 116.06058),
 ("meno",      "Mirkos Reef",   "DIVE SITE",  376, 199, "start",  -8.35108, 116.06572),
 ("meno",      "Meno Corner",   "DIVE SITE",  351, 265, "middle", -8.35887, 116.06259),
 ("air",       "Air Wall",      "DIVE SITE",  414, 209, "end",    -8.35284, 116.07383),
 ("air",       "Hans Reef",     "DIVE SITE",  504, 190, "start",  -8.34893, 116.08612),
 ("air",       "Frogfish Point","DIVE SITE",  513, 169, "middle", -8.34746, 116.08866),
]
AREA_TIERS = {
 "tra_harbour":"A","tra_sentral":"S","tra_northeast":"A","tra_turtle":"A","tra_northend":"B","tra_sunset":"A",
 "tra_hill":"E","tra_village":"D","tra_southend":"B",
 "meno_north":"C","meno_harbour":"B","meno_lake":"D","meno_west":"B","meno_south":"C",
 "air_harbour":"A","air_east":"B","air_north":"B","air_west":"C","air_village":"D",
}
BEACHFRONT_AREAS = ["tra_harbour","tra_sentral","tra_turtle","tra_northeast","tra_northend","tra_sunset","tra_southend",
                    "meno_north","meno_harbour","meno_west","meno_south",
                    "air_harbour","air_east","air_north","air_west"]

# --- POI glyphs (region-zoom detail layer). All positions verified via Overpass 2026-07-07
# (overpass.openstreetmap.fr, bbox -8.375,116.015,-8.320,116.110):
#   mosque_tra  = OSM w239384237  Masjid Agung Bai'tur Rahman (religion=muslim)
#   market_tra  = OSM n2380050408 amenity=marketplace -- the night-market plaza by the pier
#   cidomo_tra  = OSM n2380050293 amenity=taxi "Janur Cidomo" (horse-cart stand)
#   mosque_meno = OSM w245148978  "Nurul Ihsan" (religion=muslim)
#   turtle_meno = OSM n13981927001 tourism=attraction "Gili Meno Turtle Sanctuary"
#   mosque_air  = OSM w230689634  "Mesjid Nurul Yaqin" (religion=muslim)
PROJ = G["proj"]
def _ll(lat, lon):
    """lon/lat -> stage px (same projection as build_geometry, see geometry.json proj.note)."""
    x = (lon - PROJ["LON_W"]) / (PROJ["LON_E"] - PROJ["LON_W"]) * 700.0
    y = (PROJ["LAT_N"] - lat) / (PROJ["LAT_N"] - PROJ["LAT_S"]) * 500.0
    return round(x, 2), round(y, 2)
# (key, region, glyph, lat, lon, LABEL, anchor, ldx, ldy, gdx, gdy)
# gdx/gdy = small pixel declutter nudge of the glyph itself (lat/lon stays the source of truth)
POIS = [
 ("mosque_tra",  "trawangan", "mosque", -8.35027, 116.04311, "MASJID AGUNG",     "start", 3.0, 1.0,  0.0,  0.0),
 ("market_tra",  "trawangan", "market", -8.35263, 116.04341, "NIGHT MARKET",     "start", 3.2, -0.4, 0.0, -0.5),
 ("cidomo_tra",  "trawangan", "cidomo", -8.35292, 116.04384, "CIDOMO STAND",     "start", 3.2, 2.4,  0.0,  0.9),
 ("mosque_meno", "meno",      "mosque", -8.35259, 116.05653, "MASJID",           "start", 3.0, 1.0,  0.0,  0.0),
 ("turtle_meno", "meno",      "turtle", -8.35650, 116.06140, "TURTLE SANCTUARY", "start", 3.4, 1.0,  0.0,  0.0),
 ("mosque_air",  "air",       "mosque", -8.36029, 116.08220, "MASJID",           "end",  -3.0, 1.0,  0.0,  0.0),
 # v7 (2026-07-10): the two OSM-mapped ocean swings on the sunset side, both at the
 # waterline (0.2-0.5 px offshore vs coast path -- correct, they stand in the shallows).
 #   swing_ombak = OSM n4295458689 tourism=viewpoint "Ombak swing" (west coast)
 #   swing_south = OSM n4805116522 tourism=attraction "Swing" (SW corner; generic
 #                 descriptive label OCEAN SWING, no proper name in OSM)
 ("swing_ombak", "trawangan", "swing",  -8.349808, 116.027974, "OMBAK SWING",     "end", -3.2, 1.0, -1.3,  0.0),
 ("swing_south", "trawangan", "swing",  -8.361119, 116.033339, "OCEAN SWING",     "end", -3.2, -0.6, -0.6, 1.2),
]
POI_GLYPHS = {
 "mosque": '<path d="M -1.5 1 L 1.5 1"/><path d="M -1.05 1 L -1.05 0.5 C -1.05 -0.45 -0.3 -0.5 0 -1.1 C 0.3 -0.5 1.05 -0.45 1.05 0.5 L 1.05 1"/><line x1="0" y1="-1.35" x2="0" y2="-1.75"/>',
 "market": '<path d="M -1.7 -0.3 L -1.3 -1.05 L 1.3 -1.05 L 1.7 -0.3 Z"/><path d="M -1.35 -0.3 L -1.35 1.05 M 1.35 -0.3 L 1.35 1.05"/><path d="M -0.55 1.05 L -0.55 0.2 L 0.55 0.2 L 0.55 1.05"/>',
 "cidomo": '<path d="M -1.5 -0.7 C -0.8 -1.3 0.8 -1.3 1.5 -0.7"/><circle cx="0" cy="0.55" r="0.85"/><path d="M 0 -0.3 L 0 1.4 M -0.85 0.55 L 0.85 0.55"/><path d="M 0.85 0.55 L 1.8 0.3"/>',
 "turtle": '<ellipse cx="0" cy="0" rx="1.15" ry="0.82"/><circle cx="1.48" cy="-0.05" r="0.3"/><path d="M -0.8 0.72 L -1.25 1.1 M 0.55 0.78 L 0.85 1.18 M -0.8 -0.72 L -1.25 -1.1 M 0.55 -0.78 L 0.85 -1.18"/>',
 "swing":  '<path d="M -1.5 1.2 L -0.9 -1.2 L 0.9 -1.2 L 1.5 1.2"/><path d="M -0.4 -1.2 L -0.4 0.4 M 0.4 -1.2 L 0.4 0.4"/><line x1="-0.75" y1="0.4" x2="0.75" y2="0.4"/>',
}

# --- Biorock reef-restoration structures (Gili Eco Trust program), verified via
# Overpass 2026-07-10 (overpass-api.de, bbox -8.375,116.015,-8.320,116.110):
# 18 named nodes off Trawangan's NE/east shore, all 2.4-6.4 px offshore (shapely-checked).
#   NE snorkel group (5): n4813305042 Vila Almarick, n4813305043 Bale Sampan,
#     n4813305044 Samba Vilas, n4813305045 Trawangan Dive, n4813305046 Gili Divers.
#   East-strip group (13): n4830320790-800 (Sama Sama Vespa, Vila Ombak Tunnel,
#     The Beach House, Tir Na Nog/Manta shallow+deep, Big Bubble x2, Dive Central x2,
#     Blue Marlin x2), n4813305041 Scally Wags, n4712899630 Vila Ombak Lantern.
# Drawn as tiny dome ticks, display-deduped to >=2 px spacing (shallow/deep pairs of the
# same shop are ~0.3-0.9 px apart at map scale); one caption per group, set in open water.
BIOROCK_NODES = {
 "trawangan": [
  (-8.346117, 116.043385), (-8.347966, 116.043853), (-8.348153, 116.043935),
  (-8.349036, 116.044283), (-8.349570, 116.044460),
  (-8.355626, 116.043197), (-8.355642, 116.043333), (-8.355951, 116.043205),
  (-8.355978, 116.043074), (-8.356680, 116.042908), (-8.356667, 116.043015),
  (-8.357341, 116.042492), (-8.357346, 116.042553), (-8.357655, 116.042361),
  (-8.358287, 116.042320), (-8.358998, 116.042257), (-8.359006, 116.042299),
  (-8.359048, 116.042192),
 ],
}
BIOROCK_MIN_SPACING = 2.0  # px between kept chart ticks
BIOROCK_GLYPH = '<path d="M -0.75 0.42 C -0.75 -0.55 0.75 -0.55 0.75 0.42"/><line x1="-1.02" y1="0.42" x2="1.02" y2="0.42"/>'
BIOROCK_CAPTIONS = [  # (region, x, y, TEXT, anchor)
 ("trawangan", 235.2, 183.0, "BIOROCK REEFS", "start"),
 ("trawangan", 225.5, 246.0, "BIOROCK REEFS", "start"),
]
def _biorock_ticks(reg):
    kept = []
    for lat, lon in BIOROCK_NODES.get(reg, []):
        x, y = _ll(lat, lon)
        if all((x - kx) ** 2 + (y - ky) ** 2 >= BIOROCK_MIN_SPACING ** 2 for kx, ky in kept):
            kept.append((round(x, 2), round(y, 2)))
    return kept


# --- ferry crossing-time labels (overview furniture). Public-boat consensus bands,
#     verified 2026-07-07: Bangsal-Air 15-20 min, Bangsal-Meno 25-30 min,
#     Bangsal-Trawangan 30-45 min (sources in IMPROVEMENTS.md v5).
#     (route name in G["ferries"], LABEL, arc-length fraction along path, perp offset px)
FERRY_TIMES = [
    ("Gili Trawangan - Bangsal", "30\u201345 min", 0.30, 2.6),  # 0.42 until v6; moved toward Bangsal to clear the island-hopping label pocket
    ("Gili Meno - Bangsal",      "25\u201330 min", 0.42, 2.6),
    ("Gili Air - Bangsal",       "15\u201320 min", 0.50, 2.6),
    # speedboat transfers from Teluk Nare, the charter harbour ~2 km south of Bangsal
    # (terminus just off-canvas): OSM w1389396281 duration=0:10 + 2025-26 web sources
    # give 10-15 min (see IMPROVEMENTS.md v10). frac 0.37 = open water south of Air.
    ("Teluk Nare - Gili Trawangan", "teluk nare speedboat \u00b7 10\u201315 min", 0.37, 2.6),
]

def _along(path_d, frac, off):
    """Point at arc-length fraction `frac` of an M/L path, nudged `off` px to the
    visually upper side of the line; returns (x, y, angle_deg) with angle in
    (-90, 90] so rotated text always reads left-to-right."""
    nums = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", path_d)]
    pts = list(zip(nums[0::2], nums[1::2]))
    segs = [(pts[i], pts[i + 1], math.dist(pts[i], pts[i + 1])) for i in range(len(pts) - 1)]
    total = sum(s[2] for s in segs)
    target = frac * total
    for i, (a, b, ln) in enumerate(segs):
        if target <= ln or i == len(segs) - 1:
            t = min(target / ln, 1.0)
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            dx, dy = b[0] - a[0], b[1] - a[1]
            if dx < 0: dx, dy = -dx, -dy          # read left-to-right
            ang = math.degrees(math.atan2(dy, dx))
            ux, uy = dx / ln, dy / ln
            px_, py_ = uy, -ux                     # unit perpendicular
            if py_ > 0: px_, py_ = -px_, -py_      # pick the upper side
            return round(x + px_ * off, 2), round(y + py_ * off, 2), round(ang, 1)
        target -= ln

def svg_stage():
    s = []
    A = s.append
    A('<main class="stage">')
    A('<svg class="gili-map map-mode-overview" id="giliMap" viewBox="0 0 700 500" xmlns="http://www.w3.org/2000/svg">')
    A('<defs>')
    # Ocean gradients: ALWAYS userSpaceOnUse + absolute cx/cy/r (never % / OBB).
    # % gradients evaporate under region zoom; paper-tone wash was a build regression.
    A('<radialGradient id="oceanWash" gradientUnits="userSpaceOnUse" cx="340" cy="250" r="520">')
    A('<stop offset="0%" stop-color="#6aadc0"/><stop offset="30%" stop-color="#4a91a8"/><stop offset="58%" stop-color="#357892"/><stop offset="82%" stop-color="#2a6278"/><stop offset="100%" stop-color="#1a4558"/>')
    A('</radialGradient>')
    A('<radialGradient id="oceanShallow" gradientUnits="userSpaceOnUse" cx="340" cy="250" r="200">')
    A('<stop offset="0%" stop-color="#7ec4b8" stop-opacity="0.28"/><stop offset="40%" stop-color="#5aadc0" stop-opacity="0.14"/><stop offset="75%" stop-color="#3d8fa8" stop-opacity="0.05"/><stop offset="100%" stop-color="#357892" stop-opacity="0"/>')
    A('</radialGradient>')
    A('<radialGradient id="oceanHorizon" gradientUnits="userSpaceOnUse" cx="340" cy="70" r="620">')
    A('<stop offset="0%" stop-color="#9ecfe0" stop-opacity="0.28"/><stop offset="50%" stop-color="#5a9bb0" stop-opacity="0.08"/><stop offset="100%" stop-color="#1e4a5c" stop-opacity="0"/>')
    A('</radialGradient>')
    A('<linearGradient id="oceanVignette" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="500">')
    A('<stop offset="0%" stop-color="#143848" stop-opacity="0.14"/><stop offset="45%" stop-color="#2a5a72" stop-opacity="0"/><stop offset="100%" stop-color="#0f3040" stop-opacity="0.22"/>')
    A('</linearGradient>')
    A('<pattern id="oceanWaves" x="0" y="0" width="48" height="24" patternUnits="userSpaceOnUse">')
    A('<path d="M 0 12 Q 6 8 12 12 T 24 12 T 36 12 T 48 12" fill="none" stroke="#e8f4f6" stroke-width="0.55" opacity="0.20"/>')
    A('<path d="M 0 18 Q 6 14 12 18 T 24 18 T 36 18 T 48 18" fill="none" stroke="#b8dce6" stroke-width="0.4" opacity="0.14"/>')
    A('<path d="M -4 6 Q 2 2 8 6 T 20 6 T 32 6 T 44 6 T 56 6" fill="none" stroke="#d0eaf0" stroke-width="0.35" opacity="0.10"/>')
    A('</pattern>')
    A('<pattern id="oceanRipple" x="0" y="0" width="72" height="40" patternUnits="userSpaceOnUse">')
    A('<path d="M 0 20 C 8 14 16 14 24 20 S 40 26 48 20 S 64 14 72 20" fill="none" stroke="#ffffff" stroke-width="0.5" opacity="0.09"/>')
    A('<path d="M 0 32 C 10 28 18 28 28 32 S 46 36 56 32 S 68 28 72 32" fill="none" stroke="#c5e4ec" stroke-width="0.4" opacity="0.08"/>')
    A('</pattern>')
    A('<linearGradient id="islandGradient" x1="120" y1="120" x2="520" y2="300" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#efe4c4"/><stop offset="42%" stop-color="#d8cc9b"/><stop offset="72%" stop-color="#ecd8ab"/><stop offset="100%" stop-color="#f6ebcf"/></linearGradient>')
    A('<radialGradient id="hillGradient" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#8fa06f" stop-opacity="0.6"/><stop offset="60%" stop-color="#b9b27c" stop-opacity="0.34"/><stop offset="100%" stop-color="#d8c796" stop-opacity="0.04"/></radialGradient>')
    A('<radialGradient id="coastalGlow" cx="50%" cy="50%" r="58%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0"/><stop offset="72%" stop-color="#f7e9be" stop-opacity="0.1"/><stop offset="100%" stop-color="#f9f0d0" stop-opacity="0.62"/></radialGradient>')
    A('<pattern id="landTexture" x="0" y="0" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M 0 9 C 4 7 7 7 11 9 S 16 11 18 9" fill="none" stroke="#705f3f" stroke-width="0.25" opacity="0.38"/><circle cx="4" cy="4" r="0.25" fill="#705f3f" opacity="0.32"/><circle cx="14" cy="13" r="0.22" fill="#705f3f" opacity="0.26"/></pattern>')
    A('<filter id="islandShadow" x="-5%" y="-5%" width="110%" height="115%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dx="0" dy="2.2" result="offsetBlur"/><feComponentTransfer><feFuncA type="linear" slope="0.28"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>')
    A('<pattern id="dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.3" fill="#6b5f4f" opacity="0.12"/></pattern>')
    clip = " ".join(f'<path d="{G["islands"][k]}"/>' for k in ISLANDS)
    A(f'<clipPath id="giliLandClip">{clip}</clipPath>')
    A('</defs>')
    # NOTE: explicit user-unit coords + oversized rects — never width="100%" or % gradients.
    # Percentage rects resolve against the *current viewBox* and shrink under region zoom.
    A('<g class="ocean-stack" aria-hidden="true" pointer-events="none">')
    A('<rect class="ocean-wash" x="-400" y="-400" width="1500" height="1300"/>')
    A('<rect class="ocean-horizon" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanHorizon)"/>')
    A('<ellipse class="ocean-shallow-ring" cx="340" cy="250" rx="210" ry="175" fill="url(#oceanShallow)"/>')
    A('<rect class="ocean-wave-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanWaves)"/>')
    A('<rect class="ocean-ripple-tex" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanRipple)"/>')
    A('<rect class="ocean-vignette" x="-400" y="-400" width="1500" height="1300" fill="url(#oceanVignette)"/>')
    A('<g class="ocean-swells">')
    A('<path class="ocean-swell" d="M -40 40 C 100 20 250 55 400 35 S 580 20 800 50"/>')
    A('<path class="ocean-swell s2" d="M -50 280 C 120 255 300 300 480 270 S 680 255 850 290"/>')
    A('<path class="ocean-swell s3" d="M -30 500 C 140 480 320 520 500 495 S 700 480 850 510"/>')
    A('</g>')
    A('</g>')
    A('<path class="ocean-current" d="M 60 96 C 180 66 300 76 410 100 S 590 130 665 102"/>')
    A('<path class="ocean-current" d="M 70 420 C 190 388 320 396 440 416 S 610 436 676 408"/>')
    A('<path class="ocean-current" d="M 252 300 C 300 330 380 336 430 312 S 520 292 570 318"/>')
    A('<rect x="-400" y="-400" width="1500" height="1300" fill="url(#dots)" opacity="0.48"/>')
    A('<text class="water-label" x="330" y="78" text-anchor="middle">Bali Sea</text>')
    A('<text class="water-label" x="150" y="432" text-anchor="middle">Lombok Strait</text>')
    # Lombok hint land
    for hp in G["lombok_hints"]:
        A(f'<path class="hint-land" d="{hp}"/>')
    A('<text class="hint-land-label" x="648" y="330" text-anchor="middle">LOMBOK</text>')
    A('<text class="hint-land-label" x="614" y="296" text-anchor="middle" font-size="5.5" letter-spacing="0.22em">SIRE</text>')
    A('<text class="hint-land-label" x="642" y="342" text-anchor="middle" font-size="5" letter-spacing="0.2em" opacity="0.5">KEC. PEMENANG</text>')
    # ferry routes + per-route public-boat crossing times (sources logged in
    # IMPROVEMENTS.md 2026-07-07 v5; consensus bands from lomboknetwork.net,
    # bluemarlindive.com, next-level-scuba.com, gili-islandtransfers.com)
    ROUTE_CLS = {"Island Hopping": "ferry-route hop-route",
                 "Teluk Nare - Gili Trawangan": "ferry-route speed-route"}
    for name, p in G["ferries"].items():
        A(f'<path class="{ROUTE_CLS.get(name, "ferry-route")}" d="{p}"/>')
    for name, label, frac, off in FERRY_TIMES:
        x, y, ang = _along(G["ferries"][name], frac, off)
        A(f'<text class="ferry-label ferry-time" x="{x}" y="{y}" text-anchor="middle" transform="rotate({ang} {x} {y})">{label}</text>')
    # island-hopping boat (OSM w240895492, route=ferry "Island Hopping", Trawangan-Meno-Air;
    # schedule verified 2026-07-07: 2x/day morning & afternoon, lomboknetwork.net - see IMPROVEMENTS.md v5/v6).
    # frac 0.753 = first half of the southern dip between Meno and Air; clean water in the v6 render.
    hx, hy, hang = _along(G["ferries"]["Island Hopping"], 0.753, 2.6)
    A(f'<text class="ferry-label ferry-time" x="{hx}" y="{hy}" text-anchor="middle" transform="rotate({hang} {hx} {hy})">island hopping \u00b7 2\u00d7/day</text>')
    bx, by = G["points"]["bangsal"]
    A(f'<g class="bangsal"><line class="pier" x1="{bx-3}" y1="{by}" x2="{bx+3}" y2="{by}"/><text class="hint-land-label" x="{bx+1}" y="{by+11}" text-anchor="middle" font-size="5.5">BANGSAL</text><text class="ferry-label" x="{bx+1}" y="{by+19}" text-anchor="middle">public boats · depart when full</text></g>')
    # land textures clipped
    A('<g clip-path="url(#giliLandClip)">')
    A('<rect class="land-wash" x="110" y="110" width="420" height="200"/>')
    A(f'<path class="hill-zone" data-region="trawangan" d="{G["areas"]["tra_hill"]}"/>')
    A('<ellipse class="hill-contour" data-region="trawangan" cx="176" cy="236" rx="17" ry="10"/>')
    A('<ellipse class="hill-contour" data-region="trawangan" cx="176" cy="235" rx="9" ry="5"/>')
    A('</g>')
    # reefs
    for k in ISLANDS:
        A(f'<path class="reef-line" data-region="{k}" d="{G["reefs"][k]}"/>')
    # island bodies
    for k in ISLANDS:
        A(f'<path class="island-body" data-region="{k}" d="{G["islands"][k]}"/>')
    # salt lake
    A(f'<path class="salt-lake" data-region="meno" d="{G["salt_lake"]}"/>')
    slx, sly = G["points"]["salt_lake_pt"]
    A(f'<text class="salt-lake-label" data-region="meno" x="{slx}" y="{sly-6.5}" text-anchor="middle">danau asin</text>')
    # piers
    for p in G["piers"]:
        # v21: tag piers by island via x of the path origin (tra <235 <= meno < 400 <= air) so region-zoom ghosting covers them
        _px = float(re.match(r'M\s*([0-9.]+)', p).group(1))
        _pr = 'trawangan' if _px < 235 else ('meno' if _px < 400 else 'air')
        A(f'<path class="pier" data-region="{_pr}" d="{p}"/>')
    # lanes
    A('<g clip-path="url(#giliLandClip)" class="lanes">')
    for k in ISLANDS:
        if G["lanes"][k]:
            A(f'<path class="lane" data-region="{k}" d="{G["lanes"][k]}"/>')
    A('</g>')
    # the hill (volcano-style glyph)
    px, py = G["points"]["peak_bukit"]
    A(f'<g class="volcano" data-peak="bukit"><path class="volcano-shadow" d="M {px+1} {py-3.2} L {px+5.6} {py+2.6} L {px-3.6} {py+2.6} Z"/><path class="volcano-peak" d="M {px} {py-5.2} L {px+4.6} {py+0.6} L {px-4.6} {py+0.6} Z"/><line class="volcano-ridge" x1="{px}" y1="{py-5.2}" x2="{px-1.4}" y2="{py+0.6}"/><text class="volcano-label" x="{px-2}" y="{py-10.5}" text-anchor="middle">Bukit Trawangan</text><text class="volcano-elev" x="{px-2}" y="{py-6.8}" text-anchor="middle">&#8776;80 m</text></g>')
    # region polygons
    A('<g class="region-shapes">')
    for k in ISLANDS:
        A(f'<path class="region-shape" data-region="{k}" onclick="selectRegion(\'{k}\')" d="{G["islands"][k]}"/>')
    A('</g>')
    # area polygons
    A('<g class="area-shapes">')
    for ak, path in G["areas"].items():
        reg = G["area_island"][ak]
        A(f'<path class="area-shape" data-area="{ak}" data-region="{reg}" data-tier="{AREA_TIERS[ak]}" onclick="selectArea(\'{ak}\')" d="{path}"/>')
    A('</g>')
    # POI glyphs (decorative detail, region zoom only; drawn under markers)
    A('<g class="poi-glyphs">')
    for pk, reg, glyph, plat, plon, lab, anchor, ldx, ldy, gdx, gdy in POIS:
        px, py = _ll(plat, plon)
        px = round(px + gdx, 2); py = round(py + gdy, 2)
        A(f'<g class="poi-glyph" data-poi="{pk}" data-region="{reg}"><g class="poi-ink" transform="translate({px} {py})">{POI_GLYPHS[glyph]}</g><text class="poi-glyph-label" x="{round(px + ldx, 2)}" y="{round(py + ldy, 2)}" text-anchor="{anchor}">{lab}</text></g>')
    # biorock reef ticks + group captions (non-interactive, same show/hide rules)
    for reg in ISLANDS:
        ticks = _biorock_ticks(reg)
        if not ticks:
            continue
        tg = "".join(f'<g class="poi-ink" transform="translate({x} {y})">{BIOROCK_GLYPH}</g>' for x, y in ticks)
        A(f'<g class="poi-glyph" data-poi="biorock_{reg}" data-region="{reg}">{tg}</g>')
    for reg, cx, cy, txt, anchor in BIOROCK_CAPTIONS:
        A(f'<g class="poi-glyph" data-region="{reg}"><text class="poi-glyph-label" x="{cx}" y="{cy}" text-anchor="{anchor}">{txt}</text></g>')
    A('</g>')
    # markers
    for ak, (x, y, lab, anchor, dx, dy) in MARKERS.items():
        reg = G["area_island"][ak]
        A(f'<g class="map-marker" data-area="{ak}" data-region="{reg}" onclick="selectArea(\'{ak}\')"><circle class="map-marker-ring" cx="{x}" cy="{y}"/><circle class="map-marker-dot" cx="{x}" cy="{y}" r="1.6"/><text class="map-marker-label" x="{x+dx}" y="{y+dy}" text-anchor="{anchor}">{lab}</text></g>')
    # dive annotations
    A('<g class="dive-annotations">')
    for reg, lab, sub, lx, ly, anchor, slat, slon in DIVES:
        tx, ty = _ll(slat, slon)
        ax = lx + (2 if anchor == "end" else (-2 if anchor == "start" else 0))
        A(f'<g class="dive-annotation" data-region="{reg}"><line class="leader" x1="{ax}" y1="{ly-1.5}" x2="{tx}" y2="{ty}"/><text class="leader-label" x="{lx}" y="{ly}" text-anchor="{anchor}">{lab}</text><text class="leader-sub" x="{lx}" y="{ly+4.5}" text-anchor="{anchor}">{sub}</text></g>')
    A('</g>')
    # region labels
    A('<g class="region-labels">')
    for k in ISLANDS:
        m = REGION_META[k]
        x, y = m["label"]
        A(f'<g class="region-label" data-region="{k}" onclick="selectRegion(\'{k}\')"><text class="region-label-name" x="{x}" y="{y}" text-anchor="middle">{m["name"]}</text><text class="region-label-iconic" x="{x}" y="{y+m["iconic_dy"]}" text-anchor="middle">{m["iconic_display"]}</text></g>')
    A('</g>')
    A('</svg>')
    A('</main>')
    return "\n".join(s)

# ================================================================ CONTENT
AREAS_JS = {
 "tra_harbour": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "The Harbour",
  "vibe": "\"Every island story starts on this jetty.\"",
  "story": "Every fast-boat from Bali and every wooden outrigger from Bangsal noses in here — the public boats simply leave when they are full, and full is a number the crew feels rather than counts. What meets you is the whole island in fifty metres: porters, <em>cidomo</em> ponies stamping in the shade, dive shops stacked two deep along the sand, and the <em>pasar malam</em> food court beside the jetty firing its grills before the last boat of the day is tied off. There are no cars and no motorbikes anywhere in the Gilis, so even this, the busiest corner of the three islands, runs at the speed of a handcart. South of the jetty the shore cools degree by degree into dive lodges and long-lunch restaurants.",
  "stats": [["Character","Jetty · dive row · arrivals"],["Boats","Bangsal 15–30 min · Bali 2–2.5 h"],["Beach","East-facing, boats moored offshore"],["Typical buyer","Dive operators, STR investors"]],
  "tags": ["Fast-boats","Dive schools","Cidomo queue","Arrivals"]
 },
 "tra_sentral": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "Sentral Strip",
  "vibe": "\"One sandy street with the volume turned up.\"",
  "story": "North of the jetty the island's one real street unrolls along the sand: the night-market plaza and its charcoal smoke, money changers, ticket touts, boutiques, and bars that hand you a bucket and a sunset in the same motion. The grand mosque holds the middle of the strip and pauses the music five times a day — the one authority every bar on the island answers to. The strip has grown up: cocktail lists now outnumber the buckets, and the divers who came for a week and stayed a decade run half the shopfronts. This is the most expensive commercial sand in the three islands, priced by the metre of street frontage.",
  "stats": [["Character","Main strip · night market"],["Rhythm","Market smoke at dusk, music till late"],["Beach","Swimmers north, moorings south"],["Typical buyer","Bar & boutique-hotel capital"]],
  "tags": ["Nightlife","Night market","Shopfronts","Street frontage"]
 },
 "tra_turtle": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "Turtle Point",
  "vibe": "\"Green turtles graze a few metres off the sand.\"",
  "story": "At the island's north-east tip the beach clubs stop, hand-painted <em>turtle point</em> signs start, and the lagoon floor turns to seagrass — which is the whole story, because green turtles graze it all day, often in water barely past your knees. It is the most reliable wild-animal encounter in the three islands: rent a mask from one of the shacks, wade out over the flat, and wait. The point itself is a sandy corner between two moods of coastline — the busy swimming beach behind, the empty north shore ahead — and on land there is almost nothing but the signs, a few loungers and a handful of small stays that trade entirely on what swims past their doorstep.",
  "stats": [["Character","Signposted turtle corner"],["Snorkel","Green turtles on the seagrass flat"],["Water","Knee-to-chest shallows, drop-off beyond"],["Typical buyer","Boutique stay operators"]],
  "tags": ["Green turtles","Seagrass","Snorkel shacks","North-east tip"]
 },
 "tra_village": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "Kampung Trawangan",
  "vibe": "\"The island the day-trippers walk straight past.\"",
  "story": "One lane back from the strip the music stops and the island becomes itself: sandy alleys, the big mosque calling before dawn, kids racing bicycles between homestay walls, laundry lines strung villa to villa. This is where the Sasak families who own the land actually live, and where most of the island's leases are signed over coffee rather than over counters. Guesthouses here cost half the beachfront rate and put you closer to the real economy of the island — the one that runs on horse feed, boat fuel and family.",
  "stats": [["Character","Local village · sandy lanes"],["Boats","5 min walk to the harbour"],["Beach","None — interior"],["Typical buyer","Long-stay renters, homestay operators"]],
  "tags": ["Local life","Homestays","Quiet by 10pm","Value"]
 },
 "tra_northeast": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "North-East Beach",
  "vibe": "\"The swimming coast, one beach club quieter each step.\"",
  "story": "The white-sand stretch running north from the strip is the island's swimming coast — sandy entries, the reef drop-off a short swim from shore, and turtles commuting past between the seagrass beds at either end of it. Beach clubs thin out as you walk north, each one a little quieter than the last, until the loungers give way to casuarina shade and the snorkellers have the drop-off to themselves. Most of the island's mid-range resort row sits just behind the beach.",
  "stats": [["Character","Swimming beach · resort row"],["Snorkel","House-reef drop-off off the sand"],["Beach","Best sand on the island"],["Typical buyer","Boutique resort, premium STR"]],
  "tags": ["Swimming","Snorkelling","Beach clubs","Resorts"]
 },
 "tra_northend": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "North End",
  "vibe": "\"The far side of the party, all casuarina and hush.\"",
  "story": "Keep walking and the island simply runs out of noise. The north end is barefoot-luxe territory — a handful of quiet resorts and private villas under the trees, a beach that faces the open Bali Sea, and the offshore reefs of <em>Halik</em> where the dive boats idle at first light. At night the only glow is phosphorescence and the far lights of the strip, a forty-minute walk or a ten-minute cidomo ride away. The gap between party and peace, measured in sand.",
  "stats": [["Character","Quiet resorts · open-sea beach"],["Dive","Halik & Shark Point reefs offshore"],["Beach","Wilder, current-brushed"],["Typical buyer","Second-home owners, retreat operators"]],
  "tags": ["Seclusion","Dive reefs","Barefoot luxe","Stars"]
 },
 "tra_sunset": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "Sunset Coast",
  "vibe": "\"Ocean swings, and Bali's volcanoes for a backdrop.\"",
  "story": "The west coast owns the island's most photographed hour. Wooden swings stand out in the shallows, and every evening a slow congregation forms to watch the sun drop directly behind <em>Gunung Agung</em>, Bali's great volcano silhouetted across the strait. The bars here are looser and lower-key than the strip — bean bags, reggae at conversation volume, salt-rimmed everything — and by ten the coast has gone dark again. Villas on this side trade the harbour's convenience for the view, and most buyers consider it a fair exchange.",
  "stats": [["Character","Sunset bars · ocean swings"],["View","Gunung Agung across the Lombok Strait"],["Beach","Coral-pebble entries, calm evenings"],["Typical buyer","View-led villa buyers, honeymoon STR"]],
  "tags": ["Sunsets","Swings","Agung view","Low-key bars"]
 },
 "tra_hill": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "Bukit Trawangan",
  "vibe": "\"Sixty metres of altitude, the only hill in the Gilis.\"",
  "story": "The archipelago is pancake-flat except for this one modest rise in Trawangan's south — some eighty metres of scrubby hill that earns its keep twice a day. At dawn the east slope frames <em>Rinjani</em>, Lombok's 3,726-metre volcano, rising out of the strait; at dusk the west side hands the show to Bali's Agung. A rusting Japanese gun emplacement from the war still sits near the top, half-swallowed by cactus. The land up here is the cheapest on the island and the views are the most expensive — a gap that has not gone unnoticed.",
  "stats": [["Character","Scrub hill · twin viewpoints"],["Sunrise","Rinjani, dead ahead"],["Sunset","Agung, behind Bali"],["Typical buyer","View-plot speculators, eco-builds"]],
  "tags": ["Viewpoints","History","Cheap land","Cactus"]
 },
 "tra_southend": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI TRAWANGAN",
  "name": "South End",
  "vibe": "\"Villas, walls of coral, and the quiet back door.\"",
  "story": "The southern rim wraps from the last strip bars around to the bottom of the sunset coast — a curve of guesthouses, private villas and slow warungs where the island's two moods blur together. The fringing reef pinches close to shore here, and the channel between Trawangan and Meno runs fast and clear, which is why the freedivers and the spearfishing charters favour this corner. It is the part of the island that feels most like the Gilis did fifteen years ago: half-built dreams, hammocks, an economy of nods.",
  "stats": [["Character","Mixed villas · slow warungs"],["Water","Fast, clear channel toward Meno"],["Beach","Narrow, reef-close"],["Typical buyer","Independent villa builders"]],
  "tags": ["Freediving","Channel reef","Unhurried","Half-price"]
 },
 "meno_north": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI MENO",
  "name": "North Point",
  "vibe": "\"Empty crescents of sand, and turtles just offshore.\"",
  "story": "Meno's north shore is the emptiest good beach in the archipelago — crescents of white sand between coral heads, a few driftwood bars that open when someone arrives, and the dive site called <em>Turtle Heaven</em> a short swim out, named without exaggeration. Development here is a scattering of bungalow rows and one or two quiet hotels; the loudest thing most afternoons is the tide. Land trades slowly, in family-sized parcels, and the buyers who come tend to be the ones who already looked at Trawangan and flinched.",
  "stats": [["Character","Empty beaches · bungalow rows"],["Snorkel","Turtle Heaven offshore"],["Beach","White-sand crescents"],["Typical buyer","Small resort dreamers"]],
  "tags": ["Empty sand","Turtles","Slow trade","Hush"]
 },
 "meno_harbour": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI MENO",
  "name": "Harbour East",
  "vibe": "\"One jetty, a shady square, and everyone's arrival story.\"",
  "story": "Meno's entire civic centre is here: the jetty, a shaded square of warungs, the turtle sanctuary's nursery tanks bubbling away beside the path, and a strip of sand where the island's few hundred residents meet the day's few dozen arrivals. The east coast to either side has Meno's most established small hotels, facing Lombok and the sunrise. If Trawangan's harbour is a volume knob, Meno's is a doorbell — rung a handful of times a day, politely.",
  "stats": [["Character","Jetty · warung square · turtle nursery"],["Boats","Bangsal & island-hoppers, daily"],["Beach","East-facing, morning-calm"],["Typical buyer","Guesthouse families, first villas"]],
  "tags": ["Arrivals","Turtle sanctuary","Sunrise coast","Small hotels"]
 },
 "meno_lake": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI MENO",
  "name": "Salt Lake",
  "vibe": "\"A mirror of brine in the middle of the island.\"",
  "story": "In Meno's flat interior sits the <em>danau asin</em> — a shallow saltwater lake that shrinks to a salt-crusted mirror in the dry season and fills with waders and herons when the rains come. Islanders once raked salt from its edges, and the older maps mark it as the island's one true landmark. The land around it is the cheapest on Meno, part wetland, part coconut grove, and almost entirely unbuilt — which is precisely why the birds still come, and why the mosquitoes at dusk drive a hard bargain.",
  "stats": [["Character","Saline lake · wetland · groves"],["Birdlife","Herons, waders, sea eagles"],["Build note","Wet-season margins, check setbacks"],["Typical buyer","Eco-lodge romantics"]],
  "tags": ["Salt lake","Birdlife","Interior","Unbuilt"]
 },
 "meno_west": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI MENO",
  "name": "West Beach",
  "vibe": "\"The honeymoon postcard, with statues under the water.\"",
  "story": "Meno's sunset side is the image on half the archipelago's postcards: a long, pale beach looking across the channel at Trawangan, with Bali's mountains stacked behind it. Just offshore, four metres down, stand the <em>Nest</em> statues — forty-eight life-size figures in a ring, placed in 2017 and now furred with young coral, the most snorkelled artwork in Indonesia. The arrival of a five-star resort on this coast quietly re-priced the whole island, though the beach itself remains as slow as ever: one drink, one swim, one unhurried hour at a time.",
  "stats": [["Character","Sunset beach · flagship resort"],["Snorkel","Nest statues, 3–4 m down"],["View","Trawangan & Bali's volcanoes"],["Typical buyer","Premium villa & resort capital"]],
  "tags": ["Nest statues","Honeymoons","Sunset","Re-priced"]
 },
 "meno_south": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI MENO",
  "name": "South Point",
  "vibe": "\"The quietest corner of the quietest island.\"",
  "story": "If the Gilis have an end of the road, it is Meno's south point — a curve of coral sand and leaning palms where days pass without a single transaction. The old <em>Bounty</em> pontoon lies wrecked offshore in twelve metres of water, gathering sweetlips and batfish and the occasional reef shark, and the snorkelling between here and the channel is some of the best casual reef in the islands. On land there is almost nothing, which is either a warning or an invitation, depending on the buyer.",
  "stats": [["Character","Palms · near-zero development"],["Dive","Bounty Wreck offshore"],["Beach","Coral sand, channel views"],["Typical buyer","Patient land bankers"]],
  "tags": ["Bounty wreck","Silence","Palms","Frontier"]
 },
 "air_harbour": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI AIR",
  "name": "Harbour South",
  "vibe": "\"The Gilis' front porch, fifteen minutes from Lombok.\"",
  "story": "Gili Air's harbour corner is the archipelago's most practical address: the jetty, the island's densest cluster of warungs, cafés and dive shops, and Bangsal harbour just fifteen minutes across the water. The south coast catches boat traffic and bustle by Gili standards, which is to say it would pass for sleepy anywhere else. This is where Air's reputation as ‘the balanced island’ is earned — enough happening to fill an evening, never so much that you lose the sound of the water.",
  "stats": [["Character","Jetty · café cluster · dive row"],["Boats","Bangsal 15 min · hoppers to T & M"],["Beach","South-facing, working shore"],["Typical buyer","Café/dive operators, STR investors"]],
  "tags": ["Convenience","Cafés","Dive shops","Gateway"]
 },
 "air_east": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI AIR",
  "name": "Sunrise Coast",
  "vibe": "\"Rinjani across the water, coffee in hand.\"",
  "story": "Air's east coast is a single unhurried string of beach bars and bungalows facing Lombok, and every one of them sells the same first act: <em>Rinjani</em> at sunrise, mist on the strait, outriggers crossing in silhouette. The swimming and snorkelling here are the island's most reliable — sandy entries through the reef flat, the drop-off close, <em>Hans Reef</em> and its frogfish a fin-kick north. By mid-morning the loungers fill with the happily immobile. It is the coast that convinces people to miss their boat home.",
  "stats": [["Character","Beach-bar string · bungalows"],["View","Rinjani sunrise, Lombok 3 km"],["Snorkel","Sandy entries, close drop-off"],["Typical buyer","Beachfront STR, café-bar builds"]],
  "tags": ["Rinjani sunrise","Snorkelling","Beach bars","Missed boats"]
 },
 "air_north": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI AIR",
  "name": "North End",
  "vibe": "\"Reef bars, yoga shalas, and the long way round.\"",
  "story": "The top of Gili Air belongs to the slow circuit: a sandy path linking reef-front bars where the music is acoustic and the clocks are decorative. The north-east corner takes the best of the island's snorkelling; the north-west opens toward Meno across a channel that glows green at midday. Yoga shalas and small hideaway hotels have colonised the palm groves behind the path without much changing them. Most guests find this end by accident on a rented bicycle, and rearrange the rest of their stay around it.",
  "stats": [["Character","Reef bars · shalas · palm groves"],["Snorkel","NE corner reef, channel drift"],["Beach","Mixed sand & coral"],["Typical buyer","Wellness operators, hideaway villas"]],
  "tags": ["Yoga","Reef bars","Bicycles","Hideaway"]
 },
 "air_west": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI AIR",
  "name": "Sunset West",
  "vibe": "\"Meno across the channel, Agung behind it, gin optional.\"",
  "story": "Air's west side looks down the whole archipelago at golden hour: Meno low in the middle distance, Trawangan's hill behind it, and on clear evenings Bali's Agung floating above the lot. The coast itself is the island's gentlest — shallow, coral-flecked, better for wading than for laps — and the bars are the kind that put the good chairs facing west and consider the job done. Behind the shore, quiet lanes hold some of Air's most liveable villa land: close enough to walk everywhere, far enough that nothing follows you home.",
  "stats": [["Character","Sunset bars · villa lanes"],["View","Meno, Trawangan & Agung aligned"],["Beach","Shallow, calm, wading water"],["Typical buyer","Lifestyle villa owners"]],
  "tags": ["Sunset line-up","Calm water","Villa lanes","Gin"]
 },
 "air_village": {
  "eyebrow": "◆ NEIGHBOURHOOD · GILI AIR",
  "name": "Kampung Air",
  "vibe": "\"The working heart of the most lived-in island.\"",
  "story": "Gili Air holds the largest permanent community of the three islands, and its interior village is the proof: a genuine kampung of family compounds, two mosques, school bells, coconut yards and cidomo stables, threaded by sandy lanes that flood with children at three in the afternoon. Staying here — and increasingly, building here — means joining a functioning village rather than a resort economy. Land is leased family to family, prices are conversational, and the call to prayer is your alarm clock whether you set it or not.",
  "stats": [["Character","Family compounds · two mosques"],["Population","Largest local community in the Gilis"],["Beach","10 min walk, any direction"],["Typical buyer","Long-stayers gone native"]],
  "tags": ["Village life","Leases","School bells","Rooted"]
 }
}
AREA_ORDER = ["tra_harbour","tra_sentral","tra_northeast","tra_turtle","tra_northend","tra_sunset","tra_hill","tra_village","tra_southend",
              "meno_harbour","meno_north","meno_lake","meno_west","meno_south",
              "air_harbour","air_east","air_north","air_west","air_village"]

# ================================================================ ASSEMBLY
def _dive_extent(lx, ly, anchor, lab, sub):
    """Estimated bbox of a dive annotation's two text lines (stage units).
    leader-label: 5px Fraunces 500 italic ~0.58px/char (measured v14); leader-sub: 3.2px mono + 0.24em ls ~2.9px/char."""
    w = max(len(lab) * 2.9, len(sub) * 2.9)
    if anchor == "end":
        x0, x1 = lx - w, lx
    elif anchor == "start":
        x0, x1 = lx, lx + w
    else:
        x0, x1 = lx - w / 2, lx + w / 2
    return x0, ly - 5.0, x1, ly + 6.5

def _zoom_view(k):
    """Final region-zoom viewport: padded island bbox, grown to keep every
    dive annotation of that region inside the (clipping) SVG viewBox."""
    x, y, w, h = G["viewboxes"][k]
    pad = max(18, min(60, min(w, h) * 0.38))
    x0, y0, x1, y1 = x - pad, y - pad, x + w + pad, y + h + pad
    for reg, lab, sub, lx, ly, anchor, slat, slon in DIVES:
        if reg != k:
            continue
        ex0, ey0, ex1, ey1 = _dive_extent(lx, ly, anchor, lab, sub)
        tx, ty = _ll(slat, slon)
        ex0 = min(ex0, tx - 2.5); ey0 = min(ey0, ty - 2.5)
        ex1 = max(ex1, tx + 2.5); ey1 = max(ey1, ty + 2.5)
        x0 = min(x0, ex0 - 2); y0 = min(y0, ey0 - 2)
        x1 = max(x1, ex1 + 2); y1 = max(y1, ey1 + 2)
    for ak, (mx, my, mlab, manchor, mdx, mdy) in MARKERS.items():
        if G["area_island"][ak] != k:
            continue
        w = len(mlab) * 2.7  # Antonio 400 3.9px + 0.22em ls ~= 2.7 px/char
        mlx = mx + mdx
        if manchor == "end":
            ex0, ex1 = mlx - w, mlx
        elif manchor == "start":
            ex0, ex1 = mlx, mlx + w
        else:
            ex0, ex1 = mlx - w / 2, mlx + w / 2
        x0 = min(x0, min(ex0, mx - 2.5) - 2); y0 = min(y0, min(my + mdy - 4.5, my - 2.5))
        x1 = max(x1, max(ex1, mx + 2.5) + 2); y1 = max(y1, max(my + mdy + 2.0, my + 2.5))
    for pk, reg, glyph, plat, plon, lab, anchor, ldx, ldy, gdx, gdy in POIS:
        if reg != k:
            continue
        px, py = _ll(plat, plon)
        px += gdx; py += gdy
        w = len(lab) * 2.35  # 2.7px mono + 0.2em tracking ~= 2.35 px/char
        lx = px + ldx
        if anchor == "end":
            ex0, ex1 = lx - w, lx
        elif anchor == "start":
            ex0, ex1 = lx, lx + w
        else:
            ex0, ex1 = lx - w / 2, lx + w / 2
        x0 = min(x0, min(ex0, px - 2.5) - 2); y0 = min(y0, py - 4.5)
        x1 = max(x1, max(ex1, px + 2.5) + 2); y1 = max(y1, py + 4.5)
    for bx, by in _biorock_ticks(k):
        x0 = min(x0, bx - 3.5); y0 = min(y0, by - 3.5)
        x1 = max(x1, bx + 3.5); y1 = max(y1, by + 3.5)
    for reg, cx, cy, txt, anchor in BIOROCK_CAPTIONS:
        if reg != k:
            continue
        w = len(txt) * 2.35
        ex0, ex1 = (cx - w, cx) if anchor == "end" else ((cx, cx + w) if anchor == "start" else (cx - w / 2, cx + w / 2))
        x0 = min(x0, ex0 - 2); y0 = min(y0, cy - 4.5)
        x1 = max(x1, ex1 + 2); y1 = max(y1, cy + 4.5)
    return [round(x0, 1), round(y0, 1), round(x1 - x0, 1), round(y1 - y0, 1)]

REGIONS_JS = {}
for k in ISLANDS:
    m = REGION_META[k]
    REGIONS_JS[k] = {
        "name": m["name"], "vibe": m["vibe"], "iconic": m["iconic"],
        "iconic_display": m["iconic_display"],
        "path": G["islands"][k], "zoom_vb": _zoom_view(k),
    }

TIERS_JS = {
 "S": {"label":"Premium",  "rental_nightly":{"1br":[90,180],"2br":[140,300],"3br":[220,450],"4br+":[350,900]},
       "rental_monthly":{"1br":[1300,2600],"2br":[2100,4200],"3br":[3300,6800],"4br+":[5200,12000]},
       "occupancy":62, "villa":{"1br":[95000,230000],"2br":[160000,380000],"3br":[260000,630000],"4br+":[430000,1300000]},
       "land_per_are":[12000,26000]},
 "A": {"label":"High",     "rental_nightly":{"1br":[70,140],"2br":[110,220],"3br":[170,350],"4br+":[260,600]},
       "rental_monthly":{"1br":[1000,2000],"2br":[1600,3200],"3br":[2500,5200],"4br+":[3900,9000]},
       "occupancy":55, "villa":{"1br":[78000,180000],"2br":[130000,300000],"3br":[210000,500000],"4br+":[350000,820000]},
       "land_per_are":[9000,18000]},
 "B": {"label":"Mid",      "rental_nightly":{"1br":[50,100],"2br":[80,160],"3br":[130,260],"4br+":[200,420]},
       "rental_monthly":{"1br":[750,1500],"2br":[1200,2400],"3br":[1900,3900],"4br+":[3000,6300]},
       "occupancy":48, "villa":{"1br":[63000,140000],"2br":[105000,235000],"3br":[170000,390000],"4br+":[280000,640000]},
       "land_per_are":[6500,14000]},
 "C": {"label":"Quiet",    "rental_nightly":{"1br":[35,75],"2br":[60,120],"3br":[95,190],"4br+":[150,320]},
       "rental_monthly":{"1br":[520,1100],"2br":[900,1800],"3br":[1400,2900],"4br+":[2200,4800]},
       "occupancy":44, "villa":{"1br":[48000,108000],"2br":[80000,180000],"3br":[130000,300000],"4br+":[215000,490000]},
       "land_per_are":[4000,9000]},
 "D": {"label":"Village",  "rental_nightly":{"1br":[25,55],"2br":[40,85],"3br":[70,140],"4br+":[110,230]},
       "rental_monthly":{"1br":[380,820],"2br":[600,1300],"3br":[1000,2100],"4br+":[1600,3400]},
       "occupancy":38, "villa":{"1br":[35000,78000],"2br":[58000,130000],"3br":[95000,215000],"4br+":[155000,355000]},
       "land_per_are":[2500,6000]},
 "E": {"label":"Frontier", "rental_nightly":{"1br":[18,40],"2br":[30,65],"3br":[50,105],"4br+":[80,170]},
       "rental_monthly":{"1br":[270,600],"2br":[450,970],"3br":[750,1600],"4br+":[1200,2500]},
       "occupancy":30, "villa":{"1br":[24000,55000],"2br":[40000,92000],"3br":[66000,152000],"4br+":[110000,250000]},
       "land_per_are":[1500,4000]},
}

HEAD = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GILI — A map of three small islands</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23f4ecdc'/%3E%3Ccircle cx='10' cy='16' r='5.2' fill='none' stroke='%23765d37' stroke-width='2'/%3E%3Ccircle cx='19.5' cy='14.5' r='3.4' fill='none' stroke='%23765d37' stroke-width='2'/%3E%3Ccircle cx='26' cy='18' r='2.6' fill='none' stroke='%23765d37' stroke-width='2'/%3E%3C/svg%3E" />
<meta property="og:type"        content="website" />
<meta property="og:title"       content="GILI — A map of three small islands" />
<meta property="og:description" content="Trawangan, Meno and Air. Nineteen places, drawn from field notes, off the coast of Lombok." />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Antonio:wght@300;400;500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,200;0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,300;1,9..144,400;1,9..144,500&family=JetBrains+Mono:wght@300;400;500&display=swap" rel="stylesheet">
"""

FRAME = r"""
<nav class="pagenav" role="tablist" aria-label="Map modes">
  <div class="pagenav__inner">
    <button class="pagenav__btn" data-mode-btn="discover" role="tab" aria-selected="true">
      <span class="pagenav__label">Discover</span>
      <span class="pagenav__sub">the places</span>
    </button>
    <button class="pagenav__btn" data-mode-btn="rental" role="tab" aria-selected="false">
      <span class="pagenav__label">Rental</span>
      <span class="pagenav__sub">nightly rates</span>
    </button>
    <button class="pagenav__btn" data-mode-btn="buying" role="tab" aria-selected="false">
      <span class="pagenav__label">Buying</span>
      <span class="pagenav__sub">island villas</span>
    </button>
    <button class="pagenav__btn" data-mode-btn="land" role="tab" aria-selected="false">
      <span class="pagenav__label">Land</span>
      <span class="pagenav__sub">price per are</span>
    </button>
  </div>
</nav>
<nav class="subtabs" id="subtabs" role="tablist" aria-label="Bedroom count" aria-hidden="true">
  <div class="subtabs__inner">
    <span class="subtabs__label">Size</span>
    <button class="subtabs__btn" data-br-btn="1br" role="tab">1BR</button>
    <button class="subtabs__btn" data-br-btn="2br" role="tab" aria-selected="true">2BR</button>
    <button class="subtabs__btn" data-br-btn="3br" role="tab">3BR</button>
    <button class="subtabs__btn" data-br-btn="4br+" role="tab">4BR+</button>
  </div>
</nav>
<div class="frame">
  <div class="frame__masthead">
    <div class="frame__mark">◆ A FIELD GUIDE · VOL. II</div>
    <div class="frame__name">Gili</div>
    <div class="frame__tagline" id="tagline">Three small islands off Lombok,<br/>drawn from nineteen places.</div>
  </div>
  <div class="frame__colophon">
    Field notes<br/>
    <em>MMXXVI</em><br/>
    8°21′S · 116°04′E<br/>
    · · ·<br/>
    Kec. Pemenang<br/>
    Lombok Utara
  </div>
  <div class="frame__hint" id="hint">
    <em>Three islands</em><br/>
    Tap one to open it.
  </div>
  <div class="frame__breadcrumb" id="breadcrumb" aria-hidden="true">
    <button class="breadcrumb-back" onclick="deselectRegion()" aria-label="Back to overview">
      <span class="breadcrumb-back-arrow">←</span>
      <span class="breadcrumb-back-label">GILI</span>
    </button>
    <span class="breadcrumb-sep">/</span>
    <span class="breadcrumb-current" id="breadcrumbCurrent">Island</span>
  </div>
  <div class="frame__legend" id="legend" aria-hidden="true">
    <div class="frame__legend-title" id="legendTitle">Price tier</div>
    <div class="frame__legend-swatches" id="legendSwatches"></div>
    <div class="frame__legend-note">◆ Screening bands · not appraisals</div>
  </div>
  <div class="frame__scale">
    <div class="frame__scale-label">Scale</div>
    <div class="frame__scale-bar" id="scaleBar">
      <div class="frame__scale-line">
        <span></span><span></span><span></span><span></span>
      </div>
      <div class="frame__scale-ticks">
        <span>0</span><span class="tick-mid" id="scaleMid">1</span><span id="scaleEnd">2 km</span>
      </div>
    </div>
  </div>
  <div class="frame__compass">
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="36" fill="none" stroke="#6b5f4f" stroke-width="0.4" opacity="0.3"/>
      <circle cx="50" cy="50" r="28" fill="none" stroke="#6b5f4f" stroke-width="0.3" opacity="0.2"/>
      <g stroke="#6b5f4f" stroke-width="0.5" opacity="0.5">
        <line x1="50" y1="16" x2="50" y2="22"/>
        <line x1="50" y1="78" x2="50" y2="84"/>
        <line x1="16" y1="50" x2="22" y2="50"/>
        <line x1="78" y1="50" x2="84" y2="50"/>
      </g>
      <path d="M 50 14 L 54 48 L 50 52 L 46 48 Z" fill="#b8612e" stroke="#965025" stroke-width="0.3"/>
      <path d="M 50 86 L 46 52 L 50 48 L 54 52 Z" fill="#f0e6d0" stroke="#965025" stroke-width="0.3"/>
      <path d="M 14 50 L 48 46 L 52 50 L 48 54 Z" fill="#f0e6d0" stroke="#965025" stroke-width="0.3"/>
      <path d="M 86 50 L 52 54 L 48 50 L 52 46 Z" fill="#f0e6d0" stroke="#965025" stroke-width="0.3"/>
      <circle cx="50" cy="50" r="1.6" fill="#2a5d4e"/>
      <text x="50" y="11" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="9" fill="#2a2420">N</text>
    </svg>
  </div>
</div>
"""

UI_TAIL = r"""
<div class="floating-label" id="floatingLabel"></div>
<div class="zoom-controls" role="group" aria-label="Map zoom">
  <div class="zoom-level" id="zoomLevel">1.0×</div>
  <button class="zoom-btn" id="zoomIn" onclick="mapZoom(1.4)" aria-label="Zoom in" title="Zoom in (+)">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="7" y1="3" x2="7" y2="11"/><line x1="3" y1="7" x2="11" y2="7"/></svg>
  </button>
  <button class="zoom-btn" id="zoomOut" onclick="mapZoom(0.714)" aria-label="Zoom out" title="Zoom out (−)">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="3" y1="7" x2="11" y2="7"/></svg>
  </button>
  <button class="zoom-btn" id="zoomReset" onclick="mapZoomReset()" aria-label="Reset view" title="Reset view (0)">
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="3" width="8" height="8"/><circle cx="7" cy="7" r="1.2" fill="currentColor"/></svg>
  </button>
</div>
<div class="takeover" id="takeover" aria-hidden="true">
  <div class="takeover__folio"><button type="button" class="takeover__hop" onclick="hopAdjacentArea(-1)" aria-label="Previous place" title="Previous place (←)">‹</button> ◆ <em id="folioNum">No. 01</em><span class="takeover__folio-name" id="folioName"></span> of Nineteen <button type="button" class="takeover__hop" onclick="hopAdjacentArea(1)" aria-label="Next place" title="Next place (→)">›</button></div>
  <button class="takeover__close" onclick="closeArea()">Close <span>✕</span></button>
  <article class="takeover__article" id="takeoverContent"></article>
</div>
"""

JS_CORE = r"""
/* ============================================================
   REGION NAVIGATION — level 1 / level 2 zoom
   ============================================================ */
let _currentRegion = null;

function selectRegion(key) {
  const region = REGIONS[key];
  if (!region) return;
  _currentRegion = key;
  const svg = document.getElementById('giliMap');
  if (!svg) return;
  svg.classList.remove('map-mode-overview');
  [...svg.classList].forEach(c => { if (c.startsWith('map-mode-region')) svg.classList.remove(c); });
  svg.classList.add('map-mode-region');
  svg.classList.add('map-mode-region-' + key);
  document.body.classList.add('map-region-open');
  document.getElementById('breadcrumbCurrent').textContent = region.name;
  const [x, y, w, h] = region.zoom_vb; // precomputed by gen_page.py: padded island bbox ∪ dive-annotation extents
  if (window._mapInterruptAnimation) window._mapInterruptAnimation();
  mapAnimateTo({ x, y, w, h });
  document.getElementById('hint').classList.add('dim');
}

function deselectRegion() {
  const svg = document.getElementById('giliMap');
  if (!svg) return;
  _currentRegion = null;
  [...svg.classList].forEach(c => { if (c.startsWith('map-mode-region')) svg.classList.remove(c); });
  svg.classList.add('map-mode-overview');
  document.body.classList.remove('map-region-open');
  if (window._mapInterruptAnimation) window._mapInterruptAnimation();
  mapAnimateTo({ x: 0, y: 0, w: 700, h: 500 });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const takeover = document.getElementById('takeover');
  if (takeover && takeover.classList.contains('open')) return;
  if (_currentRegion) { e.preventDefault(); deselectRegion(); }
});

document.addEventListener('click', (e) => {
  if (!_currentRegion) return;
  const takeover = document.getElementById('takeover');
  if (takeover && takeover.classList.contains('open')) return;
  const regionEl = e.target.closest('[data-region]');
  if (regionEl && regionEl.getAttribute('data-region') === _currentRegion) return;
  if (e.target.closest('.frame__breadcrumb')) return;
  if (e.target.closest('.zoom-controls')) return;
  if (e.target.closest('.takeover')) return;
  const svg = document.getElementById('giliMap');
  if (svg && svg.contains(e.target)) deselectRegion();
});

/* ============================================================
   TAKEOVER — render + open/close
   ============================================================ */
function fmtUsd(n) {
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(n >= 10000000 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (n >= 1000)    return '$' + Math.round(n / 1000) + 'k';
  return '$' + n;
}
function fmtRange(arr) {
  if (!Array.isArray(arr) || arr.length !== 2) return '—';
  return fmtUsd(arr[0]) + ' – ' + fmtUsd(arr[1]);
}
function midpoint(arr) { return Math.round((arr[0] + arr[1]) / 2); }

function renderDiscoverPanel(d, idx) {
  const statsHtml = d.stats.map(([label, val]) =>
    '<div><div class="takeover__stat-label">' + label + '</div><div class="takeover__stat-value">' + val + '</div></div>'
  ).join('');
  const tagsHtml = d.tags.map(t => '<span>' + t + '</span>').join('');
  const quote = d.vibe || '';
  const stripped = quote.replace(/^["“”']+|["“”']+$/g, '');
  return `
    <div class="takeover__eyebrow">${d.eyebrow}</div>
    <h1 class="takeover__name">${d.name}</h1>
    <div class="takeover__pullquote">${stripped}</div>
    <div class="takeover__prose"><p>${d.story}</p></div>
    <div class="takeover__stats">${statsHtml}</div>
    <div class="takeover__tags">${tagsHtml}</div>
    <div class="takeover__end">◆ ◆ ◆</div>`;
}

const BR_ORDER = ['1br', '2br', '3br', '4br+'];
const BR_LABEL = { '1br': '1 bedroom', '2br': '2 bedroom', '3br': '3 bedroom', '4br+': '4+ bedroom' };

function renderRentalPanel(d, key) {
  const p = PRICING.areas[key];
  if (!p) return renderDiscoverPanel(d, AREA_ORDER.indexOf(key) + 1);
  const t = PRICING.tiers[p.tier];
  const rows = BR_ORDER.map(br => `
    <div class="takeover__br-row">
      <div class="takeover__br-label">${BR_LABEL[br]}</div>
      <div class="takeover__br-primary">${fmtRange(t.rental_nightly[br])}<span>/ night</span></div>
      <div class="takeover__br-secondary">${fmtRange(t.rental_monthly[br])} / month</div>
    </div>`).join('');
  const mid2 = midpoint(t.rental_nightly['2br']);
  const gross = Math.round(mid2 * 365 * (t.occupancy / 100));
  return `
    <div class="takeover__eyebrow">${d.eyebrow} · RENTAL</div>
    <h1 class="takeover__name">${d.name}</h1>
    <div class="takeover__price-label">Nightly rate, by villa size</div>
    <div class="takeover__br-grid">${rows}</div>
    <div class="takeover__stats">
      <div><div class="takeover__stat-label">Occupancy, typical</div><div class="takeover__stat-value">≈${t.occupancy}% year-round</div></div>
      <div><div class="takeover__stat-label">Gross yield sketch · 2BR</div><div class="takeover__stat-value">≈ ${fmtUsd(gross)} / yr</div></div>
    </div>
    <span class="takeover__tier-badge">Tier ${p.tier} · ${t.label}</span>
    <div class="takeover__unverified">◆ Nightly bands calibrated to 2025–26 listed rates · occupancy AirROI-anchored · monthly indicative</div>
    <div class="takeover__end">◆ ◆ ◆</div>`;
}

function renderBuyingPanel(d, key) {
  const p = PRICING.areas[key];
  if (!p) return renderDiscoverPanel(d, AREA_ORDER.indexOf(key) + 1);
  const t = PRICING.tiers[p.tier];
  const rows = BR_ORDER.map(br => `
    <div class="takeover__br-row">
      <div class="takeover__br-label">${BR_LABEL[br]}</div>
      <div class="takeover__br-primary">${fmtRange(t.villa[br])}</div>
      <div class="takeover__br-secondary">turnkey asks · lease &amp; freehold mixed</div>
    </div>`).join('');
  return `
    <div class="takeover__eyebrow">${d.eyebrow} · BUYING</div>
    <h1 class="takeover__name">${d.name}</h1>
    <div class="takeover__price-label">Villa price, by size</div>
    <div class="takeover__br-grid">${rows}</div>
    <span class="takeover__tier-badge">Tier ${p.tier} · ${t.label}</span>
    <div class="takeover__unverified">◆ Calibrated to 2025–26 asking prices · comps thin — bands wide</div>
    <div class="takeover__notes">Most Gili land is leasehold from local families; freehold via nominee is common but carries its own weather. Branded beachfront residences trade far above these bands. Ask twice, sign once.</div>
    <div class="takeover__end">◆ ◆ ◆</div>`;
}

function renderLandPanel(d, key) {
  /* Uses land_meta-enriched PRICING.areas (segments/notes/tenure/invest) when present. */
  const p = PRICING.areas[key];
  if (!p) return renderDiscoverPanel(d, AREA_ORDER.indexOf(key) + 1);
  const l = p.land || {};
  const t = PRICING.tiers[p.tier] || {};
  const tierLabel = t.label || p.tier;
  const inv = p.invest || {};
  const snap = p.snapshot || {};
  // Product-type sets (Gili pockets: harbour / strip / beach / village / hill / lagoon).
  const HARBOUR = new Set(['tra_harbour','meno_harbour','air_harbour']);
  const SENTRAL = new Set(['tra_sentral']);
  const VILLAGE = new Set(['tra_village','air_village']);
  const HILL = new Set(['tra_hill']);
  const LAGOON = new Set(['meno_lake']);
  const SUNSET_COAST = new Set(['tra_sunset','meno_west','air_west']);
  const DIVE_COAST = new Set(['tra_northeast','tra_turtle','tra_northend','tra_southend','meno_north','meno_south','air_east','air_north']);
  const isHarbour = HARBOUR.has(key);
  const isSentral = SENTRAL.has(key);
  const isVillage = VILLAGE.has(key);
  const isHill = HILL.has(key);
  const isLagoon = LAGOON.has(key);
  const isSunset = SUNSET_COAST.has(key);
  const isDive = DIVE_COAST.has(key);
  const isCoastal = !!(l.has_beachfront || p.beachfront || (l.segments && l.segments.beachfront)) || isHarbour || isSentral || isSunset || isDive || isLagoon;

  let SEG_LABEL = { inland: 'Inland', near_coast: 'Near coast', beachfront: 'Beachfront' };
  let SEG_SUB = {
    inland: 'Village & grove · leasehold norm',
    near_coast: 'One lane back / partial sea',
    beachfront: 'Front beach row · freehold-near scarce'
  };
  let productKind = 'default';
  if (isHarbour) {
    productKind = 'harbour';
    SEG_LABEL.near_coast = 'Harbour strip';
    SEG_SUB.near_coast = 'Pier / dive-boat commercial core · leasehold norm';
    SEG_LABEL.inland = 'Back lanes';
    SEG_SUB.inland = 'Family compounds one–two blocks off the pier';
    SEG_LABEL.beachfront = 'Beach row';
    SEG_SUB.beachfront = 'Absolute sand front by the channel · scarce';
  } else if (isSentral) {
    productKind = 'sentral';
    SEG_LABEL.near_coast = 'Village core';
    SEG_SUB.near_coast = 'Main path / bicycle-lane grade · walk-to-beach';
    SEG_LABEL.inland = 'Interior plots';
    SEG_SUB.inland = 'One–two blocks off the path · denser compounds';
    SEG_LABEL.beachfront = 'Beach edge';
    SEG_SUB.beachfront = 'East-beach spillover when present · rare freehold';
  } else if (isVillage) {
    productKind = 'village';
    SEG_LABEL.near_coast = 'Lane-front / kampung core';
    SEG_SUB.near_coast = 'Local residential · tourism spillover';
    SEG_LABEL.inland = 'Interior compounds';
    SEG_SUB.inland = 'Cheapest entry · neighbour & drainage diligence';
    SEG_LABEL.beachfront = 'Premium edge';
    SEG_SUB.beachfront = 'Rare water / path edge';
  } else if (isHill) {
    productKind = 'hill';
    SEG_LABEL.near_coast = 'View ridge';
    SEG_SUB.near_coast = 'Elevation over the strait · quieter';
    SEG_LABEL.inland = 'Hill interior';
    SEG_SUB.inland = 'Grove & secondary tracks';
    SEG_LABEL.beachfront = 'Viewpoint prime';
    SEG_SUB.beachfront = 'Absolute view edge when present';
  } else if (isLagoon) {
    productKind = 'lagoon';
    SEG_LABEL.near_coast = 'Lagoon-road fringe';
    SEG_SUB.near_coast = 'Salt-lake / brackish adjacency · boutique';
    SEG_LABEL.inland = 'Island interior';
    SEG_SUB.inland = 'Away from lagoon edge';
    SEG_LABEL.beachfront = 'Lagoon edge';
    SEG_SUB.beachfront = 'Not open ocean · thin freehold market';
  } else if (isSunset) {
    productKind = 'sunset';
    SEG_LABEL.near_coast = 'Sunset path';
    SEG_SUB.near_coast = 'West / channel coast · walk-to-beach villa grade';
    SEG_LABEL.inland = 'Grove / back lots';
    SEG_SUB.inland = 'One row off the path · quieter compounds';
    SEG_LABEL.beachfront = 'Sunset beach row';
    SEG_SUB.beachfront = 'Absolute west front · Agung silhouette · scarce';
  } else if (isDive) {
    productKind = 'dive';
    SEG_LABEL.near_coast = 'Coast path / reef fringe';
    SEG_SUB.near_coast = 'Snorkel & dive access · bicycle-path grade';
    SEG_LABEL.inland = 'Grove interior';
    SEG_SUB.inland = 'Interior of the beach path · conversion risk';
    SEG_LABEL.beachfront = 'Beach / reef row';
    SEG_SUB.beachfront = 'Absolute sand or reef-front · freehold-near scarce';
  } else if (!isCoastal) {
    productKind = 'interior';
    SEG_LABEL.near_coast = 'Path-front / premium';
    SEG_SUB.near_coast = 'Higher demand / better access';
    SEG_LABEL.inland = 'Interior';
    SEG_SUB.inland = 'Quieter back plots';
  }

  const SEG_ORDER = ['inland', 'near_coast', 'beachfront'];
  const segs = l.segments || {};
  const segCount = SEG_ORDER.filter(k => segs[k]).length;
  const segRows = SEG_ORDER.map(seg => {
    const s = segs[seg];
    if (!s) return '';
    const usd = s.usd_per_are || [0, 0];
    const idr = s.idr_per_are || [Math.round(usd[0] * 16000), Math.round(usd[1] * 16000)];
    let isPremium = false;
    if (segCount >= 2) {
      const premiumIsNear = isVillage || isHill || isSentral;
      isPremium = premiumIsNear ? (seg === 'near_coast') : (seg === 'beachfront');
      if (!premiumIsNear && !segs.beachfront && seg === 'near_coast') isPremium = true;
      if (premiumIsNear && !segs.near_coast && seg === 'inland') isPremium = true;
    }
    const idrStr = (idr[0] / 1e6).toFixed(0) + 'M – ' + (idr[1] / 1e6).toFixed(0) + 'M';
    const usdStr = '$' + Number(usd[0]).toLocaleString() + ' – $' + Number(usd[1]).toLocaleString();
    const midUsd = Math.round((usd[0] + usd[1]) / 2);
    return `
      <div class="takeover__seg-row ${isPremium ? 'is-beachfront' : ''}">
        <div class="takeover__seg-label">
          <div class="takeover__seg-title">${SEG_LABEL[seg] || seg}${isPremium ? ' <span class="takeover__seg-star">★</span>' : ''}</div>
          <div class="takeover__seg-sub">${SEG_SUB[seg] || ''}</div>
        </div>
        <div class="takeover__seg-primary">
          <div class="takeover__seg-idr">${idrStr} <span>IDR/are</span></div>
          <div class="takeover__seg-usd">${usdStr} USD/are · mid $${midUsd.toLocaleString()}</div>
        </div>
      </div>`;
  }).join('');

  // Fallback: tier band only when land_meta segments are missing
  const perAre = l.per_are_usd || t.land_per_are || [0, 0];
  let singleBlock = '';
  if (!segRows) {
    if (p.beachfront && perAre[0]) {
      const hi = perAre[1] || perAre[0];
      const lo = perAre[0];
      const bf = [Math.round(hi * 1.5), Math.round(hi * 2.6)];
      const nc = [Math.round((lo + hi) / 2), Math.round(hi * 1.3)];
      singleBlock = `
    <div class="takeover__seg-grid">
      <div class="takeover__seg-row is-beachfront">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Beachfront <span class="takeover__seg-star">★</span></div><div class="takeover__seg-sub">front row · extrapolated</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">${fmtRange(bf)}<span> USD/are</span></div></div>
      </div>
      <div class="takeover__seg-row">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Near coast</div><div class="takeover__seg-sub">one lane back</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">${fmtRange(nc)}<span> USD/are</span></div></div>
      </div>
      <div class="takeover__seg-row">
        <div class="takeover__seg-label"><div class="takeover__seg-title">Inland</div><div class="takeover__seg-sub">village & grove</div></div>
        <div class="takeover__seg-primary"><div class="takeover__seg-idr">${fmtRange([lo, hi])}<span> USD/are</span></div></div>
      </div>
    </div>`;
    } else {
      singleBlock = `
    <div class="takeover__price">${fmtRange(perAre)}</div>
    <div class="takeover__price-range">per are (100 m²) · freehold-basis screening</div>`;
    }
  }

  const appr = inv.land_appr_pct || 6;
  const y2x = inv.years_to_2x || (appr > 0 ? +(72 / appr).toFixed(1) : '—');
  const driver = inv.driver || '—';
  const plot = l.plot_are_typical || [2, 8];
  const build = l.buildable_pct || [40, 60];
  const tenure = l.tenure || 'Leasehold 25–30 yr common for foreigners · freehold basis in bands';
  const zoning = l.zoning_note || 'Confirm tourism/residential use and setback from high-water line';
  const access = l.access || (snap.airport_min != null ? snap.airport_min + ' min to airport' : 'Boat access · no cars');
  const water = l.water_type || snap.beach || 'Island';
  const best = snap.best_for || '—';
  const verifiedBadge = p.verified
    ? '<div class="takeover__verified">✓ Verified · research-backed screening · 2026</div>'
    : '<div class="takeover__unverified">◆ Screening band · freehold-basis asks · lease is the foreign norm</div>';
  const notesBlock = l.notes
    ? '<div class="takeover__notes">' + l.notes + '</div>'
    : '<div class="takeover__notes">One are = 100 m², freehold-basis asks — foreigners typically hold 25–30-year leases instead, at a fraction of these figures. No cars means no roads premium; beachfront scarcity does the rest.</div>';
  const HEADER_BY_KIND = {
    harbour: 'Land price · per are · harbour strip bands',
    sentral: 'Land price · per are · village-core bands',
    village: 'Land price · per are · kampung / lane bands',
    hill: 'Land price · per are · hill / view bands',
    lagoon: 'Land price · per are · salt-lagoon bands',
    sunset: 'Land price · per are · sunset-coast bands',
    dive: 'Land price · per are · reef / beach-path bands',
    interior: 'Land price · per are · path-front vs interior',
    default: isCoastal
      ? 'Land price · per are · beach & grove bands'
      : 'Land price · per are · path-front vs interior'
  };
  const headerLabel = HEADER_BY_KIND[productKind] || HEADER_BY_KIND.default;
  const lede = (best !== '—' ? best + ' · ' : '') + (water !== '—' ? water + ' · ' : '') + access;

  return `
    <div class="takeover__eyebrow">${d.eyebrow} · LAND</div>
    <h1 class="takeover__name">${d.name}</h1>
    <div class="takeover__tier-badge">${tierLabel} · Tier ${p.tier}</div>
    <p class="takeover__land-lede">${lede}</p>
    <div class="takeover__price-label" style="margin-top:18px">${headerLabel}</div>
    <div class="takeover__seg-grid">${segRows}</div>
    ${singleBlock}
    <div class="takeover__land-dossier">
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Appreciation</div>
        <div class="takeover__land-card-v">≈${appr}% / yr</div>
        <div class="takeover__land-card-s">Rule of 72 → ~${y2x} yr to 2×</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Driver</div>
        <div class="takeover__land-card-v">${driver}</div>
        <div class="takeover__land-card-s">2026 outlook screening</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Typical plot</div>
        <div class="takeover__land-card-v">${plot[0]}–${plot[1]} are</div>
        <div class="takeover__land-card-s">Buildable ~${build[0]}–${build[1]}%</div>
      </div>
      <div class="takeover__land-card">
        <div class="takeover__land-card-k">Access</div>
        <div class="takeover__land-card-v">${access}</div>
        <div class="takeover__land-card-s">Water: ${water}</div>
      </div>
    </div>
    <div class="takeover__land-callouts">
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Tenure</div>
        <div class="takeover__land-callout-v">${tenure}</div>
      </div>
      <div class="takeover__land-callout">
        <div class="takeover__land-callout-k">Zoning & compliance</div>
        <div class="takeover__land-callout-v">${zoning}</div>
      </div>
    </div>
    ${notesBlock}
    <button type="button" class="takeover__share" data-place-share="${key}" title="Copy shareable land link">⎘ Copy place link</button>
    ${verifiedBadge}
    <div class="takeover__end">◆ ◆ ◆</div>`;
}

/* Atlas parent bridge — keep view.html ?mode=&area= in sync when framed */
function notifyAtlasParent(partial) {
  try {
    const mode = (partial && partial.mode) || document.body.getAttribute('data-mode') || 'discover';
    const area = (partial && Object.prototype.hasOwnProperty.call(partial, 'area'))
      ? partial.area
      : (window._openAreaKey || null);
    let areaName = null;
    if (area && typeof AREAS === 'object' && AREAS[area] && AREAS[area].name) {
      areaName = String(AREAS[area].name).slice(0, 80);
    } else if (partial && partial.areaName) {
      areaName = String(partial.areaName).slice(0, 80);
    }
    // Standalone refresh + iframe mirror: keep this sheet's query honest
    try {
      const u = new URL(location.href);
      const m = String(mode || 'discover').toLowerCase().replace(/[\s_]+/g, '-');
      if (['rental', 'buying', 'land', 'compare'].includes(m)) u.searchParams.set('mode', m);
      else u.searchParams.delete('mode');
      const key = area == null ? '' : String(area).toLowerCase().trim();
      if (key && /^[a-z0-9_]{2,48}$/.test(key)) u.searchParams.set('area', key);
      else u.searchParams.delete('area');
      u.searchParams.delete('place');
      const next = u.pathname + u.search + u.hash;
      const cur = location.pathname + location.search + location.hash;
      if (next !== cur) history.replaceState({ mode: m, area: key || null }, '', next);
    } catch (_) {}
    if (!window.parent || window.parent === window) return;
    window.parent.postMessage({ source: 'pulau-sheet', type: 'atlas-state', mode: mode, area: area, areaName: areaName }, window.location.origin);
  } catch (e) {}
}

/* Place deep-link share (land panel) — atlas parent URL when framed */
function placeShareUrl(areaKey, mode) {
  mode = (mode || document.body.getAttribute('data-mode') || 'land').toLowerCase();
  if (!['discover','rental','buying','land','compare'].includes(mode)) mode = 'land';
  const key = (areaKey || window._openAreaKey || '').toLowerCase();
  try {
    if (window.parent && window.parent !== window) {
      const pu = new URL(window.parent.location.href);
      if (mode === 'discover') pu.searchParams.delete('mode');
      else pu.searchParams.set('mode', mode);
      if (key && /^[a-z0-9_]{2,48}$/.test(key)) pu.searchParams.set('area', key);
      else pu.searchParams.delete('area');
      pu.searchParams.delete('place');
      pu.hash = '';
      return pu.toString();
    }
  } catch (e) {}
  const u = new URL(location.href);
  if (mode === 'discover') u.searchParams.delete('mode');
  else u.searchParams.set('mode', mode);
  if (key && /^[a-z0-9_]{2,48}$/.test(key)) u.searchParams.set('area', key);
  else u.searchParams.delete('area');
  u.searchParams.delete('place');
  u.hash = '';
  return u.toString();
}
async function copyPlaceShare(areaKey, btn) {
  const url = placeShareUrl(areaKey, 'land');
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      ok = true;
    }
  } catch (e) { ok = false; }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e2) { ok = false; }
  }
  if (btn) {
    const prev = btn.textContent;
    btn.classList.toggle('ok', ok);
    btn.textContent = ok ? '✓ Link copied' : 'Copy failed';
    btn.title = ok ? url : (prev + ' · failed');
    clearTimeout(btn._shareT);
    btn._shareT = setTimeout(() => {
      btn.classList.remove('ok');
      btn.textContent = prev;
      btn.title = 'Copy shareable land link';
    }, 1600);
  }
  return ok;
}
if (!window._pulauShareBound) {
  window._pulauShareBound = true;
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-place-share]');
    if (!b) return;
    e.preventDefault();
    copyPlaceShare(b.getAttribute('data-place-share') || window._openAreaKey, b);
  });
}

/* Pan/zoom map to place marker or shape (screening hop / open) */
function focusMapOnArea(key) {
  try {
    if (!key || typeof mapAnimateTo !== 'function') return;
    const el =
      document.querySelector('.area-shape[data-area="' + key + '"]') ||
      document.querySelector('.map-marker[data-area="' + key + '"]') ||
      document.querySelector('[data-area="' + key + '"]');
    if (!el || typeof el.getBBox !== 'function') return;
    const b = el.getBBox();
    if (!isFinite(b.x) || !isFinite(b.y)) return;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const pad = Math.max(48, Math.max(b.width, b.height) * 3);
    let w = Math.max(pad * 2, b.width + pad * 2);
    let h = Math.max(pad * 2 * (500 / 700), b.height + pad * 2);
    const ar = 700 / 500;
    if (w / h > ar) h = w / ar;
    else w = h * ar;
    let x = cx - w / 2;
    let y = cy - h / 2;
    if (w <= 700) x = Math.max(0, Math.min(700 - w, x));
    if (h <= 500) y = Math.max(0, Math.min(500 - h, y));
    if (typeof _mapInterruptAnimation === 'function') _mapInterruptAnimation();
    mapAnimateTo({ x: x, y: y, w: w, h: h });
  } catch (e) {}
}
if (!window._pulauAtlasHopListen) {
  window._pulauAtlasHopListen = true;
  window.addEventListener('message', (e) => {
    try {
      if (e.origin !== location.origin) return;
      const d = e.data;
      if (!d || d.source !== 'pulau-atlas') return;
      if (d.type === 'hop-area' && typeof hopAdjacentArea === 'function') {
        hopAdjacentArea(d.delta === -1 ? -1 : 1);
      }
      if (d.type === 'close-area' && typeof closeArea === 'function') {
        closeArea();
      }
    } catch (_) {}
  });
}

/* Prev / next place while takeover is open (screening hop) */
function hopAdjacentArea(delta) {
  try {
    if (!window._openAreaKey || typeof AREA_ORDER === 'undefined' || !AREA_ORDER.length) return false;
    if (typeof openArea !== 'function') return false;
    const mode = document.body.getAttribute('data-mode') || 'discover';
    if (mode === 'compare') return false;
    // openArea re-opens panel if needed (atlas chrome hop / deep-link)
    let i = AREA_ORDER.indexOf(window._openAreaKey);
    if (i < 0) i = 0;
    const n = AREA_ORDER.length;
    const next = AREA_ORDER[(i + delta + n * 50) % n];
    if (next) openArea(next);
    return true;
  } catch (e) { return false; }
}
if (!window._pulauHopBound) {
  window._pulauHopBound = true;
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const takeover = document.getElementById('takeover');
    if (!takeover || !takeover.classList.contains('open')) return;
    if (e.key === 'ArrowLeft' || e.key === '[') {
      if (hopAdjacentArea(-1)) { e.preventDefault(); e.stopPropagation(); }
    } else if (e.key === 'ArrowRight' || e.key === ']') {
      if (hopAdjacentArea(1)) { e.preventDefault(); e.stopPropagation(); }
    }
  });
}

function openArea(key) {
  const d = AREAS[key];
  if (!d) return;
  const idx = AREA_ORDER.indexOf(key) + 1;
  document.getElementById('folioNum').textContent = 'No. ' + String(idx).padStart(2, '0');
  {
    const _fn = document.getElementById('folioName');
    if (_fn) _fn.textContent = (d && d.name) ? (' · ' + d.name) : '';
  }
  const mode = document.body.getAttribute('data-mode') || 'discover';
  const article = document.getElementById('takeoverContent');
  if (mode === 'rental')      article.innerHTML = renderRentalPanel(d, key);
  else if (mode === 'buying') article.innerHTML = renderBuyingPanel(d, key);
  else if (mode === 'land')   article.innerHTML = renderLandPanel(d, key);
  else                        article.innerHTML = renderDiscoverPanel(d, idx);
  document.getElementById('takeover').classList.add('open');
  document.getElementById('takeover').setAttribute('aria-hidden', 'false');
  document.body.classList.add('takeover-open');
  window._openAreaKey = key;
  notifyAtlasParent({ area: key });
  if (typeof focusMapOnArea === 'function') focusMapOnArea(key);
  document.querySelectorAll('.map-marker, .area-shape, .dive-annotation').forEach(m => m.classList.remove('active'));
  const m = document.querySelector('.map-marker[data-area="' + key + '"]');
  const s = document.querySelector('.area-shape[data-area="' + key + '"]');
  if (m) m.classList.add('active');
  if (s) s.classList.add('active');
  document.getElementById('hint').classList.add('dim');
  document.getElementById('takeover').scrollTop = 0;
}

function closeArea() {
  window._openAreaKey = null;
  /* folio name clear */
  { const _fn = document.getElementById('folioName'); if (_fn) _fn.textContent = ''; }
  notifyAtlasParent({ area: null });
  document.getElementById('takeover').classList.remove('open');
  document.getElementById('takeover').setAttribute('aria-hidden', 'true');
  document.body.classList.remove('takeover-open');
}
window.selectArea = openArea;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeArea(); });

/* ============================================================
   MODE SWITCHER
   ============================================================ */
(function initModeSwitcher() {
  const TIER_ORDER = ['S', 'A', 'B', 'C', 'D', 'E'];
  let currentBR = '2br';
  window._currentBR = () => currentBR;

  function buildLegend(mode) {
    const title = document.getElementById('legendTitle');
    const wrap = document.getElementById('legendSwatches');
    if (!title || !wrap) return;
    const brSuffix = { '1br':'1 bedroom','2br':'2 bedroom','3br':'3 bedroom','4br+':'4+ bedroom' }[currentBR];
    const MODE_FIELD = {
      rental: { title: `Nightly rate · ${brSuffix}`, suffix: '/night' },
      buying: { title: `Villa price · ${brSuffix}`, suffix: '' },
      land:   { title: 'Land · USD / are · screening', suffix: '/are' },
    };
    const cfg = MODE_FIELD[mode];
    if (!cfg) { title.textContent = ''; wrap.innerHTML = ''; return; }
    title.textContent = cfg.title;
    const TIER_LABEL = { S: 'Premium', A: 'High', B: 'Mid', C: 'Value', D: 'Rural', E: 'Agri' };
    const rows = TIER_ORDER.map(tier => {
      const t = PRICING.tiers[tier];
      if (!t) return '';
      let range;
      if (mode === 'rental')      range = t.rental_nightly[currentBR];
      else if (mode === 'buying') range = t.villa[currentBR];
      else                        range = t.land_per_are;
      const rangeStr = fmtRange(range) + (cfg.suffix ? ' ' + cfg.suffix : '');
      const lab = mode === 'land' ? `<em>${TIER_LABEL[tier] || ''}</em>` : '';
      return `<div class="frame__legend-row"><span class="frame__legend-swatch" data-tier="${tier}"></span><span class="frame__legend-tier">${tier}${lab}</span><span class="frame__legend-range">${rangeStr}</span></div>`;
    }).join('');
    const segKey = mode === 'land'
      ? `<div class="frame__legend-segkey" aria-hidden="true" title="Panel bands · labels vary by product"><span title="Interior / village / paddy edge"><i class="sk-in"></i>Interior</span><span title="Road / corridor / street core"><i class="sk-nc"></i>Core</span><span title="Beach / break / cliff front"><i class="sk-bf"></i>Front</span></div>`
      : '';
    wrap.innerHTML = segKey + rows;
    const colors = mode === 'land'
      ? { S:'#5c2e14', A:'#8a4a28', B:'#b06e3c', C:'#c99662', D:'#c4b089', E:'#ddd2b4' }
      : { S:'#7a3e1f', A:'#a85c36', B:'#c48450', C:'#d4a878', D:'#c8b896', E:'#e0d5b5' };
    wrap.querySelectorAll('.frame__legend-swatch').forEach(sw => {
      sw.style.backgroundColor = colors[sw.getAttribute('data-tier')] || '#ccc';
    });
    const noteEl = document.querySelector('#legend .frame__legend-note') || document.querySelector('.frame__legend-note');
    if (noteEl) {
      noteEl.textContent = mode === 'land'
        ? '◆ Screening · product segments in the place panel · not appraisals'
        : mode === 'rental'
          ? '◆ Screening nightly bands · not a booking quote'
          : mode === 'buying'
            ? '◆ Screening villa sale bands · not an offer'
            : noteEl.textContent;
    }
  }

  function setMode(mode) {
    document.body.setAttribute('data-mode', mode);
    notifyAtlasParent({ mode: mode, area: window._openAreaKey || null });
    document.querySelectorAll('.pagenav__btn').forEach(btn => {
      btn.setAttribute('aria-selected', btn.getAttribute('data-mode-btn') === mode ? 'true' : 'false');
    });
    if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);
    const tagline = document.getElementById('tagline');
    if (tagline) {
      const TAGLINES = {
        discover: 'Three small islands off Lombok,<br/>drawn from nineteen places.',
        rental:   'Nineteen places.<br/>What a night costs.',
        buying:   'Nineteen places.<br/>What villas cost.',
        land:     'Nineteen places.<br/>Land bands · tenure · product segments.',
        compare:  'Every place, every number.<br/>One honest ledger.',
      };
      tagline.innerHTML = TAGLINES[mode] || TAGLINES.discover;
    }
    // If a takeover is open: compare closes it; else re-render for new mode via _openAreaKey
    const takeover = document.getElementById('takeover');
    if (takeover && takeover.classList.contains('open')) {
      if (mode === 'compare') {
        if (typeof closeArea === 'function') closeArea();
      } else {
        const key = window._openAreaKey
          || (document.querySelector('.area-shape.active') && document.querySelector('.area-shape.active').getAttribute('data-area'))
          || (document.querySelector('.map-marker.active') && document.querySelector('.map-marker.active').getAttribute('data-area'));
        if (key && typeof openArea === 'function') openArea(key);
      }
    }
    if (mode === 'rental' || mode === 'buying' || mode === 'land' || mode === 'compare') {
      try { deselectRegion(); } catch (e) {}
    }
  }

  function setBedroom(br) {
    currentBR = br;
    document.querySelectorAll('.subtabs__btn').forEach(btn => {
      btn.setAttribute('aria-selected', btn.getAttribute('data-br-btn') === br ? 'true' : 'false');
    });
    const mode = document.body.getAttribute('data-mode') || 'discover';
    if (mode !== 'discover' && mode !== 'compare') buildLegend(mode);
    /* bedroom panel refresh */
    const tk = document.getElementById('takeover');
    if (tk && tk.classList.contains('open') && window._openAreaKey && (mode === 'rental' || mode === 'buying') && typeof openArea === 'function') {
      openArea(window._openAreaKey);
    }
  }

  document.querySelectorAll('.pagenav__btn').forEach(btn => {
    btn.addEventListener('click', () => { const m = btn.getAttribute('data-mode-btn'); if (m) setMode(m); });
  });
  document.querySelectorAll('.subtabs__btn').forEach(btn => {
    btn.addEventListener('click', () => { const br = btn.getAttribute('data-br-btn'); if (br) setBedroom(br); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const modeMap = { '1': 'discover', '2': 'rental', '3': 'buying', '4': 'land', '5': 'compare' };
    if (modeMap[e.key]) setMode(modeMap[e.key]);
  });
  window.setMapMode = setMode;
  window.setMapBedroom = setBedroom;
  // Deep-link boot: ?mode=land|compare|… and optional ?area=key (atlas view.html forwards these)
  const qsBoot = new URLSearchParams(window.location.search);
  const raw = qsBoot.get('mode') || window.location.hash.replace('#', '');
  const requested = raw.replace(/[\s_]+/g, '-');
  const requestedArea = (qsBoot.get('area') || qsBoot.get('place') || '').trim().toLowerCase();
  if (['discover', 'rental', 'buying', 'land', 'compare'].includes(requested)) {
    window.setTimeout(() => {
      setMode(requested);
      if (requestedArea && typeof AREAS === 'object' && AREAS[requestedArea] && typeof openArea === 'function') openArea(requestedArea);
    }, 0);
  } else if (requestedArea && typeof AREAS === 'object' && AREAS[requestedArea] && typeof openArea === 'function') {
    window.setTimeout(() => openArea(requestedArea), 0);
  }
})();
"""

JS_ENGINE = r"""
/* ============================================================
   FLOATING HOVER LABEL
   ============================================================ */
(function initFloatingLabel() {
  const label = document.getElementById('floatingLabel');
  let currentKey = null;
  function attach(selector) {
    document.querySelectorAll(selector).forEach(el => {
      el.addEventListener('mouseenter', () => {
        const key = el.getAttribute('data-area');
        if (!key || !AREAS[key]) return;
        currentKey = key;
        const mode = document.body.getAttribute('data-mode') || 'discover';
        let text = AREAS[key].name;
        const p = PRICING.areas[key];
        if (mode !== 'discover' && p) {
          const t = PRICING.tiers[p.tier];
          const br = (typeof window._currentBR === 'function') ? window._currentBR() : '2br';
          let priceStr = '';
          if (mode === 'rental')      priceStr = fmtRange(t.rental_nightly[br]) + '/night · ' + br.toUpperCase();
          else if (mode === 'buying') priceStr = fmtRange(t.villa[br]) + ' · ' + br.toUpperCase();
          else if (mode === 'land') {
            // Prefer real land.segments (front / core / interior) — never invent beachfront from tier × multipliers
            const L = p.land || {};
            const segs = L.segments || null;
            if (segs) {
              if (segs.beachfront && segs.beachfront.usd_per_are) {
                const bf = segs.beachfront.usd_per_are;
                priceStr = '$' + bf[0].toLocaleString() + '–$' + bf[1].toLocaleString() + '/are ★ front';
              } else if (segs.near_coast && segs.near_coast.usd_per_are) {
                const nc = segs.near_coast.usd_per_are;
                const star = segs.inland ? ' ★' : '';
                priceStr = '$' + nc[0].toLocaleString() + '–$' + nc[1].toLocaleString() + '/are · core' + star;
              } else if (segs.inland && segs.inland.usd_per_are) {
                const inl = segs.inland.usd_per_are;
                priceStr = '$' + inl[0].toLocaleString() + '–$' + inl[1].toLocaleString() + '/are · interior';
              }
            }
            if (!priceStr && L.per_are_usd) priceStr = fmtRange(L.per_are_usd) + '/are';
            if (!priceStr) priceStr = fmtRange(t.land_per_are) + '/are';
          }
          if (priceStr) text += ' · ' + priceStr;
        }
        label.textContent = text;
        label.classList.add('visible');
        scheduleDodge();
      });
      el.addEventListener('mouseleave', () => { currentKey = null; label.classList.remove('visible'); undodge(); });
    });
  }
  attach('.map-marker');
  attach('.area-shape');
  /* dodge: fade any svg label the chip actually covers (fixed offsets cannot
     clear the east-strip label stack - pitch ~18px vs chip ~37px) */
  let candidates = null, dodged = [], raf = 0;
  function undodge() { dodged.forEach(t => t.classList.remove('chip-dodge')); dodged = []; }
  function dodge() {
    raf = 0;
    if (!currentKey) { undodge(); return; }
    const c = label.getBoundingClientRect();
    if (!c.width) return;
    if (!candidates) candidates = Array.from(document.querySelectorAll('svg.gili-map text'));
    const keep = [];
    candidates.forEach(t => {
      const r = t.getBoundingClientRect();
      if (!r.width) return;
      if (r.left < c.right + 2 && r.right > c.left - 2 && r.top < c.bottom + 2 && r.bottom > c.top - 2) {
        t.classList.add('chip-dodge'); keep.push(t);
      }
    });
    dodged.forEach(t => { if (keep.indexOf(t) === -1) t.classList.remove('chip-dodge'); });
    dodged = keep;
  }
  function scheduleDodge() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(dodge); }
  document.addEventListener('mousemove', (e) => {
    if (!currentKey) return;
    label.style.left = e.clientX + 'px';
    label.style.top  = e.clientY + 'px';
    scheduleDodge();
  });
  label.addEventListener('transitionend', scheduleDodge);
})();

/* ============================================================
   SYNC HOVER between markers and shapes
   ============================================================ */
(function syncAreaHover() {
  function attach(selector) {
    document.querySelectorAll(selector).forEach(el => {
      const key = el.getAttribute('data-area');
      if (!key) return;
      el.addEventListener('mouseenter', () => {
        document.querySelectorAll('[data-area="' + key + '"]').forEach(p => p.classList.add('peer-hover'));
      });
      el.addEventListener('mouseleave', () => {
        document.querySelectorAll('[data-area="' + key + '"]').forEach(p => p.classList.remove('peer-hover'));
      });
    });
  }
  attach('.map-marker');
  attach('.area-shape');
})();

/* ============================================================
   MAP PAN / ZOOM — viewBox manipulation (1-pointer pan, 2-finger pinch)
   ============================================================ */
(function initMapZoom() {
  const svg = document.querySelector('.gili-map');
  if (!svg) return;
  const WORLD = { w: 700, h: 500 };
  const ZOOM_MIN = 1, ZOOM_MAX = 9, ANIM_MS = 280;
  const view = { x: 0, y: 0, w: WORLD.w, h: WORLD.h };
  let animationToken = 0;

  function apply() {
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
    const zoom = WORLD.w / view.w;
    document.getElementById('zoomLevel').textContent = zoom.toFixed(1) + '×';
    document.getElementById('zoomIn').disabled    = zoom >= ZOOM_MAX - 0.01;
    document.getElementById('zoomOut').disabled   = zoom <= ZOOM_MIN + 0.01;
    document.getElementById('zoomReset').disabled = zoom <= ZOOM_MIN + 0.01;
    updateScale(false);
  }
  /* Preserve the CURRENT view aspect (region zoom_vbs are not 7:5 — forcing the
     world aspect mid-gesture chopped the region frame, v16). On axes where the
     view outgrows the world, centre instead of snapping to an edge. */
  function clamp() {
    const a = view.h / view.w;
    view.w = Math.min(WORLD.w, Math.max(WORLD.w / ZOOM_MAX, view.w));
    view.h = view.w * a;
    view.x = (view.w >= WORLD.w) ? (WORLD.w - view.w) / 2 : Math.max(0, Math.min(WORLD.w - view.w, view.x));
    view.y = (view.h >= WORLD.h) ? (WORLD.h - view.h) / 2 : Math.max(0, Math.min(WORLD.h - view.h, view.y));
  }
  function animateTo(target) {
    const token = ++animationToken;
    const start = { ...view };
    const t0 = performance.now();
    function step(now) {
      if (token !== animationToken) return;
      const t = Math.min(1, (now - t0) / ANIM_MS);
      const e = 1 - Math.pow(1 - t, 3);
      view.x = start.x + (target.x - start.x) * e;
      view.y = start.y + (target.y - start.y) * e;
      view.w = start.w + (target.w - start.w) * e;
      view.h = start.h + (target.h - start.h) * e;
      apply();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function screenToWorld(px, py) {
    const rect = svg.getBoundingClientRect();
    return { x: view.x + (px - rect.left) / rect.width * view.w,
             y: view.y + (py - rect.top) / rect.height * view.h };
  }
  function zoomBy(factor, focal, animated) {
    const currentZoom = WORLD.w / view.w;
    let newZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, currentZoom * factor));
    if (newZoom === currentZoom) return;
    const s = currentZoom / newZoom;
    const newW = view.w * s, newH = view.h * s;   /* preserve current aspect (v16) */
    const target = {
      x: focal.x - (focal.x - view.x) * s,
      y: focal.y - (focal.y - view.y) * s,
      w: newW, h: newH,
    };
    target.x = (newW >= WORLD.w) ? (WORLD.w - newW) / 2 : Math.max(0, Math.min(WORLD.w - newW, target.x));
    target.y = (newH >= WORLD.h) ? (WORLD.h - newH) / 2 : Math.max(0, Math.min(WORLD.h - newH, target.y));
    if (animated) animateTo(target);
    else { Object.assign(view, target); apply(); }
  }
  window.mapZoom = function(factor) {
    zoomBy(factor, { x: view.x + view.w / 2, y: view.y + view.h / 2 }, true);
  };
  window.mapZoomReset = function() { animateTo({ x: 0, y: 0, w: WORLD.w, h: WORLD.h }); };
  window.mapAnimateTo = function(target) { animateTo(target); };
  window._mapInterruptAnimation = function() { animationToken++; };

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.18 : 1/1.18, screenToWorld(e.clientX, e.clientY), false);
    document.getElementById('hint').classList.add('dim');
  }, { passive: false });

  /* Gestures (v16): one pointer pans, two pinch-zoom about the finger midpoint.
     Pointer capture only once a gesture is real (threshold / pinch start), so
     plain taps still deliver their click to the island paths underneath. */
  const pointers = new Map();
  let dragging = false, moved = false, startClient = null, startView = null;
  let dragPointerId = null, pinch = null;
  const DRAG_THRESHOLD = 7;

  function pinchPair() { const it = pointers.values(); return [it.next().value, it.next().value]; }
  function startDragFrom(p, id) {
    dragging = true; dragPointerId = id;
    startClient = { x: p.x, y: p.y };
    startView = { x: view.x, y: view.y };
  }
  function startPinch() {
    dragging = false; dragPointerId = null;
    const [p1, p2] = pinchPair();
    const d0 = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    if (d0 < 5) return;
    pinch = { d0, mid0: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
              view0: { x: view.x, y: view.y, w: view.w, h: view.h } };
    moved = true;
    animationToken++;
    svg.classList.add('panning');
    for (const id of pointers.keys()) { try { svg.setPointerCapture(id); } catch(_) {} }
    document.getElementById('hint').classList.add('dim');
  }
  function finishGesture() {
    dragging = false; dragPointerId = null; pinch = null;
    svg.classList.remove('panning');
    if (moved) {
      const suppress = (evt) => { evt.stopPropagation(); evt.preventDefault(); svg.removeEventListener('click', suppress, true); };
      svg.addEventListener('click', suppress, true);
      setTimeout(() => svg.removeEventListener('click', suppress, true), 300);
    }
  }

  svg.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { moved = false; startDragFrom(pointers.get(e.pointerId), e.pointerId); }
    else if (pointers.size === 2) startPinch();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size >= 2) {
      const [p1, p2] = pinchPair();
      const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (d < 5) return;
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const rect = svg.getBoundingClientRect();
      const v0 = pinch.view0;
      let newW = v0.w * (pinch.d0 / d);
      newW = Math.min(WORLD.w, Math.max(WORLD.w / ZOOM_MAX, newW));
      const k = newW / v0.w, newH = v0.h * k;
      const wx = v0.x + (pinch.mid0.x - rect.left) / rect.width  * v0.w;
      const wy = v0.y + (pinch.mid0.y - rect.top)  / rect.height * v0.h;
      view.w = newW; view.h = newH;
      view.x = wx - (mid.x - rect.left) / rect.width  * newW;
      view.y = wy - (mid.y - rect.top)  / rect.height * newH;
      clamp(); apply();
      return;
    }
    if (!dragging || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - startClient.x, dy = e.clientY - startClient.y;
    if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      moved = true;
      svg.classList.add('panning');
      try { svg.setPointerCapture(e.pointerId); } catch(_) {}
      document.getElementById('hint').classList.add('dim');
    }
    if (!moved) return;
    const rect = svg.getBoundingClientRect();
    view.x = startView.x - dx * (view.w / rect.width);
    view.y = startView.y - dy * (view.h / rect.height);
    clamp(); apply();
  });
  function onPointerLost(e) {
    if (!pointers.delete(e.pointerId)) return;
    try { svg.releasePointerCapture(e.pointerId); } catch(_) {}
    if (pinch) {
      if (pointers.size >= 2) { startPinch(); return; }
      pinch = null;
      if (pointers.size === 1) { const id = pointers.keys().next().value; startDragFrom(pointers.get(id), id); return; }
      finishGesture();
      return;
    }
    if (pointers.size === 0) finishGesture();
  }
  /* window-level so a pointer lifted off-map still ends the gesture */
  window.addEventListener('pointerup', onPointerLost);
  window.addEventListener('pointercancel', onPointerLost);
  document.addEventListener('keydown', (e) => {
    if (document.getElementById('takeover').classList.contains('open')) return;
    if (e.key === '+' || e.key === '=') { window.mapZoom(1.4); e.preventDefault(); }
    else if (e.key === '-' || e.key === '_') { window.mapZoom(0.714); e.preventDefault(); }
    else if (e.key === '0') { window.mapZoomReset(); e.preventDefault(); }
  });
  /* ---- live scale bar (v18): width & labels track true ground scale.
     m per CSS px = view.w * M_PER_UNIT / rendered stage width; the svg
     letterboxes (xMidYMid meet), so take min() of the two axis ratios.
     Bar span snaps to a nice number <= cap css px, where cap = 220 on desktop
     stages and 30% of stage width (floor 96) on narrow ones (v19 mobile variant),
     so the bar never dominates a phone screen; span >= cap/2.2 by construction. */
  const M_PER_UNIT = 1000 / __PXPERKM__;  /* geometry.json proj.px_per_km */
  const scaleBar = document.getElementById('scaleBar');
  const scaleMid = document.getElementById('scaleMid');
  const scaleEnd = document.getElementById('scaleEnd');
  const SCALE_NICE = [10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000];
  let stageW = 0, stageH = 0, scaleD = 0, scaleWpx = 0;
  function updateScale(force) {
    if (!scaleBar || stageW < 10) return;
    const pxPerUnit = Math.min(stageW / view.w, stageH / view.h);
    const mPerPx = M_PER_UNIT / pxPerUnit;
    const cap = Math.min(220, Math.max(96, stageW * 0.30));
    let d = SCALE_NICE[0];
    for (const n of SCALE_NICE) if (n / mPerPx <= cap) d = n;
    const w = d / mPerPx;
    if (force || d !== scaleD) {
      scaleMid.textContent = d >= 1000 ? String(d / 2000) : String(d / 2);
      scaleEnd.textContent = d >= 1000 ? (d / 1000) + ' km' : d + ' m';
      scaleD = d;
    }
    if (force || Math.abs(w - scaleWpx) >= 0.5) {
      scaleBar.style.width = w.toFixed(1) + 'px';
      scaleWpx = w;
    }
  }
  function setStage(w, h) { stageW = w; stageH = h; updateScale(true); }
  if (window.ResizeObserver) {
    /* contentRect is layout-based - immune to the intro scale(0.984) (mapReveal)
       and takeover scale(0.98) transforms that poison getBoundingClientRect */
    new ResizeObserver(es => { const c = es[es.length - 1].contentRect; setStage(c.width, c.height); }).observe(svg);
  } else {
    const measure = () => { const r = svg.getBoundingClientRect(); setStage(r.width, r.height); };
    window.addEventListener('resize', measure);
    measure();
  }
  apply();
})();
"""

JS_MOTION = r"""
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.map-marker, .volcano').forEach((el, i) => {
    el.style.setProperty('--pop', (0.55 + i * 0.026).toFixed(3) + 's');
  });
  setTimeout(() => document.body.classList.remove('intro-play'), reduced ? 0 : 2700);
  if (reduced) return;
  const svg = document.getElementById('giliMap');
  if (!svg) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
  function tick() {
    raf = null;
    cx += (tx - cx) * 0.07;
    cy += (ty - cy) * 0.07;
    if (!document.body.classList.contains('intro-play')) {
      svg.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
    }
    if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(tick);
  }
  window.addEventListener('mousemove', (e) => {
    if (document.body.classList.contains('takeover-open')) return;
    if (svg.classList.contains('panning')) return;
    tx = (e.clientX / window.innerWidth  - 0.5) * 10;
    ty = (e.clientY / window.innerHeight - 0.5) * 8;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
})();
"""

def main():
    # Durable land enrichment from live sheet (export: lombok-map-build/export_gili_land_meta.mjs).
    # When present, full PRICING.areas entries (segments/notes/tenure/invest) survive regenerates.
    land_meta_path = os.path.join(HERE, "land_meta.json")
    LAND_META = {}
    if os.path.isfile(land_meta_path):
        try:
            with open(land_meta_path, encoding="utf-8") as f:
                LAND_META = json.load(f)
        except Exception:
            LAND_META = {}

    pricing_areas = {}
    for k, tier in AREA_TIERS.items():
        meta = LAND_META.get(k)
        if isinstance(meta, dict) and meta.get("land"):
            # Full live-area object (tier/rental/buying/land/invest/…)
            entry = dict(meta)
            entry["tier"] = meta.get("tier") or tier
            if "beachfront" not in entry:
                entry["beachfront"] = k in BEACHFRONT_AREAS or bool(
                    (meta.get("land") or {}).get("has_beachfront")
                )
            pricing_areas[k] = entry
        else:
            pricing_areas[k] = {"tier": tier, "beachfront": k in BEACHFRONT_AREAS}
    doc = []
    A = doc.append
    A(HEAD)
    A("<style>")
    A(CSS); A(CSS2); A(CSS3)
    A("</style>\n</head>")
    A('<body data-mode="discover" class="intro-play">')
    A("<!-- GEO NOTE: real OSM coastlines. Projection: " + G["proj"]["note"]
      + " | LON_W=%s LON_E=%s LAT_N=%s LAT_S=%s | %s px/km. Rebuild: build/build_geometry.py + build/gen_page.py -->"
      % (G["proj"]["LON_W"], G["proj"]["LON_E"], G["proj"]["LAT_N"], round(G["proj"]["LAT_S"], 5), G["proj"]["px_per_km"]))
    A(FRAME)
    A(svg_stage())
    A(UI_TAIL)
    A("<script>")
    A("/* ============ DATA ============ */")
    A("const AREAS = " + json.dumps(AREAS_JS, ensure_ascii=False, indent=1) + ";")
    A("const AREA_ORDER = " + json.dumps(AREA_ORDER) + ";")
    A("const REGIONS = " + json.dumps(REGIONS_JS, ensure_ascii=False) + ";")
    A("const PRICING = { tiers: " + json.dumps(TIERS_JS) + ", areas: " + json.dumps(pricing_areas) + " };")
    A(JS_CORE)
    A(JS_ENGINE.replace("__PXPERKM__", str(G["proj"]["px_per_km"])))
    A("</script>")
    A("<script>")
    A(JS_MOTION)
    A("</script>")
    A("</body>\n</html>")
    html = "\n".join(doc)
    out = os.path.join(HERE, "index.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote", out, len(html), "bytes,", html.count("\n") + 1, "lines")

    # Compare / Ledger is not in the gen_page template. Fragments in build/ledger/
    # are injected post-write so regenerates keep Core mid · tenure · ledger UI.
    import shutil, subprocess
    inject = os.path.join(HERE, "inject_ledger.mjs")
    if os.path.isfile(inject):
        node = shutil.which("node")
        if node:
            print("post-build: inject_ledger.mjs …")
            r = subprocess.run(
                [node, inject, out],
                cwd=HERE,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if r.stdout:
                print(r.stdout.rstrip())
            if r.returncode != 0:
                if r.stderr:
                    print(r.stderr.rstrip())
                raise SystemExit("inject_ledger.mjs failed: %s" % r.returncode)
            with open(out, encoding="utf-8") as f:
                html2 = f.read()
            if 'id="ledger"' not in html2 or "(function initLedger()" not in html2:
                raise SystemExit("ledger missing after inject")
        else:
            print("WARN: node not on PATH — Compare ledger not injected into build/")
    else:
        print("WARN: inject_ledger.mjs missing — Compare ledger not injected")

    # Atlas bridge (notifyAtlasParent + areaName + sheet URL mirror) — framed chrome.
    # Template usually has these; wire_atlas_bridge restores if a rebuild strips them.
    # Same pattern as Sumba build_sumba.py + Sumbawa build.py.
    atlas_root = os.path.abspath(os.path.join(HERE, "..", ".."))

    def _atlas_bridge_ok(src):
        if "function notifyAtlasParent" not in src:
            return False
        if "history.replaceState" not in src:
            return False
        chunk = src.split("function notifyAtlasParent", 1)[-1][:1200]
        return "areaName" in chunk

    with open(out, encoding="utf-8") as f:
        html_bridge = f.read()
    if not _atlas_bridge_ok(html_bridge):
        wire_bridge = os.path.join(atlas_root, "lombok-map-build", "wire_atlas_bridge.mjs")
        node = shutil.which("node")
        if node and os.path.isfile(wire_bridge):
            print("post-build: atlas bridge incomplete — wire_atlas_bridge.mjs …")
            r = subprocess.run(
                [node, wire_bridge],
                cwd=atlas_root,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if r.stdout:
                print(r.stdout.rstrip()[-600:])
            if r.returncode != 0:
                if r.stderr:
                    print(r.stderr.rstrip())
                raise SystemExit("wire_atlas_bridge.mjs failed: %s" % r.returncode)
            with open(out, encoding="utf-8") as f:
                html_bridge = f.read()
            if not _atlas_bridge_ok(html_bridge):
                raise SystemExit(
                    "atlas bridge still incomplete after wire "
                    "(need notifyAtlasParent + replaceState + areaName)"
                )
            print("atlas bridge restored via wire_atlas_bridge")
        else:
            raise SystemExit(
                "atlas bridge incomplete and wire_atlas_bridge/node unavailable"
            )
    else:
        print("atlas bridge OK (notify · areaName · URL mirror)")

    # Place UX (hop / focus / folio / close-area / place-share) lives in the template.
    # Assert after write so a bare edit cannot strip framed screening chrome.
    # If missing: run atlas wire_place_ux (same pattern as Sumba / Sumbawa builders).
    place_ux_need = [
        ("hopAdjacentArea", "function hopAdjacentArea"),
        ("focusMapOnArea", "function focusMapOnArea"),
        ("folioName", 'id="folioName"'),
        ("folioHop", "takeover__hop"),
        ("hop-area", "hop-area"),
        ("close-area", "close-area"),
        ("placeShare", "function placeShareUrl"),
        ("placeShareBtn", "data-place-share"),
    ]
    with open(out, encoding="utf-8") as f:
        html_ux = f.read()
    place_ux_missing = [name for name, probe in place_ux_need if probe not in html_ux]
    # openArea must call focusMapOnArea(key)
    stripped = html_ux.replace("function focusMapOnArea(key)", "")
    if "focusMapOnArea(key)" not in stripped and "focusMapOnArea( key" not in stripped:
        place_ux_missing.append("focusCall")
    wire_place = os.path.join(atlas_root, "lombok-map-build", "wire_place_ux.mjs")
    if place_ux_missing:
        node = shutil.which("node")
        if node and os.path.isfile(wire_place):
            print("post-build: place UX missing %s — wire_place_ux.mjs …" % place_ux_missing)
            r = subprocess.run(
                [node, wire_place],
                cwd=atlas_root,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if r.stdout:
                print(r.stdout.rstrip()[-600:])
            if r.returncode != 0:
                if r.stderr:
                    print(r.stderr.rstrip())
                raise SystemExit("wire_place_ux.mjs failed: %s" % r.returncode)
            with open(out, encoding="utf-8") as f:
                html_ux = f.read()
            place_ux_missing = [name for name, probe in place_ux_need if probe not in html_ux]
            stripped = html_ux.replace("function focusMapOnArea(key)", "")
            if "focusMapOnArea(key)" not in stripped and "focusMapOnArea( key" not in stripped:
                place_ux_missing.append("focusCall")
            if place_ux_missing:
                raise SystemExit(
                    "place UX still missing after wire: %s" % place_ux_missing
                )
            print("place UX restored via wire_place_ux")
        else:
            raise SystemExit(
                "place UX missing %s and wire_place_ux/node unavailable"
                % place_ux_missing
            )
    else:
        print("place UX OK (hop · focus · folio · close-area · share)")

if __name__ == "__main__":
    main()
