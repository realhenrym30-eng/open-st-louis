"""Find everything that stands on a road, take out the shapes that are not buildings, and note where streets run through real ones.

  python scripts/clear_roads.py --check   # only counts and lists
  python scripts/clear_roads.py           # rewrites data/derived/footprints (lidar-found shapes only), footprints-removed.json and passages.json

Standard library only. A road takes its lane width (the same rule as viewer/roads.js). Shapes that the lidar step found by itself
("found": "lidar") and that cover part of a public road are ramps, decks, trucks or trees, so they go. Mapped OpenStreetMap buildings are
never taken out: the pieces of road that cross them go to data/derived/passages.json, and the viewer leaves a gate in their walls there."""
import json, math, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from roadwidth import road_width

ROOT = Path(__file__).resolve().parent.parent
KX, KY = 111320 * math.cos(math.radians(38.627)), 110950
WIDTH = {"motorway": 12, "trunk": 12, "primary": 13, "secondary": 11, "tertiary": 10, "residential": 8, "unclassified": 7, "living_street": 6, "service": 4.5,
         "motorway_link": 6.5, "trunk_link": 6.5, "primary_link": 6, "secondary_link": 6, "tertiary_link": 6}
G = 24


def xy(q): la, lo = (q if isinstance(q, list) else (q["lat"], q["lon"])); return ((lo + 90.191) * KX, (la - 38.627) * KY)


def width(t):
    k = t["highway"]
    try: n = int(t.get("lanes", "0").split(";")[0])
    except ValueError: n = 0
    return road_width(t, max(n * 3.35, 5.5) if n > 0 and WIDTH[k] > 5 else WIDTH[k])


