// Reed Elementary School, 9060 Ladue Road. Local metres: u east, v north, y above the ground beside it.
// Outline, wall heights and roof ridges: 2017 USGS lidar (the outline was found in that survey, the building is not in OpenStreetMap).
// Materials and window style drawn while looking at Street View; window counts, doors and the courtyard sides are guesses.
import { Kit } from './parts.js';
const RB = 'redbrick', TB = 'buffbrick', WH = 'white', RF = 'paint_7b726b', FL = 'roofing', DK = 'darkmetal', Y = -2;
const WIN = { frame: 'white', mull: 2, bars: 2, t: .14 };
// A row of windows along a straight wall, from a to b.
const row = (k, a, b, dir, y, w, h, gap = 4, o = WIN) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(L / gap)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; k.window(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y, w, h, dir, o); } };
const block = (k, m, u0, u1, v0, v1, top) => k.box(m, (u0 + u1) / 2, (v0 + v1) / 2, Y, top, u1 - u0, v1 - v0);
const flat = (k, m, u0, u1, v0, v1, top) => { block(k, m, u0, u1, v0, v1, top - .3); k.box(FL, (u0 + u1) / 2, (v0 + v1) / 2, top - .3, top - .12, u1 - u0 - .3, v1 - v0 - .3); k.box(WH, (u0 + u1) / 2, (v0 + v1) / 2, top - .5, top - .22, u1 - u0 + .3, v1 - v0 + .3); };
const pitched = (k, m, u0, u1, v0, v1, eave, ridge, axis) => { block(k, m, u0, u1, v0, v1, eave); k.gable(RF, m, u0, u1, v0, v1, eave, ridge, axis, .5); };

export function reed() {
  const k = new Kit();
  // Gym: tan-brown brick box on the west, a big blind arch in its long wall and white downspouts.
  pitched(k, TB, -21, -.5, -8, 18.5, 8.3, 10.7, 'v');
  k.window(-21, 5.2, .2, 11, 6.6, 180, { arch: true, glass: TB, frame: RB, t: .5, depth: .1 });
  for (const v of [-7.4, -2.6, 13, 17.9]) k.box(WH, -21.1, v, 0, 8.2, .16, .2);
  k.box(WH, -21.4, 5.2, 8, 8.22, .2, 27.4);
  // North-west wing, its gable end towards Ladue Road.
  pitched(k, RB, -11.5, 1.2, 18.5, 43, 6.4, 9.1, 'v');
  row(k, [-11.5, 19], [-11.5, 42.5], 180, .9, 1.9, 2.2); row(k, [1.2, 30], [1.2, 42.5], 0, .9, 1.9, 2.2); row(k, [-11, 43], [.8, 43], 90, .9, 1.7, 2.2, 3.7);
  k.window(-5.15, 43, 6, 1.4, 1.4, 90, { round: true, frame: 'white', t: .16 });
  // Two-storey middle building, ridge running east to west, with a flat part behind it.
  pitched(k, RB, 1.2, 29.5, 16, 29.5, 10.4, 12.9, 'u'); flat(k, RB, 1.2, 29.5, 8.5, 16, 10.3);
  for (const y of [1, 5.8]) { row(k, [1.8, 29.5], [12, 29.5], 90, y, 1.8, 2.2, 3.3); row(k, [18.6, 29.5], [28.9, 29.5], 90, y, 1.8, 2.2, 3.3); row(k, [1.8, 8.5], [29, 8.5], -90, y, 1.8, 2.2, 3.8); }
  // Brick pavilion with a gable over the entrance, white trim.
  block(k, RB, 12.2, 18.4, 29.4, 31.2, 8.6); k.gable(RF, RB, 12.2, 18.4, 26, 31.2, 8.6, 11, 'v', .4);
  k.window(15.3, 31.2, .05, 3.6, 2.9, 90, { glass: 'shopglass', frame: 'white', mull: 3, bars: 1, t: .22 }); k.window(15.3, 31.2, 5.2, 2.6, 2.4, 90, { arch: true, frame: 'white', mull: 3, bars: 2, t: .2 });
  k.box(WH, 15.3, 32.4, 3.15, 3.45, 5, 2.4); for (const u of [13.1, 17.5]) k.box(WH, u, 33.3, -.3, 3.15, .3, .3);
  // East wing.
  block(k, RB, 29.5, 42, 16.5, 42, 6.8); k.hip(RF, 29.5, 42, 16.5, 42, 6.8, 9.4, .5, .5);
  row(k, [42, 17], [42, 41.5], 0, .9, 1.9, 2.2); row(k, [30, 42], [41.5, 42], 90, .9, 1.7, 2.2, 3.7); row(k, [29.5, 31], [29.5, 41.5], 180, .9, 1.9, 2.2);
  // South-west wing with a flat classroom strip along its east side.
  pitched(k, RB, -14, -.5, -42.5, -8, 6.4, 8.1, 'v'); flat(k, RB, -.5, 9.2, -42, -25, 5.4);
  row(k, [-14, -42], [-14, -9], 180, .9, 2.4, 2.1); row(k, [-13.5, -42.5], [-1, -42.5], -90, .9, 1.9, 2.1); row(k, [9.2, -41.5], [9.2, -25.5], 0, .9, 2.4, 2.1);
  // South-east building: flat glass link, then a wing with its own pitched roof.
  flat(k, 'shopglass', -.5, 17, -24.8, -5.4, 5.7); for (const v of [-24.8, -5.4]) for (let u = 1; u < 17; u += 2) k.box(WH, u, v, 0, 5.3, .12, .16);
  pitched(k, RB, 17, 33, -25, -5, 6.2, 8.3, 'v');
  row(k, [33, -24.5], [33, -5.5], 0, .9, 2.2, 2.1); row(k, [17.5, -25], [32.5, -25], -90, .9, 2.2, 2.1); row(k, [32.5, -5], [17.5, -5], 90, .9, 2.2, 2.1);
  // Glass link across the front of the courtyard, between the gym and the middle building.
  flat(k, 'shopglass', -.5, 3, -5.4, 8.5, 4.2); for (let v = -4.6; v < 8.4; v += 2) k.box(WH, 3, v, 0, 3.8, .16, .12);
  k.box(DK, 20, 12, 10.2, 11.5, 3.4, 2.4); k.box(DK, 8, 12, 10.2, 11.3, 2.6, 2.2);
  return k;
}
