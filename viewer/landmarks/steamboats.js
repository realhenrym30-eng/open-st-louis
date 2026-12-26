// Old-time packet steamboats, in place of the barges and boats that the lidar had taken for buildings.
// They are decoration: the boats, their names and their moorings are made up. u: towards the bow, v: left, y: metres above the water.
import { Kit, P, face, sign } from './parts.js';

const W = 'white';
// Deck outline: straight sides, rounded or pointed bow, square stern.
const shape = (a, b, h, bow) => { const r = [[a, -h]]; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; r.push([b - bow + Math.sin(t) * bow, -h * Math.cos(t) ** .8]); } for (let i = 5; i >= 0; i--) { const t = i / 6 * Math.PI / 2; r.push([b - bow + Math.sin(t) * bow, h * Math.cos(t) ** .8]); } r.push([a, h]); return r; };
const pole = (k, m, u, v, y0, y1, r) => k.bar(m, [u, v, y0], [u, v, y1], r, 5);

function wheel(k, u, v, y, R, w, m) {   // axle runs across the boat
  const n = 14; for (const e of [-1, 0, 1]) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, q = (t, r) => [u + Math.cos(t) * r, v + e * w / 2, y + Math.sin(t) * r]; k.bar(m, [u, v + e * w / 2, y], q(a, R), .07, 4); for (const r of [R * .97, R * .66]) k.bar(m, q(a, r), q(b, r), .08, 4); }
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); k.quad(m, ...[[R * .72, -1], [R, -1], [R, 1], [R * .72, 1]].map(([r, e]) => P(u + c * r, v + e * w / 2, y + s * r))); k.quad(m, ...[[R * .72, 1], [R, 1], [R, -1], [R * .72, -1]].map(([r, e]) => P(u + c * r, v + e * w / 2, y + s * r))); }
  k.bar('darkmetal', [u, v - w / 2 - .5, y], [u, v + w / 2 + .5, y], .2, 8);
}

