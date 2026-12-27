// America's Center, the convention center: curved brick front on Washington Avenue, stone corner tower, exhibition halls with roof trusses, and the rust-coloured north wing.
// Plans are written in map metres (x east, y north) and turned into the building's own axes by W. What is measured and what is drawn stands in list-city.js.
import * as T from 'three';
import { P, mass, face, dome, offset, ccw } from './parts.js';
import { M } from './clayton.js';
const A = -15.1 * Math.PI / 180, C = Math.cos(A), S = Math.sin(A), W = ([x, y]) => { const a = x + 6, b = y - 547; return [a * C + b * S, -a * S + b * C]; }, R = l => ccw(l.map(W));
const RB = 'redbrick', LS = 'limestone', PALE = 'paint_d2cec2', RUST = 'paint_84503f', CON = 'concrete', ROOF = 'roofing', Y0 = -2.5;
// front, from east to west
const EAST = [[18.5, 407.4], [17.3, 402.7], [13.1, 406.5], [8.1, 411], [2, 415.8], [-4.5, 420.1], [-11.2, 424.1], [-17.4, 427.5], [-23.5, 430.4], [-29, 432.7]];
const DRUM = [[-30.8, 430.7], [-32.9, 429.1], [-36.2, 427.7], [-39.8, 427.4], [-42.7, 427.9], [-46.2, 429.4], [-49.7, 432.6], [-51, 435], [-52, 438.6]];
const WEST = [[-57.2, 439.4], [-63.8, 440.1], [-73.1, 440.3], [-82.2, 440], [-89.3, 439.3], [-96.6, 438.1], [-102.5, 437], [-107, 435.9]];
const INNER = [[-101.9, 451.1], [-74.2, 454], [-50.5, 449.8], [-43.2, 454], [-29.6, 450.4], [-25.4, 443], [-11.9, 439.4], [7.8, 427.9], [12.1, 420.6], [19.8, 418.5]];
const FRONT = [[20.5, 406.8], ...EAST, ...DRUM, ...WEST, [-105.8, 441], ...INNER];
const BACK = [...INNER, [19.8, 440], [49, 432], [61.3, 477.4], [46.8, 481.3], [46.5, 480.2], [7.8, 490.6], [8.1, 491.9], [-18.9, 499.1], [-21.1, 497.8], [-25.6, 488.6], [-37.2, 491.8], [-87.9, 503.3], [-89.2, 502.9], [-94.4, 483.5], [-97.4, 484.4], [-104.1, 459.3], [-101, 458.4], [-102.6, 452.4]];
const STONE = [[20.5, 406.8], [29.1, 404.5], [29.6, 406.1], [38.1, 410.7], [40.5, 419.4], [45.2, 418.2], [49, 432], [19.8, 440], [19.8, 418.5]];
const HALL = [[-37.2, 491.8], [-87.9, 503.3], [-89.2, 502.9], [-111.3, 509], [-110, 513.6], [-113.7, 514.5], [-112.5, 519.2], [-116, 520.1], [-106.2, 556.5], [-103, 555.7], [-80.2, 640.1], [-83.3, 640.9], [-81.8, 646.5], [-78.8, 645.7], [-36.9, 802.2], [131.8, 759.2], [126.1, 737.4], [122.6, 715.2], [121.2, 710], [118.6, 710.7], [107.6, 670.7], [103.4, 671.9], [28.7, 691.5], [16.4, 684.4]];
const MID = [[-37.2, 491.8], [16.4, 684.4], [28.7, 691.5], [103.4, 671.9], [99.4, 657.3], [98.7, 653.6], [86.7, 609.7], [102.6, 605.5], [94.1, 574.4], [90.4, 574.7], [85.8, 574.1], [81, 572.5], [77, 570], [73.3, 566.6], [70.8, 562.8], [69.2, 558.8], [68, 553.7], [68.1, 549.1], [68.7, 545.1], [70.6, 540.7], [70, 538.7], [59.7, 542], [62, 551], [59, 551.8], [56.5, 542.1], [53.3, 543], [55.9, 552.6], [49.6, 554.3], [40.8, 550.4], [36.5, 551.6], [36, 550], [21.2, 554], [21.7, 555.7], [17.2, 557], [12.7, 563], [10.8, 563.5], [9.3, 558.4], [-2.1, 561.2], [-3.6, 556.1], [-18.9, 499.1], [-21.1, 497.8], [-25.6, 488.6]];
const LINK = [[68, 575.4], [69.6, 581.2], [87.6, 586.7], [93.3, 608], [102.6, 605.5], [94.1, 574.4], [90.4, 574.7], [85.8, 574.1], [81, 572.5], [77, 570]];
const WING = [[-81.8, 646.5], [-71.1, 686], [-75.9, 687.3], [-73, 698.2], [-70.1, 709.2], [-72.6, 709.8], [-70.3, 718.4], [-73.1, 719.1], [-71.4, 725.7], [-134.1, 742.7], [-140.3, 744.4], [-137.3, 755.4], [-119.8, 821.2], [-138.1, 826.1], [-130.2, 856.1], [-118.6, 862.8], [83.2, 808.5], [80.8, 799.7], [88.6, 797.5], [87.3, 792.2], [81.9, 772], [-36.9, 802.2], [-78.8, 645.7]];
const DOCK = [[81.9, 772], [87.3, 792.2], [114.4, 784.9], [109, 765]], PORCH = [[109, 765], [114.4, 784.9], [115.5, 788.6], [137.9, 782.3], [131.8, 759.2]];

