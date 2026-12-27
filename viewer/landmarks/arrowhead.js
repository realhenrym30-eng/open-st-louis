// Arrowhead Drive and Iroquois Drive, Olivette: one-storey ranch houses of the same family as Chickasaw Drive, each laid out by hand while looking at Street View (March 2025 and October 2026).
// Place, length and roof height: 2017 USGS lidar and public aerial. u runs to the right as one stands in the street, the front faces -v.
// The house blurred out in Street View on the east side of Arrowhead is left as an ordinary house on purpose: its owner asked not to be shown.
import { P } from './kit.js';
import { ranch } from './chickasaw.js';
const pt = c => 'paint_' + c, WH = 'white', RB = 'redbrick', BB = 'brownbrick', GR = 'slate', BR = 'brownshake', G = 'darkglass';
const W0 = pt('e6e4dc'), CR = pt('ddd3b0'), BE = pt('cfc2a8'), TAN = pt('c0b096'), GY = pt('c6c6c0'), PALE = 'slatepale', DK = pt('47494b'), DS = 'slatedark', RR = 'slatered', SAND = 'slatesand', OAK = 'slateoak', drapes = pt('8d8c88'), RED = pt('8c3a38'), F = -4.3;
// Striped metal awning over a window or a door.
function awn(k, u, w, y = 2.55, out = .75, c = WH) { const n = Math.round(w / .22), s = w / n; for (let i = 0; i < n; i++) { const a = u - w / 2 + i * s, m = i % 2 ? pt('cfcfc8') : c, q = [P(a, F - out, y - .5), P(a + s, F - out, y - .5), P(a + s, F - .05, y), P(a, F - .05, y)]; k.quad(m, ...q); k.quad(m, ...[...q].reverse()); } }
// Shutters on both sides of a window.
const shut = (k, u, w, c, y = .7, h = 1.55) => { for (const z of [-1, 1]) k.trim(c, u + z * (w / 2 + .3), F, y, y + h, .4, .1, -90, true); };
// Free-standing flat carport beside the house.
function flat(k, u, w, c = WH, l = 6) { k.box(c, u, F + .4 + l / 2, 2.3, 2.46, w, l); for (const x of [-1, 1]) for (const v of [.7, l]) k.box(c, u + x * (w / 2 - .12), F + v, -.5, 2.3, .1, .1); k.box('concrete', u, F + .4 + l / 2, -1, .05, w, l); }
function garage(k, u, w = 2.7) { k.trim(WH, u, F, 0, 2.3, w + .24, .07, -90, true); for (let j = 0; j < 4; j++) k.trim(j % 2 ? pt('dcdcd8') : pt('ebebe7'), u, F, .04 + j * .55, .57 + j * .55, w, .09, -90); }
const bed = (w, n = 3, o = {}) => ['bed', w, { n, ...o }], dr = (c = WH, kind = 'half', o = {}) => ['door', 1.5, { c, kind, ...o }], big = (w, o = {}) => ['big', w, o], gap = (w, b = .55) => ['side', w, { h: 0, band: b }], sm = (w, o = {}) => ['side', w, { w: 1, y: 1.55, h: .8, band: 1.3, ...o }], port = (w = 4, o = {}) => ['port', w, o];
const row = (a, b, n, r = .4, h = .55) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / Math.max(1, n - 1), -1.05, r, h * (1 + (i % 3) * .08)]);
const more = (k, ...f) => { for (const g of f) g(k); return k; };

