// The J.C. Penney warehouse (Edison) with its painted walls, and Energizer Park. Outlines are mapped; what is measured and what is drawn stands in list-city.js.
import * as T from 'three';
import { Kit, P, D, rect, mass, sign, ccw, face } from './parts.js';

// A painted wall: draw(g) works in metres, x from the middle to the right, y up; shape is the outline of the wall in the same metres.
function painted(k, u, v, dir, shape, draw, px = 22) {
  const X = shape.map(p => p[0]), x0 = Math.min(...X), w = Math.max(...X) - x0, h = Math.max(...shape.map(p => p[1])), c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
  const g = c.getContext('2d'); g.setTransform(px, 0, 0, -px, -x0 * px, c.height); draw(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const geo = new T.ShapeGeometry(new T.Shape(shape.map(p => new T.Vector2(...p)))), q = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, (q.getX(i) - x0) / w, q.getY(i) / h);
  const o = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, roughness: .92 })), a = dir * D; o.position.copy(P(u + Math.cos(a) * .07, v + Math.sin(a) * .07, 0)); o.rotation.y = a + Math.PI / 2; o.receiveShadow = true; k.extra.push(o);
}
const RED = '#8f5b4e', CREAM = '#cfc0a8', PALE = '#e0d5c0', SHADE = '#8d7d6b', DARK = '#61392f', STONE = '#a9a294';
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const path = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
const oval = (g, c, x, y, rx, ry, a0 = 0, a1 = 7, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, a0, a1); g.fill(); };
const words = (g, c, s, x, y, h) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `bold ${h}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = DARK; g.fillText(s, h * .05, h * .06); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
const FLOOR = 3.85, Y0 = 8.4;
// Painted stone: ground floor blocks, uprights between the bays, a painted fan over the top window, obelisks at the ends.
function stonework(g, x0, x1, top, bays, obelisks) {
  box(g, RED, x0, 0, x1 - x0, 62); box(g, CREAM, x0, 0, x1 - x0, 7.2); g.fillStyle = SHADE; for (let y = .9; y < 7.2; y += .9) g.fillRect(x0, y, x1 - x0, .07); box(g, PALE, x0, 7.2, x1 - x0, .7); box(g, SHADE, x0, 7.05, x1 - x0, .15);
  for (const [x, arch, n = 9] of bays) { const h = Y0 + n * FLOOR; for (const s of [-1, 1]) { box(g, SHADE, x + s * 2.35 - .28, 7.9, .7, h - 7.9); box(g, CREAM, x + s * 2.35 - .4, 7.9, .7, h - 7.9); box(g, PALE, x + s * 2.35 - .5, h - .3, .95, .4); } for (let i = 1; i < n; i++) { box(g, CREAM, x - 1.95, Y0 + i * FLOOR - 1.05, 3.9, .32); box(g, DARK, x - 1.95, Y0 + i * FLOOR - 1.15, 3.9, .1); }
    if (arch) { oval(g, SHADE, x + .1, h + .05, 2.6, 2.6, 0, Math.PI); oval(g, PALE, x, h + .1, 2.55, 2.55, 0, Math.PI); oval(g, '#46525a', x, h + .1, 1.9, 1.9, 0, Math.PI); g.strokeStyle = PALE; g.lineWidth = .13; for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; g.beginPath(); g.moveTo(x, h + .1); g.lineTo(x + 1.9 * Math.cos(a), h + .1 + 1.9 * Math.sin(a)); g.stroke(); } oval(g, PALE, x, h + .1, .55, .55, 0, Math.PI); } }
  for (const x of obelisks) { path(g, SHADE, [[x - 1, 8], [x + 1.65, 8], [x + 1.2, 42], [x + .2, 45.4], [x - .8, 42]]); path(g, CREAM, [[x - 1.3, 8], [x + 1.3, 8], [x + .95, 42], [x, 45.4], [x - .95, 42]]); path(g, PALE, [[x - 1.3, 8], [x - .4, 8], [x - .3, 42], [x, 45.4], [x - .95, 42]]); }
  box(g, CREAM, x0, top - 1.3, x1 - x0, .55); box(g, DARK, x0, top - 1.45, x1 - x0, .15);
}
// Our own simple rider on a pedestal, and a robed figure on a tall column in a niche.
function rider(g) {
  box(g, SHADE, -3.4, 8, 7.6, 13); box(g, PALE, -3.8, 8, 7.3, 12.4); for (let y = 10; y < 20; y += 2) box(g, STONE, -3.8, y, 7.3, .08); box(g, CREAM, -4.6, 20.2, 9, 1.1);
  for (const [c, d] of [['#5e5a52', .35], ['#8f8a7e', 0]]) { path(g, c, [[-3.6 + d, 21.3], [-2.9 + d, 21.3], [-2.3 + d, 25], [2.2 + d, 25], [2.3 + d, 21.3], [3 + d, 21.3], [3.3 + d, 26], [3.5 + d, 28.6], [2.6 + d, 30], [-2.4 + d, 30], [-3.2 + d, 32.6], [-4.6 + d, 33.6], [-5.6 + d, 31.6], [-4.4 + d, 31], [-4.1 + d, 28], [-3.4 + d, 26]]); path(g, c, [[-4.2 + d, 24], [-5.4 + d, 23.4], [-5 + d, 26.2], [-3.4 + d, 27.4]]); path(g, c, [[-1.3 + d, 26.4], [1.6 + d, 26.6], [1.3 + d, 34], [.7 + d, 35], [-.7 + d, 35], [-1.2 + d, 33.6]]); oval(g, c, d, 36, .85, 1.05); path(g, c, [[.8 + d, 34.6], [2.3 + d, 36.4], [2.9 + d, 36], [1.3 + d, 32.6]]); box(g, c, 2.45 + d, 33.5, .28, 7.6); box(g, c, 1.9 + d, 38, 1.4, .28); path(g, c, [[-.9 + d, 36.6], [-.9 + d, 37.8], [-.4 + d, 37.2], [d, 38], [.4 + d, 37.2], [.9 + d, 37.8], [.9 + d, 36.6]]); }
  path(g, '#b9b4a6', [[-1, 27], [-.2, 27], [-.1, 34], [-.9, 33.6]]); path(g, '#b9b4a6', [[-2.3, 28.6], [2.2, 28.6], [2, 29.6], [-2.3, 29.6]]);
}
function niche(g, x) {
  box(g, STONE, x - 6.6, 7.9, 13.2, 35); oval(g, STONE, x, 42.9, 6.6, 6.2, 0, Math.PI); box(g, RED, x - 5.4, 7.9, 10.8, 35); oval(g, RED, x, 42.9, 5.4, 5.1, 0, Math.PI); path(g, DARK, [[x - 5.4, 7.9], [x - 4.4, 7.9], [x - 4.4, 43], [x - 3.6, 46], [x - 5.4, 43]]);
  box(g, SHADE, x - 2.6, 8, 6.2, 12); box(g, PALE, x - 3, 8, 5.8, 11.6); box(g, STONE, x - 1.6, 10, 3, 7.4); box(g, CREAM, x - 3.5, 19.4, 6.8, .9); box(g, SHADE, x - 1.6, 20.3, 4, 8); box(g, PALE, x - 2, 20.3, 3.6, 8); box(g, CREAM, x - 2.6, 28, 5, .7);
  for (const [c, d] of [['#5f655d', .3], ['#92998d', 0]]) { path(g, c, [[x - 1.9 + d, 28.7], [x + 1.9 + d, 28.7], [x + 1.1 + d, 34], [x + 1.2 + d, 37.2], [x + 4.4 + d, 38.8], [x + 4.3 + d, 39.6], [x + .8 + d, 38.7], [x - .8 + d, 38.7], [x - 4.3 + d, 39.6], [x - 4.4 + d, 38.8], [x - 1.2 + d, 37.2], [x - 1.1 + d, 34]]); oval(g, c, x + d, 39.9, .75, .95); }
  for (const i of [-1.1, -.4, .3, 1]) path(g, '#6e756b', [[x + i, 28.9], [x + i + .16, 28.9], [x + i * .5 + .1, 36.6], [x + i * .5, 36.6]]); oval(g, SHADE, x + .2, 43.6, 2.3, 2.3); oval(g, PALE, x, 43.7, 2.2, 2.2); g.strokeStyle = STONE; g.lineWidth = .16; for (const r of [.7, 1.5]) { g.beginPath(); g.ellipse(x, 43.7, r, 2.2, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 2.2, 43.7); g.lineTo(x + 2.2, 43.7); g.stroke();
}
export function penneyWarehouse() {
  const k = new Kit(), M = 'paint_8f5b4e', C = 'paint_cfc0a8', rows = Array.from({ length: 11 }, (_, i) => [1.2 + (i ? Y0 - 1.2 + (i - 1) * FLOOR : 0), 2.5, 4.4, { mull: 4, bars: 2, frame: 'darkmetal', t: .1 }]);
  mass(k, rect(-27.6, 27.5, -55.8, 55.8), 0, 51, { wall: M, trim: C, parapet: .9, bay: 5.9, rows, belts: [[7.3, .5, .08]], skip: dir => Math.abs(((dir + 540) % 360) - 180) > 30 });
  const up = { wall: M, trim: C, parapet: .5 }; mass(k, rect(-27.6, 27.5, -55.8, -41), 51, 56.5, up); mass(k, rect(-27.6, -6, 49.5, 55.8), 51, 56.6, up); mass(k, rect(5, 14, -38, 46), 51, 55, { ...up, wall: 'redbrick' });
  k.gable('roofing', M, -27.6, 27.5, -55.8, -55, 56.8, 60, 'v', 0);
  const glass = (u, v, dir, x, n) => { const a = dir * D, U = u - Math.sin(a) * x + Math.cos(a) * .08, V = v + Math.cos(a) * x + Math.sin(a) * .08; for (let i = 0; i < n; i++) k.window(U, V, Y0 + i * FLOOR, 3.7, 2.6, dir, { mull: 4, bars: 2, frame: 'darkmetal', t: .1 }); k.window(U, V, 1.6, 3.7, 4, dir, { mull: 3, frame: 'darkmetal', t: .1 }); };
  // South wall.
  const S = [[-21, 1], [-15.9, 1], [-10.8, 1], [10.8, 1], [15.9, 1], [21, 1]]; painted(k, -.05, -55.8, -90, [[-27.5, 0], [27.5, 0], [27.5, 56.9], [0, 60], [-27.5, 56.9]], g => { stonework(g, -27.5, 27.5, 56.9, S, [-25.5, 25.5]); rider(g); words(g, PALE, 'SAINT', -13.5, 50.6, 5.6); words(g, PALE, 'LOUIS', 13.5, 50.6, 5.6); oval(g, SHADE, .2, 50.2, 4.1, 4.1); oval(g, PALE, 0, 50.4, 4, 4); oval(g, STONE, 0, 50.4, 3.1, 3.1); oval(g, PALE, 0, 50.4, 2.6, 2.6); for (let i = 0; i < 12; i++) oval(g, DARK, 2.1 * Math.cos(i * Math.PI / 6), 50.4 + 2.1 * Math.sin(i * Math.PI / 6), .16, .16); oval(g, SHADE, 0, 50.4, 1, 1); });
  for (const [x] of S) glass(-.05, -55.8, -90, x, 9);
  // West wall, seen from the west: north is left.
  const Wb = [[-47.2, 0, 10], [-41.2, 1], [-35.7, 1], [-30.2, 1], [-24.7, 1], [-19.2, 1], [1, 1], [6.5, 1], [12, 1], [17.5, 1], [23, 1], [28.5, 1], [40.5, 0, 10], [46.5, 0, 10]]; painted(k, -27.6, 0, 180, [[-55.8, 0], [55.8, 0], [55.8, 57], [41, 57], [41, 51.9], [-49.5, 51.9], [-49.5, 57], [-55.8, 57]], g => { stonework(g, -55.8, 55.8, 51.9, Wb, [-52.6, 34.4, 52.6]); niche(g, -9); }, 20);
  for (const [x, , n = 9] of Wb) glass(-27.6, 0, 180, x, n);
  // North wall: Wikipedia tells of three painted sides; this one is drawn plainer.
  const Nb = [-20.4, -12.3, -4.1, 4.1, 12.3, 20.4].map(x => [x, 1]); painted(k, 0, 55.8, 90, [[-27.2, 0], [27.2, 0], [27.2, 57], [6, 57], [6, 51.9], [-27.2, 51.9]], g => stonework(g, -27.2, 27.2, 51.9, Nb, [-25, 25])); for (const [x] of Nb) glass(0, 55.8, 90, x, 9);
  return k;
}

// Energizer Park. y 0 is 33 m on the map: the field lies at -12, the walkway all round at +4, the top of the roof at +18.
const PITCH = -12, DECK = 4, IN = [-39, 37, -65, 49];   // inner edge of the seats: u, u, v, v
export const PIT = [{ ring: rect(-66, 64, -82, 73), y: 33 + PITCH - .6, reach: 0 }];
const at = ([u, v]) => { const c = Math.cos(-14.75 * D), s = Math.sin(-14.75 * D); return [-1676 + u * c - v * s, 489 + u * s + v * c]; };
PIT[0].ring = PIT[0].ring.map(at);
export const NOTREES = [-52, 0, 50].flatMap(u => [-80, -35, 15, 60].map(v => [...at([u, v]), 34]));   // the trees of 2017 that stood here
export const PARK = [rect(-84, 83, -106, 86)];
export function energizerPark() {
  const k = new Kit(), W = 'paint_e9ebeb', N = 'paint_1f2a4d', R = 'paint_b8263c', ND = 'paint_151c36', RD = 'paint_7d1b2b', C = 'concrete';
  // Field with mown stripes and lines.
  { const c = document.createElement('canvas'), px = 12, w = 76, h = 114; c.width = w * px; c.height = h * px; const g = c.getContext('2d'); for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#476a3c' : '#547a48'; g.fillRect(0, (i * h / 18) * px, w * px, h / 18 * px + 1); } g.setTransform(px, 0, 0, px, w / 2 * px, h / 2 * px); g.strokeStyle = '#f2f4f0'; g.fillStyle = '#f2f4f0'; g.lineWidth = .14; const a = 33.8, b = 52.1, dot = (x, y) => { g.beginPath(); g.arc(x, y, .2, 0, 7); g.fill(); }; g.strokeRect(-a, -b, 2 * a, 2 * b); g.beginPath(); g.moveTo(-a, 0); g.lineTo(a, 0); g.stroke(); g.beginPath(); g.arc(0, 0, 9.15, 0, 7); g.stroke(); dot(0, 0);
    for (const s of [-1, 1]) { g.strokeRect(-20.16, s > 0 ? b - 16.5 : -b, 40.32, 16.5); g.strokeRect(-9.16, s > 0 ? b - 5.5 : -b, 18.32, 5.5); dot(0, s * (b - 11)); const t = Math.acos(5.5 / 9.15), m = -s * Math.PI / 2; g.beginPath(); g.arc(0, s * (b - 11), 9.15, m - t, m + t); g.stroke(); for (const q of [-1, 1]) { g.beginPath(); const z = Math.atan2(-s, -q); g.arc(q * a, s * b, 1, z - Math.PI / 4, z + Math.PI / 4); g.stroke(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .95 })); o.rotation.x = -Math.PI / 2; o.position.copy(P(-1, -8, PITCH)); o.receiveShadow = true; k.extra.push(o); }
  for (const s of [-1, 1]) { const v = -8 + s * 52.1, w = v + s * 2; for (const u of [-3.66, 3.66]) { k.bar('white', [u - 1, v, PITCH], [u - 1, v, PITCH + 2.44], .06); k.bar('white', [u - 1, w, PITCH], [u - 1, v, PITCH + 2.44], .03); } k.bar('white', [-4.66, v, PITCH + 2.44], [2.66, v, PITCH + 2.44], .06); }
  for (const [a, b, c, d] of [[-37.6, -37.4, -62, 46], [35.4, 35.6, -62, 46], [-36, 34, 47, 47.2], [-36, 34, -63.2, -63]]) k.prism(a > 30 || c > 40 ? N : R, rect(a, b, c, d), PITCH, PITCH + .9);
  // Rows of seats: o is the distance out from the edge of the field area, S stops earlier at the club building.
  const [ua, ub, va, vb] = IN, corner = o => ({ w: ua - o, e: ub + o, s: va - Math.min(o, 13), n: vb + o });
  const ring = (m, o0, y0, o1, y1, south) => { const a = corner(o0), b = corner(o1), q = (p, r, c, d) => k.quad(m, d, c, r, p); q(P(a.w, a.n, y0), P(a.w, a.s, y0), P(b.w, b.s, y1), P(b.w, b.n, y1)); q(P(a.e, a.s, y0), P(a.e, a.n, y0), P(b.e, b.n, y1), P(b.e, b.s, y1)); q(P(a.e, a.n, y0), P(a.w, a.n, y0), P(b.w, b.n, y1), P(b.e, b.n, y1)); if (south) q(P(a.w, a.s, y0), P(a.e, a.s, y0), P(b.e, b.s, y1), P(b.w, b.s, y1)); };
  const LOW = 18, run = 22 / LOW, rise = (DECK - PITCH - 1.2) / LOW; ring(C, 0, PITCH, 0, PITCH + 1.2, true);
  for (let i = 0; i < LOW; i++) { const o = i * run, y = PITCH + 1.2 + i * rise, s = o + run <= 13.5, m = i > 12 && i < 16 ? R : N; ring(i > 12 && i < 16 ? RD : ND, o, y, o, y + rise, s); ring(m, o, y + rise, o + run, y + rise, s); }
  const aisle = (m, u0, v0, u1, v1, y0, y1, du, dv) => k.quad(m, P(u0 - du, v0 - dv, y0), P(u0 + du, v0 + dv, y0), P(u1 + du, v1 + dv, y1), P(u1 - du, v1 - dv, y1));
  const both = (...a) => { aisle(...a); const b = [...a]; b[7] *= -1; b[8] *= -1; aisle(...b); }, ya = PITCH + 1.2 + rise + .12, yb = DECK + .12;
  for (let v = -60; v <= 45; v += 9.5) { both(C, ua, v, ua - 22, v, ya, yb, 0, .5); both(C, ub, v, ub + 22, v, ya, yb, 0, .5); } for (let u = -34; u <= 33; u += 9.5) { both(C, u, vb, u, vb + 22, ya, yb, .5, 0); both(C, u, va, u, va - 12.2, ya, PITCH + 1.2 + rise * 10 + .12, .5, 0); }
  // Walkway on the mapped outline, open to the south-east.
  k.prism(C, ccw([[-82.2, -76], [-61, -76], [-61, 71], [59, 71], [59, -76], [79.6, -76], [79.6, 86.3], [-82.2, 86.3]]), -6, DECK); k.prism(C, rect(-61, 59, -79.4, -78), PITCH, -2.5); for (const u of [-61.5, 59.5]) k.box(C, u, -72, PITCH, DECK, 1, 12);
  // Upper seats on the west, east and north sides, with a strip of suites under them.
  const deck = (dir, u, v, len) => face(k, u, v, 0, dir, s => { const n = 10; for (let i = 0; i < n; i++) { const a = i * 1.2, y = 7.6 + i * .8; s.quad(i < 6 ? RD : ND, P(-len / 2, a, y), P(len / 2, a, y), P(len / 2, a, y + .8), P(-len / 2, a, y + .8)); s.quad(i < 6 ? R : N, P(-len / 2, a, y + .8), P(len / 2, a, y + .8), P(len / 2, a + 1.2, y + .8), P(-len / 2, a + 1.2, y + .8)); }
    s.box(W, 0, -.15, 6.6, 8.6, len, .3); s.box(R, 0, -.32, 7.2, 7.7, len, .06); s.prism(C, rect(-len / 2, len / 2, 0, 12.4), 6.6, 7.4, { bottom: true }); s.box('darkglass', 0, 4.4, DECK, 6.6, len, .2); s.box('darkglass', 0, 12.5, DECK, 16.4, len, .3); for (let x = -len / 2; x <= len / 2 + .1; x += len / Math.round(len / 5.4)) s.box(W, x, 12.75, DECK, 16.6, .25, .3); for (const q of [-1, 1]) s.box(C, q * len / 2, 6.2, 7, 15.6, .3, 12.4); for (let x = -len / 2 + 9; x < len / 2 - 4; x += 9) for (const f of [1, -1]) s.quad(C, P(x - .5 * f, 0, 8.55), P(x + .5 * f, 0, 8.55), P(x + .5 * f, 12, 16), P(x - .5 * f, 12, 16)); });
  deck(0, ua - 20, -8, 102); deck(180, ub + 20, -8, 102); deck(-90, -1, vb + 20, 66);
  // White blocks in the outer wall, where the map shows them, and glass between.
  const blk = (u0, u1, v0, v1, y = 11) => { k.prism(W, rect(u0, u1, v0, v1), -4, y); for (let q = 0; q < y - .5; q += 2.4) k.box('paint_c3c9ca', (u0 + u1) / 2, (v0 + v1) / 2, q, q + .06, u1 - u0 + .05, v1 - v0 + .05); };
  for (const [a, b] of [[28.2, 49.4], [-26.8, 6.1], [-70.1, -49.3]]) blk(-84.3, -75, a, b, 10); for (const [a, b] of [[-59.9, -49.3], [-38, -27.5], [-15.7, -5.7], [6.2, 16.2], [28.1, 38.3]]) blk(74.5, 83.7, a, b, 10); blk(-30, -8, 80, 86.2, 9); blk(6, 28, 80, 86.2, 9);
  sign(k, 'ENERGIZER PARK', 83.8, -10.7, 5.6, 9.4, 1.4, 0, { fg: '#c21f3a', font: 'bold 96px Arial, sans-serif', glow: .8 }); sign(k, 'ENERGIZER PARK', -84.4, -10.4, 5.4, 22, 2.6, 180, { fg: '#c21f3a', font: 'bold 96px Arial, sans-serif', glow: .8 });
  // Wide thin roof on slender columns, with the mapped openings.
  const roof = (r, holes) => { k.prism(W, ccw(r), 17.2, 18, { bottom: true, holes, cap: 'white' }); };
  roof([[-82.3, 86.4], [-82.4, -74.8], [-44.6, -74.8], [-44.3, 60.6], [42.6, 60.6], [42.3, -75.3], [79.5, -75.3], [79.8, 86.4]], [ccw([[-69.3, 79.8], [-69.3, 62.1], [-51.6, 62.1], [-51.6, 79.9]]), ccw([[49.3, 79.4], [49.4, 61.7], [67.3, 61.8], [67.1, 79.6]])]);
  roof([[-81.8, -78.7], [-81.9, -105.4], [79.4, -105.4], [79.4, -78.7]], [ccw([[-50.1, -89.8], [-50.1, -101.8], [47.3, -101.8], [47.3, -89.9]])]);
  const beam = (a, b) => k.bar(W, [...a, 16.95], [...b, 16.95], .22, 4); for (let v = -72; v <= 58; v += 10) { beam([-82, v], [-45, v]); beam([79, v], [43, v]); } for (let u = -40; u <= 40; u += 10) beam([u, 61], [u, 86]); for (let u = -48; u <= 46; u += 4) k.bar(W, [u, -101.9, 17.6], [u, -89.8, 17.6], .12, 4);
  for (let v = -74; v <= 84; v += 10.5) for (const u of [-81.4, 78.8]) k.cyl(W, u, v, DECK, 17.2, .24, .24, 10); for (let u = -70; u <= 72; u += 10.5) k.cyl(W, u, 85.4, DECK, 17.2, .24, .24, 10);
  // Club building of glass on Market Street.
  k.prism(C, rect(-60, 58, -99, -79), -6, -3.2); k.prism(W, rect(-60, 58, -99, -79), -3.2, 1.4); k.prism('glass', rect(-59.8, 57.8, -98.8, -79.2), 1.4, 15.4); k.prism(W, rect(-60.2, 58.2, -99.2, -78.8), 15.4, 16.2, { cap: 'roofing' });
  for (let u = -59.8; u <= 57.9; u += 2.94) { k.box('steel', u, -98.9, 1.4, 15.4, .1, .22); k.box('steel', u, -79.1, 1.4, 15.4, .1, .22); } for (const y of [5, 8.6, 12.2]) k.box('steel', -1, -89, y, y + .14, 117.9, 20); for (const u of [-60, 58]) for (let v = -98.6; v < -79; v += 2.8) k.box('steel', u * .998, v, 1.4, 15.4, .2, .1);
  k.window(14, -99, -3, 13, 4.6, -90, { mull: 8, frame: 'steel', glass: 'shopglass', t: .2 }); k.box(W, 14, -100.6, 1.8, 2.3, 16, 3.4); sign(k, 'Energizer Park', 14, -102.4, 2.4, 13, 1.8, -90, { fg: '#ffffff', font: 'bold 96px Arial, sans-serif', glow: .9 }); sign(k, 'CITY', -4.5, -99.05, -2.2, 3, 3, -90, { bg: '#b8263c', fg: '#ffffff', font: 'bold 96px Arial, sans-serif', glow: .5 }); for (let u = -78; u <= 77; u += 15.5) k.cyl(W, u, -103.6, -6, 17.2, .28, .28, 10);
  // Steps up from 20th and Market.
  for (let i = 0; i < 36; i++) k.prism(C, rect(60, 79.4, -76 - (i + 1) * .42, -76 - i * .42), -7, DECK - (i + 1) * .165); for (const u of [66, 73]) k.bar('steel', [u, -76, DECK + .9], [u, -91, DECK - 5], .04);
  // Stone hourglass pillars at the south-west corner: our own simple stand-ins for the "Pillars of the Valley" monument.
  for (let i = 0; i < 8; i++) k.lathe('granite', -96 + (i % 4) * 4.4, -118 + (i >> 2) * 4.6, [[.85, -7], [.85, -3], [.42, -1], [.85, 1], [0, 1]], 14);
  return k;
}
