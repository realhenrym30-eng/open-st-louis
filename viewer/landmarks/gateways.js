// Street gateways: the two GROVE signs over Manchester Avenue and the Saint Louis University gates on Grand. Places: OpenStreetMap streets and paths.
// Shape, colours and sizes are drawn after Street View, looked at for appearance only; the lettering is our own simple version.
import * as T from 'three';
import { Kit, P, D, sign } from './parts.js';
import { addSign } from '../surfaces.js';
const BK = 'black', RB = 'redbrick', LS = 'limestone';
// Flat plate seen from both sides: ring of [x, height], thickness t, standing across the u axis of kit k at depth u.
function plate(k, m, ring, u, t = .12) {
  const mx = ring.reduce((s, p) => s + p[0], 0) / ring.length, my = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    for (const q of [u - t / 2, u + t / 2]) { const w = [P(q, mx, my), P(q, ...a), P(q, ...b)]; k.tri(m, ...w); k.tri(m, w[0], w[2], w[1]); }
    const e = [P(u - t / 2, ...a), P(u + t / 2, ...a), P(u + t / 2, ...b), P(u - t / 2, ...b)]; k.quad(m, ...e); k.quad(m, ...[...e].reverse());
  });
}

// Lattice truss on two posts across the street, with the spiked sign hanging in the middle.
export function groveGate() {
  const k = new Kit(), R = 8.9, y0 = 6.75, y1 = 7.75;
  for (const v of [-R, R]) {
    k.box('concrete', 0, v, 0, .35, .9, .9); for (const u of [-.22, .22]) k.box(BK, u, v, .35, y1, .12, .3);
    for (let y = .9; y < y1 - .6; y += .85) k.bar(BK, [-.22, v, y], [.22, v, y + .6], .03, 4); k.box(BK, 0, v, y1, y1 + .12, .7, .5);
  }
  for (const u of [-.22, .22]) {
    for (const y of [y0, y1]) k.box(BK, u, 0, y, y + .13, .11, R * 2); const n = 14;
    for (let i = 0; i < n; i++) { const a = -R + i * 2 * R / n, b = a + 2 * R / n; k.bar(BK, [u, i % 2 ? a : b, y0 + .1], [u, i % 2 ? b : a, y1], .035, 4); k.bar(BK, [u, a, y0], [u, a, y1], .03, 4); }
  }
  for (let i = 0; i <= 14; i++) k.bar(BK, [-.22, -R + i * R / 7, y1 + .06], [.22, -R + i * R / 7, y1 + .06], .03, 4);
  // sign: long dark plate with pointed, stepped ends; a crown of spikes like a rising sun behind it
  const y = 5.25, h = .95, w = 2.15;
  plate(k, 'darkmetal', [[-w, y], [w, y], [w + .22, y + .22], [w + .62, y + h / 2], [w + .22, y + h - .22], [w, y + h], [-w, y + h], [-w - .22, y + h - .22], [-w - .62, y + h / 2], [-w - .22, y + .22]], 0, .3);
  for (let i = 0; i < 11; i++) {
    const a = (12 + i * 15.6) * D, b = i % 2 ? .3 : .5, r = .62, c = y + h - .3, q = .095;
    plate(k, i % 2 ? 'paint_b5653a' : 'darkmetal', [[Math.cos(a - q) * r * 1.5, c + Math.sin(a - q) * r], [Math.cos(a) * (r + b) * 1.45, c + Math.sin(a) * (r + b * .95)], [Math.cos(a + q) * r * 1.5, c + Math.sin(a + q) * r]], 0, .08);
  }
  for (const s of [-1, 1]) {
    sign(k, 'GROVE', s * .17, 0, y + .1, w * 1.86, h - .2, s > 0 ? 0 : 180, { bg: '#1c1a1a', fg: '#f3d9a4', font: 'bold 96px Rockwell, Georgia, serif', glow: 1.1 });
    for (const v of [-1.7, 1.7]) k.bar(BK, [s * .1, v, y + h], [s * .1, v, y0], .03, 4);
  }
  return k;
}

