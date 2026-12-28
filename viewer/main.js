import * as T from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { makeMaterials, dusk, quality, drape, withDrape, DRAPE_GLSL, setEnvironment } from './textures.js';
import { parse, buildCell, breath, LAT0, LON0, KX, KY, toX, toY } from './geometry.js';
import { CellSource, cellOf, cellBox } from './data.js';
import { KINDS as TREES, kindGeometry, treeKind, treeColor, treeMaterial } from './trees.js';
import { gardenTree } from './landmarks/garden-data.js';
import { groundMaterial, waterMaterial, groundShapes, setNear, clock, skyLook } from './ground.js';
import { terrain, liftAt, hereAt, standing, setLift, footing, level } from './terrain.js';
import { city, cellSky, loadCity, mark, aerialOn, aerialOff, cellGround, farGround, farBuildings, farView } from './city.js';
import { Walker } from './walk.js';
import { LANDMARKS } from './landmarks/index.js';
import { defaultModels } from './landmarks/defaults.js';
import { dropSign, setSurfaces, baking } from './surfaces.js';
import { Traffic, stallLines, trafficLight } from './traffic.js';
import { Crash, Driver, solidsOf } from './drive.js';
import { Horizon } from './horizon.js';
import { Grass } from './grass.js';
import { buildProps, showSignals } from './props.js';
import { Transit } from './transit.js';
import { Weather, WEATHER } from './weather.js';
import { Post } from './post.js';
import { placeMenu } from './places.js';

const $ = id => document.getElementById(id);
const X = lon => toX(lon), Z = lat => -toY(lat);

// ---------- renderer, camera, controls ----------
const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const sharp = Math.min(devicePixelRatio, 1.5); R.setPixelRatio(sharp);
R.setSize(innerWidth, innerHeight);
R.toneMapping = T.NeutralToneMapping;
R.debug.checkShaderErrors = /[?&]check/.test(location.search);   // reading the compiler's log stops the page for a moment each time
R.shadowMap.enabled = true; R.shadowMap.autoUpdate = false;
R.shadowMap.type = T.PCFSoftShadowMap;
$('stage').append(R.domElement);

const scene = new T.Scene();
const post = new Post(R);
const cam = new T.PerspectiveCamera(50, innerWidth / innerHeight, 1, 60000);
const controls = new MapControls(cam, R.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.47, minDistance: 25, maxDistance: 45000, zoomToCursor: true });
controls.listenToKeyEvents(window);

// ---------- sky, sun, environment ----------
// The Sky only feeds reflections. The backdrop is one plain colour, like a model on a studio table.
scene.background = new T.Color();
// Backdrop: haze at the horizon, blue above, thin clouds.
const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { low: { value: new T.Color() }, high: { value: new T.Color() }, cloud: { value: new T.Color() }, k: { value: 1 } },
  vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 d; uniform vec3 low, high, cloud; uniform float k;
    float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec3 v = normalize(d); float y = max(v.y, 0.0); vec3 c = mix(low, high, pow(smoothstep(0.0, 0.75, y), 0.62)); vec2 p = v.xz / (y + 0.12) * 1.3; float f = n(p) * 0.5 + n(p * 2.1 + 7.0) * 0.27 + n(p * 4.3) * 0.15 + n(p * 9.0) * 0.08; c = mix(c, cloud, smoothstep(0.52, 0.80, f) * smoothstep(0.04, 0.25, y) * 0.75 * k); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }` });
const skyDome = new T.Mesh(new T.SphereGeometry(50, 32, 16), skyMat); skyDome.renderOrder = -100; skyDome.frustumCulled = false; scene.add(skyDome);
const sun = new T.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(Math.min(4096, R.capabilities.maxTextureSize));
sun.shadow.radius = 2.5;
scene.add(sun, sun.target);
const hemi = new T.HemisphereLight(0xdfe9f2, 0x6b6457, 1); scene.add(hemi);
const pmrem = new T.PMREMGenerator(R), mats = makeMaterials();
const sunDir = new T.Vector3();
let envRT = null, isDusk = false;
const groundTint = new T.Color(1, 1, 1);

// mode 0: day, 1: sunset, 2: night. sun height, direction, colours and strengths.
const TIMES = [
  { el: 41, az: 222, sun: 0xffeccf, k: 4.3, sky: 0xc9dbf0, earth: 0xa39478, hemi: 1.05, low: 0xc4d6e6, high: 0x6497cf, cloud: 0xffffff, haze: 0xb4c8dc, glow: 0xfff0d2, dens: .55, expo: .95, env: .5, lit: 0, bloom: .05, warm: [1.02, 1, .97] },
  { el: 7, az: 262, sun: 0xff9a56, k: 3.6, sky: 0x8d95c4, earth: 0x6a5548, hemi: .75, low: 0xe9a778, high: 0x3a4a86, cloud: 0xffb08a, haze: 0xb98f8a, glow: 0xffa860, dens: 1.5, expo: 1.0, env: .4, lit: .75, bloom: .09, warm: [1.04, 1, .96] },
  { el: 38, az: 140, sun: 0x9db4e8, k: .34, sky: 0x5a6a9c, earth: 0x6b4c34, hemi: .85, low: 0x2a3150, high: 0x070b18, cloud: 0x2c3247, haze: 0x222a44, glow: 0x3a4468, dens: 1.0, expo: 1.25, env: .22, lit: 1, bloom: .16, warm: [1, 1, 1.03] }];
let mode = 0; const weather = new Weather(scene), mixHex = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);
function setWeather(n) { weather.set(n); setTime(mode); for (const k of Object.keys(WEATHER)) $('wx-' + k)?.setAttribute('aria-pressed', k === n); }
function setTime(m) {
  mode = +m; isDusk = mode > 0; const w = weather.w, grey = [0x9fa8b0, 0x625f68, 0x14182a][mode], t0 = TIMES[mode], t = { ...t0, low: mixHex(t0.low, grey, w.grey * .8), high: mixHex(t0.high, grey, w.grey), cloud: mixHex(t0.cloud, grey, w.grey * .5), haze: mixHex(t0.haze, grey, w.grey * .8), glow: mixHex(t0.glow, grey, w.grey), k: t0.k * w.sun, hemi: t0.hemi * w.sky * (1 + w.grey * .35), dens: t0.dens * w.haze, lit: Math.max(t0.lit, w.fall ? .5 : 0) }, el = T.MathUtils.degToRad(t.el), az = T.MathUtils.degToRad(t.az);
  sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
  sun.color.set(t.sun); sun.intensity = t.k; hemi.color.set(t.sky); hemi.groundColor.set(t.earth); hemi.intensity = t.hemi; R.toneMappingExposure = t.expo;
  scene.background.set(t.low); const u = skyMat.uniforms; u.low.value.set(t.low); u.high.value.set(t.high); u.cloud.value.set(t.cloud); u.k.value = (mode === 2 ? .4 : 1) * w.cloud;
  skyLook.low.value.set(t.low); skyLook.high.value.set(t.high); skyLook.sun.value.copy(sunDir).normalize(); skyLook.glow.value.set(t.sun).multiplyScalar(mode === 2 ? .35 : 2.2);
  const p = post.look; p.haze.value.set(t.haze); p.glow.value.set(t.glow); p.sun.value.copy(sunDir).normalize(); p.dens.value = t.dens; p.expo.value = t.expo; p.bloom.value = t.bloom; p.warm.value.set(...t.warm); p.base.value = 10; p.snow.value = w.snow; p.wetK.value = w.wet;
  groundTint.set(isDusk ? 0x77728a : 0xffffff); ground.retint(); dusk.value = t.lit;
  // Reflections come from the same sky.
  const envScene = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 32, 16), skyMat.clone()); for (const k of Object.keys(u)) dome.material.uniforms[k].value = u[k].value; envScene.add(dome); const land = new T.Mesh(new T.CircleGeometry(49, 24).rotateX(-Math.PI / 2).translate(0, -1.5, 0), new T.MeshBasicMaterial({ color: new T.Color(t.earth).multiplyScalar(mode === 2 ? .15 : .5) })); envScene.add(land);
  if (mode < 2) { const q = new T.Mesh(new T.SphereGeometry(mode ? 3 : 2.2, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(t.sun).multiplyScalar(mode ? 18 : 26) })); q.position.copy(sunDir).multiplyScalar(46); envScene.add(q); }
  envRT?.dispose(); envRT = pmrem.fromScene(envScene, 0.012); scene.environment = envRT.texture; scene.environmentIntensity = t.env;
  trafficLight(mode, envRT.texture); setEnvironment(envRT.texture, mode); setSurfaces(envRT.texture, mode);
  { const u = post.mSSR.uniforms; u.sky0.value.set(t.low); u.sky1.value.set(t.high); post.mEnd.uniforms.beamK.value = [.55, 1.5, .25][mode]; } wet();
  ['day', 'dusk', 'night'].forEach((k, i) => $('time-' + k).setAttribute('aria-pressed', i === mode));
}

const cells = new Map();
let loading = 0, lastError = '';

// ---------- ground imagery ----------
const BASEMAPS = {
  aerial: { url: (z, x, y) => `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`, max: 16,
    credit: 'Aerial imagery: USGS The National Map, USDA NAIP (public domain)' },
  map: { url: (z, x, y) => `https://${'abcd'[(x + y) % 4]}.basemaps.cartocdn.com/light_nolabels/${z}/${x}/${y}.png`, max: 19,
    credit: 'Base map © CARTO, © OpenStreetMap contributors' },
};
const ground = {
  group: new T.Group(), tiles: new Map(), kind: 'aerial', loader: new T.TextureLoader().setCrossOrigin('anonymous'),
  setKind(k) {
    this.kind = k; styleGround();
    for (const key of [...this.tiles.keys()]) this.drop(key);
    $('map-aerial').setAttribute('aria-pressed', k === 'aerial'); $('map-plain').setAttribute('aria-pressed', k === 'map');
    updateCredits();
  },
  drop(key) { const m = this.tiles.get(key); this.group.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); this.tiles.delete(key); },
  retint() { for (const m of this.tiles.values()) if (m.material.map) m.material.color.copy(groundTint); },
  update(cx, cz, height) {
    if (pilotOn()) { for (const key of [...this.tiles.keys()]) this.drop(key); return; }
    const B = BASEMAPS[this.kind], lon = LON0 + cx / KX, lat = LAT0 - cz / KY;
    const zf = Math.max(9, Math.min(B.max, Math.round(17.6 - Math.log2(Math.max(height, 30) / 160))));
    const want = new Set();
    const layers = [[zf, 3, 0], [zf - 3, 3, -0.5], [zf - 6, 2, -1]];
    for (const [z, r, y] of layers) {
      const n = 2 ** z, la = lat * Math.PI / 180;
      const tx = Math.floor((lon + 180) / 360 * n), ty = Math.floor((1 - Math.asinh(Math.tan(la)) / Math.PI) / 2 * n);
      const lonOf = x => x / n * 360 - 180, latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
      for (let x = tx - r; x <= tx + r; x++) for (let yy = ty - r; yy <= ty + r; yy++) {
        const key = `${this.kind}/${z}/${x}/${yy}`; want.add(key);
        if (this.tiles.has(key)) continue;
        const x0 = X(lonOf(x)), x1 = X(lonOf(x + 1)), z0 = Z(latOf(yy)), z1 = Z(latOf(yy + 1));
        const mat = new T.MeshBasicMaterial({ color: 0x9ba198, toneMapped: false });
        const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat);
        m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.renderOrder = -10 - z;
        this.group.add(m); this.tiles.set(key, m);
        const apply = t => { if (!this.tiles.has(key)) return t.dispose(); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; mat.map = t; mat.color.copy(groundTint); mat.needsUpdate = true; };
        this.loader.load(B.url(z, x, yy), apply, undefined, () => {
          if (this.kind === 'aerial') this.loader.load(BASEMAPS.map.url(z, x, yy), apply);   // fall back to the plain map
        });
      }
    }
    for (const key of [...this.tiles.keys()]) if (!want.has(key)) this.drop(key);
  },
};
scene.add(ground.group);
// Things that never move don't need their place worked out again for every picture. stir(g) says that something in g was added or moved.
const stir = g => { g.stirred = 2; };
function still(g) { stir(g); g.updateMatrixWorld = function () { if (this.stirred > 0) { this.stirred--; T.Object3D.prototype.updateMatrixWorld.call(this, true); } }; return g; }
const shadowCatcher = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.ShadowMaterial({ opacity: 0.3, depthWrite: false }));
shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.position.y = 0.03; shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

