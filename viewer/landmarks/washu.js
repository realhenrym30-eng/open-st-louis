// Washington University: collegiate Gothic in rose-brown granite and pale limestone, around the Brookings quad.
// Axes: u east, v north, turned with the buildings. Heights are above the quad's lawn (y = 0), read from the 2017 lidar.
import * as T from 'three';
import { Kit, P, D, offset, ccw, tidy, rect, face, poster } from './parts.js';
const G = 'washugranite', S = 'washustone', R = 'washuslate', DEEP = -6;

// A flat plate with shapes cut out of it, standing on a wall. x runs along the wall, out is how thick it is.
export function plate(s, m, pts, holes, out, z = 0) {
  const path = (q, L) => { L.forEach((p, i) => p.length === 2 ? (i ? q.lineTo(...p) : q.moveTo(...p)) : q.quadraticCurveTo(...p)); return q; }, a = path(new T.Shape(), pts); a.holes = holes.map(h => path(new T.Path(), h));
  const g = new T.ExtrudeGeometry(a, { depth: out, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, z); const t = g.attributes.uv.array; for (let i = 0; i < t.length; i++) t[i] /= 3; s.geo(m, g);
}
// Openings, drawn from the bottom left corner round to the bottom right.
export const tudor = (x, w, y0, sp, h) => [[x - w / 2, y0], [x - w / 2, sp], [x - w / 2 + .1, h - .25, x, h], [x + w / 2 - .1, h - .25, x + w / 2, sp], [x + w / 2, y0]];
export const round = (x, w, y0, sp) => [[x - w / 2, y0], [x - w / 2, sp], ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI - (i + 1) / 12 * Math.PI; return [x + Math.cos(a) * w / 2, sp + Math.sin(a) * w / 2]; }), [x + w / 2, sp], [x + w / 2, y0]];

