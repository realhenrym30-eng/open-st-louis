// Default models for the ten most common kinds of places: churches, schools, petrol stations, car repair and parts, fast food, supermarkets, banks,
// fire stations, coffee shops and pharmacies. scripts/defaults.py finds them and says which way they face; outline and height stay the measured ones.
// Everything else is illustrative: one look per kind, in the usual colours of a chain, with plain lettering of our own instead of its logo.
// They are built together with their map cell (main.js) and merged into one mesh per material.
import { Kit, P, mass, sign, ccw } from './parts.js';
import { fronts, mansard } from './clayton.js';
import { shop, mod, gas as canopy } from './olive.js';
const LS = 'limestone', WH = 'white', RB = 'redbrick', W2 = { mull: 2, bars: 2, frame: WH, t: .1 };
const pt = c => 'paint_' + c;
// brand: [name on the sign, wall, main colour, second colour or roof]
const FUEL = {
  phillips66: ['PHILLIPS 66', WH, 'b0342c', '2b2d30'], quiktrip: ['QT', 'brownbrick', 'a83232', 'a83232'], circlek: ['CIRCLE K', WH, 'c04a2c', 'c04a2c'], bp: ['bp', WH, '3f8f4a', 'd8c23a'], seven: ['7-ELEVEN', WH, '3f7f52', 'cf7a34'], mobil: ['Mobil', WH, '2f4f9a', 'b0342c'],
  loves: ["Love's", WH, 'd9b13a', 'b0342c'], shell: ['SHELL', 'cream', 'd9b13a', 'b0342c'], conoco: ['CONOCO', WH, 'b0342c', 'b0342c'], zx: ['ZX', WH, '3f6fa8', '3f6fa8'], gasmart: ['GAS MART', WH, '2f5f8f', 'b0342c'], motomart: ['MotoMart', WH, 'b0342c', '2f4f8a'], shop: ['FOOD MART', RB, '4a4d52', '4a4d52'], other: ['FOOD MART', WH, '4b7fa0', '4b7fa0'],
};
// brand: [sign, kind of building, wall, accent, options]
const FOOD = {
  mcdonalds: ["McDonald's", 'mod', pt('7d7a74'), pt('c9a42f')], tacobell: ['TACO BELL', 'mod', 'creamstucco', pt('5f3f7f')], burgerking: ['BURGER KING', 'mod', 'brownbrick', pt('b0522c')], jack: ['Jack in the Box', 'mod', 'creamstucco', pt('a83232')], whitecastle: ['WHITE CASTLE', 'shop', WH, pt('3f5f9a'), { cren: 1, tower: 1, fas: pt('d9dcde'), fg: '#2f4a86' }],
  wendys: ["Wendy's", 'mod', RB, pt('a83232')], chickfila: ['Chick-fil-A', 'mod', 'whitebrick', pt('b0342c'), { base: 'fieldstone' }], sonic: ['SONIC', 'shop', 'creamstucco', pt('3f6fa8'), { fas: pt('3f6fa8'), canopy: 1 }], arbys: ["Arby's", 'mod', 'brownbrick', pt('a83232')], hardees: ["Hardee's", 'mod', RB, pt('c9912f')], popeyes: ['POPEYES', 'mod', 'creamstucco', pt('c96a2c')],
  kfc: ['KFC', 'mod', WH, pt('a83232')], churchs: ["Church's", 'mod', 'creamstucco', pt('8f3a5a')], rallys: ["Rally's", 'shop', WH, pt('a83232'), { fas: pt('a83232'), canopy: 1 }], culvers: ["Culver's", 'shop', 'fieldstone', pt('3f5f9a'), { mans: 1 }], canes: ["Raising Cane's", 'mod', RB, pt('a83232')], steaknshake: ["Steak 'n Shake", 'shop', WH, 'black', { fas: 'black', awn: 'awn_a83232' }],
  lions: ["Lion's Choice", 'mod', RB, pt('a83232')], panda: ['PANDA EXPRESS', 'mod', 'fieldstone', pt('a83232')], chipotle: ['CHIPOTLE', 'mod', 'brownbrick', pt('6a3a2a')], imos: ["Imo's Pizza", 'shop', RB, pt('a83232'), { fas: WH, fg: '#a83232' }], dominos: ["Domino's", 'shop', RB, pt('2f5f9a'), { fas: pt('2f5f9a') }], pizzahut: ['Pizza Hut', 'shop', RB, 'redtile', { hip: 1 }],
  papajohns: ["Papa John's", 'shop', RB, pt('3f6f4a'), { fas: pt('3f6f4a') }], subway: ['SUBWAY', 'shop', 'buffbrick', pt('3f7f4a'), { fas: pt('3f7f4a'), fg: '#e8d25a' }], jimmyjohns: ["Jimmy John's", 'shop', RB, 'black', { fas: 'black' }], panera: ['Bread Co.', 'mod', 'buffbrick', pt('5f6f3f')],
};
const COFFEE = { starbucks: ['STARBUCKS', 'mod', 'brownbrick', pt('2f5f4a')], dunkin: ["DUNKIN'", 'mod', 'creamstucco', pt('c9682f')], sevenbrew: ['7 BREW', 'mod', pt('8f959a'), pt('2f4f9a')], scooters: ["Scooter's", 'shop', WH, pt('a83232'), { fas: pt('a83232') }], other: ['COFFEE', 'shop', 'brownbrick', pt('4a3a30'), { awn: 'awn_4a3a30' }] };
const PHARMACY = { walgreens: ['Walgreens', 'mod', 'buffbrick', pt('a83232')], cvs: ['CVS pharmacy', 'mod', RB, pt('a83232')], other: ['PHARMACY', 'mod', RB, pt('2f5f8f')] };
const MARKET = { schnucks: ['Schnucks', RB, pt('a83232')], aldi: ['ALDI', 'brownbrick', pt('2f4f8a')], savealot: ['SAVE A LOT', 'creamstucco', pt('a83232')], dierbergs: ['Dierbergs', 'buffbrick', pt('3f5f4a')], other: ['SUPERMARKET', 'buffbrick', pt('3f6f4a')] };
const BANK = { boa: ['BANK OF AMERICA', '2f4a86'], us: ['U.S. Bank', '2f3f8a'], pnc: ['PNC BANK', 'c9762f'], regions: ['REGIONS', '4a7f3a'], simmons: ['SIMMONS BANK', '7a2f3a'], commerce: ['Commerce Bank', '3f6a4a'], other: ['BANK', '3f4a5a'] };
const AUTO = { autozone: ['AutoZone', pt('8a8d8f'), pt('c9572f')], oreilly: ["O'Reilly AUTO PARTS", 'buffbrick', pt('3f7f4a')], jiffy: ['jiffy lube', WH, pt('a83232'), 3], firestone: ['Firestone', 'buffbrick', pt('a83232'), 5], dobbs: ['DOBBS', WH, pt('a83232'), 5], midas: ['MIDAS', 'buffbrick', pt('c9a42f'), 4], meineke: ['meineke', WH, pt('2b2d30'), 4], napa: ['NAPA AUTO PARTS', 'buffbrick', pt('2f4f8a')], other: ['AUTO SERVICE', RB, pt('4b6f96'), 3] };

