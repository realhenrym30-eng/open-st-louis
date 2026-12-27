// Tools for buildings you can walk into: walls with real openings, floors, stairs, and furniture.
// Four kits are filled side by side. k: outside, always drawn. I: rooms, drawn from close by. N: clear panes, drawn with
// the rooms. Z: dark panes that stand in for them from further away.
import * as T from 'three';
import { Kit, P, D, face } from './parts.js';

export const WHITE = 'in_f1f0ec', GREY = 'in_b4b8bd', DGREY = 'in_74787d', BLUE = 'in_2338a0', NAVY = 'in_1d2c5e', BLACK = 'in_26282b', CHAIR = 'in_2450b4', TOP = 'in_eeeeea', STEEL = 'aluminium';
// A canvas picture on a flat sheet. flat: lying on the floor, turned by deg. Otherwise on a wall that faces dir.
export function picture(k, u, v, y, w, h, { dir = 0, flat = false, deg = 0, px = 128, glow = .34, clear = false }, draw) {
  const c = document.createElement('canvas'), n = Math.min(px, 2048 / Math.max(w, h)); c.width = Math.round(w * n); c.height = Math.round(h * n); draw(c.getContext('2d'), c.width, c.height);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: t, roughness: flat ? .35 : .7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, transparent: clear, alphaTest: clear ? .35 : 0 }), o = new T.Mesh(new T.PlaneGeometry(w, h), m);
  if (flat) { o.rotation.set(-Math.PI / 2, 0, deg * D); o.position.copy(P(u, v, y)); } else { const a = dir * D; o.rotation.y = a + Math.PI / 2; o.position.copy(P(u + Math.cos(a) * .02, v + Math.sin(a) * .02, y + h / 2)); }
  o.receiveShadow = true; k.extra.push(o); return o;
}
export const text = (g, s, x, y, px, col = '#fff', font = 'bold 96px Arial, sans-serif', max) => { g.font = font.replace(/\d+px/, Math.round(px) + 'px'); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; max ? g.fillText(s, x, y, max) : g.fillText(s, x, y); };
// Letters standing off a wall.
export const letters = (k, s, u, v, y, w, h, dir, col = '#e9eaec', font = 'bold 96px Arial, sans-serif') => picture(k, u, v, y, w, h, { dir, px: 96, clear: true, glow: .4 }, (g, W, H) => text(g, s, W / 2, H * .54, H * .92, col, font, W * .98));

