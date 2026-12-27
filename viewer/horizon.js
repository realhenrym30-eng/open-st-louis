// What can't be seen from the street isn't drawn. The buildings within 220 m make a skyline all around you: for every quarter of a degree,
// how high they reach. Something farther away that stays below that skyline over its whole width is hidden. It is tested from where you are
// and from where you will be a moment later, and always errs on the side of drawing.
const N = 1440, NEAR = 220, TAU = Math.PI * 2;
export class Horizon {
  constructor() { this.eyes = []; }
  look(eyes, rings) {
    this.eyes = eyes.map(([x, y, z]) => {
      const h = new Float32Array(N).fill(-9); for (const r of rings) {
        const top = (r.stand || 0) + (r.eaves ?? 0) - z; if (!(top > 1) || Math.abs(r[0][0] - x) > NEAR + 200 || Math.abs(r[0][1] - y) > NEAR + 200) continue;
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length], ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y, far = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by)); if (far > NEAR) continue;
          let p = Math.atan2(ay, ax), q = Math.atan2(by, bx), d = q - p; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; if (d < 0) { p = q; d = -d; } if (p < 0) p += TAU;
          const t = top / far, k0 = Math.ceil(p / TAU * N - .12), k1 = Math.floor((p + d) / TAU * N + .12); for (let k = k0; k < k1; k++) { const m = k % N; if (t > h[m]) h[m] = t; }
        } }
      return { x, y, z, h };
    });
  }
  // Centre, half width on the ground, and top (metres above the map's zero).
  hides(x, y, r, top) {
    if (!this.eyes.length) return false; for (const e of this.eyes) { const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d - r < NEAR + 10) return false; const t = (top - e.z) / (d - r), w = Math.asin(Math.min(1, r / d)), a = Math.atan2(dy, dx), k0 = Math.floor((a - w) / TAU * N) - 1, k1 = Math.ceil((a + w) / TAU * N) + 1; for (let k = k0; k <= k1; k++) if (e.h[((k % N) + N) % N] < t + .004) return false; }
    return true;
  }
}
