// Default types for the ordinary blocks of downtown St. Louis: old warehouses, terracotta shops, office blocks of every decade, new flats, showrooms, theatres.
// Outline, place and height are the measured ones; which type a building gets is a guess (scripts/defaults.py, `downtown`), and the look is illustrative. Kept light: there are hundreds.
import { Kit, P, offset, sign } from './parts.js';
import { fronts } from './clayton.js';
import { skin, walls } from './towers.js';
import { rng } from './hoods.js';
const RB = 'redbrick', BB = 'brownbrick', BF = 'buffbrick', GB = 'greybrownbrick', LS = 'limestone', TC = 'terracotta', WH = 'white', DM = 'darkmetal', CC = 'concrete', AL = 'aluminium', pt = c => 'paint_' + c;
const ext = r => { const u = r.map(p => p[0]), v = r.map(p => p[1]); return [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)]; };
const main = (k, r, fn) => { const [a, b] = ext(r), o = { min: Math.min(4, (b - a) * .3), turn: 40 }; let best = null; fronts(k, r, (s, L, i) => { if (!best || L > best[1]) best = [i, L]; }, o); if (best) fronts(k, r, (s, L, i) => { if (i === best[0]) fn(s, L); }, o); };
const lid = (k, r, H, m, cap = LS, p = .7) => { k.prism('roofing', offset(r, -.2), H - .3, H, {}); walls(k, r, W => { W.band(m, H - .1, H + p, .02, -.3); W.band(cap, H + p - .15, H + p, .08, -.35, .08); }); };
const cornice = (k, r, y, h, d, m) => walls(k, r, W => { W.band(m, y - h, y - h * .45, d * .5, -.1, d * .5); W.band(m, y - h * .45, y, d, -.1, d); });
const teeth = (s, m, L, y, step = 1, w = .3, h = .5, d = .35) => { const n = Math.min(60, Math.max(3, Math.round(L / step))); for (let i = 0; i < n; i++) s.box(m, (i + .5 - n / 2) * L / n, -d / 2, y, y + h, w, d); };
const shops = (s, L, y, fr, sill = .5, step = 5.5) => { const n = Math.max(1, Math.round(L / step)), w = L / n; for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * w; s.trim(fr, x, 0, 0, y, w * .84, .1, -90); s.trim('shopglass', x, 0, sill, y - .2, w * .84 - .3, .14, -90); for (const q of [-.21, .21]) s.trim(fr, x + q * w, 0, sill, y - .2, .09, .17, -90); } return [n, w]; };
const entry = (s, x, m, w = 2.4, h = 3.4) => { s.trim(m, x, 0, 0, h, w, .3, -90); s.trim('darkglass', x, 0, .1, h - .5, w - .7, .34, -90); s.trim(m, x, 0, .1, h - .5, .1, .38, -90); };
const inside = (r, [x, y]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// Something on the roof, only where the roof really is: a lift house, plant, or the old wooden water tank on legs.
const roof = (k, r, H, seed, wall, tank) => {
  const [a, b, c, d] = ext(r), W = b - a, D = d - c, ok = (u, v, w, e) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([p, q]) => inside(r, [u + p * (w / 2 + .8), v + q * (e / 2 + .8)]));
  const g = i => Math.abs(Math.sin(seed % 9973 * 1.7 + i * 12.9) * 43758.5) % 1, u = a + W * (.3 + .4 * g(1)), v = c + D * (.45 + .3 * g(2)), w = Math.min(6, W * .3), e = Math.min(5, D * .25);
  if (w > 2 && e > 2 && ok(u, v, w, e)) k.box(wall, u, v, H, H + 3, w, e, { cap: 'roofing' });
  for (let i = 0; i < Math.min(4, W * D / 260); i++) { const x = a + W * (.15 + .7 * g(i + 5)), y = c + D * (.12 + .7 * g(i + 11)); if (ok(x, y, 2, 1.6) && Math.hypot(x - u, y - v) > w * .7 + 2) k.box(AL, x, y, H, H + 1.3, 2, 1.6); }
  const x = a + W * (g(3) < .5 ? .2 : .8), y = c + D * .3; if (tank && W > 13 && D > 13 && ok(x, y, 4, 4) && Math.hypot(x - u, y - v) > w * .7 + 3) { for (const p of [-1.2, 1.2]) for (const q of [-1.2, 1.2]) k.box(DM, x + p, y + q, H, H + 3.4, .18, .18); k.cyl(pt('6f6152'), x, y, H + 3.4, H + 6.6, 1.8, 1.7, 12); k.cyl(DM, x, y, H + 6.6, H + 7.6, 1.9, .1, 12); }
};
// Iron fire escape: a landing on every floor and a stair between them.
const escape = (s, x, y0, f, n) => { for (let i = 0; i < n; i++) { const y = y0 + i * f; s.box('black', x, -.6, y, y + .08, 4, 1.1); s.box('black', x, -1.12, y + .95, y + 1.02, 4, .05); for (const q of [-2, -1, 0, 1, 2]) s.box('black', x + q * .98, -1.12, y, y + 1, .05, .05); if (i) { const g = i % 2 ? 1 : -1, a = P(x - 1.5 * g, -.85, y - f), b = P(x + 1.2 * g, -.85, y), c = P(x + 1.2 * g, -.85, y + .28), d = P(x - 1.5 * g, -.85, y - f + .28); s.quad('black', a, b, c, d); s.quad('black', d, c, b, a); } } };
const NAMES = ['MERCANTILE CO.', 'DRY GOODS', 'SHOE CO.', 'HAT WORKS', 'PRINTING', 'PAPER CO.', 'HARDWARE CO.', 'FURNITURE', 'COFFEE CO.', 'WOOLENS', 'SEED CO.', 'STOVE WORKS'], n0 = (H, g, f, c = .8) => Math.max(1, Math.round((H - g - c) / f));

