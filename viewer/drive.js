// Driving: a car with tyres that grip and slide, solid buildings and trees, cars that can be shoved, street things that
// break off, damage, fire and explosions. Everything here is a game rule, not a measurement.
// Map metres: x east, y north, z up. A car's heading a is measured from east, counter-clockwise.
import * as T from 'three';
import { terrain, hereAt } from './terrain.js';
import { inside } from './geometry.js';
import { high } from './roads.js';
import { removeProp, propInfo, propGeometry, propMaterial } from './props.js';
import { bodySize } from './traffic.js';

const G = 9.81, MASS = [1450, 2100, 11000, 8000], hyp = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = Math.random;

// ---------- fire, smoke, sparks, water ----------
class Puffs {
  constructor(scene, n = 1100) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); const g = new T.BufferGeometry(); this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.siz = new Float32Array(n);
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('col', new T.BufferAttribute(this.col, 4)); g.setAttribute('siz', new T.BufferAttribute(this.siz, 1)); this.u = { h: { value: 900 }, dim: { value: 1 } };
    this.mesh = new T.Points(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 col; attribute float siz; uniform float h; varying vec4 c; void main() { c = col; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = siz <= 0.0 ? 0.0 : min(700.0, siz * h / max(0.3, -m.z)); if (siz <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: 'varying vec4 c; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q), n = 0.5 + 0.5 * sin(q.x * 5.0 + c.r * 9.0) * cos(q.y * 6.0 + c.g * 7.0), k = max(0.0, 1.0 - r) * mix(1.0, n, 0.35); gl_FragColor = vec4(c.rgb * k, c.a * k); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 40; this.mesh.visible = false; scene.add(this.mesh);
  }
  // kind: 0 fire (gives light), 1 smoke, 2 spark, 3 water, 4 dust
  add(kind, x, y, z, vx, vy, vz, size, life) { Object.assign(this.p[this.i], { kind, x, y, z, vx, vy, vz, size, life, t: 0 }); this.i = (this.i + 1) % this.n; }
  update(dt, cam, height) {
    let live = 0; this.u.h.value = height * .5 * cam.projectionMatrix.elements[5]; const dim = this.u.dim.value;
    this.p.forEach((p, i) => { if (p.life <= 0) { this.siz[i] = 0; return; } p.t += dt; if (p.t >= p.life) { p.life = 0; this.siz[i] = 0; return; } live++; const u = p.t / p.life, k = p.kind, drag = Math.exp(-dt * [1.7, .8, .4, .2, 2][k]); p.vx *= drag; p.vy *= drag; p.vz = p.vz * drag + dt * [3.2, 1.4, -9, -9.8, .3][k]; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.pos.set([p.x, p.z, -p.y], i * 3);
      const f = Math.min(1, u * 9) * (1 - u); this.siz[i] = p.size * [.55 + u * 1.2, .5 + u * 2.4, 1, 1 + u, .5 + u * 2][k];
      this.col.set(k === 0 ? [3.4 * f, (1.7 - u * 1.3) * f * .95, .35 * f * (1 - u), .12 * f] : k === 1 ? [.05 * f * dim, .048 * f * dim, .046 * f * dim, .72 * f] : k === 2 ? [4 * (1 - u), 2.2 * (1 - u), .6 * (1 - u), 0] : k === 3 ? [.55 * f * dim, .62 * f * dim, .68 * f * dim, .5 * f] : [.34 * f * dim, .3 * f * dim, .25 * f * dim, .4 * f], i * 4); });
    this.mesh.visible = live > 0; if (live || this.was) for (const a of Object.values(this.mesh.geometry.attributes)) a.needsUpdate = true; this.was = live;
  }
}

// ---------- tyre marks and scorched ground ----------
class Marks {
  constructor(scene) {
    const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = o => new T.MeshBasicMaterial({ color: 0x0b0a09, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 });
    this.skid = new T.InstancedMesh(flat, mat(.42), 900); this.burn = new T.InstancedMesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat(.6), 24); this.n = [0, 0]; this.o = new T.Object3D(); this.o.rotation.order = 'YXZ';
    for (const m of [this.skid, this.burn]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); }
  }
  put(m, w, x, y, z, a, pitch, sx, sz) { const i = this.n[w]++ % m.instanceMatrix.count; this.o.position.set(x, z, -y); this.o.rotation.set(0, a, pitch, 'YXZ'); this.o.scale.set(sx, 1, sz); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); m.count = Math.min(this.n[w], m.instanceMatrix.count); m.instanceMatrix.needsUpdate = true; }
  line(a, b, w = .2) { const L = hyp(b[0] - a[0], b[1] - a[1]); if (L < .05 || L > 4) return; this.put(this.skid, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .03, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(b[2] - a[2], L), L * 1.06, w); }
  scorch(x, y, z, r) { this.put(this.burn, 1, x, y, z + .05, rnd() * 6, 0, r, r * .8); }
}

// ---------- sound, made on the spot ----------
class Sound {
  constructor() { this.mute = false; }
  start() { if (this.c || !(window.AudioContext || window.webkitAudioContext)) return this.c?.resume?.(); try { const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createGain(); this.out.gain.value = .5; const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; this.noise = n;
    const low = this.low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 400; this.eng = c.createGain(); this.eng.gain.value = 0; low.connect(this.eng).connect(this.out); this.osc = [1, .5, 1.51].map((m, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'square' : 'sawtooth'; o.frequency.value = 40 * m; o.connect(low); o.start(); return [o, m]; });
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 2.2; this.skid = c.createGain(); this.skid.gain.value = 0; s.connect(f).connect(this.skid).connect(this.out); s.start(); this.hum = [385, 480].map(q => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = q; o.start(); return o; }); this.horn = c.createGain(); this.horn.gain.value = 0; const h = c.createBiquadFilter(); h.type = 'lowpass'; h.frequency.value = 1600; this.hum.forEach(o => o.connect(h)); h.connect(this.horn).connect(this.out); } catch { this.c = null; } }
  engine(on, rpm, gas, slip, horn) { if (!this.c) return; const t = this.c.currentTime, k = this.mute ? 0 : 1; for (const [o, m] of this.osc) o.frequency.setTargetAtTime(rpm * m, t, .04); this.low.frequency.setTargetAtTime(260 + rpm * 5 + gas * 700, t, .06); this.eng.gain.setTargetAtTime(on ? k * (.05 + gas * .07) : 0, t, .08); this.skid.gain.setTargetAtTime(k * clamp(slip, 0, 1) * .22, t, .05); this.horn.gain.setTargetAtTime(horn ? k * .09 : 0, t, .012); }
  hit(kind, vol) { if (!this.c || this.mute || vol < .02) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), [len, f0, f1, v] = { crash: [.45, 2600, 260, .9], thud: [.22, 700, 120, .7], clang: [.5, 3600, 1500, .4], boom: [2.4, 900, 40, 2.2], glass: [.35, 6500, 4200, .4] }[kind]; s.buffer = this.noise; f.type = kind === 'clang' ? 'bandpass' : 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v * Math.min(1, vol), t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(this.out); s.start(t, rnd()); s.stop(t + len); if (kind === 'boom') { const o = c.createOscillator(), q = c.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(24, t + 1.2); q.gain.setValueAtTime(1.6 * Math.min(1, vol), t); q.gain.exponentialRampToValueAtTime(.001, t + 1.5); o.connect(q).connect(this.out); o.start(t); o.stop(t + 1.5); } }
}

