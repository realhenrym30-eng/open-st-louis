// Streets: asphalt, painted lines, curbs, raised sidewalks, crosswalks, lamps, and roads on bridges and banks.
// Centre lines, lanes and widths come from OpenStreetMap; heights of raised roads from lidar (data/derived/roads).
// Lines, crosswalks, curbs, piers and lamps are placed by rule, not surveyed.
import * as T from 'three';
import { onDeckOf, onGround, liftAt, terrain } from './terrain.js';

const WIDTH = { motorway: 12, trunk: 12, primary: 13, secondary: 11, tertiary: 10, residential: 8, unclassified: 7, living_street: 6, service: 4.5, motorway_link: 6.5, trunk_link: 6.5, primary_link: 6, secondary_link: 6, tertiary_link: 6,
  pedestrian: 6, footway: 1.9, path: 1.8, cycleway: 2.4, steps: 2.2, track: 3.2, busway: 4, rail: 5 };
const FOOT = new Set(['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track']), WALKS = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street']), MAIN = new Set(['primary', 'secondary', 'tertiary', 'trunk']), FAST = new Set(['motorway', 'trunk', 'motorway_link', 'trunk_link']);
const UP = [0, 1, 0], white = new T.Color(1, 1, 1), hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), P = (p, y) => [p[0], y + (p[2] || 0), -p[1]];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t, a[3] === undefined ? undefined : a[3] + (b[3] - a[3]) * t];
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += hyp(p[i - 1], p[i]); return s; };

function normals(p) {
  return p.map((b, i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], u = (q, r) => { const l = hyp(q, r) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }; let n1 = i ? u(a, b) : u(b, c), n2 = i < p.length - 1 ? u(b, c) : n1; let x = n1[0] + n2[0], y = n1[1] + n2[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const k = Math.min(2, 1 / Math.max(.3, x * n1[0] + y * n1[1])); return [x * k, y * k]; });
}
// Part of a line between two distances along it.
function cut(p, s0, s1) { const o = []; let s = 0; for (let i = 1; i < p.length; i++) { const l = hyp(p[i - 1], p[i]); if (l < 1e-6) continue; const a = Math.max(s0, s), b = Math.min(s1, s + l); if (b > a + 1e-6) { if (!o.length) o.push(lerp(p[i - 1], p[i], (a - s) / l)); o.push(lerp(p[i - 1], p[i], (b - s) / l)); } s += l; } return o; }

