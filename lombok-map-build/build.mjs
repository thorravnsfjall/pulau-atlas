// build.mjs — generate all Lombok SVG geometry from real boundary data.
import fs from 'fs';
import * as topojson from 'topojson-client';
import pc from 'polygon-clipping';
import { Delaunay } from 'd3-delaunay';
import { KABUPATEN, REGION_DEFS, PLACES, AREA_ORDER, VOLCANOES, LAKE, ROADS } from './data/places.mjs';

const topo = JSON.parse(fs.readFileSync('./data/ntb-topo.json', 'utf8'));
const baliTopo = JSON.parse(fs.readFileSync('./data/bali-topo.json', 'utf8'));
const coll = topo.objects['nusa-tenggara-barat'];
const LOMBOK_IDS = Object.keys(KABUPATEN);

const geomOf = id => coll.geometries.find(g => g.id === id);
const featOf = id => topojson.feature(topo, geomOf(id));
const toMulti = geom => geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
const ringArea = ring => Math.abs(ring.reduce((s, p, i) => {
  const q = ring[(i + 1) % ring.length]; return s + (p[0] * q[1] - q[0] * p[1]);
}, 0) / 2);

// ---------- projection ----------
const lombokFeats = LOMBOK_IDS.map(featOf);
let minLon = 1e9, maxLon = -1e9, minLat = 1e9, maxLat = -1e9;
for (const f of lombokFeats) for (const poly of toMulti(f.geometry)) for (const ring of poly) for (const [lon, lat] of ring) {
  if (lon < minLon) minLon = lon; if (lon > maxLon) maxLon = lon;
  if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
}
const midLat = (minLat + maxLat) / 2;
const COSL = Math.cos(midLat * Math.PI / 180);
const FX0 = 130, FX1 = 596, FY0 = 68, FY1 = 456;
const scale = Math.min((FX1 - FX0) / ((maxLon - minLon) * COSL), (FY1 - FY0) / (maxLat - minLat));
const islandW = (maxLon - minLon) * COSL * scale, islandH = (maxLat - minLat) * scale;
const X0 = FX0 + ((FX1 - FX0) - islandW) / 2, Y0 = FY0 + ((FY1 - FY0) - islandH) / 2;
const PX = lon => X0 + (lon - minLon) * COSL * scale;
const PY = lat => Y0 + (maxLat - lat) * scale;
const P = ([lon, lat]) => [PX(lon), PY(lat)];
const r2 = n => Math.round(n * 100) / 100;

const ringToPath = (ring, close = true) =>
  'M ' + ring.map(p => `${r2(p[0])} ${r2(p[1])}`).join(' L ') + (close ? ' Z' : '');
const multiToPath = mp => mp.map(poly => poly.map(ring => ringToPath(ring)).join(' ')).join(' ');
const projRing = ring => ring.map(P);
const projMulti = mp => mp.map(poly => poly.map(projRing));

// ---------- land ----------
const landGeom = topojson.merge(topo, LOMBOK_IDS.map(geomOf));
const landMulti = toMulti(landGeom);
const polysByArea = [...landMulti].sort((a, b) => ringArea(b[0]) - ringArea(a[0]));
const mainlandPoly = polysByArea[0];
const satellitePolys = polysByArea.slice(1).filter(p => ringArea(p[0]) * scale * scale * COSL > 3);
const mainlandProj = [mainlandPoly.map(projRing)];
const satellitesProj = satellitePolys.map(p => p.map(projRing));

// ---------- kabupaten outlines ----------
const kabPaths = LOMBOK_IDS.map(id => ({
  regency: KABUPATEN[id],
  path: multiToPath(projMulti(toMulti(featOf(id).geometry))),
}));

// ---------- editorial regions ----------
const box = ([a, b, c, d]) => [[[a, b], [c, b], [c, d], [a, d], [a, b]]];
const regionGeoms = {};
const takenByKab = {};
for (const def of REGION_DEFS) {
  const kabMp = toMulti(featOf(def.kab).geometry);
  let g;
  if (def.all) g = kabMp;
  else if (def.box) g = pc.intersection(kabMp, box(def.box));
  else if (def.poly) g = pc.intersection(kabMp, [[[...def.poly, def.poly[0]]]]);
  else if (def.boxes) g = pc.intersection(kabMp, def.boxes.map(b => box(b)[0]));
  else if (def.rest) g = takenByKab[def.kab] ? pc.difference(kabMp, takenByKab[def.kab]) : kabMp;
  takenByKab[def.kab] = takenByKab[def.kab] ? pc.union(takenByKab[def.kab], g) : g;
  regionGeoms[def.id] = g;
}

