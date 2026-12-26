// The Mississippi crossings, north to south, on their mapped lines. Heights along the road decks come from bridge-decks.js (scripts/decks.py).
// Coordinates here are the map's own: u east, v north from the entry's `at`, y = metres above the map's zero (stand: 0).
// Span lengths are published figures; pier shapes, truss depths, member sizes and colours are drawn by eye.
import * as T from 'three';
import { Kit, D } from './parts.js';
import { liftAt } from '../terrain.js';
import DECKS from './bridge-decks.js';

const LOW = 2.5;    // piers reach down below the river bed
const DET = 1310;   // east of here the map has no detailed roads, so approaches bring their own supports
// A line through [x, y, z] points, measured along its length. o: the entry's `at`.
class Line {
  constructor(pts, o) { this.p = pts.map(([x, y, z]) => [x - o[0], y - o[1], z]); this.c = [0]; for (let i = 1; i < pts.length; i++) this.c.push(this.c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); this.len = this.c[this.c.length - 1]; this.x0 = o[0]; this.y0 = o[1]; }
  // Point at distance s, moved sideways (left is positive) and up.
  at(s, side = 0, up = 0) { const c = this.c, p = this.p; let i = 1; while (i < c.length - 1 && c[i] < s) i++; const a = p[i - 1], b = p[i], L = c[i] - c[i - 1] || 1, t = (s - c[i - 1]) / L, x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * t - y * side, a[1] + (b[1] - a[1]) * t + x * side, a[2] + (b[2] - a[2]) * t + up]; }
  deg(s) { const a = this.at(Math.max(0, s - 6)), b = this.at(Math.min(this.len, s + 6)); return Math.atan2(b[1] - a[1], b[0] - a[0]) / D; }
  ground(s) { const q = this.at(s); return liftAt(q[0] + this.x0, q[1] + this.y0); }
  // Distance along the line where it passes a given easting.
  east(x) { const u = x - this.x0; for (let i = 1; i < this.p.length; i++) if (this.p[i][0] >= u) { const a = this.p[i - 1], b = this.p[i]; return this.c[i - 1] + (this.c[i] - this.c[i - 1]) * (u - a[0]) / (b[0] - a[0] || 1); } return this.len; }
}
const V3 = q => new T.Vector3(q[0], q[2], -q[1]), face = (k, m, ...q) => k.quad(m, ...q.map(V3));
// Closed beam that follows the line, from height up0 to up1 (numbers, or functions of the distance).
function beam(k, m, L, s0, s1, side, w, up0, up1, step = 12, top = m) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step)), fn = f => typeof f === 'function' ? f : () => f, lo = fn(up0), hi = fn(up1);
  for (let i = 0; i < n; i++) {
    const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, q = (s, e, z) => L.at(s, side + e * w / 2, z(s));
    face(k, top, q(a, -1, hi), q(b, -1, hi), q(b, 1, hi), q(a, 1, hi)); face(k, m, q(a, 1, lo), q(b, 1, lo), q(b, -1, lo), q(a, -1, lo));
    face(k, m, q(a, -1, lo), q(b, -1, lo), q(b, -1, hi), q(a, -1, hi)); face(k, m, q(b, 1, lo), q(a, 1, lo), q(a, 1, hi), q(b, 1, hi));
  }
}
const bar = (k, m, a, b, r) => k.bar(m, a, b, r, 4);
// Pier across the line at s: tapered shaft with rounded noses, coping, wider foot.
function pier(k, L, s, { w, t = 4, top = -2, m = 'concrete', foot = 1.6, nose = true } = {}) {
  const [u, v, z] = L.at(s), deg = L.deg(s), y1 = z + top, y0 = Math.min(LOW, L.ground(s) - 2), c = Math.cos((deg + 90) * D), q = Math.sin((deg + 90) * D), mid = Math.min(y1 - 2, y0 + 9);
  k.frustum(m, u, v, y0, y1 - 1.1, [t + 1.6, w + 2], [t, w], { deg }); k.box(m, u, v, y1 - 1.1, y1, t + .9, w + 1.1, { deg }); k.box(m, u, v, y0, mid - 2, t + 1.6 + foot, w + 2 + foot, { deg });
  if (nose) for (const e of [-1, 1]) k.lathe(m, u + c * e * w / 2, v + q * e * w / 2, [[t / 2 + 1, y0], [t / 2 * .98, y1 - 1.1], [0, y1 - 1]], 12);
}
// Through truss between s0 and s1. h(t): height of the top chord at 0..1; n: panels; w: between the two trusses; low: bottom chord below the deck.
function truss(k, L, s0, s1, { n, w, h, m, r = .34, low = -1.3, sub = false }) {
  const S = i => s0 + (s1 - s0) * i / n, H = i => h(i / n), B = (i, e) => L.at(S(i), e * w / 2, low), U = (i, e) => L.at(S(i), e * w / 2, low + H(i)), up = i => H(i) > 1;
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const both = up(i) && up(i + 1); bar(k, m, B(i, e), B(i + 1, e), r * .9); bar(k, m, up(i) ? U(i, e) : B(i, e), up(i + 1) ? U(i + 1, e) : B(i + 1, e), r * 1.2); if (i && up(i)) bar(k, m, B(i, e), U(i, e), r * .8); if (!both) continue;
    const left = i < n / 2, a = left ? U(i, e) : B(i, e), b = left ? B(i + 1, e) : U(i + 1, e); bar(k, m, a, b, r * .72);
    if (sub) bar(k, m, a.map((v, j) => (v + b[j]) / 2), L.at((S(i) + S(i + 1)) / 2, e * w / 2, low), r * .45);
  }
  for (let i = 0; i <= n; i++) {
    bar(k, m, B(i, -1), B(i, 1), r * .9); if (!up(i)) continue; const y = H(i); bar(k, m, U(i, -1), U(i, 1), r * .8);
    if (y > 9) { const z = low + Math.max(7.6, y * .62), a = L.at(S(i), -w / 2, z), b = L.at(S(i), w / 2, z); bar(k, m, a, b, r * .7); bar(k, m, a, U(i, 1), r * .42); bar(k, m, b, U(i, -1), r * .42); }
    if (i < n && up(i + 1)) { bar(k, m, U(i, -1), U(i + 1, 1), r * .4); bar(k, m, U(i, 1), U(i + 1, -1), r * .4); }
  }
}
// Deck seen from below and from far off; near the camera the map's own road lies on top of it.
const slab = (k, L, w) => beam(k, 'concrete', L, 0, L.len, 0, w, -1.45, -.12, 15, 'paint_6c6d6b');
function bents(k, L, s0, s1, gap, w) {
  for (let s = s0; s <= s1; s += gap) { const z = L.at(s)[2], g = L.ground(s); if (z - g < 4) continue; const deg = L.deg(s), n = w > 14 ? 4 : 2, [u, v] = L.at(s); k.box('concrete', u, v, z - 3.4, z - 2, 1.5, w * .92, { deg }); for (let i = 0; i < n; i++) { const q = L.at(s, (i / (n - 1) - .5) * w * .74); k.cyl('concrete', q[0], q[1], g - 2, z - 3.3, .75, .75, 10); } }
}
const line = (key, at) => new Line(DECKS[key], at);
const rail = (k, m, L, s0, s1, side, y, r, step = 12) => { for (let s = s0; s < s1 - .5; s += step) bar(k, m, L.at(s, side, y), L.at(Math.min(s1, s + step), side, y), r); };