// Grouped window: stone mullions and transoms, toothed stone jambs, sill and drip mould.
export function win(k, u, v, y, w, h, dir, { lights = Math.max(1, Math.round(w / .72)), bars = 2, teeth = true } = {}) {
  k.window(u, v, y, w, h, dir, { frame: S, t: .2, mull: lights, bars, depth: .1 });
  const a = dir * D, at = (s, o) => [u - Math.sin(a) * s + Math.cos(a) * o, v + Math.cos(a) * s + Math.sin(a) * o], o = { deg: dir + 90 };
  k.box(S, ...at(0, .06), y - .34, y - .16, w + .7, .3, o); k.box(S, ...at(0, .06), y + h + .16, y + h + .34, w + .7, .26, o);
  if (teeth) for (const e of [-1, 1]) for (let q = 0, z = y + .1; z < y + h - .2; q++, z += .62) k.box(S, ...at(e * (w / 2 + .32), .01), z, z + .34, .34, .1, o);
}
// Battlements along a line of points. gap: spacing of the raised blocks.
export function battle(k, pts, y, { m = G, cap = S, h = .8, gap = 1.9, w = .42, low = .5 } = {}) {
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .6) continue; const deg = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, n = Math.max(1, Math.round(L / gap)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    k.box(m, ...at(.5), y, y + low, L, w, { deg }); k.box(cap, ...at(.5), y + low, y + low + .1, L, w + .1, { deg });
    for (let j = 0; j < n; j++) { const q = at((j + .5) / n); k.box(m, ...q, y + low, y + low + h, L / n * .56, w, { deg }); k.box(cap, ...q, y + low + h, y + low + h + .12, L / n * .56 + .1, w + .12, { deg }); } }
}
export function chimney(k, u, v, y0, y1, w = 1.9, d = 1.1) { k.box(G, u, v, y0, y1, w, d); k.box(S, u, v, y1 - .75, y1 - .55, w + .18, d + .18); k.box(S, u, v, y1, y1 + .24, w + .3, d + .3); for (const e of [-.28, .28]) k.cyl('redclay', u + (w > d ? e * w : 0), v + (w > d ? 0 : e * d), y1 + .24, y1 + .7, .2, .17, 8); }
export function pipe(k, u, v, y, dir) { const c = Math.cos(dir * D) * .1, s = Math.sin(dir * D) * .1; k.bar('darkmetal', [u + c, v + s, 0], [u + c, v + s, y], .06, 5); k.box('darkmetal', u + c, v + s, y - .3, y, .3, .24, { deg: dir + 90 }); }
// A long range of rooms on its mapped outline: granite walls, stone bands, two rows of grouped windows.
function range(k, ring, { eave, floor = 4.5, rows = [[1.5, 1.9], [5.2, 2.1]], bay = 4.3, skip, w = [2.2, 2.9, 1.5], pipes = true, parapet = false, base = .9, min = 3.4 } = {}) {
  ring = tidy(ccw(ring), .12); k.prism(G, ring, DEEP, eave, { cap: 'roofing' });
  const band = (y, h, o) => k.prism(S, offset(ring, o), y, y + h, { bottom: true, holes: [offset(ring, -.15)] });
  band(base - .2, .2, .14); band(floor, .24, .1); band(eave - .3, .3, .16);
  if (parapet) battle(k, [...offset(ring, -.22), offset(ring, -.22)[0]], eave, { m: S });
  let c = 0; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / D - 90; if (L < min || skip?.(a, b, dir, L)) return; const n = Math.max(1, Math.round(L / bay));
    k.along(...a, ...b, n, (u, v, d) => { const q = Math.min(L / n - 1.1, w[c++ % w.length]); for (const [y, h] of rows) win(k, u, v, y, q, h, d); });
    if (pipes && n > 3) for (let j = 3; j < n; j += 4) pipe(k, a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, eave, dir); });
}
const roof = (k, u0, u1, v0, v1, eave, ridge, axis) => k.gable(R, G, u0, u1, v0, v1, eave, ridge, axis, .15);
// Raised gable end with a stone coping, on the wall that faces dir. w: width of the wall.
export function gableEnd(k, u, v, dir, w, eave, ridge) { face(k, u, v, 0, dir, s => { plate(s, G, [[-w / 2, eave - .1], [w / 2, eave - .1], [w / 2, eave + .3], [0, ridge + .45], [-w / 2, eave + .3]], [], .5, -.35); for (const e of [-1, 1]) { const L = Math.hypot(w / 2, ridge - eave); const g = new T.BoxGeometry(L + .2, .2, .7); g.rotateZ(-e * Math.atan2(ridge + .15 - eave, w / 2)); g.translate(e * w / 4, (eave + ridge) / 2 + .45, -.1); s.geo(S, g); } }); }

