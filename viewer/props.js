// Things that stand beside a street: lamps, traffic lights, stop signs, hydrants, benches, bins and mailboxes.
// Where they stand is worked out by rule in roads.js (illustrative, not surveyed). Each one is a separate instance, so a car can knock it over.
import * as T from 'three';
import { liftAt } from './terrain.js';
import { lamps, pools } from './textures.js';

const METAL = 0x4d5653, DARK = 0x1c2022, box = (w, h, d, x, y, z, c, ry = 0) => [new T.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c], tube = (r0, r1, h, x, y, z, c, n = 8) => [new T.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c];
const across = (r, L, x, y, z, c) => [new T.CylinderGeometry(r * .7, r, L, 7).rotateZ(-Math.PI / 2).translate(x + L / 2, y, z), c];
function merge(parts) { const p = [], n = [], k = [], t = new T.Color(); for (const [g0, c] of parts) { const g = g0.toNonIndexed(), a = g.attributes; t.set(c); for (const v of a.position.array) p.push(v); for (const v of a.normal.array) n.push(v); for (let i = 0; i < a.position.count; i++) k.push(t.r, t.g, t.b); } const g = new T.BufferGeometry(); for (const [m, v] of [['position', p], ['normal', n], ['color', k]]) g.setAttribute(m, new T.Float32BufferAttribute(v, 3)); g.computeBoundingSphere(); return g; }

