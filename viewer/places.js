// The place menu: a search box, a short list of highlights, and areas that open one at a time.
// Which area a place belongs to comes from its position (the nearest centre below), not from the `area` note in the landmark lists.
// The centres are rough points for sorting a menu. They are not neighborhood or city limits.
const AREAS = [
  ['Downtown and the riverfront', [0, 0], [-900, 250], [-1500, 1000], [400, 1300], [-700, -1000], [800, -600]],
  ['Midtown and Grand Center', [-3600, 900], [-4300, 750], [-2600, 600]],
  ['Central West End and The Grove', [-5900, 1500], [-6100, 200], [-5200, 0]],
  ['Forest Park and Dogtown', [-8300, 1000], [-8200, -300]],
  ['WashU and the Delmar Loop', [-10100, 2300], [-9900, 3200], [-9000, 3000]],
  ['Clayton and Richmond Heights', [-12700, 2500], [-12500, 1300], [-13800, 1000]],
  ['University City and Olivette', [-10800, 4300], [-12600, 4300], [-14600, 5200], [-14300, 3600], [-16200, 4600], [-15700, 5700]],
  ['Ladue, Frontenac and Creve Coeur', [-15800, 1800], [-17500, 2200], [-18700, 700], [-18000, 4900]],
  ['Brentwood and Maplewood', [-9800, -1100], [-11500, -700], [-13300, -700]],
  ['Soulard and the brewery', [-1800, -3300], [-900, -2100], [-1500, -1500]],
  ['Tower Grove and the Garden', [-6000, -1600], [-4600, -1500], [-3600, -1300], [-5200, -2700]],
  ['The Hill and southwest city', [-7600, -1500], [-9300, -3500], [-7300, -4500], [-11000, -4600]],
  ['South city and Carondelet', [-3300, -4900], [-5700, -5000], [-6300, -8000], [-6300, -10000], [-3000, -3600]],
  ['North city', [-2100, 2700], [-7000, 3400], [-700, 4500], [-3000, 4500], [-5600, 6300], [-2700, 8000], [-2700, 11500]],
];
const TOP = ['Gateway Arch', 'Busch Stadium', 'Union Station', 'City Museum', 'Old Courthouse', 'Enterprise Center', 'Energizer Park', 'Cathedral Basilica', 'City Foundry, 3730 Foundry Way', 'Anheuser-Busch Brew House', 'Chickasaw Drive', '518 White Rose Lane'];
// Names that only describe a building or give its address. They go behind a "more buildings" row.
const PLAIN = /\b(by|near|off|behind|beside)\b|\bside, |\b(warehouses?|garage|parking|works|workshops|sheds?|hall on|plant (on|at|off|near|with|behind|west))\b|^(\d+ |(office|commercial|brick|white|grey|beige|cream|tan|red|low|long|old|metal|shops?|apartments?|building|courtyard|residence hall|school building|row of)\b.*\b(at|on|by|avenue|street|boulevard|road|drive|lane|way)\b)/i;
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.,'’]/g, '').replace(/\bsaint\b/g, 'st').replace(/[-&/]/g, ' ').replace(/\s+/g, ' ').trim();