// ---------- offline pilot ----------
// data/pilot.json (made by scripts/pilot.py) switches this on: the viewer then reads only files in this
// repo, on a baked aerial, until someone picks a place outside the pilot.
// Files read once at the start are always checked with the server: an old saved copy next to new code left buildings missing.
const get = (p, d) => fetch('../data/' + p, /^(overrides|city\/|derived\/[\w-]+\.json)/.test(p) ? { cache: 'no-cache' } : {}).then(r => r.ok ? r.json() : d).catch(() => d);
const cityOk = await loadCity().then(() => true, e => { console.warn('no offline city', e); return false; });
const pilotOn = () => cityOk;
for (const l of LANDMARKS) for (const p of l.pads || []) level(p.ring, p.y, p.reach);   // sunken fields
const [overrides, round, passages, prints] = cityOk ? await Promise.all([get('overrides.json', {}), get('derived/landmarks.json', {}).then(j => j.round || {}), get('derived/passages.json', {}), get('derived/landmark-footprints.json', {})]) : [{}, {}, {}, {}];
const defaults = cityOk ? await get('derived/defaults.json', {}) : {};   // which buildings are churches, petrol stations and so on (scripts/defaults.py)
const twice = new Set(cityOk ? await get('derived/overlaps.json', []) : []);   // shapes that stand inside another building (scripts/overlaps.py)
const slab = still(new T.Group()); scene.add(slab);
const slabTop = groundMaterial(), waterMat = waterMaterial();
// Put everything on the real ground, or flat.
function liftAll() {
  if (city.trees) city.trees.x = 1e9; grass.clear();
  transit?.lift(terrain.on);
  for (const m of [...slab.children, ...city.far?.children || []]) liftOne(m);
  for (const c of cells.values()) if (c.group) liftCell(c.group);
  for (const l of LANDMARKS) if (l.group) liftMark(l);
  for (const g of [slab, marks, world, city.far]) if (g) stir(g);
}
function liftCell(g) { for (const m of g.children) liftOne(m); }
function liftOne(m) { if (m.userData.rise !== undefined) { m.userData.y0 ??= m.position.y; m.position.y = m.userData.y0 + (terrain.on ? m.userData.rise : 0); return; } if (m.isInstancedMesh) { const l = m.userData.lift || [], up = m.userData.up || 0, want = terrain.on ? 1 : 0; if (up !== want) { const a = m.instanceMatrix.array; for (let i = 0; i < l.length; i++) a[i * 16 + 13] += l[i] * (want - up); m.instanceMatrix.needsUpdate = true; m.userData.up = want; m.computeBoundingSphere(); } } else setLift(m.geometry, terrain.on); }
function liftMark(l) { settle(l); l.group.updateMatrixWorld(true); l.foot?.updateMatrixWorld(true); }
function settle(l) {
  if (l.ground) {   // parks and seating bowls: every piece rises on its own
    const c = Math.cos(l.deg * Math.PI / 180), s = Math.sin(l.deg * Math.PI / 180), up = (u, v) => liftAt(l.at[0] + u * c - v * s, l.at[1] + u * s + v * c);
    l.group.traverse(o => { if (!o.isMesh) return; for (let p = o; p && p !== l.group; p = p.parent) if (p.userData.run) return; if (o.parent.userData.turn) { o.parent.userData.y0 ??= o.parent.position.y; o.parent.position.y = o.parent.userData.y0 + (terrain.on ? up(o.parent.position.x, -o.parent.position.z) : 0); return; } const g = o.geometry; if (g.userData.anchor) { const a = g.userData.anchor; g.userData.lift ||= Float32Array.from({ length: a.length / 2 }, (_, i) => up(a[i * 2], a[i * 2 + 1])); g.userData.anchor = []; setLift(g, terrain.on); } else { o.userData.y0 ??= o.position.y; let q = o, u = 0, v = 0; const w = new T.Vector3(); l.group.updateMatrixWorld(); o.getWorldPosition(w); let far = o; while (far.parent && far.parent !== l.group) far = far.parent; o.userData.up ??= far.userData.at ? up(...far.userData.at) : liftAt(w.x, -w.z); far.userData.y0 ??= far.position.y; far.position.y = far.userData.y0 + (terrain.on ? o.userData.up : 0); } });
    return;
  }
  const rings = l.outlines?.length ? l.outlines : [[l.at]], [stand] = l.stand === undefined ? standing(rings.flat()) : [l.stand];
  if (l.stand === undefined && terrain.d) { l.stand = stand; if (l.outlines?.length && !l.open) { l.foot = footing(l.outlines, stand, footMat); l.foot.position.y = stand; marks.add(l.foot); } }
  l.group.position.y = terrain.on ? stand : 0; if (l.foot) l.foot.visible = terrain.on && l.group.visible;
}
const footMat = new T.MeshStandardMaterial({ color: 0xa9a195, roughness: 1 });
function setTerrain(on) { const y0 = hereAt(controls.target.x, -controls.target.z); terrain.on = on; liftAll(); const dy = hereAt(controls.target.x, -controls.target.z) - y0; if (!walk) { controls.target.y += dy; cam.position.y += dy; } $('land-real').setAttribute('aria-pressed', on); $('land-flat').setAttribute('aria-pressed', !on); }
// The city shows at once: land, water and plain buildings to the horizon. Detailed cells replace them near the camera.
if (cityOk) {
  for (const l of LANDMARKS) city.water.push(...l.water || []);   // under hand-built footbridges
  slab.add(farGround(slabTop), ...groundShapes({ water: city.water }, { water: waterMat, lot: mats.lot })); for (const m of slab.children) setLift(m.geometry, terrain.on);
  farBuildings(ownerAt).then(g => { for (const m of g.children) liftOne(m); scene.add(still(g)); city.far = g; });
}
// The hand-built landmark whose outline holds this point.
let ownGrid; function ownerAt(x, y) {
  if (!ownGrid) { ownGrid = new Map(); for (const l of LANDMARKS) for (const r of l.outlines || []) { const xs = r.map(p => p[0]), ys = r.map(p => p[1]); for (let i = Math.floor(Math.min(...xs) / 100); i <= Math.max(...xs) / 100; i++) for (let j = Math.floor(Math.min(...ys) / 100); j <= Math.max(...ys) / 100; j++) { const k = i + '_' + j; ownGrid.has(k) || ownGrid.set(k, []); ownGrid.get(k).push([l, r]); } } }
  for (const [l, r] of ownGrid.get(Math.floor(x / 100) + '_' + Math.floor(y / 100)) || []) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; if (c) return l; }
  return null;
}
function styleGround() { ground.group.visible = shadowCatcher.visible = !pilotOn(); drape.want = ground.kind === 'aerial'; drape.on.value = pilotOn() && drape.want && drape.far.value.image?.width > 1 ? 1 : 0; }
for (const l of LANDMARKS) l.outlines = (l.keys || []).map(k => prints[k]?.world && Object.assign(prints[k].world, { open: passages[k] })).filter(Boolean);
const areaAt = (lat, lon) => { const g = city.g; return !!g && lat > g.rows[0] * .005 && lat < g.rows[1] * .005 && lon > g.cols[0] * .0064 && lon < g.cols[1] * .0064; };

