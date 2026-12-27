// Large buildings that are not towers: warehouses, plants, garages, hospitals, big shops, the City Foundry blocks and the brewery. Outline and roof levels are measured
// (big-shapes.js, written by `scripts/towers.py bigs.json big-shapes.js`); every wall is described by hand here after looking at Street View. Builder: towers.js.
import { Kit, P, face, sign, poster, ccw } from './parts.js';
import { tower, walls } from './towers.js';
const LS = 'limestone', RB = 'redbrick', CC = 'concrete', BF = 'buffbrick', BB = 'brownbrick', WH = 'white', DM = 'darkmetal', AL = 'aluminium', p = c => 'paint_' + c, D = Math.PI / 180;

// Kinds of wall.
const blank = wall => ({ wall, blank: true });
const hole = (wall, o) => ({ wall, f: 3.6, s: 1.8, bay: 4, w: 2, out: 0, c: 1.6, ...o });                      // windows cut in a solid wall
const strip = (wall, o) => ({ wall, f: 3.8, s: 1.8, bay: 9, w: 0, c: 1, out: .02, fin: 5, ...o });             // bands of glass
const pier = (wall, sp, o) => ({ wall, sp, f: 4, s: 1.5, bay: 5.4, w: 1, out: .25, c: 1.6, fin: 3, ...o });    // factory frame: piers, big steel windows
const curtain = (glass, o) => ({ wall: DM, sp: DM, glass, f: 3.8, s: .16, bay: 1.6, w: .09, out: .06, c: .2, deep: .12, ...o });
const deck = (wall, o) => ({ wall, f: 3.2, s: 1.25, bay: 9, w: .7, out: .02, c: 1.4, glass: 'black', deep: .9, ...o });    // parking deck
const shops = (wall, o) => ({ wall, glass: 'shopglass', f: 5, s: .5, bay: 5.4, w: .9, c: 1.3, out: .1, fin: 2, ...o });