// list: [{ i, name, x, y, height, hood }]. go(i) flies to a place.
export function placeMenu(box, list, go) {
  const items = list.map(p => { let area = 0, D = 1e12; if (!p.hood) AREAS.forEach(([, ...c], k) => { for (const [x, y] of c) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < D) { D = d; area = k; } } }); const top = TOP.indexOf(p.name); return { i: p.i, name: p.name, area, top, hood: p.hood, key: flat(p.name), plain: top < 0 && !(p.height >= 45) && PLAIN.test(p.name) }; });
  // several buildings in one area can share a name: number them, so each can be told apart
  const seen = new Map(); for (const p of items) if (!p.hood) { const k = p.area + p.name; (seen.get(k) || seen.set(k, []).get(k)).push(p); } for (const s of seen.values()) if (s.length > 1) s.forEach((p, n) => { p.name += ` (${n + 1})`; });
  const sort = l => l.sort((a, b) => /^\d/.test(a.name) - /^\d/.test(b.name) || a.name.localeCompare(b.name, 'en', { numeric: true }));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const btn = el('button', 'place-btn'), now = el('span', '', 'Go to a place'), drop = el('div', 'place-drop'), find = el('input', 'place-find'), out = el('div', 'place-list');
  btn.append(now, el('i')); btn.setAttribute('aria-expanded', false); btn.setAttribute('aria-controls', 'place-drop'); btn.setAttribute('aria-label', 'Go to a place'); drop.id = 'place-drop'; drop.hidden = true;
  find.type = 'search'; find.placeholder = `Search ${items.length.toLocaleString('en')} places`; find.setAttribute('aria-label', 'Search places'); find.autocomplete = 'off'; find.spellcheck = false; drop.append(find, out); box.append(btn, drop);
  const show = on => { drop.hidden = !on; btn.setAttribute('aria-expanded', on); if (on) { drop.style.maxHeight = Math.max(200, innerHeight - btn.getBoundingClientRect().bottom - 44) + 'px'; find.value = ''; home(); out.scrollTop = 0; if (matchMedia('(pointer: fine)').matches) find.focus(); } };
  const pick = p => { now.textContent = p.name; show(false); document.activeElement?.blur(); go(p.i); };
  const row = (p, where) => { const b = el('button', 'place-row', p.name); if (where && !p.hood) b.append(el('small', '', AREAS[p.area][0])); b.onclick = () => pick(p); return b; };
  // A heading that opens and closes. Its rows are made when it is first opened.
  function fold(name, n, fill, cls = 'place-fold') { const w = el('div'), b = el('button', cls), body = el('div', 'place-body'); b.append(el('span', '', name), el('small', '', n)); b.setAttribute('aria-expanded', false); body.hidden = true; b.onclick = () => { const on = body.hidden; if (on && cls === 'place-fold') for (const o of out.querySelectorAll('.place-fold[aria-expanded="true"]')) o.click(); if (on && !body.children.length) fill(body); body.hidden = !on; b.setAttribute('aria-expanded', on); if (on) b.scrollIntoView({ block: 'nearest' }); if (on && cls === 'place-fold') out.scrollTop = w.offsetTop - out.offsetTop; }; w.append(b, body); return w; }
  function home() {
    out.replaceChildren(el('h2', '', 'Highlights')); const chips = el('div', 'place-chips'); for (const p of items.filter(p => p.top >= 0).sort((a, b) => a.top - b.top)) { const b = el('button', '', p.name.replace(/,.*/, '')); b.onclick = () => pick(p); chips.append(b); } out.append(chips);
    out.append(el('h2', '', 'Areas')); AREAS.forEach(([name], k) => { const all = sort(items.filter(p => !p.hood && p.area === k)), named = all.filter(p => !p.plain), rest = all.filter(p => p.plain); if (all.length) out.append(fold(name, all.length, body => { body.append(...named.map(p => row(p))); if (rest.length) body.append(fold('More buildings', rest.length, b => b.append(...rest.map(p => row(p))), 'place-more')); })); });
    out.append(el('h2', '', 'Fly over a neighborhood')); const hoods = el('div', 'place-chips'); for (const p of items.filter(p => p.hood)) { const b = el('button', '', p.name); b.onclick = () => pick(p); hoods.append(b); } out.append(hoods);
  }
  function search() {
    const w = flat(find.value).split(' ').filter(Boolean); if (!w.length) return home();
    const rank = p => (p.top >= 0 || p.hood ? 0 : p.plain ? 4 : 2) + (p.key.startsWith(w[0]) ? 0 : 1), hit = items.filter(p => { const k = ' ' + p.key; return w.every(q => k.includes(' ' + q)); }).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'en', { numeric: true }));
    out.replaceChildren(...hit.slice(0, 60).map(p => row(p, true))); out.scrollTop = 0; out.append(el('p', 'place-note', !hit.length ? 'No place with that name. Try part of the name or the street.' : hit.length > 60 ? `Showing 60 of ${hit.length}. Type more to narrow it down.` : ''));
  }
  btn.onclick = () => show(drop.hidden); find.oninput = search;
  box.addEventListener('keydown', e => {
    if (drop.hidden) return; e.stopPropagation(); if (e.key === 'Escape') { show(false); btn.focus(); return; }
    if (e.key === 'Enter' && e.target === find) { e.preventDefault(); if (find.value.trim()) out.querySelector('.place-row')?.click(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const f = [find, ...[...out.querySelectorAll('button')].filter(b => b.offsetParent)], n = f.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); f[Math.max(0, Math.min(f.length - 1, n))].focus();
  });
  addEventListener('pointerdown', e => { if (!drop.hidden && !box.contains(e.target)) show(false); }, true);
  return { items, missing: TOP.filter(n => !items.some(p => p.top === TOP.indexOf(n))) };
}
