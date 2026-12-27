// Chickasaw Drive, Olivette: fourteen one-storey ranch houses, each laid out by hand while looking at Street View (October 2026).
// Place, length, depth, eaves and ridge: 2017 USGS lidar. u runs to the right as one stands in the street, the front faces -v.
import * as T from 'three';
import { Kit, P } from './kit.js';
const pt = c => 'paint_' + c, WH = 'white', G = 'darkglass', RB = 'redbrick', BB = 'brownbrick';
const shade = (c, f) => pt([0, 2, 4].map(i => Math.round(parseInt(c.slice(6 + i, 8 + i), 16) * f).toString(16).padStart(2, '0')).join(''));

// Window on the wall v = 0 facing the street: frame, glass, upright and level bars, sill. curtain: pale cloth in the lower part of the glass.
function win(k, u, y, w, h, { frame = WH, up = 1, bars = 1, curtain = null, panel = 0 } = {}, v = 0, dir = -90) {
  const r = dir * Math.PI / 180, tu = -Math.sin(r), tv = Math.cos(r), T = (m, s, y0, y1, ww, o) => k.trim(m, u + tu * s, v + tv * s, y0, y1, ww, o, dir);
  k.trim(frame, u, v, y - .08, y + h + .08, w + .16, .07, dir, true); T(G, 0, y + panel, y + h, w, .085); if (panel) T(frame, 0, y, y + panel, w, .09);
  if (curtain) for (const s of [-1, 1]) T(curtain, s * w * .36, y + panel, y + h, w * .2, .088);
  for (let i = 1; i < up; i++) T(frame, -w / 2 + w * i / up, y, y + h, .07, .1); for (let i = 1; i < bars; i++) T(frame, 0, y + h * i / bars - .03, y + h * i / bars + .03, w, .1); k.box(frame, u + Math.cos(r) * .1, v + Math.sin(r) * .1, y - .13, y - .07, w + .26, .16, { deg: dir + 90 });
}
const DOOR = { storm: [[-.02, .95, 1.75]], half: [[-.02, 1.35, 1.85]], small: [[0, 1.55, 1.8]], grille: [[0, .35, 1.9]] };
function door(k, u, B, c, kind = 'half', frame = WH) {
  k.trim(frame, u, 0, B, B + 2.16, 1.14, .07, -90, true); k.trim(c, u, 0, B, B + 2.06, .92, .09, -90); for (const [x, a, b] of DOOR[kind] || []) k.trim(G, u + x, 0, B + a, B + b, .56, .1, -90);
  if (kind === 'grille') { for (let i = -3; i < 4; i++) k.trim(frame, u + i * .12, 0, B + .1, B + 2, .025, .125, -90); for (const y of [.1, 1, 1.97]) k.trim(frame, u, 0, B + y, B + y + .03, .8, .125, -90); }
  k.sphere('steel', u + .36, .12 * -1, B + 1, .035, { seg: 6, rows: 4 }); k.box('concrete', u, -.65, -.6, B - .02, 1.7, 1.3); if (B > .25) k.box('concrete', u, -1.5, -.6, B / 2, 1.5, .5);
}
export const shrub = (k, u, v, r, h = r * 1.2, m = 'shrubleaf') => k.sphere(m, u, v, h * .42, 1, { seg: 9, rows: 6, scale: [r, h * .58, r] });
const lamp = (k, u, v) => { k.cyl('black', u, v, -.3, 2, .035, .03, 6); k.box('black', u, v, 2, 2.05, .24, .24); k.box('cream', u, v, 2.05, 2.3, .16, .16); k.frustum('black', u, v, 2.3, 2.45, [.28, .28], [.04, .04]); };