// Every prop: x points to the street (or along a signal's arm), y up. A driver who has to obey a signal or sign travels towards +z.
const LETTERS = { S: [[0, 4, 3, 1], [0, 2, 3, 1], [0, 0, 3, 1], [0, 3, 1, 1], [2, 1, 1, 1]], T: [[0, 4, 3, 1], [1, 0, 1, 4]], O: [[0, 0, 1, 5], [2, 0, 1, 5], [1, 0, 1, 1], [1, 4, 1, 1]], P: [[0, 0, 1, 5], [1, 4, 2, 1], [1, 2, 2, 1], [2, 3, 1, 1]] };
const word = (s, y, z, u, c) => [...s].flatMap((ch, i) => LETTERS[ch].map(([a, b, w, h]) => box(w * u, h * u, .012, -((i - s.length / 2) * 4 * u + (a + w / 2 + .5) * u), y + (b + h / 2 - 2.5) * u, z, c)));
const octagon = (r, y, z, c, t = .02) => [new T.CylinderGeometry(r, r, t, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).translate(0, y, z), c];
const head = (x, y) => [box(.42, 1.16, .26, x, y, 0, DARK), box(.62, 1.36, .03, x, y, .1, 0x111314), ...[.36, 0, -.36].map(d => [new T.CylinderGeometry(.16, .16, .2, 8, 1, true, 0, Math.PI * 2).rotateX(Math.PI / 2).translate(x, y + d, -.2), DARK])];
const signal = L => [tube(.15, .1, 6.6, 0, 0, 0, METAL), tube(.27, .27, .22, 0, 0, 0, METAL), across(.09, L, 0, 6.05, 0, METAL), ...head(L * .55, 5.7), ...head(L - .25, 5.7), ...head(.35, 3.2), box(.3, .42, .22, -.18, 1.25, 0, 0x8d8f86)];
const heads = L => [[L * .55, 5.7], [L - .25, 5.7], [.35, 3.2]];
const KINDS = {
  lamp: { r: .1, h: 8, m: .06, far: 1700, parts: () => [tube(.1, .06, 8, 0, 0, 0, METAL), tube(.16, .16, .35, 0, 0, 0, METAL), across(.05, 1.9, 0, 7.95, 0, METAL), box(.7, .1, .28, 1.95, 7.98, 0, METAL)], glow: () => [box(.6, .06, .22, 1.95, 7.9, 0, 0xffffff)] },
  post: { r: .12, h: 5.8, m: .06, far: 1300, parts: () => [tube(.09, .07, 5.2, 0, 0, 0, METAL), tube(.18, .13, .7, 0, 0, 0, METAL), box(.56, .1, .56, 0, 5.8, 0, METAL)], glow: () => [box(.4, .55, .4, 0, 5.47, 0, 0xffffff)] },
  signal: { r: .16, h: 6.6, m: .09, far: 900, parts: () => signal(6.4), heads: heads(6.4) },
  signal4: { r: .16, h: 6.6, m: .09, far: 900, parts: () => signal(4.2), heads: heads(4.2) },
  stop: { r: .06, h: 2.5, m: .015, far: 330, parts: () => [tube(.035, .035, 2.75, 0, 0, .03, 0x8f9694), octagon(.38, 2.15, 0, 0xf2f2ee), octagon(.35, 2.15, -.008, 0xb3141c), ...word('STOP', 2.15, -.024, .034, 0xf6f6f2)] },
  names: { r: .06, h: 3.1, m: .015, far: 330, parts: () => [tube(.035, .035, 3.1, 0, 0, 0, 0x8f9694), box(.9, .2, .025, 0, 2.86, 0, 0x14693c), box(.025, .2, .9, 0, 3.08, 0, 0x14693c), box(.66, .05, .03, 0, 2.86, 0, 0xeef2ee), box(.03, .05, .66, 0, 3.08, 0, 0xeef2ee)] },
  hydrant: { r: .2, h: .8, m: .02, far: 260, water: true, parts: () => [tube(.17, .17, .06, 0, 0, 0, 0xa7241d), tube(.115, .115, .56, 0, .04, 0, 0xc22b22), [new T.SphereGeometry(.135, 10, 6, 0, 6.3, 0, 1.6).translate(0, .59, 0), 0xc22b22], tube(.03, .03, .08, 0, .71, 0, 0xd9d3c6), across(.075, .2, .08, .42, 0, 0xd9d3c6), [new T.CylinderGeometry(.055, .055, .42, 8).rotateX(Math.PI / 2).translate(0, .44, 0), 0xd9d3c6]] },
  bench: { r: .5, h: .9, m: .03, far: 260, parts: () => [...[-.72, .72].flatMap(z => [box(.06, .44, .06, .2, .22, z, 0x23282a), box(.06, .86, .06, -.22, .43, z, 0x23282a), box(.48, .05, .06, 0, .43, z, 0x23282a)]), ...[-.15, 0, .15].map(x => box(.12, .04, 1.8, x, .47, 0, 0x8a5a34)), ...[.62, .78].map(y => box(.035, .12, 1.8, -.21, y, 0, 0x8a5a34))] },
  bin: { r: .3, h: 1, m: .015, far: 240, parts: () => [tube(.25, .3, .84, 0, 0, 0, 0x2c3b36, 12), tube(.32, .32, .07, 0, .84, 0, 0x1b2422, 12), tube(.3, .16, .14, 0, .9, 0, 0x2c3b36, 12)] },
  mail: { r: .33, h: 1.3, m: .03, far: 260, parts: () => [box(.5, .85, .56, 0, .62, 0, 0x1d4687), [new T.CylinderGeometry(.25, .25, .56, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 1.045, 0), 0x1d4687], ...[-.2, .2].flatMap(x => [-.22, .22].map(z => box(.05, .2, .05, x, .1, z, 0x16325f))), box(.02, .2, .36, .255, .92, 0, 0xe9ecef)] },
};
const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1 }), glowMat = new T.MeshStandardMaterial({ color: 0xf1ead6, roughness: .4, emissive: 0xffd49a, emissiveIntensity: 0 }); lamps.push(glowMat);
const bulbMat = new T.MeshBasicMaterial(), bulbGeo = new T.CircleGeometry(.14, 12).rotateY(Math.PI), poolGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); poolGeo.setAttribute('color', new T.Float32BufferAttribute(new Array(12).fill(1), 3));
const made = {}, geo = (k, w) => made[k + w] ||= merge(KINDS[k][w]());
export const propInfo = k => KINDS[k], propGeometry = k => geo(k, 'parts'), propMaterial = metal;