// n even places along a line of points: position, outward direction, step
function spread(pts, n, fn, side = 1) {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = L.reduce((a, b) => a + b, 0);
  for (let j = 0; j < n; j++) { let d = all * (j + .5) / n, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const a = pts[i], b = pts[i + 1], t = d / L[i]; fn(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI - 90 * side, j, all / n); }
}
// Warren truss: top and bottom chord with zigzag between them
function truss(k, a, b, y0, y1, r = .17) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 5)), q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  k.bar('white', [...a, y0], [...b, y0], r, 4); k.bar('white', [...a, y1], [...b, y1], r, 4);
  for (let i = 0; i < n; i++) { const m = q((i + .5) / n); k.bar('white', [...q(i / n), y0], [...m, y1], r * .7, 4); k.bar('white', [...m, y1], [...q((i + 1) / n), y0], r * .7, 4); }
}
const arc = (x, y, rx, ry, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });
const GLYPH = { S: [[...arc(0, .74, .3, .24, 25, 270), ...arc(0, .27, .33, .25, 90, -155)]], A: [[[-.36, 0], [0, 1], [.36, 0]], [[-.24, .32], [.24, .32]]], I: [[[0, 0], [0, 1]]], N: [[[-.3, 0], [-.3, 1], [.3, 0], [.3, 1]]], T: [[[0, 0], [0, 1]], [[-.36, .93], [.36, .93]]], L: [[[-.22, 1], [-.22, .07], [.3, .07]]], O: [arc(0, .5, .34, .46, 0, 360, 20)], U: [[[-.3, 1], ...arc(0, .32, .3, .28, 180, 360, 10), [.3, 1]]] };
function letter(s, c, x, y, h, m) { for (const l of GLYPH[c]) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = (b[0] - a[0]) * h, dy = (b[1] - a[1]) * h, g = new T.BoxGeometry(Math.hypot(dx, dy) + (l.length > 5 ? .5 : 0), h * .15, .9); g.rotateZ(Math.atan2(dy, dx)); g.translate(x + (a[0] + b[0]) * h / 2, y + (a[1] + b[1]) * h / 2, .75); s.geo(m, g); } }