// parts, left to right: [kind, width, options]. bed: brick with a band of siding and high windows. big: the wide living-room window. door. side: siding with a window. brick: plain brick. port: carport.
export function ranch({ D = 8.6, eave = 2.75, back = 3.35, ridge = 4.45, roof, brick = BB, sid, trim = WH, B = .3, parts, band = 1.4, lap = true, wing = null, green = [], post = null, flue = [.55], low = [] }) {
  const k = new Kit(), W = parts.reduce((s, p) => s + p[1], 0), a = -W / 2, d = W / 2, V = D * (ridge - eave) / (ridge - eave + ridge - back), dark = shade(sid, .84), at = []; let x = a; for (const p of parts) { at.push([...p, x, x + p[1]]); x += p[1]; }
  const L = at[0][0] === 'port' ? at[0][4] : a, R = at.at(-1)[0] === 'port' ? at.at(-1)[3] : d, top = v => v < V ? eave + (ridge - eave) * v / V : back + (ridge - back) * (D - v) / (D - V);
  // closed body: front, back and both ends up to the slope
  k.quad(sid, P(L, 0, 0), P(R, 0, 0), P(R, 0, eave), P(L, 0, eave)); k.quad(brick, P(R, D, 0), P(L, D, 0), P(L, D, back), P(R, D, back));
  const end = (m, u, s, y0 = 0) => { const q = [[0, y0], [D, y0], [D, back], [V, ridge], [0, eave]]; for (let i = 1; i < 4; i++) { const t = [q[0], q[i], q[i + 1]].map(([v, y]) => P(u, v, y)); k.tri(m, ...(s > 0 ? t : t.reverse())); } };
  end(sid, L, -1); end(sid, R, 1); for (const [u, s] of [[L, -1], [R, 1]]) { k.trim(brick, u, D / 2, 0, band, D, .06, s > 0 ? 0 : 180, true); if (lap) for (let y = band + .2; y < eave; y += .24) k.trim(dark, u, D / 2, y, y + .025, D, .012, s > 0 ? 0 : 180); }
  k.prism('concrete', [[L - .03, -.03], [R + .03, -.03], [R + .03, D + .03], [L - .03, D + .03]], -1.3, .12, { cap: null });
  // low roof with its ridge behind the middle, boxed eaves, gutter and downpipes
  const o = .55, e = .3, slope = (ridge - eave) / V, y0 = eave - o * slope, y1 = back - o * slope, U = a - e, X = d + e, th = .13;
  k.quad(roof, P(U, -o, y0 + th), P(X, -o, y0 + th), P(X, V, ridge + th), P(U, V, ridge + th)); k.quad(roof, P(X, D + o, y1 + th), P(U, D + o, y1 + th), P(U, V, ridge + th), P(X, V, ridge + th));
  k.quad(trim, P(X, -o, y0), P(U, -o, y0), P(U, V, ridge), P(X, V, ridge)); k.quad(trim, P(U, D + o, y1), P(X, D + o, y1), P(X, V, ridge), P(U, V, ridge)); k.box(roof, 0, V, ridge + th - .03, ridge + th + .04, X - U, .3);
  for (const [u, s] of [[U, -1], [X, 1]]) for (const [v, y, w, z] of [[-o, y0, V, ridge], [V, ridge, D + o, y1]]) { const q = [P(u, v, y - .08), P(u, w, z - .08), P(u, w, z + th), P(u, v, y + th)]; k.quad(trim, ...(s > 0 ? q : q.reverse())); }
  for (const [v, y, s] of [[-o - .06, y0, -1], [D + o + .06, y1, 1]]) { k.box(trim, 0, v, y - .02, y + .13, X - U, .12); k.trim(trim, 0, v - s * .06, y - .1, y + .13, X - U, .01, s * 90); } for (const u of [a + .12, d - .12]) if (u > L && u < R) { k.box(trim, u, -.05, .1, eave - .15, .08, .07); k.bar(trim, [u, -.05, eave - .18], [u, -o, y0], .04, 4); }
  for (const f of flue) { const u = a + W * f, v = V + 1.1; k.cyl('darkmetal', u, v, top(v), top(v) + .55, .09, .09, 8); k.cyl('darkmetal', u, v, top(v) + .55, top(v) + .62, .15, .13, 8); } k.box('darkmetal', a + W * .33, V - 1.3, top(V - 1.3) + .1, top(V - 1.3) + .26, .3, .3); k.cyl(WH, a + W * .7, V + 1.8, top(V + 1.8), top(V + 1.8) + .4, .05, .05, 6);
  for (const [kind, w, q = {}, x0, x1] of at) {
    const m = (x0 + x1) / 2, hi = q.band ?? band, br = (b0, b1, t) => { k.trim(brick, (b0 + b1) / 2, 0, 0, t, b1 - b0, .06, -90, true); k.box('limestone', (b0 + b1) / 2, -.04, t, t + .05, b1 - b0, .14); }, laps = t => { if (q.board) for (let u = x0 + .3; u < x1; u += .4) k.trim(dark, u, 0, t, eave, .03, .012, -90); else if (lap) for (let y = t + .2; y < eave - .1; y += .24) k.trim(dark, m, 0, y, y + .025, w, .012, -90); };
    if (kind === 'bed') { br(x0, x1, hi); laps(hi); const n = q.n ?? 3; for (let i = 0; i < n; i++) win(k, x0 + w * (i + .5) / n + (q.off || 0), hi + .28, q.w ?? 1.15, .52, { up: 2, frame: q.frame ?? trim }); }
    if (kind === 'big') { if (q.band !== 0) br(x0, x1, q.band ?? .55); laps(q.band ?? .55); win(k, m, (q.band ?? .55) + .15, q.w ?? w - .5, q.h ?? 1.55, { up: q.up ?? 3, curtain: q.curtain, frame: q.frame ?? trim }); }
    if (kind === 'door') { laps(0); door(k, m, B, q.c || WH, q.kind, trim); k.box('black', m + w / 2 - .12, -.1, 1.75 + B, 2 + B, .12, .16); if (q.wreath) k.geo('shrubleaf', wreath(m, B + 1.55)); }
    if (kind === 'side') { if (q.band) br(x0, x1, q.band); laps(q.band || 0); if (q.h !== 0) win(k, m + (q.off || 0), q.y ?? 1.2, q.w ?? 1.2, q.h ?? 1.1, { up: q.up ?? 1, bars: q.bars ?? 2, panel: q.panel, curtain: q.curtain }); }
    if (kind === 'brick') { br(x0, x1, q.full ? eave - .12 : hi); if (!q.full) laps(hi); if (q.h) win(k, m, q.y ?? hi + .15, q.w ?? 1, q.h, { bars: q.bars ?? 1, up: q.up ?? 1 }); }
    if (kind === 'port') {
      const s = x0 === a ? -1 : 1, u = s < 0 ? x0 + .15 : x1 - .15, inner = s < 0 ? x1 : x0; k.box('concrete', m, D / 2, -1.2, .06, w, D); for (const v of q.posts || [.15, D / 2, D - .15]) { k.box(trim, u, v, 0, top(v) - .02, .13, .13); k.box(trim, u, v, .02, .16, .2, .2); } k.box(trim, u, D / 2, back - .62, back - .4, .1, D);
      const g = q.gable === false ? null : sid, z = Math.max(eave, back) - .55; if (g) { const t = [[0, eave - .32], [D, back - .32], [D, back], [V, ridge], [0, eave]]; for (const f of [1, -1]) for (let i = 1; i < 4; i++) { const r = [t[0], t[i], t[i + 1]].map(([v, y]) => P(s < 0 ? x0 + .02 : x1 - .02, v, y)); k.tri(g, ...(f > 0 ? r : r.reverse())); } }
      k.box(trim, m, .1, eave - .28, eave - .06, w, .14); k.box(sid, m, D - 1, 0, z, w - .5, 1.9, { cap: null }); k.trim(q.shed || WH, m - s * .6, D - 1.95, .06, 2.05, .85, .04, -90); k.trim(q.shed || WH, inner, D * .42, B, B + 2, .85, .07, s < 0 ? 180 : 0); if (q.stuff) { k.box(pt('2f5f94'), inner + s * .5, .9, .06, 1.05, .6, .65); k.box(pt('274f7c'), inner + s * .5, .9, 1.05, 1.13, .66, .72); }
    }
    if (kind === 'shut') { laps(0); win(k, m, 1.05, q.w ?? 1.3, 1.2, { up: 2 }); k.trim(trim, x0 + .05, 0, 0, eave, .12, .05, -90); k.trim(trim, x1 - .05, 0, 0, eave, .12, .05, -90); }
  }
  // ends and back: not seen from the street, plain guesses
  for (const [u, s, open] of [[L, 180, L > a], [R, 0, R < d]]) { if (!open) { win(k, u, band + .28, 1.1, .52, { up: 2 }, D * .7, s); k.trim('darkmetal', u, V, ridge - .75, ridge - .4, .45, .05, s, true); if (low.includes(s)) for (const v of [D * .28, D * .66]) win(k, u, .16, .8, .36, { up: 2 }, v, s); } }
  const n = Math.max(3, Math.round((R - L) / 3.4)); for (let i = 0; i < n; i++) { const u = L + (R - L) * (i + .5) / n; if (i === (n >> 1)) { k.trim(WH, u, D, B, B + 2.1, 1.9, .06, 90, true); k.trim(G, u, D, B + .1, B + 2, 1.7, .08, 90); k.trim(WH, u, D, B + .1, B + 2, .08, .1, 90); k.box('concrete', u, D + .7, -.8, B - .05, 2.4, 1.4); } else win(k, u, 1.45, 1.1, .95, { bars: 2 }, D, 90); }
  if (wing) { const { u0, u1, L: l, y = ridge - .35 } = wing, m = (u0 + u1) / 2; k.prism(sid, [[u0, D - .5], [u1, D - .5], [u1, D + l], [u0, D + l]], -1, eave + .3, { cap: null }); k.gable(roof, sid, u0, u1, V + .4, D + l, eave + .3, y, 'v', .35); win(k, m, 1.3, 1.6, 1.1, { up: 2 }, D + l, 90); win(k, u1, 1.3, 1.2, 1, { bars: 2 }, D + l * .55, 0); win(k, u0, 1.3, 1.2, 1, { bars: 2 }, D + l * .55, 180); }
  for (const [u, v, r, h] of green) shrub(k, u, v, r, h); if (post) lamp(k, ...post);
  return shift(k, D);
}
function wreath(u, y) { const g = new T.TorusGeometry(.2, .055, 5, 12); g.translate(u, y, .14); return g; }
// The landmark's middle is the middle of the house.
function shift(k, D) { const o = new Kit(); o.place(k, 0, -D / 2, 0); return o; }