def inside(x, y, r):
    c = False
    for (ax, ay), (bx, by) in zip(r, r[-1:] + r[:-1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: c = not c
    return c


is_building = lambda t: t.get("building", "no") != "no" or t.get("building:part", "no") != "no"


def outer_rings(e):
    """Outer rings of a mapped multipolygon, put together from their pieces in the same order as ringsOf in viewer/geometry.js."""
    open_, done = [[xy(q) for q in m["geometry"]] for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")], []
    same = lambda a, b: math.dist(a, b) < .05
    while open_:
        r = open_.pop(0)
        while not same(r[0], r[-1]):
            k = next((k for k, q in enumerate(open_) if any(same(r[-1], p) for p in (q[0], q[-1]))), None)
            if k is None: break
            q = open_.pop(k); r += q[1:] if same(r[-1], q[0]) else q[-2::-1]
        if len(r) > 3 and same(r[0], r[-1]): done.append(r)
    return done


def one(name):
    """Overlaps in one cell: (key, found, tags, area, square metres on public roads, on driveways, road ids, on raised roads)."""
    i, j = map(int, name.split("_")); grid, seen, builds = {}, set(), []
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            f = ROOT / f"data/tiles/{i + di}_{j + dj}.json"
            if not f.exists(): continue
            for e in json.loads(f.read_text(encoding="utf8")).get("elements", []):
                t = e.get("tags") or {}
                if e["type"] == "relation" and di == dj == 0 and is_building(t):
                    for n, r in enumerate(outer_rings(e)): builds.append((f"r{e['id']}.{n}", False, t, r))
                if e["type"] != "way" or e["id"] in seen or not e.get("geometry"): continue
                if t.get("highway") in WIDTH and t.get("area") != "yes" and t.get("tunnel") in (None, "no", "building_passage"):
                    seen.add(e["id"]); p = [xy(q) for q in e["geometry"]]; h = width(t) / 2; up = t.get("bridge") not in (None, "no")
                    for a, b in zip(p, p[1:]):
                        for gx in range(int((min(a[0], b[0]) - h) // G), int((max(a[0], b[0]) + h) // G) + 1):
                            for gy in range(int((min(a[1], b[1]) - h) // G), int((max(a[1], b[1]) + h) // G) + 1): grid.setdefault((gx, gy), []).append((*a, *b, h, t["highway"] == "service", e["id"], up))
                elif di == dj == 0 and is_building(t): seen.add(e["id"]); builds.append((f"w{e['id']}", False, t, [xy(q) for q in e["geometry"]]))
    f = ROOT / f"data/derived/footprints/{name}.json"
    if f.exists():
        for e in json.loads(f.read_text(encoding="utf8"))["elements"]:
            if e.get("geometry"): builds.append((f"w{e['id']}", e.get("tags", {}).get("found") == "lidar", e.get("tags", {}), [xy(q) for q in e["geometry"]]))
    out = []
    for key, found, t, r in builds:
        x0, x1, y0, y1 = min(p[0] for p in r), max(p[0] for p in r), min(p[1] for p in r), max(p[1] for p in r)
        if not any((gx, gy) in grid for gx in range(int(x0 // G), int(x1 // G) + 1) for gy in range(int(y0 // G), int(y1 // G) + 1)): continue
        s = max(1, min(3, math.sqrt((x1 - x0) * (y1 - y0)) / 40)); n = pub = drv = high = 0; ids = set(); segs = set(); y = y0 + s / 2
        while y < y1:
            x = x0 + s / 2
            while x < x1:
                if inside(x, y, r):
                    n += 1; hit = 0
                    for ax, ay, bx, by, h, svc, rid, up in grid.get((int(x // G), int(y // G)), ()):
                        dx, dy = bx - ax, by - ay; m = min(1, max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy or 1)))
                        if (x - ax - dx * m) ** 2 + (y - ay - dy * m) ** 2 < (h - .4) ** 2: hit |= (1 if svc else 2) | (4 if up else 0); ids.add(rid); up or segs.add((round(ax, 1), round(ay, 1), round(bx, 1), round(by, 1), round(h + .3, 2)))
                    pub += hit & 2 > 0; drv += hit & 1 > 0; high += hit & 4 > 0
                x += s
            y += s
        if ids: out.append((key, found, {k: t[k] for k in ("name", "building", "min_height", "layer") if k in t}, n * s * s, pub * s * s, drv * s * s, sorted(ids), high * s * s, [round((x0 + x1) / 2), round((y0 + y1) / 2)], sorted(segs)))
    return name, out


def main():
    cells = sorted(p.stem for p in (ROOT / "data/tiles").glob("7*_*.json")); check = "--check" in sys.argv; gone, mapped, small, gates = {}, [], [], {}
    with ProcessPoolExecutor(6) as ex:
        for name, rows in ex.map(one, cells, chunksize=8):
            for k, found, t, a, pub, drv, ids, high, at, segs in rows:
                if found:
                    if pub > 6 and (pub > .08 * a or a < 600) or drv > .35 * a or high > 6: gone[k] = (name, a, pub, drv, high, at)
                    else:
                        small.append((k, round(a), pub, drv))
                        if (pub > 4 or drv > 25) and segs: gates[k] = segs
                elif t.get("building") != "roof":
                    if (pub > 4 or drv > 25) and segs: gates[k] = segs
                    if pub > 4: mapped.append((round(pub), k, t, round(a), ids[:4], round(high), at))
    print(f"{len(gone)} lidar-found shapes stand on a road ({sum(v[1] > 400 for v in gone.values())} over 400 m2); {len(small)} only touch one; {len(mapped)} mapped buildings reach over a public road; {len(gates)} get a gate")
    if check:
        for v in sorted(gone.items(), key=lambda v: -v[1][1])[:25]: print("  found", v)
        for m in sorted(mapped, key=lambda m: -m[0])[:70]: print("  mapped", m)
        return
    p = ROOT / "data/derived/footprints-removed.json"; d = json.loads(p.read_text(encoding="utf8"))
    for k in gone: d["removed"][k] = "stands on a road: a ramp, deck, truck or tree"
    for name in {v[0] for v in gone.values()}:
        f = ROOT / f"data/derived/footprints/{name}.json"; j = json.loads(f.read_text(encoding="utf8")); j["elements"] = [e for e in j["elements"] if f"w{e['id']}" not in gone]; f.write_text(json.dumps(j, separators=(",", ":")), encoding="utf8")
    (ROOT / "data/derived/passages.json").write_text(json.dumps(gates, separators=(",", ":")), encoding="utf8")
    d["note"] = "Lidar-found shapes taken out by scripts/clean_found.py and scripts/clear_roads.py"; p.write_text(json.dumps(d, indent=0), encoding="utf8")


if __name__ == "__main__": main()
