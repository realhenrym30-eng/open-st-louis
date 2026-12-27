// Trees made of leaf cards: about 60 triangles each near by, 28 far off, soft-shaded as one round crown. Eight kinds.
import * as T from 'three';
import { rnd } from './surfaces.js';

function atlas() {   // left 7/8: leaf clump with ragged edges; right strip: bark
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const leaf = (x, y, r, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `hsl(${74 + k * 18},${17 + k * 9}%,${24 + k * 30}%)`; g.beginPath(); g.ellipse(0, 0, r, r * .52, 0, 0, 7); g.fill(); g.restore(); };
  for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 104 * (.8 + .2 * Math.sin(a * 5 + 1)), k = Math.min(1, i / 1500 * .6 + rnd() * .4); leaf(120 + Math.cos(a) * d, 128 + Math.sin(a) * d, 6 + rnd() * 6, rnd() * 6.283, k); }
  for (let y = 0; y < H; y += 2) for (let x = 448; x < W; x += 3) { const v = 62 + rnd() * 44 | 0; g.fillStyle = `rgb(${v + 16},${v + 6},${v - 6})`; g.fillRect(x, y, 3, 2 + rnd() * 9); }
  for (let i = 0; i < 34; i++) { const x0 = 246 + rnd() * 188, L = 150 + rnd() * 100; let x = x0; for (let y = 2; y < L; y += 5) { x += (rnd() - .5) * 1.6; const k = Math.min(1, .15 + rnd() * .7); leaf(x + (rnd() - .5) * 5, y, 3.6 + rnd() * 2.4, 1.57 + (rnd() - .5) * 1.1, k); } }   // hanging willow strands
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}
// Unit tree: 8 m tall, crown about 5.5 m wide, base at y = 0.
export function treeGeometry(N = 24) {
  const p = [], n = [], u = [], ctr = new T.Vector3(0, 5, 0);
  const S = N < 24 ? 3 : 6; for (let i = 0; i < S; i++) { const a = i / S * 6.283, b = (i + 1) / S * 6.283, q = (t, r, y) => [Math.cos(t) * r, y, -Math.sin(t) * r]; const A = q(a, .24, 0), B = q(b, .24, 0), C = q(b, .12, 4.4), D = q(a, .12, 4.4); for (const [v, s] of [[A, 0], [B, 0], [C, 1], [A, 0], [C, 1], [D, 1]]) { p.push(...v); n.push(v[0] * 4, 0, v[2] * 4); u.push(.89 + .1 * ((v === B || v === C) ? 1 : 0), s); } }
  const big = Math.sqrt(24 / N) * (N < 24 ? .82 : 1); for (let i = 0; i < N; i++) {   // cards spread over an egg-shaped crown
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), c = new T.Vector3(d.x * 1.75, 5.1 + d.y * 2.0, d.z * 1.75), s = (1.25 + rnd() * .5) * big;
    const x = new T.Vector3().crossVectors(d, new T.Vector3(.3, 1, .2)).normalize(), z = new T.Vector3().crossVectors(d, x).applyAxisAngle(x, (rnd() - .5) * 1.3), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, f]) => c.clone().addScaledVector(x, e * s).addScaledVector(z, f * s));
    for (const j of [0, 1, 2, 0, 2, 3]) { const v = k[j], m = v.clone().sub(ctr).setY((v.y - ctr.y) * .9 + 1.1).normalize(); p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); u.push((j === 1 || j === 2) ? .46 : .01, j > 1 ? .98 : .02); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
}
export function treeMaterial() {
  const m = new T.MeshStandardMaterial({ map: atlas(), alphaTest: .42, side: T.DoubleSide, roughness: 1 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vMapUv.x > .88 ? vec3(.42, .39, .35) : vColor;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal + vec3(0.0, 1e-4, 0.0));'); };   // both card sides lit as the crown
  return m;
}
// The other kinds. Each is a list of cards [centre, outward direction, half width, half height, hanging strands?] on a trunk [height, foot radius, top radius].
// All are 8 m tall like the plain one. Which tree is which kind is not on any map: see treeKind().
const ball = (n, rx, ry, cy, s, flat = 0) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [[Math.cos(a) * r * rx, cy + y * ry, Math.sin(a) * r * rx], [Math.cos(a) * r, y + flat, Math.sin(a) * r], s * (.85 + rnd() * .3)]; });
const SHAPES = {
  oak: f => [ball(f ? 10 : 30, 2.5, 1.9, 5.4, f ? 2.3 : 1.45), [4.2, .34, .18]],
  sycamore: f => [ball(f ? 9 : 26, 1.9, 2.3, 5.5, f ? 2.1 : 1.3), [5.2, .26, .12]],
  column: f => [ball(f ? 8 : 24, .85, 2.6, 4.9, f ? 1.5 : .95), [3, .16, .1]],
  cone: f => { const n = f ? 9 : 44; return [Array.from({ length: n }, (_, i) => { const t = (i + .3) / n, a = i * 2.39996, r = 1.75 * (1 - t) ** .85; return [[Math.cos(a) * r, 1 + t * 6.5, Math.sin(a) * r], [Math.cos(a) * .5, 1, Math.sin(a) * .5], (f ? 1.7 : .82) * (1.15 - t * .7)]; }), [6, .18, .05]]; },
  pine: f => { const pads = [[1.5, 3.6, .3], [1.7, 4.5, 2.5], [1.4, 5.2, 4.4], [1.2, 6, 1.3], [.8, 6.7, 3.4], [.1, 7.4, 0]], out = []; for (const [r, y, a] of pads) for (let j = 0; j < (f ? 2 : 7); j++) { const b = j * .898 + a, q = f ? .25 : .75; out.push([[Math.cos(a) * r + Math.cos(b) * q, y + (j % 2) * .18, Math.sin(a) * r + Math.sin(b) * q], [Math.cos(b) * .35, 1, Math.sin(b) * .35], f ? 1.25 : .62]); } return [out, [7, .2, .07]]; },
  maple: f => { const n = f ? 9 : 44; return [Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, a = i * 2.39996, r = 2.7 * Math.sqrt(Math.sin(Math.PI * (.12 + t * .82))); return [[Math.cos(a) * r, 2.7 + t * 4.7, Math.sin(a) * r], [Math.cos(a) * .55, 1, Math.sin(a) * .55], f ? 2 : .95]; }), [4, .17, .08]]; },
  willow: f => { const n = f ? 8 : 34, top = ball(f ? 4 : 12, 1.7, .9, 6.5, f ? 1.8 : .95); return [[...top, ...Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = 1.1 + 1.6 * ((i * .618) % 1), h = 1.3 + 1.3 * ((i * .37) % 1); return [[Math.cos(a) * r, 7.1 - (r - 1.1) ** 2 * .55 - h, Math.sin(a) * r], [Math.cos(a), .15, Math.sin(a)], f ? 1.5 : .62, h, 1]; })], [5.6, .3, .16]]; },
};
export const KINDS = ['round', ...Object.keys(SHAPES)];
export function kindGeometry(kind, far) {
  if (kind === 'round') return treeGeometry(far ? 8 : 24);
  const p = [], n = [], u = [], [cards, [th, r0, r1]] = SHAPES[kind](far), S = far ? 3 : 6, ctr = new T.Vector3(0, 4.8, 0);
  for (let i = 0; i < S; i++) { const a = i / S * 6.283, b = (i + 1) / S * 6.283, q = (t, r, y) => [Math.cos(t) * r, y, -Math.sin(t) * r], A = q(a, r0, 0), B = q(b, r0, 0), C = q(b, r1, th), E = q(a, r1, th); for (const [v, s] of [[A, 0], [B, 0], [C, 1], [A, 0], [C, 1], [E, 1]]) { p.push(...v); n.push(v[0] * 4, 0, v[2] * 4); u.push(.9 + .09 * (v === B || v === C ? 1 : 0), s); } }
  for (const [c0, d0, s, h = s, hang] of cards) {
    const c = new T.Vector3(...c0), d = new T.Vector3(...d0).normalize(), x = new T.Vector3().crossVectors(d, hang ? new T.Vector3(0, 1, 0) : new T.Vector3(.3, 1, .2)).normalize(), z = hang ? new T.Vector3(0, 1, 0) : new T.Vector3().crossVectors(d, x).applyAxisAngle(x, (rnd() - .5) * .9), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, f]) => c.clone().addScaledVector(x, e * s).addScaledVector(z, f * h));
    for (const j of [0, 1, 2, 0, 2, 3]) { const v = k[j], m = v.clone().sub(ctr).setY((v.y - ctr.y) * .9 + 1.1).normalize(), r = j === 1 || j === 2; p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); u.push(hang ? r ? .855 : .475 : r ? .46 : .01, j > 1 ? .98 : .02); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
}
// Which kind stands where: a guess by place and measured height, because no map of St. Louis we use names the species. One street block keeps mostly one kind.
const frac = (x, y) => Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1, pick = (l, h) => { let t = 0; for (const [k, w] of l) if (h < (t += w)) return k; return l[0][0]; };
const STREET = ['round', 'column', 'oak', 'maple', 'sycamore', 'round', 'oak', 'column'];
export function treeKind(x, y, s, { street, river }) {
  const h = frac(y, x + 3);
  if (river) return pick([['sycamore', .55], ['willow', .2], ['oak', .25]], h);
  if (street) { const b = STREET[Math.floor(frac(Math.floor(x / 75), Math.floor(y / 75)) * 8)]; if (h < .8) return s > 1.9 && (b === 'column' || b === 'maple') ? 'oak' : s < .6 && (b === 'oak' || b === 'sycamore') ? 'round' : b; }
  return s < .75 ? pick([['maple', .34], ['round', .36], ['cone', .16], ['column', .14]], h) : s < 1.6 ? pick([['round', .34], ['oak', .2], ['cone', .16], ['maple', .12], ['pine', .1], ['column', .08]], h) : pick([['oak', .46], ['sycamore', .24], ['round', .2], ['pine', .1]], h);
}
// Leaf colour of one tree. tint: a named colour for places where we know what it looks like.
const TINT = { red: [.95, .085, .09], wine: [.42, .1, .1], orange: [1.25, .34, .1], gold: [1.25, .72, .2], lime: [.75, .72, .24], pine: [.2, .31, .19], green: [.3, .36, .15] };
export function treeColor(c, kind, h, tint) {
  if (tint) { const [r, g, b] = TINT[tint], k = .8 + h * .4; return c.setRGB(r * k, g * k * (.85 + ((h * 7.3) % 1) * .3), b * k); }
  if (kind === 'cone' || kind === 'pine') return c.setHSL(.27 + h * .1, .2 + ((h * 3.7) % 1) * .12, .36 + ((h * 7.3) % 1) * .16);
  if (kind === 'maple' && (h * 9.1) % 1 < .22) return treeColor(c, kind, h, 'wine');
  const e = { sycamore: .02, willow: .01, column: .035, oak: -.005 }[kind] || 0; return c.setHSL(.13 + e + h * .1, .16 + ((h * 3.7) % 1) * .22, .46 + ((h * 7.3) % 1) * .26);
}
