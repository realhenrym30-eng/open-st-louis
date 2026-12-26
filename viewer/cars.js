// Car bodies: six made-up models (no real make). A body is a closed outline seen from above, stacked in rows from sill to shoulder, with a bonnet
// and boot on top and a glass cabin over it. x points forward, y up, z to the right; metres.
import * as T from 'three';
import { carKit } from './landmarks/loop.js';

// Surface: colour, roughness, metalness, and whether it takes the car's own paint.
const M = {
  paint: [[1, 1, 1], .26, .3, 1], glass: [[.012, .015, .019], .06, .1, 0], trim: [[.016, .017, .019], .3, .1, 0], plastic: [[.03, .031, .033], .75, 0, 0], tyre: [[.02, .02, .021], .92, 0, 0], well: [[.006, .006, .007], 1, 0, 0],
  alloy: [[.52, .54, .56], .28, .8, 0], dark: [[.05, .052, .056], .4, .6, 0], chrome: [[.7, .71, .73], .14, .95, 0], plate: [[.72, .73, .7], .5, 0, 0], lens: [[.62, .66, .7], .1, .3, 0], red: [[.2, .008, .01], .14, .1, 0] };

// roof: height of the roof's middle line. S: shoulder height. cab: windscreen foot, roof front, roof rear, rear glass foot.
const V = {
  sedan: { L: [-2.4, 2.42], W: .92, wheels: [-1.4, 1.42], R: .335, S: [[-2.4, .86], [-1.7, .97], [0, .95], [1.1, .9], [1.9, .8], [2.42, .66]], cab: [1.12, .28, -.95, -1.86], roof: 1.45, top: .60, pillars: [-.18, -1.2], doors: [.98, -.18, -1.2] },
  hatch: { L: [-2.05, 2.2], W: .9, wheels: [-1.28, 1.34], R: .325, S: [[-2.05, .98], [-1.2, 1], [0, .97], [1, .93], [1.75, .83], [2.2, .68]], cab: [1.16, .3, -1.35, -1.98], roof: 1.5, top: .61, pillars: [-.12, -1.1], doors: [.94, -.12, -1.02] },
  coupe: { L: [-2.28, 2.36], W: .94, wheels: [-1.36, 1.44], R: .35, S: [[-2.28, .9], [-1.6, .98], [-.8, .93], [.6, .86], [1.44, .83], [2, .73], [2.36, .58]], cab: [.92, -.02, -.72, -1.92], roof: 1.31, top: .55, pillars: [-.62], doors: [.8, -.62], wing: 1 },
  suv: { L: [-2.3, 2.36], W: .95, wheels: [-1.36, 1.44], R: .375, S: [[-2.3, 1.06], [-1.2, 1.09], [.8, 1.06], [1.2, 1.04], [1.95, .97], [2.36, .8]], cab: [1.2, .5, -1.72, -2.2], roof: 1.72, top: .66, pillars: [-.08, -1.12], doors: [1, -.08, -1.08], clad: 1, rails: 1 },
  pickup: { L: [-2.72, 2.62], W: .98, wheels: [-1.68, 1.68], R: .4, S: [[-2.72, 1.14], [.9, 1.13], [1.3, 1.12], [2.2, 1.06], [2.62, .9]], cab: [1.28, .62, -.62, -.86], roof: 1.86, top: .68, pillars: [.16], doors: [1.08, .16, -.72], clad: 1, bed: [-2.6, -.98] },
  van: { L: [-2.5, 2.44], W: .97, wheels: [-1.5, 1.5], R: .345, S: [[-2.5, 1.02], [-1, 1.03], [.9, 1], [1.4, .96], [2, .88], [2.44, .72]], cab: [1.62, .55, -1.95, -2.42], roof: 1.75, top: .7, pillars: [.02, -1.2], doors: [1.02, .02, -1.24], rails: 1 } };
export const MODELS = [['sedan', 'hatch', 'coupe'], ['suv', 'pickup', 'van']];
const PICK = [[0, 1, 2, 0, 0, 2, 1, 2, 0, 1, 0, 2], [0, 1, 0, 2, 1, 0, 0, 1, 0, 2, 0, 1]];
export const modelOf = (kind, col) => PICK[kind][col % 12];

