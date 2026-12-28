// Walking: mouse look (or thumbs on a phone), solid buildings, running, jumping, and the street you're on.
import * as T from 'three';
import { openings } from './geometry.js';

const CELL = 12, EYE = 1.68;
export class Walker {
  // data(): [{ walls: [ring...], streets: [{name, pts}...] }] for the cells that are loaded, in local metres (y north)
  constructor({ camera, dom, data, onExit, onLabel, onPick, floor = () => 0, aside = null }) {
    Object.assign(this, { cam: camera, dom, data, onExit, onLabel, onPick, floor, aside }); this.on = false; this.keys = {}; this.yaw = 0; this.pitch = 0; this.v = new T.Vector3(); this.p = new T.Vector3(); this.up = 0; this.air = false; this.bob = 0; this.stick = null; this.lookId = null; this.auto = false; this.seen = new Set(); this.have = new Set(); this.hash = new Map(); this.labelAt = 0;
    addEventListener('keydown', e => { if (!this.on || /INPUT|SELECT/.test(e.target.tagName)) return; this.keys[e.code] = true; if (/^(Arrow|Space|Key[WASDQEFR])/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } if (e.code === 'Space' && !this.riding && !e.repeat) this.hop = .14; if (e.code === 'KeyF' && !e.repeat) this.onRide?.(); if (e.code === 'KeyR' && !this.riding && !e.repeat) this.auto = !this.auto; if (e.code === 'KeyE' && !this.riding) this.onPick?.(); if (e.code === 'Escape' && !document.pointerLockElement) this.onExit(); }, true);
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; document.body.classList.toggle('locked', this.locked); });
    document.addEventListener('mousemove', e => { if (this.on && this.locked && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) this.turn(e.movementX * .0021, e.movementY * .0021); });
    dom.addEventListener('pointerdown', e => { if (!this.on) return; if (e.pointerType === 'mouse') { if (!this.locked) dom.requestPointerLock?.(); else if (!this.riding) this.onPick?.(); return; } dom.setPointerCapture(e.pointerId);
      if (e.clientX < innerWidth * .45 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.showStick(); } else if (this.lookId === null) { this.lookId = e.pointerId; this.last = [e.clientX, e.clientY]; } });
    dom.addEventListener('pointermove', e => { if (!this.on) return; if (this.stick?.id === e.pointerId) { const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, L = Math.hypot(dx, dy), k = Math.min(1, 62 / (L || 1)); this.stick.dx = dx * k / 62; this.stick.dy = dy * k / 62; this.showStick(); } else if (this.lookId === e.pointerId) { this.turn((e.clientX - this.last[0]) * .0052, (e.clientY - this.last[1]) * .0045); this.last = [e.clientX, e.clientY]; } });
    for (const ev of ['pointerup', 'pointercancel']) dom.addEventListener(ev, e => { if (this.stick?.id === e.pointerId) { this.stick = null; this.showStick(); } if (this.lookId === e.pointerId) this.lookId = null; });
    this.ui = document.createElement('div'); this.ui.id = 'stick'; this.ui.innerHTML = '<i></i>'; this.ui.hidden = true; document.body.append(this.ui);
  }
  showStick() { const s = this.stick; this.ui.hidden = !s; if (s) { this.ui.style.left = s.x + 'px'; this.ui.style.top = s.y + 'px'; this.ui.firstChild.style.transform = `translate(${s.dx * 42}px,${s.dy * 42}px)`; } }
  turn(x, y) { if (this.riding) { this.yawDrag = (this.yawDrag || 0) - x; this.pitchDrag = (this.pitchDrag || 0) + y; return; } this.yaw -= x; this.pitch = T.MathUtils.clamp(this.pitch - y, -1.45, 1.45); }

  // ---------- solid walls: edges filed in a 12 m grid ----------
  // Each edge: two ends, then the height of its top. Where a street runs through a building the wall is left open.
  // Inside walls (edges) also have a bottom, so one floor's walls do not block another: [..., car height, low, high, base()].
  file(e) { const [ax, ay, bx, by] = e, n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6) + 1; let was = ''; for (let k = 0; k <= n; k++) { const id = Math.floor((ax + (bx - ax) * k / n) / CELL) + '_' + Math.floor((ay + (by - ay) * k / n) / CELL); if (id !== was) { (this.hash.get(id) || this.hash.set(id, []).get(id)).push(e); was = id; } } }
  sync() { for (const c of this.data()) { if (this.seen.has(c)) continue; this.seen.add(c); for (const e of c.edges || []) this.file(e); for (const r of c.walls) { const top = (r.stand || 0) + (r.top ?? 1e4), k0 = r[0][0].toFixed(1) + '_' + r[0][1].toFixed(1) + '_' + r.length; if (this.have.has(k0)) continue; this.have.add(k0); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; for (const [s, t, on] of r.open ? openings(p, q, r.open) : [[0, 1, false]]) { if (on) continue; const a = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e = [a[0], a[1], b[0], b[1], top]; this.file(e); } }); } } }
  push(x, y, RAD = .38) { for (let pass = 0; pass < 3; pass++) { let hit = false; const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ax, ay, bx, by, top, lo, hi, base] of this.hash.get((cx + i) + '_' + (cy + j)) || []) { if (base) { const f = this.foot - base(); if (f + 1.5 < lo || f + .3 > hi) continue; } else if (top < this.foot + .2) continue; const dx = bx - ax, dy = by - ay, t = T.MathUtils.clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), ox = x - ax - dx * t, oy = y - ay - dy * t, d = Math.hypot(ox, oy); if (d < RAD) { const k = d > 1e-4 ? (RAD - d) / d : 0; x += ox * k; y += oy * k; hit = true; } } if (!hit) break; } return this.aside && RAD < 1 ? this.aside(x, y) : [x, y]; }
  within(x, y) { for (const c of this.data()) for (const r of c.walls) { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; if (s) return true; } return false; }
  street(x, y, max = 1e9) { let best = null, D = max; for (const c of this.data()) for (const s of c.streets) for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], t = T.MathUtils.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < D && !((a[2] || 0) > 2.5)) { D = d; best = { name: s.name, x: a[0] + dx * t, y: a[1] + dy * t, dir: Math.atan2(dy, dx), d }; } } return best; }

  enter(x, y, yaw) {
    this.sync(); const s = this.street(x, y, 400); if (this.within(x, y) && s) { x = s.x; y = s.y; }
    if (yaw === undefined) yaw = s ? s.dir - Math.PI / 2 : this.yaw; this.p.set(x, 0, -y); this.foot = this.floor(x, y); this.v.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.up = 0; this.air = false; this.on = true; this.auto = false; this.fov = this.cam.fov; this.cam.fov = 66; this.cam.updateProjectionMatrix(); this.labelAt = 0;
  }
  exit() { this.on = false; this.keys = {}; this.stick = null; this.showStick(); this.lookId = null; document.exitPointerLock?.(); this.cam.fov = this.fov || 50; this.cam.updateProjectionMatrix(); }
  update(dt, now) {
    const K = this.keys, run = K.ShiftLeft || K.ShiftRight || this.stick && Math.hypot(this.stick.dx, this.stick.dy) > .93;
    let f = (K.KeyW || K.ArrowUp || this.auto ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0); if (K.ArrowLeft) this.yaw += dt * 1.9; if (K.ArrowRight) this.yaw -= dt * 1.9; if (this.stick) { f = -this.stick.dy; s = this.stick.dx; }
    const L = Math.hypot(f, s); if (L > 1) { f /= L; s /= L; } const sp = (run ? 8.5 : 3.6) * (f < 0 ? .75 : 1), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), wx = (-sin * f + cos * s) * sp, wz = (-cos * f - sin * s) * sp, k = 1 - Math.exp(-dt * (this.air ? 2.2 : L > .05 ? 11 : 15)); this.v.x += (wx - this.v.x) * k; this.v.z += (wz - this.v.z) * k;
    const steps = Math.ceil(Math.hypot(this.v.x, this.v.z) * dt / .25) || 1; for (let i = 0; i < steps; i++) { const [x, y] = this.push(this.p.x + this.v.x * dt / steps, -(this.p.z + this.v.z * dt / steps)); this.p.x = x; this.p.z = -y; }
    // Feet: steps and slopes are climbed softly, a drop is a real fall. A jump pressed just before landing, or just after an edge, still counts.
    const want0 = this.floor(this.p.x, -this.p.z, this.foot + this.p.y); this.hop = Math.max(0, (this.hop || 0) - dt); this.ledge = this.air ? Math.max(0, (this.ledge || 0) - dt) : .1;
    if (!this.air && want0 < this.foot - .7) { this.p.y = this.foot - want0; this.foot = want0; this.air = true; this.up = 0; }
    if (this.hop && (!this.air || this.ledge && this.up <= 0)) { this.up = 4.9; this.air = true; this.hop = this.ledge = 0; }
    if (this.air) { this.p.y += this.foot - want0; this.foot = want0; this.p.y += this.up * dt - 7 * dt * dt; this.up -= 14 * dt; if (this.p.y <= 0) { this.dip = Math.min(.22, Math.max(0, -this.up - 2) * .03); this.p.y = 0; this.air = false; this.up = 0; } } else this.foot += (want0 - this.foot) * (1 - Math.exp(-dt * 15)); this.dip = (this.dip || 0) * Math.exp(-dt * 9); const v = Math.hypot(this.v.x, this.v.z); if (!this.air) this.bob += v * dt * (run ? 1.35 : 1.75); const a = Math.min(1, v / 3.6);
    this.cam.position.set(this.p.x + Math.cos(this.bob) * .018 * a * cos, this.foot + .1 + this.p.y + EYE - this.dip + Math.sin(this.bob * 2) * .032 * a, this.p.z - Math.cos(this.bob) * .018 * a * sin); this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const want = run && v > 5 ? 72 : 66; if (Math.abs(this.cam.fov - want) > .05) { this.cam.fov += (want - this.cam.fov) * (1 - Math.exp(-dt * 6)); this.cam.updateProjectionMatrix(); }
    if (now - this.labelAt > 300) { this.labelAt = now; this.sync(); const st = this.street(this.p.x, -this.p.z, 45), deg = ((-this.yaw * 180 / Math.PI) % 360 + 360) % 360; this.onLabel(st?.name || '', ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]); }
  }
}