// ---------- shapes that touch ----------
const axes = b => { const c = Math.cos(b.a), s = Math.sin(b.a); b.ux = c; b.uy = s; return b; };
const corners = b => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + b.ux * b.hx * i - b.uy * b.hy * j, b.y + b.uy * b.hx * i + b.ux * b.hy * j]);
const holds = (b, p, e = .03) => { const dx = p[0] - b.x, dy = p[1] - b.y; return Math.abs(dx * b.ux + dy * b.uy) < b.hx + e && Math.abs(-dx * b.uy + dy * b.ux) < b.hy + e; };
// Two cars: normal from A to B, depth and touching point, or null.
function boxBox(A, B) {
  const dx = B.x - A.x, dy = B.y - A.y; if (dx * dx + dy * dy > (A.rad + B.rad) ** 2) return null; let best = 1e9, nx = 0, ny = 0;
  for (const [x, y] of [[A.ux, A.uy], [-A.uy, A.ux], [B.ux, B.uy], [-B.uy, B.ux]]) { const r = b => b.hx * Math.abs(b.ux * x + b.uy * y) + b.hy * Math.abs(-b.uy * x + b.ux * y), d = dx * x + dy * y, o = r(A) + r(B) - Math.abs(d); if (o <= 0) return null; if (o < best) { best = o; const s = d < 0 ? -1 : 1; nx = x * s; ny = y * s; } }
  const P = [...corners(A).filter(p => holds(B, p)), ...corners(B).filter(p => holds(A, p))], p = P.length ? [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length] : [A.x + dx / 2, A.y + dy / 2]; return { nx, ny, d: best, p };
}
// A car and a wall: normal from the wall to the car.
function boxWall(A, ax, ay, bx, by) {
  const L = (x, y) => { const dx = x - A.x, dy = y - A.y; return [dx * A.ux + dy * A.uy, -dx * A.uy + dy * A.ux]; }, p = L(ax, ay), q = L(bx, by); let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
  for (const [d, o, h] of [[dx, p[0], A.hx], [dy, p[1], A.hy]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(o) > h) return null; continue; } let a = (-h - o) / d, b = (h - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 >= t1) return null; }
  const c0 = [p[0] + dx * t0, p[1] + dy * t0], c1 = [p[0] + dx * t1, p[1] + dy * t1], m = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2], len = hyp(dx, dy) || 1, tc = -(p[0] * dx + p[1] * dy) / (len * len); let nx, ny, d;
  if (tc > -.02 && tc < 1.02) { nx = -dy / len; ny = dx / len; const s = -(p[0] * nx + p[1] * ny); if (s < 0) { nx = -nx; ny = -ny; } d = A.hx * Math.abs(nx) + A.hy * Math.abs(ny) - Math.abs(s); }
  else { const ex = A.hx - Math.min(Math.abs(c0[0]), Math.abs(c1[0])), ey = A.hy - Math.min(Math.abs(c0[1]), Math.abs(c1[1])); if (ex < ey) { nx = -Math.sign(m[0] || 1); ny = 0; d = ex; } else { nx = 0; ny = -Math.sign(m[1] || 1); d = ey; } }
  return { nx: nx * A.ux - ny * A.uy, ny: nx * A.uy + ny * A.ux, d, p: [A.x + m[0] * A.ux - m[1] * A.uy, A.y + m[0] * A.uy + m[1] * A.ux] };
}
function boxDisc(A, x, y, r) { const dx = x - A.x, dy = y - A.y, u = dx * A.ux + dy * A.uy, v = -dx * A.uy + dy * A.ux, cu = clamp(u, -A.hx, A.hx), cv = clamp(v, -A.hy, A.hy), ou = cu - u, ov = cv - v, D = hyp(ou, ov); if (D >= r) return null; let nu, nv, d; if (D > 1e-4) { nu = ou / D; nv = ov / D; d = r - D; } else { const ex = A.hx - Math.abs(u), ey = A.hy - Math.abs(v); if (ex < ey) { nu = -Math.sign(u); nv = 0; d = ex + r; } else { nu = 0; nv = -Math.sign(v); d = ey + r; } } return { nx: nu * A.ux - nv * A.uy, ny: nu * A.uy + nv * A.ux, d, p: [x, y] }; }
// Push two bodies apart (B null: something that never moves). Normal points to A. Returns how hard A was hit, m/s.
function bounce(A, B, nx, ny, p, e, mu) {
  const rx = p[0] - A.x, ry = p[1] - A.y, sx = B ? p[0] - B.x : 0, sy = B ? p[1] - B.y : 0, vx = A.vx - A.w * ry - (B ? B.vx - B.w * sy : 0), vy = A.vy + A.w * rx - (B ? B.vy + B.w * sx : 0), vn = vx * nx + vy * ny; if (vn >= 0) return 0;
  const inv = (x, y) => 1 / A.m + (rx * y - ry * x) ** 2 / A.I + (B ? 1 / B.m + (sx * y - sy * x) ** 2 / B.I : 0), j = -(1 + e) * vn / inv(nx, ny), tx = -ny, ty = nx, vt = vx * tx + vy * ty, f = clamp(-vt / inv(tx, ty), -mu * j, mu * j), X = nx * j + tx * f, Y = ny * j + ty * f;
  A.vx += X / A.m; A.vy += Y / A.m; A.w += (rx * Y - ry * X) / A.I; if (B) { B.vx -= X / B.m; B.vy -= Y / B.m; B.w -= (sx * Y - sy * X) / B.I; } return j / A.m;
}