export const HOUSES = {
  // ---------- Arrowhead Drive, west side, from the south ----------
  aw1: () => ranch({ roof: PALE, brick: RB, sid: W0, parts: [port(4.6), sm(2.4), big(3.8, { up: 4, curtain: WH }), dr(), bed(6.9)], green: row(3.4, 8.6, 4), post: null }),
  aw2: () => ranch({ roof: OAK, brick: RB, sid: W0, parts: [bed(5.4, 3, { w: 1.3 }), dr(WH, 'storm'), big(3.6, { up: 4, curtain: WH }), ['brick', 3, { h: .85, y: 1.6 }], port(3.9)], green: [[-7.6, -1.1, .6, .9], [-5.6, -1.1, .5, 1], [-4.4, -1, .4, .5], [4.6, -1.2, .7, 1.2]] }),
  aw3: () => ranch({ roof: RR, brick: RB, sid: CR, parts: [bed(5.2), dr(CR, 'grille'), big(3.6, { up: 2 }), gap(3.2, 1.2), port(4.1)] }),
  aw4: () => ranch({ roof: GR, brick: RB, sid: pt('4d565f'), parts: [bed(5.6), dr(pt('39434d'), 'grille'), big(3.6, { up: 5 }), ['brick', 2.9, { h: .85, y: 1.6 }], port(4)], green: [...row(-7.6, -4.2, 6, .55, .95), ...row(-1, 1, 3, .5, .7)] }),
  aw5: () => ranch({ roof: OAK, brick: RB, sid: pt('34475e'), parts: [bed(5.5), dr(WH, 'grille'), gap(1.4, 0), big(3.6, { up: 4, curtain: WH }), gap(1.6, 0), port(4)], green: row(-.6, 4, 6, .5, .75) }),
  aw6: () => ranch({ roof: SAND, brick: RB, sid: BE, parts: [port(4), sm(2.8), big(3.7, { up: 4 }), dr(WH, 'grille', { wreath: 1 }), bed(5.8)], green: row(-3.6, .8, 7, .6, .95) }),
  aw7: () => ranch({ roof: RR, brick: RB, sid: TAN, parts: [port(4.1), gap(1.2), big(3.9, { up: 5, curtain: drapes }), gap(1.6), dr(pt('9c3438'), 'none'), bed(6.3)], green: [[6, -1, .35, .6]] }),
  aw8: () => more(ranch({ roof: GR, brick: RB, sid: pt('dcd6c4'), parts: [big(4.4, { w: 3.5, up: 4 }), gap(1), dr(), bed(6.6)], green: [[-1.6, -1, .45, 2.1], ...row(-6, -3, 5, .35, .5), [1.6, -1.1, .4, .9], [3.6, -1.1, .4, .9]] }), k => shut(k, -4.55, 3.5, DK)),
  aw9: () => ranch({ roof: PALE, brick: RB, sid: W0, parts: [big(4, { up: 3 }), gap(1.2), dr(WH, 'half', { wreath: 1 }), bed(7)], green: [...row(-6.2, -3.4, 3, .55, .8)] }),
  aw10: () => ranch({ roof: OAK, brick: RB, sid: BE, parts: [port(4.1), big(4.4, { w: 3, up: 4, band: .9, h: 1.3, curtain: WH }), gap(1, .9), dr(), bed(6.8)], green: [[.2, -1.1, .8, .9]], low: [0] }),
  aw11: () => ranch({ roof: PALE, brick: RB, sid: W0, parts: [port(4), sm(3), big(3.7, { up: 3 }), dr(), bed(5.8, 2)], green: [...row(-2, 1, 5, .6, 1), ...row(4.6, 6.6, 3, .6, .9)] }),
  aw12: () => ranch({ roof: 'slateblue', brick: RB, sid: BE, parts: [port(4.2), sm(2.6), big(3.6, { up: 4 }), dr(pt('75a08c'), 'half'), bed(6)], green: [[-1, -1.1, .4, .5], [.8, -1.1, .4, .5]] }),
  // ---------- Arrowhead Drive, east side, from the south ----------
  ae0: () => ranch({ roof: GR, brick: RB, sid: pt('a9aca8'), parts: [bed(5.4, 2), dr(WH, 'storm'), big(3.6, { up: 4 }), ['brick', 2.4, {}], port(4, { stuff: true })], green: [[-7, -1.6, .9, 1.3], [-5, -1.8, .9, 1.4], [-3.2, -1.5, .8, 1.2], [3.6, -1.2, .6, .7]] }),
  ae1: () => ranch({ roof: PALE, brick: RB, sid: W0, parts: [bed(5.5), dr(WH, 'storm'), big(3.6, { curtain: WH }), sm(3.1), port(4)], green: row(-7, -4, 4, .35, .5) }),
  ae2: () => ranch({ roof: RR, brick: RB, sid: CR, parts: [port(4.2, { posts: [.15, 8.45] }), big(3.9, { w: 3.1, up: 3, band: .75, h: 1.45 }), gap(1, .75), dr(WH, 'storm'), bed(6.3)], green: [[4.2, -1, .4, .65], [5.4, -1, .4, .65], [6.6, -1, .4, .65]] }),
  ae3: () => more(ranch({ roof: RR, brick: RB, sid: W0, parts: [port(4), big(4.2, { w: 2.8, up: 2 }), dr(), bed(7.4, 4, { w: 1.1 })], green: row(-4, 7.6, 7, .55, .95) }), k => { awn(k, -2.4, 3.2); awn(k, .5, 1.8, 2.75, 1); k.box(pt('d9cda9'), -6.5, F + .3, 0, 1.9, 3.9, .06); for (let u = -8.3; u < -4.7; u += .16) k.box(pt('cbbf9a'), u, F + .26, 0, 1.95, .02, .04); }),
  ae4: () => more(ranch({ roof: PALE, brick: RB, sid: W0, parts: [big(4.6, { w: 3.3, up: 4 }), gap(1.2), dr(), bed(6.6)], green: [...row(-6.4, -1.6, 6, .5, .7), ...row(1.6, 6.2, 5, .5, .7)] }), k => { awn(k, -4.6, 3.6); flat(k, -9, 3.9); }),
  ae5: () => ranch({ roof: DS, brick: RB, sid: W0, parts: [port(3.8), big(3.9, { curtain: WH }), gap(1), dr(WH, 'storm'), bed(6.3)], green: [[.6, -1.1, .5, .6], [3.2, -1.1, .6, .7], [4.7, -1.1, .6, .7], [6.4, -1.2, .7, .8]] }),
  ae6: () => ranch({ roof: SAND, brick: 'brickash', sid: GY, parts: [bed(5.6), dr(pt('3b3d40'), 'storm'), big(3.5, { up: 3 }), sm(2.4, { w: .9 }), port(3.7)], green: [...row(-7.4, -3.6, 5, .4, .55), [4, -1.5, 1.15, 2.2], [-8.6, -1.8, 1, 1.9]] }),
  ae7: () => more(ranch({ roof: PALE, brick: RB, sid: W0, parts: [bed(5.6), dr(), big(3.6, { up: 3 }), gap(1.6), ['brick', 2.4, {}]], green: [...row(-7.4, -4, 5, .9, 1.7), ...row(1, 5.6, 5, .7, 1)] }), k => flat(k, 9.4, 3.8)),
  ae8: () => ranch({ roof: DS, brick: RB, sid: W0, parts: [bed(5.9), dr(pt('8a5a34'), 'storm'), big(3.4, { up: 3, curtain: WH }), ['brick', 3.4, { h: .85, y: 1.6 }], port(4.4, { stuff: true })], green: [...row(-7.2, -3.6, 5, .65, .85), [.6, -1.1, .6, .7]], post: [5.2, -3.4] }),
  ae9: () => more(ranch({ roof: SAND, brick: 'bricksoft', sid: pt('dcc98a'), parts: [bed(5.3), dr(pt('d8cfae'), 'grille'), big(5, { w: 2.9, up: 3 }), gap(1.7), port(4.1, { stuff: true })], green: [...row(-9, -4.6, 5, .75, 1.1)], post: [1.4, -3.2] }), k => shut(k, .5, 2.9, pt('4a5a5a'))),
  ae10: () => more(ranch({ roof: DS, brick: RB, sid: W0, parts: [bed(5.6, 2), dr(pt('3a3a3a'), 'storm'), big(3.6, { up: 2, curtain: WH }), ['brick', 3.2, { h: .85, y: 1.6 }], port(3.8)], green: row(-1, 2.6, 4, .35, .5) }), k => { awn(k, -7.4, 1.7, 2.6, .5); awn(k, -4.6, 1.7, 2.6, .5); }),
  ae12: () => ranch({ roof: SAND, brick: RB, sid: W0, parts: [bed(5.4), dr(pt('3b4c5e'), 'grille'), gap(.7), big(4.3, { w: 3.3, up: 3 }), gap(1)], green: row(-1.4, 5, 6, .35, .4), post: [5.6, -3], low: [0] }),
  ae13: () => ranch({ roof: PALE, brick: RB, sid: W0, parts: [bed(5.4), dr(pt('c9d3d8'), 'storm'), gap(1), big(3.8, { up: 5, curtain: WH }), gap(1.7), port(4.2)], green: row(-6.8, -4, 3, .35, .45) }),
  ne: () => ranch({ roof: SAND, brick: RB, sid: W0, parts: [bed(5.4), dr(pt('8b3b2c'), 'none'), gap(1.6), big(4.2, { w: 3.3, up: 3 }), gap(.9)], wing: { u0: -4.6, u1: .2, L: 4.6 }, green: [...row(-5.6, -3.4, 3, .3, .45), ...row(.8, 5.8, 5, .4, .55)] }),
  // ---------- Iroquois Drive, north side, from Arrowhead west ----------
  in1: () => ranch({ roof: PALE, brick: RB, sid: BE, parts: [bed(6), dr(WH, 'grille'), big(4.3, { up: 2, curtain: WH }), gap(2.7)], green: row(-5.6, 1.8, 6, .4, .55) }),
  in2: () => more(ranch({ roof: PALE, brick: RB, sid: W0, parts: [big(5, { w: 3.4, up: 3 }), gap(1.6), dr(WH, 'storm'), bed(6.9)], green: [[-6.8, -1.1, .55, .8], [-5, -1.1, .55, .8], [-2.8, -1.1, .55, .8], ...row(1.4, 7.4, 8, .8, 1.4)] }), k => shut(k, -5, 3.4, DK)),
  in3: () => ranch({ roof: PALE, brick: RB, sid: CR, parts: [big(5, { w: 4, up: 4 }), gap(1.5), dr(WH, 'half'), bed(6.6)], green: [[2.6, -1.2, .8, 1], [4, -1.2, .8, 1.1], [5.6, -2, 1.4, 3.4]] }),
  in4: () => ranch({ roof: SAND, brick: RB, sid: CR, parts: [big(5.4, { w: 4.2, up: 3 }), gap(1.4), dr(WH, 'storm'), bed(5.9)], green: [[-1.4, -1, .3, .4], [1.4, -1, .3, .4], [3.6, -1, .3, .4]], low: [180] }),
  in5: () => more(ranch({ roof: BR, brick: RB, sid: BE, parts: [['side', 4.4, { w: 2.9, y: 1, h: 1.3, up: 2 }], big(5, { w: 3, up: 5, curtain: WH }), dr(WH, 'half'), bed(6.8)], green: [...row(-3.8, -2.4, 3, .45, .6), [2.8, -1, .3, .4]], post: [-6, -2.8] }), k => shut(k, -1.95, 3, pt('8c4a44'))),
  in6: () => ranch({ roof: RR, brick: 'bricksoft', sid: TAN, parts: [bed(6), dr(pt('a02c34'), 'grille'), gap(1), big(4.2, { w: 3, up: 3, curtain: WH }), gap(1)], green: [[-7.4, -1.1, .7, .8], [-5.6, -1, .5, .6], [1.6, -1.1, .55, .8], [3.2, -1.1, .55, .8], [6.4, -1.8, 1, 1.5]] }),
  // red and white boards
  in7: () => more(ranch({ roof: PALE, brick: RB, sid: pt('7a2a40'), parts: [big(4.8, { w: 3, up: 3 }), gap(1.5), dr(WH, 'half'), bed(6.4)], green: [[-5.6, -1.2, .7, .9], [-3.6, -1.2, .7, .9]] }), k => { for (const y of [.4, 1.25, 2.1]) k.trim(WH, -7.1, 0, y, y + .42, 8.6, .07, 180, true); for (const y of [.75, 1.6]) k.trim(WH, -1.9, F, y, y + .36, 1.2, .08, -90, true); k.trim(WH, -4.7, F, 2.38, 2.6, 4.6, .08, -90, true); k.trim(WH, 3.95, F, 2.36, 2.6, 6.2, .08, -90, true); }),
  in8: () => ranch({ roof: GR, brick: RB, sid: W0, parts: [big(5, { w: 3.6, up: 3, curtain: WH, band: .75 }), gap(1.4, .75), dr(WH, 'grille'), bed(6.6)], green: [[6.4, -1.3, .9, 1.3]] }),
  in9: () => more(ranch({ roof: SAND, brick: 'bricksoft', sid: W0, parts: [big(5, { w: 3, up: 4, curtain: WH }), gap(1.4), dr(pt('5e3b2e'), 'grille'), bed(6.6)], green: row(-4.8, 1.8, 4, .3, .4) }), k => { shut(k, -4.75, 3, pt('5d4136')); flat(k, -9.4, 3.6, pt('3b3f44')); }),
  in10: () => ranch({ roof: OAK, brick: RB, sid: W0, parts: [port(4.2), gap(2), big(3.6, { up: 2 }), dr(pt('a83a34'), 'half'), bed(6.6)], green: [[4.4, -1.6, 1.3, 1.9], [6.4, -1.6, 1.3, 1.9]] }),
  in11: () => ranch({ D: 9.4, roof: PALE, brick: RB, sid: W0, parts: [port(4), sm(2.4), big(3.5, { up: 3 }), dr(), bed(5.2, 2)], green: row(-2.6, 3, 6, .8, 1.2) }),
  in12: () => ranch({ roof: GR, brick: RB, sid: W0, parts: [port(4), sm(2.8), big(3.6, { up: 3, curtain: WH }), dr(), bed(5.9, 2)], green: [[1.8, -1, .35, 1], [3.6, -1.1, .5, .6]] }),
  in13: () => ranch({ roof: DS, brick: RB, sid: W0, parts: [bed(7), dr(WH, 'storm'), big(3.8, { up: 3 }), sm(3, { w: 1.1 }), ['brick', 4.2, { h: .85, y: 1.6 }]], green: [...row(-8.6, -4, 6, .45, .55), [2, -1.1, .6, .9], [4.6, -1.1, .6, .8]] }),
  // ---------- Iroquois Drive, south side, from Arrowhead west ----------
  is0: () => more(ranch({ roof: PALE, brick: RB, sid: BE, parts: [bed(5.4), dr(pt('9a3a3a'), 'grille'), gap(1.6), big(3.6, { w: 2.8, up: 2, curtain: WH }), gap(1.5)], green: [[-4.6, -1, .4, .6], [1, -1, .4, .5]] }), k => { flat(k, 9.1, 4); flat(k, 13.2, 4); }),
  is1: () => ranch({ roof: BR, brick: 'brickash', sid: W0, parts: [bed(5.8, 2), dr(pt('9a3630'), 'storm'), big(3.6, { up: 3 }), ['brick', 2.8, { h: .85, y: 1.6 }], port(4)], green: [...row(-1, 3, 6, .55, .9), [5.2, -2.6, 1.6, 2.6]] }),
  // dark brown boards, two tall windows
  is2: () => more(ranch({ roof: BR, brick: BB, sid: pt('6d6052'), parts: [['side', 5.4, { h: 0, board: true }], ['side', 1.8, { w: 1, y: 1.6, h: .7 }], dr(pt('4a3c30'), 'half'), big(3.8, { w: 3, up: 4 }), ['brick', 4.9, { h: .85, y: 1.6 }]], green: [[.4, -2.6, 1, 2.2], [6, -1.4, .9, 1.2]] }), k => { for (const u of [-7.6, -5]) { k.trim(WH, u, F, .4, 2.3, .95, .07, -90, true); k.trim(G, u, F, .48, 2.22, .8, .09, -90); for (const y of [.9, 1.35, 1.8]) k.trim(WH, u, F, y, y + .04, .8, .1, -90); k.trim(WH, u, F, .48, 2.22, .04, .1, -90); } }),
  is3: () => more(ranch({ roof: RR, brick: RB, sid: pt('dedbd2'), parts: [['side', 3.8, { h: 0 }], big(5, { w: 3, up: 4, curtain: WH }), dr(pt('3a2c28'), 'grille'), bed(7)], green: [[-1.6, -1, .4, .5], [4, -1, .4, .5], [6, -1, .4, .5]] }), k => { garage(k, -6.8); shut(k, -2.35, 3, pt('a5504a')); awn(k, .9, 1.7, 2.75, .8, pt('5a3a36')); }),
  is4: () => ranch({ roof: DS, brick: RB, sid: pt('e2dcc6'), parts: [bed(5.6), dr(pt('36383a'), 'storm'), big(3.6, { up: 4, curtain: WH }), ['brick', 3, { h: .95, y: 1.55 }], port(3.9)] }),
  is5: () => ranch({ roof: 'slaterust', brick: RB, sid: BE, parts: [bed(5.4), dr(WH, 'storm'), big(3.7, { up: 3 }), sm(3.6), port(4.1)], green: [[-3.6, -1, .3, .4]] }),
  is6: () => ranch({ roof: BR, brick: RB, sid: W0, parts: [bed(5.3), dr(pt('3b3a38'), 'storm'), big(3.9, { up: 3 }), sm(3), port(4.4, { stuff: true })], green: row(-7, -4.4, 3, .3, .35) }),
  // dark red boards over pale brick, white screen door
  is7: () => ranch({ D: 8.8, roof: OAK, brick: 'brickdust', sid: RED, parts: [bed(6, 2, { w: 1.6 }), dr(WH, 'storm'), big(4.4, { w: 3.7, up: 5, curtain: WH }), ['side', 3.2, { w: 1.1, y: 1.4, h: 1, band: 1.3 }], ['side', 3.3, { w: 1.1, y: 1.4, h: 1 }]], green: [[-8, -1.4, 1, 1.3], [-5.8, -1.4, 1, 1.3], [-1, -1.3, .9, 1.1], [.6, -1.3, .8, 1]] }),
};
