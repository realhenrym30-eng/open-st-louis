// Clayton High School, 1 Mark Twain Circle, and the Center of Clayton beside it. Metres east and north of a point between the two, y above the ground.
// Outlines: OpenStreetMap. Every roof level: 2017 USGS lidar. The Center's glass front beside the entrance was built after that survey, so its height is a guess.
// Materials, window rhythm and the two entrance fronts drawn while looking at Street View (April 2022); the courtyard and the back sides were not seen.
import { Kit, P, mass, sign, ccw } from './parts.js';
const RB = 'redbrick', LS = 'limestone', CC = 'concrete', AL = 'aluminium', DM = 'darkmetal', TAN = 'paint_cdbf9f', TJ = 'paint_a99c80', D = Math.PI / 180, O = [-13560, 2590];
const R = (...q) => q.map(([x, y]) => [x - O[0], y - O[1]]), C = (x, y) => [x - O[0], y - O[1]];
const inside = (r, [x, y]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// Several masses that touch: windows only on walls that are really outside.
function parts(k, L) {
  L = L.map(p => ({ ...p, ring: ccw(p.ring) }));
  for (const p of L) { const r = p.ring; mass(k, r, -1.5, p.h, { wall: RB, trim: CC, parapet: .7, cornice: [.5, .22, CC], ...p.o, skip: (dir, i, len) => { const a = r[i], b = r[(i + 1) % r.length], m = [(a[0] + b[0]) / 2 + Math.cos(dir * D) * .8, (a[1] + b[1]) / 2 + Math.sin(dir * D) * .8]; return L.some(q => q !== p && q.h > p.h - 1 && inside(q.ring, m)) || (p.only && !p.only(dir, len)); } }); }
}
const W = { frame: DM, mull: 4, bars: 2, t: .1, glass: 'glass' }, LOW = { frame: DM, mull: 4, bars: 1, t: .1 };
const WING = { rows: [[.6, 1.5, 2.9, LOW], [4.1, 2.6, 2.9, W], [8.2, 2.6, 2.9, W]], bay: 3.7, piers: [.75, .3, RB], belts: [[3.2, .3, .08, CC]] };
// A glass wall with a metal frame standing on a line a-b.
const glazed = (k, a, b, y0, y1, step = 2.2, fr = AL) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; k.box('glass', ...at(.5), y0, y1, L, .16, { deg: dir }); for (let i = 0; i <= n; i++) k.box(fr, ...at(i / n), y0, y1, .12, .34, { deg: dir }); const m = Math.max(1, Math.round((y1 - y0) / 1.9)); for (let i = 0; i <= m; i++) k.box(fr, ...at(.5), y0 + (y1 - y0) * i / m - .05, y0 + (y1 - y0) * i / m + .05, L, .3, { deg: dir }); };

