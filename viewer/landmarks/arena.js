// Enterprise Center and Ballpark Village (the 2014 building, the PwC Pennant Building, the building on the plaza and the round barn).
// Outlines are mapped; what is measured and what is drawn stands in list-city.js. Signs are plain lettering of our own.
import { P, mass, face, sign, offset, ccw, rect } from './parts.js';
import { M } from './clayton.js';
const RB = 'redbrick', LS = 'limestone', CON = 'concrete', AL = 'aluminium', DM = 'darkmetal', WH = 'white', pt = c => 'paint_' + c;
// every edge of a ring as a wall of its own: fn(s, L, dir, middle)
const edges = (k, r, fn) => r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dir = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI - 90; if (L > .3) face(k, ...m, 0, dir, s => fn(s, L, dir, m)); });
const curtain = (s, L, y0, y1, step = 1.9, out = .1, glass = 'glass') => { s.box(glass, 0, -out / 2, y0, y1, L, out); for (let y = y0; y <= y1 + .01; y += step) s.trim(AL, 0, 0, y, y + .16, L, out + .12, -90, true); const n = Math.max(1, Math.round(L / 3)); for (let i = 0; i <= n; i++) s.trim(AL, -L / 2 + L * i / n, 0, y0, y1, .09, out + .06, -90); };

// roof: a smooth surface fitted to 3740 lidar points (0.25 m typical miss)
const Z = (u, v) => 34.9 + .0251 * u + .00962 * v - .000174 * u * u + .00115 * u * v - .00175 * v * v;
export const enterprise = M((k, r) => {
  const south = v => v < -44, U = ccw([[-77.2, 9.6], [-70, 44], [-44.9, 50.1], [-23, 57.6], [1.1, 65.3], [17, 66.5], [26.4, 65.5], [37.4, 63.4], [49.3, 57.7], [58.6, 50.2], [67, 39.1], [72.4, 26.9], [75.4, 17.6], [76.8, 7.3], [76.1, -5.6], [72.8, -17.1], [67, -27.9], [60, -36], [46, -45], [28, -53], [8, -58.5], [-12, -61], [-31.6, -61.5], [-44, -57.5], [-54.3, -51], [-62.4, -43], [-72.4, -28.5], [-77.3, -11.6]]);
  k.prism(CON, r, -2, 21, { cap: 'roofing' }); k.prism(LS, offset(r, .05), 20.2, 21.7, { bottom: true, holes: [offset(r, -.4)] });
  U.forEach((a, i) => { const b = U[(i + 1) % U.length]; k.quad(CON, P(...a, 21), P(...b, 21), P(...b, Z(...b)), P(...a, Z(...a))); });
  const O = offset(U, 1.1); O.forEach((a, i) => { const j = (i + 1) % O.length, b = O[j], za = Z(...U[i]), zb = Z(...U[j]), lou = a[0] > 20 || a[1] < -30, h = lou ? 4.2 : 1.6; k.quad(lou ? DM : AL, P(...a, za - h), P(...b, zb - h), P(...b, zb + .5), P(...a, za + .5)); k.quad(DM, P(...U[i], za - h), P(...U[j], zb - h), P(...b, zb - h), P(...a, za - h)); if (lou) for (let y = .5; y < h; y += .7) k.bar(AL, [...a, za + .4 - y], [...b, zb + .4 - y], .09, 4); });
  const ring = t => O.map(([u, v]) => { const x = u * t, y = v * t; return P(x, y, Z(x / Math.max(1, 1.012), y / 1.012) + (t > .99 ? .5 : .55)); }); let last = ring(1); for (const t of [.85, .65, .4, .15]) { const n = ring(t); last.forEach((p, i) => { const j = (i + 1) % last.length; k.quad(WH, p, last[j], n[j], n[i]); }); last = n; } last.forEach((p, i) => k.tri(WH, p, last[(i + 1) % last.length], P(0, 0, Z(0, 0) + .55)));
  for (const t of [-45, -30, -15, 0, 15, 30, 45]) for (let u = -60; u < 60; u += 12) k.bar(AL, [u, t, Z(u, t) + .75], [u + 12, t, Z(u + 12, t) + .75], .16, 4);
  edges(k, r, (s, L, dir, [u, v]) => {
    const glassy = v < -58 && u > -26 || u > 56 && v < -45 && v > -60;      // the big glass front on Clark Avenue
    if (glassy) {
      s.box('black', 0, -.03, 0, 4.4, L, .06); s.box('shopglass', 0, -.1, .2, 3.6, L, .08); curtain(s, L, 4.9, 20.2, 1.92, .5); s.box(AL, 0, -.8, 4.3, 4.9, L, 1.9); const n = Math.max(1, Math.round(L / 6.4)); for (let i = 0; i < n; i++) s.cyl(CON, (i + .5) * L / n - L / 2, -1.1, 0, 4.3, .42, .42, 14);
      if (L > 60) { s.box(pt('2f4f8a'), -L * .02, -.72, 15.4, 17.6, 34, .1); sign(s, 'HOME OF THE ST. LOUIS BLUES', -L * .02, -.78, 15.6, 32, 1.8, -90, { fg: '#e8c95a' }); }
      return;
    }
    s.trim('granite', 0, 0, 0, 1.3, L, .14, -90, true); s.trim(LS, 0, 0, 5.4, 5.8, L, .12, -90, true); s.trim(LS, 0, 0, 12.6, 12.9, L, .08, -90);
    const east = u > 52, n = Math.floor(L / 5.2); for (let i = 0; i < n; i++) s.window((i + .5) * L / n - L / 2, 0, 1.2, 3.6, 2.9, -90, { glass: 'glass', frame: CON, mull: 3, bars: 2, t: .3 }); if (!n && L > 4 && east) s.window(0, 0, 1.2, 3.2, 2.9, -90, { glass: 'glass', frame: CON, mull: 3, bars: 2, t: .3 });
    if (east && v > -8 && v < 46) curtain(s, L, 7.4, 20, 1.8, .45); if (u > 8 && u < 40 && v > 55) curtain(s, L, 7.6, 18.6, 1.85, .3); if (!east) for (let i = 1; i < Math.round(L / 4); i++) s.trim(LS, i * 4 - L / 2, 0, 5.8, 20.2, .1, .05, -90);
  });
  const a = [56.9, -46], b = [70.4, -22.5], d = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI - 90; face(k, (a[0] + b[0]) / 2 + .9, (a[1] + b[1]) / 2 - .5, 0, d, s => { s.box(pt('2f4f8a'), 0, -.2, 8.4, 18.4, 20, .3); sign(s, 'ST. LOUIS BLUES', 0, -.4, 11.4, 18, 3.4, -90, { fg: '#e8c95a' }); });
  face(k, 36.4, -51.6, 0, -67, s => { s.box(DM, 0, -.6, 24.6, 29.2, 32, 1); s.box(pt('2f7a52'), -13.4, -1.3, 25.1, 28.7, 4.2, .4); sign(s, 'ENTERPRISE CENTER', 2.3, -1.25, 25.2, 26, 3.4, -90, { fg: '#f2f3f1', font: 'bold 96px Arial, sans-serif' }); });
});