function brickPier(k, u, v, h, w = 1.05) {
  k.box(LS, u, v, 0, .45, w + .2, w + .2); k.box(RB, u, v, .45, h, w, w); k.box(LS, u, v, h * .74, h * .74 + .16, w + .1, w + .1);
  k.box(LS, u, v, h, h + .22, w + .32, w + .32); k.frustum(LS, u, v, h + .22, h + .62, [w + .1, w + .1], [.2, .2]);
  for (const [a, b, d] of [[1, 0, 0], [-1, 0, 180], [0, 1, 90], [0, -1, -90]]) { k.trim('white', u + a * w / 2, v + b * w / 2, h * .82, h * .82 + .42, .4, .04, d); k.trim('paint_2f4a86', u + a * w / 2, v + b * w / 2, h * .82 + .07, h * .82 + .35, .25, .06, d); }
}
// Lettering that follows the arch, on a black band. s: which side it is read from.
function band(k, text, s, R, cy, half, w) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'), W = half * 2 + 1, H = W / 4, q = 1024 / W, top = cy + R + .5, Y = (top - cy) * q, a0 = Math.asin(half / R);
  g.strokeStyle = '#121212'; g.lineWidth = w * q; g.beginPath(); g.arc(512, Y, R * q, -Math.PI / 2 - a0, -Math.PI / 2 + a0); g.stroke();
  g.fillStyle = '#d9c9a0'; g.font = `bold ${Math.round(w * q * .68)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0, n = text.length; i < n; i++) { const a = ((i + .5) / n - .5) * a0 * 1.72; g.save(); g.translate(512 + Math.sin(a) * R * q, Y - Math.cos(a) * R * q); g.rotate(a); g.fillText(text[i], 0, 0); g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .6, emissive: 0xffffff, emissiveMap: t }), o = new T.Mesh(new T.PlaneGeometry(W, H), m);
  o.position.copy(P(s * .06, 0, top - H / 2)); o.rotation.y = s * Math.PI / 2; addSign(m, .35); k.extra.push(o);
}
// A round iron rail over the walk, across the u axis.
const curve = (k, u, R, cy, half, r, n = 14) => { const a = Math.asin(half / R); for (let i = 0; i < n; i++) { const p = -a + i * 2 * a / n, q = p + 2 * a / n; k.bar(BK, [u, Math.sin(p) * R, cy + Math.cos(p) * R], [u, Math.sin(q) * R, cy + Math.cos(q) * R], r, 5); } };
// Two brick piers with an iron arch over the walk, facing Grand.
export function sluArch() {
  const k = new Kit(), S = 3.1, half = S - .52, R = 5.2, cy = 4.6 - R;
  for (const s of [-1, 1]) {
    brickPier(k, 0, s * S, 3.9); brickPier(k, -.2, s * (S + 3.6), 2.5, .9); k.railing(BK, [[0, s * (S + .5)], [-.2, s * (S + 3.2)]], 0, 1.5, .16, .025); k.box(BK, 0, s * (half + .06), 0, 3.95, .14, .14);
    for (let i = 0; i < 9; i++) { const a = i * .7, b = a + .7, r0 = .34 - i * .03, r1 = r0 - .03, z = s * (half - .15); k.bar(BK, [0, z + s * Math.cos(a) * r0, 4.35 + Math.sin(a) * r0], [0, z + s * Math.cos(b) * r1, 4.35 + Math.sin(b) * r1], .035, 5); }
  }
  curve(k, 0, R + .24, cy, half, .05); curve(k, 0, R - .24, cy, half, .05); for (const s of [-1, 1]) band(k, 'SAINT LOUIS UNIVERSITY', s, R, cy, half, .46);
  const y = cy + R + .72; plate(k, BK, Array.from({ length: 18 }, (_, i) => [.46 * Math.cos(i * 20 * D), y + .46 * Math.sin(i * 20 * D)]), 0, .1);
  for (const s of [-1, 1]) sign(k, 'SLU', s * .07, 0, y - .3, .62, .6, s > 0 ? 0 : 180, { bg: '#2f4a86', fg: '#ffffff', oval: true, glow: .3 });
  return k;
}
// The corner of Grand and Lindell: fountain, blue letters, and an open pavilion of four piers on either side. Written in map metres.
export function sluFountain(at) {
  const k = new Kit(), W = ([x, y]) => [x - at[0], y - at[1]], c = [0, 0], F = new Kit(), G = 49.8;   // G: ground height the row in list-city.js stands on; the corner is a mound up to 1.2 m higher
  F.lathe(LS, ...c, [[7.6, -.6], [7.6, .55], [7.1, .55], [7.1, .2]], 40); F.prism('paint_4f8396', F.poly(...c, 7.1, 40), .2, .36, {});
  for (let i = 0; i < 12; i++) { const a = i * 30 * D, u = c[0] + 4.6 * Math.cos(a), v = c[1] + 4.6 * Math.sin(a); let p = [u, v, .36]; for (let j = 1; j <= 6; j++) { const t = j / 6, q = [u - Math.cos(a) * 3.4 * t, v - Math.sin(a) * 3.4 * t, .36 + 12 * t * (1 - t)]; F.bar('clearglass', p, q, .07, 5); p = q; } }
  F.cyl('clearglass', ...c, .36, 4.4, .22, .05, 8); k.place(F, ...W([-3611.5, 1091]), 50.35 - G, 0);
  for (const [p, deg, y] of [[[-3630, 1098], -20, 50.55], [[-3605.5, 1112.5], 72, 50.9]]) {
    const q = new Kit(), S = 1.9, cy = 4.6 - 3.2; for (const a of [-1, 1]) { for (const b of [-1, 1]) brickPier(q, a * S, b * S, 3.7, .85); curve(q, a * S, 3.2, cy, S - .45, .06, 10); curve(q, a * S, 2.8, cy, S - .45, .05, 10); }
    for (let i = -4; i <= 4; i++) { const z = i * .34, y = cy + Math.sqrt(3.2 * 3.2 - z * z); q.bar(BK, [-S, z, y], [S, z, y], .035, 4); } k.place(q, ...W(p), y - G, deg);
  }
  // letters on a low wall behind a planting bed, read from the crossing
  const s = new Kit(); s.box(LS, 0, .3, 0, .45, 11, .5); sign(k, 'SAINT LOUIS UNIVERSITY', ...W([-3620.8, 1103.2]), 51.5 - G, 10.6, .95, 132, { fg: '#2f55b0', font: 'bold 96px Georgia, serif', glow: .3 }); for (let i = 0; i < 9; i++) s.sphere('shrubleaf', -4.8 + i * 1.2, -1.3, .1, .42, 7);
  k.place(s, ...W([-3620.8, 1103.2]), 51 - G, 222); return k;
}
