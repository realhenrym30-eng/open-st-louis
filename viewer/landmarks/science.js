// Saint Louis Science Center on Oakland Avenue and its glass bridge over Interstate 64. Outline and heights are measured (see `known`);
// panels, glass, trellis, banners and colours are drawn by hand after looking at Street View. Axes: u east, v north, turned with the building.
import { Kit, P, D, rect, offset, mass, dome, sign, poster, ccw } from './parts.js';
const W = 'paint_eceeed', LINE = 'paint_c3caca', SEA = 'paint_8fb3b3', G = 'granite', GL = 'paint_5f9aa3', TEAL = 'paint_3f6f78';
// White metal panels: thin joints every 1.25 m and a sea-green line.
const panels = (y0, y1) => { const b = []; for (let y = Math.max(y0 + 1.2, 3.6); y < y1 - .4; y += 1.25) b.push([y, .05, .025, LINE]); return b; };
const block = (k, ring, y0, y1, o = {}) => mass(k, ring, y0, y1, { wall: W, trim: W, parapet: .5, rows: [], belts: [...panels(y0, y1), [y1 - .5, .22, .05, SEA]], ...o });
// Upright joints and window bars on a sheet of glass between two edges, each given at the bottom and at the top.
function bars(k, a0, b0, a1, b1, y0, y1, n, m, mat = SEA, r = .06) { const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), A0 = [...a0, y0], B0 = [...b0, y0], A1 = [...a1, y1], B1 = [...b1, y1]; for (let i = 0; i <= n; i++) k.bar(mat, mix(A0, B0, i / n), mix(A1, B1, i / n), r); for (let j = 0; j <= m; j++) k.bar(mat, mix(A0, A1, j / m), mix(B0, B1, j / m), r); }

