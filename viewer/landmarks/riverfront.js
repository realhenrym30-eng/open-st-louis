// Beside the Arch grounds: the Old Cathedral and the covered footbridge at Walnut Street.
import { Kit, D, rect, face, sign, mass } from './parts.js';
import { plate } from './washu.js';
const S = 'buffstone', GREEN = 'paint_3f7f68', DARK = 'paint_3a3b3f', GOLD = 'gold';

// u runs along Walnut Street (east), v away from it (north). The front faces south, towards Walnut Street.
export function oldCathedral() {
  const k = new Kit(), eave = 11.6, c = .45, fv = -15.55, back = -12.4;
  // Body: nave, wider rear end, and the front block with a recessed porch.
  k.prism(S, rect(-11.3, 12.9, -8.4, 18.5), -3, eave, { cap: null }); k.prism(S, rect(-11.9, 13.7, 18.4, 25.5), -3, eave, { cap: null });
  k.gable('roofing', S, -11.3, 12.9, -8.4, 25.4, eave, 14.7, 'v', .1); for (const [a, b, u0, u1] of [[-8.4, 18.4, -11.3, 12.9], [18.4, 25.5, -11.9, 13.7]]) for (const [u, e] of [[u0, -1], [u1, 1]]) { k.box(S, u + e * .12, (a + b) / 2, eave - .9, eave - .5, .5, b - a); k.box(S, u, (a + b) / 2, eave - .5, eave + .5, .5, b - a); k.box(S, u + e * .06, (a + b) / 2, -.1, .9, .4, b - a); }
  const px = 6.35; k.prism(S, rect(-12, c - px, fv, -8.2), -3, 12.6, { cap: 'roofing' }); k.prism(S, rect(c + px, 13.3, fv, -8.2), -3, 12.6, { cap: 'roofing' }); k.prism(S, rect(c - px, c + px, back, -8.2), -3, 12.6, { cap: 'roofing' }); k.box(S, c, (fv + back) / 2, 8.9, 12.6, px * 2, back - fv, { cap: 'roofing' }); k.box(S, c, -10.6, 12.6, 13.4, 13.4, 4.6, { cap: 'roofing' });
  k.box('granite', c, -14.8, -3, .75, 14.4, 5.2);
  // Front steps, three doors, three upper windows.
  for (let i = 0; i < 4; i++) k.box('granite', c, -17.5 - i * .36, -3, .6 - i * .17, 9, .4);
  face(k, c, back, 0, -90, s => { for (const x of [-4.05, 0, 4.05]) { const w = x ? 1.75 : 2.1, h = x ? 2.95 : 3; s.box(S, x, -.06, .75, h + .95, w + .6, .2); s.box('wood', x, -.15, .75, h + .7, w, .08); for (const e of [-.25, .25]) for (const y of [1, 1.85, 2.7]) s.box('paint_9a7440', x + e * w, -.21, y, y + .68, w * .36, .05); s.box(DARK, x, -.2, .75, h + .7, .05, .05); if (!x) s.window(0, -.17, 3.85, 2.1, 1.05, -90, { arch: true, frame: S, t: .2, mull: 4, bars: 1 }); s.window(x, -.02, 5.45, 1.9, 2.45, -90, { frame: 'white', t: .14, mull: 4, bars: 4 }); s.box(S, x, -.1, 5.05, 5.28, 2.6, .3); if (!x) s.box(S, 0, -.06, 4.65, 5.02, 2.3, .16); } });
  // Four plain round columns, built of drums, carrying the entablature and pediment.
  for (const x of [-6.15, -2.05, 2.05, 6.15]) { const u = c + x, v = -16.55; k.box(S, u, v, .75, .95, 1.5, 1.5); k.lathe(S, u, v, [[.72, .95], [.72, 1.15], [.62, 1.25], [.61, 4], [.52, 8.35], [.52, 8.42], [.68, 8.66]], 22); for (let y = 2; y < 8.2; y += .78) { const r = y < 4 ? .615 : .61 - (y - 4) / 4.35 * .09; k.lathe('paint_8f7f60', u, v, [[r + .004, y], [r + .004, y + .03]], 22); } k.box(S, u, v, 8.66, 8.9, 1.45, 1.45); }
  k.box(S, c, -16, 8.9, 9.35, 13.9, 2.5); k.box(S, c, -15.95, 9.35, 10.4, 13.8, 2.4); k.box(S, c, -16.05, 10.4, 10.62, 14.6, 3); k.box(S, c, -16.1, 10.62, 10.86, 15.1, 3.3);
  face(k, c, -17.2, 0, -90, s => { plate(s, S, [[-7.2, 10.86], [7.2, 10.86], [0, 13.05]], [], .12, -1.7 + 1.6); plate(s, S, [[-7.55, 10.84], [0, 13.14], [7.55, 10.84], [7.55, 11.16], [0, 13.48], [-7.55, 11.16]], [], .9, -.55); });
  k.gable('roofing', S, c - 7.3, c + 7.3, -16.9, -11, 10.9, 13.2, 'v', 0);
  sign(k, 'DEO UNI ET TRINO', c, -17.17, 9.5, 8.6, .72, -90, { fg: '#d9b65a', glow: .15 }); sign(k, 'יהוה', c, -17.36, 11.25, 1.9, .8, -90, { fg: '#d9b65a', glow: .15 });
  // Wings of the front: lunettes, plaques, cornice and corner strips.
  for (const [a, b] of [[-12, c - px], [c + px, 13.3]]) { const m = (a + b) / 2, w = b - a; k.box(S, m, fv, 10.4, 10.62, w + .2, .5); k.box(S, m, fv, 10.62, 10.86, w + .4, .9); k.box(S, m, fv, 12.45, 12.65, w + .15, .4); k.box(S, m, fv, -.2, .9, w + .1, .36);
    face(k, m, fv, 0, -90, s => { const arc = r => Array.from({ length: 13 }, (_, i) => { const t = Math.PI - i / 12 * Math.PI; return [Math.cos(t) * r, 7 + Math.sin(t) * r]; }); plate(s, 'white', arc(1.06), [], .06); plate(s, 'darkglass', arc(.94), [], .08); for (const t of [45, 90, 135]) s.bar('white', [0, -.1, 7], [Math.cos(t * D) * .94, -.1, 7 + Math.sin(t * D) * .94], .03, 4); plate(s, S, [...arc(1.38), ...arc(1.08).reverse()], [], .14); s.box(S, 0, -.05, 6.75, 6.95, 2.9, .24); s.box('paint_7c7358', 0, -.03, 2.1, 3.1, .85, .1); for (const e of [-1, 1]) s.box(S, e * (w / 2 - .3), -.02, .9, 10.4, .6, .14); }); }
  for (const [u, e] of [[-12, 180], [13.3, 0]]) { k.box(S, u, -11.9, 10.4, 10.86, .7, 7.3); k.window(u, -11.9, 3.4, 1.5, 4.6, e, { arch: true, frame: S, t: .3, mull: 2, bars: 5, depth: .14 }); }
  // Long arched windows down both sides.
  k.along(-11.3, 18.2, -11.3, -8.2, 5, (u, v, d) => k.window(u, v, 3.3, 1.9, 5.6, d, { arch: true, frame: 'white', t: .16, mull: 4, bars: 7, depth: .1 })); k.along(12.9, -8.2, 12.9, 18.2, 5, (u, v, d) => k.window(u, v, 3.3, 1.9, 5.6, d, { arch: true, frame: 'white', t: .16, mull: 4, bars: 7, depth: .1 })); for (const u of [-6, .9, 7.8]) k.window(u, 25.5, 4, 1.6, 3.6, 90, { arch: true, frame: S, t: .2, mull: 2, bars: 4 });
  // Tower: clock stage, belfry with green louvres, dark spire, gold ball and cross.
  const t = -10.4; k.box(S, c, t, 12.6, 17.7, 5.7, 5.5); k.box(S, c, t, 17.4, 17.7, 6.05, 5.85); k.box(S, c, t, 17.7, 18, 5.6, 5.4); k.box(S, c, t, 18, 23.1, 5, 4.8); k.box(S, c, t, 22.9, 23.15, 5.3, 5.1); k.box(DARK, c, t, 23.15, 23.5, 5.9, 5.7);
  for (const a of [0, 90, 180, 270]) { const h = a % 180 ? [2.75, 2.4] : [2.85, 2.5], q = r => [c + Math.cos(a * D) * r, t + Math.sin(a * D) * r]; face(k, ...q(h[0]), 0, a, s => { s.window(0, 0, 14.75, 1.5, 1.5, -90, { round: true, glass: 'black', frame: S, t: .14, depth: .1 }); for (let i = 0; i < 12; i++) { const b = i * 30 * D; s.bar(GOLD, [Math.cos(b) * .5, -.07, 15.5 + Math.sin(b) * .5], [Math.cos(b) * .66, -.07, 15.5 + Math.sin(b) * .66], .035, 4); } s.bar(GOLD, [0, -.09, 15.5], [.3, -.09, 15.72], .035, 4); s.bar(GOLD, [0, -.09, 15.5], [-.05, -.09, 16.05], .028, 4); });
    face(k, ...q(h[1]), 0, a, s => { s.window(0, 0, 18.7, 1.55, 3.2, -90, { arch: true, glass: GREEN, frame: S, t: .24, bars: 1, depth: .14 }); for (let y = 18.85; y < 21.2; y += .2) s.box(GREEN, 0, -.07, y, y + .07, 1.5, .1); s.bar(GREEN, [0, -.1, 18.7], [0, -.1, 21.9], .05, 4); s.box(S, 0, -.08, 18.3, 18.5, 2.3, .24); for (const e of [-1, 1]) s.box(S, e * 2.2, -.03, 18, 22.9, .5, .12); }); }
  k.lathe(DARK, c, t, [[2.7, 23.5], [1.95, 24.3], [1.72, 24.9], [.16, 33]], 8, { smooth: false, from: 22.5, to: 382.5 }); for (const a of [0, 90, 180, 270]) face(k, c + Math.cos(a * D) * 1.75, t + Math.sin(a * D) * 1.75, 0, a, s => { s.box(DARK, 0, .1, 24.2, 25.4, .8, .7); s.gable(DARK, DARK, -.5, .5, -.3, .8, 25.4, 25.85, 'v', .04); for (let y = 24.4; y < 25.3; y += .18) s.box('paint_5c5e63', 0, -.27, y, y + .06, .55, .06); });
  k.sphere(GOLD, c, t, 33.4, .5); k.box(GOLD, c, t, 33.8, 35.9, .13, .13); k.box(GOLD, c, t, 34.95, 35.09, 1.25, .13);
  // Railings, planters and the low terrace building behind and beside the church.
  for (const e of [-1, 1]) { k.railing('black', [[c + e * 4.6, -18.7], [c + e * 7.4, -18.7], [c + e * 7.4, -16.4]], .1, 1.1, .3, .018); k.lathe(S, c + e * 3.4, -19.3, [[.35, 0], [.3, .2], [.75, .75], [.8, .9], [.68, .9]], 12); k.sphere('shrubleaf', c + e * 3.4, -19.3, 1.15, .55, { scale: [1, 1.3, 1] }); }
  mass(k, [[27.5, 34.2], [-15, 34.6], [-15.1, 28.6], [-15.2, 25.6], [13.8, 25.6], [13.8, 18.4], [13, 18.4], [13, -8.2], [21.7, -8.3], [21.6, -12], [26.9, -12]], -5, 2.5, { wall: S, trim: S, parapet: .4, roof: 'concrete', cornice: [.4, .15] });
  return k;
}