// list: [kind, x, y, direction, extra]. Gives the meshes, and one solid entry per thing for the driving code.
export function buildProps(list, poolMat) {
  const meshes = [], solids = [], signals = [], by = {}, o = new T.Object3D(); for (const q of list) (by[q[0]] ||= []).push(q);
  const make = (g, m, n, far) => { const i = new T.InstancedMesh(g, m, n); i.name = 'prop'; i.userData.reach = far; meshes.push(i); return i; };
  for (const [k, L] of Object.entries(by)) {
    const K = KINDS[k], body = make(geo(k, 'parts'), metal, L.length, K.far), glow = K.glow && make(geo(k, 'glow'), glowMat, L.length, K.far), pool = K.glow && make(poolGeo, poolMat, L.length, 700), bulbs = K.heads && make(bulbGeo, bulbMat, L.length * 9, K.far); body.castShadow = K.h > 2; body.receiveShadow = true; if (pool) pool.renderOrder = 2;
    const lift = L.map(q => liftAt(q[1], q[2])); for (const m of [body, glow, pool]) if (m) m.userData.lift = lift; if (bulbs) bulbs.userData.lift = lift.flatMap(v => Array(9).fill(v));
    L.forEach(([, x, y, a, extra], i) => {
      o.scale.setScalar(1); o.position.set(x, 0, -y); o.rotation.set(0, a, 0); o.updateMatrix(); body.setMatrixAt(i, o.matrix); glow?.setMatrixAt(i, o.matrix); const base = o.matrix.clone();
      if (pool) { const d = k === 'lamp' ? 1.9 : .3, r = k === 'lamp' ? 20 : 14; o.position.set(x + Math.cos(a) * d, .22, -(y + Math.sin(a) * d)); o.rotation.set(0, 0, 0); o.scale.set(r, 1, r); o.updateMatrix(); pool.setMatrixAt(i, o.matrix); }
      if (bulbs) { K.heads.forEach(([hx, hy], h) => [.36, 0, -.36].forEach((d, c) => { const m = base.clone().multiply(new T.Matrix4().makeTranslation(hx, hy + d, -.17)); bulbs.setMatrixAt(i * 9 + h * 3 + c, m); bulbs.setColorAt(i * 9 + h * 3 + c, OFF[c]); })); signals.push({ mesh: bulbs, i: i * 9, key: extra[0], axis: extra[1], was: -1 }); }
      solids.push({ x, y, a, r: K.r, h: K.h, k, i, parts: [[body, 1], [glow, 1], [pool, 1], [bulbs, 9]].filter(p => p[0]) });
    });
    for (const m of [body, glow, pool, bulbs]) m?.computeBoundingSphere();
  }
  return { meshes, solids, signals };
}
const ZERO = new T.Matrix4().makeScale(0, 0, 0);
export function removeProp(s) { s.gone = true; for (const [m, n] of s.parts) { for (let j = 0; j < n; j++) m.setMatrixAt(s.i * n + j, ZERO); m.instanceMatrix.needsUpdate = true; } }

// Traffic light timing (made up): one 34 s cycle, shifted from junction to junction. 0 green, 1 yellow, 2 red.
const OFF = [new T.Color(.10, .008, .006), new T.Color(.09, .05, .004), new T.Color(.005, .06, .03)], ON = [new T.Color(2.6, .12, .06), new T.Color(2.4, 1.2, .08), new T.Color(.1, 2.1, .95)];
export function lightAt(key, axis, time) { const off = (parseInt(key) || 0) % 34, u = ((time + off) % 34 + 34) % 34; return axis ? (u < 11 ? 0 : u < 14 ? 1 : 2) : (u >= 17 && u < 28 ? 0 : u >= 28 && u < 31 ? 1 : 2); }
export function showSignals(list, time) { for (const s of list) { const c = 2 - lightAt(s.key, s.axis, time); if (c === s.was) continue; s.was = c; for (let h = 0; h < 3; h++) for (let b = 0; b < 3; b++) s.mesh.setColorAt(s.i + h * 3 + b, b === c ? ON[b] : OFF[b]); s.mesh.instanceColor.needsUpdate = true; } }
