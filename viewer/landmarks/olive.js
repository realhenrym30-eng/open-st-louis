// Olive Boulevard through University City and Olivette. Outlines and heights are measured (see each entry's `known`); the kind of building, walls, roofs,
// fronts and colours are drawn by hand after looking at Street View. u runs along the front, the street lies towards v-.
// Each builder takes (wall, accent, options) and is called from the entry in list-city.js, so one row there is one building.
import { P, rect, offset, mass, sign } from './parts.js';
import { M, fronts, glass, awning, porch, mansard, gablet } from './clayton.js';
const WH = 'white', LS = 'limestone', W2 = { mull: 2, bars: 2, frame: WH, t: .1 };
const ext = r => { const u = r.map(p => p[0]), v = r.map(p => p[1]); return [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)]; };
const area = r => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const full = r => { const [a, b, c, d] = ext(r); return area(r) > .84 * (b - a) * (d - c); };       // nearly a rectangle: a plain roof fits it
// The longest side that looks at the street. A face is placed as soon as its function returns, so find the side first and draw in a second pass.
const main = (k, r, fn, min = 4) => { const [a, b] = ext(r), o = { min: Math.min(min, (b - a) * .3), turn: 40 }; let best = null; fronts(k, r, (s, L, i) => { if (!best || L > best[1]) best = [i, L]; }, o); if (best) fronts(k, r, (s, L, i) => { if (i === best[0]) fn(s, L); }, o); };
const name = (s, L, o, y, h = .6, d = .32) => { if (o.name) { const w = Math.min(L * .8, Math.max(2.4, o.name.length * h * .72)); sign(s, o.name, 0, -d, y, w, Math.min(h, w * .3), -90, { fg: o.fg || '#f4f1e8', bg: o.bg, glow: .3 }); } };
function roof(k, r, m, y0, y1, { wall, ridge } = {}) {      // hip, gable or, over a winding outline, a sloping edge with a flat middle
  const [a, b, c, d] = ext(r);
  if (!full(r)) mansard(k, r, m, y0, Math.min(y1, y0 + 2.2), .5, 1.6);
  else if (ridge) k.gable(m, wall, a, b, c, d, y0, y1, ridge, .4);
  else k.hip(m, a, b, c, d, y0, y1, .5, .5);
}
const doors = (s, L, n, h) => { const g = L / n; for (let i = 0; i < n; i++) s.window(-L / 2 + g * (i + .5), -.04, .04, Math.min(3.4, g * .72), Math.min(3, h - .8), -90, { glass: 'paint_c9cdcf', frame: 'paint_8a8f92', t: .1, bars: 5 }); };