// --- Ballpark Village, the 2014 building on Clark Avenue
export const village = M((k, r) => {
  const W = { mull: 3, bars: 3, frame: DM, t: .16 }; mass(k, r, -1, 11.4, { wall: RB, trim: LS, base: [1, 'granite', .1], belts: [[4.6, .35, .12]], parapet: .8, rows: [[5.6, 3.2, 2.8, W]], bay: 5.4 });
  const up = (u0, u1, v0, v1, h, wall = RB) => mass(k, rect(u0, u1, v0, v1), 11.4, h, { wall, trim: LS, cornice: [.5, .25, LS], parapet: .8, rows: [[12.2, 2.4, 2.4, W]], bay: 4.6 });
  up(-36, -13, -34.6, -4, 15.6); up(17, 42.6, -35.4, -14, 15.2); k.prism(DM, rect(-9, 13, -14, 15), 11.4, 16.4, { cap: 'glass' }); for (let v = -12; v < 15; v += 3) k.bar(AL, [-9, v, 16.45], [13, v, 16.45], .1, 4);
  // rooftop seats behind Clark Avenue
  for (let i = 0; i < 7; i++) k.box(i % 2 ? pt('8f2f33') : DM, -13, -33 + i * 1.3, 15.6, 16.4 + i * .65, 19, 1.3); k.railing(DM, [[-22.6, -34], [-3.4, -34]], 16.4, 1.1, 2);
  const f = (u, v, fn) => face(k, u, v, 0, -90, fn);
  f(-14, -38.2, s => { for (const x of [-9, 0, 9]) s.box(RB, x, -1.4, 0, 14.6, 1.1, 1.1); for (const y of [4.6, 8.8]) { s.box(DM, 0, -1.5, y, y + .4, 20, 3); s.railing(DM, [[-10, -2.9], [10, -2.9]], y + .4, 1.1, 1.6); s.box('shopglass', 0, .02, y + .5, y + 3.7, 18.6, .1); } s.box('shopglass', 0, -.05, .3, 3.8, 18.6, .1); s.box(DM, 0, -1.6, 13.4, 13.8, 21, 3.4); for (const x of [-4.5, 4.5]) { s.box('red', x, -3.1, 4.1, 5.7, 7.6, .25); sign(s, x < 0 ? 'BALLPARK' : 'CARDINALS NATION', x, -3.26, 4.3, 7, 1.2, -90, { fg: '#f4efe4' }); } for (const x of [-7, -2.3, 2.3, 7]) s.quad('red', P(x - 1.8, -4.6, 2.6), P(x + 1.8, -4.6, 2.6), P(x + 1.8, -3, 3.4), P(x - 1.8, -3, 3.4)); });
  f(3.2, -34.4, s => { s.box('shopglass', 0, -.5, .2, 10.4, 10, .8); for (let x = -5; x <= 5; x += 2.5) s.box(AL, x, -.95, .2, 10.4, .14, .14); for (const y of [3.4, 6.8]) s.box(AL, 0, -.95, y, y + .2, 10, .2); s.box(DM, 0, -3.4, 4.2, 5, 13, 5.6); for (const x of [-6, 6]) s.box(DM, x, -5.8, 0, 4.2, .5, .5); for (const x of [-3.6, 3.6]) s.bar(DM, [x, -1, 10.4], [x, -1, 17.6], .16, 6); for (const y of [12.6, 17.4]) s.bar(DM, [-3.6, -1, y], [3.6, -1, y], .14, 6); sign(s, 'Live!', 0, -1.1, 12.9, 7, 4.2, -90, { fg: '#e06a62', font: 'italic bold 96px Georgia, serif' }); });
  f(21, -36.1, s => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 6; s.window(x, 0, .4, 4.6, 3.8, -90, { arch: true, glass: 'shopglass', frame: LS, mull: 3, bars: 2, t: .3 }); s.trim('glass', x, 0, 6.6, 10.4, 4.4, .12, -90); } s.box(DM, 0, -1.3, 5, 6, 25, 2.6); sign(s, "THIS BUD'S FOR YOU", 0, -2.66, 5.1, 12, .8, -90, { fg: '#f0e6cf' }); for (const x of [-9, 0, 9]) s.bar(DM, [x, .6, 15], [x, .6, 23], .16, 6); for (const y of [17.2, 20, 23]) s.bar(DM, [-10, .6, y], [10, .6, y], .12, 6); sign(s, 'BREW HOUSE', 0, .3, 17.2, 19, 2.8, -90, { fg: '#e2b04a' }); sign(s, 'BUDWEISER', 0, .3, 20.2, 14, 2.6, -90, { fg: '#c8463c', font: 'italic bold 96px Georgia, serif' }); });
  // corner tower
  const T = rect(33.6, 43.6, -41.2, -31); k.prism(pt('55595c'), offset(T, .06), -1, 11, { cap: null }); mass(k, T, 11, 17.4, { wall: RB, trim: LS, cornice: [.6, .35, LS], parapet: .8 });
  for (const [u, v, d] of [[38.6, -41.26, -90], [43.66, -36, 0]]) face(k, u, v, 0, d, s => { s.window(0, -.05, .3, 5.6, 4.6, -90, { glass: 'shopglass', frame: LS, mull: 3, bars: 3, t: .3 }); s.box(pt('3f7a70'), 0, -.4, 4.4, 6, 5.8, .5); s.window(0, -.05, 6.4, 5.4, 4.2, -90, { arch: true, glass: 'glass', frame: LS, mull: 3, bars: 2, t: .3 }); s.box(pt('7a2f33'), 0, -.05, 12.2, 15.8, 6.6, .3); s.railing(DM, [[-3.3, -.3], [3.3, -.3]], 12.2, 1.1, 1.4); });
  for (const [u, v] of [[35, -40], [42.4, -40], [42.4, -32.4], [35, -32.4]]) k.bar(DM, [u, v, 18.2], [u, v, 25.6], .18, 6); for (const y of [21, 25.4]) for (const [a, b] of [[[35, -40], [42.4, -40]], [[42.4, -40], [42.4, -32.4]], [[42.4, -32.4], [35, -32.4]], [[35, -32.4], [35, -40]]]) k.bar(DM, [...a, y], [...b, y], .14, 6);
  sign(k, 'BALLPARK VILLAGE', 38.7, -40.3, 21.6, 8.6, 3.2, -90, { bg: '#2f4a86', oval: true });
  face(k, -36.5, -18, 0, 180, s => { s.box('creamstucco', 0, -.1, 11.6, 15.4, 26, .3); sign(s, 'CARDINALS NATION', 0, -.3, 12.2, 22, 2.4, -90, { fg: '#9a2f33' }); });
});