// L: length of the hull; side: side wheels instead of a stern wheel; accent: colour of wheel and trim.
export function steamboat(k, { L = 66, side = false, accent = 'red', name = '', stacks = 15 } = {}) {
  const a = -L / 2, b = L / 2, h = L * .098, cab = a + (side ? 3 : 7), fore = b - L * .2, Y = [1.15, 4.7, 7.9, 10.7];
  // Hull and main deck.
  k.prism(W, shape(a + 1, b - .6, h - .9, L * .2), -1.2, .95); k.prism(accent, shape(a + .9, b - .5, h - .8, L * .2), -.1, .16); k.prism('wood', shape(a, b, h, L * .17), .9, Y[0]);
  // Three storeys of cabins, each deck shorter than the one below, with open galleries round them.
  const decks = [[cab, fore, h - 1.7], [cab + 1.5, fore - 1, h - 2], [cab + L * .16, fore - L * .13, h - 3.3]];
  decks.forEach(([u0, u1, w], i) => {
    const y = Y[i], top = Y[i + 1], roof = i < 2 ? h - (i ? .5 : 0) : w + .9, r0 = i < 2 ? u0 - 2.5 : u0 - 1, r1 = i < 2 ? u1 + (i ? 2.5 : L * .08) : u1 + 1.2;
    k.box(W, (u0 + u1) / 2, 0, y, top, u1 - u0, w * 2); k.prism(i < 2 ? 'wood' : 'paint_b9bdb6', shape(r0, r1, roof, i < 2 ? 3.5 : 1.5), top - .16, top); k.prism(accent, shape(r0 - .04, r1 + .04, roof + .04, i < 2 ? 3.5 : 1.5), top - .24, top - .15);
    // Doors and windows along both sides.
    const n = Math.round((u1 - u0) / 2.7); for (const e of [-1, 1]) for (let j = 0; j < n; j++) { const u = u0 + (j + .5) * (u1 - u0) / n, door = j % 2 === 0; k.trim(door ? 'wood' : 'darkglass', u, e * w, y + (door ? .05 : .95), y + 2.15, door ? .95 : 1.05, .05, e * 90); k.trim(W, u, e * w, y + 2.2, y + 2.34, 1.25, .1, e * 90); }
    k.trim('darkglass', u1, 0, y + .1, y + 2.2, 1.8, .05, 0); for (const e of [-1, 1]) k.trim('darkglass', u1, e * w * .55, y + .9, y + 2.1, 1.1, .05, 0);
    if (i > 1) return;
    // Slim posts, scalloped trim and railings of the galleries.
    const m = Math.round((r1 - 3.5 - r0) / 3); for (const e of [-1, 1]) { const v = e * (roof - .22); for (let j = 0; j <= m; j++) { const u = r0 + .2 + j * (r1 - 3.9 - r0) / m; pole(k, W, u, v, y, top - .16, .06); if (j < m) { const s = (r1 - 3.9 - r0) / m; k.bar(W, [u, v, top - .75], [u + s * .22, v, top - .3], .035, 3); k.bar(W, [u + s, v, top - .75], [u + s * .78, v, top - .3], .035, 3); } } if (i) for (const g of [.35, .7, 1.02]) k.bar(W, [r0 + .2, v, y + g], [r1 - 3.7, v, y + g], .035, 4); }
    for (let j = 0; j < 5; j++) k.box('lampglass', r0 + 2 + j * (r1 - r0 - 7) / 4, 0, top - .32, top - .25, .5, roof * 1.86);
  });
  // Hurricane deck railing, pilothouse with windows all round.
  const [t0, t1, tw] = decks[2], ph = t1 - 3.2; for (const e of [-1, 1]) for (const g of [.4, .85]) k.bar(W, [cab - .5, e * (h - .8), Y[2] + g], [fore - 1, e * (h - .8), Y[2] + g], .035, 4);
  k.box(W, ph, 0, Y[3], Y[3] + 1.05, 3.6, 3.8); k.box('glass', ph, 0, Y[3] + 1.05, Y[3] + 2.35, 3.4, 3.6); for (const x of [-1, 0, 1]) for (const e of [-1, 1]) { pole(k, W, ph + x * 1.72, e * 1.82, Y[3] + 1, Y[3] + 2.4, .07); if (x) pole(k, W, ph + x * 1.72, e * .6, Y[3] + 1, Y[3] + 2.4, .05); }
  k.box(W, ph, 0, Y[3] + 2.35, Y[3] + 2.6, 4.3, 4.5); k.lathe(accent, ph, 0, [[2, Y[3] + 2.6], [1.5, Y[3] + 3.05], [.5, Y[3] + 3.4], [.12, Y[3] + 3.5], [.2, Y[3] + 3.8], [0, Y[3] + 4]], 12);
  // Twin chimneys with flared crowns, joined by a brace.
  const su = fore - 2.2, sv = h * .52, ty = Y[2] + stacks; for (const e of [-1, 1]) { k.lathe('black', su, e * sv, [[.62, Y[2] - .2], [.62, ty - 1.4], [.8, ty - 1.3], [.62, ty - 1.15], [.66, ty - .8], [1.2, ty], [1.05, ty], [.5, ty - .7]], 16); k.lathe(accent, su, e * sv, [[.66, Y[2] + stacks * .5], [.74, Y[2] + stacks * .5 + .1], [.66, Y[2] + stacks * .5 + .2]], 14); k.bar('darkmetal', [su, e * sv, ty - 2], [su - 9, e * (h - 1), Y[2] + .2], .03, 3); k.bar('darkmetal', [su, e * sv, ty - 2], [su + 6, e * (h - 2.5), Y[1] + .2], .03, 3); } k.bar('gold', [su, -sv, ty - 2.8], [su, sv, ty - 2.8], .07, 5); k.sphere('gold', su, 0, ty - 2.8, .34);
  // Grand stair, landing stage held out over the bow, jackstaff.
  for (const e of [-1, 1]) for (let i = 0; i < 9; i++) k.box(W, fore + 4.3 - i * .36, e * 1.5, Y[0] + i * .39, Y[0] + i * .39 + .1, .4, 1.6);
  const bu = b - L * .085; pole(k, W, bu, 0, Y[0], 10.5, .13); const st = [b + 9, 2.4, 3.6]; k.bar('wood', [bu - 1, 2.2, 2.2], st, .1, 4); k.bar('wood', [bu - 1, 3.5, 2.2], [b + 9, 3.7, 3.6], .1, 4); for (let i = 0; i <= 12; i++) { const t = i / 12, u = bu - 1 + t * (b + 10 - bu); k.box('wood', u, 2.85 + t * .2, 2.2 + t * 1.4, 2.28 + t * 1.4, .95, 1.4); } for (const v of [2.2, 3.5]) k.bar('darkmetal', [bu, 0, 10.2], [b + 5, v, 3.05], .03, 3);
  pole(k, W, b - 1.4, 0, Y[0], 13.5, .08); k.sphere('gold', b - 1.4, 0, 13.6, .2); pole(k, W, cab - 1, 0, Y[2], Y[2] + 6.5, .06);
  // Wheels: one behind the stern, or one in a big round box on each side.
  if (side) for (const e of [-1, 1]) { const u = -L * .03, R = 4.6, y = 3.1, v = e * (h + 1.35); wheel(k, u, v, y, R, 2.2, accent); face(k, u, e * (h + 2.65), 0, e * 90, s => { const arc = r => Array.from({ length: 17 }, (_, i) => { const t = i / 16 * Math.PI; return [Math.cos(t) * r, y + Math.sin(t) * r]; }), A = arc(R + .5), B = arc(R * .5); for (let i = 0; i < 16; i++) { s.quad(W, P(A[i][0], 0, A[i][1]), P(A[i + 1][0], 0, A[i + 1][1]), P(B[i + 1][0], 0, B[i + 1][1]), P(B[i][0], 0, B[i][1])); s.quad(W, P(A[i + 1][0], 0, A[i + 1][1]), P(A[i][0], 0, A[i][1]), P(B[i][0], 0, B[i][1]), P(B[i + 1][0], 0, B[i + 1][1])); s.quad(W, P(A[i][0], 2.7, A[i][1]), P(A[i + 1][0], 2.7, A[i + 1][1]), P(A[i + 1][0], 0, A[i + 1][1]), P(A[i][0], 0, A[i][1])); s.bar(accent, [A[i][0], -.03, A[i][1]], [A[i + 1][0], -.03, A[i + 1][1]], .1, 4); } }); }
  else { const u = a - 3.4; wheel(k, u, 0, 2.7, 3.7, h * 1.55, accent); for (const e of [-1, 1]) { k.bar(W, [a + 3, e * h * .86, Y[0] + .3], [u - .5, e * h * .86, 2.7], .26, 4); k.bar(W, [a + 5, e * h * .86, Y[1]], [u, e * h * .86, 2.9], .1, 4); } }
  if (name) for (const e of [-1, 1]) sign(k, name, (cab + fore) / 2, e * (h - 1.7 + .12), Y[1] - .85, Math.min(16, name.length * .8), .62, e * 90, { fg: '#8f2620', glow: .25 });
  return k;
}

