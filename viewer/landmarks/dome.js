// The Dome at America's Center. Outline: OpenStreetMap. Roof curve and block heights: 2017 USGS lidar.
// Axes: u runs north (Cole Street), v west (convention center), so Broadway is at -v and Convention Plaza at -u.
// Brick, panels, windows, columns and signs are drawn after Street View, looked at for appearance only.
import { Kit, P, D, face, sign } from './parts.js';
const RB = 'redbrick', CP = 'paint_c3c3bf', CR = 'limestone', TG = 'paint_2c5f5d', FR = 'paint_6f8a88', SL = 'paint_b1b5b6';
// Rounded outline of the bowl: half length a, half width b.
const oval = (a, b, n = 72) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), q = 2 / 3.8; return [-1 + a * Math.sign(c) * Math.abs(c) ** q, b * Math.sign(s) * Math.abs(s) ** q]; });
// Window with a grid of bars. nx, ny: panes.
function pane(s, x, y, w, h, nx = 3, ny = 3) { s.trim(FR, x, 0, y, y + h, w, .1, -90); s.trim(TG, x, 0, y + .15, y + h - .15, w - .3, .14, -90); for (let i = 1; i < nx; i++) s.trim(FR, x - w / 2 + i * w / nx, 0, y, y + h, .12, .18, -90); for (let j = 1; j < ny; j++) s.trim(FR, x, 0, y + j * h / ny, y + j * h / ny + .12, w, .18, -90); }
// Brick tower with a tall glass stair window.
function stair(s, x, w, h, d = 1.2) { s.box(RB, x, -d / 2, 0, h, w, d); s.box(CR, x, -d / 2, 0, 1.1, w + .15, d + .15); s.box(CR, x, -d / 2, 7.2, 7.9, w + .1, d + .1); s.box(CR, x, -d / 2, h, h + .4, w + .3, d + .3); const g = Math.min(6, w * .5), t = new Kit(); pane(t, 0, 8.6, g, h - 11, 3, 10); s.place(t, x, -d, 0, 0); }
// Grey panel wall with the big square windows, small ones above, roller doors below.
function panels(s, x0, x1, h, doors) {
  const n = Math.max(1, Math.round((x1 - x0) / 10.5)), w = (x1 - x0) / n; s.trim('paint_a3a5a2', (x0 + x1) / 2, 0, 6.6, 6.8, x1 - x0, .08, -90); s.trim('darkglass', (x0 + x1) / 2, 0, h - 3.2, h - 1.7, x1 - x0, .1, -90);
  for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w; pane(s, x, 8, 6, 5.4, 3, 2); pane(s, x, 14.8, 6, 4.8, 3, 3); for (const q of [-1.5, 1.5]) pane(s, x + q, 22.2, 1.7, 1.7, 1, 1); if (doors) { s.trim('paint_7f8890', x, 0, .1, 5.2, 7, .1, -90); for (let y = .9; y < 5; y += .8) s.trim('paint_6b747c', x, 0, y, y + .08, 7, .14, -90); } else { s.trim('darkglass', x, 0, .3, 5.2, 7, .1, -90); for (const q of [-2.3, 0, 2.3]) s.trim('aluminium', x + q, 0, .3, 5.2, .14, .16, -90); } s.trim('paint_a3a5a2', x0 + i * w, 0, 0, h, .12, .08, -90); }
}
// Round corner entrance: thick brick columns before glass, cream rings, a brick storey and a stepped cream top.
function rotunda(k, u, v, R, a0, a1) {
  const at = (r, a) => [u + r * Math.cos(a * D), v + r * Math.sin(a * D)], n = 9, h = 27; k.cyl('darkglass', u, v, 0, 15.5, R - 2.2, R - 2.2, 48);
  k.lathe(CR, u, v, [[R - 2, 4.6], [R - 1.4, 4.6], [R - 1.4, 5.6], [R - 2, 5.6]], 48); k.lathe(CR, u, v, [[R - 2.2, 15], [R + .7, 15], [R + .7, 17], [R - .2, 17]], 48); k.lathe(RB, u, v, [[R - .2, 17], [R - .2, 23.4]], 48); k.lathe(CR, u, v, [[R - .2, 23.4], [R + .9, 23.4], [R + .9, 25], [R - .4, 25], [R - .4, h], [R - 1, h], [0, h]], 48);
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, p = at(R - .9, a); k.cyl(CR, ...p, 0, 1.3, 1.25, 1.25, 14); k.cyl(RB, ...p, 1.3, 14.2, 1.05, 1.05, 14); k.cyl(CR, ...p, 14.2, 15, 1.05, 1.4, 14); }
  for (let i = 0; i < n * 2; i++) { const a = a0 + (a1 - a0) * (i + .5) / (n * 2), [x, y] = at(R - .2, a); if (i % 2 === 0) { k.trim(TG, x, y, 19, 21.6, 1.5, .12, a); k.trim(CR, x, y, 18.8, 19, 1.8, .16, a); } }
  for (let i = 0; i < 60; i++) { const a = a0 + (a1 - a0) * i / 59; k.bar('paint_5e7472', [...at(R - 2.1, a), 1], [...at(R - 2.1, a), 15], .05, 4); }
}
export function theDome() {
  const k = new Kit();
  // bowl wall, clerestory, edge band and the curved roof
  k.prism(CP, oval(108, 89), 0, 43, { cap: null }); k.prism('darkglass', oval(108.3, 89.3), 35.4, 37.4, { cap: 'darkmetal', bottom: true }); k.prism(SL, oval(109.4, 90.4), 39.6, 43.6, { cap: SL, bottom: true });
  const L = [[43.6, 108, 89], [46.8, 98.5, 80.5], [50, 89.5, 72], [53, 79.5, 61.5], [56, 69.5, 51], [58.4, 62, 40], [60.2, 56, 30], [61.6, 49, 15], [62, 42, 6]]; for (let i = 1; i < L.length; i++) k.prism(i % 2 ? SL : 'paint_bfc3c3', oval(L[i - 1][1], L[i - 1][2]), L[i - 1][0], L[i][0], { top: oval(L[i][1], L[i][2]), cap: i === L.length - 1 ? SL : null }); k.box('paint_a9adad', 3, 0, 62, 63.8, 17, 5);
  for (let i = 0; i < 72; i += 2) { const p = oval(109.6, 90.6)[i]; k.bar('paint_8f9596', [...p, 39.6], [...p, 43.6], .12, 4); }
  const block = (u0, u1, v0, v1, h, m = CP) => { k.box(m, (u0 + u1) / 2, (v0 + v1) / 2, 0, h, u1 - u0, v1 - v0, { cap: 'roofing' }); k.box(CR, (u0 + u1) / 2, (v0 + v1) / 2, h, h + .35, u1 - u0 + .3, v1 - v0 + .3, { cap: 'roofing' }); };
  // north side on Cole Street: grey panels between brick stair towers
  block(88, 114, -40, 65, 32); block(88, 113, 65, 75.5, 32, RB); block(88, 109, 75.5, 84.5, 27, RB); block(72, 97.8, 78, 90.7, 27, RB); block(88, 114, -62, -40, 32, RB);
  face(k, 114, 12.5, 0, 0, s => { panels(s, -44, 44, 32, true); stair(s, -48.5, 8, 33, .9); stair(s, 48.5, 8, 33, .9); }); face(k, 114, -51, 0, 0, s => { stair(s, 0, 11, 34); }); face(k, 113, 70, 0, 0, s => stair(s, 0, 8, 32.4, .6));
  // south side on Convention Plaza: brick piers with glass between, columns at the pavement
  block(-114, -88, -67, 65, 32); face(k, -114, -1, 0, 180, s => { for (const [a, b] of [[-64, -24], [-9, 24], [34, 66]]) panels(s, a, b, 32, false); for (const x of [-66, -44, -22, -9, 11, 29, 52]) { s.box(RB, x, -.9, 0, 30, 3, 1.8); s.box(CR, x, -.9, 30, 30.6, 3.4, 2.2); s.box(CR, x, -.9, 0, 1, 3.3, 2.1); } s.box(CR, 0, -1, 6.4, 7.4, 132, 2); stair(s, -15.5, 9, 36, 1.6); stair(s, 29, 9, 36, 1.6); });
  // Broadway side: brick blocks at both ends, a lower middle with long windows, two tall shafts
  block(-85, -40, -98, -70, 32.5, RB); block(40, 88.5, -98, -70, 32.5, RB); block(-40, 40, -98, -78, 24); k.box(RB, 7, -93, 0, 47, 10, 12); k.box(CR, 7, -93, 47, 47.6, 10.6, 12.6); k.box(RB, 46, -90, 0, 43.4, 8, 12); k.box(CR, 46, -90, 43.4, 44, 8.6, 12.6); k.box(RB, -46, -90, 0, 43.4, 8, 12); k.box(CR, -46, -90, 43.4, 44, 8.6, 12.6);
  face(k, 0, -98, 0, -90, s => { for (const [a, b] of [[-38, 1], [13, 39]]) { const n = Math.round((b - a) / 9), w = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + (i + .5) * w; pane(s, x, 14, w - 1.6, 5, 4, 2); s.trim('darkglass', x, 0, .4, 5.4, w - 1.8, .1, -90); s.box(CR, x + w / 2, -.7, 0, 12.4, 1.3, 1.4); } s.box(CR, (a + b) / 2, -.8, 12.4, 13.4, b - a, 1.8); s.trim('darkglass', (a + b) / 2, 0, 20.4, 22, b - a - 2, .1, -90); }
    for (const [x, w] of [[-76, 11], [-60, 11], [53, 11], [66, 11], [80, 11]]) stair(s, x, w, 33.2, 1.4); s.box(CR, -62.5, -.4, 5.6, 6.6, 45, .8); s.box(CR, 64, -.4, 5.6, 6.6, 48, .8); });
  // west side, towards the convention center
  block(-85, -19, 70, 95.8, 32.5, RB); block(-19, 40, 78, 95, 19); block(40, 72, 78, 95.5, 32.5, RB); k.box(RB, -5, 93, 0, 43.4, 7, 9); k.box(RB, 11, 93, 0, 43.4, 7, 9); block(-18, 38, 95, 108, 5); face(k, -40, 95.8, 0, 90, s => { stair(s, -15, 11, 33.2); stair(s, 6, 11, 33.2); stair(s, 30, 11, 33.2); });
  rotunda(k, -97, -79.5, 17.3, 150, 290); rotunda(k, 99, -79.5, 17.3, -100, 30); rotunda(k, -95, 80, 16, 80, 200);
  // letters over the Convention Plaza corner and towards Broadway
  sign(k, 'THE DOME', -114.4, 48, 20.5, 15, 2.4, 180, { fg: '#ffffff', bg: '#8a2f2b', glow: .5 }); sign(k, "AMERICA'S CENTER", -62, -99.7, 26.6, 26, 2.2, -90, { fg: '#f3f3ee', bg: '#7d3a30', glow: .4 });
  return k;
}
// The tall sign by the highway.
export function domeSign() {
  const k = new Kit(); for (const u of [-3, 3]) k.box('paint_c3c3bf', u, 0, 0, 15, .7, .9); k.box('paint_c3c3bf', 0, 0, 3.4, 15, 6, .7); for (let i = 0; i < 5; i++) k.bar('darkmetal', [-3 + i * 1.5, 0, 15], [-3 + i * 1.5, 0, 17.6], .06, 4); k.box('darkmetal', 0, 0, 17.5, 17.7, 6.2, .2);
  for (const s of [-1, 1]) { const d = s * 90, v = s * .4; sign(k, "AMERICA'S CENTER", 0, v, 13, 5.9, 1.5, d, { bg: '#4a4e52', fg: '#ffffff', glow: .7 }); sign(k, 'THE DOME', 0, v, 11, 5.9, 1.8, d, { bg: '#9c2f33', fg: '#ffffff', glow: .8 }); k.trim('darkglass', 0, v, 6.6, 10.7, 5.6, .06, d); sign(k, 'explore st. louis', 0, v, 4.4, 5.9, 1.7, d, { bg: '#9c2f33', fg: '#ffffff', font: 'bold 96px Arial, sans-serif', glow: .8 }); sign(k, 'THE DOME', 0, v * .4, 15.6, 5.4, 1.7, d, { bg: '#9c2f33', fg: '#ffffff', glow: .8 }); }
  return k;
}
