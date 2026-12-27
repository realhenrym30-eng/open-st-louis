// How each tall building looks: material, window rhythm, base and top, drawn by hand while looking at Street View. Shapes and heights: tower-shapes.js. Builder: towers.js.
import { P } from './parts.js';
import { tower } from './towers.js';
const LS = 'limestone', RB = 'redbrick', CC = 'concrete', TC = 'terracotta', BF = 'buffbrick', BB = 'brownbrick', WH = 'white', DM = 'darkmetal', AL = 'aluminium', p = c => 'paint_' + c;
// Kinds of wall. hole: windows cut in a solid wall; strip: bands of glass; pier: upright lines running all the way up; curtain: all glass; slab: flats with balconies; garage: open decks.
const hole = (wall, o) => ({ wall, f: 3.5, s: 1.7, bay: 2.9, w: 1.5, out: 0, c: 1.6, ...o });
const strip = (wall, o) => ({ wall, f: 3.8, s: 1.8, bay: 9, w: 0, c: 1, out: .02, fin: 5, ...o });
const pier = (wall, sp, o) => ({ wall, sp, f: 3.7, s: 1.4, bay: 2.6, w: 1, out: .3, c: 1.8, ...o });
const curtain = (glass, o) => ({ wall: DM, sp: DM, glass, f: 3.8, s: .16, bay: 1.6, w: .09, out: .06, c: .2, deep: .12, ...o });
const slab = (wall, o) => ({ wall, f: 2.9, s: .9, bay: 3.4, w: .8, out: 0, c: 1, ...o });
const garage = (wall, o) => ({ wall, f: 3.1, s: 1.15, bay: 9, w: .7, out: .05, c: 1, glass: 'black', deep: .8, ...o });
const shops = (wall, h = 6, o) => [h, { wall, glass: 'shopglass', f: h, s: .5, bay: 5.4, w: .9, c: 1.3, out: .1, fin: 2, ...o }];
const arcade = (wall, h, o) => [h, { wall, f: h / 2, s: 1.1, bay: 5, w: 1.4, c: 1.8, out: .15, fin: 1, glass: 'shopglass', ...o }];
const PLAZA = c => ({ z: [[4.5, slab(WH, { glass: 'shopglass', f: 4.5 })], [null, { ...slab(WH, { sp: p(c), ends: 'blank', bal: [2, 2.8, 1.5, WH], f: 2.75 }) }]], mech: WH });   // the coloured slabs of Plaza Square