const ext = r => { const u = r.map(p => p[0]), v = r.map(p => p[1]); return [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)]; };
const area = r => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
// The longest side that looks at the street (see olive.js).
const main = (k, r, fn) => { const [a, b] = ext(r), o = { min: Math.min(4, (b - a) * .3), turn: 40 }; let best = null; fronts(k, r, (s, L, i) => { if (!best || L > best[1]) best = [i, L]; }, o); if (best) fronts(k, r, (s, L, i) => { if (i === best[0]) fn(s, L); }, o); };
const store = (q, r, h) => { const [name, how, wall, acc, o = {}] = q, H = Math.max(4.6, Math.min(h, 7)); return (how === 'mod' ? mod : shop)(wall, acc, { h: H, name, ...o })({ outer: r }); };

export const KINDS = {
  gas(r, h, b) {
    const [name, wall, c1, c2] = FUEL[b] || FUEL.other, H = Math.max(4.2, Math.min(h, 6)), k = shop(wall, pt(c1), { h: H, fas: pt(c1), name })({ outer: r });
    if (c2 !== c1) fronts(k, r, (s, L) => s.box(pt(c2), 0, -.16, H - 1.25, H - 1.05, L, .3), { min: 3.5, turn: 40 }); return k;
  },
  canopy: (r, h, b) => canopy(WH, pt((FUEL[b] || FUEL.other)[2]))({ outer: r }),
  food: (r, h, b) => store(FOOD[b], r, h), coffee: (r, h, b) => store(COFFEE[b] || COFFEE.other, r, h), pharmacy: (r, h, b) => store(PHARMACY[b] || PHARMACY.other, r, h),
  market(r, h, b) { const [name, wall, acc] = MARKET[b] || MARKET.other; return (area(r) > 700 ? mod : shop)(wall, acc, { h: Math.max(5, Math.min(h, 9)), fas: acc, name })({ outer: r }); },
  bank(r, h, b, seed) {
    const [name, c] = BANK[b] || BANK.other, H = Math.max(4.4, h), k = new Kit(), n = H > 7.5 ? 2 : 1;
    mass(k, r, 0, H - .5, { wall: seed % 2 ? 'buffbrick' : RB, trim: LS, base: [.6, LS, .1], cornice: [.6, .3, LS], parapet: .5, rows: Array.from({ length: n }, (_, i) => [1 + i * 3.6, 2, 1.5, W2]), bay: 3.6 });
    main(k, r, (s, L) => { const w = Math.min(L * .6, 8); s.box(LS, 0, -1, H - 1.4, H + .1, w, 2.2); for (let i = 0; i < 4; i++) s.column(LS, -w / 2 + .5 + (w - 1) * i / 3, -1.7, 0, H - 1.4, .24); s.window(0, -.05, .05, 2.2, 2.6, -90, { glass: 'shopglass', frame: 'darkmetal', mull: 2 }); sign(s, name, 0, -2.16, H - 1.15, w * .9, .8, -90, { bg: '#' + c, glow: .3 }); }); return k;
  },
  auto(r, h, b) { const [name, wall, acc, d] = AUTO[b] || AUTO.other, H = Math.max(4.2, Math.min(h, 7)); return (d ? shop(wall, acc, { h: H, fas: acc, d, name }) : mod(wall, acc, { h: H, name }))({ outer: r }); },
  fire(r, h, b, seed) {
    const H = Math.max(5, h), k = new Kit(), up = H > 6.8;
    mass(k, r, 0, H - .6, { wall: RB, trim: LS, base: [.7, LS, .1], cornice: [.5, .25, LS], belts: up ? [[4.5, .3, .12]] : [], parapet: .6, rows: up ? [[5.1, Math.min(1.7, H - 6.2), 1.1, W2]] : [], bay: 3.2 });
    main(k, r, (s, L) => { const n = Math.max(1, Math.min(4, Math.floor(L / 5.4))), g = Math.min(5.4, L / n); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * g; s.window(x, -.05, .05, Math.min(3.8, g * .78), 3.7, -90, { glass: 'red', frame: LS, t: .3, mull: 2, bars: 5 }); } sign(s, 'FIRE STATION', 0, -.14, up ? 4.1 : H - 1.1, Math.min(L * .7, 6), .6, -90, { fg: '#4d463a', bg: '#d8d0bd', glow: .1 }); s.bar(WH, [L / 2 - .5, -1.6, 0], [L / 2 - .5, -1.6, H + 3], .06); }); return k;
  },
  school(r, h, b, seed) {
    const H = Math.max(4.2, h), n = Math.max(1, Math.min(5, Math.round(H / 4.1))), f = (H - .8) / n, old = n > 1, k = new Kit(), wall = [RB, 'brownbrick', RB, 'buffbrick'][seed % 4];
    mass(k, r, 0, H - .8, { wall, trim: LS, base: [old ? 1.1 : .5, LS, .12], cornice: old ? [.7, .4, LS] : null, belts: old ? [[f, .3, .12]] : [], parapet: .8, rows: Array.from({ length: n }, (_, i) => [i * f + 1.2, Math.min(2.3, f - 1.7), 2.6, { mull: 3, bars: 2, frame: WH, t: .1 }]), bay: 3.9 });
    main(k, r, (s, L) => { const w = Math.min(L * .5, 7); if (old) { s.box(wall, 0, -.5, 0, H + .6, w, 1.4); s.box(LS, 0, -.5, H + .6, H + 1, w + .4, 1.7); s.window(0, -1.24, .4, 3.4, 3.4, -90, { arch: true, glass: 'wood', frame: LS, t: .4, mull: 2 }); for (let i = 1; i < n; i++) s.window(0, -1.24, i * f + 1.1, w * .6, Math.min(2.4, f - 1.6), -90, { frame: LS, t: .16, mull: 4, bars: 2 }); for (let i = 0; i < 3; i++) s.box(LS, 0, -1.6 - i * .35, 0, .4 - i * .13, w * .8, .8); } else { s.box(LS, 0, -1.2, 2.8, 3.1, w, 2.6); s.window(0, -.05, .05, w * .7, 2.5, -90, { glass: 'shopglass', frame: 'darkmetal', mull: 4 }); } s.bar(WH, [w / 2 + 2.5, -3, 0], [w / 2 + 2.5, -3, 9], .07); }); return k;
  },
  church(r, h, b, seed, eave) {
    const [a, d, c, e] = ext(r), W = d - a, D = e - c, k = new Kit(), wall = [RB, LS, RB, 'brownbrick', 'fieldstone', RB][seed % 6], roof = ['slate', 'slate', 'brownshake', 'redclay'][(seed >> 3) % 4], rect = area(r) > .9 * W * D, long = D >= W * .8;
    const span = long ? W : D, E = Math.max(3.4, Math.min(eave || h * .6, h * .75, 13)), T = Math.min(Math.max(h, E + 1.8), E + span * .62), tower = h > T + 3;
    mass(k, r, 0, E, { wall, trim: LS, base: [.7, LS, .1], parapet: 0, rows: [[Math.min(1.6, E * .3), E * .5, Math.min(1.4, E * .2), { arch: true, frame: LS, t: .14, bars: 4 }]], bay: 4 });
    if (rect) k.gable(roof, wall, a, d, c, e, E, T, long ? 'v' : 'u', .35); else mansard(k, r, roof, E, Math.min(T, E + 2.4), .4, Math.min(2.4, span * .14));
    main(k, r, (s, L) => {
      const w = rect && long ? L : Math.min(L * .8, 12), t = rect && long ? T : Math.min(E + w * .55, Math.max(T, E + 1.8)); if (!(rect && long)) s.gable(roof, wall, -w / 2, w / 2, -.4, rect ? D * .5 : 10, E, t, 'v', .3), s.box(wall, 0, .3, 0, E, w, 1.4);
      const y = rect && long ? -.05 : -.46; s.window(0, y, .05, Math.min(2.2, w * .3), Math.min(3.2, E * .7), -90, { arch: true, glass: 'red', frame: LS, t: .3, mull: 2 });
      if (t - E > 2.6) s.window(0, y, E * .92, Math.min(2.6, w * .28), Math.min(2.6, (t - E) * .55), -90, { round: true, frame: LS, t: .22, mull: 2, bars: 2 });
      const g = Math.max(2.4, Math.min(4.6, W * .24)), top = Math.max(t + .8, h - g * 1.5);
      if (tower) { const x = L / 2 - g / 2 + .1, v = g / 2 - .5; s.box(wall, x, v, 0, top, g, g); s.box(LS, x, v, top, top + .4, g + .4, g + .4); s.window(x, v - g / 2 - .03, top - 3, g * .5, 2.4, -90, { arch: true, glass: 'black', frame: LS, t: .18, bars: 5 }); s.frustum(roof === 'redclay' ? 'copper' : roof, x, v, top + .4, Math.max(top + 1.6, h), [g + .2, g + .2], [.1, .1]); }
      else { s.box(LS, 0, 0, t - .2, t + 1.2, .16, .16); s.box(LS, 0, 0, t + .6, t + .76, .7, .16); }
    }); return k;
  },
};