// Things on one wall. A side is the longest wall that faces about that way: E, N, W, S in the building's own axes (turned less than 45 degrees from the real ones).
const DIR = { E: 0, N: 90, W: 180, S: -90 };
function longest(rings, dir) { let best; for (const r0 of rings) { const r = ccw(r0); r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.atan2(b[1] - a[1], b[0] - a[0]) / D - 90; if (Math.abs(((d - dir + 540) % 360) - 180) < 44 && (!best || L > best.L)) best = { L, d, u: (a[0] + b[0]) / 2, v: (a[1] + b[1]) / 2 }; }); } return best; }
const side = (k, S, s, items) => { const m = /^([ENWS])(\d*)$/.exec(s), t = S.tiers[Math.min(S.tiers.length - 1, +m[2] || 0)], w = longest(t[1], DIR[m[1]]); if (w) for (const f of items) f(k, w, t[0]); };
const on = fn => (k, w, h) => face(k, w.u, w.v, 0, w.d, s => fn(s, w.L, h));
const X = (L, x) => Math.abs(x) <= 1 ? x * L / 2 : x;                                                            // -1..1: share of the half wall; more: metres from its middle
export const docks = (x, n, { w = 3.6, h = 3.4, y = 1.1, m = WH, pad = DM } = {}) => on((s, L) => { for (let i = 0; i < n; i++) { const c = X(L, x) + (i - (n - 1) / 2) * w; if (Math.abs(c) > L / 2 - 1.6) continue; s.box(pad, c, -.2, y - .3, y + h + .3, w * .82, .5); s.box(m, c, -.47, y, y + h, w * .62, .06); } });
export const doors = (x, n, w, h, m, gap = 1) => on((s, L) => { for (let i = 0; i < n; i++) { const c = X(L, x) + (i - (n - 1) / 2) * (w + gap); s.box(m, c, -.05, 0, h, w, .12); s.box(DM, c, -.03, h, h + .14, w + .3, .16); } });
export const lettering = (text, x, y, w, h, o = {}) => (k, W, H) => { const c = X(W.L, x), a = W.d * D, t = [-Math.sin(a), Math.cos(a)], n = [Math.cos(a), Math.sin(a)], d = o.off ?? .35; sign(k, text, W.u + t[0] * c + n[0] * d, W.v + t[1] * c + n[1] * d, y < 0 ? H + y : y, w, h, W.d, { font: 'bold 96px Arial, sans-serif', fg: '#ffffff', ...o }); };
export const picture = (x, y, w, h, draw) => (k, W) => { const c = X(W.L, x), a = W.d * D; poster(k, W.u - Math.sin(a) * c + Math.cos(a) * .3, W.v + Math.cos(a) * c + Math.sin(a) * .3, y, w, h, W.d, draw); };
export const box = (m, x, y0, y1, w, d = 1) => on((s, L) => s.box(m, X(L, x), -d / 2, y0, y1, w, d));             // anything that stands in front of the wall
export const band = (m, y0, y1, d = .12) => on((s, L, h) => s.box(m, 0, -d / 2, y0 < 0 ? h + y0 : y0, y1 <= 0 ? h + y1 : y1, L, d));
export const ribs = (m, gap, w, d, y0 = 0, y1 = 0) => on((s, L, h) => { const n = Math.max(1, Math.round(L / gap)); for (let i = 0; i <= n; i++) s.box(m, -L / 2 + L * i / n, -d / 2, y0, y1 <= 0 ? h + y1 : y1, w, d); });
export const canopy = (m, x, y, w, d, post = 0) => on((s, L) => { const c = X(L, x); s.box(m, c, -d / 2, y, y + .35, w, d); if (post) for (let i = 0; i <= Math.round(w / post); i++) s.box(DM, c - w / 2 + .3 + (w - .6) * i / Math.round(w / post), -d + .3, 0, y, .22, .22); });
export const panes = (x, y, w, h, n = 1, gap = 1.5, { mull = 5, bars = 4, frame = DM, arch = false } = {}) => on((s, L) => { for (let i = 0; i < n; i++) s.window(X(L, x) + (i - (n - 1) / 2) * (w + gap), 0, y, w, h, -90, { frame, t: .14, mull, bars, arch }); });
const EVERY = ['E', 'N', 'W', 'S'], all = (...i) => Object.fromEntries(EVERY.map(s => [s, i]));
const big = (id, { sides = {}, more, custom, ...o }) => custom ? () => { const k = new Kit(); custom(k); return k; } : tower(id, { parapet: .6, ...o, more: (k, S, H) => { for (const s in sides) side(k, S, s, sides[s]); if (more) more(k, S, H); } });

// Battlements and stepped brick piers of the brewery.
const castle = (m = RB, step = 3.2) => (k, S) => { for (const [t, rings] of S.tiers) for (const r of rings) walls(k, ccw(r), W => { if (W.L < 2.5) return; W.band(m, t - 1.1, t - .5, .3, -.1, .3); W.band(LS, t + .55, t + .75, .12, -.4, .12); const n = Math.max(1, Math.round(W.L / step)); for (let i = 0; i <= n; i++) W.pier(m, W.L * i / n, 1.3, t - .5, t + (i % 4 ? 1.5 : 2.2), .3, -.4); }); };

// The brewery: rough limestone base, red brick with flat piers, few windows, battlements.
const brew = (base = 5, o = {}) => ({ z: [[base, blank('fieldstone')], [null, o.win ? hole(RB, { f: 5, s: 2.6, bay: 5, w: 3.4, ...o.win }) : blank(RB)]], mech: RB, parapet: .8, sides: all(ribs(RB, o.gap || 6, 1.1, .5, base, -.6), ...(o.items || [])), more: o.plain ? undefined : castle(RB, o.step || 6), ...o.over });
const hitch = (g, w, h) => { g.clearRect(0, 0, w, h); const H = h * .5; for (let i = 0; i < 4; i++) for (const q of [0, 1]) { const x = w * (.05 + i * .13) + q * w * .025, y = h * (.5 - q * .06); g.fillStyle = q ? '#5a2f1c' : '#7a4226'; g.beginPath(); g.ellipse(x + w * .05, y, w * .05, H * .22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + w * .012, y - H * .05); g.lineTo(x - w * .018, y - H * .5); g.lineTo(x + w * .012, y - H * .56); g.lineTo(x + w * .04, y - H * .12); g.fill(); g.fillRect(x - w * .035, y - H * .5, w * .035, H * .14); for (const l of [.015, .03, .075, .09]) { g.fillStyle = '#6a3820'; g.fillRect(x + w * l, y, w * .008, H * .62); g.fillStyle = '#f4f0e6'; g.fillRect(x + w * l - w * .002, y + H * .42, w * .012, H * .24); } } g.fillStyle = '#b3201f'; g.fillRect(w * .62, h * .3, w * .34, h * .28); g.fillStyle = '#e8c25a'; g.fillRect(w * .62, h * .3, w * .34, h * .025); g.strokeStyle = '#e9e2cf'; g.lineWidth = h * .02; for (const x of [.69, .88]) { g.beginPath(); g.arc(w * x, h * .7, h * .14, 0, 7); g.stroke(); for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(w * x, h * .7); g.lineTo(w * x + Math.cos(a) * h * .14, h * .7 + Math.sin(a) * h * .14); g.stroke(); } } };