export const LOOK = {
  'one-us-bank-plaza': { z: [[7, { ...curtain('shopglass'), f: 7, bay: 4.5, w: .7 }], [null, curtain('darkglass', { sp: p('4a4f53'), s: 1.1, f: 3.84 })]], mech: DM, more(k, S, H) {   // steel braces on the two narrow slanted ends
    const r = S.tiers[0][1][0], L = r.map((a, i) => { const b = r[(i + 1) % r.length]; return [Math.hypot(b[0] - a[0], b[1] - a[1]), a, b]; }).filter(e => e[0] > 6 && e[0] < 24).sort((a, b) => b[0] - a[0]).slice(0, 2);
    for (const [l, a, b] of L) { const n = [(b[1] - a[1]) / l * .7, -(b[0] - a[0]) / l * .7], A = y => [a[0] + n[0], a[1] + n[1], y], B = y => [b[0] + n[0], b[1] + n[1], y], g = l * 1.05; for (const f of [A, B]) k.bar(AL, f(7), f(H + 5), .45, 6); for (let y = 7, i = 0; y + g < H + 5; y += g, i++) { k.bar(AL, i % 2 ? A(y) : B(y), i % 2 ? B(y + g) : A(y + g), .4, 6); k.bar(AL, A(y), B(y), .28, 6); } }
  } },
  'laclede-gas-building': { z: [arcade(CC, 15.3, { glass: 'darkglass' }), [null, pier(CC, DM, { bay: 3, w: .7, s: 1.2, f: 3.5, out: .45, c: 1.2 })]], mech: DM },
  'bank-of-america-plaza': { z: [[null, curtain('black', { glass: 'darkglass', f: 3.9, bay: 1.7 })]], mech: DM, parapet: .5 },
  '600-washington': { z: [[16, { ...hole('redgranite', { f: 5.3, bay: 7, w: 1.6, s: 1.2, fin: 3 }) }], [null, strip('redgranite', { f: 3.8, s: 1.5 })]], mech: 'redgranite' },
  'tower-at-opop': { z: [[13, curtain('glass', { wall: CC, f: 4.3, bay: 4.5, w: .3 })], [null, slab(WH, { glass: 'glass', f: 3.1, s: .5, bay: 4, w: .25, c: .5, bal: [2, 3.2, 1.5, AL] })]], mech: AL },
  '1010-market-street': { z: [[10.4, { wall: CC, f: 10.4, s: .2, bay: 9, w: 1.4, glass: 'darkglass', deep: 2.5 }], [null, { wall: p('d8dad4'), f: 3.7, s: 1.5, bay: 4.6, w: .55, glass: 'glass', out: .1, c: 1 }]], mech: CC },
  'mansion-house-center': { z: [[12.3, pier(LS, LS, { f: 4.1, bay: 3.2, w: .5, s: 1.1 })], [null, slab(p('4a443d'), { sp: p('3d3a36'), f: 2.85, bay: 2.6, w: .35, out: .25, bal: [3, 2.8, 1.5, CC] })]], mech: DM },
  'the-gentry-s-landing': { z: [[6, { wall: CC, f: 6, s: .3, bay: 6, w: .9, glass: 'shopglass', deep: 1.2 }], [null, slab(p('4a443d'), { sp: p('3d3a36'), f: 2.85, bay: 2.6, w: .35, out: .25, bal: [3, 2.8, 1.5, CC] })]], mech: DM },
  '500-broadway': { z: [[5, { wall: 'black', f: 5, s: .3, bay: 6, w: .7, glass: 'shopglass', deep: 1.2 }], [26, garage('black', { s: 1.4, bay: 6 })], [null, curtain('darkglass', { wall: 'black', sp: 'black', s: 1.2, f: 3.7 })]], mech: 'black' },
  'broadway-tower': { z: [[8.9, strip(CC, { f: 4.4, s: 1.6, fin: 2, bay: 5 })], [null, { wall: p('dfe2e2'), f: 3.6, s: 1.5, bay: 3.1, w: 1.1, out: .02, c: 1.2, glass: 'glass' }]], mech: AL },
  '10-south-broadway': { z: [[8.8, { wall: CC, f: 4.4, s: 1.1, bay: 6, w: .8, c: 1.4, glass: 'darkglass', deep: .8 }], [null, curtain('glass', { wall: p('55718a'), sp: p('55718a'), f: 3.6, bay: 1.7, w: .07 })]], parapet: .4 },
  'horseshoe-st-louis': { z: [[9.1, hole(RB, { f: 9, s: 5.2, bay: 9, w: 5, c: 3 })], [29.5, strip('creamstucco', { f: 6.5, s: 4.4, bay: 12, fin: 3 })], [null, slab(p('d5d3cb'), { f: 3, s: 1.2, bay: 3.8, w: 1.7, ends: 'blank' })]], mech: 'creamstucco', belt: [.8, .4, CC] },
  'hilton-st-louis-at-the-ballpark': { z: [[12.9, { wall: 'creamstucco', f: 6.4, s: 3, bay: 6, w: 1, glass: 'shopglass' }], [null, pier('creamstucco', p('8a8378'), { f: 3, s: .8, bay: 1.9, w: .75, out: .5, c: 2.4, ends: 'blank' })]], mech: 'creamstucco' },
  'park-pacific': { z: [shops(WH, 9.8, { f: 4.9, bay: 4.6, s: .8 }), [null, pier('whitebrick', p('b9b7ad'), { f: 3.6, s: 1.3, bay: 2.9, w: 1.15, out: .4 })]], cren: [2.9, 1.8, WH], mech: 'whitebrick', cornice: [.8, .3, WH] },
  'gateway-tower': { z: [[9.3, { wall: CC, f: 4.6, s: 1.2, bay: 6, w: 1, glass: 'darkglass', deep: 1.4 }], [null, { wall: p('d9d6cd'), f: 3.6, s: 1.7, bay: 30, w: 0, c: .6, so: .7, ends: 'blank' }]], mech: p('d9d6cd') },
  'courtyard-st-louis-downtown-convention-center': { z: [arcade(LS, 13), [null, hole('whitebrick', { f: 3, s: 1.4, bay: 2.9, w: 1.7 })]], top: [6, hole(TC, { f: 3, s: 1.2, bay: 2.9, w: 1.5 })], cornice: [1.2, .7, TC], mech: 'whitebrick', belt: [.6, .35, LS] },
  '200-north-broadway': { z: [[5.5, { wall: RB, f: 5.5, s: .4, bay: 7, w: 1.3, glass: 'shopglass', c: 2.4, out: .2, deep: 1 }], [21, garage(RB, { sp: DM, s: 2.4, bay: 7, w: 1.3, c: 2.4, out: .2 })], [null, strip(RB, { f: 3.6, s: 1.9, c: 2.4, bay: 5, fin: 3 })]], mech: RB },
  'millennium-center': { z: [shops('black', 7), [null, pier(p('2e3238'), p('2a2d31'), { f: 3.6, s: 1.1, bay: 1.7, w: .4, out: .5, c: .6 })]], top: [4, strip(AL, { f: 4, s: 2 })], mech: DM },
  'hyatt-regency-st-louis-at-the-arch': { z: [arcade(LS, 12, { bay: 6, w: 2.6 }), [null, hole(p('b79c86'), { f: 3.1, s: 1.5, bay: 3.2, w: 1.7 })]], mech: p('b79c86'), belt: [.7, .3, LS] },
  'netrality-data-centers': { z: [shops(DM, 7), [null, pier(BB, p('5a544c'), { f: 3.9, s: 1.9, bay: 3, w: 1.7, out: .25, c: 2.6, ends: 'blank' })]], mech: BB },
  'pointe-400': { z: [[6.9, { wall: 'sandstone', f: 6.9, s: 2, bay: 9, w: 1.4, glass: 'darkglass', deep: 1.5 }], [null, { wall: 'sandstone', f: 3.2, s: 1.2, bay: 5.2, w: 1.5, out: .5, c: 1.6, glass: 'darkglass' }]], top: [9.5, strip('sandstone', { grow: 1.5, f: 4.7, s: 3, fin: 2 })], mech: 'sandstone' },
  '801-chestnut-street': { z: [[10, { wall: LS, f: 5, s: 1.4, bay: 8, w: 1.4, glass: 'darkglass', deep: 1.2 }], [null, strip(LS, { f: 4.3, s: 2.3, bay: 7, w: .9, fin: 2 })]], mech: LS },
  'one-financial-plaza': { z: [shops('redgranite', 8, { f: 4 }), [null, hole('redgranite', { f: 3.9, s: 1.5, bay: 3.4, w: 1.3, glass: 'darkglass' })]], mech: 'redgranite', cornice: [.8, .4, 'redgranite'] },
  'marquette-building': { z: [arcade(LS, 14.1), [null, hole(p('d5cfc0'), { f: 3.5, s: 1.6, bay: 2.8, w: 1.5 })]], top: [8, hole(LS, { f: 4, s: 1.4, bay: 2.8, w: 1.2 })], cornice: [1.6, 1.1, LS], belt: [.8, .5, LS], mech: LS },
  'webster-university-gateway-campus': { z: [arcade(TC, 9, { bay: 5.4 }), [null, pier(p('b09a7c'), TC, { f: 3.5, s: 1.3, bay: 2.5, w: 1.1, out: .3 })]], top: [7, pier(TC, TC, { f: 3.5, s: 1, bay: 2.5, w: 1 })], cornice: [1.3, .7, TC], cren: [5, 1, TC], mech: BF, belt: [.8, .4, TC] },
  'the-syndicate': { z: [[12, { wall: LS, f: 4, s: .9, bay: 6, w: .8, glass: 'darkglass', out: .1, fin: 2 }], [null, hole('whitebrick', { f: 3.6, s: 1.7, bay: 3, w: 1.6 })]], top: [7.5, hole(TC, { f: 3.7, s: 1.5, bay: 3, w: 1.3 })], cornice: [1.4, .9, TC], belt: [.8, .5, LS], mech: 'whitebrick' },
  '701-market': { z: [[13, { wall: 'redgranite', f: 4.3, s: 1, bay: 6, w: 1.3, out: .2, glass: 'darkglass', deep: 1.2 }], [null, strip(p('a88f83'), { f: 3.8, s: 1.3, glass: 'glass', c: .4 })]], mech: p('a88f83') },
  'paul-brown-loft-apartments': { z: [arcade(TC, 12.1, { bay: 5.6 }), [null, pier(BF, p('a48f6d'), { f: 3.6, s: 1.5, bay: 2.8, w: 1.2, out: .2 })]], cornice: [1.2, .7, TC], belt: [.9, .4, TC], mech: BF },
  'nestl-purina-headquarters': { z: [[5.2, { wall: CC, f: 5.2, s: .5, bay: 7, w: 1, glass: 'darkglass', deep: 1.6 }], [null, { wall: p('b3a08e'), f: 3.9, s: 1.7, bay: 6.5, w: .7, c: 1.5, out: .3, so: .3, ends: 'blank' }]], mech: p('b3a08e') },
  deloitte: { z: [[13, { wall: p('4a5a58'), f: 6.5, s: .7, bay: 6.4, w: .9, out: .3, glass: 'glass', deep: 1.4 }], [null, curtain('glass', { wall: p('54707a'), sp: p('6f8d94'), f: 4.2, s: .5, bay: 2.2, w: .07 })]], mech: AL },
  'gallery-1014': { z: [shops(LS, 7), [null, hole(p('6f4a3c'), { wall: 'brownbrick', f: 4.2, s: 2, bay: 4, w: 2.3 })]], cornice: [.8, .3, LS], mech: BB },
  '1015-locust-building': { z: [[5, { wall: 'black', f: 5, s: .5, bay: 6, w: 1, glass: 'shopglass' }], [null, pier(AL, p('5f6a72'), { f: 3.8, s: 1.3, bay: 1.5, w: .14, out: .5, c: .4 })]], mech: DM },
  'terra-cotta-lofts': { z: [[11, pier(WH, WH, { f: 5.4, s: 1, bay: 4.4, w: .9, fin: 2 })], [null, pier(p('e4e0d4'), WH, { f: 3.9, s: 1.2, bay: 2.3, w: .8, out: .3 })]], cornice: [1.3, .9, WH], belt: [.8, .6, WH], mech: 'whitebrick' },
  'magnolia-hotel-st-louis': { z: [arcade(LS, 11), [null, hole(BB, { f: 2.9, s: 1.4, bay: 2.8, w: 1.7 })]], top: [6, hole(BB, { f: 3, s: 1.3, bay: 2.8, w: 1.5 })], cornice: [1, .6, LS], belt: [.8, .4, LS], mech: BB },
  'frisco-building': { z: [arcade('sandstone', 9.5), [null, pier(BF, BF, { f: 3.7, s: 1.6, bay: 3, w: 1.3, out: .2 })]], cornice: [1.4, .9, TC], belt: [.8, .5, 'sandstone'], mech: BF },
  '10th-street-lofts': { z: [shops(RB, 6), [null, pier(RB, RB, { f: 3.6, s: 1.5, bay: 3.8, w: 1.3, out: .25, fin: 1 })]], cornice: [.9, .4, RB], mech: RB },
  'jefferson-arms': { z: [arcade(LS, 8.9, { bay: 6, w: 2.4 }), [null, hole(p('a8957a'), { wall: 'greybrownbrick', f: 3.1, s: 1.5, bay: 3, w: 1.7 })]], top: [5, hole(LS, { f: 2.6, s: 1, bay: 3, w: 1.6 })], cornice: [1.3, .9, 'greenmetal'], belt: [.8, .4, LS], mech: 'greybrownbrick' },
  'the-laurel-apartments': { z: [[9, pier('redgranite', 'redgranite', { f: 4.5, s: .9, bay: 6.4, w: 1.2, fin: 2, glass: 'shopglass' })], [null, pier(LS, RB, { f: 4.2, s: 1.2, bay: 6.4, w: 1.1, out: .4, fin: 2 })]], cornice: [1.3, .9, LS], belt: [.8, .6, LS], mech: RB },
  'fashion-square-building': { z: [arcade(TC, 13, { bay: 6, w: 1.2 }), [null, pier(p('cfc4ab'), 'brownbrick', { f: 3.6, s: 1.2, bay: 3, w: .9, out: .3 })]], cren: [6, 1.4, TC], cornice: [.9, .4, TC], belt: [.7, .4, TC], mech: BF },
  'louderman-building': { z: [arcade(LS, 10.4), [null, hole('whitebrick', { f: 3.6, s: 1.7, bay: 3, w: 1.5 })]], cornice: [1.1, .5, LS], mech: 'whitebrick', belt: [.6, .3, LS] },
  'hampton-inn-at-the-arch': { z: [[17.2, { wall: RB, sp: LS, f: 4.3, s: 1.5, bay: 7, w: 1.8, c: 2, out: .3, glass: 'black', deep: .8 }], [null, hole(RB, { f: 2.9, s: 1.4, bay: 3.2, w: 1.7, ends: 'blank' })]], top: [7, strip(LS, { f: 3.5, s: 1.7, bay: 4, w: 1 })], cornice: [1, .6, LS], belt: [1.2, .3, LS], mech: LS },
  'railton-apartments': { z: [[6.3, { wall: LS, f: 6.3, s: 1.6, bay: 5, w: 1.3, glass: 'shopglass', fin: 3 }], [null, hole(RB, { f: 3, s: 1.5, bay: 2.8, w: 1.7 })]], mech: RB, belt: [.6, .25, LS], cornice: [.5, .2, LS] },
  'st-louis-university-scott-hall': { z: [[5.5, { wall: DM, f: 5.5, s: .5, bay: 6, w: .6, glass: 'shopglass' }], [40.1, pier(p('cdb99c'), p('3d4246'), { f: 3.5, s: 1.3, bay: 3.4, w: 1.7, out: .5 })], [null, curtain('glass', { f: 4, wall: AL, sp: AL, bay: 2 })]], mech: AL },
  'hotel-indigo-st-louis-downtown': { z: [[4.6, { wall: 'black', f: 4.6, s: .6, bay: 4, w: .6, glass: 'shopglass' }], [9, hole(LS, { f: 4.2, s: 1.4, bay: 3, w: 1.2 })], [null, hole(p('6d4038'), { wall: 'redbrick', f: 3.3, s: 1.5, bay: 2.7, w: 1.4 })]], cornice: [.9, .4, BB], belt: [.7, .5, LS], mech: RB },
  'level-on-locust': { z: [[8, pier(RB, RB, { f: 4, bay: 4, w: 1, glass: 'shopglass' })], [null, hole(BF, { f: 3.3, s: 1.6, bay: 2.9, w: 1.5 })]], cornice: [1.3, .9, TC], mech: BF, belt: [.6, .3, LS] },
  'storyboard-on-pine': { z: [[5, { wall: CC, f: 5, s: 1, bay: 5, w: 1.2, glass: 'shopglass' }], [null, hole(RB, { f: 2.75, s: 1.4, bay: 3.1, w: 1.5 })]], mech: RB, parapet: 1.2 },
  'blu-condominiums': { z: [[null, slab(WH, { sp: 'greybrownbrick', wall: 'greybrownbrick', ends: 'blank', bal: [2, 2.8, 1.5, WH], f: 2.75 })]], mech: 'greybrownbrick' },
  '1600-pine-street': PLAZA('7f9fc0'), '111-north-15th-street': PLAZA('8fae5a'), '1500-olive-street': PLAZA('8f86b4'), '110-north-17th-street': PLAZA('c08a94'),
  'city-parc-pine': { z: [[null, slab(p('b5a28b'), { sp: p('cdb27c'), ends: 'blank', bal: [2, 2.8, 1.5, p('d0bd94')], f: 2.75 })]], mech: p('b5a28b') },
  'one-cardinal-way': { z: [[27, { wall: p('4d4f52'), f: 3.4, s: 2, bay: 7, w: 1.2, c: 1.6, glass: 'black', deep: .5 }], [null, curtain('glass', { wall: p('4b6480'), sp: p('6f87a0'), f: 3.2, s: .4, bay: 1.7, bal: [6, 3.4, 1.5, DM] })]], mech: AL },
};
export const TOWER = Object.fromEntries(Object.entries(LOOK).map(([id, look]) => [id, tower(id, look)]));