const curve = (L, x) => { if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const m = j => { const a = L[Math.max(0, j - 1)], b = L[Math.min(L.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0] || 1); }, a = L[i - 1], b = L[i], h = b[0] - a[0], t = (x - a[0]) / h, u = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * u + h * (t * (1 - t) * (1 - t) * m(i - 1) - t * t * (1 - t) * m(i)); } return L[L.length - 1][1]; };
const mixv = (a, b, t) => a + (b - a) * t;

// Triangles by material; normals are averaged where faces meet at less than about 38 degrees.
class Mesh {
  constructor() { this.t = []; this.g = 0; }
  tri(m, a, b, c) { this.t.push([m, a, b, c, this.g]); }
  quad(m, a, b, c, d) { this.tri(m, a, b, c); this.tri(m, a, c, d); }
  both(m, a, b, c, d) { this.quad(m, a, b, c, d); const f = p => [p[0], p[1], -p[2]]; this.quad(m, f(d), f(c), f(b), f(a)); }
  geo(m, g) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array; this.g++; for (let i = 0; i < p.length; i += 9) this.tri(m, [p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]]); this.g++; }
  build() {
    const at = new Map(), F = [], key = (p, g) => g + '|' + Math.round(p[0] * 2000) + '_' + Math.round(p[1] * 2000) + '_' + Math.round(p[2] * 2000);
    for (const [m, a, b, c, g] of this.t) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n); if (L < 1e-8) continue; const f = { m, P: [a, b, c], g, n, e: n.map(q => q / L) }; F.push(f); for (const p of f.P) { const k = key(p, g); (at.get(k) || at.set(k, []).get(k)).push(f); } }
    const p = [], n = [], c = [], s = []; for (const f of F) for (const q of f.P) { const N = [0, 0, 0]; for (const o of at.get(key(q, f.g))) if (o.e[0] * f.e[0] + o.e[1] * f.e[1] + o.e[2] * f.e[2] > .79) for (let i = 0; i < 3; i++) N[i] += o.n[i]; const L = Math.hypot(...N) || 1, K = M[f.m]; p.push(...q); n.push(N[0] / L, N[1] / L, N[2] / L); c.push(...K[0]); s.push(K[1], K[2], K[3]); }
    return pack(p, n, c, s);
  }
}
function pack(p, n, c, s) { const g = new T.BufferGeometry(); for (const [a, v] of [['position', p], ['normal', n], ['color', c], ['surf', s]]) g.setAttribute(a, new T.Float32BufferAttribute(v, 3)); return g; }