// ---------- landmarks ----------
// ---------- the view from the street: what is hidden or far is left out, what is close gets grass ----------
const horizon = new Horizon(), grass = new Grass(), boxAt = new T.Box3(), eyeWas = new T.Vector3(), eyeNext = new T.Vector3(); scene.add(grass.mesh); let eyeT = 0;
const cellBoxOf = g => g.userData.box ||= (() => { const b = new T.Box3(); for (const m of g.children) if (m.geometry && !m.isInstancedMesh && m.name !== 'ground') { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } return b; })();
const boxHidden = b => horizon.hides((b.min.x + b.max.x) / 2, -(b.min.z + b.max.z) / 2, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, b.max.y);
function tickStreet(now) {
  const p = cam.position, dt = Math.max(.05, (now - eyeT) / 1000); eyeNext.copy(p).sub(eyeWas).multiplyScalar(eyeT && eyeWas.distanceTo(p) < 60 ? .6 / dt : 0).add(p); eyeWas.copy(p); eyeT = now;
  if (walk && !photo && terrain.on) { const rings = []; for (const c of cells.values()) if (c.walls) for (const r of c.walls) rings.push(r); horizon.look([[p.x, -p.z, p.y], [eyeNext.x, -eyeNext.z, Math.max(p.y, eyeNext.y)]], rings); } else horizon.eyes = [];
  if (cityOk && !photo) farView(walk, p.x, p.z, boxHidden);
  for (const c of cells.values()) if (c.group) c.group.visible = !(walk && c.group.children.length && boxHidden(cellBoxOf(c.group)));
  for (const c of cells.values()) if (c.group?.visible) for (const o of c.group.children) if (o.userData.trees) { const q = o.boundingSphere; o.visible = !(walk && horizon.hides(q.center.x, -q.center.z, q.radius, q.center.y + q.radius)); }   // clumps of trees behind the buildings
  if (walk) for (const l of LANDMARKS) if (l.group?.visible && !l.todo?.length) { if (!l.box) { l.group.updateMatrixWorld(true); l.box = new T.Box3().setFromObject(l.group); } if (boxHidden(l.box)) l.group.visible = false; }
}
const lawnAt = (x, y) => { const c = cells.get(cellOf(LAT0 + y / KY, LON0 + x / KX).join('_')); return c?.state === 'ready' ? !!c.lawn?.(x, y) : null; };
// Hand-built models (viewer/landmarks/), made the first time their area is shown.
const marks = new T.Group(), spinners = [], movers = []; still(marks); scene.add(marks);
function tickMarks(cx, cz) {
  const t0 = performance.now(), room = () => performance.now() - t0 < (walk ? 5 : 10), reach = walk ? 1500 : 5200;
  for (const l of LANDMARKS) l.away = Math.hypot(l.at[0] - cx, -l.at[1] - cz);
  for (const l of [...LANDMARKS].sort((a, b) => a.away - b.away)) {
    const show = l.away < reach || l.height > 90 && (!walk || l.away < 9000);
    if (show && l.todo?.length && room()) { while (l.todo.length && room()) l.group.add(l.todo.shift()().build()); liftMark(l); }
    if (show && !l.group && room()) {
      const f = l.fp && prints[l.fp]; if (l.fp && !f) continue;   // no outline: leave it out, and let the next one have its turn
      if (l.build.pieces) { l.todo = [...l.build.pieces]; l.group = l.todo.shift()().build(); } else { const kit = l.build({ outer: f?.outer, all: (l.keys || []).map(k => prints[k]?.outer) }); l.group = kit.build(); if (kit.inside) openUp(l, kit.inside); } l.group.position.set(l.at[0], 0, -l.at[1]); l.group.rotation.y = l.deg * Math.PI / 180; l.group.userData.landmark = l; liftMark(l);
      l.group.traverse(o => { if (o.userData.spin) spinners.push(o); if (o.userData.run || o.userData.turn) movers.push(o); }); marks.add(l.group);
    }
    if (l.early) l.early.visible = !(l.group && show && !l.todo?.length);
    if (l.group) { l.group.visible = show; if (l.foot) l.foot.visible = show && terrain.on; }
  }
}

// Buildings you can walk into. inside: { solid: [[u0, v0, u1, v1, low, high]...], floors: [{ u0, u1, v0, v1, y, y1, axis }...], rooms, shut, box }.
// rooms is only drawn from close by; shut holds the dark panes that stand in for it further away.
const interiors = [], walkOpen = [];
function openUp(l, q) {
  const a = l.deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = (u, v) => [l.at[0] + u * c - v * s, l.at[1] + u * s + v * c], base = () => l.group.position.y;
  l.inside = q; interiors.push(l); q.local = (x, y) => { const X = x - l.at[0], Y = y - l.at[1]; return [X * c + Y * s, -X * s + Y * c]; };
  walkOpen.push({ streets: [], walls: [], edges: q.solid.map(([u0, v0, u1, v1, lo, hi]) => [...w(u0, v0), ...w(u1, v1), lo > 1 ? -1e9 : (l.stand || 0) + hi, lo, hi, base]) });
}
// Highest floor that is no more than a step above the feet. g: the ground, which counts too.
function floorAt(x, y, foot, g) {
  let best = g; for (const l of interiors) { const [u, v] = l.inside.local(x, y), B = l.inside.box; if (u < B[0] || u > B[1] || v < B[2] || v > B[3]) continue; const at = l.group.position.y, top = foot === undefined ? at + .7 : foot + .65;
    for (const f of l.inside.floors) if (u >= f.u0 && u <= f.u1 && v >= f.v0 && v <= f.v1) { const h = at + (f.y1 === undefined ? f.y : f.y + (f.y1 - f.y) * (f.axis === 'u' ? (u - f.u0) / (f.u1 - f.u0) : (v - f.v0) / (f.v1 - f.v0))); if (h <= top && h > best) best = h; } }
  return best;
}
function tickInside() { for (const l of interiors) { const q = l.inside, [u, v] = q.local(cam.position.x, -cam.position.z), B = q.box, d = Math.hypot(Math.max(B[0] - u, 0, u - B[1]), Math.max(B[2] - v, 0, v - B[3]), Math.max(0, cam.position.y - l.group.position.y - 12)), near = d < 120; q.rooms.visible = near; q.shut.visible = !near; for (const s of q.sets || []) s.o.visible = near && Math.hypot(Math.max(0, Math.abs(s.u - u) - 20), Math.max(0, Math.abs(s.v - v) - 20)) < 45; } }