// ---------- areas: voronoi ----------
const membersOf = rid => AREA_ORDER.filter(a => PLACES[a].region === rid);
const areaShapes = {};
const regionProj = {};
for (const def of REGION_DEFS) {
  const rid = def.id;
  const rp = projMulti(regionGeoms[rid]);
  regionProj[rid] = rp;
  const members = membersOf(rid);
  if (!members.length) continue;
  if (members.length === 1) { areaShapes[members[0]] = multiToPath(rp); continue; }
  const pts = members.map(a => P([PLACES[a].lon, PLACES[a].lat]));
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  for (const poly of rp) for (const ring of poly) for (const [x, y] of ring) {
    bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
  }
  const vor = Delaunay.from(pts).voronoi([bx0 - 5, by0 - 5, bx1 + 5, by1 + 5]);
  members.forEach((a, i) => {
    const cell = vor.cellPolygon(i);
    if (!cell) return;
    const clipped = pc.intersection(rp, [[cell]]);
    if (clipped.length) areaShapes[a] = multiToPath(clipped);
  });
}

// ---------- markers & annotations ----------
const markers = [], annotations = [];
const bySide = { w: [], e: [], s: [], n: [] };
for (const id of AREA_ORDER) {
  const pl = PLACES[id];
  const [x, y] = P([pl.lon, pl.lat]);
  if (pl.label === 'a') bySide[pl.side || 'w'].push({ id, x, y, pl });
  else markers.push({ id, region: pl.region, name: pl.name, x: r2(x), y: r2(y),
    lanchor: pl.lanchor || 'middle', ldx: pl.ldx || 0, ldy: pl.ldy || 0 });
}
for (const side of Object.keys(bySide)) {
  const list = bySide[side];
  if (!list.length) continue;
  list.sort((a, b) => side === 's' ? a.x - b.x : a.y - b.y);
  list.forEach((it, i) => {
    let lx, ly, anchor;
    if (side === 'w') { lx = it.x - 20 - (i % 2) * 6; ly = it.y + (i - (list.length - 1) / 2) * 9 - 2; anchor = 'end'; }
    else if (side === 'e') { lx = it.x + 20; ly = it.y; anchor = 'start'; }
    else { lx = it.x - 6 + (i % 2) * 12; ly = it.y + 15 + (i % 2) * 13; anchor = 'middle'; }
    lx += it.pl.ldx || 0; ly += it.pl.ldy || 0;
    annotations.push({
      id: it.id, region: it.pl.region, name: it.pl.name,
      x: r2(it.x), y: r2(it.y), lx: r2(lx), ly: r2(ly), anchor,
    });
  });
}

// ---------- region labels, viewboxes ----------
const centroidOf = mp => {
  const ring = mp.map(p => p[0]).sort((a, b) => ringArea(b) - ringArea(a))[0];
  let sx = 0, sy = 0, sa = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0c, y0c] = ring[i], [x1c, y1c] = ring[(i + 1) % ring.length];
    const cr = x0c * y1c - x1c * y0c; sa += cr; sx += (x0c + x1c) * cr; sy += (y0c + y1c) * cr;
  }
  return [sx / (3 * sa), sy / (3 * sa)];
};
const LABEL_NUDGE = {
  senggigi_coast: [-87, 41.4], sembalun: [23.6, 42.3], gili_pemenang: [-48, -14],
  mataram: [-12, 4], kuta_coast: [-6, -10], southeast: [46, -18],
  rinjani_north: [-6, -4], east_coast: [16, -26], praya_plain: [-2, -4],
  sekotong: [10, 8], tetebatu_belt: [2, 12],
};
const regions = REGION_DEFS.map(def => {
  const rp = regionProj[def.id];
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  const extend = (x, y) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); };
  for (const poly of rp) for (const ring of poly) for (const [x, y] of ring) extend(x, y);
  for (const m of markers.filter(m => m.region === def.id)) extend(m.x, m.y);
  for (const a of annotations.filter(a => a.region === def.id)) { extend(a.x, a.y); extend(a.lx, a.ly); }
  const [cx, cy] = centroidOf(rp);
  const [dx, dy] = LABEL_NUDGE[def.id] || [0, 0];
  const iconicPl = PLACES[def.iconic];
  return {
    id: def.id, name: def.name, vibe: def.vibe,
    iconic: def.iconic, iconic_display: iconicPl.name.toUpperCase(),
    parent_regency: KABUPATEN[def.kab],
    path: multiToPath(rp),
    label_svg: [r2(cx + dx), r2(cy + dy)],
    viewbox_svg: [r2(bx0 - 3), r2(by0 - 3), r2(bx1 - bx0 + 6), r2(by1 - by0 + 6)],
    members: membersOf(def.id),
  };
});

// ---------- volcano, lake, roads, hints ----------
const volcanoes = VOLCANOES.map(v => ({ ...v, x: r2(PX(v.lon)), y: r2(PY(v.lat)) }));
const lake = { name: LAKE.name, x: r2(PX(LAKE.lon)), y: r2(PY(LAKE.lat)) };
const roads = ROADS.map(w => ringToPath(w.map(P), false));
const baliGeom = topojson.merge(baliTopo, baliTopo.objects.bali.geometries);
const baliMain = [...toMulti(baliGeom)].sort((a, b) => ringArea(b[0]) - ringArea(a[0]))[0];
const baliHint = ringToPath(baliMain[0].filter((_, i) => i % 2 === 0).map(P));
const sumbawaGeom = topojson.merge(topo, ['52-04', '52-07'].map(geomOf));
const sumbawaMain = [...toMulti(sumbawaGeom)].sort((a, b) => ringArea(b[0]) - ringArea(a[0]))[0];
const sumbawaHint = ringToPath(sumbawaMain[0].filter((_, i) => i % 2 === 0).map(P));