export function school() {
  const k = new Kit(), low = { rows: [[1, 2, 2.4, W]], bay: 4.4 };
  parts(k, [
    { h: 12.9, ring: R([-13598.8, 2547.8], [-13581, 2538.8], [-13557.5, 2585.2], [-13575.3, 2594.2]), o: WING },                                                        // west wing
    { h: 7.9, ring: R([-13575.3, 2594.2], [-13567, 2590], [-13564.4, 2595.4], [-13572.7, 2599.4]), o: { rows: [[1, 2.2, 1.8, W], [4.6, 2.2, 1.8, W]] } },
    { h: 12.2, ring: R([-13591.1, 2532.6], [-13568.3, 2520], [-13540.5, 2503.5], [-13518, 2492], [-13510.3, 2488.5], [-13499.4, 2509.7], [-13508, 2513.9], [-13524, 2525.7], [-13527.8, 2527], [-13551, 2535.6], [-13572.6, 2544], [-13586.7, 2541.1]), o: WING },   // cross wing
    { h: 4, ring: R([-13572.3, 2512.3], [-13562.8, 2507.3], [-13560.4, 2511.9], [-13540.6, 2502.5], [-13538, 2507], [-13568.3, 2520]), o: low },
    { h: 8.4, ring: R([-13552.5, 2475.4], [-13530.6, 2464.4], [-13527, 2464.2], [-13524, 2465.1], [-13521.6, 2467.3], [-13510.3, 2488.5], [-13518, 2492], [-13533.4, 2500.6], [-13538.1, 2502.8], [-13544.5, 2491.1]), o: { rows: [[5.2, 2, 3.4, W]], bay: 5, piers: [.7, .25, RB] } },
    { h: 12.4, ring: R([-13508, 2513.9], [-13485.1, 2558.4], [-13500.3, 2566.2], [-13524.1, 2529.8]), o: { ...WING, cornice: [.6, .5, AL] } },                           // east wing, towards the circle
    { h: 12.6, ring: R([-13500.3, 2566.2], [-13484.5, 2575.2], [-13477.5, 2580.8], [-13473, 2592.6], [-13476, 2603], [-13505, 2612], [-13500, 2580]), o: { wall: TAN, trim: LS, rows: [] } },      // auditorium
    { h: 7.8, ring: R([-13484.5, 2575.2], [-13465.1, 2584.9], [-13466.3, 2588.9], [-13473, 2592.6], [-13477.5, 2580.8]), o: { wall: TAN, trim: LS, rows: [[.3, 3, 2.4, W]], bay: 3 } },
    { h: 7, ring: R([-13497, 2614.6], [-13476, 2620.4], [-13477.9, 2632.3], [-13494, 2628.1]), o: low },
    { h: 10.5, ring: R([-13544, 2590], [-13518.5, 2571.5], [-13500, 2580], [-13505, 2612], [-13494, 2628.1], [-13495.3, 2636.3], [-13515, 2629.4], [-13516.8, 2633.8], [-13530.4, 2629.5], [-13528.2, 2621.2], [-13535.7, 2618.7], [-13530, 2606]), o: { rows: [[1, 2.2, 2.6, W], [5.6, 2.4, 2.6, W]], bay: 4.2 } },
    { h: 12.1, ring: R([-13555.7, 2609.7], [-13546.5, 2595.5], [-13544, 2590], [-13530, 2606], [-13535.7, 2618.7], [-13538, 2622.2], [-13548, 2620]), o: { rows: [[1, 2.2, 2.6, W], [5.6, 2.4, 2.6, W]], bay: 4.2 } },
    { h: 6, ring: R([-13564.1, 2630.4], [-13553.9, 2633.4], [-13555.1, 2636.8], [-13548.6, 2638.9], [-13545.7, 2629.8], [-13548, 2620], [-13555.7, 2609.7], [-13560.6, 2619.9]), o: low },
  ]);
  // Upper level set back on the cross wing, stair tower and stage tower in tan stone.
  k.box(TAN, ...C(-13566, 2535), 12.2, 15.7, 32, 8, { deg: -24, cap: 'roofing' }); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = -24 * D, t = -14 + i * 4, c = C(-13566, 2535); k.window(c[0] + Math.cos(a) * t - Math.sin(a) * 4 * s, c[1] + Math.sin(a) * t + Math.cos(a) * 4 * s, 13, 1.7, 2.6, -24 + 90 * s, { ...W, t: .1 }); }
  k.box(TAN, ...C(-13495.2, 2561.6), -1.5, 15.7, 17, 6.4, { deg: -27, cap: 'roofing' }); k.box(TAN, ...C(-13492, 2609.5), -1.5, 17.2, 27, 9, { deg: 17, cap: 'roofing' });
  k.box(CC, ...C(-13537, 2490), 8.4, 10.4, 9, 9, { deg: -27, cap: 'roofing' });
  // Tall dark strip of glass between stone fins on the stair tower, facing the circle.
  { const a = -27 * D, c = C(-13495.2, 2561.6), q = (t, o) => [c[0] + Math.cos(a) * o - Math.sin(a) * t, c[1] + Math.sin(a) * o + Math.cos(a) * t]; k.box('darkglass', ...q(0, 8.5), .6, 14.2, .2, 4.6, { deg: -27 }); for (let i = -3; i <= 3; i++) k.box(TJ, ...q(i * .75, 8.75), .4, 14.4, .55, .22, { deg: -27 }); for (let i = 1; i < 9; i++) k.box(TJ, ...q(0, 8.52), i * 1.7 - .02, i * 1.7 + .02, .02, 6.3, { deg: -27 }); }
  // Curved glass corridor around the courtyard.
  const cv = R([-13564.1, 2630.4], [-13560.6, 2619.9], [-13555.7, 2609.7], [-13551.7, 2602.3], [-13546.5, 2595.5], [-13534.3, 2582.2], [-13518.5, 2571.5], [-13506.1, 2565]);
  for (let i = 1; i < cv.length; i++) { glazed(k, cv[i - 1], cv[i], -.3, 3.7, 2, DM); const a = cv[i - 1], b = cv[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], s = n[0] + n[1] > 0 ? 1 : -1; k.prism(AL, [a, b, [b[0] + n[0] * 5 * s, b[1] + n[1] * 5 * s], [a[0] + n[0] * 5 * s, a[1] + n[1] * 5 * s]], 3.7, 4.05, { bottom: true }); }
  // School sign on the lawn by the circle.
  k.box(LS, ...C(-13478, 2540), -1, 1.3, 3.6, .5, { deg: 62 }); sign(k, 'CLAYTON HIGH SCHOOL', C(-13478, 2540)[0] + .27, C(-13478, 2540)[1] - .14, .35, 3.2, .5, -28, { fg: '#4a4438' });
  return k;
}