// One storey with a glass front.
export const shop = (wall, acc, o = {}) => M((k, r) => {
  const h = o.h, trim = [WH, 'cream'].includes(acc) ? acc : o.fas || LS, [a, b, c, d] = ext(r);
  mass(k, r, 0, o.mans || o.hip ? h - 1 : h - .35, { wall, trim, parapet: o.mans || o.hip ? 0 : .35, rows: [] });
  if (o.mans) mansard(k, r, acc, h - 1.15, h + .15, .7, .8); if (o.hip) roof(k, r, acc, h - 1, h + 1.6);
  if (o.cren) r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6)); for (let j = 0; j < n; j++) k.box(wall, p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, h - .1, h + .45, .8, .8); });
  if (o.tower) { k.box(wall, (a + b) / 2, c + 3, h - .5, h + 2.4, 3.4, 3.4); if (o.mans) k.frustum('slate', (a + b) / 2, c + 3, h + 2.4, h + 3.8, [4, 4], [.2, .2]); }
  fronts(k, r, (s, L) => {
    if (o.d) doors(s, L * .55, o.d, h); else glass(s, L, { h: Math.min(2.4, h - 1.25), frame: o.frame || 'darkmetal' });
    if (o.fas) s.box(o.fas, 0, -.14, h - 1.05, h - .05, L, .3); else if (o.panel) s.box(acc, 0, -.08, h - .9, h - .1, L, .18);
    if (o.awn) awning(s, o.awn, -L / 2 + .2, L / 2 - .2, Math.min(3, h - .7), 1.2, .6);
    if (o.canopy) { s.box(acc, 0, -.8, Math.min(2.9, h - .8), Math.min(3.15, h - .55), L, 1.7); }
    if (o.mural) ['paint_4b7fa0', 'paint_c98a3a', 'paint_a8483f', 'paint_5f8f6a', 'paint_7a5a8c'].forEach((m, i, A) => s.box(m, -L / 2 + L * (i + .5) / A.length, -.04, h - 1.4, h - .4, L / A.length, .06));
  }, { min: 3.5, turn: 40 });
  main(k, r, (s, L) => {
    if (o.ped) gablet(s, 0, h - .3, Math.min(L * .5, 9), 1.3, { wall: acc, roof: acc, out: .35, d: 1.5 }); if (o.gables) for (const x of [-.3, 0, .3]) gablet(s, x * L, h - .5, Math.min(L * .2, 7), 1.8, { wall: 'cream', roof: acc, out: 1, d: 2.5 });
    if (o.zig) for (let x = -L / 2 + 1; x < L / 2; x += 2) s.box(o.fas, x, -.1, h, h + .5, 1, .3); name(s, L, o, h - .92, .6, o.mans ? .95 : .34);
  });
});
// Shop below, rooms above.
export const two = (wall, acc, o = {}) => M((k, r) => {
  const h = Math.max(o.h, 6); mass(k, r, 0, h - .5, { wall, trim: LS, parapet: .5, belts: [[3.3, .2, .08]], rows: [[4, 1.5, 1.05, W2]], bay: 3.1, skip: () => false });
  fronts(k, r, (s, L) => { glass(s, L, { h: 2.2 }); s.box(o.fas || acc, 0, -.1, 2.75, 3.35, L, .22); if (o.cor) s.box(LS, 0, -.25, h - .35, h + .05, L + .2, .6); if (o.tile) s.quad(acc, P(-L / 2, -.7, h - .9), P(L / 2, -.7, h - .9), P(L / 2, 0, h), P(-L / 2, 0, h)); if (o.awn) awning(s, o.awn, -L / 2 + .2, L / 2 - .2, 3.2, 1.2, .7); if (o.canopy) s.box(acc, 0, -.9, 2.8, 3.05, L, 1.8); }, { min: 4, turn: 40 });
  main(k, r, (s, L) => name(s, L, o, 2.8, .5, .24));
});
// Plain walls: workshops, warehouses, side walls.
export const box = (wall, acc, o = {}) => M((k, r) => {
  const h = o.h; mass(k, r, 0, h - .3, { wall, trim: acc, parapet: .3, rows: [], base: o.base ? [1, acc, .06] : null });
  main(k, r, (s, L) => {
    if (o.panel) { s.box(acc, 0, -.03, 0, h * .5, L, .06); } if (o.band) s.box(acc, 0, -.06, h - 1.7, h - .1, L, .14);
    if (o.d) doors(s, Math.min(L * .8, o.d * 5), o.d, h); const n = o.w || 0; for (let i = 0; i < n; i++) s.window(-L / 2 + L * (i + .5) / n, -.04, 1.1, 1.5, 1.2, -90, { ...W2, frame: 'darkmetal' });
    if (n) s.window(L * .5 - Math.min(1.4, L * .12), -.04, .04, 1, 2.1, -90, { glass: 'darkglass', frame: 'darkmetal' }); if (o.awn) awning(s, o.awn, -2.4, 2.4, 3, 1.3, .6); name(s, L, o, h - 1.3, .8, .08);
  });
});
// Low, with a wide sloping roof.
export const ranch = (wall, acc, o = {}) => M((k, r) => {
  const e = Math.min(3, Math.max(2.5, o.h - 1)), t = Math.max(o.h, e + 1.2); mass(k, r, 0, e, { wall, trim: WH, parapet: 0, rows: [[.9, 1.3, 1.5, W2]], bay: 3.6 }); roof(k, r, acc, e, t);
  main(k, r, (s, L) => { s.window(0, -.05, .05, 1.1, 2.1, -90, { glass: 'wood', frame: WH }); if (o.porch) porch(s, Math.min(L * .6, 9), { d: 1.8, h: e - .4, rise: .5, roof: acc }); if (o.awn) awning(s, o.awn, -1.4, 1.4, 2.7, 1.2, .5); });
  if (o.cupola) { const [a, b, c, d] = ext(r), u = (a + b) / 2, v = (c + d) / 2; k.box(WH, u, v, t - .6, t + 1.3, 1.6, 1.6); k.frustum('copper', u, v, t + 1.3, t + 2.6, [2, 2], [.1, .1]); }
});
// Gable end to the street.
export const gab = (wall, acc, o = {}) => M((k, r) => {
  const n = o.n || 1, [a, b, c, d] = ext(r), W = b - a, t = o.h, e = o.church ? t * .5 : Math.max(2.6, Math.min(t - 1.2, t - W * (o.wide ? .16 : .3)));
  mass(k, r, 0, e, { wall, trim: o.church ? LS : WH, parapet: 0, rows: o.church ? [[1.6, e - 2.6, 1, { arch: true, frame: LS, bars: 3 }]] : n > 1 ? [[.9, 1.4, 1.1, W2], [3.6, 1.3, 1.1, W2]].filter(q => q[0] + q[1] < e) : [[.9, 1.2, 1.2, W2]], bay: 3.6 });
  roof(k, r, acc, e, t, { wall, ridge: 'v' });
  main(k, r, (s, L) => {
    if (o.church) { s.window(0, -.05, .05, 2, 2.9, -90, { arch: true, glass: 'red', frame: LS, t: .25, mull: 2 }); for (const x of [-1.1, 0, 1.1]) s.window(x, -.05, e * .62, .85, Math.max(2, (t - e) * .7), -90, { arch: true, frame: LS, t: .14, bars: 4 }); }
    else if (o.chapel) s.window(0, -.05, .05, 1.8, 2.6, -90, { arch: true, glass: 'wood', frame: LS, t: .25, mull: 2 }); else s.window(L * .22, -.05, .05, 1, 2.1, -90, { glass: 'wood', frame: WH });
    if (o.porch) porch(s, Math.min(L * .5, 4), { d: 1.6, h: 2.4, rise: .5, roof: acc }); if (o.awn) for (let i = 0; i < 4; i++) awning(s, o.awn, L * (i / 4 - .5) + .5, L * ((i + 1) / 4 - .5) - .5, 3.2, 1.1, .7);
  });
  if (o.church && !full(r)) { main(k, r, (s, L) => { const w = Math.min(L * .8, 11); s.gable(acc, wall, -w / 2, w / 2, -.12, 12, e, t + .5, 'v', .3); if (o.spire) s.lathe('copper', 0, 3, [[1.1, t - .6], [.9, t + 1.8], [.7, t + 2], [.05, t + 12]], 8, { smooth: false }); else { s.box(wall, w * .62, 1.4, 0, t + 1.6, 2.6, 2.6); s.frustum(acc, w * .62, 1.4, t + 1.6, t + 4, [3, 3], [.1, .1]); } }); return; }
  if (o.church) { const u = (a + b) / 2, v = c + 3; if (o.spire) k.lathe('copper', u, v, [[1.1, t - .4], [.9, t + 1.6], [.7, t + 1.8], [.05, t + 12]], 8, { smooth: false }); else { k.box(wall, b - 1.6, v, 0, t + 1.6, 2.6, 2.6); k.frustum(acc, b - 1.6, v, t + 1.6, t + 4, [3, 3], [.1, .1]); } }
});
// Flats and offices.
export const flat = (wall, acc, o = {}) => M((k, r) => {
  const n = o.n || Math.max(1, Math.round(o.h / 3.2)), h = Math.max(o.h, n * 2.8), f = (h - .4) / n, wide = o.strip ? 3.3 : 1.6;
  mass(k, r, 0, h - .4, { wall, trim: acc, parapet: .4, base: [.4, LS, .05], rows: o.blank ? [] : Array.from({ length: n }, (_, i) => [i * f + .9, Math.min(1.7, f - 1.3), wide, { ...W2, mull: o.strip ? 4 : 2, frame: o.frame || (o.strip || o.pil ? 'darkmetal' : WH) }]), bay: o.strip ? 3.5 : o.pil ? 2.9 : 3.5 });
  if (o.pil) fronts(k, r, (s, L) => { const m = Math.round(L / 2.9); for (let i = 0; i <= m; i++) s.box(acc, -L / 2 + L * i / m, -.15, f, h, .5, .5); }, { min: 6, turn: 100 });
  main(k, r, (s, L) => { s.window(0, -.06, .05, 2, 2.3, -90, { glass: 'shopglass', frame: 'darkmetal', mull: 2 }); s.box(acc, 0, -.7, 2.5, 2.75, 3.4, 1.5); if (o.arch) { s.box(wall, 0, -.3, 0, h, 5, .8); s.window(0, -.75, h - 2.6, 3.6, 2.4, -90, { arch: true, glass: 'darkglass', frame: acc, mull: 3 }); } name(s, L, o, h - 1.1); });
});
export const apt = (wall, acc, o = {}) => M((k, r) => {
  const e = Math.max(5, Math.min(o.h - 1.2, 6.6)); mass(k, r, 0, e, { wall, trim: WH, parapet: 0, base: [.4, LS, .05], rows: [[.9, 1.4, 1.5, W2], [3.6, 1.4, 1.5, W2]], bay: 3.6 }); roof(k, r, acc, e, Math.max(o.h, e + 1.4), { wall, ridge: o.hip ? null : ext(r)[1] - ext(r)[0] > ext(r)[3] - ext(r)[2] ? 'u' : 'v' });
  main(k, r, (s, L) => { if (o.shop) glass(s, L); else { s.window(0, -.06, .05, 1.8, 2.2, -90, { glass: 'wood', frame: WH, mull: 2 }); s.box(WH, 0, -.7, 2.45, 2.7, 3, 1.4); } });
});
// A newer store: taller entrance piece, wide glass, parapet band.
export const mod = (wall, acc, o = {}) => M((k, r) => {
  const h = o.h, [a, b, c, d] = ext(r); mass(k, r, 0, h - .5, { wall, trim: acc, parapet: .5, base: o.base ? [1.1, o.base, .1] : [.5, LS, .06], rows: [] });
  fronts(k, r, (s, L) => { if (!o.clock) glass(s, L, { y: .8, h: 2.3, bay: 4.4 }); else for (let x = -L / 2 + 2; x < L / 2 - 1; x += 3.4) s.window(x, -.04, .9, 1.4, 1.7, -90, W2); }, { min: 5, turn: 40 });
  main(k, r, (s, L) => {
    const w = Math.min(L * .4, 9); if (!o.clock) { s.box(wall, 0, -.2, 0, h + 1.1, w, 1); s.box(acc, 0, -.25, h + .8, h + 1.25, w + .3, 1.2); s.window(0, -.72, .05, Math.min(w * .7, 4.4), 2.7, -90, { glass: 'shopglass', frame: 'darkmetal', mull: 3, arch: !!o.arch }); s.box(acc, 0, -1.1, 3, 3.25, w, 1.2); }
    if (o.gable) s.gable('slate', wall, -w / 2, w / 2, -.7, 4, h + 1, h + 3, 'v', .3); if (o.peaks) for (const e of [-1, 1]) gablet(s, e * L * .36, h - .5, Math.min(9, L * .2), 3.4, { wall, roof: acc, out: .5, d: 5 });
    name(s, L, { ...o, fg: acc === WH ? '#f4f1e8' : o.fg || '#f1ede2', bg: o.name ? (acc.startsWith('paint_') ? '#' + acc.slice(6) : '#3a3f42') : null }, h - .6, 1, .78);
  });
  if (o.clock) { roof(k, r, acc, h - .5, h + 1.8); k.box(wall, b - 2.5, c + 2.5, 0, h + 4.2, 3.6, 3.6); k.frustum(acc, b - 2.5, c + 2.5, h + 4.2, h + 5.4, [4.2, 4.2], [.2, .2]); for (const [u, v, q] of [[b - 2.5, c + .66, -90], [b - .66, c + 2.5, 0]]) k.window(u, v, h + 1.8, 1.8, 1.8, q, { round: true, glass: 'cream', frame: 'darkmetal', t: .14 }); }
});
// A 1930s-looking cinema front.
export const deco = (wall, acc, o = {}) => M((k, r) => {
  const h = o.h; mass(k, r, 0, h - .4, { wall, trim: acc, parapet: .4, rows: [] });
  main(k, r, (s, L) => {
    for (const e of [-1, 1]) { s.box(wall, e * L * .4, -.2, 0, h + 1.2, L * .16, 1); s.box(acc, e * L * .4, -.2, h + 1.2, h + 1.7, L * .11, .8); s.window(e * L * .4, -.72, .8, 1.5, 1.8, -90, { glass: 'darkglass', frame: 'black' }); }
    s.box(acc, 0, -.05, h - 3.6, h - 1.4, L * .42, .1); for (let i = -4; i <= 4; i++) s.box(wall, i * L * .062, -.12, h - 1.2, h + .5 - Math.abs(i) * .08, .3, .3); s.box('gold', 0, -.9, 3.1, 3.8, L * .5, 1.8);
    for (let i = -2; i <= 2; i++) s.window(i * 1.9, -.05, .05, 1.6, 2.6, -90, { glass: 'red', frame: 'black', mull: 2 });
  });
});
// A canopy over fuel pumps.
export const gas = (wall, acc, o = {}) => M((k, r) => {
  const [a, b, c, d] = ext(r); k.prism(wall, r, 4.4, 5.3, { top: r, cap: 'roofing', bottom: true }); k.prism(acc, offset(r, .06), 4.55, 4.95, {}); const n = Math.max(2, Math.round((b - a) / 7));
  for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + .5) / n; for (const v of [c + (d - c) * .25, c + (d - c) * .75]) k.box(WH, u, v, 0, 4.4, .4, .4); k.box('paint_8f959a', u, (c + d) / 2, 0, 1.7, .6, 1.1); k.box(LS, u, (c + d) / 2, 0, .16, 1.2, 3.4); }
});