// --- PwC Pennant Building: nine levels, not measured by the lidar
export const pennant = M((k, r) => {
  const CR = pt('d3cbb8'), H = 37; k.prism(CR, r, -1, H, { cap: 'roofing' }); k.prism(CR, offset(r, .02), H, H + 1, { bottom: true, holes: [offset(r, -.4)] });
  edges(k, r, (s, L) => { if (L < 8) return; s.box('shopglass', 0, -.08, .3, 4.2, L - 1, .12); s.box(DM, 0, -1, 4.6, 5, L, 2.2); const n = Math.max(1, Math.round(L / 9)); for (let i = 0; i < n; i++) { const x = (i + .5) * L / n - L / 2, w = L / n - 2.2; s.box(AL, x, -.08, 6.4, 17.4, w, .14); for (let y = 7; y < 17; y += 1.1) s.trim(DM, x, 0, y, y + .4, w, .2, -90); for (const y of [19.2, 23.6, 28, 32.4]) { s.box('glass', x, -.08, y, y + 3.5, w, .14); for (let j = 1; j < 4; j++) s.trim(DM, x - w / 2 + w * j / 4, 0, y, y + 3.5, .12, .2, -90); s.trim(DM, x, 0, y + 1.7, y + 1.85, w, .2, -90); } } });
  // brick and steel corner at 8th and Walnut with a glass top
  const i = r.reduce((b, p, j) => p[0] - p[1] < r[b][0] - r[b][1] ? j : b, 0), [u, v] = r[i], Q = rect(u - .5, u + 25, v - 17, v + .5); k.prism('black', Q, -1, 29, { cap: 'roofing' }); k.prism('glass', offset(Q, -.4), 29, H + 3.4, { cap: 'roofing' }); for (const y of [29, 33.2, H + 3.2]) k.prism(DM, offset(Q, -.2), y, y + .3, { bottom: true });
  edges(k, ccw(Q), (s, L, d) => { const n = Math.round(L / 6.2); for (let j = 0; j <= n; j++) s.box(RB, -L / 2 + L * j / n, -.3, 0, 29.6, 1.1, .8); s.box(RB, 0, -.3, 28.4, 29.6, L, .8); s.box(RB, 0, -.3, 9.4, 10.2, L, .8); s.box('shopglass', 0, -.06, .3, 4, L - 1, .1); for (let j = 0; j < n; j++) { const x = -L / 2 + L * (j + .5) / n; s.box(AL, x, -.08, 10.6, 28, L / n - 1.5, .1); for (let y = 11.2; y < 28; y += 1.4) s.trim(DM, x, 0, y, y + .35, L / n - 1.5, .2, -90); } if (d > 60 || d < -120 || d > 170) for (let j = 1; j < n; j++) sign(s, ['1926', '1931', '1934', '1942'][j % 4], -L / 2 + L * j / n, -.85, 12, 1.5, 9, -90, { bg: '#9a2f33', up: true }); });
});