// Leaves out what is too small to see from here, and swaps far trees for simpler ones.
const spot = new T.Vector3();
function tickDetail() {
  const at = cam.position, sizeOf = g => g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere);
  const trim = o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; let far = o.userData.far; if (far === undefined) { const r = sizeOf(o.geometry).radius; far = o.userData.far = r < 8 ? Math.max(160, r * 420) : 0; } if (!far) return; const s = sizeOf(o.geometry); spot.copy(s.center).applyMatrix4(o.matrixWorld); o.visible = spot.distanceTo(at) - s.radius * o.matrixWorld.getMaxScaleOnAxis() < far; };
  for (const g of marks.children) if (g.visible) g.traverse(trim); if (transit?.group.visible) transit.group.traverse(trim);
  for (const g of world.children) for (const o of g.children) if (o.name === 'prop') { const s = o.boundingSphere; if (s) { spot.copy(s.center).applyMatrix4(o.matrixWorld); o.visible = spot.distanceTo(at) - s.radius < o.userData.reach; } }
  for (const g of world.children) for (const o of g.children) if (o.userData.auto) o.traverse(trim);
  for (const g of world.children) for (const o of g.children) if (o.name === 'stall-lines') { const s = o.boundingSphere; if (s) { spot.copy(s.center).applyMatrix4(o.matrixWorld); o.visible = spot.distanceTo(at) - s.radius < 260; } }
  for (const g of world.children) for (const o of g.children) if (o.userData.trees) { const s = o.boundingSphere; spot.copy(s.center).applyMatrix4(o.matrixWorld); o.geometry = treeGeo[o.userData.trees][spot.distanceTo(at) - s.radius < 90 ? 0 : 1]; }
}
// Keeps the picture smooth: lowers the drawing resolution a step when frames come slowly, raises it again when there is room.
const pace = { ms: 16, at: 0, q: 1, hold: 0, on: !navigator.webdriver };
function keepPace(t, raw) {
  if (!pace.on || document.hidden || raw > 400) return; (pace.last ||= []).push(raw); if (t - pace.at < 1200 || pace.last.length < 30) return; pace.at = t; pace.ms = pace.last.sort((a, b) => a - b)[pace.last.length >> 1]; pace.last = []; let q = pace.q;
  // A blurrier picture that isn't faster is no use: go back, and leave it alone for a while.
  if (pace.was) { const [q0, ms] = pace.was; pace.was = null; if (pace.ms > ms * .93) { pace.q = q0; pace.hold = pace.stay = t + 40000; R.setPixelRatio(sharp * q0); return; } }
  if (pace.ms > 24 && q > .6 && t > (pace.stay || 0)) { pace.was = [q, pace.ms]; q = Math.max(.6, q * .84); pace.hold = t + 9000; } else if (pace.ms < 17.5 && q < 1 && t > pace.hold) { q = Math.min(1, q * 1.12); pace.hold = t + 6000; }
  if (q !== pace.q) { pace.q = q; R.setPixelRatio(sharp * q); }
}

// ---------- buildings, roads and trees by cell ----------
const treeGeo = Object.fromEntries(TREES.map(k => [k, [kindGeometry(k), kindGeometry(k, true)]])), treeOwn = new Set(Object.values(treeGeo).flat());
const treeMat = treeMaterial();
const world = still(new T.Group()); scene.add(world);
const source = new CellSource(), allCells = city.cells;

function makeGroup(built) {
  const g = new T.Group(), pickables = [], woods = [];
  for (const [k, geo] of Object.entries(built.geometries)) {
    const m = new T.Mesh(geo, mats[k]); m.name = k;
    const isBuilding = k.startsWith('wall_') || k.startsWith('roof_') || k === 'trim';
    m.castShadow = isBuilding || k === 'deck' || k === 'pole' || k === 'verge'; m.receiveShadow = true;
    if (k === 'contact') m.renderOrder = 1;
    if (isBuilding) { m.userData.meta = built.meta; pickables.push(m); }
    g.add(m);
  }
  for (const l of LANDMARKS) for (const p of l.plants || []) if (cellOf(LAT0 + p[1] / KY, LON0 + p[0] / KX).join('_') === built.key) built.trees.push(p);   // trees planted by hand
  if (built.trees.length) {
    const lots = new Map(), o = new T.Object3D(), c = new T.Color(); for (const q of built.trees) { const [x, y, s] = q, own = gardenTree(x, y, s); q[3] = own?.[0] || treeKind(x, y, s, { street: built.onRoad?.(x, y, 6), river: terrain.d && liftAt(x, y) < 14 }); q[4] = own?.[1]; const k = Math.floor(x / 240) + ',' + Math.floor(y / 240) + q[3]; (lots.get(k) || lots.set(k, []).get(k)).push(q); }
    for (const lot of lots.values()) {   // small patches, so only the trees in view are drawn, and only near ones in full
      const kind = lot[0][3], far = treeGeo[kind][1], im = new T.InstancedMesh(far, treeMat, lot.length);
      lot.forEach(([x, y, s, , tint], i) => {
        const h = Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1;
        o.position.set(x, 0, -y); o.rotation.set(0, h * 6.28, 0); { const k = s * (0.8 + h * 0.4), w = 0.86 + ((h * 5.1) % 1) * 0.36; o.scale.set(k * w, k, k * (1.94 - w)); } o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        im.setColorAt(i, treeColor(c, kind, h, tint));
      });
      lot.forEach(([x, y, s], i) => woods.push({ x, y, a: 0, r: .22 + s * .16, h: 5, s, k: 'tree', i, hard: s > .82, parts: [[im, 1]], geo: far, mat: treeMat }));
      im.userData.lift = lot.map(([x, y]) => liftAt(x, y)); im.userData.trees = kind; im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
    }
  }
  const stalls = city.stalls?.[built.key] || []; if (stalls.length) g.add(stallLines(stalls));   // no parked cars: the owner wants the streets clear
  const street = buildProps(built.props, mats.pool); g.add(...street.meshes); g.userData.signals = street.signals; g.userData.street = { props: street.solids, trees: woods, pillars: built.pillars, rails: built.rails, walks: [...built.walks, ...LANDMARKS.flatMap(l => (l.walks || []).filter(w => cellOf(LAT0 + w[0][1] / KY, LON0 + w[0][0] / KX).join('_') === built.key))] };
  g.userData.pickables = pickables;
  return g;
}

const noWays = new Set(LANDMARKS.flatMap(l => l.ways || []));   // mapped paths that a hand-built bridge replaces
async function loadCell(i, j) {
  const key = `${i}_${j}`;
  const prev = cells.get(key);
  cells.set(key, { state: 'loading', tries: prev?.tries || 0 });
  loading++; showStatus();
  try {
    const data = await source.load(i, j);
    const box = cellBox(i, j);
    let lidar = null;
    if (allCells.has(key)) { const r = await fetch(`../data/derived/lidar/${key}.json`), x = await get(`derived/footprints/${key}.json`, null); if (x) data.elements = data.elements.concat(x.elements); if (noWays.size) data.elements = data.elements.filter(e => !noWays.has(e.id)); const [up, ids, tr] = await Promise.all([get(`derived/roads/${key}.json`, null), city.raised, get(`derived/trees/${key}.json`, null)]); if (r.ok) lidar = { ...(await r.json()), roads: { roads: (up?.roads || []).filter(q => !LANDMARKS.some(l => l.roads?.includes(q.id))), ids, near: up?.near }, trees: tr?.trees_x_y_height || [], flown: city.d.lidar.flown, overrides, round, passages, twice, defaults }; }
    if (lidar && city.aerial.has(key)) lidar.sky = await cellSky(key);
    const built = await buildCell(parse(data.elements, box, cellOf, key), box, lidar, LANDMARKS); built.key = key;
    const c = cells.get(key);
    if (!c || c.cancel) { cells.delete(key); return; }
    const group = makeGroup(built);
    if (built.autos.length) {
      const [x, y] = built.autos[0].q.slice(2), { meshes, signs } = await defaultModels(built.autos, x, y, breath()); if (c.cancel) { cells.delete(key); return; }
      const which = p => { let b = null; for (const a of built.autos) { const d = Math.hypot(p.x - a.q[2], -p.z - a.q[3]) - Math.sqrt(a.ring.length) * .01; if (!b || d < b[0]) b = [d, a.id]; } return built.meta[b[1]]; };
      for (const m of [...meshes, ...signs]) { m.position.x += x; m.position.z -= y; m.userData.auto = which; group.add(m); } group.userData.pickables.push(...meshes);
    }
    if (pilotOn()) { group.add(cellGround(key, slabTop)); if (city.lots.has(key)) { const lots = await get(`city/lots/${key}.json`, null); if (lots) group.add(...groundShapes({ parking: lots }, { lot: mats.lot })); if (c.cancel) { cells.delete(key); return; } } }
    liftCell(group);
    // A few pieces for each picture: sending a whole square to the graphics card at once would stop the game for a moment.
    const parts = [...group.children], calm = () => new Promise(r => document.hidden ? setTimeout(r, 0) : requestAnimationFrame(r)); if (walk) { group.remove(...parts); world.add(group); for (let i = 0; i < parts.length; i += 4) { const few = parts.slice(i, i + 4), was = few.map(m => m.frustumCulled); for (const m of few) { m.frustumCulled = false; group.add(m); } group.updateMatrixWorld(true); await calm(); await calm(); few.forEach((m, n) => { m.frustumCulled = was[n]; }); if (c.cancel) { world.remove(group); cells.delete(key); return; } } } else { world.add(group); group.updateMatrixWorld(true); }
    if (pilotOn()) mark(key, 1, 255);
    traffic.add(key, built.lanes); cells.set(key, { state: 'ready', solid: solidsOf(group.userData.street), signals: group.userData.signals, walls: built.walls, streets: built.streets, lawn: built.lawn, group, snapshot: data.snapshot, from: data.from });
    lastError = '';
  } catch (err) {
    const tries = (cells.get(key)?.tries || 0) + 1;
    lastError = err.message; console.warn('cell skipped', key, err);
    cells.set(key, { state: 'failed', tries, retryAt: Date.now() + Math.min(120000, 8000 * 2 ** tries) });
  } finally { loading--; showStatus(); }
}

