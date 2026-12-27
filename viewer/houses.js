// Ordinary houses matched to the public aerial picture: each roof takes its own colour from the USGS / USDA NAIP photo of its
// cell, drawn as clean shingles instead of the blurry photo. Walls can't be seen from above, so theirs stay a guess.
import * as T from 'three';

// data: pixels of the cell's aerial; frame: { x0, y0, w, h } in map metres.
export function aerialSampler(data, frame) {
  const { data: px, width: W, height: H } = data, sx = W / frame.w, sy = H / frame.h, at = (x, y) => [Math.floor((x - frame.x0) * sx), Math.floor((frame.y0 + frame.h - y) * sy)];
  const inR = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const mpx = 1 / sx, mpy = 1 / sy;
  const lin = v => (v / 255) ** 2.2;
  return {
    // Where the photo shows lawn, on a 256 x 256 grid (about 2 m); the same rule as groundAt in ground.js.
    lawn() { const n = 256, out = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let r = 0, g = 0, b = 0; for (const [u, v] of [[.2, .2], [.8, .3], [.3, .8], [.7, .7]]) { const k = (Math.min(H - 1, Math.floor((j + v) / n * H)) * W + Math.min(W - 1, Math.floor((i + u) / n * W))) * 4; r += px[k]; g += px[k + 1]; b += px[k + 2]; } r = lin(r / 4); g = lin(g / 4); b = lin(b / 4); out[j * n + i] = g - Math.max(r * .93, b * 1.02) > .008 ? 1 : 0; } return (x, y) => { const i = Math.floor((x - frame.x0) / frame.w * n), j = Math.floor((frame.y0 + frame.h - y) / frame.h * n); return i >= 0 && j >= 0 && i < n && j < n && out[j * n + i] > 0; }; },
    // Usual colour of a roof, 0..255. Edges, tree tops and deep shade are left out. null when too little of the roof shows.
    roof(ring) {
      const X = ring.map(p => p[0]), Y = ring.map(p => p[1]), [i0, j0] = at(Math.min(...X), Math.max(...Y)), [i1, j1] = at(Math.max(...X), Math.min(...Y)), seen = []; let all = 0;
      for (let j = Math.max(0, j0); j <= Math.min(H - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W - 1, i1); i++) {
        const x = frame.x0 + (i + .5) * mpx, y = frame.y0 + frame.h - (j + .5) * mpy, e = 1.1; if (!inR(x - e, y, ring) || !inR(x + e, y, ring) || !inR(x, y - e, ring) || !inR(x, y + e, ring)) continue; all++;
        const k = (j * W + i) * 4, r = px[k], g = px[k + 1], b = px[k + 2], L = r * .3 + g * .59 + b * .11; if (g > r + 3 && g > b + 8 || L < 52) continue; seen.push([L, r, g, b]);
      }
      if (seen.length < 8 || seen.length < all * .22) return null; seen.sort((a, b) => a[0] - b[0]); const mid = seen.slice(Math.floor(seen.length * .3), Math.ceil(seen.length * .75)), s = [0, 0, 0]; for (const q of mid) for (let k = 0; k < 3; k++) s[k] += q[k + 1]; return s.map(v => v / mid.length);
    },
    // Swimming pools: small, compact patches of clear blue-green. Each comes back as a turned rectangle.
    pools(blocked) {
      const seen = new Uint8Array(W * H), out = [], is = k => { const r = px[k * 4], g = px[k * 4 + 1], b = px[k * 4 + 2]; return b > 115 && b - r > 42 && g - r > 24 && b > g - 12 && b - g < 60; };
      for (let s = 0; s < W * H; s++) { if (seen[s] || !is(s)) continue; const q = [s]; seen[s] = 1; for (let h = 0; h < q.length && q.length < 700; h++) { const k = q[h], x = k % W; for (const [n, ok] of [[k - 1, x > 0], [k + 1, x < W - 1], [k - W, k >= W], [k + W, k < W * (H - 1)]]) if (ok && !seen[n] && is(n)) { seen[n] = 1; q.push(n); } }
        const A = q.length * mpx * mpy; if (A < 16 || A > 190) continue; let mx = 0, my = 0; const P = q.map(k => [frame.x0 + (k % W + .5) * mpx, frame.y0 + frame.h - (Math.floor(k / W) + .5) * mpy]); for (const p of P) { mx += p[0] / P.length; my += p[1] / P.length; } let xx = 0, xy = 0, yy = 0; for (const [x, y] of P) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; }
        const a = .5 * Math.atan2(2 * xy, xx - yy), c = Math.cos(a), d = Math.sin(a), U = P.map(([x, y]) => (x - mx) * c + (y - my) * d), V = P.map(([x, y]) => -(x - mx) * d + (y - my) * c), l = Math.max(...U) - Math.min(...U) + mpx, w = Math.max(...V) - Math.min(...V) + mpy; if (l * w > A * 1.75 || l > w * 4 || w < 2.6 || blocked([mx, my])) continue; const k = Math.sqrt(A / (l * w)); out.push({ x: mx, y: my, a, l: l * k, w: w * k }); }
      return out;
    },
  };
}

