// Ladue Middle School, 9701 Conway Road, and its administration building. Building axes, metres above the lowest ground beside it.
// Outline: OpenStreetMap. Heights of the gym roof, library, classroom bar and north wing: 2017 USGS lidar. The diagonal west wing and the east addition were
// built after that survey, so their heights are guesses. Shapes, materials and colours drawn while looking at Street View (2014 and 2018).
import { Kit, P, mass, sign } from './parts.js';
const BR = 'buffbrick', WH = 'concrete', GR = 'paint_8fa395', GD = 'paint_6f8a7a', DK = 'darkmetal';
const WIN = { mull: 4, bars: 2, frame: 'white', t: .12 };
const wing = (k, r, h, n, o = {}) => { const f = (h - .7) / n; mass(k, r, o.y0 ?? -.6, h - .5, { wall: BR, trim: WH, cornice: [.6, .25, WH], belts: Array.from({ length: n - 1 }, (_, i) => [(i + 1) * f, .35, .1]), parapet: .5, rows: Array.from({ length: n }, (_, i) => [i * f + 1.1, Math.min(1.9, f - 1.5), 3.2, WIN]), bay: 4.1, piers: [.4, .14, WH], ...o }); };

// The gym: one big arch across, its long edges folded into points that stand on concrete feet, with glass between them.
const ARC = [[0, 13.6], [6, 13.3], [10, 12.8], [14, 12], [18, 11], [22, 10], [26, 8.8], [28, 7.9]], C = 19, U0 = 17.8, U1 = 59.8, N = 4;
const up = d => { d = Math.abs(d); for (let i = 1; i < ARC.length; i++) if (d <= ARC[i][0]) { const [a, y] = ARC[i - 1], [b, z] = ARC[i]; return y + (z - y) * (d - a) / (b - a); } return 7.9; };
function gym(k) {
  const tri = (m, ...p) => k.tri(m, ...p.map(q => P(...q))), quad = (m, ...p) => k.quad(m, ...p.map(q => P(...q))), w = (U1 - U0) / N, both = (m, a, b, c) => { tri(m, a, b, c); const q = p => [p[0], p[1], p[2] - .3]; tri(WH, q(a), q(c), q(b)); };
  for (const s of [-1, 1]) {
    const flip = (m, a, b, c) => s > 0 ? both(m, a, b, c) : both(m, a, c, b), D = s < 0 ? 42.3 : 37.1;
    for (let i = 1; i < ARC.length; i++) { const [a, y] = ARC[i - 1], [b, z] = ARC[i], p = [U0, C + s * a, y], q = [U1, C + s * a, y], r = [U1, C + s * b, z], t = [U0, C + s * b, z]; flip(GR, p, q, r); flip(GR, p, r, t); }
    for (let j = 0; j <= 56; j++) { const u = U0 + (U1 - U0) * j / 56; for (let i = 1; i < ARC.length; i++) k.bar(GD, [u, C + s * ARC[i - 1][0], ARC[i - 1][1] + .04], [u, C + s * ARC[i][0], ARC[i][1] + .04], .05, 3); }   // roof seams
    for (let i = 0; i <= N; i++) { const u = U0 + w * i, tip = [u, C + s * D, 1.3]; if (i < N) flip(GR, [u, C + s * 28, 7.9], [u + w / 2, C + s * 28, 7.9], tip); if (i) flip(GR, [u - w / 2, C + s * 28, 7.9], [u, C + s * 28, 7.9], tip); k.box(WH, u, C + s * (D - 1.2), -.6, 1.2, .8, 3); k.frustum(WH, u, C + s * (D - 2.6), 1.2, 3.1, [.8, 2], [.6, .5]); if (i < N) k.bar(GD, tip, [u + w / 2, C + s * 28, 7.8], .16); if (i) k.bar(GD, tip, [u - w / 2, C + s * 28, 7.8], .16); }
    const v = C + s * 30.5; k.box(BR, (U0 + U1) / 2, v, -.6, 1, U1 - U0 - 4, .4); k.box('shopglass', (U0 + U1) / 2, v, 1, 6.7, U1 - U0 - 4, .12); for (let i = 0; i <= 24; i++) k.box('white', U0 + 2 + (U1 - U0 - 4) * i / 24, v, 1, 6.7, .1, .24); for (const y of [2.6, 4.6]) k.box('white', (U0 + U1) / 2, v, y, y + .1, U1 - U0 - 4, .22);
  }
  // Brick end walls under an open steel truss that follows the roof.
  for (const [u, e] of [[19.6, -1], [58, 1]]) for (let d = -30; d < 30; d += 2) {
    const a = C + d, b = C + d + 2, y = up(d) - 1.5, z = up(d + 2) - 1.5, A = [u, a, -.6], B = [u, b, -.6], F = [u, b, z], G = [u, a, y]; if (e > 0) quad(BR, A, B, F, G); else quad(BR, B, A, G, F);
    const g = u - e * .4, J = [g, a, y - .1], Q = [g, b, z - .1], R = [g, b, z + 1.2], S = [g, a, y + 1.2]; if (e > 0) quad('darkglass', J, Q, R, S); else quad('darkglass', Q, J, S, R);
    const t = u + e * 1.4; k.bar(GD, [t, a, y + 1.3], [t, b, z + 1.3], .13); k.bar(GD, [t, a, y + .3], [t, b, z + .3], .1); k.bar(GD, [t, a, y + .3], [t, b, z + 1.3], .06); k.bar(GD, [t, a, y + .3], [t, a, y + 1.3], .06);
  }
}
export const middle = () => {
  const k = new Kit(); gym(k);
  wing(k, [[-43.4, 45.3], [-40.2, 45.3], [-40.2, 42.2], [-29.4, 42.2], [-5, 38], [15, 38], [15, 70.5], [.1, 70.5], [.1, 67.2], [-43.4, 67.2]], 8.5, 2);
  k.box(WH, -17, 56, 8, 11.5, 10, 6);                                               // plant room on the roof
  wing(k, [[-29.5, -46], [-5.8, -46], [-5.8, 41], [-29.5, 41]], 7, 2);               // classroom bar
  wing(k, [[-6, -13.8], [19.6, -13.8], [19.6, 18.7], [-6, 18.7]], 5, 1);             // entrance hall and link to the gym
  wing(k, [[-29.4, 23.1], [-52.4, 23.1], [-77, -.4], [-59.6, -18.6], [-38, -41.2], [-29.4, -41.2]], 11.5, 3, { y0: -1 });
  wing(k, [[58, .2], [76.5, .2], [76.5, 30.8], [60.5, 30.8], [58, 30.8]], 5.5, 1, { y0: -1.6 });
  k.box(BR, 59, -8, -.6, 8.6, 3.2, 9); k.box(WH, 59, -8, 8.6, 8.8, 3.4, 9.2);        // brick block at the gym's south-east corner
  // Round library: curved brick wall, a ribbon of windows, a wide green cone.
  const u = -21, v = -57, r = 15.4; k.lathe(BR, u, v, [[r, -.6], [r, 2.9]], 48); k.lathe('darkglass', u, v, [[r - .12, 2.9], [r - .12, 4]], 48); for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI; k.box('white', u + (r - .05) * Math.cos(a), v + (r - .05) * Math.sin(a), 2.9, 4, .14, .22, { deg: i * 7.5 }); }
  k.lathe(GR, u, v, [[r - .2, 3.95], [r + 1.7, 3.95], [r + 1.7, 4.4], [.05, 6.7]], 48, { smooth: false }); for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI; k.bar(GD, [u + (r + 1.7) * Math.cos(a), v + (r + 1.7) * Math.sin(a), 4.43], [u, v, 6.74], .05, 3); }
  k.box(BR, -37, -51, -.6, 3.9, 3, 11);
  // Main entrance, south side of the hall.
  k.window(6.5, -13.9, .05, 7, 2.9, -90, { glass: 'shopglass', frame: DK, mull: 5, bars: 1, t: .3 }); k.box(WH, 6.5, -16.2, 3.1, 3.5, 11, 4.8); for (const x of [1.6, 11.4]) k.box(WH, x, -18, -.4, 3.1, .4, .4); sign(k, 'LADUE MIDDLE SCHOOL', 6.5, -18.66, 3.5, 9, .75, -90, { bg: '#2f3f5f' });
  k.bar('aluminium', [-1, -34, -.3], [-1, -34, 13], .09); k.sphere?.('gold', -1, -34, 13.1, .14);
  return k;
};
export const admin = c => { const k = new Kit(); wing(k, c.outer, 4.3, 1, { y0: -3 }); mass(k, c.outer, -3, -.1, { wall: BR, trim: WH, rows: [[1.2, 1.5, 2.6, WIN]], bay: 4.1 }); return k; };