let transit = null; if (cityOk) get('city/rail.json', null).then(d => { if (d) { transit = new Transit(scene, d); transit.lift(terrain.on); } });
const traffic = new Traffic(scene, innerWidth < 700 ? 110 : 420);
// Traffic on or off, remembered for next time. T switches it in every view.
function setTraffic(on, keep = true) { traffic.setFlow(on); $('traffic-on').setAttribute('aria-pressed', on); $('traffic-off').setAttribute('aria-pressed', !on); $('walk-traffic').textContent = on ? 'Turn traffic off' : 'Turn traffic on'; if (keep) try { localStorage.setItem('open-stl-traffic', on ? 'on' : 'off'); } catch {} }
$('traffic-on').onclick = () => setTraffic(true); $('traffic-off').onclick = () => setTraffic(false); $('walk-traffic').onclick = e => { setTraffic(!traffic.flow); e.currentTarget.blur(); };
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) setTraffic(!traffic.flow); });
try { if (localStorage.getItem('open-stl-traffic') === 'off') setTraffic(false, false); } catch {}
function dropCell(key) {
  traffic.drop(key);
  const c = cells.get(key);
  if (c.state === 'loading') { c.cancel = true; return; }
  if (pilotOn()) { mark(key, 1, 0); aerialOff(key); }
  if (c.group) { world.remove(c.group); for (const o of c.group.children) if (o.userData.rise !== undefined) o.traverse(q => { if (q.isMesh) dropSign(q.material); }); c.group.traverse(o => { if (o.geometry && !treeOwn.has(o.geometry) && o.name !== 'prop') o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
  cells.delete(key);
}

let viewHeight = 1000, idle = false; const MOST = innerWidth < 700 ? 12 : 24, KEEP = MOST + 6;
function tickCells(cx, cz, height) {
  viewHeight = height;
  if (photo) return;
  const [ci, cj] = cellOf(LAT0 - cz / KY, LON0 + cx / KX);
  const reach = height > 3500 ? -1 : height > 1600 ? 1 : 2;
  if (pilotOn()) {   // nearest cells to what you're looking at come first; the farthest make room
    const px = walk ? cx : cx + (cam.position.x - cx) * .3, pz = walk ? cz : cz + (cam.position.z - cz) * .3, lat = LAT0 - pz / KY, lon = LON0 + px / KX, far = k => { const [i, j] = k.split('_').map(Number); return Math.hypot((i + .5) * .005 - lat, ((j + .5) * .0064 - lon) * KX / KY); };
    const near = [...city.cells].map(k => [far(k), k]).sort((a, b) => a[0] - b[0]).slice(0, walk ? Math.min(KEEP, 17) : KEEP), want = height > 5200 ? 0 : walk ? Math.min(MOST, 14) : MOST, hold = new Set(near.map(n => n[1]));
    for (const key of [...cells.keys()]) if (!hold.has(key)) dropCell(key);
    idle = true; for (const [, k] of near.slice(0, want)) { const c = cells.get(k); aerialOn(k); if (!c || (c.state === 'failed' && Date.now() > c.retryAt)) { idle = false; if (loading < 2) loadCell(...k.split('_').map(Number)); } else if (c.state === 'loading') idle = false; }
    return showStatus();
  }
  for (const key of [...cells.keys()]) { const [i, j] = key.split('_').map(Number); if (Math.abs(i - ci) > reach + 1 || Math.abs(j - cj) > reach + 1) dropCell(key); }
  const need = [];
  for (let di = -reach; di <= reach; di++) for (let dj = -reach; dj <= reach; dj++) need.push([di * di + dj * dj, ci + di, cj + dj]);
  need.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of need) {
    if (loading >= 2) break;
    const c = cells.get(`${i}_${j}`);
    if (!c || (c.state === 'failed' && Date.now() > c.retryAt)) loadCell(i, j);
  }
  showStatus();
}

// ---------- status, credits, info ----------
let hintShown = true;
function showStatus() {
  const el = $('status');
  if (photo) { el.textContent = 'Photoreal view: Google 3D city mesh. Building facts are only in the open view.'; return; }
  const ready = [...cells.values()].filter(c => c.state === 'ready');
  const failed = [...cells.values()].filter(c => c.state === 'failed').length;
  if (viewHeight > 3500 && !pilotOn()) el.textContent = 'Zoom in to load 3D buildings.';
  else if (loading) el.textContent = `Loading map data for ${loading === 1 ? 'one area' : 'two areas'}…`;
  else if (failed) el.textContent = `Map data servers are busy (${lastError}). Showing what has loaded; retrying automatically.`;
  else if (hintShown) el.textContent = 'Drag to move. Right-drag or two fingers to turn. Scroll or pinch to zoom. Click a building for its sources.';
  else if (ready.length) {
    const dates = ready.map(c => c.snapshot).filter(Boolean).sort();
    el.textContent = `OpenStreetMap data as of ${dates.length ? dates[dates.length - 1].slice(0, 10) : 'unknown date'}. Click a building for its sources.`;
  }
}
function updateCredits() {
  $('credits').replaceChildren();
  const add = (text, href) => { const a = document.createElement(href ? 'a' : 'span'); a.textContent = text; if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; } $('credits').append(a); };
  if (photo) { add('Google'); const c = photo.credits(); if (c) add(c); return; }
  add('© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright');
  if (pilotOn()) { add('Building shapes: USGS 3DEP lidar', city.d.lidar.url + 'ept.json'); if (ground.kind === 'aerial') add(city.d.imagery.credit + (city.d.imagery.flown ? `, ${[...new Set(city.d.imagery.flown.map(d => d.slice(0, 4)))].join(" to ")}` : '')); }
  else add(BASEMAPS[ground.kind].credit);
}

function showInfo(m) {
  const box = $('info'), body = $('info-body');
  body.replaceChildren();
  const line = (label, value, note) => {
    const p = document.createElement('p');
    const b = document.createElement('span'); b.className = 'label'; b.textContent = label; p.append(b, value);
    if (note) { const s = document.createElement('span'); s.className = 'note'; s.textContent = note; p.append(s); }
    body.append(p);
  };
  const h = document.createElement('h2'); h.textContent = m.name || (m.address ? m.address : 'Unnamed building'); body.append(h);
  if (m.name && m.address) line('Address', m.address);
  line('Height', `${m.height.toFixed(1)} m`, m.heightSrc);
  line('Roof', m.shape, m.shapeSrc);
  if (m.roofSrc) line('Roof', 'shingle pattern', 'illustrative; ' + m.roofSrc);
  line('Facade', `${m.style} pattern`, m.styleSrc === 'OpenStreetMap building:material' ? 'material from OpenStreetMap; pattern is illustrative' : 'illustrative, ' + m.styleSrc);
  if (m.type && m.type !== 'yes') line('Type', m.type.replace(/_/g, ' '));
  if (m.found) line('Outline', 'found in lidar', 'not mapped on OpenStreetMap yet, so the outline is approximate');
  const links = document.createElement('p'); links.className = 'links';
  const view = document.createElement('a'); view.textContent = 'View source on OpenStreetMap';
  view.href = m.found ? `https://www.openstreetmap.org/#map=19/${m.found.join('/')}` : `https://www.openstreetmap.org/${m.osm}/${m.osmId}`; view.target = '_blank'; view.rel = 'noopener';
  const edit = document.createElement('a'); edit.textContent = 'Fix or add details';
  edit.href = m.found ? `https://www.openstreetmap.org/edit#map=20/${m.found.join('/')}` : `https://www.openstreetmap.org/edit?${m.osm}=${m.osmId}`; edit.target = '_blank'; edit.rel = 'noopener';
  links.append(view, edit); body.append(links);
  box.hidden = false;
}
function showLandmark(l) {
  const body = $('info-body'); body.replaceChildren(); const h = document.createElement('h2'); h.textContent = l.name; body.append(h);
  for (const [a, b] of [['Model', 'hand-built for this project'], ['Height', `${l.height.toFixed(1)} m (${Math.round(l.height / 0.3048)} ft)`], ['Based on', l.known], ['Drawn by hand', l.drawn]]) { const p = document.createElement('p'), t = document.createElement('span'); t.className = 'label'; t.textContent = a; p.append(t, b); body.append(p); }
  const p = document.createElement('p'), a = document.createElement('a'); p.className = 'links'; a.textContent = 'Main source'; a.href = l.src; a.target = '_blank'; a.rel = 'noopener'; p.append(a); body.append(p); $('info').hidden = false;
}
$('info-close').onclick = () => { $('info').hidden = true; };

// ---------- picking ----------
const ray = new T.Raycaster(), ndc = new T.Vector2();
let down = null;
R.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (hintShown) { hintShown = false; showStatus(); } });
R.domElement.addEventListener('pointerup', e => {
  if (!down || photo) { down = null; return; }
  const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 500;
  down = null;
  if (!still) return;
  if (walk) return;
  const nx = e.clientX / innerWidth * 2 - 1, ny = 1 - e.clientY / innerHeight * 2; if (aiming) return dropAt(nx, ny); pickAt(nx, ny);
});
function pickAt(nx, ny) {
  ndc.set(nx, ny); ray.setFromCamera(ndc, cam);
  const targets = [...cells.values()].flatMap(c => c.group ? c.group.userData.pickables : []);
  const hit = ray.intersectObjects(targets, false)[0], mark = ray.intersectObjects(marks.children.filter(g => g.visible), true)[0];
  if (mark && (!hit || mark.distance <= hit.distance)) { let o = mark.object; while (o && !o.userData.landmark) o = o.parent; return showLandmark(o.userData.landmark); }
  if (!hit) return;
  if (hit.object.userData.auto) return showInfo(hit.object.userData.auto(hit.point));
  const bid = hit.object.geometry.attributes.bid.getX(hit.face.a);
  const m = hit.object.userData.meta[bid];
  if (m) showInfo(m);
}