// list: [{ q: [kind, brand, x, y, deg], ring (map metres), h, eave, stand, low, id }]. Returns meshes for one cell, placed around (cx, cy).
export async function defaultModels(list, cx, cy, rest) {
  const all = new Kit(), stands = new Map(), extra = [];
  for (const l of list) {
    await rest(); const [kind, brand, x, y, deg] = l.q, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = [x - cx, y - cy], R = ccw(l.ring.map(([p, q]) => [(p - x) * c + (q - y) * s, -(p - x) * s + (q - y) * c])), seed = Math.abs(Math.round(x * 7 + y * 13));
    let k; try { k = KINDS[kind](R, l.h, brand, seed, l.eave); } catch (e) { console.warn('default model skipped', kind, brand, e); continue; }
    if (l.stand - l.low > .05 && kind !== 'canopy') k.prism('concrete', R, l.low - l.stand - .4, .02, {});
    stands.set(at.map(v => Math.fround(v).toFixed(2)).join(), l.stand); all.at(...at, () => all.place(k, ...at, 0, deg));
    if (k.extra.length) { const g = k.extra; k.extra = []; for (const o of g) { const u = o.position.x, v = -o.position.z; o.position.copy(P(at[0] + u * c - v * s, at[1] + u * s + v * c, o.position.y)); o.rotation.y += a; o.userData.rise = l.stand; extra.push(o); } }
  }
  await rest(); const g = all.build();
  for (const m of g.children) { const n = m.geometry.userData.anchor, F = m.geometry.userData.lift = new Float32Array(n.length / 2); for (let i = 0; i < F.length; i++) F[i] = stands.get(Math.fround(n[i * 2]).toFixed(2) + ',' + Math.fround(n[i * 2 + 1]).toFixed(2)) ?? 0; }
  return { meshes: g.children.slice(), signs: extra };
}