function make(name, fine) {
  const S = V[name], B = new Mesh(), LAMP = new Mesh(), [x0, x1] = S.L, W = S.W, R = S.R, A = R + .055, sill = S.clad ? .3 : .2, sh = x => curve(S.S, x);
  // Outline from the middle of the tail round the right side to the middle of the nose.
  const plan = [], round = (cx, len, dir) => { const n = fine ? 9 : 5, o = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2, q = 2 / 3.1; o.push([cx + dir * len * Math.pow(Math.sin(a), q), W * Math.pow(Math.cos(a), q)]); } return o; };
  const tail = round(x0 + .34, .34, -1).reverse(), nose = round(x1 - .62, .62, 1), xs = new Set(); for (const w of S.wheels) { const n = fine ? 7 : 4; for (let i = 0; i <= n; i++) xs.add(+(w + A * Math.cos(i / n * Math.PI)).toFixed(4)); } for (const x of [...S.doors, x0 + .34, x1 - .62]) xs.add(x);
  const lo = x0 + .34, hi = x1 - .62; plan.push(...tail); for (const x of [...xs].sort((a, b) => a - b)) if (x > lo + .01 && x < hi - .01) plan.push([x, W]); plan.push(...nose);
  const cum = [0]; for (let i = 1; i < plan.length; i++) cum.push(cum[i - 1] + Math.hypot(plan[i][0] - plan[i - 1][0], plan[i][1] - plan[i - 1][1])); const U = cum[cum.length - 1];
  const along = u => { let i = 1; while (i < cum.length - 1 && cum[i] < u) i++; const t = Math.min(1, Math.max(0, (u - cum[i - 1]) / (cum[i] - cum[i - 1] || 1))); return [mixv(plan[i - 1][0], plan[i][0], t), mixv(plan[i - 1][1], plan[i][1], t)]; };
  const out = u => { const a = along(Math.max(0, u - .05)), b = along(Math.min(U, u + .05)), dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return u < .001 ? [-1, 0] : u > U - .001 ? [1, 0] : [-dz / L, dx / L]; };
  const inset = f => curve([[0, .075], [.12, .02], [.35, 0], [.6, .004], [.74, .022], [.92, .05], [1, .1]], f), arch = x => { for (const w of S.wheels) { const d = Math.abs(x - w); if (d < A) return R + Math.sqrt(A * A - d * d); } return 0; };
  const skin = (u, f, off = 0) => { const [x, z] = along(u), n = out(u), end = Math.max(0, (Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + .5) / .5), bot = sill + end * .05, top = sh(x), y = Math.max(bot + (top - bot) * f, Math.min(top - .06, arch(x))), g = (y - bot) / (top - bot), i = inset(Math.min(1, g)) * (1 + end * .8) - off; return [x - n[0] * i, y, Math.max(0, z - n[1] * i)]; };
  const rows = fine ? [0, .06, .14, .3, .5, .68, .72, .84, .93, 1] : [0, .14, .45, .72, .93, 1];
  // Right side has outward normals to +z: order the corners so both sides face out.
  const patch = (K, m, u0, u1, f0, f1, off = .005, nu = 6, nf = 1) => { K.g++; const F0 = typeof f0 === 'function' ? f0 : () => f0, F1 = typeof f1 === 'function' ? f1 : () => f1, q = (i, j) => { const t = i / nu, u = mixv(u0, u1, t); return skin(u, mixv(F0(t), F1(t), j / nf), off); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nf; j++) K.both(m, q(i, j), q(i + 1, j).slice(), q(i + 1, j + 1), q(i, j + 1)); K.g++; };
  for (let i = 0; i < plan.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) { const q = (a, b) => skin(cum[a], rows[b]), low = S.clad ? rows[j + 1] <= .141 : rows[j + 1] <= .061; B.both(low ? 'plastic' : 'paint', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); }
  // Bonnet and boot
  const cols = fine ? [1, .86, .55, .25, 0] : [1, .6, 0], lid = (i, c) => { const p = skin(cum[i], 1), k = 1 - c; return [p[0], p[1] + .05 * (1 - c * c) * Math.min(1, p[2] * 2.2) + (c < .9 && c > .5 ? .008 : 0), p[2] * c + 0 * k]; };
  for (let i = 0; i < plan.length - 1; i++) for (let j = 0; j < cols.length - 1; j++) B.both('paint', lid(i, cols[j]), lid(i + 1, cols[j]), lid(i + 1, cols[j + 1]), lid(i, cols[j + 1]));
  // Cabin
  { B.g++; const [a, b, c, d] = S.cab, H = S.roof, X = []; const steps = (p, q, n) => { for (let i = 0; i < n; i++) X.push(mixv(p, q, i / n)); }; const N = fine ? 7 : 3; steps(d, c, N); steps(c, b, fine ? 8 : 3); steps(b, a, N); X.push(a); for (const p of S.pillars) if (p > c && p < b) X.push(p - .045, p + .045); X.sort((p, q) => p - q);
    const ease = t => 1 - Math.pow(1 - t, S.bed ? 1.15 : 1.55), top = x => { const f = sh(x) + .02; if (x >= b) return mixv(f, H - .035, ease((a - x) / (a - b))); if (x <= c) return mixv(f, H - .05, ease((x - d) / (c - d))); const t = (x - c) / (b - c); return mixv(H - .05, H - .035, t) + .05 * Math.sin(t * Math.PI) ** .8; };
    const wide = x => Math.min(W - .1, skinZ(x) - .02), skinZ = x => { let i = 1; while (i < plan.length - 1 && plan[i][0] < x) i++; const p = plan[i - 1], q = plan[i]; return mixv(p[1], q[1], Math.min(1, Math.max(0, (x - p[0]) / (q[0] - p[0] || 1)))); };
    const sec = x => { const y0 = sh(x) - .01, y1 = top(x), g = Math.max(0, y1 - y0), w0 = wide(x), full = H - y0, w = y => w0 - (w0 - S.top) * Math.pow(Math.min(1, (y - y0) / full), 1.25), e = Math.min(.075, g * .4), s = Math.min(.03, g * .3); return [[y0, w0], [y0 + s, w(y0 + s)], [mixv(y0 + s, y1 - e, .5), w(mixv(y0 + s, y1 - e, .5))], [y1 - e, w(y1 - e)], [y1 - e * .28, w(y1) - .025], [y1 + .004, w(y1) - .1], [y1 + .02, w(y1) * .5], [y1 + .025, 0]].map(([y, z]) => [x, y, Math.max(0, z)]); };
    for (let i = 0; i < X.length - 1; i++) { const p = sec(X[i]), q = sec(X[i + 1]), m = (X[i] + X[i + 1]) / 2, screen = m > b + .02 || m < c - .02, open = top(m) - sh(m); for (let j = 0; j < 7; j++) { let mat = 'paint'; if (j === 1 || j === 2) mat = open < .13 ? 'trim' : S.pillars.some(z => Math.abs(z - m) < .046) ? 'trim' : 'glass'; else if (j === 0) mat = 'trim'; else if (j >= 5 && screen) mat = 'glass'; B.both(mat, p[j], q[j], q[j + 1], p[j + 1]); } }
    B.g++; if (S.rails && fine) for (const z of [1]) { const n = 8; for (let i = 0; i < n; i++) { const e = t => { const x = mixv(c + .1, b - .1, t); return [x, top(x) + .05, S.top - .04]; }, p = e(i / n), q = e((i + 1) / n), w = .018; B.both('dark', [p[0], p[1], p[2] + w * z], [q[0], q[1], q[2] + w], [q[0], q[1] + .02, q[2]], [p[0], p[1] + .02, p[2]]); B.both('dark', [p[0], p[1] + .02, p[2]], [q[0], q[1] + .02, q[2]], [q[0], q[1], q[2] - w], [p[0], p[1], p[2] - w]); } }
    // Mirrors
    const mx = b + (a - b) * .5, mz = W - .06, my = sh(mx) + .07; for (const s of [-1, 1]) { const g = new T.SphereGeometry(1, fine ? 10 : 5, fine ? 6 : 4).scale(.075, .07, .125).translate(mx, my, s * (mz + .1)); B.geo('paint', g); } }
  // Under the car, and the hollow of each wheel arch
  B.g++; B.both('well', [x0 + .3, sill + .02, 0], [x1 - .3, sill + .02, 0], [x1 - .3, sill + .02, W - .1], [x0 + .3, sill + .02, W - .1]); B.both('well', [x0 + .3, sill + .02, W - .1], [x1 - .3, sill + .02, W - .1], [x1 - .3, sill + .02, 0], [x0 + .3, sill + .02, 0]);
  for (const w of S.wheels) { const n = fine ? 12 : 6, e = i => { const t = i / n * Math.PI; return [w + A * Math.cos(t), R + A * Math.sin(t)]; }; for (let i = 0; i < n; i++) { const [a, b] = [e(i), e(i + 1)], z = W - .012, y = W - .32; B.both('well', [a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], y], [a[0], a[1], y]); B.both('well', [a[0], a[1], y], [b[0], b[1], y], [w, R, y], [w, R, y]); if (fine && S.clad) { const k = 1.12, c = p => [w + (p[0] - w) * k, R + (p[1] - R) * k, W + .006]; B.both('plastic', [a[0], a[1], W + .006], c(a), c(b), [b[0], b[1], W + .006]); } } }
  // Wheels
  for (const w of S.wheels) for (const s of [-1, 1]) { const zo = W - .015, seg = fine ? 24 : 10, prof = fine ? [[R * .66, zo - .015], [R * .72, zo], [R * .93, zo], [R, zo - .035], [R, zo - .2], [R * .6, zo - .23]] : [[R * .66, zo], [R, zo - .02], [R, zo - .2]]; const pt = (r, z, a) => [w + r * Math.cos(a), R + r * Math.sin(a), s * z]; B.g++;
    const ring = (m, L, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < L.length - 1; j++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, q = [pt(L[j][0], L[j][1], a), pt(L[j][0], L[j][1], b), pt(L[j + 1][0], L[j + 1][1], b), pt(L[j + 1][0], L[j + 1][1], a)]; s > 0 ? B.quad(m, ...q.reverse()) : B.quad(m, ...q); } B.g++; };
    ring('tyre', prof, seg); if (!fine) { ring('alloy', [[0, zo - .02], [R * .66, zo - .01]], 10); continue; }
    ring('dark', [[0, zo - .085], [R * .62, zo - .075]], 18); ring('alloy', [[R * .575, zo - .03], [R * .6, zo - .008], [R * .665, zo - .012]], seg); ring('alloy', [[0, zo - .018], [R * .13, zo - .02], [R * .17, zo - .05]], 12);
    const N = name === 'coupe' ? 5 : name === 'pickup' ? 6 : 5; for (let i = 0; i < N; i++) for (const o of name === 'pickup' ? [0] : [-.17, .17]) { const a = i / N * 6.28319 + .3, h = name === 'pickup' ? .16 : .075, c = (r, d, z) => { const t = a + o * (r < R * .3 ? .6 : 1) + d * (r < R * .3 ? 1.7 : 1); return pt(r, z, t); }, q = [c(R * .12, -h, zo - .028), c(R * .6, -h, zo - .02), c(R * .6, h, zo - .02), c(R * .12, h, zo - .028)], e = [c(R * .12, -h, zo - .07), c(R * .6, -h, zo - .07), c(R * .6, h, zo - .07), c(R * .12, h, zo - .07)]; const f = (m, ...v) => s > 0 ? B.quad(m, ...v) : B.quad(m, ...v.reverse()); f('alloy', ...q); f('dark', e[0], e[1], q[1], q[0]); f('dark', q[3], q[2], e[2], e[3]); } }
  // Lights, grille, plates, doors
  const uAt = x => { let i = 1; while (i < plan.length - 1 && plan[i][0] < x) i++; return mixv(cum[i - 1], cum[i], (x - plan[i - 1][0]) / (plan[i][0] - plan[i - 1][0] || 1)); }, big = name === 'pickup' || name === 'suv', n = fine ? 8 : 3;
  patch(B, 'trim', U - 1.16, U - .5, t => .64 + .05 * (1 - t), t => .9 - .04 * t, .004, n); patch(LAMP, 'lens', U - 1.05, U - .56, t => .72 + .04 * (1 - t), t => .84 - .02 * t, .011, n);
  patch(B, big ? 'dark' : 'trim', U - .47, U, big ? .42 : .5, big ? .86 : .74, .004, n); patch(B, 'plastic', U - .72, U, .06, big ? .3 : .34, .006, n); if (fine) { for (let i = 0; i < (big ? 4 : 3); i++) { const f = (big ? .48 : .54) + i * (big ? .1 : .065); patch(B, big ? 'chrome' : 'dark', U - .45, U, f, f + .022, .012, 5); } patch(B, 'plate', U - .16, U, .33, .43, .02, 2); patch(B, 'dark', U - .95, U - .8, .16, .27, .01, 3); }
  patch(B, 'trim', .42, .98, .66, .88, .004, n); patch(LAMP, 'red', .46, .95, t => .7, t => .84 + .02 * t, .011, n); if (name !== 'pickup') patch(LAMP, 'red', 0, .4, .77, .79, .01, 3); patch(B, 'plastic', 0, .8, .06, .24, .006, n); patch(B, 'plate', 0, .16, .46, .58, .012, 2); if (fine) { for (const u of [.42]) patch(B, 'chrome', u, u + .13, .1, .17, .014, 2);
    for (const x of S.doors) patch(B, 'well', uAt(x) - .006, uAt(x) + .006, .1, .985, .0025, 1, 6); for (let i = 0; i < S.doors.length - 1; i++) { const x = S.doors[i + 1] + .1; patch(B, 'trim', uAt(x), uAt(x + .19), .765, .81, .022, 2); }
    patch(B, S.clad ? 'plastic' : 'trim', uAt(S.wheels[0] + A + .04), uAt(S.wheels[1] - A - .04), .0, .09, .012, 6);
    // Bonnet edge
    B.g++; const h0 = S.cab[0] + .05; for (let i = 0; i < 10; i++) { const p = t => { const x = mixv(h0, x1 - .42, t); return [x, sh(x) + .034, W * mixv(.8, .7, t)]; }, a = p(i / 10), b = p((i + 1) / 10); B.both('well', [a[0], a[1], a[2] + .005], [b[0], b[1], b[2] + .005], [b[0], b[1], b[2] - .005], [a[0], a[1], a[2] - .005]); } }
  if (S.bed) { B.g++; const [a, b] = S.bed, y = sh(a) + .058, z = W - .2; B.both('plastic', [a, y, z], [b, y, z], [b, y, 0], [a, y, 0]); }
  if (S.wing) { B.g++; const y = sh(x0 + .15) + .1; for (const [p, q] of [[[x0 + .02, y + .03], [x0 + .3, y - .02]]]) { B.both('paint', [p[0], p[1], .72], [q[0], q[1], .74], [q[0], q[1], 0], [p[0], p[1], 0]); B.both('trim', [p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1] - .05, .0], [p[0], p[1] - .03, 0]); B.both('paint', [p[0], p[1] - .035, .72], [p[0], p[1], .72], [p[0], p[1], 0], [p[0], p[1] - .035, 0]); } }
  return [B.build(), LAMP.build()];
}

