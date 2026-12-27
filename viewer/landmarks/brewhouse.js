// Anheuser-Busch Brew House (1892). Axes: u east, v north. Outline and roof levels are measured; the walls are drawn after a 360 degree picture from the courtyard on the north-east.
import { Kit, P, face, sign, poster, rect, D } from './parts.js';
const RB = 'redbrick', G = 'paint_b59a94', DG = 'paint_9a807b', TR = 'paint_8f4a3a', LS = 'limestone', BF = 'paint_c9ad77', GR = 'paint_3f6b4c', RF = 'paint_7d2f2a';

// Battlements along the top of a rectangle: a corbelled band, merlons and higher corners.
function crown(k, a, b, c, d, y, { step = 1.9, h = 1.3, corner = 2.4, m = RB } = {}) {
  k.prism(m, rect(a - .3, b + .3, c - .3, d + .3), y - 1.3, y, { cap: 'roofing', bottom: true });
  for (const [x0, y0, x1, y1] of [[a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c]]) {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / step));
    for (let i = 0; i < n; i++) if (!(i % 2)) k.box(m, x0 + (x1 - x0) * (i + .5) / n, y0 + (y1 - y0) * (i + .5) / n, y, y + h, x1 === x0 ? .5 : L / n, x1 === x0 ? L / n : .5);
    for (let i = 0; i < L / .8; i++) { const t = (i + .5) / Math.floor(L / .8 + 1); k.box(m, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, y - 2, y - 1.3, x1 === x0 ? .7 : .34, x1 === x0 ? .34 : .7); }
  }
  for (const u of [a, b]) for (const v of [c, d]) { k.box(m, u, v, y - 2, y + corner, 1.3, 1.3); k.box(BF, u, v, y + corner, y + corner + .22, 1.5, 1.5); }
}
const clock = (g, w, h) => { const c = w / 2, r = w * .48; g.clearRect(0, 0, w, h); g.fillStyle = '#d9d6cb'; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); g.fillStyle = '#6f3a30'; g.beginPath(); g.arc(c, c, r * .56, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#23262a'; g.lineWidth = w * .02; g.beginPath(); g.arc(c, c, r * .96, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, r * .56, 0, 7); g.stroke(); g.font = `bold ${w * .13}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 6); g.fillText(t, 0, -r * .77); g.restore(); }); g.strokeStyle = '#f4f0e2'; g.lineCap = 'round'; for (const [a, l, q] of [[-55, .5, .05], [60, .8, .035]]) { g.lineWidth = w * q; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a * D) * r * l, c - Math.cos(a * D) * r * l); g.stroke(); } };
const eagle = (g, w, h) => { g.fillStyle = '#8d4334'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6d3026'; g.lineWidth = w * .03; g.strokeRect(0, 0, w, h); g.fillStyle = '#74342a'; g.beginPath(); g.moveTo(w * .08, h); g.lineTo(w * .92, h); g.lineTo(w * .92, h * .75); g.quadraticCurveTo(w * .5, h * .4, w * .08, h * .75); g.fill(); g.fillStyle = '#b0624f'; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { g.save(); g.translate(w * .5, h * .5); g.rotate(s * (.5 + i * .22)); g.fillRect(-w * .025, -h * (.46 - i * .03), w * .05, h * .4); g.restore(); } g.beginPath(); g.ellipse(w * .5, h * .55, w * .09, h * .17, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * .53, h * .34, w * .055, 0, 7); g.fill(); g.fillRect(w * .56, h * .33, w * .07, h * .03); };

const win = (s, x, y, w, h, o = {}) => { s.window(x, o.z ?? -.02, y, w, h, -90, { frame: RF, t: .12, bars: Math.max(2, Math.round(h / .8)), mull: w > 1.3 ? 3 : 2, ...o }); s.box(BF, x, (o.z ?? 0) - .12, y - .28, y, w + .5, .3); };
// Tall arched bays between flat piers.
function bays(s, L, n, y0, y1, { m = RB, rows } = {}) {
  const g = L / n; for (let i = 0; i <= n; i++) s.box(m, -L / 2 + g * i, -.22, y0, y1, 1, .5);
  for (let i = 0; i < n; i++) { const x = -L / 2 + g * (i + .5); for (const [y, h, w, o] of rows) for (const e of w > 1.6 ? [0] : [-1, 1]) win(s, x + e * g * .19, y, w, h, o); }
}

export function brewHouse() {
  const k = new Kit(), U0 = -13.8, U1 = 10.4, V0 = -23.9, V1 = 24.3, a = 2.7, b = 11.7, c = 15.3, d = 24.3;      // a b c d: the clock tower
  k.prism(DG, rect(U0 - .3, U1 + .3, V0 - .3, V1 - .4), 0, 4.4, { cap: DG }); k.prism(RB, rect(U0, U1, V0, V1 - .7), 4.4, 34, { cap: 'roofing' }); k.box(G, -1.7, 0, 4.4, 4.9, 25.2, 48.4);
  k.prism(DG, rect(10.4, 11.7, -12, 15.3), 0, 7, { cap: 'roofing' }); k.box(BF, 11.1, 1.6, 7, 7.3, 1.7, 27.6);
  crown(k, U0, U1, V0, V1 - .7, 34, { step: 2.2 }); k.prism(RB, rect(-4.5, 1.7, V0 + .8, V1 - 1.6), 34, 37.2, { cap: 'roofing' }); for (const u of [-4.5, 1.7]) for (let i = 0; i < 9; i++) k.window(u, -20 + i * 4.9, 34.9, 2.4, 1.6, u < 0 ? 180 : 0, { mull: 4, frame: GR, t: .1 });
  k.prism(RB, rect(-12.6, -4.5, -20.4, -8), 34, 38, { cap: 'roofing' }); crown(k, -12.6, -4.5, -20.4, -8, 38.4, { step: 1.7, h: 1, corner: 1.8 });

  // Clock tower: battered pink granite, the shaft with narrow windows between flat piers, a clock on every side.
  k.frustum(DG, (a + b) / 2, (c + d) / 2, 0, 8.6, [10.8, 10.8], [9.7, 9.7]); k.box(G, 7.2, 19.8, 8.6, 9.3, 10.3, 10.3); k.box(DG, 7.2, 19.8, 9.3, 9.6, 9.8, 9.8); k.box(RB, 7.2, 19.8, 9.6, 43.6, 9, 9); k.box(BF, 7.2, 19.8, 14.4, 15.4, 9.24, 9.24); k.box(BF, 7.2, 19.8, 35.2, 35.6, 9.4, 9.4);
  for (const [u, v, dir] of [[b, 19.8, 0], [7.2, d, 90], [a, 19.8, 180], [7.2, c, -90]]) {
    const low = dir === 180 || dir === -90;
    face(k, u, v, 0, dir, s => {
      for (const x of [-4.05, 0, 4.05]) s.box(RB, x, -.14, 15.4, 35, x ? .95 : .7, .34);
      for (const y of low ? [36] : [16.4, 21.2, 26, 30.8]) for (const x of [-2, 2]) win(s, x, y, .95, y > 36 ? 1.8 : 3.1, { arch: y > 30 });
      for (const x of [-2.6, 0, 2.6]) s.window(x, -.02, 36.1, .9, 1.7, -90, { arch: true, frame: BF, t: .12 });
    });
    const q = dir * D; poster(k, u + Math.cos(q) * .2, v + Math.sin(q) * .2, 38.6, 3.9, 3.9, dir, clock, .5);
  }
  crown(k, a, b, c, d, 43.6, { step: 1.5, h: 1.2, corner: 2 }); k.bar('white', [7.2, 19.8, 43.6], [7.2, 19.8, 51], .07); k.quad('red', P(7.3, 19.8, 49), P(9.6, 19.8, 49), P(9.6, 19.8, 50.6), P(7.3, 19.8, 50.6)); k.quad('red', P(9.6, 19.8, 49), P(7.3, 19.8, 49), P(7.3, 19.8, 50.6), P(9.6, 19.8, 50.6));
  for (let y = .8; y < 8.4; y += .8) { const w = 10.8 - 1.1 * y / 8.6 + .05; k.box('paint_7d656a', 7.2, 19.8, y, y + .07, w, w); }
  // North side of the tower: the slit in the granite and two buff half circles in the brick.
  face(k, 7.2, d, 0, 90, s => { s.box('black', 0, -.72, 3, 6.4, .45, .5); s.box(G, 0, -.7, 6.4, 6.9, 1.5, .5); for (const x of [-1.6, 1.6]) { s.window(x, -.03, 9.9, 1.2, 2.6, -90, { arch: true, glass: RB, frame: BF, t: .62, mull: 1, bars: 1 }); s.box(RB, x, -.1, 9.7, 11.7, 2.9, .3); } });
  // East side: the round granite arch with the green door, the eagle above it.
  face(k, b, 19.8, 0, 0, s => { s.box(G, 0, -.7, 0, 8.9, 6.6, 1.2); s.window(0, -1.34, .1, 3.6, 6.6, -90, { arch: true, frame: G, t: .95, mull: 3, bars: 4, glass: 'darkglass' }); s.box(GR, 0, -1.46, 0, 3.2, 3.4, .16); s.box('darkglass', -.8, -1.56, .5, 2.8, 1.1, .06); s.box('darkglass', .8, -1.56, .5, 2.8, 1.1, .06); s.box(GR, 0, -1.5, 3.2, 3.5, 3.7, .24); s.box(BF, 0, -.5, 14.2, 14.6, 5, .7); });
  poster(k, b + .24, 19.8, 9.5, 4.8, 4.7, 0, eagle, .05);

  // East front: granite below, tall arched bays, the balcony with the year and a stepped gable.
  face(k, U1, 1.6, 0, 0, s => { bays(s, 26.6, 5, 7.3, 33, { m: TR, rows: [[8.6, 7.4, 2.9, { arch: true, frame: GR }], [20.8, 4, 1.05], [26.4, 4.4, 1.05, { arch: true }]] }); s.box(TR, 0, -.7, 17.6, 19.4, 9.4, 1.4); s.box(BF, 0, -.7, 19.4, 19.7, 9.8, 1.6); for (const y of [19.9, 25.6, 32]) s.box(BF, 0, -.1, y, y + .35, 26.8, .5); s.box(RB, 0, .1, 34, 38.4, 9, .9); s.box(RB, 0, .1, 38.4, 40.2, 5, .9); s.box(BF, 0, .1, 40.2, 40.5, 5.4, 1.1); s.window(0, -.36, 35.4, 2, 2.6, -90, { arch: true, frame: BF, t: .3 }); });
  sign(k, '1892', U1 + 1.44, 1.6, 17.8, 5, 1.4, 0, { fg: '#d8bd84', glow: .1 }); for (let i = 0; i < 5; i++) face(k, 11.7, -9.2 + i * 5.4, 0, 0, s => s.window(0, -.02, 1, 3, 4.6, -90, { arch: true, frame: GR, t: .3, mull: 4, bars: 5 }));
  face(k, U1, -18, 0, 0, s => bays(s, 11, 2, 5, 33, { m: TR, rows: [[6, 8, 2.9, { arch: true, frame: GR }], [17, 5, 2.9, { arch: true }], [25, 5.4, 1.05, { arch: true }]] }));
  // North front beside the tower: stepped gable with the year 1891.
  face(k, -5.5, V1 - .7, 0, 90, s => { bays(s, 16, 4, 13, 33, { rows: [[14.4, 3.6, .95, { arch: true }], [20.4, 3.4, .95], [25.6, 2.4, .95], [29.2, 2.4, .95, { arch: true }]] }); for (const y of [13, 19.4, 24.9]) s.box(BF, 0, -.1, y, y + .35, 16.6, .5); s.box(RB, 0, .2, 34, 37.6, 9, .9); s.box(RB, 0, .2, 37.6, 39.4, 5.4, .9); for (const x of [-4.2, 4.2]) s.box(RB, x, .2, 37.6, 39, 1.1, 1.1); for (const x of [-2.2, 0, 2.2]) s.box(RB, x, .2, 39.4, 40.4, 1, .9); });
  sign(k, '1891', -5.5, V1 - .05, 36, 3.4, 1.2, 90, { fg: '#d8bd84', glow: .1 });
  for (const [u, v, dir, L, n] of [[U0, 0, 180, 47, 9], [-1.7, V0, -90, 24, 5]]) face(k, u, v, 0, dir, s => { bays(s, L, n, 4.9, 33, { rows: [[6, 6.6, 2.7, { arch: true, frame: GR }], [15, 5, 2.7, { arch: true }], [22.6, 3, 1], [27.6, 3.4, 1, { arch: true }]] }); for (const y of [13.6, 21.4]) s.box(BF, 0, -.1, y, y + .35, L, .5); });

  // Two-storey entrance wing north of the tower: buff stone, wide green arches, a row of round-headed windows.
  face(k, .75, 34.3, 0, 0, s => { s.box(RB, 0, .1, 0, 11.9, 19.8, .9); s.box(RB, 0, 0, 11.9, 12.6, 20, 1.3); s.box(LS, 0, 0, 0, 3.6, 19.8, .9); for (let i = 0; i < 30; i++) s.box(TR, -9.6 + i * .66, -.62, 11.3, 11.9, .3, .3); for (const x of [-6.2, 0, 6.2]) { s.window(x, -.5, .1, 4.3, 5.9, -90, { arch: true, frame: BF, t: .42, mull: 4, bars: 3 }); s.box(GR, x, -.66, 2.7, 3.1, 4.2, .2); s.box(GR, x, -.62, 0, 2.7, .3, .2); s.window(x - 1.5, -.42, 7.7, 1.3, 2.7, -90, { arch: true, frame: GR, t: .16, mull: 2, bars: 3 }); s.window(x + 1.5, -.42, 7.7, 1.3, 2.7, -90, { arch: true, frame: GR, t: .16, mull: 2, bars: 3 }); } });
  for (const v of [8, -4]) { k.cyl('copper', -8.4, v, 34, 38.6, .7, .6, 12); k.cyl('copper', -8.4, v, 38.6, 39.4, 1, .3, 12); }
  return k;
}