const geo = {
  meta: {
    source: 'HDX/BPS via ghapsara/indonesia-atlas — kabupaten-level TopoJSON, quantized ~13m',
    projection: { minLon, maxLon, minLat, maxLat, scale: r2(scale), X0: r2(X0), Y0: r2(Y0), cosLat: COSL },
    generatedAt: new Date().toISOString(),
  },
  mainlandPath: multiToPath(mainlandProj),
  satellitePaths: satellitesProj.map(s => multiToPath([s])),
  kabPaths, regions, areaShapes, markers, annotations, volcanoes, lake, roads,
  hints: { bali: baliHint, sumbawa: sumbawaHint },
  island: { x0: r2(X0), y0: r2(Y0), w: r2(islandW), h: r2(islandH) },
};
fs.mkdirSync('./out', { recursive: true });
fs.writeFileSync('./out/geo.json', JSON.stringify(geo, null, 1));

// ---------- QA preview ----------
const tierFill = { S: '#7a3e1f', A: '#a85c36', B: '#c48450', C: '#d4a878', D: '#c8b896', E: '#e0d5b5' };
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 500" font-family="Georgia,serif">
<rect width="700" height="500" fill="#f4ecdc"/>
<path d="${geo.hints.bali}" fill="#e3dcc4" stroke="#c9bd9d" stroke-width="0.6"/>
<path d="${geo.hints.sumbawa}" fill="#e3dcc4" stroke="#c9bd9d" stroke-width="0.6"/>
<path d="${geo.mainlandPath}" fill="#e9dcb4" stroke="#a1844e" stroke-width="0.95"/>
${geo.satellitePaths.map(p => `<path d="${p}" fill="#e9dcb4" stroke="#a1844e" stroke-width="0.7"/>`).join('\n')}
${geo.regions.map(rg => `<path d="${rg.path}" fill="none" stroke="#2a5d4e" stroke-width="0.5" stroke-dasharray="2 2" opacity="0.85"/>`).join('\n')}
${AREA_ORDER.map(a => areaShapes[a] ? `<path d="${areaShapes[a]}" fill="${tierFill[PLACES[a].tier]}" fill-opacity="0.35" stroke="#53442b" stroke-width="0.25"/>` : '').join('\n')}
${geo.markers.map(m => `<circle cx="${m.x}" cy="${m.y}" r="1.7" fill="#2a2420"/><text x="${m.x + m.ldx}" y="${m.y - 4 + m.ldy}" font-size="5.5" text-anchor="${m.lanchor}" fill="#2a2420">${m.name.toUpperCase()}</text>`).join('\n')}
${geo.annotations.map(a => `<line x1="${a.lx}" y1="${a.ly}" x2="${a.x}" y2="${a.y}" stroke="#6b5f4f" stroke-width="0.35"/><circle cx="${a.x}" cy="${a.y}" r="1.4" fill="#2a2420"/><text x="${a.lx}" y="${a.ly}" font-size="5.5" font-style="italic" text-anchor="${a.anchor}" fill="#2a2420">${a.name}</text>`).join('\n')}
${geo.regions.map(rg => `<text x="${rg.label_svg[0]}" y="${rg.label_svg[1]}" font-size="8" font-style="italic" text-anchor="middle" fill="#2a5d4e">${rg.name}</text>`).join('\n')}
${geo.volcanoes.map(v => `<path d="M ${v.x - 5} ${v.y + 3.5} L ${v.x} ${v.y - 5} L ${v.x + 5} ${v.y + 3.5} Z" fill="#f6ecd2" stroke="#2a5d4e" stroke-width="0.7"/><text x="${v.x}" y="${v.y + 11}" font-size="6.5" font-style="italic" text-anchor="middle" fill="#2a5d4e">${v.name}</text><text x="${v.x}" y="${v.y + 17.5}" font-size="4.8" text-anchor="middle" fill="#6b5f4f">${v.elev}</text>`).join('\n')}
<ellipse cx="${lake.x}" cy="${lake.y}" rx="4.5" ry="2.8" fill="#bcd3d8" stroke="#6b9bb8" stroke-width="0.4"/>
${geo.roads.map(rd => `<path d="${rd}" fill="none" stroke="#8a744c" stroke-width="0.45" stroke-dasharray="2.2 1.6"/>`).join('\n')}
</svg>`;
svg = svg.replace(/&(?!amp;)/g, '&amp;');
fs.writeFileSync('./out/preview.svg', svg);
console.log('bbox lon', minLon.toFixed(4), maxLon.toFixed(4), 'lat', minLat.toFixed(4), maxLat.toFixed(4));
console.log('island px', geo.island, 'satellites:', satellitePolys.length);
console.log('areas with shapes:', Object.keys(areaShapes).length, '/', AREA_ORDER.length);
console.log('regions:', regions.map(rg => `${rg.id}(${rg.members.length})`).join(' '));