// --- three-level building on the plaza, and the round barn
export const plaza = M((k, r, all) => {
  mass(k, r, -1, 12.6, { wall: pt('8d9294'), trim: AL, parapet: .8, belts: [[4.3, .3, .12, DM], [8.5, .3, .12, DM]] }); edges(k, r, (s, L) => { if (L < 6) return; curtain(s, L - 2, .4, 12, 3.9, .16); s.box(DM, 0, -1.2, 4.2, 4.5, L - 1, 2.4); s.railing(DM, [[-L / 2 + .6, -2.3], [L / 2 - .6, -2.3]], 4.5, 1.1, 1.8); });
  const b = all[1]; if (b) { const c = [0, 1].map(i => b.reduce((s, p) => s + p[i], 0) / b.length); k.cyl(pt('8f3430'), ...c, -.5, 3.1, 3.2, 3.2, 20); for (let i = 0; i < 10; i++) { const a = i * 36; k.window(c[0] + 3.2 * Math.cos(a * Math.PI / 180), c[1] + 3.2 * Math.sin(a * Math.PI / 180), .9, 1.1, 1.4, a, { glass: i % 3 ? 'shopglass' : 'wood', frame: WH, t: .14 }); } k.lathe('slate', ...c, [[3.7, 3], [2.2, 4.6], [.05, 5.6]], 20); }
});