// ---------- places ----------
const PLACES = [   // approximate centre points for quick jumps
  ['Downtown and the Arch', 38.6262, -90.1905, 950],
  ['Central West End', 38.6435, -90.2600, 800],
  ['Forest Park', 38.6380, -90.2850, 1500],
  ['The Hill', 38.6160, -90.2770, 750],
  ['Soulard', 38.6060, -90.2040, 750],
  ['Delmar Loop', 38.6558, -90.3040, 700],
  ['Clayton', 38.6505, -90.3370, 900],
  ['Washington University', 38.6478, -90.3075, 700],
  ['Midtown and Grand Center', 38.6400, -90.2320, 900],
  ['Kirkwood', 38.5810, -90.4060, 800],
  ['St. Charles', 38.7810, -90.4810, 900],
  ['Lambert Airport', 38.7480, -90.3700, 2600],
  ['Belleville', 38.5130, -89.9840, 900],
  ['Alton', 38.8910, -90.1840, 900],
];
let lastTick = 0;
// Every place in places.json now has a hand-built model of its own. The WashU buildings share one model per part of campus, so they are listed from here.
const more = cityOk ? (await get('derived/places.json', [])).filter(p => areaAt(p.lat, p.lon) && / WashU$/.test(p.name)) : [];
const placeList = [...PLACES.map(([name, lat, lon, d]) => ({ name, lat, lon, d })), ...LANDMARKS.filter(l => !l.hidden).map(l => ({ name: l.name, mark: l })), ...more.map(p => ({ name: p.name, lat: p.lat, lon: p.lon, d: Math.max(110, p.size * 2.2), more: true }))];
const menu = placeMenu($('place'), placeList.map((p, i) => ({ i, name: p.name, x: p.mark ? p.mark.at[0] : X(p.lon), y: p.mark ? p.mark.at[1] : -Z(p.lat), height: p.mark?.height, hood: !p.mark && !p.more })).filter(p => !p.hood || !cityOk || areaAt(placeList[p.i].lat, placeList[p.i].lon)), i => goTo(i));
function goTo(i) {
  const p = placeList[i], l = p.mark; if (walk) exitWalk();
  let x, y, d, h, dir;
  if (l) { const c = Math.cos(l.deg * Math.PI / 180), s = Math.sin(l.deg * Math.PI / 180), [u, v] = l.look || [0, 0], vu = l.view[3] ? -.62 : .62, vv = l.view[2] ? .78 : -.78; x = l.at[0] + u * c - v * s; y = l.at[1] + u * s + v * c; [d, h] = l.view; dir = [vu * c - vv * s, vu * s + vv * c]; }
  else { x = X(p.lon); y = -Z(p.lat); d = p.d * .83; h = p.d * .56; dir = [-.924, -.382]; }
  const aim = (l ? Math.min(l.height * .45, 90) : 0) + hereAt(x, y); controls.target.set(x, aim, -y); cam.position.set(x + dir[0] * d, h + aim - (l ? Math.min(l.height * .45, 90) * .6 : 0), -y - dir[1] * d); controls.update(); lastTick = 0;
}

// ---------- walking ----------
let walk = false, aiming = false, eyeGround = 0, lastGroundCheck = 0;
const solidMarks = new Set(['old-courthouse', 'union-station', 'cathedral-basilica']);
const walkData = [], walker = new Walker({ camera: cam, floor: (x, y, z) => !pilotOn() ? 0 : floorAt(x, y, z, z === undefined || !terrain.on ? hereAt(x, y) : crash.step(x, y, z)), dom: R.domElement, aside: (x, y) => crash.aside(x, y, walker.foot + walker.p.y), onExit: () => exitWalk(), onPick: () => pickAt(0, 0),
  data: () => { walkData.length = 0; for (const c of cells.values()) if (c.walls) walkData.push(c); walkData.push(markWalls(), ...walkOpen); return walkData; },
  onLabel: (street, face) => { $('walk-street').textContent = street || 'Off street'; $('walk-face').textContent = face; } });