const Y = pt('d9cf9c'), C = pt('d8d0ba'), W0 = pt('e6e4dc'), BE = pt('cdbfa6'), TAN = pt('bba98a'), GG = pt('9aa294'), PB = pt('d5dbdc'), RD = pt('77403a'), OAK = pt('8d7a66'), BR = 'brownshake', GR = 'slate', RR = pt('7a4d47');
const drapes = pt('8d8c88');
export const HOUSES = {
  // north side, from Hilltop Drive to the turning circle
  n1: () => ranch({ roof: OAK, brick: RB, sid: Y, parts: [['side', 2.7, { off: .5, w: 1.35, y: .7, h: 1.95, bars: 2, panel: .5, band: 1.95 }], ['bed', 3.9, { n: 1, w: 1.3, band: 1.95, off: -.3 }], ['door', 1.5, { c: pt('5d4a3c'), kind: 'grille' }], ['side', 3.4, { w: 1.6, y: 1, h: 1.3, board: true }], ['brick', 3.7, { h: .95, w: 1, y: 1.55 }], ['port', 3.8, { stuff: true, posts: [.15, 8.45] }]], green: [[2.2, -.9, .3, .4], [6.1, -.9, .28, .4]] }),
  n2: () => ranch({ roof: BR, brick: RB, sid: W0, parts: [['bed', 5.6, { n: 2 }], ['door', 1.5, { c: WH, kind: 'small', wreath: 1 }], ['big', 3.5, { curtain: drapes }], ['brick', 3.2, { h: .85, w: 1, y: 1.6 }], ['port', 4.2, {}]], green: [[-6.4, -1.1, .8, 1], [-4.6, -1.1, .7, .9], [1, -1, .35, .5], [2.6, -1, .35, .5]] }),
  n3: () => ranch({ roof: BR, brick: RB, sid: C, parts: [['bed', 5.6, { n: 2, w: 1.4 }], ['door', 1.5, { c: WH, kind: 'storm' }], ['big', 3.6, { curtain: C, up: 4 }], ['brick', 3.8, { full: true }], ['port', 3.7, {}]], green: [[-6, -1, .6, .8], [-3.6, -1, .5, .7]] }),
  n4: () => ranch({ roof: RR, brick: RB, sid: W0, parts: [['port', 3.8, {}], ['side', 1.9, { w: .9, band: .9 }], ['big', 3.3, {}], ['door', 1.5, { c: RD, kind: 'small' }], ['bed', 8, { n: 4 }]], green: [[-1, -1.1, .8, 1.1], [3.4, -1.2, .9, 1.2], [5.2, -1.2, .9, 1.1]], low: [0] }),
  n5: () => ranch({ roof: GR, brick: RB, sid: C, parts: [['shut', 3.9, { w: 1.5 }], ['brick', 2.1, {}], ['big', 3.5, { up: 4, curtain: WH }], ['door', 1.5, { c: WH, kind: 'half' }], ['bed', 7.4, { n: 3, w: 1.3 }]], green: [[-1.9, -1.1, .75, 1], [1.2, -1.2, .9, 1.2], [3.2, -1, .4, .5]], post: [-3.6, -4.6] }),
  n6: () => ranch({ roof: GR, brick: RB, sid: W0, parts: [['side', 2.6, { w: 1.1, band: .9 }], ['big', 3.5, { curtain: C }], ['door', 1.5, { c: RD, kind: 'small' }], ['bed', 9.2, { n: 4 }]], green: [[-7.6, -1, .3, 1.3], [-6, -1, .3, 1.2], [-3.4, -1, .3, 1.2], [1.4, -1.1, .3, 1.1], [4, -1.4, 1.2, 1.7]], low: [0], flue: [.35, .7] }),
  n7: () => ranch({ D: 8.2, roof: BR, brick: RB, sid: RD, parts: [['port', 3.9, { stuff: true, gable: false }], ['side', 3.4, { w: 1.8, h: 1.35, band: .95, up: 2 }], ['door', 1.5, { c: WH, kind: 'half' }], ['bed', 7.2, { n: 3 }]], wing: { u0: 1.4, u1: 6.4, L: 6.6 }, green: [[2.6, -1.1, .7, .9]] }),
  // south side, from Hilltop Drive to the turning circle
  s1: () => ranch({ roof: BR, brick: BB, sid: BE, parts: [['port', 4.1, { posts: [.15, 1.5, 8.45] }], ['side', 2.9, { w: .95, y: 1.55, h: .85, band: 1.3 }], ['big', 3.6, { w: 3.3, up: 4, h: 1.75, band: .3 }], ['door', 1.5, { c: pt('7d4438'), kind: 'storm' }], ['bed', 6.7, { n: 3, w: 1.3 }]], green: [[-3.4, -1.1, .9, 1.2], [-1.4, -1.1, .8, .8], [3.9, -1.2, .9, 1.1], [5.5, -1.2, .9, 1], [7.4, -1.1, .7, .8]], post: [-4.3, -1.4] }),
  s2: () => ranch({ roof: BR, brick: RB, sid: BE, parts: [['port', 4, {}], ['side', 2.6, { w: .95, y: 1.5, h: .9, band: 1.2 }], ['door', 1.5, { c: WH, kind: 'storm' }], ['big', 3.6, {}], ['bed', 6.6, { n: 3, w: 1.3 }]], green: [[2.2, -1.1, .7, .8], [6, -1.1, .6, .7]], low: [0] }),
  s3: () => ranch({ D: 8.8, roof: BR, brick: BB, sid: BE, parts: [['side', 1.7, { h: 0 }], ['big', 3.4, { w: 2.9, up: 3, h: 1.7, band: .25, curtain: WH }], ['side', 1.5, { h: 0 }], ['door', 1.4, { c: WH, kind: 'half', wreath: 1 }], ['bed', 6, { n: 3 }]], green: [[-6.4, -1.3, 1, 1.9], [-4.6, -1.2, 1, 1.2], [-1.2, -1.1, .8, 1]] }),
  s4: () => ranch({ roof: GR, brick: RB, sid: W0, parts: [['bed', 6.6, { n: 3 }], ['door', 1.5, { c: WH, kind: 'half' }], ['big', 3.6, {}], ['brick', 2.5, { h: .85, y: 1.6 }], ['port', 3.9, {}]], green: [[-7, -1.2, 1, 1.4], [-5.4, -1.2, 1, 1.4], [-3.8, -1.2, 1, 1.4], [-2.3, -1.2, .8, 1.2]], low: [180] }),
  s5: () => ranch({ D: 8.8, roof: BR, brick: BB, sid: W0, parts: [['bed', 5.5, { n: 3, w: 1.25 }], ['door', 1.5, { c: pt('b9bcb8'), kind: 'half' }], ['side', 1.5, { h: 0, band: .75 }], ['big', 3.4, { w: 2.7, up: 3, band: .75, h: 1.5, curtain: C }], ['side', 1.7, { h: 0, band: .75 }]], green: [[-6.4, -1.2, 1, 1.2]], flue: [.62] }),
  s6: () => ranch({ roof: BR, brick: BB, sid: GG, parts: [['bed', 6.4, { n: 3, w: 1.25 }], ['door', 1.5, { c: WH, kind: 'half' }], ['big', 3.5, { curtain: WH }], ['side', 1.6, { h: 0, band: .55 }], ['brick', 3.4, { h: .85, y: 1.6 }]], green: [[2.6, -1.3, 1.1, 1.3], [4.3, -1.2, .8, 1]], low: [180], flue: [.4] }),
  s7: () => ranch({ roof: BR, brick: RB, sid: PB, parts: [['bed', 5.3, { n: 2, w: 1.3 }], ['door', 1.5, { c: WH, kind: 'grille' }], ['brick', 1.6, {}], ['big', 3.8, { up: 4, band: .7, h: 1.5 }], ['brick', 1.7, {}], ['port', 3.8, { stuff: true, posts: [.15, 8.45] }]], flue: [.3] }),
};