// The mapped shape over the highway is a roof above the footway, not a building: the lidar saw it 4.4 m above street level.
export function walnutFootbridge() {
  const k = new Kit(), L = 11.85, W = 2.12, M = 'darkmetal';
  k.box('concrete', 0, 0, -.75, .06, L * 2 + 5, W * 2 + .3); for (const e of [-1, 1]) { k.box('concrete', 0, e * (W + .1), -1.15, .16, L * 2 + 2, .3); k.box('concrete', e * (L + 1.2), 0, -5, -.7, 1, W * 2 + .4); k.railing(M, [[-L - 2.3, e * W], [L + 2.3, e * W]], .12, 1.15, .16, .018); }
  for (let i = 0; i <= 6; i++) { const u = -L + .3 + (L * 2 - .6) * i / 6; for (const e of [-1, 1]) k.box(M, u, e * (W - .12), 0, 4.05, .16, .16); k.box(M, u, 0, 3.9, 4.1, .14, W * 2); }
  for (const e of [-1, 1]) k.box(M, 0, e * (W - .12), 3.9, 4.12, L * 2, .16); k.box('aluminium', 0, 0, 4.12, 4.4, L * 2 + .3, W * 2 + .2); for (let i = 0; i < 5; i++) k.box('lampglass', -L + (i + .5) * L * 2 / 5, 0, 4.06, 4.12, .9, .12);
  return k;
}