let markData; function markWalls() { return markData ||= { streets: [], walls: LANDMARKS.filter(l => l.solid).flatMap(l => { const c = Math.cos(l.deg * Math.PI / 180), n = Math.sin(l.deg * Math.PI / 180); return l.solid.map(r => Object.assign(r.map(([u, v]) => [l.at[0] + u * c - v * n, l.at[1] + u * n + v * c]), { top: l.height, stand: l.stand })); }).concat(LANDMARKS.filter(l => !l.open).flatMap(l => (l.outlines || []).map(r => Object.assign(r, { top: l.height, stand: standing(r)[0] })))) }; }
function enterWalk(x, z, face) {
  aiming = false; document.body.classList.remove('aiming'); walk = true; held.clear(); controls.enabled = false;
  if (x === undefined) { x = controls.target.x; z = controls.target.z; }
  walker.enter(x, -z, face); $('mode-fly').setAttribute('aria-pressed', false); $('mode-walk').setAttribute('aria-pressed', true); $('walk-hud').hidden = false; $('info').hidden = true; document.body.classList.add('walking');
}
function exitWalk() {
  if (driver.on) { driver.stop(); walker.riding = false; walker.yaw = driver.c.a - Math.PI / 2; $('walk-hud').classList.remove('driving'); } walk = false; walker.exit(); controls.enabled = true; document.body.classList.remove('walking'); $('walk-hud').hidden = true;
  const f = new T.Vector3(-Math.sin(walker.yaw), 0, -Math.cos(walker.yaw)); controls.target.copy(cam.position).addScaledVector(f, 60); controls.target.y = hereAt(controls.target.x, -controls.target.z); cam.position.copy(controls.target).addScaledVector(f, -240); cam.position.y += 170; controls.update();
  $('mode-fly').setAttribute('aria-pressed', true); $('mode-walk').setAttribute('aria-pressed', false);
}
// Driving: F gets in or out of the nearest car; the Drive button hands you one on the nearest street.
const crash = new Crash({ scene, traffic, walker, cells, water: city.water }), driver = new Driver({ camera: cam, walker, traffic, crash, onLabel: (s, face, mph, hp, note) => { $('walk-street').textContent = s || 'Off street'; $('walk-face').textContent = face; $('speed').textContent = mph; $('health').style.width = hp + '%'; $('health').style.background = hp > 50 ? '#7fc58a' : hp > 25 ? '#e9b44c' : '#e0563f'; $('drive-note').textContent = note; $('drive-note').hidden = !note; } });
function ride(p) { walker.riding = true; walker.auto = false; walker.sync(); driver.start(p); $('walk-hud').classList.add('driving'); }
function getOut() { const c = driver.stop(); walker.riding = false; $('walk-hud').classList.remove('driving'); $('drive-note').hidden = true; let x = c.x, y = c.y; const [px, py] = walker.push(c.x - Math.sin(c.a) * 1.9, c.y + Math.cos(c.a) * 1.9); x = px; y = py; walker.p.set(x, 0, -y); walker.foot = crash.step(x, y, c.z + .3); walker.yaw = c.a - Math.PI / 2; walker.pitch = 0; walker.v.set(0, 0, 0); cam.fov = 66; cam.updateProjectionMatrix(); return c; }
walker.onRide = () => {
  if (over) return; if (driver.on) return void getOut();
  const x = walker.p.x, y = -walker.p.z; let best = null, D = 6; for (const b of crash.loose) { const d = Math.hypot(b.x - x, b.y - y) - (b.mine ? 1 : 0); if (!b.dead && !b.over && d < D) { D = d; best = () => b; } }
  const near = traffic.nearest(x, y, D); if (near) { D = near.d; best = () => traffic.take(near.car); } for (const e of crash.near('parked', x, y, 6)) { const q = e[2], d = q.gone ? 99 : Math.hypot(q[0] - x, q[1] - y); if (d < D) { D = d; best = () => crash.unpark(...e); } }
  if (best) ride(best()); else { $('walk-street').textContent = 'No car close enough'; walker.labelAt = performance.now() + 1500; }
};
// Blown up or sunk: a short fade, then a new car on the nearest street.
let over = false; crash.onKill = why => { if (over) return; over = true; $('wrecked').firstChild.textContent = why === 'sunk' ? 'Sunk' : 'Wrecked'; $('wrecked').hidden = false; setTimeout(() => { const at = driver.on ? { x: driver.b.x, y: driver.b.y } : { x: walker.p.x, y: -walker.p.z }; if (driver.on) driver.stop(); over = false; $('wrecked').hidden = true; if (walk) newCar(at.x, at.y); }, 2600); };
function newCar(x, y) { walker.sync(); const s = walker.street(x, y, 900); walker.riding = true; ride({ x: s ? s.x + Math.sin(s.dir) * 2 : x, y: s ? s.y - Math.cos(s.dir) * 2 : y, a: s ? s.dir : 0, kind: 0, col: 7 }); }
$('mode-drive').onclick = () => { if (driver.on) return; if (!walk) enterWalk(); newCar(walker.p.x, -walker.p.z); };
for (const [id, k] of [['pad-hand', 'hand'], ['pad-horn', 'horn']]) { const b = $(id), set = v => e => { e.preventDefault(); e.stopPropagation(); (driver.pad ||= {})[k] = v; }; b.addEventListener('pointerdown', set(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, set(false)); }
$('walk-ride').onclick = () => walker.onRide();
// Walk: first press asks where to stand, second press starts right here.
$('mode-walk').onclick = () => { if (walk) return; if (aiming) return enterWalk(); aiming = true; document.body.classList.add('aiming'); $('status').textContent = 'Tap the spot where you want to stand. Press Walk again to start in the middle of the view.'; };
$('mode-fly').onclick = () => { aiming = false; document.body.classList.remove('aiming'); if (walk) exitWalk(); }; $('walk-exit').onclick = () => exitWalk();
function dropAt(nx, ny) { ray.setFromCamera(ndc.set(nx, ny), cam); const d = ray.ray.direction, o = ray.ray.origin; if (d.y > -.02) return enterWalk(); let t = -o.y / d.y; for (let i = 0; i < 12; i++) t = (hereAt(o.x + d.x * t, -(o.z + d.z * t)) - o.y) / d.y; enterWalk(o.x + d.x * t, o.z + d.z * t); }

// ---------- toggles ----------
$('time-day').onclick = () => setTime(0);
$('time-night').onclick = () => setTime(2);
// Lighting: simple, rich, or a ray-traced look with reflections, bounced light, sunbeams and rain-wet streets after dark.
function setLight(k) { post.on = k !== 'plain'; light = k; for (const q of ['plain', 'rich', 'rt']) $('light-' + q).setAttribute('aria-pressed', q === k); wet(); }
let light = 'rich';
function wet() { post.rt = light === 'rt' || light === 'rich' && weather.w.wet > .5; const w = post.rt && mode > 0 && !weather.w.snow || weather.w.wet > .5; mats.road.roughness = mats.lot.roughness = w ? .22 : post.rt ? .62 : 1; mats.sidewalk.roughness = w ? .38 : post.rt ? .6 : 1; mats.road.normalScale?.setScalar(w ? .35 : 1); }
for (const k of Object.keys(WEATHER)) $('wx-' + k).onclick = () => setWeather(k);
for (const q of ['plain', 'rich', 'rt']) $('light-' + q).onclick = () => setLight(q);
$('land-real').onclick = () => setTerrain(true);
$('land-flat').onclick = () => setTerrain(false);
$('time-dusk').onclick = () => setTime(1);
$('map-aerial').onclick = () => ground.setKind('aerial');
$('map-plain').onclick = () => ground.setKind('map');
$('check').onclick = () => {
  const on = quality.value < 0.5; quality.value = on ? 1 : 0;
  $('check').setAttribute('aria-pressed', on); $('legend').hidden = !on;
};

// ---------- optional Google photoreal layer ----------
let photo = null;
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
$('photo').onclick = () => {
  if (photo) return stopPhoto();
  const key = store.get('open-stl-google-key');
  if (key) startPhoto(key); else { $('key-input').value = ''; $('key-dialog').showModal(); }
};
$('key-form').onsubmit = e => {
  if (e.submitter?.value !== 'save') return;
  const k = $('key-input').value.trim(); if (!k) return;
  if ($('key-remember').checked) store.set('open-stl-google-key', k);
  startPhoto(k);
};
async function startPhoto(key) {
  $('photo').setAttribute('aria-pressed', true);
  $('status').textContent = 'Loading Google 3D tiles…';
  try {
    const { startPhotoreal } = await import('./photoreal.js');
    photo = await startPhotoreal({ key, camera: cam, renderer: R, lat: LAT0, lon: LON0, height: 113,
      onError: err => { $('status').textContent = `Google did not send tiles (${err?.message || err}). Check the key has the Map Tiles API and billing turned on.`; store.set('open-stl-google-key', null); } });
    scene.add(photo.group);
    for (const o of [world, ground.group, shadowCatcher, slab, marks]) o.visible = false;
    showStatus(); updateCredits();
  } catch (err) {
    $('status').textContent = `Photoreal view could not start: ${err.message}`;
    $('photo').setAttribute('aria-pressed', false);
  }
}
function stopPhoto() {
  photo.dispose(); photo = null; eyeGround = 0;
  for (const o of [world, marks]) o.visible = true;
  styleGround();
  $('photo').setAttribute('aria-pressed', false);
  showStatus(); updateCredits();
}

// ---------- simulated trains (optional data file) ----------
const trains = [];
fetch('../data/derived/transit.json').then(r => r.ok ? r.json() : []).then(lines => {
  const mat = new T.MeshStandardMaterial({ color: 0xb8202e, roughness: 0.5, metalness: 0.2 });
  for (const l of lines) {
    if (l.length < 2) continue;
    const path = new T.CurvePath();
    for (let i = 1; i < l.length; i++) {
      const a = new T.Vector3(l[i - 1][0], 1.9, -l[i - 1][1]), b = new T.Vector3(l[i][0], 1.9, -l[i][1]);
      if (a.distanceTo(b) > 0.1) path.add(new T.LineCurve3(a, b));
    }
    const m = new T.Mesh(new T.BoxGeometry(3, 3.6, 27), mat); m.castShadow = true;
    world.add(m); trains.push({ m, path, len: path.getLength() });
  }
  if (trains.length) $('trains-note').hidden = false;
}).catch(() => {});

// ---------- main loop ----------
addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight); });
let lastT = 0, shadowTurn = 0, signalsAt = 0;
// Flying by keyboard: WASD moves the way the camera faces, Q and E go down and up, Shift is faster.
const held = new Set(), flyDir = new T.Vector3(); let flyV = new T.Vector3();
addEventListener('keydown', e => { if (!walk && /^(Key[WASDQE]|Shift(Left|Right))$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) held.add(e.code); });
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
function flyKeys(dt) {
  const on = k => held.has(k) ? 1 : 0, f = on('KeyW') - on('KeyS'), s = on('KeyD') - on('KeyA'), up = on('KeyE') - on('KeyQ'); cam.getWorldDirection(flyDir); const L = Math.hypot(flyDir.x, flyDir.z) || 1, x = flyDir.x / L, z = flyDir.z / L, n = Math.hypot(f, s) || 1;
  const v = T.MathUtils.clamp(cam.position.distanceTo(controls.target) * .7, 14, 2500) * (on('ShiftLeft') || on('ShiftRight') ? 3 : 1); flyV.lerp(new T.Vector3((x * f - z * s) / n * v, up * v * .6, (z * f + x * s) / n * v), 1 - Math.exp(-dt * 8)); if (flyV.length() < .05) { flyV.set(0, 0, 0); return; }
  const g0 = hereAt(controls.target.x, -controls.target.z), m = flyV.clone().multiplyScalar(dt); controls.target.add(m); m.y += hereAt(controls.target.x, -controls.target.z) - g0; controls.target.y += m.y - flyV.y * dt; cam.position.add(m); const low = hereAt(cam.position.x, -cam.position.z) + 2 - cam.position.y; if (low > 0) { cam.position.y += low; controls.target.y += low; }
}
// Pictures never come at perfectly even times. Moving by each raw gap makes everything lurch, so movement uses the usual gap and works off the difference bit by bit.
const gaps = []; let owed = 0;
function evenStep(raw) {
  if (!(raw > 0)) return 0; if (raw > .25) { owed = 0; return .05; }   // after a long stop, carry on instead of leaping
  gaps.push(raw); if (gaps.length > 9) gaps.shift(); const usual = [...gaps].sort((a, b) => a - b)[gaps.length >> 1]; owed += raw; const dt = Math.max(raw * .4, Math.min(.1, usual + (owed - usual) * .12)); owed = Math.max(-.05, Math.min(.12, owed - dt)); return dt;
}
function frame(t) {
  keepPace(t, t - lastT); const dt = evenStep((t - lastT) / 1000); lastT = t;
  let focus;
  if (walk) {
    if (photo && t - lastGroundCheck > 250) { lastGroundCheck = t; const g = photo.groundAt(cam.position.x, cam.position.z, cam.position.y + 400); if (g !== null) eyeGround = g; }
    if (!driver.on) walker.update(dt, t); if (photo) cam.position.y += eyeGround;
    focus = cam.position;
  } else {
    flyKeys(dt); controls.update();
    focus = controls.target;
  }
  const height = walk ? 2 : cam.position.distanceTo(controls.target) * Math.max(0.35, (cam.position.y - controls.target.y) / cam.position.distanceTo(controls.target));
  weather.update(dt, t / 1000); post.look.flash.value = weather.flash; transit?.update(Math.min(dt, .1), focus.x, focus.z);
  if (pilotOn()) {
    traffic.foot = walk && !driver.on ? { x: walker.p.x, y: -walker.p.z, z: walker.foot, foot: true } : null; crash.puffs.u.dim.value = [6, 2.6, .8][mode]; driver.grip = weather.w.snow ? .55 : weather.w.wet > .5 ? .8 : 1; if (driver.on) driver.before();
    crash.update(dt, cam, innerHeight * R.getPixelRatio(), driver.on ? h => driver.drive(h) : null); if (driver.on) { driver.update(dt, t); focus = cam.position; }
    cam.getWorldDirection(flyDir); { const L = Math.hypot(flyDir.x, flyDir.z) || 1, E = traffic.eye ||= {}; E.x = cam.position.x; E.y = -cam.position.z; E.z = cam.position.y; E.dx = flyDir.x / L; E.dy = -flyDir.z / L; if (flyDir.y < -.8) E.dx = E.dy = 0; E.far = walk ? 900 : 5000; } traffic.update(Math.min(dt, .1), t / 1000, focus.x, -focus.z); if (t - signalsAt > 250) { signalsAt = t; for (const c of cells.values()) if (c.signals) showSignals(c.signals, t / 1000); }
  }
  clock.value = t / 1000 % 1000; setNear(walk ? 1 : 0); skyDome.position.copy(cam.position);
  const over = cam.position.y - hereAt(cam.position.x, -cam.position.z); cam.near = walk ? 0.12 : T.MathUtils.clamp(over / 120, 0.5, 60);
  cam.far = walk ? 12000 : Math.max(30000, cam.position.y * 40);
  cam.updateProjectionMatrix();

  grass.update(walk && pilotOn() && !photo && over < 40, cam.position.x, -cam.position.z, lawnAt);
  // Shadows follow the view, redrawn every third frame.
  R.shadowMap.needsUpdate = navigator.webdriver || shadowTurn++ % 3 === 0;
  const ext = walk ? 110 : T.MathUtils.clamp(cam.position.distanceTo(controls.target) * 1.1, 220, 3200);
  const snap = ext / 1024, cx = Math.round(focus.x / snap) * snap, cz = Math.round(focus.z / snap) * snap;
  const gy = pilotOn() ? hereAt(cx, -cz) : 0; sun.target.position.set(cx, gy, cz); sun.position.set(cx, gy, cz).addScaledVector(sunDir, 4000);
  const sc = sun.shadow.camera;
  if (sc.right !== ext) { sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 500; sc.far = 8000; sc.updateProjectionMatrix(); sun.shadow.bias = -0.0003; sun.shadow.normalBias = ext / 1024 * 0.8; }
  shadowCatcher.position.set(cx, 0.03, cz);

  if (t - lastTick > (walk ? 200 : 350)) {
    lastTick = t;
    ground.update(focus.x, focus.z, Math.max(height, walk ? 60 : 0));
    tickCells(focus.x, focus.z, height); tickMarks(focus.x, focus.z); tickDetail(); tickStreet(t); tickInside();
    if (photo) updateCredits();
  }
  for (const r of trains) { const u = (t / 1000 * 12 / r.len) % 1; r.m.position.copy(r.path.getPointAt(u)); r.m.lookAt(r.m.position.clone().add(r.path.getTangentAt(u))); r.m.updateMatrixWorld(true); }
  for (const o of movers) if (o.parent?.visible) { if (o.userData.turn) { o.rotation.y += o.userData.turn * dt; o.updateMatrixWorld(true); } else { const r = o.userData.run, l = o.parent.userData.landmark; if (!r.len) { r.cum = [0]; for (let i = 1; i < r.path.length; i++) r.cum.push(r.cum[i - 1] + Math.hypot(r.path[i][0] - r.path[i - 1][0], r.path[i][1] - r.path[i - 1][1])); r.len = r.cum[r.cum.length - 1]; } const s = ((t / 1000 * r.v + r.off * r.len - r.gap) % r.len + r.len) % r.len; let i = 1; while (r.cum[i] < s) i++; const a = r.path[i - 1], b = r.path[i], k = (s - r.cum[i - 1]) / (r.cum[i] - r.cum[i - 1] || 1), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; o.position.set(x, hereAt(l.at[0] + x, l.at[1] + y) + .1, -y); o.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); o.updateMatrixWorld(true); } }
  for (const o of spinners) { o.rotation.z += o.userData.spin * dt; o.updateMatrixWorld(true); }
  if (photo) photo.update();
  post.size(innerWidth, innerHeight, R.getPixelRatio()); post.look.time.value = t % 1000; post.render(scene, cam, sun);
}