export class House {
  constructor() { this.k = new Kit(); this.I = new Kit(); this.N = new Kit(); this.Z = new Kit(); this.solid = []; this.floors = []; this.outer = []; this.inst = new Map(); }
  stop(a, b, lo, hi) { this.solid.push([...a, ...b, lo, hi]); }
  walk(u0, u1, v0, v1, y, y1, axis) { this.floors.push({ u0, u1, v0, v1, y, y1, axis }); }
  // What is left of a wall of length L between y0 and y1 once the openings are taken out.
  cut(L, y0, y1, H) {
    H = H.filter(h => h.y1 > y0 && h.y0 < y1); const S = [...new Set([0, L, ...H.flatMap(h => [h.s0, h.s1])])].filter(s => s >= 0 && s <= L).sort((a, b) => a - b), out = [];
    for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i]; if (b - a < 1e-3) continue; let y = y0; for (const h of H.filter(h => h.s0 < (a + b) / 2 && h.s1 > (a + b) / 2).sort((p, q) => p.y0 - q.y0)) { if (h.y0 > y + 1e-3) out.push([a, b, y, h.y0]); y = Math.max(y, h.y1); } if (y < y1 - 1e-3) out.push([a, b, y, y1]); }
    return out;
  }
  // A point s metres along a wall and o metres out of it. Out is to the right, going from a to b.
  on(a, b, s, o = 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L; return [a[0] + x * s + y * o, a[1] + y * s - x * o]; }
  // One face of a wall with holes. out: 1 faces right of a to b, -1 faces left.
  skin(K, m, a, b, y0, y1, H = [], o = 0, out = 1) { if (K === this.k) this.outer.push({ a, b, y0, y1, H }); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [s, t, p, q] of this.cut(L, y0, y1, H)) { const A = this.on(a, b, s, o), B = this.on(a, b, t, o); out > 0 ? K.quad(m, P(...A, p), P(...B, p), P(...B, q), P(...A, q)) : K.quad(m, P(...B, p), P(...A, p), P(...A, q), P(...B, q)); } }
  frame(K, a, b, h, { m = 'white', o = -.1, d = .3, t = .09, mull = 1, bars = 1, pane = true, sill = true, thin = .045 } = {}) {
    const deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, w = h.s1 - h.s0, c = (h.s0 + h.s1) / 2, bx = (s, y, z, W, dd = d, M = m) => K.box(M, ...this.on(a, b, s, o), y, z, W, dd, { deg });
    bx(h.s0 + t / 2, h.y0, h.y1, t); bx(h.s1 - t / 2, h.y0, h.y1, t); bx(c, h.y1 - t, h.y1, w); if (sill) bx(c, h.y0, h.y0 + t, w);
    for (let i = 1; i < mull; i++) bx(h.s0 + w * i / mull, h.y0, h.y1, thin, .07); for (let i = 1; i < bars; i++) { const y = h.y0 + (h.y1 - h.y0) * i / bars; bx(c, y - thin / 2, y + thin / 2, w, .07); }
    if (pane) { const A = this.on(a, b, h.s0, o), B = this.on(a, b, h.s1, o), q = [P(...A, h.y0), P(...B, h.y0), P(...B, h.y1), P(...A, h.y1)]; this.N.quad('clearglass', ...q); this.Z.quad('darkglass', ...q); }
  }
  // Outside wall. H: openings { s, w, y, h, door, dark, ... }. s is the middle, measured from a. dark ones have no room behind them.
  ext(a, b, y0, y1, { m = 'redbrick', inn = WHITE, top = 3.2, H = [], lo = y0, solid = true, low } = {}) {
    H = H.map(h => ({ ...h, s0: h.s - h.w / 2, s1: h.s + h.w / 2, y0: h.y, y1: h.y + h.h })); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), open = H.filter(h => !h.dark);
    this.skin(this.k, m, a, b, y0, y1, H); if (inn) { this.skin(this.I, low || inn, a, b, 0, low ? 1.25 : top, open, -.3, -1); if (low) this.skin(this.I, inn, a, b, 1.25, top, open, -.3, -1); }
    for (const h of H) { if (h.dark) { const dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / D - 90; this.k.quad('darkglass', P(...this.on(a, b, h.s0, -.1), h.y0), P(...this.on(a, b, h.s1, -.1), h.y0), P(...this.on(a, b, h.s1, -.1), h.y1), P(...this.on(a, b, h.s0, -.1), h.y1)); this.frame(this.k, a, b, h, { ...h.f, pane: false }); } else this.frame(this.k, a, b, h, { ...h.f, sill: !h.door, pane: !h.door || h.pane === true }); }
    if (solid) this.gap(a, b, L, H.filter(h => h.door), lo, y1);
  }
  gap(a, b, L, doors, lo, hi) { let s = 0; for (const d of [...doors].sort((p, q) => p.s0 - q.s0)) { if (d.s0 > s) this.stop(this.on(a, b, s), this.on(a, b, d.s0), lo, hi); if (d.y0 - lo > 1.5) this.stop(this.on(a, b, d.s0), this.on(a, b, d.s1), lo, d.y0 - .2); if (hi - d.y1 > 1) this.stop(this.on(a, b, d.s0), this.on(a, b, d.s1), d.y1, hi); s = d.s1; } if (s < L) this.stop(this.on(a, b, s), this.on(a, b, L), lo, hi); }
  // An inside wall that lies on an outside one would show through it: left out where that one has windows (its own inner face is enough), moved in otherwise.
  clear(a, b, y, h) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; let move = 0;
    for (const o of this.outer) { const M = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]), X = (o.b[0] - o.a[0]) / M, Z = (o.b[1] - o.a[1]) / M; if (Math.abs(x * Z - z * X) > .02 || Math.min(o.y1, y + h) - Math.max(o.y0, y) < .3) continue;
      const f = p => [(p[0] - o.a[0]) * X + (p[1] - o.a[1]) * Z, (p[0] - o.a[0]) * Z - (p[1] - o.a[1]) * X], [s0, d0] = f(a), [s1, d1] = f(b), lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(M, Math.max(s0, s1)), d = (d0 + d1) / 2; if (hi - lo < 1 || d < -.45 || d > .2) continue;
      if (hi - lo > L * .8 && o.H.some(q => !q.dark && q.s1 > lo && q.s0 < hi && q.y1 > y && q.y0 < y + h)) return null; if (d > -.13) move = [-(d + .14) * Z, (d + .14) * X]; }
    return move ? [[a[0] + move[0], a[1] + move[1]], [b[0] + move[0], b[1] + move[1]]] : [a, b];
  }
  // Inside wall. Openings: door: walk through. glass: a framed pane. Neither: an empty opening.
  wall(a, b, { y = 0, h = 3.2, t = .16, m = WHITE, low, H = [], solid = true, trim = 'in_8a4b2c' } = {}) {
    if (y === 0 && h === 3.2) h = 4.18; const ab = this.clear(a, b, y, h); if (!ab) return; [a, b] = ab;
    H = H.map(q => ({ ...q, s0: q.s - q.w / 2, s1: q.s + q.w / 2, y0: y + (q.y || 0), y1: y + (q.y || 0) + q.h })); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, run = (M, p, q) => { for (const [s, e, c, d] of this.cut(L, p, q, H)) this.I.box(M, ...this.on(a, b, (s + e) / 2), c, d, e - s, t, { deg }); };
    if (low) { run(low, y, y + 1.25); run(m, y + 1.25, y + h); } else run(m, y, y + h);
    for (const q of H) { if (q.glass) this.pane(a, b, q); else if (q.door) this.frame(this.I, a, b, q, { m: trim, o: 0, d: t + .06, pane: false, sill: false, t: .07 }); if (q.leaf) this.leaf(a, b, q, trim); }
    if (solid) this.gap(a, b, L, H.filter(q => !q.glass && q.y0 < y + .5), y, y + h);
  }
  pane(a, b, q) { this.frame(this.I, a, b, q, { m: 'in_9aa0a6', o: 0, d: .1, t: .07, mull: q.mull || Math.max(1, Math.round((q.s1 - q.s0) / 1.5)), bars: q.bars || 1, pane: false, thin: .06 }); this.I.quad('clearglass', P(...this.on(a, b, q.s0), q.y0), P(...this.on(a, b, q.s1), q.y0), P(...this.on(a, b, q.s1), q.y1), P(...this.on(a, b, q.s0), q.y1)); }
  // Doors stand open against the wall, on the side given by leaf (1 or -1).
  leaf(a, b, q, m) { const w = q.s1 - q.s0, two = w > 1.5, W = two ? w / 2 : w, deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D; for (const [s, e] of two ? [[q.s0, -1], [q.s1, 1]] : [[q.s0, -1]]) { const c = this.on(a, b, s + e * .02, q.leaf * (W / 2 + .1)); for (const [x, z, p, r] of [[-W / 2 + .07, .14, 0, 1], [W / 2 - .07, .14, 0, 1], [0, W, 0, .32], [0, W, .93, 1]]) { const H = q.y1 - q.y0 - .08, i = this.on(a, b, s + e * .02, q.leaf * (W / 2 + .1 + x)); this.I.box('oak', ...i, q.y0 + .01 + H * p, q.y0 + .01 + H * r, .05, z, { deg }); } const g = this.on(a, b, s + e * .02, q.leaf * .12), j = this.on(a, b, s + e * .02, q.leaf * (W + .08)); this.I.quad('clearglass', P(...g, q.y0 + .6), P(...j, q.y0 + .6), P(...j, q.y1 - .2), P(...g, q.y1 - .2)); this.I.box(STEEL, ...c, q.y0 + 1, q.y0 + 1.06, .12, W * .8, { deg }); } }
  // Floor, ceiling and lights of a room. fl: floor material, null to leave it out.
  room(u0, u1, v0, v1, { y = 0, h = 3.2, fl = 'terrazzo', ce = 'ceiltile', li = 3, walk = true, size = [1.2, .6], strip = 0 } = {}) {
    const I = this.I; if (fl) I.quad(fl, P(u0, v0, y + .01), P(u1, v0, y + .01), P(u1, v1, y + .01), P(u0, v1, y + .01)); if (fl && y > 0) I.quad(GREY, P(u0, v1, y - .03), P(u1, v1, y - .03), P(u1, v0, y - .03), P(u0, v0, y - .03)); if (walk) this.walk(u0, u1, v0, v1, y);
    if (ce) I.quad(ce, P(u0, v1, y + h), P(u1, v1, y + h), P(u1, v0, y + h), P(u0, v0, y + h));
    if (li) { const a = Math.max(1, Math.round((u1 - u0) / li)), b = Math.max(1, Math.round((v1 - v0) / li)), [w, d] = size; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const u = u0 + (i + .5) * (u1 - u0) / a, v = v0 + (j + .5) * (v1 - v0) / b, z = y + h - .015; I.quad('lightpanel', P(u - w / 2, v + d / 2, z), P(u + w / 2, v + d / 2, z), P(u + w / 2, v - d / 2, z), P(u - w / 2, v - d / 2, z)); } }
  }
  // Long hanging light.
  tubeLight(a, b, y, w = .12) { const deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.I.box('in_c9cbcd', ...c, y, y + .12, L, w, { deg }); this.I.box('lightpanel', ...c, y - .02, y, L, w * .8, { deg }); }
  // Straight stair. from, to: middle of the bottom and top edge. Walked as a ramp.
  stair(a, b, w, y0, y1, { m = 'terrazzo', rails = [1, 1], side = true, post = STEEL } = {}) {
    const n = Math.round((y1 - y0) / .165), L = Math.hypot(b[0] - a[0], b[1] - a[1]), deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D; for (let i = 0; i < n; i++) { const c = this.on(a, b, (i + .5) * L / n), t = y0 + (i + 1) * (y1 - y0) / n; this.I.box(m, ...c, side ? y0 : t - .35, t, L / n + .02, w, { deg }); this.I.box(BLACK, ...this.on(a, b, i * L / n + .05), t, t + .006, .05, w - .1, { deg }); }
    for (const [i, e] of [[0, -1], [1, 1]]) if (rails[i]) { const o = e * w / 2, A = this.on(a, b, 0, o), B = this.on(a, b, L, o); this.I.bar(post, [...A, y0 + 1], [...B, y1 + 1], .035, 6); const q = Math.round(L / .16); for (let j = 0; j <= q; j++) { const c = this.on(a, b, j * L / q, o), z = y0 + (y1 - y0) * j / q; this.I.bar(j % 10 ? 'in_74787d' : post, [...c, z], [...c, z + 1], j % 10 ? .011 : .03, 4); } this.stop(A, B, y0 - .5, y1 + .5); }
    if (side) this.stop(this.on(a, b, L, -w / 2), this.on(a, b, L, w / 2), y0 - .5, y1 - .7);
    const u = [a[0], b[0]], v = [a[1], b[1]]; if (Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1])) { const f = a[0] < b[0]; this.walk(Math.min(...u), Math.max(...u), v[0] - w / 2, v[0] + w / 2, f ? y0 : y1, f ? y1 : y0, 'u'); } else { const f = a[1] < b[1]; this.walk(u[0] - w / 2, u[0] + w / 2, Math.min(...v), Math.max(...v), f ? y0 : y1, f ? y1 : y0, 'v'); }
  }
  // Balustrade of thin bars, or of glass.
  rail(pts, y, { glass = false, solid = true } = {}) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.I.bar(STEEL, [...a, y + 1.07], [...b, y + 1.07], .03, 6); if (glass) { this.I.quad('clearglass', P(...a, y + .05), P(...b, y + .05), P(...b, y + 1.04), P(...a, y + 1.04)); for (let s = 0; s <= L; s += 1.6) this.I.bar(STEEL, [...this.on(a, b, s), y], [...this.on(a, b, s), y + 1.05], .015, 4); } else { this.I.bar(DGREY, [...a, y + .1], [...b, y + .1], .02, 4); const n = Math.max(1, Math.round(L / .13)); for (let j = 0; j <= n; j++) this.I.bar(DGREY, [...this.on(a, b, L * j / n), y], [...this.on(a, b, L * j / n), y + 1.05], j % 12 ? .009 : .022, 4); } if (solid) this.stop(a, b, y - .3, y + 1.1); } }
  // Several copies of a small kit.
  put(o, list) { (this.inst.get(o) || this.inst.set(o, []).get(o)).push(...list); }
  // Furniture you can't walk through.
  block(u0, u1, v0, v1, y = 0, h = 1.2) { for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]) this.stop(a, b, y, y + h); }
  done(box) {
    const { k, I, N, Z } = this, far = [30, 70, 140, 0], build = q => { const g = q.build(); g.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.userData.far !== undefined) o.userData.far = far[[110, 300, 800, 0].indexOf(o.userData.far)] ?? 0; } }); return g; };
    const rooms = new T.Group(); rooms.add(build(I), build(N)); const shut = build(Z); const sets = this.furnish(rooms); k.extra.push(rooms, shut); k.inside = { solid: this.solid, floors: this.floors, rooms, shut, box, sets }; return k;
  }
  // Furniture is drawn as instances, in 40 m squares, so only what is near gets drawn.
  furnish(rooms) {
    const sets = new Map(), o3 = new T.Object3D(); for (const [o, list] of this.inst) { const parts = []; o.build().traverse(m => { if (m.isMesh) parts.push(m); }); const by = new Map(); for (const q of list) { const key = Math.floor(q[0] / 40) + ',' + Math.floor(q[1] / 40); (by.get(key) || by.set(key, []).get(key)).push(q); }
      for (const [key, L] of by) { let g = sets.get(key); if (!g) { const [i, j] = key.split(',').map(Number); sets.set(key, g = { o: new T.Group(), u: i * 40 + 20, v: j * 40 + 20 }); rooms.add(g.o); } for (const p of parts) { const im = new T.InstancedMesh(p.geometry, p.material, L.length); L.forEach(([u, v, deg = 0, y = 0], i) => { o3.position.copy(P(u, v, y)); o3.rotation.set(0, deg * D, 0); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); im.receiveShadow = true; im.computeBoundingSphere(); g.o.add(im); } } }
    return [...sets.values()];
  }
}
const make = fn => { const s = new Kit(); fn(s); return s; };
// ---------- furniture: each stands at 0,0 and faces -v ----------
let made; export const things = () => made ||= {
  // Blue shell chair on a wire frame.
  chair: make(s => { s.box(CHAIR, 0, 0, .43, .47, .44, .42); s.quad(CHAIR, P(-.21, .2, .52), P(.21, .2, .52), P(.2, .27, .84), P(-.2, .27, .84)); s.quad(CHAIR, P(.21, .21, .52), P(-.21, .21, .52), P(-.2, .28, .84), P(.2, .28, .84)); for (const e of [-1, 1]) { s.bar(STEEL, [e * .22, -.2, 0], [e * .2, -.12, .43], .012, 4); s.bar(STEEL, [e * .22, .22, 0], [e * .2, .1, .43], .012, 4); s.bar(STEEL, [e * .22, -.2, .015], [e * .22, .22, .015], .012, 4); s.bar(STEEL, [e * .19, .16, .45], [e * .19, .22, .6], .012, 4); } }),
  // Folding cafeteria table, 3.6 m.
  long: make(s => { for (const e of [-1, 1]) { s.box(TOP, e * .9, 0, .71, .745, 1.78, .76); s.box(DGREY, e * .9, 0, .7, .71, 1.8, .78); for (const x of [.25, 1.55]) { s.bar(STEEL, [e * x, -.3, .05], [e * x, 0, .7], .02, 4); s.bar(STEEL, [e * x, .3, .05], [e * x, 0, .7], .02, 4); for (const z of [-.3, .3]) s.box(BLACK, e * x, z, 0, .08, .04, .07); } } }),
  round: make(s => { s.cyl(TOP, 0, 0, .715, .75, .8, .8, 28); s.cyl(DGREY, 0, 0, .7, .715, .81, .81, 28); s.box(DGREY, 0, 0, .75, .753, .012, 1.6); for (const e of [-1, 1]) { s.bar(STEEL, [e * .35, -.45, 0], [e * .25, 0, .7], .022, 4); s.bar(STEEL, [e * .35, .45, 0], [e * .25, 0, .7], .022, 4); } }),
  desk: make(s => { s.box(TOP, 0, 0, .71, .74, 1.4, .55); s.box(DGREY, 0, 0, .7, .71, 1.42, .57); for (const e of [-1, 1]) { s.bar(STEEL, [e * .6, 0, .04], [e * .6, 0, .7], .025, 5); s.box(STEEL, e * .6, 0, .02, .06, .05, .5); } }),
  teacher: make(s => { s.box('oak', 0, 0, .7, .75, 1.6, .75); s.box('oak', -.55, 0, 0, .7, .45, .7); s.box('oak', .77, 0, 0, .7, .04, .7); s.box(BLACK, .1, .05, .75, .77, .25, .2); s.box(BLACK, .1, .1, .85, 1.2, .55, .04); s.box(STEEL, .1, .1, .75, .88, .05, .04); }),
  // Lab bench with black top, sinks, taps and drawers.
  lab: make(s => { s.box('oak', 0, 0, .1, .87, 3.4, 1.3); s.box(BLACK, 0, 0, 0, .1, 3.2, 1.15); s.box(BLACK, 0, 0, .87, .92, 3.6, 1.5); for (const e of [-1, 1]) { s.box('in_0e0f11', e * .95, 0, .92, .925, .6, .42); s.bar(STEEL, [e * .95, .3, .92], [e * .95, .3, 1.2], .015, 5); s.tube(STEEL, [[e * .95, .3, 1.2], [e * .95, .24, 1.29], [e * .95, .12, 1.29], [e * .95, .07, 1.2]], .013, 5); s.box(STEEL, e * .5, .45, .92, 1.03, .12, .08); for (let i = 0; i < 4; i++) { const x = -1.3 + i * .87; for (const [p, q] of [[.62, .84], [.38, .6], [.13, .36]]) { s.box('in_9c6634', x, e * .655, p, q, .8, .02); s.box(STEEL, x, e * .675, q - .07, q - .05, .16, .02); } } } s.box('in_d23b2c', .3, -.35, .925, .97, .2, .27); }),
  // Low bookcase, books on both sides.
  books: make(s => { s.box('oak', 0, 0, 1.1, 1.15, 2.7, .66); for (const x of [-1.32, -.44, .44, 1.32]) s.box('oak', x, 0, 0, 1.1, .04, .62); s.box('oak', 0, 0, 0, .1, 2.68, .6); s.box('oak', 0, 0, .1, 1.1, 2.6, .03); for (const e of [-1, 1]) { const q = [P(-1.3, e * .2, .1), P(1.3, e * .2, .1), P(1.3, e * .2, 1.1), P(-1.3, e * .2, 1.1)], t = [[0, .36], [2.6, .36], [2.6, 1.44], [0, 1.44]]; e < 0 ? s.quad('bookrow', ...q, null, t) : s.quad('bookrow', ...[1, 0, 3, 2].map(i => q[i]), null, t); } }),
  tallbooks: make(s => { s.box('oak', 0, .16, 2.05, 2.1, 2.7, .36); for (const x of [-1.32, -.44, .44, 1.32]) s.box('oak', x, .16, 0, 2.05, .04, .36); s.box('oak', 0, .3, 0, 2.05, 2.7, .03); s.quad('bookrow', P(-1.3, .06, .1), P(1.3, .06, .1), P(1.3, .06, 2.05), P(-1.3, .06, 2.05), null, [[0, 0], [2.6, 0], [2.6, 2.16], [0, 2.16]]); }),
  // Curved high-back study booth.
  pod: make(s => { for (let i = 0; i < 14; i++) { const a = (-20 + i * 17) * D, b = (-20 + (i + 1) * 17) * D, r = .78, A = [Math.cos(a) * r, Math.sin(a) * r * .9], B = [Math.cos(b) * r, Math.sin(b) * r * .9]; s.box(BLUE, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, .12, 1.3, .24, .07, { deg: Math.atan2(B[1] - A[1], B[0] - A[0]) / D }); } s.box('in_55575a', 0, .3, .32, .46, .75, .6); s.box('in_55575a', 0, .56, .46, .95, .7, .12); s.box(TOP, .1, -.25, .7, .73, .8, .4); }),
  lounge: make(s => { s.box('in_3b5fa8', 0, 0, .18, .44, .78, .74); s.box('in_3b5fa8', 0, .32, .44, .84, .78, .14); for (const e of [-1, 1]) { s.box('in_3b5fa8', e * .35, 0, .18, .64, .1, .74); for (const z of [-.3, .3]) s.bar(STEEL, [e * .32, z, 0], [e * .3, z, .2], .015, 4); } }),
  tub: make(s => { for (let i = 0; i < 12; i++) { const a = (-10 + i * 17) * D, b = (-10 + (i + 1) * 17) * D, A = [Math.cos(a) * .42, Math.sin(a) * .42], B = [Math.cos(b) * .42, Math.sin(b) * .42]; s.box('in_46689e', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, .14, .84, .14, .1, { deg: Math.atan2(B[1] - A[1], B[0] - A[0]) / D }); } s.cyl('in_2c4fae', 0, 0, .14, .46, .4, .4, 18); }),
  plant: make(s => { s.lathe('in_a35c3c', 0, 0, [[.13, 0], [.18, .3], [.16, .3]], 12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + i % 3 * .08; s.sphere('in_4d7a3a', Math.cos(a) * r, Math.sin(a) * r, .42 + i % 4 * .09, .13, { seg: 7, rows: 5, scale: [1, .5, 1] }); } }),
  bin: make(s => { s.box(DGREY, 0, 0, 0, .95, .5, .5); s.box(BLACK, 0, 0, .95, 1, .52, .52); }),
  locker: make(s => { s.box(DGREY, 0, 0, 0, .1, 3, .38); for (let i = 0; i < 10; i++) { const x = -1.35 + i * .3; s.box('in_2f4a94', x, 0, .1, 1.95, .29, .38); s.box('in_23397a', x, -.195, 1.6, 1.75, .18, .01); s.box(STEEL, x + .09, -.2, 1, 1.12, .03, .03); } s.box(DGREY, 0, 0, 1.95, 2, 3, .4); }),
  // Theatre seat.
  seat: make(s => { s.box('in_27408f', 0, 0, .4, .5, .48, .45); s.box('in_27408f', 0, .24, .45, .95, .48, .09); for (const e of [-1, 1]) s.box(BLACK, e * .26, .05, 0, .62, .04, .4); }),
  whiteboard: make(s => { s.box(STEEL, 0, 0, .9, 2.15, 4, .04); s.box('in_fafaf8', 0, -.025, .94, 2.11, 3.9, .02); s.box(STEEL, 0, -.06, .88, .91, 3.8, .1); }),
};