// ---------- everything that moves on its own ----------
export class Crash {
  constructor({ scene, traffic, walker, cells, water }) { Object.assign(this, { scene, traffic, walker, cells, water }); this.loose = []; this.debris = []; this.springs = []; this.puffs = new Puffs(scene); this.marks = new Marks(scene); this.sound = new Sound(); this.player = null; this.shake = 0; this.eye = { x: 0, y: 0, z: 0 }; traffic.loose = this.loose; }
  // Ground, or the highest road deck that this height can stand on.
  floor(x, y, z) { const g = hereAt(x, y) + .08, d = this.traffic.deck(x, y, z); return d !== null && d > g ? d : g; }
  body(o) { const [hx, hy] = bodySize(o.kind), m = MASS[o.kind], b = { vx: 0, vy: 0, vz: 0, w: 0, pitch: 0, roll: 0, vp: 0, vr: 0, hp: 100, fire: 0, dead: false, air: false, still: 0, age: 0, lights: false, lean: 0, dive: 0, ...o, hx, hy, m, I: m * (hx * hx + hy * hy) / 3, rad: hyp(hx, hy) }; b.z ??= this.floor(b.x, b.y, hereAt(b.x, b.y) + 1); return axes(b); }
  free(b) { this.loose.push(b); if (this.loose.length > 70) { const i = this.loose.findIndex(q => q !== b && q.still > 1 && !q.mine); this.loose.splice(Math.max(0, i), 1); } return b; }
  // A car from the traffic that has been hit no longer follows its lane.
  knock(c) { const v = c.v, p = this.traffic.take(c); return this.free(this.body({ ...p, vx: Math.cos(p.a) * v, vy: Math.sin(p.a) * v, lights: true, was: true })); }
  unpark(m, i, q) { q.gone = true; m.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; return { x: q[0], y: q[1], a: q[2], kind: q[4], col: q[3] }; }
  *near(what, x, y, r) { for (const c of this.cells.values()) { const H = c.solid?.[what]; if (!H) continue; for (let i = Math.floor((x - r) / 12); i <= (x + r) / 12; i++) for (let j = Math.floor((y - r) / 12); j <= (y + r) / 12; j++) { const L = H.get(i + '_' + j); if (L) yield* L; } } }
  loud(x, y) { return 1 / (1 + (hyp(x - this.eye.x, y - this.eye.y) / 28) ** 1.6); }
  sparks(p, z, n, vx = 0, vy = 0) { for (let i = 0; i < n; i++) this.puffs.add(2, p[0], p[1], z + .5, vx * .4 + (rnd() - .5) * 7, vy * .4 + (rnd() - .5) * 7, rnd() * 4, .05 + rnd() * .05, .25 + rnd() * .4); }
  hurt(b, dv, p) { if (dv < 2.2) return; const mine = b === this.player; if (!b.dead) b.hp -= (dv - 2) * (mine ? 1.9 : 4.4) * (b.kind > 1 ? .4 : 1); if (p) this.sparks(p, b.z, Math.min(16, dv * 1.4 | 0), b.vx, b.vy); this.sound.hit(dv > 6 ? 'crash' : 'thud', this.loud(b.x, b.y) * clamp(dv / 11, .15, 1)); if (dv > 8) this.sound.hit('glass', this.loud(b.x, b.y)); if (mine) this.shake = Math.max(this.shake, Math.min(.55, dv * .035)); if (b.hp <= 0 && !b.fire && !b.dead) b.fire = .001; }
  explode(b) {
    b.dead = true; b.fire = 0; b.burn = 14; b.hp = 0; b.lights = false; b.vz = 6.5 + rnd() * 2; b.air = true; b.vp = (rnd() - .5) * 4; b.vr = (rnd() < .5 ? -1 : 1) * (2 + rnd() * 3); b.w += (rnd() - .5) * 3; b.still = 0; this.blast(b.x, b.y, b.z, b); }
  blast(x, y, z, own) {
    const R = 10, P = this.puffs; this.sound.hit('boom', this.loud(x, y) * 1.6); this.shake = Math.max(this.shake, 1.3 * this.loud(x, y)); this.marks.scorch(x, y, this.floor(x, y, z + 1), 4.2);
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, s = 3 + rnd() * 9; P.add(0, x, y, z + .8, Math.cos(a) * s, Math.sin(a) * s, 2 + rnd() * 9, 3 + rnd() * 3.5, .5 + rnd() * .8); } for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, s = rnd() * 5; P.add(1, x, y, z + 1.6, Math.cos(a) * s, Math.sin(a) * s, 3 + rnd() * 5, 3 + rnd() * 3, 2.2 + rnd() * 2.6); } for (let i = 0; i < 44; i++) { const a = rnd() * 6.283, s = 6 + rnd() * 16; P.add(2, x, y, z + 1, Math.cos(a) * s, Math.sin(a) * s, 3 + rnd() * 13, .09 + rnd() * .1, .8 + rnd()); }
    for (const c of [...this.traffic.cars]) if (hyp(c.pos.x - x, c.pos.y - y) < R && Math.abs(c.pos.z - z) < 5) this.knock(c); for (const e of [...this.near('parked', x, y, R)]) { const q = e[2]; if (!q.gone && hyp(q[0] - x, q[1] - y) < R) this.free(this.body(this.unpark(...e))); }
    for (const b of [...this.loose, this.player]) { if (!b || b === own) continue; const dx = b.x - x, dy = b.y - y, d = hyp(dx, dy); if (d > R || Math.abs(b.z - z) > 6) continue; const k = (1 - d / R) * 1450 / b.m; b.vx += dx / (d || 1) * 15 * k; b.vy += dy / (d || 1) * 15 * k; if (k > .25) { b.vz = 7 * k; b.air = true; b.vr = (rnd() - .5) * 6 * k; b.w += (rnd() - .5) * 5 * k; } b.still = 0; b.hp -= 105 * (1 - d / R) * (b === this.player ? .6 : 1); if (b.hp <= 0 && !b.dead && !b.fire) b.fire = 2.4 + rnd() * .9; }
    for (const s of [...this.near('props', x, y, 8)]) if (!s.gone && !s.hard && hyp(s.x - x, s.y - y) < 7) this.snap(s, s.x - x, s.y - y, 9); if (this.walker.on && !this.walker.riding && hyp(this.walker.p.x - x, -this.walker.p.z - y) < 6) this.onKill?.(); }
  // Something at the roadside breaks off and flies.
  snap(s, vx, vy, v) {
    removeProp(s); const L = hyp(vx, vy) || 1, K = s.k === 'tree' ? { h: s.h, m: .04 } : propInfo(s.k), m = new T.Mesh(s.geo || propGeometry(s.k), s.mat || propMaterial); m.castShadow = true; m.scale.setScalar(s.s || 1); const z = hereAt(s.x, s.y); m.position.set(s.x, z, -s.y); m.rotation.y = s.a || 0; this.scene.add(m);
    const tall = K.h > 2, ax = new T.Vector3(vx / L, 0, -vy / L).cross(new T.Vector3(0, 1, 0)).negate().normalize(); this.debris.push({ m, ax, x: s.x, y: s.y, z, vx: vx / L * v * (tall ? .28 : .75), vy: vy / L * v * (tall ? .28 : .75), vz: tall ? .8 : 2 + v * .22, tilt: 0, vt: tall ? .7 + v * .06 : 2 + v * .4, tall, base: m.quaternion.clone(), age: 0 }); this.sound.hit(K.h > 5 ? 'clang' : 'thud', this.loud(s.x, s.y)); this.sparks([s.x, s.y], z, K.h > 2 ? 12 : 5, vx / L * v, vy / L * v); if (K.water) this.springs.push({ x: s.x, y: s.y, z, t: 40 }); if (this.debris.length > 60) { const d = this.debris.shift(); this.scene.remove(d.m); } }
  // One small step of time for one car, not counting its engine and tyres.
  move(b, h) {
    b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; axes(b); const mine = b === this.player, g = this.floor(b.x, b.y, b.z);
    if (b.air) { b.vz -= G * 1.25 * h; b.z += b.vz * h; b.pitch += b.vp * h; b.roll += b.vr * h; if (b.z <= g) { const hit = -b.vz; b.z = g; b.air = false; if (hit > 3.5) { this.hurt(b, hit * .55, null); this.puff(b, 6); } if (hit > 4 && !mine) { b.vz = hit * .22; b.air = true; b.vr *= .5; b.vp *= .4; } else b.vz = 0; } }
    else { const drop = b.z - g, up = (g - b.z) / h, v0 = hyp(b.vx, b.vy); if (drop > .3 + Math.max(0, -b.vz) * h * 1.6) { b.air = true; b.vz = Math.max(b.vz, -1); b.vp = b.vp || 0; } else { b.z = g > b.z ? g : Math.max(g, b.z - (5 + v0 * .3) * h); b.vz = clamp(b.vz + (clamp(up, -9, 9) - b.vz) * Math.min(1, h * 6), -9, 9);
      const H = (d) => this.floor(b.x + b.ux * d, b.y + b.uy * d, b.z), S = (d) => this.floor(b.x - b.uy * d, b.y + b.ux * d, b.z); if ((b.tick = (b.tick || 0) + 1) % 3 === 0) { const f = H(b.hx * .95), k = H(-b.hx * .95), l = S(b.hy), r = S(-b.hy); b.slope = Math.abs(f - k) < 2.2 ? Math.atan2(f - k, b.hx * 1.9) : b.slope || 0; b.bank = Math.abs(l - r) < 1 ? Math.atan2(l - r, b.hy * 2) : 0; }
      const flip = Math.round(b.roll / Math.PI) * Math.PI, over = Math.abs(Math.round(b.roll / Math.PI)) % 2 === 1; b.over = over; b.pitch += ((b.slope || 0) * (over ? -1 : 1) + (over ? 0 : b.dive) - b.pitch) * Math.min(1, h * 7); b.roll += (flip - (b.bank || 0) + (over ? 0 : b.lean) - b.roll) * Math.min(1, h * 7); if (over && !b.dead) { b.hp -= h * 9; if (b.hp <= 0 && !b.fire) b.fire = .001; } } }
    if (b.zs === undefined || Math.abs(b.zs - b.z) > 1.2 || b.air) { b.zs = b.z; b.vs = b.vz; } else { b.vs += ((b.z - b.zs) * 170 + (b.vz - b.vs) * 21) * h; b.zs = clamp(b.zs + b.vs * h, b.z - .12, b.z + .22); }
    this.touch(b, h);
  }
  puff(b, n) { for (let i = 0; i < n; i++) this.puffs.add(4, b.x + (rnd() - .5) * 3, b.y + (rnd() - .5) * 3, b.z + .2, (rnd() - .5) * 4, (rnd() - .5) * 4, rnd() * 1.5, .9, .8); }
  touch(b, h) {
    // buildings
    const cx = Math.floor(b.x / 12), cy = Math.floor(b.y / 12), W = this.walker.hash; let seen;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of W.get((cx + i) + '_' + (cy + j)) || []) { if (e[4] < b.z + .4 || Math.min(e[0], e[2]) > b.x + b.rad || Math.max(e[0], e[2]) < b.x - b.rad || Math.min(e[1], e[3]) > b.y + b.rad || Math.max(e[1], e[3]) < b.y - b.rad || seen?.has(e)) continue; const c = boxWall(b, e[0], e[1], e[2], e[3]); if (!c || c.d > 2.4) continue; (seen ||= new Set()).add(e); b.x += c.nx * c.d; b.y += c.ny * c.d; this.hurt(b, bounce(b, null, c.nx, c.ny, c.p, .12, b === this.player ? .16 : .32), c.p); if (b === this.player) b.w *= .8; }
    // side walls of ramps and bridges, from the road as well as from outside
    for (const e of b.rails || []) { if (b.z + 1.2 < e[4] || b.z + .45 > e[5]) continue; const c = boxWall(b, e[0], e[1], e[2], e[3]); if (!c || c.d > 2.4) continue; b.x += c.nx * c.d; b.y += c.ny * c.d; this.hurt(b, bounce(b, null, c.nx, c.ny, c.p, .15, .22), c.p); }
    // street things break; pillars and grown trees do not
    for (const s of b.props || []) { if (s.gone || b.z > s.z + s.h || hyp(s.x - b.x, s.y - b.y) > b.rad + s.r) continue; const c = boxDisc(b, s.x, s.y, s.r); if (!c) continue; const v = hyp(b.vx, b.vy);
      if (s.hard) { b.x += c.nx * c.d; b.y += c.ny * c.d; this.hurt(b, bounce(b, null, c.nx, c.ny, c.p, .15, .3), c.p); } else { const k = (s.k === 'tree' ? .1 : propInfo(s.k).m) * 1450 / b.m; if (v < 1.5) { b.x += c.nx * c.d; b.y += c.ny * c.d; b.vx *= .5; b.vy *= .5; continue; } this.snap(s, b.vx, b.vy, v); b.vx *= 1 - k; b.vy *= 1 - k; b.w += (c.p[0] - b.x) * c.ny * k * 1.2; if (!b.dead) b.hp -= k * v * .9; if (b === this.player) this.shake = Math.max(this.shake, k * 2.2); } }
    // railings of raised roads
    const on = this.traffic.span(b.x, b.y, b.z); if (on && on.e.r.rail && b.z - on.h < 1.1) for (const p of corners(b)) { const s = this.traffic.span(p[0], p[1], b.z, .12); if (s || hereAt(...p) > b.z - .7) continue; const q = this.traffic.span(p[0], p[1], b.z, 3.5); if (!q || !q.e.r.rail) continue; const nx = q.dx / q.d, ny = q.dy / q.d, d = q.d - q.e.r.w / 2; b.x -= nx * d; b.y -= ny * d; this.hurt(b, bounce(b, null, -nx, -ny, p, .12, .22), p); }
    if (this.wet(b)) { b.vx *= 1 - h * 2.4; b.vy *= 1 - h * 2.4; b.sink = (b.sink || 0) + h; if (rnd() < h * 40) this.puffs.add(3, b.x + (rnd() - .5) * 4, b.y + (rnd() - .5) * 3, b.z + .3, (rnd() - .5) * 3, (rnd() - .5) * 3, 3 + rnd() * 3, .5, .8); } else b.sink = 0;
  }
  wet(b) { if (b.air || !this.water) return false; if ((b.wt = (b.wt || 0) + 1) % 12 === 1) { b.isWet = false; if (this.traffic.deck(b.x, b.y, b.z) === null) for (const w of this.water) { w.box ||= [Math.min(...w.outer.map(p => p[0])), Math.max(...w.outer.map(p => p[0])), Math.min(...w.outer.map(p => p[1])), Math.max(...w.outer.map(p => p[1]))]; if (b.x > w.box[0] && b.x < w.box[1] && b.y > w.box[2] && b.y < w.box[3] && inside([b.x, b.y], w.outer) && !(w.holes || []).some(o => inside([b.x, b.y], o))) { b.isWet = true; break; } } } return b.isWet; }
  pair(A, B) { if (A.dead && A.air || Math.abs(A.z - B.z) > 1.7) return; const c = boxBox(A, B); if (!c) return; const k = B.m / (A.m + B.m); A.x -= c.nx * c.d * k; A.y -= c.ny * c.d * k; B.x += c.nx * c.d * (1 - k); B.y += c.ny * c.d * (1 - k); const v = bounce(A, B, -c.nx, -c.ny, c.p, .22, .35); if (v > .3) A.still = B.still = 0; this.hurt(A, v, c.p); this.hurt(B, v * A.m / B.m, null); }
  // Sliding and rolling of a car nobody drives.
  coast(b, h) { const f = b.vx * b.ux + b.vy * b.uy, s = -b.vx * b.uy + b.vy * b.ux; if (b.air) return; const over = b.over || b.dead, F = Math.sign(f) * Math.max(0, Math.abs(f) - (over ? 5 : b.brake ?? 2.6) * h), S = Math.sign(s) * Math.max(0, Math.abs(s) - (over ? 5 : 7.5) * h); b.vx = F * b.ux - S * b.uy; b.vy = F * b.uy + S * b.ux; b.w *= Math.exp(-h * 2.3); b.w -= Math.sign(b.w) * Math.min(Math.abs(b.w), 1.2 * h); }
  update(dt, cam, height, drive) {
    const P = this.player; this.eye = { x: cam.position.x, y: -cam.position.z, z: cam.position.y }; const act = this.loose.filter(b => b.still < 1.2), T0 = this.traffic; if (P) act.push(P);
    for (const b of act) { axes(b); const r = b.rad + hyp(b.vx, b.vy) * dt + 1.5; b.props = [...this.near('props', b.x, b.y, r)]; b.rails = [...this.near('rails', b.x, b.y, r + 3)]; if (b.air && b.dead) b.props = []; if (hyp(b.vx, b.vy) > .4) for (const e of [...this.near('parked', b.x, b.y, r + 3)]) { const q = e[2]; if (q.gone) continue; const o = this.body({ x: q[0], y: q[1], a: q[2], kind: q[4], col: q[3], z: hereAt(q[0], q[1]) + .08 }); if (Math.abs(o.z - b.z) < 1.7 && this.meets(b, o, dt)) { this.unpark(...e); this.free(o); act.push(o); o.props = []; } }
      for (const c of [...T0.cars]) if (Math.abs(c.pos.x - b.x) < r + 9 && Math.abs(c.pos.y - b.y) < r + 9 && Math.abs(c.pos.z - b.z) < 1.7) { const o = this.body({ ...c.pos, kind: c.kind, vx: Math.cos(c.pos.a) * c.v, vy: Math.sin(c.pos.a) * c.v }); if (this.meets(b, o, dt)) { const k = this.knock(c); act.push(k); k.props = []; } } }
    // Whole steps that add up to exactly this frame, or the car would jerk back and forth.
    const steps = Math.max(1, Math.ceil(dt * 120 - .01)), H = dt / steps; for (let n = 0; n < steps; n++) { for (const b of act) { if (b === P) drive?.(H); else this.coast(b, H); this.move(b, H); } for (let i = 0; i < act.length; i++) for (const o of act.length < 40 ? [...act.slice(i + 1), ...this.loose.filter(q => q.still >= 1.2)] : act.slice(i + 1)) if (o !== act[i]) this.pair(act[i], o); }
    for (const b of [...this.loose, P]) { if (!b) continue; b.age += dt; const v = hyp(b.vx, b.vy); if (v < .12 && Math.abs(b.w) < .05 && !b.air) { b.still += dt; b.vx = b.vy = b.w = 0; } else b.still = 0; const nose = [b.x + b.ux * b.hx * .75, b.y + b.uy * b.hx * .75];
      if (b.hp < 45 && !b.dead && rnd() < dt * (b.hp < 20 ? 16 : 7)) this.puffs.add(1, ...nose, b.z + 1, b.vx * .5, b.vy * .5, 1.6, .7, 1.4); if (b.fire && !b.dead) { b.fire += dt; if (rnd() < dt * 34) this.puffs.add(0, nose[0] + (rnd() - .5), nose[1] + (rnd() - .5), b.z, b.vx * .6, b.vy * .6, 1.5, 1.1, .5); if (b.fire > 4) { this.explode(b); if (b === P) this.onKill?.(); } }
      if (b.burn > 0) { b.burn -= dt; if (rnd() < dt * 26) this.puffs.add(0, b.x + (rnd() - .5) * 2.6, b.y + (rnd() - .5) * 2.6, b.z + .7, 0, 0, 1.8, 1.5, .6); if (rnd() < dt * 9) this.puffs.add(1, b.x, b.y, b.z + 1.8, (rnd() - .5), (rnd() - .5), 2.4, 1.9, 3); } if (b.sink > 4 && b === P) this.onKill?.('sunk'); }
    // Cars that were only nudged drive on; the rest are cleared away once you have left.
    for (let i = this.loose.length - 1; i >= 0; i--) { const b = this.loose[i], far = hyp(b.x - this.eye.x, b.y - this.eye.y); if (far > (b.mine ? 900 : 380) || b.sink > 6 || b.dead && b.age > 90 && far > 120) { this.loose.splice(i, 1); continue; } if (b.was && !b.dead && !b.fire && b.hp > 40 && b.still > 2.2 && !b.over && b.kind < 4 && T0.rejoin(b)) this.loose.splice(i, 1); }
    for (let i = this.debris.length - 1; i >= 0; i--) { const d = this.debris[i]; d.age += dt; const g = hereAt(d.x, d.y); d.vz -= G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.z < g) { d.z = g; d.vz = d.vz < -2 ? -d.vz * .3 : 0; const k = Math.exp(-dt * 3.4); d.vx *= k; d.vy *= k; } const lim = d.tall ? 1.52 : Math.PI / 2; if (d.tilt < lim) { d.vt += Math.sin(Math.max(.15, d.tilt)) * (d.tall ? 2.6 : 5) * dt; d.tilt = Math.min(lim, d.tilt + d.vt * dt); if (d.tilt >= lim && d.tall) { this.sound.hit('thud', this.loud(d.x, d.y)); } } d.m.position.set(d.x, d.z + (d.tilt > .4 ? .1 : 0), -d.y); d.m.quaternion.setFromAxisAngle(d.ax, d.tilt).multiply(d.base); if (d.age > 60 || hyp(d.x - this.eye.x, d.y - this.eye.y) > 420) { this.scene.remove(d.m); this.debris.splice(i, 1); } }
    for (let i = this.springs.length - 1; i >= 0; i--) { const s = this.springs[i]; s.t -= dt; for (let n = dt * 70; n > rnd(); n--) this.puffs.add(3, s.x, s.y, s.z + .3, (rnd() - .5) * 1.5, (rnd() - .5) * 1.5, 9.5 + rnd() * 2, .34, 2); if (s.t < 0 || hyp(s.x - this.eye.x, s.y - this.eye.y) > 300) this.springs.splice(i, 1); }
    this.puffs.update(dt, cam, height); this.shake *= Math.exp(-dt * 4.2);
  }
  // What someone on foot stands on: ground, road deck or footbridge.
  step(x, y, z) { let g = this.floor(x, y, z) - .08; for (const [a, b, h] of this.near('walks', x, y, 5)) { const dx = b[0] - a[0], dy = b[1] - a[1], t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1); if (t < -.05 || t > 1.05 || hyp(x - a[0] - dx * t, y - a[1] - dy * t) > h + .3) continue; const q = i => a[3] === undefined ? hereAt(x, y) + (i ? b : a)[2] : high(i ? b : a), w = q(0) + (q(1) - q(0)) * clamp(t, 0, 1); if (w < z + .9 && w > g) g = w; } return g; }
  // Will these two touch during this frame?
  meets(b, o, dt) { const n = Math.max(1, Math.ceil(hyp(b.vx - o.vx, b.vy - o.vy) * dt / .5)); for (let i = 0; i <= n; i++) { const t = dt * i / n, q = { ...b, x: b.x + b.vx * t, y: b.y + b.vy * t }, r = { ...o, x: o.x + o.vx * t, y: o.y + o.vy * t }; if (boxBox(q, r)) return true; } return false; }
  // For someone on foot: cars, trees and poles are solid too.
  aside(x, y, z, r = .36) { const push = b => { const c = boxDisc(b, x, y, r); if (c) { x -= c.nx * c.d; y -= c.ny * c.d; } }, box = o => { const [hx, hy] = bodySize(o.kind); push(axes({ ...o, hx, hy })); };
    for (const c of this.traffic.cars) if (Math.abs(c.pos.x - x) < 8 && Math.abs(c.pos.y - y) < 8 && Math.abs(c.pos.z - z) < 1.6) box({ ...c.pos, kind: c.kind }); for (const b of this.loose) if (Math.abs(b.x - x) < 8 && Math.abs(b.y - y) < 8 && Math.abs(b.z - z) < 1.6) push(b); for (const e of this.near('parked', x, y, 4)) { const q = e[2]; if (!q.gone && hyp(q[0] - x, q[1] - y) < 4) box({ x: q[0], y: q[1], a: q[2], kind: q[4] }); }
    for (let n = 0; n < 2; n++) for (const e of this.near('rails', x, y, 4)) { if (z + 1.7 < e[4] || z + .4 > e[5]) continue; const ex = e[2] - e[0], ey = e[3] - e[1], t = clamp(((x - e[0]) * ex + (y - e[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = x - e[0] - ex * t, dy = y - e[1] - ey * t, d = hyp(dx, dy), R = r + .18; if (d < R && d > 1e-4) { x += dx / d * (R - d); y += dy / d * (R - d); } }
    for (const s of this.near('props', x, y, 1.5)) { if (s.gone || z > s.z + s.h) continue; const dx = x - s.x, dy = y - s.y, d = hyp(dx, dy), R = r + Math.min(.4, s.r); if (d < R && d > 1e-4) { x = s.x + dx / d * R; y = s.y + dy / d * R; } } return [x, y]; }
}
// File a cell's trees, poles, pillars and parked cars in 12 m squares.
export function solidsOf({ props = [], trees = [], pillars = [], parked = [], rails = [], walks = [] }) {
  const P = new Map(), C = new Map(), put = (M, x, y, v) => { const k = Math.floor(x / 12) + '_' + Math.floor(y / 12); (M.get(k) || M.set(k, []).get(k)).push(v); };
  for (const s of props) { s.z = hereAt(s.x, s.y); put(P, s.x, s.y, s); } for (const s of trees) { s.z = hereAt(s.x, s.y); put(P, s.x, s.y, s); } for (const [x, y, r, top] of pillars) put(P, x, y, { x, y, r, h: top, z: hereAt(x, y), hard: true }); for (const m of parked) m.userData.parked.forEach((q, i) => put(C, q[0], q[1], [m, i, q])); const R = new Map(), W = new Map(); for (const e of rails) { const n = Math.ceil(hyp(e[2] - e[0], e[3] - e[1]) / 6) || 1; for (let i = 0; i < n; i++) { const f = t => [e[0] + (e[2] - e[0]) * t, e[1] + (e[3] - e[1]) * t], a = f(i / n), b = f((i + 1) / n); put(R, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [...a, ...b, e[4], e[5]]); } } for (const e of walks) { const n = Math.ceil(hyp(e[1][0] - e[0][0], e[1][1] - e[0][1]) / 6) || 1; for (let i = 0; i < n; i++) { const f = t => e[0].map((v, k) => v + (e[1][k] - v) * t), a = f(i / n), b = f((i + 1) / n); put(W, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, [a, b, e[2]]); } } return { props: P, parked: C, rails: R, walks: W };
}

// ---------- your car ----------
export class Driver {
  constructor({ camera, walker, traffic, crash, onLabel }) {
    Object.assign(this, { cam: camera, walker, traffic, crash, onLabel }); this.on = false; this.view = 0; this.labelAt = 0; this.reach = 1;
    addEventListener('keydown', e => { if (!this.on || e.repeat) return; if (e.code === 'KeyC') this.view = (this.view + 1) % 3; if (e.code === 'KeyR') this.reset(); if (e.code === 'KeyM') crash.sound.mute = !crash.sound.mute; });
  }
  get c() { return this.b || this.last; }
  start(p) { const i = this.crash.loose.indexOf(p); if (i >= 0) this.crash.loose.splice(i, 1); this.b = i >= 0 ? p : this.crash.body({ kind: 0, col: 7, a: 0, ...p }); Object.assign(this.b, { mine: true, lights: true, still: 0, was: false }); this.crash.player = this.traffic.player = this.b; this.steer = 0; this.slip = 0; this.on = true; this.ca = this.b.a; this.orbit = 0; this.tilt = 0; this.wheels = null; this.rpm = 40; this.crash.sound.start(); }
  stop() { const b = this.b; this.on = false; this.last = b; this.b = null; this.crash.player = this.traffic.player = null; b.brake = 3.2; if (!this.crash.loose.includes(b)) this.crash.free(b); this.crash.sound.engine(false, 40, 0, 0, false); return b; }
  // Back on its wheels, on the nearest street.
  reset() { const b = this.b, s = this.walker.street(b.x, b.y, 900); if (b.dead) return; if (s) { const back = Math.cos(b.a - s.dir) < 0; b.a = s.dir + (back ? Math.PI : 0); b.x = s.x + Math.sin(b.a) * 2; b.y = s.y - Math.cos(b.a) * 2; } b.vx = b.vy = b.vz = b.w = b.roll = b.pitch = b.vr = b.vp = b.sink = 0; b.air = b.over = false; b.z = this.crash.floor(b.x, b.y, hereAt(b.x, b.y) + 1); this.ca = b.a; axes(b); }
  input() { const K = this.walker.keys, S = this.walker.stick, I = this.pad || {}; return { gas: S ? clamp(-S.dy * 1.25, -1, 1) : (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), turn: S ? -S.dx : (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0), hand: !!(K.Space || I.hand), horn: !!(K.KeyE || I.horn), fast: !!(K.ShiftLeft || K.ShiftRight) }; }
  // Engine, brakes and tyres for one small step.
  drive(h) {
    const b = this.b, { gas, turn, hand, fast } = this.in, big = b.kind > 1; if (b.dead || b.over) return this.crash.coast(b, h); let f = b.vx * b.ux + b.vy * b.uy, s = -b.vx * b.uy + b.vy * b.ux, w = b.w; const v = Math.abs(f), sick = b.hp < 30 ? .72 : 1;
    // As much steering as the tyres can use at this speed; when the tail steps out, the wheels turn into the slide by themselves.
    const lim = Math.min(big ? .5 : .62, Math.atan(b.hx * 1.24 * 10.6 * (this.grip ?? 1) / Math.max(1, v * v)) + (big ? .09 : .13)), drift = f > 5 && !hand ? clamp(Math.atan2(s, f), -.5, .5) * .6 : 0, want = clamp(turn * lim + drift, -.62, .62); this.steer += clamp(want - this.steer, -h * (Math.abs(want) < Math.abs(this.steer) ? 4.2 : 2.6), h * (Math.abs(want) < Math.abs(this.steer) ? 4.2 : 2.6)); if (b.air) { b.vp *= 1; b.w = w * (1 - h * .4); return; }
    const top = (fast ? 62 : 46) * (big ? .55 : 1) * sick, pull = (big ? 4.2 : fast ? 10.5 : 8.2) * sick; let acc = 0; if (gas > 0) acc = f < -.5 ? 15 : pull * Math.max(0, 1 - (f / top) ** 2) * gas; else if (gas < 0) acc = f > .8 ? 15 * gas : f > -13 ? 5.5 * gas : 0; acc -= f * .035 + Math.sign(f) * (gas ? .15 : 1.1) * Math.min(1, v * 2); if (b.wt && b.isWet) acc *= .2;
    const wet = this.grip ?? 1, mu = 10.6 * wet, base = b.hx * 1.24, lf = base * .5, lr = base * .5, slow = clamp((v - 2) / 4, 0, 1);
    // Sideways force of each axle: rises with the slip angle, then lets go. The handbrake locks the rear.
    const af = Math.atan2(s + w * lf, Math.max(2.5, v)) - this.steer * Math.sign(f || 1), ar = Math.atan2(s - w * lr, Math.max(2.5, v)), curve = (a, k) => -k * Math.sin(1.45 * Math.atan(9 * a)), spin = gas > 0 && !big ? clamp((pull * gas - 6) / 16 * (1 - v / 30), 0, .3) : 0, Ff = curve(af, mu * 1.06), Fr = curve(ar, mu * (hand ? .42 : 1.12 - spin)); if (hand) acc -= Math.sign(f) * Math.min(v * 4, 6.5);
    const fy = (Ff * Math.cos(this.steer) + Fr) / 2, tq = (Ff * lf - Fr * lr) / 2 * b.m / b.I; let s1 = s + fy * h, w1 = w + tq * h, turnW = f / base * Math.tan(this.steer); s1 = s1 * slow + (s * Math.exp(-h * 14)) * (1 - slow); w1 = w1 * slow + (w + (turnW - w) * Math.min(1, h * 16)) * (1 - slow); w1 *= Math.exp(-h * (hand ? .5 : 1.5));
    const f1 = f + acc * h - (Math.abs(this.steer) > .02 ? Math.sign(f) * Math.abs(Math.sin(this.steer) * Ff) * .3 * h : 0), go = !gas && Math.abs(f1) < .2 ? 0 : f1; b.vx = go * b.ux - s1 * b.uy; b.vy = go * b.uy + s1 * b.ux; b.w = w1; this.acc = acc; this.slip = Math.max(this.slip * Math.exp(-h * 9), clamp((Math.abs(ar) - .12) * 3.2, 0, 1) * clamp(v / 6, 0, 1), hand && v > 3 ? .8 : 0, gas > 0 && f < 5 && fast ? .7 : 0, gas < 0 && f > 9 ? .55 : 0);
    b.lean = clamp(-fy * .0065, -.07, .07); b.dive = clamp(acc * .0032, -.05, .04);
  }
  // Called once a frame before the moving parts, and once after them for the camera.
  before() { const S = this.walker.stick; this.in = this.input(); void S; }
  update(dt, now) {
    const b = this.b, C = this.crash, S = C.sound; if (!b) return; const f = b.vx * b.ux + b.vy * b.uy, v = hyp(b.vx, b.vy), gear = v < 9 ? v / 9 : v < 18 ? .45 + (v - 9) / 9 * .55 : v < 30 ? .5 + (v - 18) / 12 * .5 : .55 + (v - 30) / 32 * .45; this.rpm += ((34 + gear * 95) * (.86 + Math.max(0, this.in.gas) * .16) - this.rpm) * Math.min(1, dt * 9); S.engine(!b.dead, this.rpm, Math.abs(this.in.gas), b.air ? 0 : this.slip, this.in.horn && !b.dead); if (this.in.horn) this.traffic.hornAt = now;
    // tyre marks and smoke
    const W = [[-1, 1], [-1, -1], [1, 1], [1, -1]].map(([i, j]) => { const x = b.x + b.ux * b.hx * .62 * i - b.uy * b.hy * .8 * j, y = b.y + b.uy * b.hx * .62 * i + b.ux * b.hy * .8 * j; return [x, y, b.z]; }); if (this.slip > .34 && !b.air && !b.dead) { this.wheels ||= W; if (hyp(W[0][0] - this.wheels[0][0], W[0][1] - this.wheels[0][1]) > .45) { for (const i of this.slip > .7 && !this.in.hand ? [0, 1, 2, 3] : [0, 1]) { C.marks.line(this.wheels[i], W[i]); if (rnd() < .5) C.puffs.add(4, W[i][0], W[i][1], b.z + .2, b.vx * .15, b.vy * .15, .5, .8, .7); } this.wheels = W; } } else this.wheels = null;
    const z1 = b.zs ?? b.z; this.cz = this.cz === undefined || Math.abs(this.cz - z1) > 4 ? z1 : this.cz + (z1 - this.cz) * (1 - Math.exp(-dt * 10)); const Z = this.view === 2 ? z1 : this.cz;
    // Camera: behind, close behind, or at the wheel. Mouse or right thumb looks around. It swings to where you're going, and never sits inside a wall.
    this.orbit += this.walker.yawDrag || 0; this.tilt = clamp(this.tilt + (this.walker.pitchDrag || 0), -.3, .9); this.walker.yawDrag = this.walker.pitchDrag = 0; if (v > 2) { this.orbit *= Math.exp(-dt * .9); this.tilt *= Math.exp(-dt * .7); }
    const way = v > 4 && f > 0 ? b.a + clamp(wrap(Math.atan2(b.vy, b.vx) - b.a), -.7, .7) * .55 : b.a; this.ca += wrap(way - this.ca) * (1 - Math.exp(-dt * 5.2)); const a = (this.view === 2 ? b.a : this.ca) + this.orbit, cm = this.cam, sh = C.shake, J = () => (rnd() - .5) * sh, len = b.hx / 2.3;
    if (this.view === 2) { cm.position.set(b.x + b.ux * .15 - b.uy * .36 + J() * .2, Z + 1.24 * (b.kind > 1 ? 1.7 : 1) + J() * .2, -(b.y + b.uy * .15 + b.ux * .36)); cm.rotation.set(b.pitch - this.tilt * .7, a - Math.PI / 2, b.roll, 'YXZ'); }
    else { let R = ((this.view ? 5.6 : 7.6) + v * .045) * Math.max(1, len), k = 1; const up = (this.view ? 2 : 2.7) * Math.max(1, len * .8) + this.tilt * 7, dx = -Math.cos(a), dy = -Math.sin(a); for (let t = .3; t <= 1.001; t += .05) if (this.blocked(b.x, b.y, b.x + dx * R * t, b.y + dy * R * t, Z + up * t)) { k = Math.max(.32, t - .1); break; }
      // Moves in fast when a wall is in the way, and waits until the view has stayed clear before it moves out again.
      if (k < this.reach - .01) this.clear = .6; else this.clear = Math.max(0, (this.clear || 0) - dt); if (k < this.reach || !this.clear) this.reach += (k - this.reach) * (1 - Math.exp(-dt * (k < this.reach ? 14 : 1.8))); R *= this.reach; const x = b.x + dx * R, y = b.y + dy * R; cm.position.set(x + J(), Math.max(Z + up * (.55 + .45 * this.reach), this.crash.floor(x, y, Z + up) + .7) + J(), -y + J()); cm.lookAt(b.x - dx * 3, Z + 1.25, -(b.y - dy * 3)); }
    const fov = 60 + Math.min(20, v * .42); if (Math.abs(cm.fov - fov) > .05) { cm.fov += (fov - cm.fov) * (1 - Math.exp(-dt * 2.5)); cm.updateProjectionMatrix(); }
    if (now - this.labelAt > 150) { this.labelAt = now; this.walker.sync(); const s = this.walker.street(b.x, b.y, 45), deg = ((90 - b.a * 180 / Math.PI) % 360 + 360) % 360; this.onLabel(s?.name || '', ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8], Math.round(v * 2.237), clamp(b.hp, 0, 100), b.fire && !b.dead ? 'Your car is on fire. Press F to jump out!' : b.over && !b.dead ? 'Upside down. Press R to flip it back.' : b.sink > .5 ? 'Your car is sinking. Press F to get out!' : ''); }
  }
  blocked(ax, ay, bx, by, z) { for (const k of new Set([[ax, ay], [bx, by], [(ax + bx) / 2, (ay + by) / 2]].map(p => Math.floor(p[0] / 12) + '_' + Math.floor(p[1] / 12)))) for (const e of this.walker.hash.get(k) || []) { if (e[4] < z) continue; const X = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); if (X(ax, ay, bx, by, e[0], e[1]) * X(ax, ay, bx, by, e[2], e[3]) < 0 && X(e[0], e[1], e[2], e[3], ax, ay) * X(e[0], e[1], e[2], e[3], bx, by) < 0) return true; } return false; }
}