styleGround();
setTime(0);
updateCredits();
goTo(0);
R.setAnimationLoop(frame);
// ---------- hide everything but the picture ----------
function hideHud(on) { document.body.classList.toggle('clean', on); const b = $('hud'); b.textContent = on ? 'Show controls' : 'Hide controls'; b.setAttribute('aria-pressed', on); }
$('hud').onclick = e => { hideHud(!document.body.classList.contains('clean')); e.currentTarget.blur(); };
addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) hideHud(!document.body.classList.contains('clean')); });
window.openStl = {   // for debugging and automated checks
  scene, cam, controls, cells, LANDMARKS, places: placeList, menu, city, idle: () => idle && !baking() && !loading && !!city.far && LANDMARKS.every(l => l.group && !l.todo?.length || l.away > (walk ? 1500 : 5200) && l.height <= 90 || l.fp && !prints[l.fp]), goTo, setTime, renderer: R, frame,
  transit: () => transit, post, setWeather, weather, setLight, setTerrain, terrain, hereAt, traffic, driver, crash, ride, walker, walkTo(x, z, deg, pitch = 0) { enterWalk(x, z, deg * Math.PI / 180); walker.pitch = pitch; },
  look(tx, tz, x, y, z) { if (walk) exitWalk(); const g = hereAt(tx, -tz); controls.target.set(tx, g, tz); cam.position.set(x, g + y, z); controls.update(); },
};