// ---------- Brookings Hall ----------
function brookings(k, ring) {
  const eave = 9.4, ridge = 13.1, top = 17.4, gate = -.3;
  // Wings and cross wings, without the middle block and its towers.
  const N = [[-7.2, 8], [8.15, 8], [8.15, 40], [14.9, 40], [14.9, 49], [-21.2, 49], [-21.2, 39.7], [-7.2, 39.7]], Z = [[-7.3, -8.6], [-7.3, -40.2], [-21.2, -40.2], [-21.2, -49.8], [14.8, -49.8], [14.8, -40.2], [8.1, -40.2], [8.1, -8.6]];
  const hidden = (a, b) => Math.abs(a[1] - b[1]) < .1 && Math.abs(a[1]) < 9; for (const r of [N, Z]) range(k, r, { eave, skip: hidden });
  roof(k, -7.2, 8.1, 8, 44.5, eave, ridge, 'v'); roof(k, -7.3, 8.1, -45, -8.5, eave, ridge, 'v'); roof(k, -21.2, 14.9, 39.8, 49, eave, 12, 'u'); roof(k, -21.2, 14.8, -49.8, -40.2, eave, 12, 'u');
  for (const [u, v, d] of [[14.9, 44.4, 0], [14.8, -45, 0], [-21.2, 44.4, 180], [-21.2, -45, 180]]) gableEnd(k, u, v, d, 9.3, eave, 12);
  // Shallow bays and end turrets that the outline shows on the quad side.
  for (const [v, w] of [[33, 3.8], [-33.6, 3.8]]) { k.prism(G, rect(-8.05, -7, v - w / 2, v + w / 2), DEEP, eave + .2, {}); for (const [y, h] of [[1.5, 1.9], [5.2, 2.1]]) win(k, -8.05, v, y, 2.4, h, 180); battle(k, [[-7.9, v - w / 2], [-7.9, v + w / 2]], eave + .2, { m: S, h: .5, low: .3, gap: 1.2 }); }
  for (const v of [18, 26.5, 37, -17, -25.5, -37]) chimney(k, 3.4, v, 10, 15.4, 1.1, 2.1); for (const v of [44.4, -45]) chimney(k, -14, v, 10.5, 14.6);
  // Middle block with the passage through it.
  const u0 = -7.9, u1 = 8.75, pw = 4.5; k.prism(G, rect(u0, u1, -8.6, gate - pw / 2 - .2), DEEP, 6.5); k.prism(G, rect(u0, u1, gate + pw / 2 + .2, 8.4), DEEP, 6.5); k.box(G, (u0 + u1) / 2, 0, 6.5, top, u1 - u0, 17, { cap: 'roofing' }); k.box(S, .4, gate, 5.35, 6.5, u1 - u0 - .1, pw + .6); k.box('washubrick', .4, gate, -.4, .06, u1 - u0 + 1, pw + .4);
  for (const u of [-4.5, -.5, 3.5]) face(k, u, gate, 0, 180, s => plate(s, S, [[-2.6, 5.5], ...[[-2.6, 0], [-2.05, 0]], ...tudor(0, 4.1, 0, 3, 5.05).slice(1, -1), [2.05, 0], [2.6, 0], [2.6, 5.5]], [], .35));
  for (const [u, dir] of [[u0, 180], [u1, 0]]) face(k, u, gate, 0, dir, s => {
    const west = dir === 180, F = 3.95;
    plate(s, S, [[-3.45, 7.5], [-3.45, 0], ...tudor(0, pw, 0, 3, 5.2), [3.45, 0], [3.45, 7.5]], [], .26);
    for (const [q, d] of [[.32, .2], [.66, .1]]) { const i = tudor(0, pw + q * 2 - .3, 0, 3, 5.2 + q - .15), o = tudor(0, pw + q * 2, 0, 3, 5.2 + q); plate(s, S, [...o, ...[[(pw + q * 2 - .3) / 2, 0]], [(pw + q * 2 - .3) / 2, 3], [(pw + q * 2 - .3) / 2 - .1, 5.2 + q - .4, 0, 5.2 + q - .15], [-(pw + q * 2 - .3) / 2 + .1, 5.2 + q - .4, -(pw + q * 2 - .3) / 2, 3], [-(pw + q * 2 - .3) / 2, 0]], [], d, .26); void i; }
    // Panelled band over the arch: plain shields of our own, not the real carving.
    s.box(S, 0, -.15, 5.95, 6.15, 7.4, .5); s.box(S, 0, -.15, 7.45, 7.7, 8, .6); for (let i = -4; i <= 4; i++) { s.box(S, i * .78, -.3, 6.3, 7.3, .1, .14); if (i < 4) s.frustum(S, i * .78 + .39, -.3, 6.5, 7.15, [.1, .1], [.46, .12]); } s.box(S, 0, -.38, 6.25, 7.4, .95, .24);
    for (const x of [-1.85, 1.85]) { win(s, x, 0, 8.35, 2.5, 4.5, -90, { lights: 4, bars: 4 }); }
    s.box(S, 0, -.06, 13.45, 13.65, 7.9, .3); s.box(S, 0, -.08, 15.55, 15.8, 7.9, .36);
    if (west) { plate(s, S, [[-1.05, 13.65], [1.05, 13.65], [1.05, 15.55], [-1.05, 15.55]], [], .16); s.window(0, -.17, 13.82, 1.56, 1.56, -90, { round: true, glass: 'white', frame: S, t: .16, depth: .16 }); s.bar('black', [0, -.26, 14.6], [0, -.26, 15.2], .035); s.bar('black', [0, -.26, 14.6], [.4, -.26, 14.75], .045); for (let i = 0; i < 12; i++) { const a = i * 30 * D; s.bar('black', [Math.cos(a) * .58, -.22, 14.6 + Math.sin(a) * .58], [Math.cos(a) * .7, -.22, 14.6 + Math.sin(a) * .7], .025, 4); } }
    battle(s, [[-F, .1], [F, .1]], top - .5, { h: .75, gap: 1.35, low: .5 });
  });
  for (const v of [-8.4, 8.3]) battle(k, [[-5, v], [6, v]], top - .5, { h: .75, gap: 1.6 });
  for (const [u, v, flag] of [[-7.25, 6.05], [-7.25, -6.65], [8.1, 6.1, 'plain'], [8.1, -6.7, 'us']]) tower(k, u, v, 2.44, 24.5, flag);
  // Broad steps down towards Forest Park.
}
export function tower(k, u, v, r, h, flag) {
  const oct = (q, y0, y1, m, o = {}) => k.prism(m, k.poly(u, v, q, 8, 22.5), y0, y1, { bottom: true, ...o }), crown = h - 2.9;
  oct(r, DEEP, crown, G); oct(r + .14, 0, .9, S); for (const y of [4.5, 9.2, 13.45, 17.6]) oct(r + .13, y, y + .26, S);
  for (let i = 0; i < 8; i++) { const a = (22.5 + i * 45) * D; for (let y = 1, q = 0; y < crown - .5; y += .56, q++) { const w = q % 2 ? .62 : .36; k.box(S, u + Math.cos(a) * (r - .13), v + Math.sin(a) * (r - .13), y, y + .4, .36, w, { deg: a / D }); } }
  // Slit windows, stepping round the stair.
  for (let i = 0; i < 8; i += 2) { const a = i * 45, q = r * Math.cos(22.5 * D); for (const y of [2.1, 6.3, 11, 15.2, 19]) if ((i / 2 + Math.round(y)) % 3 || y > 18) k.window(u + Math.cos(a * D) * q, v + Math.sin(a * D) * q, y, .5, 1.35, a, { frame: S, t: .24, bars: 1, depth: .1 }); }
  oct(r + .12, crown - .1, crown + .2, S); oct(r + .26, crown + .2, crown + .5, S); oct(r + .1, crown + .5, h - .9, S, { cap: 'roofing' });
  for (let i = 0; i < 16; i++) { const a = i * 22.5, q = i % 2 ? r + .02 : (r + .02) * Math.cos(22.5 * D); if (i % 2) k.box(S, u + Math.cos(a * D) * (q - .1), v + Math.sin(a * D) * (q - .1), h - .9, h, .34, .95, { deg: a }); }
  if (flag) { k.bar('aluminium', [u, v, h - 1], [u, v, h + 7.5], .06, 6); poster(k, u - .95, v, h + 6.2, 1.8, 1.1, -90, (g, W, H) => { if (flag === 'us') { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2eee6' : '#a83238'; g.fillRect(0, i * H / 13, W, H / 13 + 1); } g.fillStyle = '#2c3a63'; g.fillRect(W * .6, 0, W * .4, H * 7 / 13); } else { g.fillStyle = '#f2eee6'; g.fillRect(0, 0, W, H); g.fillStyle = '#9c2b35'; g.fillRect(0, H * .3, W, H * .4); } }); }
}

// ---------- Ridgley Hall: arcade below, tall paired windows above ----------
function ridgley(k) {
  const u0 = -103.4, u1 = -89.8, v0 = -33, v1 = 32.6, mid = -.35, fl = 5.5, eave = 10.4;
  k.prism(G, rect(u0, u1 - 3.4, v0, v1), DEEP, fl); k.prism(G, rect(u0, u1, v0, v1), fl, eave, { cap: 'roofing', bottom: true }); k.box(S, u1 - 1.7, (v0 + v1) / 2, DEEP, .05, 3.4, v1 - v0); k.box(S, u1 - 1.7, (v0 + v1) / 2, 5.1, fl + .02, 3.4, v1 - v0);
  const side = (a, b) => face(k, u1, (a + b) / 2, 0, 0, s => { const L = b - a, n = Math.round(L / 3.72), p = L / n, w = p - 1.05, sp = 2.95, pts = [[-L / 2, 5.4], [-L / 2, 0]]; for (let i = 0; i < n; i++) pts.push(...round(-L / 2 + p * (i + .5), w, 0, sp)); pts.push([L / 2, 0], [L / 2, 5.4]); plate(s, S, pts, [], .55, -.5);
    for (let i = 0; i <= n; i++) { const x = -L / 2 + p * i, q = Math.min(L / 2 - .3, Math.max(-L / 2 + .3, x)); s.box(S, q, .24, sp - .16, sp + .06, 1.2, .8); s.box(S, q, .24, 0, .35, 1.2, .8); if (i && i < n) s.window(x, -.05, 4.05, .5, .5, -90, { round: true, glass: S, frame: S, t: .13, depth: .1 }); }
    for (let i = 0; i < n; i++) { const x = -L / 2 + p * (i + .5); s.window(x, 3.38, .9, 1.7, 2.7, -90, { frame: S, mull: 2, bars: 2, t: .2 }); win(s, x, 0, 6.5, 1.75, 3.05, -90, { lights: 2, bars: 2 }); }
    s.box(S, 0, -.1, 5.35, 5.65, L, .45); s.box(S, 0, -.1, 10.05, 10.35, L, .4); battle(s, [[-L / 2, .15], [L / 2, .15]], 10.35, { m: S, h: .6, low: .75, gap: 2.4 }); });
  side(v0 + .9, mid - 2.85); side(mid + 2.85, v1 - .9);
  // Middle bay: paired columns on both floors and a curved pediment.
  face(k, u1, mid, 0, 0, s => { const W = 5.7, H = 11.9; plate(s, S, [[-W / 2, 5.4], [-W / 2, 0], ...round(0, 2.8, 0, 2.95), [W / 2, 0], [W / 2, 5.4]], [], .9, -.4); s.box(S, 0, -.2, 5.4, 6.4, W + .3, 1.2); s.box(S, 0, -.02, 6.4, H, W, .8); win(s, 0, -.42, 6.9, 2.5, 3.3, -90, { lights: 4, bars: 2, teeth: false });
    for (const e of [-1, 1]) for (const q of [1.75, 2.4]) { s.column(S, e * q, -.78, 0, 5.4, .2, { seg: 8 }); s.column(S, e * q, -.7, 6.9, H - 1, .17, { seg: 8 }); } for (const e of [-1, 1]) s.box(S, e * 2.08, -.7, 6.2, 6.9, 1.25, .5);
    s.box(S, 0, -.45, H - 1, H, W + .1, .9); s.box(S, 0, -.5, H, H + .28, W + .7, 1.2); for (let i = -2; i <= 2; i++) s.frustum(S, i * .62, -.93, H - .85, H - .2, [.1, .1], [.42, .12]);
    const arc = r => Array.from({ length: 13 }, (_, i) => { const a = Math.PI - i / 12 * Math.PI; return [Math.cos(a) * r, H + .28 + Math.sin(a) * r * .72]; }); plate(s, S, [...arc(2.75)], [], .75, 0); plate(s, S, [...arc(3.1), ...arc(2.72).reverse()], [], 1.05, 0); s.sphere(S, 0, -.78, H + 1.1, .55, { scale: [1, 1.25, .35] }); });
  k.along(u0, v1, u0, v0, 14, (u, v, d) => { win(k, u, v, 1.4, 2, 2.2, d, { lights: 3 }); win(k, u, v, 6.5, 2, 2.7, d, { lights: 3 }); }); k.box(S, u0, (v0 + v1) / 2, 5.3, 5.55, .3, v1 - v0); k.box(S, u0, (v0 + v1) / 2, eave - .3, eave, .4, v1 - v0);
  roof(k, u0, u1 - .5, v0, v1, eave, 13.8, 'v');
  for (const [u, v] of [[-89.4, 33.4], [-89.4, -33.5], [-103.7, 33.4], [-103.7, -33.6]]) { k.prism(S, k.poly(u, v, 1, 8, 22.5), DEEP, 11.9); for (const y of [5.3, 10.2, 11.7]) k.prism(S, k.poly(u, v, 1.16, 8, 22.5), y, y + .25, { bottom: true }); k.lathe(S, u, v, [[1.02, 11.95], [.7, 12.6], [.16, 13.2], [.05, 13.9]], 8, { smooth: false }); }
}

// ---------- the lawn, paths, lamps and benches ----------
const PATHS = [   // OpenStreetMap footways of the quad, in local metres
  [[-10003, 2379], [-10007, 2343], [-10012, 2307]], [[-10007, 2343], [-9932, 2333], [-9928, 2333]], [[-10007, 2343], [-10003, 2347], [-9966, 2360], [-9942, 2369], [-9939, 2371], [-9932, 2371]], [[-9932, 2333], [-9934, 2338], [-9966, 2360], [-9990, 2378]],
  [[-9939, 2371], [-9934, 2338]], [[-10007, 2343], [-10003, 2339], [-9971, 2317], [-9951, 2303], [-9947, 2299]], [[-9932, 2333], [-9936, 2331], [-9971, 2317], [-9995, 2309], [-9999, 2306]], [[-10003, 2339], [-9999, 2306]], [[-9936, 2331], [-9947, 2302], [-9947, 2299]],
  [[-10003, 2347], [-9990, 2378]], [[-9990, 2378], [-9939, 2371], [-9932, 2371], [-9927, 2370], [-9932, 2333], [-9937, 2298]], [[-10012, 2307], [-9999, 2306], [-9947, 2299], [-9941, 2299], [-9937, 2298]], [[-9911, 2331], [-9900, 2330]]];
function quad(k, loc) {
  const g = (m, a, b, c, d, y) => k.part(() => k.quad(m, P(...a, y), P(...b, y), P(...c, y), P(...d, y)));
  for (let u = -89; u < -9.5; u += 3.96) for (let v = -39; v < 38.5; v += 3.9) g('washulawn', [u, v], [u + 3.96, v], [u + 3.96, v + 3.9], [u, v + 3.9], .07);
  PATHS.forEach((p, n) => { const L = p.map(q => loc(...q)), w = n === 1 || n === 12 ? 2.1 : 1.25; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / d, y = (b[1] - a[1]) / d, m = Math.ceil(d / 3); for (let j = 0; j < m; j++) { const s = (j ? j / m * d : -.5), e = (j + 1 < m ? (j + 1) / m * d : d + .5), q = (t, o) => [a[0] + x * t - y * o, a[1] + y * t + x * o]; g('washubrick', q(s, -w), q(e, -w), q(e, w), q(s, w), .13 + n * .004); } } });
  const lamp = (u, v) => k.at(u, v, () => { k.cyl(S, u, v, 0, .2, .3, .26, 8); k.cyl('paint_84665a', u, v, .2, 3.3, .09, .065, 8); k.cyl('paint_84665a', u, v, .2, .8, .15, .1, 8); k.bar('paint_84665a', [u, v - .38, 3.35], [u, v + .38, 3.35], .045, 5); for (const e of [-.38, .38]) { k.cyl('darkmetal', u, v + e, 3.35, 3.5, .09, .13, 8); k.sphere('lampglass', u, v + e, 3.74, .25, { seg: 12, rows: 8, scale: [1, 1.15, 1] }); } });
  for (const [u, v] of [[-12.5, 3.6], [-12.5, -5], [-34, 3.8], [-34, -4.4], [-60, 3.8], [-60, -4.4], [-85.5, 14], [-85.5, -14], [-12.5, 24], [-12.5, -24], [-46, 34.5], [-46, -34.5]]) lamp(u, v);
  for (const [u, v, d] of [[-13.4, 14, 0], [-13.4, 29, 0], [-13.4, -15, 0], [-13.4, -29, 0], [-28, 37, 90], [-62, 37, 90], [-28, -37.5, 90], [-62, -37.5, 90]]) k.at(u, v, () => { k.box(S, u, v, .42, .55, .55, 1.9, { deg: d }); for (const e of [-.65, .65]) k.box(S, u - Math.sin(d * D) * e, v + Math.cos(d * D) * e, 0, .42, .42, .2, { deg: d }); });
}

export function brookingsQuad({ all }) {
  const k = new Kit(), [, cup, dun, jan, bus, hol] = all, A = [-9920, 2333], c = Math.cos(-7.08 * D), s = Math.sin(-7.08 * D), loc = (x, y) => [(x - A[0]) * c + (y - A[1]) * s, -(x - A[0]) * s + (y - A[1]) * c]; k.big = true;
  k.at(-35, 0, () => {
    brookings(k); ridgley(k);
    // Cupples I, north side.
    if (cup) { const top = 9.4; range(k, [[-26.9, 56.6], [-22.5, 54.2], [-15.4, 54], [-15.4, 61.9], [-15.1, 72.3], [-77.5, 72.3], [-77.5, 54.2], [-71, 54.2], [-70.9, 56.6]], { eave: top }); range(k, rect(-15.1, -8.8, 62, 72.2), { eave: 7.1, parapet: true, rows: [[1.3, 1.8], [4.7, 1.5]] }); range(k, rect(-89, -77.6, 62, 72.2), { eave: 7.1, parapet: true, rows: [[1.3, 1.8], [4.7, 1.5]] }); range(k, rect(-23.4, -15.1, 72.3, 86.6), { eave: 5.2, parapet: true, floor: 3.4, rows: [[1.2, 1.8]] }); range(k, rect(-82.8, -74.3, 72.3, 82.5), { eave: 7.1, parapet: true, rows: [[1.3, 1.8], [4.7, 1.5]] });
      roof(k, -77.4, -15.3, 56.7, 72.2, top, 12.2, 'u'); for (const [u, d] of [[-15.3, 0], [-77.5, 180]]) gableEnd(k, u, 64.4, d, 15.5, top, 12.2); bay(k, -48.9, 55.8, -90, 4.8, 11.4); for (const u of [-36, -60]) chimney(k, u, 66.5, 10, 14.3); }
    // Busch Hall, south side.
    if (bus) { const top = 9.2; range(k, [[-94.7, -72.9], [-21, -73.1], [-21, -57.2], [-76.8, -57.4], [-82.2, -57.4], [-82.2, -62.2], [-94.8, -62.2]], { eave: top }); range(k, [[-21, -79.8], [-10.7, -79.8], [-10.7, -73], [-5.9, -72.9], [-5.9, -62.2], [-15.5, -62.2], [-15.6, -51.7], [-21, -51.7]], { eave: 5.6, parapet: true, floor: 3.6, rows: [[1.2, 1.9]] }); range(k, rect(-53, -44.8, -76.7, -73), { eave: 5.4, parapet: true, floor: 3.6, rows: [[1.2, 1.9]] });
      roof(k, -82, -21.1, -73, -57.4, top, 12, 'u'); roof(k, -94.6, -82, -72.8, -62.2, top - .2, 10.6, 'u'); for (const [u, d] of [[-21.1, 0], [-82, 180]]) gableEnd(k, u, -65.2, d, 15.6, top, 12); bay(k, -48.9, -55.3, 90, 5, 11.2); for (const u of [-34, -62]) chimney(k, u, -67.4, 10, 14); }
    if (dun) { const top = 10.6; range(k, [[-76.5, 39.2], [-76.5, 49.2], [-89.8, 49.8], [-131.4, 49.7], [-133.6, 46.8], [-133.5, 41.7], [-131.4, 38.6], [-95, 38.7], [-86, 38.8]], { eave: top, rows: [[1.6, 2.2], [6, 2.4]], floor: 5 }); roof(k, -131, -76.6, 38.9, 49.4, top, 13.4, 'u'); gableEnd(k, -76.6, 44.2, 0, 10.4, top, 13.4); bay(k, -92.3, 37.3, -90, 5, 12.2, [[1.6, 2.4], [6, 2.6]]); for (const u of [-104, -120]) chimney(k, u, 46.6, 11.5, 15.2); }
    if (jan) { const top = 10.3; range(k, [[-76.5, -39.9], [-133.7, -38.5], [-133.6, -53.5], [-106.9, -54.4], [-106.8, -49.9], [-76.5, -49.8]], { eave: top, rows: [[1.6, 2.2], [5.9, 2.4]], floor: 4.9 }); roof(k, -133.4, -107, -53.4, -38.7, top, 12.9, 'u'); roof(k, -108, -76.6, -49.8, -40, top, 12.9, 'u'); gableEnd(k, -76.6, -44.8, 0, 10, top, 12.9); gableEnd(k, -133.5, -46, 180, 14.8, top, 12.9); bay(k, -92.4, -39.3, 90, 5, 11.9, [[1.6, 2.4], [5.9, 2.6]]); for (const u of [-85, -120]) chimney(k, u, -47, 11, 14.8); }
    if (hol) { range(k, rect(-133.4, -103.5, -7.4, 7), { eave: 8.3, rows: [[2, 4.2]], floor: 7, bay: 4.9, w: [2.4] }); roof(k, -133.4, -103.4, -7.4, 7, 8.3, 11.4, 'u'); }
  });
  steps(k); quad(k, loc); return k;
}
// A stone-dressed bay that stands forward of a wall, with a door below and battlements on top.
function bay(k, u, v, dir, w, top, rows = [[0, 0], [5.2, 2.2]]) { face(k, u, v, 0, dir, s => { s.box(G, 0, .9, DEEP, top, w, 2); for (const e of [-1, 1]) for (let y = .3, i = 0; y < top - .6; y += .56, i++) s.box(S, e * (w / 2 - (i % 2 ? .3 : .2)), -.1, y, y + .4, i % 2 ? .62 : .42, .16); plate(s, S, [[-1.5, 3.9], [-1.5, 0], ...tudor(0, 1.8, 0, 2, 3), [1.5, 0], [1.5, 3.9]], [], .2, .1); s.box('wood', 0, -.13, 0, 2.9, 1.8, .06); win(s, 0, -.1, rows[1][0], 2.6, rows[1][1], -90, { lights: 4 }); s.box(S, 0, -.1, top - 1.5, top - 1.25, w + .2, .3); battle(s, [[-w / 2, .1], [w / 2, .1]], top, { m: S, h: .6, low: .4, gap: 1.4 }); }); }
// Broad steps from the east door down towards Forest Park.
function steps(k) { k.at(19, gateV, () => { const n = 24, u0 = 20, u1 = 34, top = .05, low = -2.6; k.box('granite', 14.5, gateV, -3, top, 11, 13); for (let i = 0; i < n; i++) k.box('granite', u0 + (i + .5) * (u1 - u0) / n, gateV, low - 2, top + (low - top) * (i + 1) / n, (u1 - u0) / n + .02, 12); for (const e of [-1, 1]) { k.box(S, 27, gateV + e * 6.5, low - 2, low + 1.2, 15, .8); k.box(S, 20.4, gateV + e * 6.5, low - 2, 1, 1.6, 1.4); k.box(S, 34.4, gateV + e * 6.5, low - 2, low + 1.4, 1.6, 1.4); } }); }
const gateV = -.3;