export const conventionCenter = M(k => {
  // --- Washington Avenue
  mass(k, R(FRONT), Y0, 21.6, { wall: RB, trim: LS, base: [3.4, 'granite', .12], belts: [[4.6, .45, .14], [18.9, .5, .2]], cornice: [.7, .4, LS], parapet: 1.2 });
  mass(k, R(BACK), Y0, 17.2, { wall: RB, trim: LS, belts: [[5.4, .5, .12], [15.4, .5, .12]], parapet: .8 });
  for (const [line, n, tall] of [[EAST.slice(2), 8, 1], [DRUM, 5, 1], [WEST, 9, 1]]) {
    const p = line.map(W).reverse(), rod = [];
    spread(p, n, (u, v, d, i, w) => { const x = Math.min(4.8, w * .8);
      k.window(u, v, 6.6, x, 11.6, d, { arch: true, frame: LS, mull: 4, bars: 6, t: .3 });
      face(k, u, v, 0, d, s => { s.box('shopglass', 0, -.12, .1, 3.7, x, .16); for (let j = 0; j <= 4; j++) s.box('aluminium', -x / 2 + x * j / 4, -.2, .1, 3.7, .12, .16); s.box('aluminium', 0, -.2, 2.5, 2.65, x, .16); s.box(LS, 0, -.2, 18, 19, .8, .5); }); });
    spread(p, n + 1, (u, v, d) => { const a = d * Math.PI / 180, q = o => [u + Math.cos(a) * o, v + Math.sin(a) * o]; k.box(RB, ...q(.25), 0, 18.9, 1.1, .6, { deg: d + 90 }); for (const y of [1, 2.6, 5.6, 17.4]) k.box(LS, ...q(.3), y, y + .35, 1.2, .62, { deg: d + 90 }); rod.push([q(.6), q(3.6)]); });
    // glass canopy hung on rods
    for (let i = 1; i < rod.length; i++) { const [a, b] = rod[i - 1], [c, e] = rod[i]; k.quad('clearglass', P(...b, 5), P(...e, 5), P(...c, 5.3), P(...a, 5.3)); k.quad('clearglass', P(...a, 5.28), P(...c, 5.28), P(...e, 4.98), P(...b, 4.98)); k.bar('greenmetal', [...b, 5], [...e, 5], .14, 6); for (const t of [0, .5]) k.bar('greenmetal', [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, 5.3], [b[0] + (e[0] - b[0]) * t, b[1] + (e[1] - b[1]) * t, 5], .09, 5); }
    for (const [a, b] of rod) for (const y of [9.4, 12.6]) k.bar('greenmetal', [...a, y], [...b, 5.05], .07, 5);
  }
  const c = W([-40.2, 440.3]); dome(k, ...c, 21.6, 11, { h: 5.4, drum: 1.8, dm: LS, ribs: 16, seg: 40, top: null });
  // --- stone corner at 7th Street
  mass(k, R(STONE), Y0, 18.6, { wall: LS, trim: LS, belts: [[5.2, .4, .14], [11, .4, .12]], cornice: [.7, .4, LS], parapet: .9, rows: [[.6, 3.6, 2.8, { mull: 2, frame: 'darkmetal' }], [12.2, 3.4, 2.4, { mull: 2, bars: 2 }]], bay: 5, min: 6 });
  const t = W([36.1, 403.4]), oct = (r, d = 22.5) => k.poly(...t, r, 8, d); k.prism(LS, oct(5.4), Y0, 20.4);
  for (const [y, h, r] of [[5, .5, 5.7], [11, .5, 5.65], [19.6, .8, 6]]) k.prism(LS, oct(r), y, y + h, { bottom: true });
  for (let i = 0; i < 8; i++) { const d = i * 45, a = d * Math.PI / 180, f = 5.4 * Math.cos(Math.PI / 8), q = [t[0] + Math.cos(a) * f, t[1] + Math.sin(a) * f]; for (const [y, h] of [[.4, 3.9], [6.2, 4], [12.4, 5.6]]) k.window(...q, y, 2.6, h, d, { frame: LS, mull: 2, bars: 3 }); }
  oct(4.9).forEach(([u, v]) => k.box(LS, u, v, 20.4, 24.6, 1, 1)); k.prism(LS, oct(5.9), 24.6, 25.5, { bottom: true }); const e = oct(4.6); e.forEach((p, i) => { k.bar('white', [...p, 25.5], [...t, 34], .16, 5); for (const f of [.3, .6]) { const m = z => [z[0] + (t[0] - z[0]) * f, z[1] + (t[1] - z[1]) * f, 25.5 + 8.5 * f]; k.bar('white', m(p), m(e[(i + 1) % 8]), .1, 5); } }); k.bar('white', [...t, 34], [...t, 37], .1, 5);
  // --- halls
  const H = R(HALL); k.prism(PALE, H, Y0, 14.2, { cap: ROOF }); for (const [y, h, m] of [[4.6, .18, CON], [13.7, .5, 'white']]) k.prism(m, offset(H, .1), y, y + h, { bottom: true, holes: [offset(H, -.1)] });
  mass(k, R(MID), Y0, 12.6, { wall: RB, trim: LS, belts: [[4.8, .4, .12]], parapet: .8 }); mass(k, R(LINK), 12.6, 22, { wall: RB, trim: LS, belts: [[17, .5, .15]], parapet: .8, rows: [[13.4, 3, 3, { mull: 3 }]], bay: 4.6 });
  const w0 = W([-103, 555.7]), w1 = W([-80.2, 640.1]); for (const f of [.18, .5, .82]) face(k, w0[0] + (w1[0] - w0[0]) * f, w0[1] + (w1[1] - w0[1]) * f, 0, 180, s => { s.box('aluminium', 0, -.12, 0, 4.4, 5.4, .2); s.box(CON, 0, -.5, 4.4, 4.8, 6.4, 1); });
  const [u0, v0] = W([-98, 566]), v1 = W([-36.9, 802.2])[1]; for (let i = 0; i < 4; i++) for (const [a, b] of [[v0, v0 + 62], [v0 + 66, v0 + 128], [v0 + 132, v1 - 5]]) truss(k, [u0 + 3 + i * 24, a], [u0 + 3 + i * 24, b], 14.6, 18);
  const n0 = W([20, 700]); for (let i = 0; i < 3; i++) truss(k, [n0[0] + 14 + i * 26, n0[1] + 6], [n0[0] + 14 + i * 26, v1 - 5], 14.6, 18);
  // --- north wing
  const G = R(WING); k.prism(RUST, G, Y0, 11.8, { cap: ROOF }); k.prism('paint_6f4437', offset(G, .12), 11.5, 12.2, { bottom: true, holes: [offset(G, -.3)] }); k.prism(CON, offset(G, .16), Y0, 3.4, { holes: [offset(G, -.1)] });
  const nw = W([-118.6, 862.8]), ne = W([83.2, 808.5]);
  spread([ne, nw], 10, (u, v, d, i, w) => face(k, u, v, 0, d, s => { letter(s, 'SAINTLOUIS'[i], 0, 3.7 + i * .24, 7.8, CON); s.box(CON, -w / 2, -.35, -2, 10.4, 1.3, .7); if (i % 3 !== 1) s.box(CON, w * .28, -.3, -2, 9.2, 1.1, .6); if (i % 4 === 2) s.box('shrubleaf', -w * .3, -.2, .8, 8.4, 4.6, .3); for (let x = -w / 2 + 1; x < w / 2; x += 1.3) s.box('paint_6f4437', x, -.18, 3.4, 11.5, .08, .08); }));
  const s0 = W([-137.3, 755.4]), s1 = W([-119.8, 821.2]); spread([s1, s0], 15, (u, v, d, i) => face(k, u, v, 0, d, s => { s.box('darkglass', i % 2 ? .5 : -.5, -.1, 4.2, 9, .7, .2); for (const x of [-1.6, 1.4]) s.box('paint_6f4437', x, -.18, 3.4, 11.5, .08, .08); }));
  const p0 = W([-71.4, 725.7]), p1 = W([-134.1, 742.7]); spread([p1, p0], 12, (u, v, d, i) => face(k, u, v, 0, d, s => { if (i < 9) s.box('darkglass', 0, -.1, 4.2, 9, .7, .2); }));
  const g0 = W([-75.9, 687.3]), g1 = W([-73, 698.2]), g2 = W([-70.1, 709.2]); spread([g2, g1, g0], 6, (u, v, d, i, w) => face(k, u, v, 0, d, s => { s.box('shopglass', 0, -.12, .1, 6.4, w - .1, .16); s.box('aluminium', w / 2, -.22, .1, 6.4, .14, .2); s.box('aluminium', 0, -.22, 3, 3.16, w, .2); }));
  const cp = W([-74, 698.3]); k.box('white', cp[0] - 2.6, cp[1], 6.6, 7.1, 6.4, 25); for (const q of [-10, 0, 10]) k.cyl('white', cp[0] - 5, cp[1] + q, 0, 6.6, .16, .16, 10);
  // --- docks on Cole Street
  k.prism(CON, R(DOCK), Y0, 11.4, { cap: ROOF }); const B = R(PORCH); k.prism('aluminium', B, 6.4, 12.4, { bottom: true, cap: ROOF }); for (let y = 6.8; y < 12.2; y += .55) k.prism(CON, offset(B, .12), y, y + .14, { bottom: true, holes: [offset(B, -.05)] }); offset(B, -1.4).forEach(([u, v], i) => k.bar(CON, [u, v, Y0], [u + (i % 2 ? .9 : -.9), v, 6.4], .35, 8));
});