// Height above the map's zero: raised roads carry the land level they were measured from.
export const high = q => q[3] === undefined ? liftAt(q[0], q[1]) + (q[2] || 0) : q[3] - (terrain.d?.datum_m || 0) + (q[2] || 0);
// Short pieces, so streets can follow the ground: shorter still where the ground breaks, or it would come through the asphalt.
function hug(p, o0, o1) { const N = normals(p), out = [p[0]], O = [o0, (o0 + o1) / 2, o1]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = hyp(a, b); let n = 1; if (l > 2.5) { const m = O.map(o => [liftAt(a[0] + N[i - 1][0] * o, a[1] + N[i - 1][1] * o), liftAt(b[0] + N[i][0] * o, b[1] + N[i][1] * o)]); let poke = 0; for (const t of [.25, .5, .75]) O.forEach((o, k) => { const q = lerp(a, b, t); poke = Math.max(poke, liftAt(q[0] + N[i][0] * o, q[1] + N[i][1] * o) - m[k][0] - (m[k][1] - m[k][0]) * t); }); n = poke > .3 ? 4 : poke > .07 ? 2 : 1; } for (let k = 1; k <= n; k++) out.push(k === n ? b : lerp(a, b, k / n)); } return out; }
function fine(p, step = 6) { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const n = Math.ceil(hyp(p[i - 1], p[i]) / step); for (let k = 1; k <= n; k++) o.push(k === n ? p[i] : lerp(p[i - 1], p[i], k / n)); } return o; }
// All roads of a cell, to ask what lies on one. A line, curb or railing stops where it would cross another road.
class Near {
  constructor() { this.g = new Map(); }
  add(pts, half, id, service = false) { const up = pts[0][3] !== undefined; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], e = [a, b, half, id, i === 1, i === pts.length - 1, up ? [high(a), high(b)] : null]; for (let x = Math.floor((Math.min(a[0], b[0]) - half - 1) / 24); x <= (Math.max(a[0], b[0]) + half + 1) / 24; x++) for (let y = Math.floor((Math.min(a[1], b[1]) - half - 1) / 24); y <= (Math.max(a[1], b[1]) + half + 1) / 24; y++) { const k = x + '_' + y; (this.g.get(k) || this.g.set(k, []).get(k)).push(e); } } }
  // Is this point on a road other than `self`? z: its height above the map's zero (null: on the ground); grow widens the road; dz: how far apart in height still counts.
  on(x, y, z = null, self = 0, grow = -.35, dz = 1.7) { let g; const ground = () => g ??= liftAt(x, y);
    for (const [a, b, h, id, first, last, up] of this.g.get(Math.floor(x / 24) + '_' + Math.floor(y / 24)) || []) { if (id === self) continue; const dx = b[0] - a[0], dy = b[1] - a[1], t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1); if (t < 0 && first || t > 1 && last) continue; const u = Math.min(1, Math.max(0, t)); if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < h + grow && (dz > 90 || Math.abs((up ? up[0] + (up[1] - up[0]) * u : ground()) - (z ?? ground())) < dz)) return true; }
    return false;
  }
  // Does a road pass here lower than z?
  under(x, y, z, self, grow) { for (let h = z; h > liftAt(x, y) - 1; h -= 2.5) if (this.on(x, y, h, self, grow, 1.3)) return true; return false; }
  zed(q) { return q[3] === undefined ? null : high(q); }
  // Shorter pieces where a line at this offset meets another road, so it stops close to that road's edge.
  split(p, o, self) { const N = normals(p), hit = p.map((q, i) => this.on(q[0] + N[i][0] * o, q[1] + N[i][1] * o, this.zed(q), self, .1)), out = [p[0]]; for (let i = 1; i < p.length; i++) { const l = hyp(p[i - 1], p[i]); if (l > 1.2 && (hit[i] || hit[i - 1] || this.on((p[i][0] + p[i - 1][0]) / 2 + N[i][0] * o, (p[i][1] + p[i - 1][1]) / 2 + N[i][1] * o, this.zed(p[i]), self, .1))) { const n = Math.ceil(l / .8); for (let k = 1; k < n; k++) out.push(lerp(p[i - 1], p[i], k / n)); } out.push(p[i]); } return out; }
}
class Paver {
  constructor(M) { this.M = M; this.mask = null; this.rails = []; this.solid = false; }
  // A wall that stops cars and people: two ends, bottom and top above the map's zero, where it stands.
  wall(a, b, y0, y1, z = q => q[3] === undefined ? liftAt(q[0], q[1]) + (q[2] || 0) : high(q)) { this.rails.push([a[0], a[1], b[0], b[1], Math.min(z(a[2]), z(b[2])) + y0, Math.max(z(a[2]), z(b[2])) + y1]); }
  // Flat strip between two sideways offsets (left is positive). y0/y1: heights of its two edges.
  strip(mat, p, o0, o1, y0, y1 = y0, scale = 4, col = white, hint = UP, ground1 = false) {
    if (p.length < 2) return; p = fine(p); if (terrain.d && p[0][3] === undefined && Math.abs(o1 - o0) > .3) p = hug(p, o0, o1); if (this.mask !== null) p = this.near.split(p, (o0 + o1) / 2, this.mask); const N = normals(p); let s = 0;
    for (let i = 1; i < p.length; i++) { const l = hyp(p[i - 1], p[i]); if (l < .02) continue; if (this.mask !== null) { const o = (o0 + o1) / 2, q = lerp(p[i - 1], p[i], .5), n = [(N[i][0] + N[i - 1][0]) / 2, (N[i][1] + N[i - 1][1]) / 2]; const z = this.near.zed(q); if ((mat === 'sidewalk' ? [o, o0 * .85 + o1 * .15, o0 * .15 + o1 * .85] : [o]).some(e => this.near.on(q[0] + n[0] * e, q[1] + n[1] * e, z, this.mask))) { s += l; continue; } } const at = (k, o, y, g) => { const q = [p[k][0] + N[k][0] * o, p[k][1] + N[k][1] * o, g ? 0 : p[k][2] || 0]; return P(q, y); };
      if (this.solid) { const w = k => [p[k][0] + N[k][0] * (o0 - Math.sign(o0) * .17), p[k][1] + N[k][1] * (o0 - Math.sign(o0) * .17), p[k]]; this.wall(w(i - 1), w(i), y0, y1); }
      const a = at(i - 1, o0, y0), b = at(i, o0, y0), c = at(i, o1, y1, ground1), d = at(i - 1, o1, y1, ground1), v0 = s / scale, v1 = (s + l) / scale, u0 = o0 / scale, u1 = (Math.abs(o1 - o0) < .02 ? o0 + Math.abs(y1 - y0) : o1) / scale; this.M.quad(mat, a, b, c, d, [u0, v0], [u0, v1], [u1, v1], [u1, v0], col, -1, 0, hint === UP ? UP : [N[i][0] * hint, .2, -N[i][1] * hint]); s += l; }
  }
  dashes(p, o, y, on = 3, gap = 9, w = .12, mat = 'line_white') { const L = len(p); for (let s = 1; s + on < L; s += on + gap) this.strip(mat, cut(p, s, s + on), o - w / 2, o + w / 2, y); }
  box(mat, c, dir, a, b, y0, y1) { const [x, y] = c, ux = Math.cos(dir), uy = Math.sin(dir), q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([s, t]) => [x + ux * s - uy * t, y + uy * s + ux * t]), z = [0, 0]; q.forEach((e, i) => { const f = q[(i + 1) % 4]; this.M.quad(mat, P(e, y0), P(f, y0), P(f, y1), P(e, y1), [0, y0 / 4], [hyp(e, f) / 4, y0 / 4], [hyp(e, f) / 4, y1 / 4], [0, y1 / 4], white, -1, 0, [(e[0] + f[0]) / 2 - x, 0, -((e[1] + f[1]) / 2 - y)]); }); this.M.quad(mat, P(q[0], y1), P(q[1], y1), P(q[2], y1), P(q[3], y1), z, z, z, z, white, -1, 0, UP); }
}
const lanesOf = (t, w) => { const n = parseInt(t.lanes); return n > 0 ? n : w >= 12.5 ? 4 : w > 5.5 ? 2 : 1; };