// Stan Musial Veterans Memorial Bridge: cable-stayed, 1,500 ft between its two A-shaped towers, 635 ft back spans.
export function musial() {
  const k = new Kit(), L = line('musial', [905, 2025]); k.big = true; const A = L.east(885), B = L.east(1314), W = 27, top = 128.5, M = 'concrete';
  slab(k, L, 24.4); for (const e of [-1, 1]) beam(k, 'aluminium', L, A - 193.5, B + 193.5, e * (W / 2 - .4), 1.1, -3, .2, 15); for (let s = A - 190; s < B + 190; s += 12) bar(k, 'aluminium', L.at(s, -W / 2, -2.4), L.at(s, W / 2, -2.4), .45);
  for (const [s, dir] of [[A, -1], [B, 1]]) {
    const deg = L.deg(s), c = L.at(s), z = c[2], joint = top - 34;
    // Legs lean out from the water to the deck, then in to the joint, and rise from there as one shaft.
    const leg = (p, q, y0, y1, a, b) => k.prism(M, k.rect(p[0], p[1], a[0], a[1], deg), y0, y1, { top: k.rect(q[0], q[1], b[0], b[1], deg), bottom: true });
    for (const e of [-1, 1]) { const f = L.at(s, e * 9.5), d = L.at(s, e * 17.2), j = L.at(s, e * 2.1); leg(f, d, LOW, z - 5, [7.4, 5], [6.6, 4.2]); leg(d, j, z - 5, joint, [6.6, 4.2], [5.6, 4]); }
    k.box(M, c[0], c[1], z - 7.6, z - 4, 5.6, 36, { deg }); k.frustum(M, c[0], c[1], joint - 1, top, [5.8, 8], [4.6, 4.4], { deg }); k.box(M, c[0], c[1], LOW, 9.5, 17, 34, { deg }); k.box('red', c[0], c[1], top, top + 1.4, .8, .8, { deg });
    // 17 pairs of stays each way: 68 in all.
    for (const way of [-1, 1]) for (let i = 0; i < 17; i++) for (const e of [-1, 1]) { const b = L.at(s, e * 1.5); bar(k, 'white', L.at(s + way * (20 + i * (way === dir ? 10.6 : 12.4)), e * (W / 2 - .2), 1), [b[0], b[1], joint + 2 + i * 1.75], .13); }
  }
  for (const s of [A - 193.5, B + 193.5]) pier(k, L, s, { w: 24, t: 4, top: -3, nose: false }); bents(k, L, Math.max(L.east(DET), B + 235), L.len - 40, 42, 24.4);
  return k;
}
// Martin Luther King Bridge: cantilever through truss, 962 ft main span.
export function king() {
  const k = new Kit(), L = line('king', [950, 452]), m = 'paint_b9a58f'; k.big = true; const mid = L.east(985), A = mid - 146.6, B = mid + 146.6, arm = 140, W = 20.4, peak = 31, dip = 15, h0 = 9.5, hump = q => h0 + (peak - h0) * q * q * (3 - 2 * q); slab(k, L, 19);
  truss(k, L, A - arm, A, { n: 12, w: W, m, h: t => t < .02 ? 0 : hump(t) }); truss(k, L, B, B + arm, { n: 12, w: W, m, h: t => t > .98 ? 0 : hump(1 - t) }); truss(k, L, A, B, { n: 26, w: W, m, h: t => dip + (peak - dip) * Math.abs(2 * t - 1) ** 2.2 });
  for (const s of [A, B]) { for (const e of [-1, 1]) bar(k, m, L.at(s, e * W / 2, -1.3), L.at(s, e * W / 2, peak - 1.3), .62); pier(k, L, s, { w: 24, t: 7, top: -2.4 }); }
  for (const s of [A - arm, B + arm]) pier(k, L, s, { w: 21, t: 4, top: -2.4 }); bents(k, L, Math.max(L.east(DET), B + arm + 30), L.len - 30, 34, 19);
  return k;
}
// McKinley Bridge: three Pennsylvania through trusses of about 517 ft.
export function mckinley() {
  const k = new Kit(), L = line('mckinley', [700, 4219]), m = 'paint_4a3b34'; k.big = true; const S = 157.6, s0 = L.east(712) - S * 1.5, s1 = s0 + S * 3, W = 12.6, P = S / 16; slab(k, L, 11.8);
  for (let i = 0; i < 3; i++) truss(k, L, s0 + i * S + .6, s0 + (i + 1) * S - .6, { n: 16, w: W, m, sub: true, h: t => t < .02 || t > .98 ? 0 : 13 + 9.5 * Math.sin(Math.PI * t) ** .8 });
  // Lanes hung outside the trusses, the bikeway among them.
  for (const e of [-1, 1]) { beam(k, 'concrete', L, s0, s1, e * (W / 2 + 3.4), 5, -1.2, -.2, 15); for (let s = s0; s <= s1; s += P) bar(k, m, L.at(s, e * W / 2, -1.5), L.at(s, e * (W / 2 + 5.6), -1.3), .3); for (const y of [.5, 1.1]) rail(k, 'aluminium', L, s0, s1, e * (W / 2 + 5.8), y, .06, P); }
  for (let i = 0; i < 4; i++) pier(k, L, s0 + S * i, { w: 17, t: 5.4, top: -2.5, m: 'limestone' });
  for (const e of [-1, 1]) { beam(k, m, L, L.east(250), s0, e * 4, .5, -3.6, -1.4, 15); beam(k, m, L, s1, L.len, e * 4, .5, -3.6, -1.4, 15); } for (let s = s1 + 30; s < L.len - 20; s += 30) if (L.at(s)[2] - L.ground(s) > 5) pier(k, L, s, { w: 9, t: 2.2, top: -3.6, nose: false });
  return k;
}
// Poplar Street Bridge: steel box girders on shared piers; spans 300, 500, 600, 500, 265 ft.
export function poplar() {
  const k = new Kit(), L = line('poplar', [775, -1010]), sp = [300, 500, 600, 500, 265].map(v => v * .3048), m = 'paint_7f8d86'; k.big = true; const total = sp.reduce((a, b) => a + b, 0), s0 = Math.max(4, (L.len - total) / 2), ends = [s0]; for (const v of sp) ends.push(ends[ends.length - 1] + v);
  const w = DECKS.poplar[DECKS.poplar.length >> 1][3]; slab(k, L, w - .6);
  const depth = s => { let i = 0; while (i < 4 && s > ends[i + 1]) i++; const t = Math.min(1, Math.max(0, (s - ends[i]) / sp[i])), a = i === 0 ? 4.9 : 7.6, b = i === 4 ? 4.9 : 7.6; return -1.3 - (a + (b - a) * t) + Math.max(0, Math.min(a, b) - 4.6) * Math.sin(Math.PI * t); };
  for (const e of [-.36, -.14, .14, .36]) beam(k, m, L, s0, Math.min(L.len, ends[5]), e * w, 5.4, depth, -1.3, 8);
  ends.forEach((s, i) => { if (s > L.len) return; const c = L.at(s), deg = L.deg(s), y = c[2] + depth(s); k.box('concrete', c[0], c[1], y - 1.8, y, 4.4, w * .92, { deg }); for (const e of [-1, 1]) { const q = L.at(s, e * w * .25); k.frustum('concrete', q[0], q[1], LOW, y - 1.7, [6, 14], [3.6, 11], { deg }); } if (i > 0 && i < 5) k.box('concrete', c[0], c[1], LOW, 9, 10, w * .95, { deg }); });
  return k;
}
// Old Chain of Rocks Bridge: narrow through trusses with a bend in the middle.
export function oldChain() {
  const k = new Kit(), L = line('oldchain', [1300, 14806]), m = 'paint_5f6f5e'; k.big = true; const a = L.east(900), b = L.east(2215), bend = L.east(1300), n = 10, west = 3, S = []; for (let i = 0; i <= west; i++) S.push(a + (bend - a) * i / west); for (let i = 1; i <= n - west; i++) S.push(bend + (b - bend) * i / (n - west));
  slab(k, L, 7.4); for (const e of [-1, 1]) for (const y of [.55, 1.05]) rail(k, m, L, a, b, e * 3.8, y, .05);
  for (let i = 0; i < n; i++) { const long = i === 3 || i === 4; truss(k, L, S[i] + .3, S[i + 1] - .3, { n: long ? 14 : 12, w: 8.4, m, r: .27, h: t => (i === 0 && t < .02) || (i === n - 1 && t > .98) ? 0 : 10.5 + (long ? 8.5 : 6) * Math.abs(2 * t - 1) ** 2 }); }
  S.forEach((s, i) => pier(k, L, s, { w: 10.5, t: i && i < n ? 4.6 : 3.4, top: -2.2 })); for (const e of [-1, 1]) { beam(k, m, L, Math.min(30, a), a, e * 2.6, .4, -2.8, -1.4, 15); beam(k, m, L, b, L.len - 5, e * 2.6, .4, -2.8, -1.4, 15); }
  return k;
}
// New Chain of Rocks Bridge (I-270): steel girders on concrete piers.
export function newChain() {
  const k = new Kit(), L = line('newchain', [1700, 15190]); k.big = true; const w = Math.max(...DECKS.newchain.map(q => q[3])); slab(k, L, w - .6); for (const e of [-.4, -.13, .13, .4]) beam(k, 'paint_8b9490', L, 40, L.len - 40, e * w, .5, -4.2, -1.4, 15);
  for (let s = 60; s < L.len - 40; s += 82) if (L.at(s)[2] - L.ground(s) > 5) pier(k, L, s, { w: w * .8, t: 3.2, top: -4.2 }); return k;
}