export function center() {
  const k = new Kit(), T = 17.67, A = T * D, c = Math.cos(A), s = Math.sin(A), BR = { trim: CC, belts: [[2.6, .22, .06, CC], [5.4, .22, .06, CC], [7.4, .22, .06, CC]], cornice: [.4, .25, CC] };
  // u along the long halls, v up the parking side, both turned with the building.
  const at = (x, y, u, v) => { const o = C(x, y); return [o[0] + u * c - v * s, o[1] + u * s + v * c]; };
  parts(k, [
    { h: 8.5, ring: R([-13612, 2603], [-13604.5, 2605.5], [-13568.5, 2618], [-13571.5, 2631], [-13579.5, 2671.5], [-13588.5, 2677.5], [-13594.5, 2697.5], [-13636, 2684], [-13634.5, 2664], [-13626, 2648], [-13630, 2641]), o: { ...BR, rows: [] } },
    { h: 3.4, ring: R([-13619, 2598], [-13616.5, 2588.5], [-13602.5, 2598.5], [-13604.5, 2605.5], [-13612, 2603]), o: { rows: [[.8, 1.8, 2, W]] } },
  ]);
  // Gym at the east: brick box under a low metal gable.
  const hall = (x, y, L, B, eave, ridge, off, m = RB) => { const q = (u, v) => at(x, y, u, v), p = [q(-L / 2, -B / 2), q(L / 2, -B / 2), q(L / 2, B / 2), q(-L / 2, B / 2)]; k.prism(m, p, -1.5, eave, { cap: null }); const e = .6, r0 = q(-L / 2 - e, off), r1 = q(L / 2 + e, off), a = q(-L / 2 - e, -B / 2 - e), b = q(L / 2 + e, -B / 2 - e), d = q(L / 2 + e, B / 2 + e), f = q(-L / 2 - e, B / 2 + e); k.quad(AL, P(...a, eave), P(...b, eave), P(...r1, ridge), P(...r0, ridge)); k.quad(AL, P(...r0, ridge), P(...r1, ridge), P(...d, eave), P(...f, eave));
    const tri = (u, w) => { const z = [P(...q(u, -B / 2), eave), P(...q(u, B / 2), eave), P(...q(u, off), ridge)]; if (w) z.reverse(); k.tri(m, ...z); }; tri(L / 2, false); tri(-L / 2, true);
    for (const y1 of [2.6, 5.4, eave - .5]) k.prism(CC, [q(-L / 2 - .08, -B / 2 - .08), q(L / 2 + .08, -B / 2 - .08), q(L / 2 + .08, B / 2 + .08), q(-L / 2 - .08, B / 2 + .08)], y1, y1 + .22, { bottom: true, cap: null }); };
  hall(-13549.6, 2662.6, 43, 36, 11.6, 13.4, 0);
  // Pool hall at the west: long, with its ridge off centre and glass along the parking lot. Turned a quarter: its length runs up v.
  { const x = -13639.5, y = 2606, q = (u, v) => at(x, y, u, v), L = 61, w0 = -15.5, w1 = 15.5, rg = 3.5, hw = 7.6, hr = 12.4, he = 10, e = .5; k.prism(RB, [q(w0, -L / 2), q(w1, -L / 2), q(w1, L / 2), q(w0, L / 2)], -1.5, hw, { cap: null }); k.prism(RB, [q(w1 - .4, -L / 2), q(w1, -L / 2), q(w1, L / 2), q(w1 - .4, L / 2)], hw, he);
    k.quad(AL, P(...q(w0 - e, L / 2 + e), hw), P(...q(w0 - e, -L / 2 - e), hw), P(...q(rg, -L / 2 - e), hr), P(...q(rg, L / 2 + e), hr)); k.quad('paint_b9a68c', P(...q(rg, L / 2 + e), hr), P(...q(rg, -L / 2 - e), hr), P(...q(w1 + e, -L / 2 - e), he), P(...q(w1 + e, L / 2 + e), he));
    for (const g of [-1, 1]) { const v = g * L / 2, z = [[w0, hw], [w1, hw], [w1, he], [rg, hr]].map(([u, h]) => P(...q(u, v), h)); if (g > 0) z.reverse(); k.quad(RB, ...z); }
    for (let i = 0; i < 6; i++) { const v = -L / 2 + 5.2 + i * 10.1; glazed(k, q(w0 - .1, v - 3.9), q(w0 - .1, v + 3.9), 1, 6.6, 1.95); k.box(RB, ...q(w0 - .4, v + 5.05), -1.5, 7.3, 1.5, 1.3, { deg: T }); } glazed(k, q(-9, -L / 2 - .1), q(9, -L / 2 - .1), 1, 6.8, 2.25); }
  // Low front beside the entrance: limestone wall with the name, then a long glass wall round the corner.
  { const r = R([-13665.5, 2651], [-13661.8, 2636], [-13637, 2643.5], [-13641.5, 2663], [-13650, 2656.5]); k.prism(RB, r, -1.5, 8.2, { cap: 'roofing' }); for (const i of [0, 4]) { const a = r[i], b = r[(i + 1) % r.length]; glazed(k, a, b, .5, 7.2, 1.9); } const a = r[3], b = r[4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]) / D, n = [Math.cos((dir - 90) * D), Math.sin((dir - 90) * D)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], g = n[0] * -1 + n[1] > 0 ? 1 : -1, w = g > 0 ? dir - 90 : dir + 90;
    k.box(LS, m[0] + n[0] * .5 * g, m[1] + n[1] * .5 * g, -1.5, 4.8, L + 3, .9, { deg: dir }); const z = [a[0] + (b[0] - a[0]) * .74 + n[0] * g, a[1] + (b[1] - a[1]) * .74 + n[1] * g]; sign(k, 'THE CENTER OF CLAYTON', ...z, 3.5, L * .55, .8, w, { fg: '#5b5650' }); }
  // Entrance: square glass tower set cornerwise, a wide flat roof, brick piers and a long canopy.
  { const o = C(-13636, 2654), G = 142.5, a = G * D, q = (u, v) => [o[0] + u * Math.cos(a) - v * Math.sin(a), o[1] + u * Math.sin(a) + v * Math.cos(a)], h = 12.3, w = 5.6; k.box('darkglass', ...o, -1, h - .6, w * 2 - .6, w * 2 - .6, { deg: G }); for (const [p, z] of [[[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]], [[-w, -w], [w, -w]]]) glazed(k, q(...p), q(...z), 4.4, h - .6, 1.6, 'white'); for (const u of [-1, 1]) for (const v of [-1, 1]) k.box(RB, ...q(u * w, v * w), -1, h - 2.4, 1.5, 1.5, { deg: G });
    k.box(DM, ...o, h - .6, h - .2, w * 2 + 3.4, w * 2 + 3.4, { deg: G }); k.box(AL, ...o, h - .2, h, w * 2 + 3.8, w * 2 + 3.8, { deg: G }); glazed(k, q(w + .4, -4.6), q(w + .4, 4.6), 0, 3.2, 1.5); k.box('white', ...q(w + 3.4, 0), 3.5, 3.95, 6.4, 22, { deg: G }); for (const v of [-9, -3, 3, 9]) k.cyl(AL, ...q(w + 5.6, v), -.5, 3.5, .16, .16, 10); for (let i = -5; i <= 5; i++) k.cyl(CC, ...q(w + 9, i * 2), -.3, .9, .16, .16, 8); }
  // Rows of roof lights over the ice rink and the gyms.
  for (const [x, y] of [[-13606, 2678], [-13599, 2635]]) { k.box('paint_a7abad', ...at(x, y, 0, 0), 8.5, 9.9, 17, 14, { deg: T, cap: AL }); for (const v of [-7.05, 7.05]) k.box('glass', ...at(x, y, 0, v), 8.9, 9.6, 15, .1, { deg: T }); }
  return k;
}
