// Tall buildings. Outline, setbacks and heights are measured (tower-shapes.js, written by scripts/towers.py); how the walls look is drawn by hand from
// looking at each one: material, window rhythm, base, top. Walls are a glass core with floor bands and piers in front of it, so a tower of thirty floors stays light.
import { Kit, P, offset, ccw } from './parts.js';
import { SHAPE as TALL } from './tower-shapes.js';
import { SHAPE as BIG } from './big-shapes.js';
const SHAPE = { ...TALL, ...BIG };

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const area = r => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
// Runs fn for every wall of a ring with q(material, s0, s1, y0, y1, d): a panel along the wall, d metres in front of it, and side(...) for its flanks.
function walls(k, ring, fn) {
  const M = Math.max(...ring.map((a, i) => len(a, ring[(i + 1) % ring.length])));
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], L = len(a, b); if (L < .25) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], at = (s, d, y) => P(a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d, y);
    const front = (m, s0, s1, y0, y1, d = 0) => k.quad(m, at(s0, d, y0), at(s1, d, y0), at(s1, d, y1), at(s0, d, y1));
    fn({ L, i, M, at, front,
      band(m, y0, y1, d, back, e = 0) { front(m, -e, L + e, y0, y1, d); k.quad(m, at(-e, d, y1), at(L + e, d, y1), at(L, back, y1), at(0, back, y1)); k.quad(m, at(0, back, y0), at(L, back, y0), at(L + e, d, y0), at(-e, d, y0)); },
      pier(m, s, w, y0, y1, d, back) { const p = Math.max(0, s - w / 2), q = Math.min(L, s + w / 2); front(m, p, q, y0, y1, d); k.quad(m, at(p, back, y0), at(p, d, y0), at(p, d, y1), at(p, back, y1)); k.quad(m, at(q, d, y0), at(q, back, y0), at(q, back, y1), at(q, d, y1)); } });
  });
}
// One stretch of wall between two heights. wall/sp: pier and band material; f: floor height; s: band height (0 = none); bay, w: pier spacing and width; out: how far piers stand
// before the bands; c: corner width; ends: 'blank' closes the short sides; bal: balconies [every n bays, width, depth, material]; endm: their material; fin: thin mullions per bay.
function skin(k, ring, y0, y1, o) {
  const { wall = 'limestone', sp = wall, glass = 'darkglass', f = 3.8, s = 1.3, bay = 3.4, w = .9, out = .12, c = 1.1, deep = .32, ends, bal, fin = 0, finm = 'darkmetal', so = 0, blank, endm = wall } = o;
  if (blank) { k.prism(wall, ring, y0, y1, { cap: null }); return; }
  k.prism(glass, offset(ring, -deep), y0, y1, { cap: null }); const n = Math.max(1, Math.round((y1 - y0) / f)), h = (y1 - y0) / n;
  walls(k, ring, W => {
    const { L, M } = W; if (L < 1.6 || ends === 'blank' && L < M * .72) { W.band(ends ? endm : c ? wall : sp, y0, y1, out, -deep); return; }
    if (s) for (let i = 0; i < n; i++) W.band(sp, y0 + i * h, y0 + i * h + s, so, -deep, so * .99); W.band(sp, y1 - Math.min(.5, h * .15), y1, so, -deep);
    if (c) { W.pier(wall, c / 2, c, y0, y1, out, -deep); W.pier(wall, L - c / 2, c, y0, y1, out, -deep); }
    const m = Math.max(1, Math.round((L - c) / bay)), g = (L - c) / m; if (w) for (let j = 1; j < m; j++) W.pier(wall, c / 2 + j * g, Math.min(w, g * .8), y0, y1, out, -deep);
    if (fin && L > 3) for (let j = 0; j < m; j++) for (let q = 1; q <= fin; q++) W.pier(finm, c / 2 + (j + q / (fin + 1)) * g, .09, y0, y1, -deep + .1, -deep);
    if (bal && L > M * .6) for (let j = Math.floor(bal[0] / 2); j < m; j += bal[0]) for (let i = 1; i < n; i++) { const x = c / 2 + (j + .5) * g, Y = y0 + i * h, a = x - bal[1] / 2, b = x + bal[1] / 2, d = bal[2], B = bal[3] || 'concrete'; W.front(B, a, b, Y - .2, Y + 1, d); k.quad(B, W.at(a, d, Y), W.at(b, d, Y), W.at(b, 0, Y), W.at(a, 0, Y)); k.quad(B, W.at(a, 0, Y - .2), W.at(b, 0, Y - .2), W.at(b, d, Y - .2), W.at(a, d, Y - .2)); k.quad(B, W.at(a, 0, Y - .2), W.at(a, d, Y - .2), W.at(a, d, Y + 1), W.at(a, 0, Y + 1)); k.quad(B, W.at(b, d, Y - .2), W.at(b, 0, Y - .2), W.at(b, 0, Y + 1), W.at(b, d, Y + 1)); }
  });
}
// z: zones from the ground up, [height, look]; the last one has no height. top: [metres, look] for the uppermost floors. Extras: cornice [height, depth, material],
// cren (pinnacles along the roof), grow (flared top), mech (rooftop block material), more(k, shape) for what is special about one building.
export const tower = (id, { z, top, cornice, belt, cren, parapet = 1, mech = 'concrete', roof = 'roofing', more } = {}) => () => {
  const k = new Kit(), S = SHAPE[id], T = S.tiers, big = Math.max(...T.map(t => t[1].reduce((s, r) => s + area(r), 0) * (t[0] > S.h * .55 ? 1 : 0))), isMech = j => j > 0 && T[j][1].reduce((s, r) => s + area(r), 0) < big * .4 && T[j][0] - T[j - 1][0] < 14, main = T.filter((t, j) => !isMech(j)), H = main[main.length - 1][0];
  const cuts = []; let y = 0; for (const [h, l] of z) { const e = h ?? 1e4; cuts.push([y, e, l]); y = e; } if (top) { const q = H - top[0]; for (const c of cuts) c[1] = Math.min(c[1], q); cuts.push([q, 1e4, top[1]]); }
  T.forEach(([t, rings], j) => {
    const lo = j ? T[j - 1][0] : 0, next = T[j + 1]; for (const r0 of rings) {
      const r = ccw(r0), a = area(r), same = next && next[1].some(q => area(q) > a * .97 && Math.abs(q[0][0] - r0[0][0]) < 1);
      if (isMech(j)) { k.prism(mech, r, lo, t, { cap: roof }); walls(k, r, W => { if (W.L > 5) W.front('darkmetal', W.L * .2, W.L * .8, lo + (t - lo) * .35, lo + (t - lo) * .75, .06); }); continue; }
      for (const [p, q, l] of cuts) { const a0 = Math.max(p, lo), b0 = Math.min(q, t); if (b0 - a0 > .3) { const R = l.grow ? offset(r, l.grow) : r; skin(k, R, a0, b0, l); if (l.grow) k.prism(l.wall, R, a0 - .3, a0, { bottom: true, cap: null }); if (belt && p > 0 && a0 === p) walls(k, R, W => W.band(belt[2], p - belt[0], p, belt[1], -.1, belt[1])); } }
      if (same) continue; const l = cuts.find(c => c[1] >= t)[2], R = l.grow ? offset(r, l.grow) : r, inn = offset(R, -.35), m = l.sp || l.wall || 'limestone';
      k.prism(roof, offset(R, -.2), t - .3, t, {}); if (parapet) R.forEach((p, i) => { const q = R[(i + 1) % R.length], c = inn[(i + 1) % R.length], d = inn[i]; k.quad(m, P(...p, t), P(...q, t), P(...q, t + parapet), P(...p, t + parapet)); k.quad(m, P(...c, t), P(...d, t), P(...d, t + parapet), P(...c, t + parapet)); k.quad(m, P(...p, t + parapet), P(...q, t + parapet), P(...c, t + parapet), P(...d, t + parapet)); });
      if (cornice && a > 60) walls(k, R, W => { W.band(cornice[2] || m, t - cornice[0], t - cornice[0] * .45, cornice[1] * .5, -.1, cornice[1] * .5); W.band(cornice[2] || m, t - cornice[0] * .45, t + .15, cornice[1], -.1, cornice[1]); });
      if (cren) walls(k, R, W => { const n = Math.max(1, Math.round(W.L / cren[0])); for (let i = 0; i <= n; i++) W.pier(cren[2], W.L * i / n, .9, t - 3, t + cren[1] * (i % 2 ? .6 : 1), .3, -.5); });
    }
  });
  if (more) more(k, S, H); return k;
};
export { skin, walls };