// Boats as [x, y, turned to, options] in map metres.
const RED = 'red', GREEN = 'paint_2f5d48', BLUE = 'paint_2d4a70';
export const FLEET = {
  levee: [[602, -552, 74, { L: 62, accent: RED, name: 'PRAIRIE BELLE' }], [636, -455, 71, { L: 74, side: true, accent: BLUE, name: 'RIVER QUEEN' }], [694, -290, 74, { L: 66, accent: GREEN, name: 'CLARA MAY' }], [724, -195, 72, { L: 60, accent: RED, name: 'EVENING STAR' }], [766, -70, 71, { L: 76, side: true, accent: RED, name: 'GRAND LEVEE' }], [798, 60, 78, { L: 64, accent: BLUE, name: 'BLUE HERON' }], [962, -470, 70, { L: 72, accent: RED, name: 'MISS ADELINE' }], [1010, 40, 254, { L: 66, side: true, accent: GREEN, name: 'WILLOW BEND' }]],
  south: [[-478, -3220, 53, { L: 64, accent: RED }], [-362, -3050, 58, { L: 70, side: true, accent: GREEN }], [-248, -2820, 62, { L: 62, accent: BLUE }], [-158, -2650, 62, { L: 66, accent: RED }], [-78, -2500, 62, { L: 74, side: true, accent: RED }], [54, -2200, 64, { L: 60, accent: GREEN }], [150, -1980, 63, { L: 66, accent: BLUE }], [254, -1760, 68, { L: 72, side: true, accent: RED }], [330, -2420, 63, { L: 70, accent: RED }]],
  north: [[928, 1540, 95, { L: 66, accent: RED }], [912, 1660, 97, { L: 72, side: true, accent: BLUE }], [828, 2290, 90, { L: 62, accent: GREEN }], [826, 2400, 90, { L: 66, accent: RED }], [1080, 1080, 88, { L: 74, side: true, accent: RED }]],
};
const fleet = (key, at) => () => { const list = FLEET[key], one = b => () => { const k = new Kit(); k.big = true; face(k, b[0] - at[0], b[1] - at[1], 0, b[2] - 90, s => steamboat(s, b[3])); return k; }, f = () => one(list[0])(); f.pieces = list.map(one); return f; };
export const levee = fleet('levee', [700, -250])(), south = fleet('south', [-100, -2500])(), north = fleet('north', [900, 1700])();
