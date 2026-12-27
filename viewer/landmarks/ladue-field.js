// Ladue High's stadium: turf, track, stand, masts, jumps and the brick building, laid out from the public 2022 aerial.
// Judged by us: heights of the stand and the masts, the front of the brick building, and the lettering.
import { Kit, P, D } from './parts.js';
import { picture } from './enter.js';

// A ram's head seen from the front: our own simple drawing, not the school's logo.
export function ram(g, x, y, s, dark = '#22389a', light = '#f4f4f2') {
  g.save(); g.translate(x, y); g.scale(s / 200, s / 200); g.lineJoin = g.lineCap = 'round';
  for (const e of [-1, 1]) { g.save(); g.scale(e, 1); g.beginPath(); g.moveTo(16, -52); g.bezierCurveTo(70, -84, 100, -30, 82, 12); g.bezierCurveTo(68, 44, 34, 34, 40, 6); g.bezierCurveTo(44, -10, 62, -8, 60, 4); g.strokeStyle = dark; g.lineWidth = 30; g.stroke(); g.strokeStyle = light; g.lineWidth = 18; g.stroke(); g.strokeStyle = dark; g.lineWidth = 3; for (const [a, b, c, d] of [[34, -72, 40, -50], [62, -70, 58, -50], [84, -46, 68, -36], [94, -14, 74, -12], [88, 16, 70, 6], [62, 38, 58, 20]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.restore(); }
  g.beginPath(); g.moveTo(-26, -56); g.quadraticCurveTo(0, -70, 26, -56); g.lineTo(32, -10); g.lineTo(18, 56); g.quadraticCurveTo(0, 74, -18, 56); g.lineTo(-32, -10); g.closePath(); g.fillStyle = light; g.fill(); g.strokeStyle = dark; g.lineWidth = 6; g.stroke();
  g.fillStyle = dark; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 8, -10); g.lineTo(e * 25, -20); g.lineTo(e * 22, -6); g.closePath(); g.fill(); g.beginPath(); g.ellipse(e * 7, 48, 4, 6, e * .4, 0, 7); g.fill(); } g.lineWidth = 4; g.beginPath(); g.moveTo(-10, 60); g.quadraticCurveTo(0, 66, 10, 60); g.stroke(); g.restore();
}
// The field's own axes: U across, V along (north end positive), turned to lie as in the aerial.
const FC = [-154.5, 127.4], FT = 10.2, FQ = FT * D, G0 = -.28, HALF = 37.15, RI = 39.75, LANE = 7.3 / 8;
const F = (u, v) => [FC[0] + u * Math.cos(FQ) - v * Math.sin(FQ), FC[1] + u * Math.sin(FQ) + v * Math.cos(FQ)], M = (x, y) => [-240 + .1385 * x, 267.5 - .1766 * y];   // M: pixel of our aerial cut-out
// Closed oval at distance r from the line through the two bend centres.
const oval = (r, n = 36) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; o.push([r * Math.cos(a), HALF + r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI; o.push([r * Math.cos(a), -HALF + r * Math.sin(a)]); } return o; };
const Q = (p, y) => P(...F(...p), y), band = (k, m, A, B, y) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; k.quad(m, Q(B[i], y), Q(B[j], y), Q(A[j], y), Q(A[i], y)); } };
const strip = (k, m, a, b, w, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / L * w / 2, z = -(b[0] - a[0]) / L * w / 2; k.quad(m, P(a[0] + x, a[1] + z, y), P(b[0] + x, b[1] + z, y), P(b[0] - x, b[1] - z, y), P(a[0] - x, a[1] - z, y)); };
const YD = .9144, NAVY = '#1f2763', WH = '#eef0ee';
// Artificial grass with every marking, drawn in metres with (0, 0) in the middle and y pointing south.
function turf(g) {
  const W = 26.67 * YD, L = 60 * YD, G = 50 * YD, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, line = (x0, y0, x1, y1, w = .12, c = WH) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  g.save(); g.beginPath(); oval(RI).forEach(([x, y], i) => i ? g.lineTo(x, -y) : g.moveTo(x, -y)); g.closePath(); g.clip(); box('#2f5138', -41, -78, 82, 156); box('#a9594c', -41, -78, 82, 78 - 58.6);
  for (let i = 0; i < 20; i++) box(i % 2 ? '#3a6b40' : '#30593a', -W, -G + i * 5 * YD, 2 * W, 5 * YD);
  for (const e of [-1, 1]) { box(NAVY, Math.min(e * W, e * (W + 1.5)), -L - 1.5, 1.5, 2 * L + 3); box(NAVY, -W - 1.5, e > 0 ? L : -L - 1.5, 2 * W + 3, 1.5); box(NAVY, -W, e > 0 ? G : -L, 2 * W, 10 * YD); box('#e8eae8', Math.min(e * W, e * (W + 2)), -22.9, 2, 45.8); box(NAVY, Math.min(e * (W + 3.6), e * (W + 7.4)), -22.9, 3.8, 45.8); }
  g.strokeStyle = WH; g.lineWidth = .25; g.strokeRect(-W, -L, 2 * W, 2 * L); for (let i = 0; i <= 20; i++) line(-W, -G + i * 5 * YD, W, -G + i * 5 * YD, i % 20 ? .11 : .2);
  for (let i = 1; i < 100; i++) if (i % 5) for (const x of [-W + .3, -W / 3, W / 3, W - .3]) line(x - .3, -G + i * YD, x + .3, -G + i * YD, .1); for (const x of [-W / 3, W / 3]) for (let i = 1; i < 20; i++) line(x, -G + i * 5 * YD - .3, x, -G + i * 5 * YD + .3, .1);
  const word = (s, x, y, h, a, c = WH) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(h / 100, h / 100); g.font = 'bold 100px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 6); g.restore(); };
  word('RAMS', 0, -55 * YD, 7.4, 0); word('LADUE', 0, 55 * YD, 7.4, Math.PI); for (let i = 1; i < 10; i++) for (const e of [-1, 1]) { const n = String(50 - Math.abs(50 - i * 10)); for (const j of [0, 1]) word(n[j], e * (W - 7.4), -G + i * 10 * YD + (j ? -e : e) * -1.05 * -1, 2.3, -e * Math.PI / 2); }
  // soccer lines, thin and pale yellow
  g.strokeStyle = 'rgba(226,150,90,.55)'; g.lineWidth = .1; g.beginPath(); g.arc(0, 0, 9.15, 0, 7); g.stroke(); for (const e of [-1, 1]) g.strokeRect(-20.15, e > 0 ? 50.3 - 16.5 : -50.3, 40.3, 16.5);
  for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(20,40,24,.10)' : 'rgba(150,190,150,.07)'; g.fillRect((i * 37.13 % 82) - 41, (i * 91.7 % 156) - 78, .35, .35); }
  ram(g, 0, 0, 13.5, NAVY, WH); g.restore();
}
export function grounds(H, k) {
  const at = (p, h) => [...F(...p), h];
  // turf in four sheets, so its lines stay sharp
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const w = 40, h = 77; picture(k, ...F(a * w / 2, b * h / 2), G0, w, h, { flat: true, deg: FT, px: 27, glow: 0, clear: true }, (g, X, Y) => { g.scale(X / w, Y / h); g.translate(a < 0 ? w : 0, b > 0 ? h : 0); turf(g); }).material.roughness = .95; }
  // eight-lane track with its lane lines, the starting chute, and the red area behind the north goal
  band(k, 'trackred', oval(RI), oval(RI + 7.3), G0 + .02); for (let i = 0; i <= 8; i++) { const r = RI + i * LANE; band(k, 'white', oval(r - (i ? .03 : .05)), oval(r + .03), G0 + .035); }
  k.quad('trackred', Q([-RI - 7.3, HALF], G0 + .015), Q([-RI, HALF], G0 + .015), Q([-RI, 73.2], G0 + .015), Q([-RI - 7.3, 73.2], G0 + .015)); for (let i = 0; i <= 8; i++) strip(k, 'white', F(-RI - i * LANE, HALF), F(-RI - i * LANE, 73), .06, G0 + .03); for (const [u, v] of [[-1, 72.6], [-1, 56], [1, -HALF]]) strip(k, 'white', F(u * RI, v), F(u * (RI + 7.3), v), .1, G0 + .04);
  // goal posts, padded at the foot
  for (const e of [-1, 1]) { const v = e * 57.2, p = e * 54.9; k.bar('yellow', at([0, v], G0), at([0, v], 2.4), .1, 8); k.bar('yellow', at([0, v], 2.4), at([0, p], 3.05 + G0), .09, 8); k.bar('yellow', at([-3.56, p], 3.05 + G0), at([3.56, p], 3.05 + G0), .08, 8); for (const x of [-3.56, 3.56]) k.bar('yellow', at([x, p], 3.05 + G0), at([x, p], 9.1), .055, 6); k.cyl('in_1f2763', ...F(0, v), G0, 1.8, .3, .3, 12); }
  // team benches
  for (const e of [-1, 1]) for (const v of [-14, 14]) { const [u, w] = F(e * 33.4, v); k.box('aluminium', u, w, G0 + .4, G0 + .46, .35, 7, { deg: FT }); k.box('aluminium', u + e * .2, w, G0 + .7, G0 + .95, .05, 7, { deg: FT }); for (const x of [-3, 0, 3]) k.box('aluminium', ...F(e * 33.4, v + x), G0, G0 + .4, .3, .08, { deg: FT }); }
  // home stand: navy rows on a steel frame, lighter blue at both ends, stairs, rail
  { const c = [-95.6, 138.2], q = 8.7 * D, S = (d, s) => [c[0] + d * Math.cos(q) - s * Math.sin(q), c[1] + d * Math.sin(q) + s * Math.cos(q)], n = 16, L = 55, y = r => .95 + r * .36, o = { deg: 8.7 };
    for (let r = 0; r < n; r++) { const d = -6.6 + r * .82; k.box('aluminium', ...S(d + .2, 0), y(r) - .06, y(r), .8, L, o); k.box('aluminium', ...S(d + .02, 0), y(r) - .36, y(r), .03, L, o); for (const [m, s, w] of [['in_1b2c78', 0, 34.6], ['in_2f55c8', -22.6, 8.6], ['in_2f55c8', 22.6, 8.6]]) k.box(m, ...S(d + .02, s), y(r) + .36, y(r) + .43, .46, w, o); for (const s of [-18, -9, 0, 9, 18]) k.box('in_c9cbcd', ...S(d - .1, s), y(r) + .0, y(r) + .2, .4, 1.2, o); }
    for (let s = -27; s <= 27; s += 5.4) { k.bar('steel', [...S(-6.4, s), .7], [...S(6.4, s), y(n - 1) - .3], .09, 5); for (const d of [-6, -2, 2, 6.2]) k.bar('steel', [...S(d, s), -.6], [...S(d, s), .9 + (d + 6.4) * .44 - .3], .07, 5); k.bar('steel', [...S(-2, s), -.3], [...S(6.2, s), 4.6], .04, 4); }
    const rail = (a, b, h0, h1, N) => { for (const z of [.5, 1.05]) k.bar('steel', [...a, h0 + z], [...b, h1 + z], .03, 5); for (let i = 0; i <= N; i++) { const t = i / N; k.bar('steel', [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h0 + (h1 - h0) * t], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h0 + (h1 - h0) * t + 1.05], .025, 4); } }; rail(S(6.6, -27.5), S(6.6, 27.5), y(n - 1), y(n - 1), 36); for (const s of [-27.5, 27.5]) rail(S(-7, s), S(6.6, s), .95, y(n - 1), 9); rail(S(-7, -27.5), S(-7, 27.5), .95, .95, 36);
    k.box('concrete', ...S(-7.6, 0), -.8, .9, 1.3, 56, o); const R = [S(-8.2, -28), S(6.8, -28), S(6.8, 28), S(-8.2, 28)]; R.forEach((a, i) => H.stop(a, R[(i + 1) % 4], -2, 6)); }
  // four light masts, found by their shadows
  for (const [u, v] of [[50.1, 41.8], [55.3, -39], [-51.9, 37.8], [-50, -38]]) { const e = Math.sign(u), p = F(u, v); k.cyl('steel', ...p, -1.6, 25, .3, .15, 10); for (const [z, n] of [[22.2, 5], [23.6, 5], [25, 4]]) { k.bar('steel', at([u, v - 2.4], z), at([u, v + 2.4], z), .06, 5); for (let i = 0; i < n; i++) { const [x, w] = F(u - e * .3, v + (i - (n - 1) / 2) * .95); k.box('in_e4e6e8', x, w, z - .35, z + .25, .3, .7, { deg: FT }); k.box('lightpanel', ...F(u - e * .47, v + (i - (n - 1) / 2) * .95), z - .28, z + .16, .03, .58, { deg: FT }); } } }
  // black chain-link fence around the track
  { const o = oval(RI + 8.6, 24); for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .1 || a[0] < 0 && a[1] >= HALF - 1 && a[1] < 70) continue; for (const z of [.1, 1.2]) k.bar('black', at(a, G0 + z), at(b, G0 + z), .025, 4); const n = Math.max(1, Math.round(L / 3)); for (let j = 0; j < n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; k.bar('black', at(p, G0 - .5), at(p, G0 + 1.22), .03, 4); } for (let z = .3; z < 1.2; z += .22) k.bar('black', at(a, G0 + z), at(b, G0 + z), .006, 3); } }
  // jumps: pits and runways west of the track, pole vault in the north-west, high jump behind the goal, throwing circle in the south
  const pad = (pts, m, y = .04) => k.prism(m, pts, -1.2, G0 + y, {}); strip(k, 'trackred', M(103, 440), M(182, 735), 5, G0 + .07); for (const q of [[[66, 362], [98, 360], [104, 425], [78, 428]], [[108, 384], [140, 382], [160, 398], [160, 440], [112, 442]], [[148, 726], [178, 724], [190, 780], [158, 786]], [[180, 742], [214, 740], [230, 800], [198, 806]]]) pad(q.map(p => M(...p)).reverse(), 'sand', .09);
  strip(k, 'trackred', M(0, 205), M(272, 304), 1.3, G0 + .06); for (const [x, y, w, l, a] of [[312, 324, 8, 6, -20], [525, 391, 6, 3.4, 5]]) { const p = M(x, y); k.box('in_3f5fd0', ...p, G0, G0 + .75, w, l, { deg: a }); k.box('in_2c47ad', ...p, G0 + .3, G0 + .36, w + .04, l + .04, { deg: a }); } { const p = M(525, 391); for (const e of [-1, 1]) k.bar('white', [p[0] + e * 2.4, p[1] - 2.2, G0], [p[0] + e * 2.4, p[1] - 2.2, G0 + 2.2], .03, 5); k.bar('yellow', [p[0] - 2.4, p[1] - 2.2, G0 + 1.7], [p[0] + 2.4, p[1] - 2.2, G0 + 1.7], .02, 5); }
  strip(k, 'trackred', M(430, 1262), M(556, 1384), 4, G0 + .06); pad([M(690, 1362), M(835, 1440), M(920, 1308), M(826, 1258)], 'concretepath', .06); k.cyl('concrete', ...M(622, 1318), -1, G0 + .1, 2.1, 2.1, 24);
  // brick stadium building under its brown roof
  { const c = [-134, 216.3], q = -25 * D, S = (a, b) => [c[0] + a * Math.cos(q) - b * Math.sin(q), c[1] + a * Math.sin(q) + b * Math.cos(q)], s = new Kit(), g0 = .7, W = 18.75, B = 7.25; s.box('redbrick', 0, 0, -2, 3.6, 2 * W - 1.6, 2 * B - 1.6); s.box('limestone', 0, 0, -2, .25, 2 * W - 1.5, 2 * B - 1.5); s.hip('brownshake', -W, W, -B, B, 3.6, 5.5, .5, .1); s.box('white', 0, 0, 3.35, 3.62, 2 * W, 2 * B);
    for (const x of [-11, -4, 4, 11]) { s.box('in_e9e8e4', x, -B + .74, .1, 2.4, 2.6, .14); s.box('in_9aa0a6', x, -B + .7, 1.1, 2.3, 2.3, .14); s.box('limestone', x, -B + .6, 1, 1.1, 2.7, .5); } for (const x of [-15, 0, 15]) { s.box('in_1f2763', x, -B + .74, .1, 2.35, 1.1, .14); s.box('white', x, -B + .76, .1, 2.45, 1.3, .12); } for (const x of [-9, 9]) s.gable('brownshake', 'white', x - 1.5, x + 1.5, -B + 1, 0, 3.8, 5.2, 'v', .2);
    k.place(s, ...c, g0, -25); const R = [S(-W + .8, -B + .8), S(W - .8, -B + .8), S(W - .8, B - .8), S(-W + .8, B - .8)]; R.forEach((a, i) => H.stop(a, R[(i + 1) % 4], -2, 6)); }
  // round brick seat in the plaza by the stand
  { const p = M(1181, 970); k.cyl('loopbrick', ...p, -1, .02, 4.6, 4.6, 32); k.tube('limestone', k.poly(...p, 2.6, 28).map(q => [...q, .36]), .24, 6, true); k.cyl('mulch', ...p, -1, .3, 2.5, 2.5, 24); }
}
