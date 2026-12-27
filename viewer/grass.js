// Blades of grass around you while walking or driving. They grow where the aerial photo shows lawn, away from streets, paths and buildings,
// and take their tone from the same formula as the ground below. Where each blade stands is made up.
import * as T from 'three';
import { DRAPE_GLSL, withDrape } from './textures.js';
import { GROUND_GLSL, groundUniforms, clock } from './ground.js';
import { liftAt, terrain } from './terrain.js';

const TILE = 8, PER = 420, REACH = 40, SLOTS = 128, BLADES = 6;
const rand = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function tuft() {   // a few leaning blades; colour runs from the root (0) to the tip (1)
  const p = [], t = []; for (let i = 0; i < BLADES; i++) { const a = i / BLADES * 6.283 + rand(i, 1), r = .04 + rand(i, 2) * .2, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .011 + rand(i, 3) * .009, b = a + 1.57 + (rand(i, 4) - .5), h = .6 + rand(i, 5) * .5, lean = .10 + rand(i, 6) * .16; p.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean); t.push(0, 0, 1); }
  return [p, t];
}
export class Grass {
  constructor() {
    const g = this.geo = new T.InstancedBufferGeometry(), [p, t] = tuft(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('tip', new T.Float32BufferAttribute(t, 1)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    this.at = new T.InstancedBufferAttribute(new Float32Array(SLOTS * PER * 4), 4); this.at.setUsage(T.DynamicDrawUsage); g.setAttribute('spot', this.at); g.instanceCount = SLOTS * PER;
    const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }); m.onBeforeCompile = s => {
      withDrape(s); groundUniforms(s); s.uniforms.uClock = clock;
      s.vertexShader = 'attribute vec4 spot; attribute float tip; uniform float uClock; varying vec3 vWorld; varying vec2 vRoot; varying float vTip;\n' + s.vertexShader.replace('#include <begin_vertex>', `
        float far = distance(cameraPosition.xz, vec2(spot.x, spot.z)), grow = spot.w > 0.0 ? 1.0 - smoothstep(${(REACH * .55).toFixed(1)}, ${(REACH - 5).toFixed(1)}, far) : 0.0, a = fract(spot.w * 57.3) * 6.283, tall = (0.20 + 0.13 * fract(spot.w * 913.1)) * grow;
        vec3 transformed = vec3(position.x * cos(a) - position.z * sin(a), position.y * tall, position.x * sin(a) + position.z * cos(a));
        transformed.xz *= 0.4 + 0.6 * grow; transformed.xz += vec2(0.7, 0.4) * (sin(uClock * 1.9 + spot.x * 0.35 + spot.z * 0.21) * 0.5 + sin(uClock * 3.7 + spot.x * 1.9) * 0.25) * 0.05 * position.y * position.y;
        transformed += spot.xyz; if (grow < 0.02) transformed = vec3(0.0, -1e5, 0.0); vWorld = transformed; vRoot = spot.xz; vTip = tip;`);
      s.fragmentShader = 'varying vec3 vWorld; varying vec2 vRoot; varying float vTip;\n' + s.fragmentShader.replace('void main() {', DRAPE_GLSL + GROUND_GLSL + 'void main() {')
        .replace('#include <color_fragment>', 'diffuseColor.rgb = groundAt(vRoot, vec3(0.15, 0.20, 0.08)); if (gGreen < 0.45 && uDrapeOn > 0.5) discard; diffuseColor.rgb *= mix(0.62, 1.42, vTip);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), nonPerturbedNormal = normal;');
    };
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.name = 'grass'; this.mesh.visible = false; this.tiles = new Map(); this.free = [...Array(SLOTS).keys()];
  }
  clear() { this.tiles.clear(); this.free = [...Array(SLOTS).keys()]; this.at.array.fill(0); this.at.needsUpdate = true; }
  // lawn(x, y): true where grass grows, null while that part of the map is still loading.
  update(on, x, y, lawn) {
    this.mesh.visible = on; if (!on) { if (this.tiles.size) this.clear(); return; } const i0 = Math.floor(x / TILE), j0 = Math.floor(y / TILE), n = Math.ceil(REACH / TILE), away = (i, j) => Math.hypot((i + .5) * TILE - x, (j + .5) * TILE - y);
    for (const [k, q] of this.tiles) if (away(q.i, q.j) > REACH + TILE) { this.tiles.delete(k); this.free.push(q.slot); }
    const want = []; for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const d = away(i, j); if (d < REACH && !this.tiles.has(i + '_' + j)) want.push([d, i, j]); } want.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); for (const [, i, j] of want) {
      if (!this.free.length || performance.now() - t0 > 1.5) break; const mid = lawn((i + .5) * TILE, (j + .5) * TILE); if (mid === null) continue;
      const slot = this.free.pop(), a = this.at.array, o = slot * PER * 4, base = terrain.on ? 1 : 0; this.tiles.set(i + '_' + j, { i, j, slot }); let any = false; const near = (u, v) => lawn((i + u) * TILE, (j + v) * TILE); if (!mid && !near(.1, .1) && !near(.9, .1) && !near(.1, .9) && !near(.9, .9)) { a.fill(0, o, o + PER * 4); } else for (let k = 0; k < PER; k++) { const px = (i + rand(i * 7.3 + k, j)) * TILE, py = (j + rand(j * 3.1 + k, i + .5)) * TILE, ok = lawn(px, py), q = o + k * 4; if (ok) any = true; a[q] = px; a[q + 1] = base * liftAt(px, py) - .14; a[q + 2] = -py; a[q + 3] = ok ? .05 + rand(k, i + j) * .9 : 0; }
      this.at.addUpdateRange(o, PER * 4); this.at.needsUpdate = true;
    }
  }
}