// 1890s warehouse: heavy brick piers joined by arches under the top floor, stone at street level.
export function romanesque(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(9, h), k = new Kit(), g = 4.8, n = n0(H, g, 3.9), f = (H - g - .8) / n, wall = pick([RB, RB, RB, BB]), st = pick([LS, LS, 'fieldstone', TC]), bay = pick([5, 5.8]);
  skin(k, r, 0, g, { wall: st, f: g, s: .8, bay, w: 1.2, c: 1.7, out: .12, fin: 2, finm: pick([WH, 'black', pt('3f5a4a')]) }); skin(k, r, g, H - .8, { wall, f, s: 1.3, bay, w: 1.3, c: 1.8, out: .2, fin: 1, finm: WH }); walls(k, r, W => W.band(st, g - .2, g + .2, .28, -.1, .28)); lid(k, r, H - .8, wall, st);
  main(k, r, (s, L) => { const m = Math.max(1, Math.round(L / bay)), w = L / m, y = H - .8 - f; if (n > 2 && w > 3) for (let i = 0; i < m; i++) { const x = (i + .5 - m / 2) * w, R = Math.min(w * .36, f - .7); s.trim(wall, x, 0, y - .1, H - .8, w, .22, -90); s.window(x, -.24, y, R * 2, f - .6, -90, { arch: true, glass: 'darkglass', frame: st, t: .12, mull: 2, bars: 2 }); } teeth(s, wall, L, H - .55, .9, .4, .55, .5); entry(s, pick([-1, 0, 1]) * (m > 2 ? w : 0), st, 2.8, 3.9); if (n > 3 && pick([0, 0, 1])) escape(s, L * .5 - w / 2 - .1, g + f, f, n - 2); if (pick([0, 0, 1]) && L > 12) sign(s, pick(NAMES), 0, -.34, H - 1.7 - f, Math.min(L * .6, 14), 1, -90, { fg: '#d9d2c0' }); });
  roof(k, r, H - .8, seed, wall, n > 3 && pick([0, 1])); return k;
}
// 1900s to 1920s shop and office block faced in glazed terracotta, wide three-part windows, big cornice.
export function glazedblock(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(8, h), k = new Kit(), g = 5, n = n0(H, g, 3.8, 1.2), wall = pick(['cream', TC, WH, pt('cfc8b4'), pt('b9b3a2')]), fr = pick(['black', pt('3f5a4a'), 'bronze']), bay = pick([5.2, 6]);
  skin(k, r, 0, g, { wall, f: g, s: .5, bay, w: 1, c: 1.4, out: .1, glass: 'shopglass' }); skin(k, r, g, H - 1.2, { wall, f: (H - g - 1.2) / n, s: 1.2, bay, w: .8, c: 1.4, out: .16, fin: 2, finm: fr, deep: .28 }); lid(k, r, H - 1.2, wall, wall, 1.2); cornice(k, r, H - .1, 1.1, .8, wall); walls(k, r, W => W.band(wall, g - .1, g + .4, .35, -.1, .35));
  main(k, r, (s, L) => { teeth(s, wall, L, H - 1.65, 1.1, .35, .55, .6); shops(s, L * .96, 3.9, fr); entry(s, 0, wall, 2.8, 4.2); const m = Math.max(1, Math.round(L / bay)); for (let i = 0; i <= m; i++) s.box(wall, Math.max(-L / 2 + .3, Math.min(L / 2 - .3, (i / m - .5) * L)), -.2, H, H + .9, .55, .5); });
  roof(k, r, H - 1.2, seed, BF, 0); return k;
}
// 1870s iron front: rows of tall arched windows between thin columns, painted.
export function ironfront(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(8, h), k = new Kit(), g = 4.4, n = n0(H, g, 4, 1), f = (H - g - 1) / n, c = pick([WH, 'cream', pt('8d9a94'), pt('a89f8a'), pt('6f7d86')]), side = pick([RB, RB, BB]);
  skin(k, r, 0, H - 1, { wall: side, f: (H - 1) / (n + 1), s: 1.5, bay: 4, w: 2.6, c: 2, out: 0, deep: .14 }); lid(k, r, H - 1, side, LS, .6);
  main(k, r, (s, L) => { const m = Math.max(2, Math.min(16, Math.round(L / 1.9))), w = L / m; s.box(c, 0, -.12, 0, H, L, .3); shops(s, L * .97, 3.7, c === WH ? 'black' : WH); for (let l = 0; l < n; l++) { const y = g + l * f; s.box(c, 0, -.3, y - .15, y + .2, L, .45); for (let i = 0; i < m; i++) { const x = (i + .5 - m / 2) * w; if (m * n < 45) s.window(x, -.29, y + .6, w * .66, f - 1.1, -90, { arch: true, glass: 'darkglass', frame: c, t: .08, mull: 1, bars: 2 }); else { s.trim('darkglass', x, 0, y + .6, y + f - .6, w * .66, .31, -90); s.trim(c, x, 0, y + f / 2, y + f / 2 + .08, w * .66, .34, -90); } } for (let i = 0; i <= m; i++) s.box(c, Math.max(-L / 2 + .12, Math.min(L / 2 - .12, (i / m - .5) * L)), -.38, y + .2, y + f - .15, .2, .2); } s.box(c, 0, -.45, H - .9, H + .15, L + .2, .7); s.box(c, 0, -.6, H + .15, H + .4, L + .4, 1); teeth(s, c, L, H - 1.3, .9, .22, .5, .8); if (L > 8) s.gable(DM, c, -1.8, 1.8, -.5, .2, H + .4, H + 1.5, 'v', .1); });
  roof(k, r, H - 1, seed, side, 0); return k;
}
// 1910s and 20s concrete frame with steel windows from pier to pier.
export function daylight(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(7, h), k = new Kit(), n = Math.max(2, Math.round(H / 4)), f = (H - .6) / n, wall = pick([CC, pt('b9b5aa'), pt('9a978e'), WH, BF]), sp = pick([wall, RB, BB, BF]), fr = pick([DM, pt('5f7f6a'), WH]);
  skin(k, r, 0, H - .6, { wall, sp, f, s: 1, bay: 6, w: .7, c: 1, out: .1, fin: 4, finm: fr, deep: .2 }); lid(k, r, H - .6, wall, wall, .9); walls(k, r, W => { if (W.L > 4) for (let i = 1; i <= n; i++) W.front(fr, .6, W.L - .6, i * f - 1.15, i * f - 1.07, -.08); });
  main(k, r, (s, L) => { entry(s, 0, wall, 3, 3.6); s.box(DM, 0, -1, 3.5, 3.7, 4, 2); for (const q of [-1, 1]) if (L > 22) { s.trim(DM, q * L * .3, 0, 0, 3.6, 3.8, .2, -90); s.trim(AL, q * L * .3, 0, 0, 3.4, 3.4, .24, -90); } s.box(wall, 0, -.1, H - .6, H + 1.6, Math.min(8, L * .4), .5); if (pick([0, 1])) sign(s, pick(NAMES), 0, -.37, H + .75, Math.min(7, L * .35), .9, -90, { fg: '#4a4238' }); });
  roof(k, r, H - .6, seed, wall, pick([0, 1])); return k;
}
// Around 1930: stone piers running straight up, dark panels between them, a stepped top.
export function deco(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(9, h), k = new Kit(), wall = pick([LS, BF, LS, pt('b7ae9b')]), n = Math.max(2, Math.round(H / 3.9)), f = (H - .8) / n, base = pick([pt('3a3c3f'), 'granite', pt('5b5650')]);
  k.prism(base, offset(r, .14), 0, 1.2, { cap: base }); skin(k, r, 0, H - .8, { wall, sp: pick([DM, pt('6f6a60'), 'bronze']), f, s: 1.2, bay: 2.8, w: 1.1, c: 2.2, out: .28, deep: .2 }); lid(k, r, H - .8, wall, wall, 1);
  main(k, r, (s, L) => { const w = Math.min(9, L * .4); for (const [q, z] of [[1, 1], [.66, 2], [.33, 3]]) s.box(wall, 0, -.1, H - .8, H + z * .8, w * q, .8); for (let i = 0; i < 5; i++) s.box(wall, (i / 4 - .5) * w, -.4, 4.6, H + .6, .35, .3); s.box(LS, 0, -.3, 0, 5, w, .7); entry(s, 0, base, Math.min(4, w * .6), 4.2); s.trim(base, 0, 0, 0, 4.2, Math.min(4, w * .6), .66, -90); s.trim('shopglass', 0, 0, .2, 3.7, Math.min(4, w * .6) - .6, .7, -90); s.box('bronze', 0, -1.3, 4.2, 4.5, w * .8, 1.6); });
  roof(k, r, H - .8, seed, wall, 0); return k;
}
// 1950s and 60s office: long bands of windows and coloured panels, a stone wall by the door.
export function ribbon(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(6, h), k = new Kit(), n = Math.max(1, Math.round(H / 3.6)), wall = pick([WH, LS, BF, CC, pt('c8c2b2')]), sp = pick([pt('5f7f8a'), pt('6f8f80'), pt('8a9aa3'), pt('a59a80'), wall]);
  skin(k, r, 0, H - .4, { wall, sp, f: (H - .4) / n, s: 1.5, bay: 1.7, w: .14, c: pick([.5, 1.6]), out: .14, deep: .1 }); lid(k, r, H - .4, wall, AL, .5);
  main(k, r, (s, L) => { const q = pick([-1, 1]), w = Math.min(7, L * .3); s.box(pick(['fieldstone', 'granite', GB]), q * (L / 2 - w * .2), -.25, 0, H + .9, w * .4, .7); s.trim('shopglass', q * (L / 2 - w), 0, 0, 3, w * .9, .2, -90); s.box(WH, q * (L / 2 - w), -1.4, 3, 3.25, w * 1.2, 3); for (const z of [-.5, .5]) s.box(AL, q * (L / 2 - w) + z * w, -2.6, 0, 3, .12, .12); });
  roof(k, r, H - .4, seed, sp, 0); return k;
}
// 1980s onward: glass from edge to edge with thin metal lines.
export function glassbox(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(6, h), k = new Kit(), n = Math.max(1, Math.round(H / 3.9)), gl = pick(['darkglass', 'glass', 'darkglass']), fr = pick([AL, DM, WH, 'bronze']), st = pick(['granite', LS, CC]);
  skin(k, r, 0, 4.2, { wall: st, f: 4.2, s: .3, bay: 6, w: .8, c: 1, out: .15, glass: 'shopglass', deep: .6 }); skin(k, r, 4.2, H - .4, { wall: fr, sp: pick([gl, fr, 'glass']), glass: gl, f: (H - 4.6) / Math.max(1, n - 1), s: .9, bay: 1.6, w: .08, c: .2, out: .08, deep: .05 }); lid(k, r, H - .4, fr, fr, .6);
  main(k, r, (s, L) => { const w = Math.min(9, L * .35); s.box(st, 0, -.6, 0, 4.4, w, 1.4); s.trim('shopglass', 0, 0, .1, 3.8, w - 1.2, 1.36, -90); s.box(fr, 0, -2.2, 4.4, 4.65, w + 1, 3.4); });
  roof(k, r, H - .4, seed, fr, 0); return k;
}
// 1970s concrete: deep window slots, heavy top floor.
export function concreteblock(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(6, h), k = new Kit(), n = Math.max(2, Math.round(H / 3.7)), f = H / n, wall = pick([CC, pt('b0a898'), pt('a39b8c')]), y = Math.min(4, f);
  skin(k, r, 0, y, { wall, f: y, s: .4, bay: 5.5, w: 1.1, c: 1.6, out: 0, deep: 1, glass: 'darkglass' }); skin(k, r, y, H - f * .7, { wall, f, s: 1.3, bay: 2.4, w: pick([.7, 1.1]), c: 1.8, out: .45, deep: .35 }); walls(k, r, W => W.band(wall, H - f * .7, H + .4, .5, -.4, .5)); k.prism('roofing', offset(r, -.2), H - .4, H - .1, {});
  main(k, r, (s, L) => { entry(s, 0, DM, 3.6, 3.2); s.box(wall, 0, -1.6, 3.2, 4, Math.min(8, L * .5), 3.4); }); roof(k, r, H - .1, seed, wall, 0); return k;
}
// 2000s and 2010s flats: shops below, brick, light panels and balconies above.
export function newflats(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(9, h), k = new Kit(), g = 4.4, n = Math.max(1, Math.round((H - g - .5) / 3.2)), wall = pick([RB, BB, GB, pt('5a5f63')]), up = pick([WH, pt('b9bcbd'), pt('8f959a'), pt('c9bfa8'), pt('857a6c')]), e = n > 2 ? H - .5 - (H - g - .5) / n : H - .5, L0 = { bay: 3.6, w: 1.5, c: 1.4, out: .08, deep: .14, f: 3.2, s: .8, fin: 1 };
  skin(k, r, 0, g, { wall, f: g, s: .5, bay: 5.4, w: .8, c: 1.2, out: .06, glass: 'shopglass' }); skin(k, r, g, e, { ...L0, wall, bal: [3, 2.8, 1.5, DM] }); if (e < H - .6) { skin(k, r, e, H - .5, { ...L0, wall: up }); walls(k, r, W => W.band(up, e - .1, e + .15, .3, -.1, .3)); } lid(k, r, H - .5, e < H - .6 ? up : wall, DM, .6);
  main(k, r, (s, L) => { shops(s, L * .94, 3.5, DM); for (const q of L > 18 ? [-.34, .34] : [0]) { s.box(up, q * L, -.45, g, H + .5, Math.min(5, L * .24), 1); for (let i = 0; i < n; i++) for (const z of [-.24, .24]) { const y = g + i * (H - g - .5) / n + .7, w = Math.min(5, L * .24); s.trim('darkglass', q * L + z * w, 0, y, y + 1.9, w * .34, .98, -90); } } s.box(DM, 0, -1, 3.6, 3.8, L * .5, 2); });
  roof(k, r, H - .5, seed, up, 0); return k;
}
// 1920s hotel or flats: stone base, brick shaft with paired windows, stone top with a roof sign.
export function oldhotel(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(12, h), k = new Kit(), g = 5.2, t = 3.6, n = Math.max(1, Math.round((H - g - t - .8) / 3.2)), wall = pick([RB, RB, BB, BF]), st = pick([LS, TC, 'cream']);
  skin(k, r, 0, g, { wall: st, f: g, s: .8, bay: 4.4, w: 1.6, c: 2, out: .1 }); skin(k, r, g, H - t - .8, { wall, f: (H - g - t - .8) / n, s: 1.4, bay: 2.9, w: 1.75, c: 2, out: 0, deep: .14 }); skin(k, r, H - t - .8, H - .8, { wall: st, f: t, s: 1.1, bay: 2.9, w: 1.6, c: 2, out: .06, deep: .18 }); lid(k, r, H - .8, st, st, .8); cornice(k, r, H, .8, .6, st); walls(k, r, W => { W.band(st, g - .2, g + .25, .25, -.1, .25); W.band(st, H - t - 1, H - t - .65, .2, -.1, .2); });
  main(k, r, (s, L) => { const w = Math.min(7, L * .35); s.box('black', 0, -1.7, 3.8, 4.5, w, 3); s.box('bronze', 0, -1.7, 4.4, 4.6, w + .15, 3.15); entry(s, 0, 'bronze', Math.min(3.4, w * .7), 3.6); if (L > 20) { const f = pick([0, 1]); if (f) for (const q of [-1, 1]) for (let i = 0; i < n; i++) s.box(st, q * L * .3, -.3, g + (i + .25) * (H - g - t - .8) / n, g + (i + .33) * (H - g - t - .8) / n, 2.2, .7); } });
  roof(k, r, H - .8, seed, wall, pick([0, 1])); return k;
}
// Small stone bank with columns.
export function oldbank(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(6, h), k = new Kit(), wall = pick([LS, LS, 'white', 'cream']); k.prism('granite', offset(r, .1), 0, .9, { cap: 'granite' }); skin(k, r, 0, H - 1.2, { wall, f: H - 1.2, s: 1.8, bay: 4.4, w: 2, c: 2.2, out: .15, fin: 1, finm: 'bronze' }); lid(k, r, H - 1.2, wall, wall, 1.2); cornice(k, r, H - .3, .9, .5, wall);
  main(k, r, (s, L) => { const w = Math.min(L * .8, 14), m = Math.max(4, Math.round(w / 2.8)), y = H - 2; s.box('granite', 0, -1, 0, .9, w + 1, 2.4); for (let i = 1; i < 4; i++) s.box('granite', 0, -2.2 - i * .35, 0, .9 - i * .22, w * .5, .4); s.trim('darkglass', 0, 0, 1, y, w * .9, .2, -90); entry(s, 0, 'bronze', 2.8, 4.2); for (let i = 0; i < m; i++) s.column(wall, (i / (m - 1) - .5) * (w - .8), -1.5, .9, y, .42); s.box(wall, 0, -1, y, H - .3, w + .4, 2.2); teeth(s, wall, w, H - .75, .7, .25, .3, 2.6); s.gable(DM, wall, -w / 2 - .3, w / 2 + .3, -2.2, .2, H - .3, H + 1.4, 'v', .15); }); return k;
}
// Motor-car showroom of the 1920s: one or two floors, huge windows, a stepped front.
export function showroom(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(5, h), k = new Kit(), n = H > 7.6 ? 2 : 1, wall = pick([BF, RB, BB, 'whitebrick', 'cream']), st = pick([TC, LS, WH]), fr = pick(['black', pt('3f5a4a'), WH]);
  skin(k, r, 0, H - .6, { wall, f: (H - .6) / n, s: 1.1, bay: 5.4, w: 1.1, c: 1.5, out: .1, fin: 3, finm: fr }); lid(k, r, H - .6, wall, st, .6);
  main(k, r, (s, L) => { const m = Math.max(2, Math.round(L / 6)), w = L / m, y = n > 1 ? H / 2 - .5 : H - 1.7; s.trim(wall, 0, 0, 0, H - .5, L, .14, -90); for (let i = 0; i < m; i++) { const x = (i + .5 - m / 2) * w; s.window(x, -.16, .5, w * .76, y - .5, -90, { glass: 'shopglass', frame: st, t: .14, mull: 3, bars: 2 }); if (n > 1) s.window(x, -.16, H / 2 + .5, w * .76, H / 2 - 2, -90, { glass: 'darkglass', frame: st, t: .12, mull: 4, bars: 2 }); } for (let i = 0; i <= m; i++) s.box(st, Math.max(-L / 2 + .35, Math.min(L / 2 - .35, (i / m - .5) * L)), -.2, 0, H + .4, .6, .5); s.box(wall, 0, -.1, H - .1, H + 1.1, L * .5, .5); s.box(st, 0, -.12, H + 1.1, H + 1.3, L * .5 + .2, .7); s.box(wall, 0, -.1, H + 1.1, H + 1.8, L * .22, .45); if (pick([0, 1])) sign(s, pick(['MOTORS', 'GALLERY', 'STUDIOS', 'SHOWROOM', 'GARAGE', 'SUPPLY CO.']), 0, -.37, H + .5, Math.min(L * .4, 7), .8, -90, { fg: '#4a4238' }); });
  roof(k, r, H - .6, seed, wall, 0); return k;
}
// Cold store or bonded warehouse: nearly blank brick, small windows, faded painted letters, loading doors.
export function coldstore(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(7, h), k = new Kit(), n = Math.max(2, Math.round(H / 4)), f = (H - .6) / n, wall = pick([RB, BB, RB, GB]);
  skin(k, r, 0, H - .6, { wall, f, s: f * .62, bay: 5, w: 3.9, c: 3, out: 0, deep: .12 }); lid(k, r, H - .6, wall, TC, .7); walls(k, r, W => { if (W.L > 9) for (let s = 2.5; s < W.L; s += 5) W.pier(wall, s, .6, 0, H, .22, 0); });
  main(k, r, (s, L) => { s.box(CC, 0, -.9, 0, 1.1, L * .8, 1.8); const m = Math.max(1, Math.min(6, Math.floor(L * .8 / 5))); for (let i = 0; i < m; i++) { const x = (i + .5 - m / 2) * L * .8 / m; s.trim(DM, x, 0, 1.1, 3.9, 2.9, .3, -90); s.trim(pick([pt('5f6f63'), 'wood', AL]), x, 0, 1.1, 3.7, 2.6, .34, -90); } s.box(DM, 0, -1.4, 4.2, 4.4, L * .82, 2.8); const w = Math.min(L * .8, 20); if (H > 10) { s.trim(pt('4f4a44'), 0, 0, H - 3.5, H - 1.3, w, .26, -90); sign(s, pick(NAMES), 0, -.3, H - 2.4, w * .9, 1.7, -90, { fg: '#c9c2b0' }); } });
  roof(k, r, H - .6, seed, wall, pick([0, 1, 1])); return k;
}
// Old picture house: blank sides, decorated front, marquee and upright sign.
export function oldtheatre(r, h, b, seed) {
  const pick = rng(seed), H = Math.max(8, h), k = new Kit(), wall = pick([BF, RB, BB]), st = pick(['cream', TC, LS]), c = pick(['7a2f33', '2f4660', '8a6a2f']); k.prism(wall, r, 0, H - .5, { cap: null }); lid(k, r, H - .5, wall, st, .7); walls(k, r, W => { if (W.L > 9) for (let s = 3; s < W.L; s += 6) W.pier(wall, s, .7, 0, H - .4, .2, 0); });
  main(k, r, (s, L) => { const w = Math.min(L * .9, 16); s.box(st, 0, -.15, 0, H + 1, w, .6); s.box(st, 0, -.2, H + 1, H + 1.9, w * .5, .6); s.box(st, 0, -.3, H + .8, H + 1.05, w + .3, .9); for (const x of [-.3, 0, .3]) s.window(x * w, -.46, 5.6, w * .2, Math.max(1.6, H - 7.4), -90, { arch: true, glass: 'darkglass', frame: st, t: .2, mull: 2, bars: 3 }); s.trim('shopglass', 0, 0, .1, 3.2, w * .7, .5, -90); for (let i = 0; i < 5; i++) s.trim('bronze', (i / 4 - .5) * w * .7, 0, 0, 3.3, .14, .56, -90); s.box(pt(c), 0, -1.9, 3.5, 4.8, w * .72, 3.2); s.box(WH, 0, -3.52, 3.75, 4.55, w * .66, .08); sign(s, pick(['LIVE MUSIC TONIGHT', 'NOW SHOWING', 'JAZZ AND BLUES']), 0, -3.58, 4.15, w * .55, .6, -90, { fg: '#3a2f2a', glow: .3 }); s.box(pt(c), w * .42, -1.3, 5.2, Math.max(8, H - .4), .35, 1.5); }); return k;
}