// Roads that cross lie a few millimetres apart, bigger ones on top, so two surfaces never share one height and flicker.
const layer = (k, id) => .06 + ({ service: 0, living_street: .005, residential: .007, unclassified: .009, tertiary: .014, secondary: .019, primary: .024 }[k.replace('_link', '')] ?? .03) + id % 4 * .001;
// Widths are metres unless they carry a unit (36'0" is 11 m); a width far from what the road's lanes suggest is a slip. The same rule as scripts/roadwidth.py.
export const widthOf = t => { const k = t.highway, n = parseInt(t.lanes), usual = n > 0 && WIDTH[k] > 5 ? Math.max(n * 3.35, 5.5) : WIDTH[k], m = /^\s*(\d+(?:\.\d+)?)\s*(m|ft|feet|'|)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in|''))?\s*$/.exec(t.width || ''); if (!m) return usual; const w = /^(ft|feet|')$/.test(m[2]) ? m[1] * .3048 + (m[3] || 0) * .0254 : +m[1]; return w ? Math.min(1.6 * usual, Math.max(.6 * usual, w)) : usual; };
const seedOf = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
export function buildRoads(M, roads, up, downtown, lines = [], blocked = () => false) {
  const V = new Paver(M), streets = [], lanes = [], parked = [], raised = new Set(up?.ids || []), Y = .06;
  const key = p => Math.round(p[0] * 5) + '_' + Math.round(p[1] * 5), node = new Map(), info = [], near = V.near = new Near(), paths = new Near(), props = [], pillars = [], walks = [];
  for (const r of lines) { const k = r.tags.highway; if (!(k in WIDTH) || FOOT.has(k) || raised.has(r.id) || r.tags.name === 'Eads Bridge') continue; near.add(r.pts, widthOf(r.tags) / 2, r.id, k === 'service'); }
  for (const r of up?.roads || []) { if (r.pts[0][3] === undefined) r.pts.forEach(q => { q[3] = liftAt(q[0], q[1]) + (terrain.d?.datum_m || 0); }); if (!FOOT.has(r.kind) && r.kind !== 'rail') near.add(r.pts, r.width / 2, r.id); }
  for (const [id, half, , pts] of up?.near || []) near.add(pts, half, id);   // roads just outside this cell
  // Street furniture goes only where no road runs, and never two things on one spot.
  const spots = new Map(), put = (kind, x, y, a, extra, gap = 1.2) => { if (near.on(x, y, null, 0, kind === 'bench' ? .7 : .32, 99) || blocked(x, y, .3)) return false; const i = Math.floor(x / 4), j = Math.floor(y / 4); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const q of spots.get((i + u) + '_' + (j + v)) || []) if (Math.hypot(q[0] - x, q[1] - y) < gap) return false; const k = i + '_' + j; (spots.get(k) || spots.set(k, []).get(k)).push([x, y]); props.push([kind, x, y, a, extra]); return true; };
  for (const r of roads) {
    const t = r.tags, k = t.highway; if (!(k in WIDTH) || raised.has(r.id) || t.name === 'Eads Bridge') continue;
    const w = widthOf(t);
    if (t.name && !FOOT.has(k)) streets.push({ name: t.name, pts: r.pts });
    if (FOOT.has(k)) { const wd = k === 'pedestrian' ? 4 : w; paths.add(r.pts, wd / 2, r.id); V.mask = r.id; V.strip('sidewalk', r.pts, -wd / 2, wd / 2, .04 + r.id % 5 * .003, .04 + r.id % 5 * .003, 3); V.mask = null; continue; }
    const f = { id: r.id, y: layer(k, r.id), t, k, w, pts: r.pts, one: t.oneway === 'yes' || t.oneway === '1' || k === 'motorway' }; info.push(f);
    if (k !== 'service') r.pts.forEach((p, i) => { const q = key(p), o = node.get(q) || { deg: 0, w: 0, main: false, p }; o.deg += i && i < r.pts.length - 1 ? 2 : 1; o.w = Math.max(o.w, w); o.main ||= MAIN.has(k); o.y = Math.max(o.y || 0, f.y); const back = t.oneway === '-1', arm = (e, into) => { const l = hyp(p, e); if (l > .3) (o.arms ||= []).push({ d: [(e[0] - p[0]) / l, (e[1] - p[1]) / l], w, k, main: MAIN.has(k), into: into && true }); }; if (i) arm(r.pts[i - 1], !back); if (i < r.pts.length - 1) arm(r.pts[i + 1], !f.one || back); node.set(q, o); });
  }
  // A mapped footpath already runs along this side of the street, so it needs no sidewalk by rule.
  const beside1 = (q, s, h) => { const L = len(q), n = Math.max(2, Math.min(8, Math.round(L / 12))); let hit = 0; for (let i = 0; i < n; i++) { const c = cut(q, L * (i + .5) / n - .2, L * (i + .5) / n + .2); if (c.length < 2) continue; const N = normals(c)[0]; for (let o = h + .8; o < h + 9; o += 1.1) if (paths.on(c[0][0] + N[0] * o * s, c[0][1] + N[1] * o * s, null, 0, .2, 99)) { hit++; break; } } return hit >= n * .6; };
  for (const f of info) {
    const { t, k, w, one } = f, h = w / 2, YR = f.y; V.mask = null; if (k !== 'service') { f.park = (WALKS.has(k) && !one && w >= 7.5 && w < 14) || /primary|secondary|tertiary/.test(k) && downtown; const back = t.oneway === '-1'; lanes.push({ k, w, one: one || back, lanes: lanesOf(t, w), pts: back ? [...f.pts].reverse() : f.pts, park: f.park }); } { const m = Math.max(1, Math.round(w / 4)); for (let i = 0; i < m; i++) V.strip('road', f.pts, -h + w * i / m, -h + w * (i + 1) / m, YR); } if (k === 'service') continue;
    let run = [f.pts[0]]; const pieces = []; f.pts.slice(1).forEach((p, i) => { run.push(p); if (node.get(key(p)).deg > 2 || i === f.pts.length - 2) { pieces.push(run); run = [p]; } });
    const side = s => String(t[s > 0 ? 'sidewalk:left' : 'sidewalk:right'] ?? t['sidewalk:both'] ?? (/^(left|right)$/.test(t.sidewalk) ? t.sidewalk === (s > 0 ? 'left' : 'right') ? 'yes' : 'no' : t.sidewalk || '')), walk = WALKS.has(k), paved = s => !/^(no|none|separate)$/.test(side(s)), n = lanesOf(t, w);   // 'separate': the sidewalk is mapped, and drawn, as a path of its own
    for (const p of pieces) {
      const L = len(p), A = node.get(key(p[0])), B = node.get(key(p[p.length - 1])), ra = A.deg > 2 ? A.w / 2 + .6 : 0, rb = B.deg > 2 ? B.w / 2 + .6 : 0; if (L < ra + rb + 3) continue;
      const q = cut(p, ra, L - rb), Lq = len(q), zebra = (o, m) => o.deg > 2 && walk && (m || downtown) && Lq > 16, za = zebra(A, A.main && B), zb = zebra(B, B.main), paint = cut(q, za ? 5 : 1, Lq - (zb ? 5 : 1)), yl = Y + .045; V.mask = f.id;
      if (!one && (MAIN.has(k) || downtown && w > 8)) for (const o of [-.16, .06]) V.strip('line_yellow', paint, o, o + .1, yl);
      if (n > 1) for (let i = 1; i < n; i++) { const o = -h + w * i / n; if (!one && Math.abs(o) < 1) continue; if (MAIN.has(k) || FAST.has(k) || downtown) V.dashes(paint, o, yl); }
      if (FAST.has(k)) for (const o of [-h + .35, h - .35]) V.strip('line_white', p, o - .06, o + .06, yl);
      for (const [on, s0] of [[za, .5], [zb, Lq - 3.1]]) if (on) { const c = cut(q, s0, s0 + 2.6), cN = normals(c)[0], cm = lerp(c[0], c[c.length - 1], .5); let clear = true; for (const e of [c[0], cm, c[c.length - 1]]) for (let o = -h + .4; o < h; o += 1.2) if (near.on(e[0] + cN[0] * o, e[1] + cN[1] * o, null, f.id)) clear = false; if (!clear) continue; for (let o = -h + .5; o < h - .4; o += 1.05) V.strip('line_white', c, o, o + .5, yl); const st = s0 < 1 ? cut(q, 4.1, 4.5) : cut(q, Lq - 4.5, Lq - 4.1); V.strip('line_white', st, s0 < 1 ? 0 : -h + .3, s0 < 1 ? h - .3 : 0, yl); }
      if (f.park) for (const s of [-1, 1]) for (let d = 9; d < Lq - 10; d += 6.6) { const c = cut(q, d, d + .5); if (c.length < 2) continue; const r = seedOf(c[0][0], c[0][1] + s); if (r > (k === 'residential' ? .34 : downtown ? .5 : .22)) continue; const N = normals(c)[0], o = (h - 1.12) * s; if (near.on(c[0][0] + N[0] * o, c[0][1] + N[1] * o, null, f.id, 2.4)) continue; parked.push([c[0][0] + N[0] * o, c[0][1] + N[1] * o, Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]) + (s > 0 ? Math.PI : 0), Math.floor(r * 9973) % 12, Math.floor(r * 7919) % 5 < 2 ? 1 : 0]); }
      if (!walk) continue; V.mask = f.id; const lawn = !downtown && w < 12 ? 1.5 : 0, top = .18 + f.id % 7 * .003;
      for (const s of [-1, 1]) { const e = h * s, c1 = (h + .16) * s, a = (h + .16 + lawn) * s, b = (h + .16 + lawn + (downtown ? 3 : 1.7)) * s; V.strip('curb', q, e, e + .001 * s, Y, top, 4, white, -s); V.strip('curb', q, e, c1, top); const on = paved(s) && !beside1(q, s, h); if (lawn || !on) V.strip('curb', q, c1, c1 + .001 * s, top, 0, 4, white, s); if (on) { V.strip('sidewalk', q, a, b, top, top, 3); V.strip('curb', q, b, b + .001 * s, top, 0, 4, white, s); if (lawn) V.strip('curb', q, a, a + .001 * s, 0, top, 4, white, -s); }
        const gap = downtown ? 30 : 46, beside = (d, off, fn) => { const c = cut(q, d, d + .5); if (c.length < 2) return; const N = normals(c)[0]; fn(c[0][0] + N[0] * (h + off) * s, c[0][1] + N[1] * (h + off) * s, Math.atan2(-N[1] * s, -N[0] * s)); };
        for (let d = gap * (s > 0 ? .5 : 1); d < Lq - 4; d += gap) beside(d, .75, (x, y, a) => put(downtown ? 'post' : 'lamp', x, y, a));
        if (Lq < 24) continue; const r = seedOf(p[0][0] + s, p[0][1]), busy = downtown || MAIN.has(k);
        if (s > 0 === r > .5) for (let d = 8 + r * 30; d < Lq - 6; d += downtown ? 90 : 120) beside(d, .55, (x, y, a) => put('hydrant', x, y, a));
        if (busy) { for (let d = 14 + r * 40; d < Lq - 8; d += downtown ? 95 : 220) beside(d, downtown ? .8 : 1.1, (x, y, a) => put('bin', x, y, a)); for (let d = 22 + r * 60; d < Lq - 8; d += downtown ? 120 : 260) beside(d, downtown ? 2.9 : 3.9, (x, y, a) => put('bench', x, y, a)); if (r > .72 && Lq > 40) beside(Lq * .3, downtown ? .9 : 1, (x, y, a) => put('mail', x, y, a)); } }
    }
  }
  for (const o of node.values()) if (o.deg > 2 && o.w > 5) { const r = o.w / 2, z = [0, 0]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, q = t => [o.p[0] + r * Math.cos(t), o.p[1] + r * Math.sin(t)], u = p => [p[0] / 4, p[1] / 4]; M.tri('road', P(o.p, o.y + .003), P(q(a), o.y + .003), P(q(b), o.y + .003), u(o.p), u(q(a)), u(q(b)), white, -1, 0, UP); } }

  // Traffic lights where three or more arms of main streets meet (the same rule the cars go by), stop signs where a side street meets a bigger one.
  for (const [q, o] of node) { const A = o.arms; if (o.deg < 3 || !A) continue; const lit = A.filter(a => a.main).length >= 3, sure = A.some(a => a.main), id = Math.round(o.p[0] * 2) + '_' + Math.round(o.p[1] * 2);
    for (const a of A) { if (!a.into || FAST.has(a.k)) continue; const t = [-a.d[0], -a.d[1]], R = [t[1], -t[0]], dir = Math.atan2(t[1], t[0]) + Math.PI / 2, at = (f, r) => [o.p[0] + t[0] * f + R[0] * r, o.p[1] + t[1] * f + R[1] * r], r = o.w / 2;
      if (lit) { if (props.some(s => s[4]?.[2] !== undefined && Math.hypot(s[1] - o.p[0], s[2] - o.p[1]) < 34 && Math.cos(s[3] - dir) > .8)) continue; const extra = [id, Math.abs(t[0]) > Math.abs(t[1]) ? 0 : 1, 1], kind = a.w > 8.5 ? 'signal' : 'signal4'; for (const [f, g] of [[r + 1.6, 1.3], [r + 3.2, 1.3], [r + 1.6, 3], [r + 5, 2], [-r - 1.6, 1.3], [-r - 3, 2.4]]) if (put(kind, ...at(f, a.w / 2 + g), dir, extra, 3)) break; }
      else if (WALKS.has(a.k) && (sure ? !a.main : !A.some(b => b !== a && b.d[0] * a.d[0] + b.d[1] * a.d[1] < -.85) || A.length > 3 && Math.abs(a.d[0]) < Math.abs(a.d[1]))) for (const f of [r + 2.2, r + 4]) if (put('stop', ...at(-f, a.w / 2 + .9), dir)) break; }
    const c = A[0]; for (const [u, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = [-c.d[1], c.d[0]], e = o.w / 2 + 1.5; if (WALKS.has(c.k) && put('names', o.p[0] + (c.d[0] * u + n[0] * v) * e, o.p[1] + (c.d[1] * u + n[1] * v) * e, Math.atan2(c.d[1], c.d[0]))) break; } }
  V.mask = null;
  // ---------- raised roads ----------
  for (const r of up?.roads || []) {
    M.liftOf = onDeckOf(r.pts);
    const p = r.pts, k = r.kind, foot = FOOT.has(k), rail = k === 'rail', w = r.width, h = w / 2, t = r.tags || {}, mx = Math.max(...p.map(q => q[2])); if (t.name) streets.push({ name: t.name, pts: p }); if (!foot && !rail) lanes.push({ k, w, one: t.oneway === 'yes' || k === 'motorway' || /_link/.test(k) && t.oneway !== 'no', lanes: lanesOf(t, w), pts: p.map(q => q.slice()), rail: !!r.bridge }); V.mask = null;
    V.strip(foot ? 'sidewalk' : rail ? 'deck' : 'road', p, -h, h, Y); const one = t.oneway === 'yes' || k === 'motorway', n = lanesOf(t, w), yl = Y + .012; if (!rail) V.mask = r.id;
    if (!foot && !rail) { if (!one && w > 6) for (const o of [-.16, .06]) V.strip('line_yellow', p, o, o + .1, yl); for (let i = 1; i < n; i++) { const o = -h + w * i / n; if (one || Math.abs(o) > 1) V.dashes(p, o, yl); } for (const o of [-h + .35, h - .35]) V.strip('line_white', p, o - .06, o + .06, yl); }
    if (rail) for (const o of [-.8, .64]) { V.strip('pole', p, o, o + .08, Y + .2); V.strip('pole', p, o, o + .001, Y, Y + .2, 4, white, -1); V.strip('pole', p, o + .08, o + .081, Y, Y + .2, 4, white, 1); }
    if (foot && r.bridge) for (let i = 1; i < p.length; i++) walks.push([p[i - 1], p[i], h]); if (r.bridge || rail) { const d = foot ? .5 : 1.5, H = foot ? 1.1 : .95; V.mask = r.id;
      for (const s of [-1, 1]) { const e = h * s, o = (h + .35) * s; V.solid = true; V.strip('deck', p, o, o + .001 * s, -d, H, 4, white, s); V.solid = false; V.strip('deck', p, e, e + .001 * s, Y, H, 4, white, -s); V.strip('deck', p, e, o, H); } V.mask = null;
      const N = normals(p); let s = 0; for (let i = 1; i < p.length; i++) { const l = hyp(p[i - 1], p[i]), q = (j, o) => P([p[j][0] + N[j][0] * o, p[j][1] + N[j][1] * o, p[j][2]], -d); M.quad('deck', q(i - 1, -h - .35), q(i, -h - .35), q(i, h + .35), q(i - 1, h + .35), [0, s / 4], [0, (s + l) / 4], [w / 4, (s + l) / 4], [w / 4, s / 4], white, -1, 0, [0, -1, 0]); s += l; }
      const L = len(p), gap = r.long ? 90 : foot ? 18 : 26; for (let g = gap / 2; g < L; g += gap) { const c = cut(p, g, g + .4); if (c.length < 2 || c[0][2] < 3 || r.own && c[0][0] > r.own[0] && c[0][0] < r.own[1]) continue; const dir = Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), top = c[0][2] - d, nx = -Math.sin(dir), ny = Math.cos(dir); V.box('deck', c[0], dir, .7, h * .92, Math.max(0, top - 1.2), top); for (const o of w > 9 ? [-.62, 0, .62] : foot || w < 7 ? [0] : [-.5, .5]) { const at = [c[0][0] + nx * h * o, c[0][1] + ny * h * o]; if (near.on(...at, null, r.id, foot ? .4 : .8, 99) && near.under(...at, high(c[0]) - 2, r.id, foot ? .4 : .8)) continue; V.box('deck', at, dir, foot ? .3 : .6, foot ? .3 : .6, 0, top - 1); pillars.push([...at, foot ? .4 : .8, top]); } } }
    else if (mx > .3) for (const s of [-1, 1]) { const N = normals(p); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], q = (z, m, o, y) => [z[0] + m[0] * o * s, y, -(z[1] + m[1] * o * s)], g = z => h + .6 + (z[2] || 0) * 1.1, u = v => [v[0] / 2.6, v[2] / 2.6], A = q(a, N[i - 1], h, a[2] + Y), B = q(b, N[i], h, b[2] + Y), C = q(b, N[i], g(b), 0), D = q(a, N[i - 1], g(a), 0); if (!foot && Math.min(a[2], b[2]) > .5 && !near.on((a[0] + b[0]) / 2 + N[i][0] * s * h, (a[1] + b[1]) / 2 + N[i][1] * s * h, (high(a) + high(b)) / 2, r.id, .1)) V.wall([a[0] + N[i - 1][0] * h * s, a[1] + N[i - 1][1] * h * s, a], [b[0] + N[i][0] * h * s, b[1] + N[i][1] * h * s, b], -Math.max(a[2], b[2]) - 1, -.1); const cross = [.3, .6, 1].some(f => near.on((a[0] + b[0]) / 2 + N[i][0] * s * (h + (g(b) - h) * f), (a[1] + b[1]) / 2 + N[i][1] * s * (h + (g(b) - h) * f), null, r.id, 0, 9)); if (cross) { if (Math.max(a[2], b[2]) > .25 && !near.on((a[0] + b[0]) / 2 + N[i][0] * s * (h - .2), (a[1] + b[1]) / 2 + N[i][1] * s * (h - .2), (high(a) + high(b)) / 2, r.id)) M.quad('deck', A, B, q(b, N[i], h, 0), q(a, N[i - 1], h, 0), [0, 0], [1, 0], [1, 1], [0, 1], white, -1, 0, [N[i][0] * s, .1, -N[i][1] * s]); continue; } M.quad('verge', A, B, C, D, u(A), u(B), u(C), u(D), white, -1, 0, UP); } }
  }
  M.liftOf = onGround;
  V.mask = null; return { streets, lanes, parked, props, pillars, rails: V.rails, walks, onPath: (x, y) => paths.on(x, y, null, 0, .15, 99), onRoad: (x, y, grow = 0, dz = 99) => near.on(x, y, null, 0, grow, dz) };
}