const lin = ([r, g, b]) => new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
const BRICKS = ['#96604e', '#8a5646', '#a06a55', '#7f5548', '#a5705a', '#b08a72'], PAINTED = ['#e4ddcf', '#d9d3c6'], WARM = ['#e6dcc6', '#d9c9a8', '#cdbb9d', '#e9e3d4', '#b9a58a'], COOL = ['#dfe2e1', '#c3ccd0', '#a9b6ba', '#8e9ca3', '#efece4', '#b4beb0'];
const roll = (h, n) => (Math.imul(h ^ h >>> 13, 1274126177) >>> 0) % n;
// d: what describe() worked out. Changes the roof, and the wall where nothing about it is mapped.
export function matchHouse(d, ring, tags, rec, sky, near) {
  if (!rec || rec.t !== 'surface') return; const A = Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; if (A > 750 || rec.h > 15 || !/^(yes|house|detached|semidetached_house|terrace|bungalow|residential|garage|garages|shed|cabin|farm)$/.test(d.type)) return;
  const s = rec.dm.slice().sort((a, b) => a - b), rise = (s[Math.floor(s.length * .92)] - s[Math.floor(s.length * .2)]) / 10; if (rise < 1.1) return;   // flat roofs keep the aerial itself
  let c = sky?.roof(ring), src = 'colour taken from the USGS aerial picture'; if (c) { near.push(c); if (near.length > 60) near.shift(); } else if (near.length) { c = near[roll(d.h, near.length)]; src = 'colour guessed from nearby roofs: trees hide this one'; } else return;
  d.roofMat = 'roof_house'; if (!tags['roof:colour']) d.roofCol = lin([c[0] * 1.02, c[1] * .985, c[2] * .89].map(v => 124 + (v - 124) * 1.1)).multiplyScalar(.95); d.roofSrc = src;
  if (Math.hypot(...ring[0]) < 14000 || !/^guessed from building type/.test(d.styleSrc)) return;
  const block = Math.imul(Math.floor(ring[0][0] / 170), 73856093) ^ Math.imul(Math.floor(ring[0][1] / 170), 19349663), brick = roll(d.h, 10) < (roll(block, 10) < 6 ? 8 : 3), warm = c[0] - c[2] > 14; d.style = brick ? 'brick' : 'siding'; if (tags['building:colour'] || tags.colour) return;
  d.wallCol = new T.Color((p => p[roll(d.h >>> 3, p.length)])(brick ? (roll(d.h >>> 6, 9) ? BRICKS : PAINTED) : warm ? WARM : COOL)).multiplyScalar(.93 + roll(d.h >>> 5, 12) / 100); d.styleSrc = 'guessed from the neighbourhood and the roof colour';
}
// Texture position on a sloped roof so shingle rows run level along the house's own axes. g: metres in the house frame; slope: rise along u and v around the face; up: how level the face is.
export function shingleAt(g, [du, dv], up) {
  const k = 1 / Math.max(.4, up); return Math.abs(du) > Math.abs(dv) ? [g[1] / 2.4, Math.sign(du) * g[0] * k / 2.4] : [g[0] / 2.4, Math.sign(dv || 1) * g[1] * k / 2.4];
}
export function drawPool(M, p, id) {
  const c = Math.cos(p.a), s = Math.sin(p.a), white = new T.Color(1, 1, 1), ring = (l, w, r) => { const o = []; for (const [i, j, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 4; k++) { const a = (t + k / 4) * Math.PI / 2, u = i * (l / 2 - r) + r * Math.cos(a), v = j * (w / 2 - r) + r * Math.sin(a); o.push([p.x + u * c - v * s, p.y + u * s + v * c]); } return o; };
  const fan = (mat, R, y) => { for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; M.tri(mat, [p.x, y, -p.y], [a[0], y, -a[1]], [b[0], y, -b[1]], [p.x / 3, p.y / 3], [a[0] / 3, a[1] / 3], [b[0] / 3, b[1] / 3], white, id, 0, [0, 1, 0]); } };
  fan('poolrim', ring(p.l + 1.8, p.w + 1.8, .7), .05); fan('poolwater', ring(p.l, p.w, Math.min(p.l, p.w) * .22), .09);
}