export function scienceCenter() {
  const k = new Kit();
  // Lower floors on the mapped outline, cut back where the entrance and the leaning glass corner stand.
  const low = [[-29.9, 46.6], [-17.6, 47.5], [-17.8, 41.3], [-12.3, 41], [-12.3, 37], [4, 37], [4, 30], [9, 27], [11, 20], [13, 12], [21.8, 12], [24.1, 6.3], [32.9, 5.5], [44.7, 2.2], [43.7, -7.3], [41.6, -17.4], [38.5, -28.5], [33.3, -40.4], [30.1, -39.2], [-.8, -41.3], [-.5, -47], [-4.5, -47.6], [-4.5, -51.8], [-8.6, -52.4], [-8.3, -60.3], [-26.5, -61.6], [-28.8, -28.9], [-31, 2.2], [-35.6, 7.1], [-38.1, 12.9], [-37.9, 17.3], [-41.9, 18.4], [-40.9, 22.9], [-38.7, 26.3], [-33.4, 30.8], [-34, 40.3], [-31.2, 40.6]];
  block(k, low, 0, 11.7, { base: [2.4, G, .08] });
  block(k, rect(-28.2, -8.6, -61, -42), 11.7, 18.9); block(k, rect(-29.4, -8, -41.6, -1), 11.7, 17.3); block(k, rect(-8, 10, -40, 0), 11.7, 15.7); block(k, [[-33.4, 30.8], [3.8, 30], [3.8, 36.8], [-12.4, 37], [-12.4, 41], [-17.7, 47], [-29.9, 46.4], [-33.8, 40]], 11.7, 13);
  // Windows with sea-green frames on the south end and the west side.
  for (const [y, h] of [[4, 1.6], [8.2, 1.6], [13.6, 1.8]]) { k.along(-26.5, -61.6, -8.3, -60.3, 3, (u, v, d) => k.window(u, v, y, 4.6, h, d, { mull: 4, frame: SEA, glass: 'darkglass', t: .12 })); if (y < 12) k.along(-31, 2.2, -28.8, -28.9, 5, (u, v, d) => k.window(u, v, y, 3.8, h, d, { mull: 3, frame: SEA, t: .12 })); }
  // Drum in steps and the bronze-coloured dome.
  const [cu, cv] = [-20.9, 14.4], ring = (r, a, b, m = W) => k.lathe(m, cu, cv, [[r, a], [r, b], [r - 1.2, b]], 56); ring(17, 11, 17.4); ring(16, 17.3, 20.2); ring(15, 20.1, 22.6); for (const [r, y] of [[17.05, 13.2], [17.05, 15.4], [16.05, 18.6], [15.05, 21.2]]) ring(r, y, y + .16, SEA); for (let i = 0; i < 22; i++) { const a = i / 22 * 360; k.window(cu + 16 * Math.cos(a * D), cv + 16 * Math.sin(a * D), 18.9, 2, .9, a, { frame: SEA, t: .08 }); }
  dome(k, cu, cv, 22.5, 13.8, { m: 'paint_a8865f', h: 6.9, ribs: 28, seg: 56 }); for (const [a, b, h] of [[0, 0, 3.2], [.9, .4, 2.4], [-.8, .6, 2.6], [.2, -.9, 2.2]]) k.cyl(W, cu + a, cv + b, 29.2, 29.2 + h, .16, .12, 8);
  // Entrance: rounded white tiers over glass doors, stepping up to the dome.
  const fan = (r0, y0, y1, m, o = {}) => k.prism(m, ccw([[8, 28.4], ...Array.from({ length: 9 }, (_, i) => { const a = (62 - i * 15.5) * D; return [9 + r0 * Math.cos(a), 19.5 + r0 * Math.sin(a) * .95]; }), [12, 11.4]]), y0, y1, o);
  fan(9, 0, 3.9, 'shopglass'); fan(14, 3.9, 4.9, W, { bottom: true }); fan(9.4, 4.9, 7.2, W); fan(8.6, 7.2, 8.8, TEAL); fan(9.6, 8.8, 10.2, W, { bottom: true }); fan(6, 10.2, 13.2, W); for (let i = 0; i < 9; i++) { const a = (62 - i * 15.5) * D, q = r => [9 + r * Math.cos(a), 19.5 + r * Math.sin(a) * .95]; k.cyl(W, ...q(13), 0, 3.9, .22, .22, 12); k.bar(SEA, [...q(9.05), 0], [...q(9.05), 3.9], .06); k.bar(SEA, [...q(8.65), 7.2], [...q(8.65), 8.8], .05); }
  sign(k, 'SCIENCE CENTER', 23.05, 19.5, 4.05, 8, .7, 0, { fg: '#2f4a57', glow: .3 });
  // The corner of glass that leans out over Oakland Avenue.
  const b = [[-12, 36.8], [4.2, 30.2], [7, 30.2], [5, 40.4], [-11.4, 41.6]], t = [[-12.4, 36.8], [4.2, 30.1], [9.2, 30.1], [7.6, 43.6], [-12.4, 45]]; k.prism('concrete', b, 0, .7); k.prism(TEAL, b, .7, 11.4, { top: t }); k.prism(W, offset(ccw(t), .15), 11.4, 13, { bottom: true, cap: 'roofing' }); bars(k, [b[2][0] + .12, b[2][1]], [b[3][0] + .12, b[3][1]], [t[2][0] + .12, t[2][1]], [t[3][0] + .12, t[3][1]], .7, 11.4, 6, 5, SEA, .1); bars(k, b[3], b[4], t[3], t[4], .7, 11.4, 8, 5); for (const i of [2, 3, 4]) k.bar(W, [...b[i], .7], [...t[i], 11.4], .2);
  // Long curved wall: grey uprights, five banners of our own design, and the white trellis above.
  const arc = [[33.3, -40.4], [38.5, -28.5], [41.6, -17.4], [43.7, -7.3], [44.7, 2.2]], inn = arc.map(([u, v]) => [u - 5.4, v + 1.4]); block(k, offset(ccw([...arc, ...[...inn].reverse()]), .04), 11.7, 15.1);
  const ART = [['#c9573f', '#f2d9a8', 'DISCOVER'], ['#2f7f93', '#e7f1ee', 'EXPLORE'], ['#23395b', '#f3f3ee', 'SCIENCE CENTER'], ['#d98a4e', '#33262a', 'IMAGINE']];
  arc.forEach((p, i) => { k.box(G, p[0], p[1], 0, 15.4, .7, .7, { deg: 15 }); const q = arc[i + 1]; if (!q) return; const d = Math.atan2(q[1] - p[1], q[0] - p[0]) / D - 90, [bg, fg, text] = ART[i]; poster(k, (p[0] + q[0]) / 2 + Math.cos(d * D) * .14, (p[1] + q[1]) / 2 + Math.sin(d * D) * .14, 7, 6.6, 4.2, d, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.globalAlpha = .85; for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(w * (.2 + j * .17), h * .42, h * (.24 - j * .045), 0, 7); g.fill(); g.globalAlpha *= .72; } g.globalAlpha = 1; g.font = `bold ${Math.round(h * .15)}px Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText(text, w * .07, h * .85, w * .86); }); });
  const rim = (o, y) => arc.map(([u, v]) => [u + o, v - o * .24, y]); k.tube(W, rim(1.7, 17.2), .13, 6); k.tube(W, rim(-3.2, 16.2), .13, 6); k.tube(W, rim(-.7, 16.7), .1, 6);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const T = j / 9, u = arc[i][0] + (arc[i + 1][0] - arc[i][0]) * T, v = arc[i][1] + (arc[i + 1][1] - arc[i][1]) * T; k.bar(W, [u + 1.7, v - .41, 17.2], [u - 3.2, v + .77, 16.2], .06); if (j % 3 === 0) k.bar(W, [u - .6, v + .14, 15.1], [u - .6, v + .14, 16.7], .09); }
  return k;
}

// The bridge: white boxes at the ends and the middle, blue-green glass between them.
export function scienceBridge() {
  const k = new Kit(), box = (r, y0, y1) => { k.prism(W, ccw(r), y0, y1, { bottom: true, cap: 'roofing' }); for (let y = y0 + .9; y < y1 - .3; y += .95) k.prism(LINE, offset(ccw(r), .02), y, y + .05, { holes: [offset(ccw(r), -.1)] }); };
  const tube = (a, b, c, d, n) => { const r = ccw([a, b, c, d]); k.prism(W, offset(r, .12), 8.5, 9.3, { bottom: true }); k.prism(GL, offset(r, -.9), 9.3, 9.36); k.prism(TEAL, r, 9.3, 11.9); k.prism(W, offset(r, .16), 11.9, 12.5, { bottom: true, cap: 'roofing' }); bars(k, a, d, a, d, 9.3, 11.9, n, 2, SEA, .05); bars(k, b, c, b, c, 9.3, 11.9, n, 2, SEA, .05); };
  box([[-29.9, 46.6], [-17.6, 47.5], [-20.5, 70.5], [-21.6, 79.7], [-30.9, 79.2], [-30.7, 70]], 8.1, 13); k.along(-20.7, 71.5, -21.5, 79, 1, (u, v, d) => k.window(u, v, 9.3, 6.2, 2.4, d, { mull: 5, frame: SEA, glass: 'glass', t: .12 })); k.along(-30.9, 79, -30.7, 71, 1, (u, v, d) => k.window(u, v, 9.3, 6.2, 2.4, d, { mull: 5, frame: SEA, glass: 'glass', t: .12 }));
  sign(k, 'SAINT LOUIS SCIENCE CENTER', -18.95, 59, 11, 11, 1.1, 7, { fg: '#2c4650', glow: .3 }); sign(k, 'SAINT LOUIS SCIENCE CENTER', -30.4, 59, 11, 11, 1.1, 180, { fg: '#2c4650', glow: .3 });
  tube([-29.2, 79.3], [-23.4, 79.6], [-24.4, 91], [-29.8, 90.6], 6); box([[-30.2, 90.5], [-32.1, 94.4], [-30.4, 98], [-25, 98], [-23.1, 94.3], [-24.6, 91]], 7.7, 13.7); for (const [u, d] of [[-23, 0], [-32.2, 180]]) k.window(u, 94.4, 9.6, 2.2, 2.2, d, { frame: SEA, glass: 'glass', t: .16 });
  tube([-30.4, 98], [-25.4, 98.2], [-28, 131.6], [-32.8, 131.2], 18);
  // The north end leans out of the hillside of Forest Park.
  const e = ccw([[-33.2, 131], [-27.9, 131.4], [-28.4, 137.8], [-25.5, 141.6], [-25.8, 146.4], [-29.5, 149.6], [-34.2, 149.2], [-37.4, 143.9], [-37.1, 140.4], [-33.3, 137.4]]); k.prism(W, offset(e, -1.1), 1, 8.4, { top: e, bottom: true }); box(e, 8.4, 13.2); k.along(-28, 132, -28.4, 137.4, 1, (u, v, d) => k.window(u, v, 9.3, 4.4, 2.4, d, { mull: 4, frame: SEA, glass: 'glass', t: .12 }));
  for (const r of PIERS) k.prism(W, ccw(r), -2, 8.3);
  return k;
}
// What carries the bridge: beside Oakland Avenue and south of the highway, clear of every lane.
export const PIERS = [rect(-30.4, -28.4, 72.5, 78.5), rect(-23.4, -21.6, 72.5, 78.5)];