// ---------- railway bridges, with their own track ----------
function track(k, L, s0, s1, w, m = 'darkmetal') { beam(k, m, L, s0, s1, 0, w, -1.5, -.25, 12); for (const c of [-2.1, 2.1]) { beam(k, 'paint_857d72', L, s0, s1, c, 2.9, -.25, -.02, 14); for (const g of [-.75, .75]) beam(k, 'rust', L, s0, s1, c + g, .09, 0, .17, 14); } for (const e of [-1, 1]) rail(k, m, L, s0, s1, e * (w / 2 - .15), .9, .05); }
function trestle(k, L, s0, s1, gap, w, m) {
  const o = w * .3; for (const e of [-1, 1]) beam(k, m, L, s0, s1, e * o, .5, -3.6, -1.4, 12);
  for (let s = s0 + gap / 2; s < s1; s += gap) { const g = L.ground(s), z = L.at(s)[2] - 3.6, H = z - g; if (H < 2) continue; for (const e of [-1, 1]) { const a = L.at(s, e * (o + H * .12)), b = L.at(s, e * o), c = L.at(s, -e * (o + H * .1)); bar(k, m, [a[0], a[1], g - .5], [b[0], b[1], z], .38); k.box('concrete', a[0], a[1], g - 2, g + .6, 1.8, 1.8); if (H > 7) bar(k, m, [b[0], b[1], z - .5], [c[0], c[1], g + 1], .16); } const A = L.at(s, -o), B = L.at(s, o); bar(k, m, [A[0], A[1], z - .2], [B[0], B[1], z - .2], .34); }
}
// Merchants Bridge: three 520 ft trusses, double track, renewed 2018 to 2022. The mapped bridge starts at x = 18; the way down west of it is an estimate between two lidar heights.
export function merchants() {
  const at = [405, 5288], k = new Kit(), L = new Line([[-478, 5092, 24], [18, 5167, 31.8], [141, 5205, 32.8], [300, 5254.5, 34], [500, 5316.5, 34], [637, 5359, 33], [954, 5457, 31], [1010, 5474, liftAt(1010, 5474) + .4]], at), m = 'paint_5a4036'; k.big = true; const F = 158.5, s0 = L.east(402) - F * 1.5; track(k, L, 0, L.len, 10);
  for (let i = 0; i < 3; i++) truss(k, L, s0 + i * F + .8, s0 + (i + 1) * F - .8, { n: 16, w: 11.6, m, r: .42, h: t => t < .02 || t > .98 ? 0 : 12 + 12 * Math.sin(Math.PI * t) ** .9 }); for (let i = 0; i < 4; i++) pier(k, L, s0 + F * i, { w: 15, t: 6.4, top: -2.6 });
  for (const [a, b] of [[0, s0], [s0 + 3 * F, L.len]]) { for (const e of [-1, 1]) beam(k, 'darkmetal', L, a, b, e * 2.8, .6, -4, -1.4, 14); for (let s = a + 24; s < b - 8; s += 32) if (L.at(s)[2] - L.ground(s) > 6) pier(k, L, s, { w: 8, t: 3, top: -4, nose: false }); } return k;
}
// MacArthur Bridge: three trusses of about 670 ft; trains below, steel of the closed road deck above.
export function macarthur() {
  const at = [650, -1370], k = new Kit(), z = 40, m = 'paint_2f3134'; k.big = true; const leg = pts => { const L = new Line(pts.map(p => [...p, 0]), at), q = pts[pts.length - 1], e = liftAt(...q) + .3; L.p.forEach((p, i) => { p[2] = z + (e - z) * L.c[i] / L.len; }); return L; };
  const L0 = new Line([[323, -1259, z], [1000, -1484, z]], at), F = 204.5, s0 = 34, s1 = s0 + 3 * F; track(k, L0, 0, L0.len, 9.6);
  for (let i = 0; i < 3; i++) truss(k, L0, s0 + i * F + .8, s0 + (i + 1) * F - .8, { n: 18, w: 10.4, m, r: .46, sub: true, h: t => t < .02 || t > .98 ? 0 : 17 + 16.5 * Math.sin(Math.PI * t) ** .85 });
  for (const e of [-1, 1]) beam(k, m, L0, s0, s1, e * 6.4, .5, 8.1, 9.3, 14); for (let s = s0; s <= s1; s += F / 18) bar(k, m, L0.at(s, -8.4, 8.6), L0.at(s, 8.4, 8.6), .3);
  for (let i = 0; i < 4; i++) pier(k, L0, s0 + F * i, { w: 17, t: 7.4, top: -2.6, m: 'limestone' });
  for (const pts of [[[323, -1259], [288, -1252], [234, -1256], [162, -1286], [106, -1339], [63, -1419], [41, -1519], [44, -1614], [-63, -2084]], [[323, -1259], [178, -1211], [14, -1154], [-68, -1115], [-155, -1062], [-234, -1012], [-269, -975], [-363, -857]], [[1000, -1484], [1041, -1486], [1103, -1487], [1160, -1477], [1203, -1459], [1257, -1424], [1307, -1372], [1518, -1076], [1768, -725]]]) { const L = leg(pts); track(k, L, 0, L.len, 9.2); trestle(k, L, 4, L.len, 21, 9.2, m); } return k;
}
// Eads Bridge, Illinois side: steel viaduct from the last arch down to the ground, road above and rail below.
export function eadsEast() {
  const at = [1400, 158], k = new Kit(), m = 'steel', L = new Line([[1297, 180.5, 33.1], [1340, 174.7, 32.6], [1680, 122, 28], [1817, 97, liftAt(1817, 97) + .4]], at); k.big = true; beam(k, 'concrete', L, 0, L.len, 0, 16, -1.2, 0, 14, 'paint_6c6d6b'); beam(k, 'darkmetal', L, 0, L.len - 130, 0, 12.6, -7.4, -6.9, 14); for (const e of [-1, 1]) for (const y of [.55, 1.15]) rail(k, m, L, 0, L.len - 8, e * 7.9, y, .05, 8);
  for (let s = 8; s < L.len; s += 18) { const g = L.ground(s), z = L.at(s)[2] - 1.2; if (z - g < 2) continue; for (const e of [-1, 1]) { const q = L.at(s, e * 5.8); k.box(m, q[0], q[1], g - 2, z, .7, .7, { deg: L.deg(s) }); k.box('limestone', q[0], q[1], g - 2, g + .8, 2.2, 2.2, { deg: L.deg(s) }); } bar(k, m, L.at(s, -6, -1.7), L.at(s, 6, -1.7), .35); } return k;
}
