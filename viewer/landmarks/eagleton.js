// Thomas F. Eagleton U.S. Courthouse: four stone slabs round a drum of piers, under a low dark metal dome.
// u runs east (10th Street side positive), v north. Heights are above the street.
import { Kit, D, rect, mass, sign } from './parts.js';
const S = 'limestone', G = 'darkglass', M = 'darkmetal', DOME = 'paint_4b5157';
const arc = (cu, cv, ru, rv, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * D; return [cu + ru * Math.cos(a), cv + rv * Math.sin(a)]; });

export function eagleton() {
  const k = new Kit(), base = 25.3, top = 143.8, X = 24.5, Y = 30.4, R = 9.2, rec = 19.4, n = 12, f = (top - base - 1.5) / n;
  // Six-storey wings north and south of the tower.
  for (const e of [-1, 1]) {
    const wing = rect(-24.3, 25, e > 0 ? 29 : -49.2, e > 0 ? 49.2 : -29);
    mass(k, wing, -4, base, { wall: S, trim: S, parapet: 1, base: [5, S, .25], belts: [[8.6, .7, .3], [17.6, .7, .3]], cornice: [.9, .5], rows: [[1.6, 5.8, 3.4, { mull: 3, bars: 3 }], [10, 6.6, 3.4, { mull: 3, bars: 4 }], [19.2, 3.6, 3.4, { mull: 3, bars: 2 }]], bay: 5.4 });
  }
  // Tower body with a deep slot down the middle of the east and west sides.
  const body = [[-X, -Y], [X, -Y], [X, -R], [rec, -R], [rec, R], [X, R], [X, Y], [-X, Y], [-X, R], [-rec, R], [-rec, -R], [-X, -R]];
  k.prism(S, body, -4, top, { cap: 'roofing' });
  for (const e of [-1, 1]) for (const q of [-1, 1]) {
    const dir = e > 0 ? 0 : 180, u = e * X, v = q * (R + Y) / 2, w = Y - R;
    k.box(S, e * (X - 1), v, top, top + 1.2, 2.2, w + .3); k.box(S, e * 17, q * (Y - .4), top, top + 1.2, 15, .9);
    // Three tall windows between round piers for every two floors.
    for (let i = 0; i < n; i++) {
      const y = base + 1 + i * f, last = i === n - 1, h = last ? f - 2.6 : f - 3.1;
      k.box(S, u, v, y - .5, y + .1, .9, w + .2); k.box(S, u, v, y + 1.35, y + 1.6, .5, w + .1);
      for (const j of [-1, 0, 1]) k.window(u, v + j * 4.9, y + 1.7, 4, h, dir, { frame: S, t: .14, mull: 2, bars: 4, depth: .14 });
      for (const j of [-1.5, -.5, .5, 1.5]) k.cyl(S, u + e * .05, v + j * 4.9, y + 1.6, y + 1.8 + h, .46, .46, 10, { open: true });
      if (i === n - 2) for (const j of [-1, 0, 1]) for (const z of [-1, 1]) k.box(G, u + e * .1, v + j * 4.9 + z * 1, y + h + 2.15, y + h + 3.05, .12, 1);
    }
    k.box(S, u, v, top - 1, top + 1.3, 1, w + .5);
    // Plain ends of the slabs with small windows.
    for (let y = base + 3; y < top - 4; y += f / 2) for (const x of [17.6, 21.6]) k.window(e * x, q * Y, y, 1.5, 1.9, q * 90, { frame: S, t: .12, depth: .08 });
    // Slot: glass either side of two stone piers, and a glass strip in the middle.
    k.box(G, e * rec, q * 7.7, 18, 137, .3, 2.6); k.box(S, e * (rec + .5), q * 4.9, 18, 137, 1.6, 2.5);
    for (let y = 20; y < 137; y += f / 4) k.box(M, e * (rec + .2), q * 7.7, y, y + .14, .16, 2.6);
  }
  for (const e of [-1, 1]) {
    k.box(G, e * (rec + .5), 0, 18, 137, .6, 7.2); for (const v of [-3.4, -1.7, 0, 1.7, 3.4]) k.box(M, e * (rec + .85), v, 18, 137, .2, .14); for (let y = 19; y < 137; y += f / 4) k.box(M, e * (rec + .85), 0, y, y + .16, .16, 7.2);
    k.box(S, e * (rec + 1.2), 0, 136.4, 138.6, 5, R * 2);
  }
  // Bowed bays on the north and south ends: bands of stone and glass, lower than the slabs.
  for (const q of [-1, 1]) {
    const bow = d => { const a = arc(0, Y - .5, 14.6 + d, 7.4 + d, 0, 180, 20); return q > 0 ? a : a.map(([u, v]) => [-u, -v]); };
    k.prism(G, bow(-.25), base, 125.4, { cap: 'roofing' });
    for (let y = base; y < 125; y += f / 2) k.prism(S, bow(0), y, y + 2.35, { bottom: true });
    k.prism(S, bow(.35), 124.6, 126.6, { bottom: true, cap: 'roofing' });
    for (const a of bow(-.05).filter((_, i) => i % 4 === 0 && i && i < 20)) k.box(S, ...a, base, 125, .5, .5);
    for (let y = 129.5; y < top - 4; y += f / 2) for (let u = -12; u <= 12; u += 4) k.window(u, q * Y, y, 2, 2.2, q * 90, { frame: S, t: .12, depth: .08 });
  }
  // Drum: a ring of tall piers in front of glass, one row of cross rails, then the cornice.
  const N = 48; k.lathe(G, 0, 0, [[23.9, 137], [23.9, 156]], 64); k.lathe(S, 0, 0, [[25.4, 137], [25.4, 139.4], [24.2, 139.4]], 64); k.lathe(S, 0, 0, [[24, top], [25.3, top], [25.3, top + 1.4], [24, top + 1.4]], 64);
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 360, c = Math.cos(a * D), s = Math.sin(a * D); k.box(S, c * 24.6, s * 24.6, 139, 155.8, 1.3, 1.1, { deg: a }); }
  for (const y of [148.2, 151.8]) k.lathe(M, 0, 0, [[24.15, y], [24.15, y + .22]], 64);
  k.lathe(S, 0, 0, [[23.8, 155.4], [25.5, 155.4], [25.5, 156.7], [26.1, 156.9], [26.1, 158], [24.6, 158], [24.6, 158.5]], 64);
  // Dome: a shallow cap with standing seams, a flat crown and a thin mast.
  const rim = 24.7, rise = 11, ball = (rim * rim + rise * rise) / (2 * rise), yAt = r => 158.4 + rise - ball + Math.sqrt(ball * ball - r * r), prof = Array.from({ length: 15 }, (_, i) => { const r = rim * (1 - i / 14); return [r, yAt(r)]; });
  k.lathe(DOME, 0, 0, prof, 72);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; k.tube('paint_3c4146', prof.slice(0, -2).map(([r, y]) => [r * Math.cos(a), r * Math.sin(a), y + .04]), .09, 4); }
  k.lathe('paint_3c4146', 0, 0, [[2.2, 169], [2.2, 169.55], [0, 169.7]], 24); k.cyl(M, 0, 0, 169.5, 174, .12, .05, 6);
  // Round two-storey entrances, east and west.
  for (const e of [-1, 1]) {
    const cu = e * 25.6, dir = e > 0 ? 0 : 180, half = r => arc(cu, .2, r, r * .82, dir - 90, dir + 90, 24);
    k.prism(G, half(10.6), -4, 17, { cap: 'roofing' }); k.prism('granite', half(12.9), -4, .5);
    for (const [y0, y1, d] of [[7.4, 9.7, 0], [16, 17.6, 0], [17.6, 18.4, .5]]) k.prism(S, half(12.2 + d), y0, y1, { bottom: true, cap: S });
    for (let i = 0; i <= 8; i++) { const a = (dir - 84 + i * 21) * D, p = [cu + 11.4 * Math.cos(a), .2 + 11.4 * .82 * Math.sin(a)]; for (const [y0, y1] of [[.5, 7.4], [9.7, 16]]) k.cyl(S, ...p, y0, y1, .85, .8, 16); }
    for (const y of [2.9, 5.2, 11.6, 13.6]) { const r = half(10.7); for (let i = 1; i < r.length; i++) k.bar(M, [...r[i - 1], y], [...r[i], y], .07, 4); }
  }
  // Name over the 10th Street door, a few letters to each board so it follows the curve.
  const words = ['THOMAS', 'F.', 'EAGLETON']; let a = -34;
  for (const w of words) { const size = w.length * 4.6; const m = (a + size / 2) * D; sign(k, w, 25.6 + 12.3 * Math.cos(m), .2 + 12.3 * .82 * Math.sin(m), 8, size * D * 10.6, 1.05, m / D, { fg: '#5b5346', glow: .02 }); a += size + 4; }
  k.lathe(S, 0, 0, [[0, 0], [.01, 0]], 3); k.box(S, rec + 1.6, 0, 19, 24.6, 1, 5.6);
  return k;
}