// Buses keep the shapes of the Loop's kit.
function bus(kind) {
  const TINT = { carwindow: M.glass, tyre: M.tyre, aluminium: M.alloy, white: M.plate, headlamp: M.lens, taillamp: M.red }, k = carKit(kind), D = [0, 1].map(() => ({ p: [], n: [], c: [], s: [] }));
  for (const [m, b] of Object.entries(k.b)) { const o = D[/lamp$/.test(m) ? 1 : 0], own = /^paint_/.test(m) && new T.Color('#' + m.slice(6)), K = TINT[m] || M.plastic, c = own ? [own.r, own.g, own.b] : K[0], s = own ? [.35, .1, 0] : [K[1], K[2], 0]; for (const v of b.p) o.p.push(v); for (const v of b.n) o.n.push(v); for (let i = 0; i < b.p.length / 3; i++) { o.c.push(...c); o.s.push(...s); } }
  return D.map(o => pack(o.p, o.n, o.c, o.s));
}
// [body, lamps] of a model; far: the simple version for cars you can't see well.
const made = new Map(); export function carGeometry(kind, model = 0, far = false) { const id = kind + '_' + model + '_' + far; if (!made.has(id)) { const g = kind > 1 ? bus(kind) : make(MODELS[kind][model], !far); const c = g[1].attributes.color; for (let i = 0; i < c.count; i++) { const r = kind > 1 ? c.getX(i) > c.getY(i) * 4 : c.getX(i) > c.getZ(i) * 4; c.setXYZ(i, 1, r ? .03 : .93, r ? .02 : .82); } made.set(id, g); } return made.get(id); }

// Paint, glass, rubber and metal in one material; only painted parts take the car's colour. A negative colour means burnt out.
export const carMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .2 });
carMaterial.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 surf; varying vec2 vSurf;\n' + s.vertexShader.replace('#include <color_vertex>', `vColor = color; vSurf = surf.xy;
    #ifdef USE_INSTANCING_COLOR
      if (instanceColor.r < 0.0) { vColor = vec3(0.022, 0.019, 0.018); vSurf = vec2(0.95, 0.0); } else vColor *= mix(vec3(1.0), instanceColor, surf.z);
    #endif`);
  s.fragmentShader = 'varying vec2 vSurf;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;');
};