export const LOOK = {
  // ---- City Foundry and the blocks around it
  'alamo-drafthouse': { z: [[.6, blank(CC)], [null, blank(p('7a2a28'))]], mech: p('7a2a28'), sides: { N: [ribs(DM, 14, .18, .2), band(DM, -.35, 0), lettering('ALAMO', -.8, 4.3, 7.4, 1.5, { bg: '#22262b', border: '#f2f2f2' }), lettering('DRAFTHOUSE CINEMA', -.8, 3.2, 7.4, .6, { bg: '#22262b' })], S: [panes(0, .3, 5, 3.2, 5, 1, { mull: 4, bars: 1 }), canopy(DM, 0, 3.9, 30, 2), lettering('ALAMO DRAFTHOUSE CINEMA', 0, 4.9, 15, 1, { bg: '#22262b' })], W: [doors(0, 2, 3, 3, DM)] } },
  'fresh-thyme': { z: [[3.4, hole(CC, { f: 3.4, s: 1.1, bay: 5.2, w: 2.3, fin: 2 })], [null, hole(RB, { f: 4.2, s: 1.2, bay: 6, w: 1.2, fin: 4 })]], sides: { N: [lettering('FRESH THYME MARKET', .55, 5.9, 11, 1.5, { bg: '#1d211f', off: .5 })], E: [doors(-.35, 1, 1.1, 2.3, p('4aa3bd')), box(p('5b3a2c'), .1, 3.4, 9.6, .6, .7), box(p('5b3a2c'), 4.4, 3.4, 9.6, .6, .7)] } },
  'foundry-parking': { z: [[null, deck(CC, { f: 3.4, s: .9 })]], sides: { N: [band(p('1f2426'), .4, 3.9, .3), lettering('FOOD HALL   SHOPS   RESTAURANTS', -.05, 2.2, 26, 1.5, { off: .5 }), lettering('CITY FOUNDRY', .62, 2.2, 22, 2.4, { off: .5, fg: '#f0c8a0' })] } },
  'foundry-3730': { z: [[4.6, shops(RB)], [null, pier(RB, RB, { f: 4 })]], sides: { S: [canopy(DM, 0, 4.2, 24, 1.8)] } },
  'foundry-3725': { z: [[4.2, shops(CC)], [null, pier(RB, RB, { f: 4 })]], sides: { N: [canopy(DM, 0, 3.8, 22, 1.8)] } },
  'element-midtown': { z: [[4.6, shops(p('6b6e70'))], [20.4, hole(p('dfe1e0'), { f: 3.2, s: 1.4, bay: 4.2, w: 2.1 })], [null, strip(p('4b4e52'), { f: 4, s: 1.2 })]], sides: { S: [box(p('3a3c40'), .62, 4.6, 27, 11, 1.4), box('glass', .62, 6, 25.6, 8.6, 1.6), box(p('c9713a'), .8, 4.6, 26, .35, 1.7), canopy(p('c9713a'), .62, 4.2, 9, 3), lettering('element', .62, 25.7, 7, 1, { off: 1.7 }), lettering('3763', .62, 5, 2.6, .8, { off: 1.7 })] } },
  'one-foundry-way': { z: [[5, shops(p('4c4f50'))], [19.5, deck(CC, { f: 2.9, bay: 8 })], [null, curtain('glass', { wall: p('cdd3d6'), sp: p('aeb8bd'), f: 3.2, s: .9, bay: 2.2, grow: 1.2 })]], sides: { S: [ribs(p('7d9a74'), 1.6, .16, .8, 5, 19)], W: [ribs(p('7d9a74'), 1.6, .16, .8, 5, 19)], E: [ribs(p('7d9a74'), 1.6, .16, .8, 5, 19)] } },
  'the-marshall': { z: [[5, shops(WH, { fin: 3 })], [null, hole(p('b9bcbd'), { f: 3.1, s: 1.3, bay: 3.8, w: 1.9 })]], more: (k, S) => { for (const r of S.tiers[S.tiers.length - 1][1]) walls(k, ccw(r), W => { const n = Math.floor(W.L / 11.4); for (let i = 0; i < n; i++) { const c = [p('4a5058'), p('6a5648'), p('dcdddb')][i % 3], a = (i + .5) * W.L / n; for (let y = 5; y < S.h - 1; y += (S.h - 5) / Math.round((S.h - 5) / 3.1)) W.pier(c, a, W.L / n * .7, y, y + 1.3, .1, -.1); if (i % 2) for (let y = 6.4; y < S.h - 2; y += (S.h - 5) / Math.round((S.h - 5) / 3.1)) W.pier(p('b5382f'), a, .5, y, y + 1.7, .1, -.1); } }); } },
  'the-standard': { z: [[4, hole(p('a39684'), { f: 4, s: 1.2 })], [15, hole(p('a39684'), { f: 3.1, s: 1.2, bay: 3.6, w: 1.6, bal: [3, 2.6, 1.3, DM] })], [null, hole(p('d9d2c2'), { f: 3, s: 1.1, bay: 3.6, w: 1.6 })]], cornice: [.8, .5, p('d9d2c2')], sides: { S: [box(p('8a7c6a'), .1, 0, 20, 3.4, 1.2), lettering('THE STANDARD', -.6, 3.4, 10, 1, { fg: '#2a2a2a' })] } },
  'city-lofts': { z: [[null, pier(p('d8d2c4'), RB, { f: 4, s: 1.5, bay: 6 })]], parapet: 1.4, sides: { S: [lettering('CHAMPION', 0, -.4, 13, 1.5, { fg: '#6b655a' })], N: [lettering('CITY LOFTS', 0, -.3, 14, 2.4, { bg: '#27506b', off: .5 })] } },
  'champion-garage': { z: [[null, deck(p('8c4636'), { f: 2.9 })]], mech: p('8c4636') },
  'aquinas-institute': { z: [[.8, blank(LS)], [null, hole(RB, { f: 5, s: 1.4, bay: 5, w: 2, fin: 2 })]], cornice: [1.2, .4, RB], parapet: 1.2, sides: { S: [ribs(RB, 5, .8, .5, .8, -.6)], E: [ribs(RB, 5, .8, .5, .8, -.6)] } },
  'spring-street-lofts': { z: [[4.8, hole(RB, { f: 4.8, s: 1.6, bay: 5.6, w: 1.5, fin: 4, finm: WH })], [null, hole(RB, { f: 3.9, s: 1.3, bay: 5.6, w: 1.5, fin: 4, finm: WH })]], cornice: [.8, .15, LS], sides: { S: [canopy(LS, 0, 3.2, 4, 1.6, 3.4), lettering('SPRING STREET LOFTS', 0, 13.6, 14, 1, { off: .4 })] } },
  'forest-park-white': { z: [[4.3, shops(p('2f4540'), { bay: 3.6, f: 4.3 })], [null, hole(p('e4e4df'), { f: 4, s: 2.2, bay: 5, w: 3.4 })]], mech: p('e4e4df') },
  'forest-park-3690': { z: [[3.6, hole(RB, { f: 3.6 })], [null, hole('creamstucco', { f: 3 })]], roof: 'brownshake', sides: { N: [canopy(p('2f5a41'), 0, 2.6, 3, 1.6)] } },
  'prospect-warehouse': { z: [[null, blank(p('b8b09c'))]], sides: { N: [band('shrubleaf', .2, 5.6, .5)], E: [docks(0, 3)] } },
  'laclede-garage': { z: [[null, deck(p('97422f'), { f: 3, bay: 10 })]], sides: { N: [box(RB, -.25, 0, 9, 3, 1.6), box(RB, .02, 0, 9, 3, 1.6), lettering('ENTRANCE', -.115, 3.4, 8, 1, { bg: '#1f4b87', off: .6 })] } },
  'ikea': { z: [[.7, blank(CC)], [null, blank(p('1f4fa0'))]], mech: p('1f4fa0'), sides: { N: [box(p('e8bb2a'), -28, 0, 17.6, 20, 1.6), box('shopglass', -28, .3, 5, 13, 1.8), box('darkglass', 6, 9, 11, 34, .2), box('shopglass', 6, .3, 4, 30, .2), canopy(p('e8bb2a'), -28, 5.2, 16, 4.5, 8), lettering('IKEA', -56, 9.4, 17, 5.4, { fg: '#f3c32c', font: '900 110px "Arial Black", Arial, sans-serif' }), lettering('IKEA', 20, 11.4, 10, 3.2, { fg: '#f3c32c', font: '900 110px "Arial Black", Arial, sans-serif' })],
      E: [box('black', -.45, .4, 4.2, 26, .2), box('black', .45, .4, 4.2, 26, .2), box(AL, -.5, 4.2, 9.6, 9, 2.4), box(AL, .4, 4.2, 9.6, 9, 2.4), lettering('IKEA', .74, 9.6, 15, 4.8, { fg: '#f3c32c', font: '900 110px "Arial Black", Arial, sans-serif' })], S: [docks(-32, 16, { w: 3.5, m: 'aluminium' })], W: [lettering('IKEA', .5, 9.6, 15, 4.8, { fg: '#f3c32c', font: '900 110px "Arial Black", Arial, sans-serif' })] },
    more: k => { const [u, v] = [124, -55]; k.cyl(WH, u, v, 0, 24, .7, .6, 14); for (let i = 0; i < 3; i++) { const a = -90 + i * 120, c = Math.cos(a * D), s = Math.sin(a * D); k.box(p('1f4fa0'), u + c * 2.7, v + s * 2.7, 24, 28.6, 9.4, .4, { deg: a + 90 }); sign(k, 'IKEA', u + c * 2.96, v + s * 2.96, 24.8, 8.4, 3, a, { fg: '#f3c32c', font: '900 110px "Arial Black", Arial, sans-serif' }); } } },
  'grain-elevator': { custom: k => { const m = p('b3a68f'), n = 18, g = 6.42; for (let i = 0; i < n; i++) { const v = -54.6 + i * g; if (Math.abs(v) < 6.2) continue; for (const u of [-5.4, 3, 11.4]) k.cyl(m, u, v, 0, 45.4, 3.24, 3.24, 18); } for (const z of [-1, 1]) k.box(p('9d917c'), 3, z * 32, 0, 44.6, 13, 50);      // three rows of bins, the walls between them
      k.box(CC, 3, 0, 45.4, 46, 23.4, 115); k.box(m, 3, 0, 46, 48.8, 15, 112); for (let i = 0; i < 24; i++) for (const z of [-1, 1]) k.box('darkglass', 3 + z * 7.52, -53 + i * 4.6, 46.8, 48, .06, 1.4);
      k.box(m, 4.4, .5, 0, 79.7, 14.6, 11.4); k.box(CC, 4.4, .5, 79.7, 80.3, 15.2, 12); for (let y = 52; y < 78; y += 5) for (const z of [-1, 1]) { k.box('darkglass', 4.4, .5 + z * 5.72, y, y + 1.9, 1.5, .06); k.box('darkglass', 4.4 + z * 7.32, .5, y, y + 1.9, .06, 1.5); }
      k.box('aluminium', -17.4, -1.9, 0, 9, 19, 21); k.gable('tinroof', 'aluminium', -26.9, -7.9, -12.4, 8.6, 9, 12, 'v', .4); k.box('black', -26.95, -2, .1, 5.4, .1, 6); k.bar(AL, [4.4, 30, 50.5], [4.4, 4, 72], .5); } },
  // ---- Anheuser-Busch brewery
  'bevo-building': { z: [[1.2, blank(LS)], [9.6, hole(LS, { f: 4.2, s: 1.7, bay: 5.6, w: 1.8, c: 2.4, fin: 1, finm: LS })], [30.5, pier(RB, RB, { f: 4.15, s: 1.4, bay: 5.6, w: 1.5, out: .5, c: 3, fin: 3, finm: p('5f8f3e') })], [null, blank(RB)]], cornice: [1.6, .9, LS], belt: [.7, .5, LS], parapet: 1.4, sides: { N: [lettering('BUDWEISER', 0, 36.8, 40, 4.6, { fg: '#c9252b', off: -1.5 }), box(LS, 0, 0, 9.4, 17, 1.2), panes(0, 1.2, 3.6, 6.4, 3, 1.6, { arch: true, frame: p('4f7a3a') })], S: [doors(0, 3, 3.6, 4, p('4f7a3a'), 2)] } },
  'ab-arsenal-hall': brew(5.5, { step: 14 }),
  'ab-lynch-hall': brew(.8, { plain: true, gap: 11, over: { cornice: [.6, .12, LS] } }),
  'ab-west-hall': { ...brew(4.5, { plain: true, gap: 40 }), sides: { W: [lettering('Anheuser-Busch, Inc.', 0, 20.6, 52, 5.6, { font: 'italic bold 96px "Brush Script MT", "Segoe Script", cursive' }), lettering('COME VISIT US', .12, 18.6, 17, 1.6), picture(.05, 11.2, 40, 6.4, hitch)], S: [ribs(RB, 7, 1.2, .5, 4.5, -.6)], N: [ribs(RB, 7, 1.2, .5, 4.5, -.6)] } },
  'ab-south-hall': brew(4),
  'ab-cellar': brew(3.5, { win: { f: 7, s: 5, bay: 8, w: 6 } }),
  'ab-north-cellar': brew(1.5, { plain: true, win: {} }),
  'ab-old-cellar': { ...brew(4, { win: { f: 6, s: 3.4, bay: 4.6, w: 2.8 } }), sides: { N: [panes(0, .3, 5, 6.4, 2, 1.4, { arch: true, frame: p('3f6b4c'), mull: 5, bars: 3 }), panes(0, 9, 1.8, 3, 4, 3, { arch: true })], E: [panes(0, .3, 5, 6.4, 2, 1.4, { arch: true, frame: p('3f6b4c'), mull: 5, bars: 3 }), panes(0, 9, 1.8, 3, 4, 3, { arch: true })] } },
  'ab-wyoming-hall': brew(2, { plain: true, gap: 8 }),
  'ab-wyoming-garage': { z: [[1.4, blank(CC)], [null, deck(RB, { f: 3.3, s: 1.7, bay: 9, w: 0 })]], sides: { S: [box('black', 0, .3, 3.4, 18, .3), box(RB, 0, 3.4, 5, 20, .6)] } },
  'ab-arsenal-office': { z: [[1, blank(LS)], [null, hole(BB, { f: 4.1, s: 1.8, bay: 5, w: 2.4, fin: 2 })]] },
  'one-busch-place': { z: [[4.6, { ...strip(p('96604e'), { f: 4.6, s: .8, bay: 5.4, w: .8 }) }], [null, strip(p('96604e'), { f: 4.2, s: 2, bay: 9, w: .5, fin: 4, so: .5 })]], mech: p('96604e'), sides: { E: [box('darkglass', 0, .5, 20, 24, .8), ribs(DM, 3, .15, .1)], S: [canopy(p('96604e'), 0, 4.6, 12, 4, 6)] } },
  'ab-office-two': { z: [[1, blank(LS)], [null, hole(RB, { f: 4, s: 1.7, bay: 4, w: 1.9 })]], mech: RB, sides: all(ribs(LS, 8, .7, .3, 1, 0)) },
  'ab-office-three': { ...brew(1.4, { plain: true, win: { f: 4, s: 1.9, bay: 4.2, w: 2.2 } }) },
  'ab-stock-house': brew(5),
  'ab-stock-south': brew(5, { plain: true }),
  'ab-visitor-center': { z: [[null, hole(RB, { f: 4.4, s: 2.2, bay: 6, w: 3 })]], roof: 'greenmetal', sides: { N: [ribs(RB, 7, .9, .35)], E: [panes(0, .2, 4, 3.6, 5, .6), canopy('greenmetal', 0, 4, 26, 3, 4.5), lettering('BUDWEISER BREWERY EXPERIENCE', 0, 4.7, 22, 1.3, { fg: '#e8c25a' })] } },
  'ab-powerhouse': brew(3, { win: { f: 6, s: 2.6, bay: 5, w: 2.6 }, step: 5 }),
  'ab-school': { ...brew(1.8, { win: { f: 4.6, s: 2, bay: 3.4, w: 1.9 }, plain: true }), sides: { S: [box('fieldstone', 0, 0, 5, 5.4, 1.4), panes(0, .2, 2.6, 4, 1, 1, { arch: true })], N: [panes(0, .2, 2.6, 4, 1, 1, { arch: true })] }, cornice: [1, .5, RB] },
  'ab-clock-hall': brew(4, { win: { f: 6.5, s: 3.8, bay: 5, w: 3 }, step: 4 }),
  'ab-castle-tower': brew(3, { win: { f: 5.8, s: 2.9, bay: 3.6, w: 2.2 }, step: 3 }),
  'ab-stable': { z: [[.8, blank('fieldstone')], [null, blank(RB)]], cornice: [.8, .4, LS], roof: 'slate', sides: all(panes(0, .1, 2.8, 4, 1, 1, { arch: true, frame: p('3f6b4c') })), more: (k, S) => { const r = ccw(S.tiers[S.tiers.length - 1][1][0]), u = r.reduce((s, q) => s + q[0], 0) / r.length, v = r.reduce((s, q) => s + q[1], 0) / r.length, R = Math.min(...r.map(q => Math.hypot(q[0] - u, q[1] - v))); k.lathe('slate', u, v, [[R + .8, S.h], [R * .3, S.h + 3], [R * .3, S.h + 4.4], [R * .36, S.h + 4.4], [.05, S.h + 6]], 32); k.cyl('gold', u, v, S.h + 6, S.h + 7.2, .08, .02, 6); } },
  'ab-lynch-east': { z: [[1, blank(LS)], [null, hole(RB, { f: 4.4, s: 1.6, bay: 5, w: 2.2 })]] },
  'ab-shed': { z: [[null, blank(RB)]], sides: { W: [docks(0, 5)] } },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['ab-small-' + i, brew(1, { plain: true, gap: 5, win: i % 2 ? { bay: 5, w: 3 } : undefined })])),
  'ab-warehouse': { z: [[1.2, blank(CC)], [null, blank(p('c9c8c0'))]], mech: p('c9c8c0'), sides: { ...all(docks(0, 34, { w: 5 })), W: [ribs(p('b4b3ab'), 9, .4, .2)] } },
  'stc-warehouse': { z: [[3.4, blank(p('b9ab94'))], [null, blank(p('dcd8cc'))]], mech: p('dcd8cc'), sides: all(ribs(p('4a4a48'), 12, .22, .3), docks(.45, 10, { w: 4.4, y: 1.3 }), band(p('a59a86'), -.4, 0), lettering('STC', -.75, -3.6, 9, 2.4, { fg: '#c62828', font: 'italic bold 96px Arial, sans-serif' })) },
  'alsco': { z: [[2, blank(RB)], [4.8, { wall: p('2f8f84'), glass: p('2c4a6e'), f: 2.8, s: .15, bay: 7, w: .5, c: .6, fin: 6, out: .05, deep: .1 }], [null, blank(p('2f8f84'))]], sides: all(doors(.6, 1, 4, 4.2, WH), lettering('ALSCO', -.6, 4.9, 5, 1, { bg: '#dfe6e4', fg: '#2f6f8f' })) },
  'together-credit-union': { z: [[4.4, shops(p('8a6a58'))], [null, strip(p('8a6a58'), { f: 4.2 })]], sides: all(lettering('TOGETHER CREDIT UNION', 0, -1.6, 16, 1.2)) },
  'ab-pestalozzi-east': { z: [[1, blank(CC)], [null, hole(RB, { f: 5, s: 2.6, bay: 6, w: 3 })]], sides: { S: [docks(0, 5)] } },
};
export const BIG = Object.fromEntries(Object.entries(LOOK).map(([id, look]) => [id, big(id, look)]));
