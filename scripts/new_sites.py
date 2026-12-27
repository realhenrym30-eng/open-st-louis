"""Blocks rebuilt after the 2017 height survey (data/city/new-sites.json): the survey still shows the old buildings and trees, the 2022 aerial shows
the building site, and nobody has mapped the new parking lots.

  python scripts/new_sites.py     # can be run again; run it after city.py, lidar.py or city_aerial.py

For every site: takes out lidar-found buildings and trees that stood there, paves the ground beside mapped drives (by rule), paints stalls beside
mapped parking aisles (by rule) and colours the bare building ground of the aerial as grass. Everywhere: takes out lidar-found shapes that a mapped
drive runs through. Reasons go to data/derived/footprints-removed.json. Mapped OSM buildings and data/raw are never touched."""
import json, math, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from shapely import LineString, Point, Polygon, STRtree, box
from shapely.ops import unary_union
import geo
ROOT = Path(__file__).resolve().parents[1]; D = ROOT / "data"
load = lambda p: json.loads(p.read_text(encoding="utf8")); save = lambda p, d, **k: p.write_bytes(json.dumps(d, **(k or {"separators": (",", ":")})).encode())
ll = lambda g: [geo.xy(*((p[0], p[1]) if isinstance(p, list) else (p["lat"], p["lon"]))) for p in g if p]
polys = lambda g: [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon"]
SKIP = {"footway", "path", "steps", "cycleway", "proposed", "construction", "pedestrian", "corridor"}


# The map copy has no service=parking_aisle, so an aisle is a short, straight, two-way service drive.
def aisle(t, q): c = Point(q.coords[0]).distance(Point(q.coords[-1])); return t.get("service") == "parking_aisle" or (t["highway"] == "service" and t.get("oneway") != "yes" and 30 < q.length < 135 and q.length < c * 1.15)


def stalls(aisles, lot, block):
    out, taken = [], []; T = STRtree(aisles)
    for L in aisles:
        for side in (-1, 1):
            d = 5.5
            while d < L.length - 5.5:
                a, b, m = L.interpolate(d - .5), L.interpolate(d + .5), L.interpolate(d); h = math.atan2(b.y - a.y, b.x - a.x); d += 2.75
                x, y, cs, sn = m.x - math.sin(h) * side * 5.7, m.y + math.cos(h) * side * 5.7, math.cos(h), math.sin(h)
                q = Polygon([(x + cs * i - sn * j, y + sn * i + cs * j) for i, j in ((-1.25, -2.4), (1.25, -2.4), (1.25, 2.4), (-1.25, 2.4))])
                if lot.contains(q) and not block.intersects(q) and not any(o.intersects(q) for o in taken) and all(aisles[i] is L or aisles[i].distance(q) > 2 for i in T.query(q.buffer(3))): out.append([round(x, 1), round(y, 1), round(math.degrees(h)) + 90]); taken.append(q)
    return out


def main():
    S = load(D / "city/new-sites.json")["sites"]; rings = [Polygon(s["ring"]) for s in S]; zone = unary_union(rings); drives, homes, under, seen = [], [], {}, set()
    for f in sorted((D / "tiles").glob("*.json")):
        for e in load(f).get("elements", []):
            t, g = e.get("tags") or {}, e.get("geometry")
            if not g or (e["type"], e["id"]) in seen: continue
            if t.get("highway") and t["highway"] not in SKIP and t.get("tunnel") in (None, "no") and not t.get("covered") and len(g) > 1: seen.add((e["type"], e["id"])); drives.append((t, LineString(ll(g))))
            elif "building" in t and len(g) > 3 and (str(t.get("layer", "")).startswith("-") or t.get("location") == "underground"): seen.add((e["type"], e["id"])); under[f"{e['type'][0]}{e['id']}"] = (t.get("name"), round(Polygon(ll(g)).area))
            elif "building" in t and len(g) > 3:
                p = Polygon(ll(g)).buffer(0)
                if p.intersects(zone): seen.add((e["type"], e["id"])); homes.append(p)
    # 1. old buildings
    T, marks = STRtree([q for _, q in drives]), "\n".join(p.read_text(encoding="utf8") for p in (ROOT / "viewer/landmarks").glob("*.js")); used = set(re.findall(r"w(9\d{9})", marks))
    log = D / "derived/footprints-removed.json"; R = load(log); n = [0, 0]
    for f in sorted((D / "derived/footprints").glob("*.json")):
        d, keep = load(f), []
        for e in d["elements"]:
            why = None
            if (e.get("tags") or {}).get("found") == "lidar" and len(e.get("geometry") or []) > 3 and str(e["id"]) not in used:
                p = Polygon(ll(e["geometry"])).buffer(0); core = p.buffer(-1.5)
                if zone.contains(p.centroid): why = "the block was rebuilt after the 2017 survey"; n[0] += 1
                elif sum(drives[i][1].intersection(core).length for i in T.query(core)) / math.sqrt(p.area or 1) > .7: why = "a mapped drive runs through it"; n[1] += 1
            if why: R["removed"][f"w{e['id']}"] = why
            else: keep.append(e)
        if len(keep) < len(d["elements"]): d["elements"] = keep; save(f, d)
    if sum(n): R["note"] = "Lidar-found shapes taken out by scripts/clean_found.py, clear_roads.py and new_sites.py"; save(log, R, indent=0)
    # Buildings mapped below ground level are not drawn: what is on top of them is.
    f = D / "derived/overlaps.json"; have = set(load(f)); new = {k: v for k, v in under.items() if k not in have and f"'{k}'" not in marks}; save(f, sorted(have | set(new))); print("underground, not drawn:", new)
    # 2. trees
    cut = 0
    cells = sorted({(i, j) for p in rings for i in range(geo.cell_of(geo.LAT0 + p.bounds[1] / geo.KY, 0)[0], geo.cell_of(geo.LAT0 + p.bounds[3] / geo.KY, 0)[0] + 1) for j in range(geo.cell_of(0, geo.LON0 + p.bounds[0] / geo.KX)[1], geo.cell_of(0, geo.LON0 + p.bounds[2] / geo.KX)[1] + 1)})
    for i, j in cells:
        f = D / f"derived/trees/{i}_{j}.json"
        if f.exists(): d = load(f); k = [t for t in d["trees_x_y_height"] if not zone.contains(Point(t[:2]))]; cut += len(d["trees_x_y_height"]) - len(k); d["trees_x_y_height"] = k; save(f, d)
    # 3. paving and stalls
    stand = unary_union(homes).buffer(1.2); inner = [({**t, "service": "parking_aisle" if aisle(t, q) else "drive"}, c) for t, q in drives if q.intersects(zone) for c in getattr(q.intersection(zone), "geoms", [q.intersection(zone)]) if c.geom_type == "LineString" and c.length > 3]
    own = [(t, c) for t, c in inner if t["highway"] == "service"]
    lot = unary_union([c.buffer(9.2 if t.get("service") == "parking_aisle" else 5) for t, c in own]).buffer(5).buffer(-5).intersection(zone.buffer(-1)).difference(unary_union(homes).buffer(.4)); lot = unary_union([q for q in polys(lot) if q.area > 60]).simplify(.3)
    aisles = [c for t, c in own if t.get("service") == "parking_aisle"]; through = unary_union([c for t, c in inner if t.get("service") != "parking_aisle"]).buffer(3.4)
    st = stalls(aisles, lot, unary_union([stand, through])); SF = D / "city/stalls.json"; A = load(SF); total = 0; index = load(D / "city.json"); ring = lambda c: [[round(x, 1), round(y, 1)] for x, y in c.coords[:-1]]
    for i, j in cells:
        k = f"{i}_{j}"; a, b, c, d = geo.cell_box(i, j); B = box(*geo.xy(a, b), *geo.xy(c, d)); f = D / f"city/lots/{k}.json"; old = [q for q in (load(f) if f.exists() else []) if not zone.contains(Polygon(q["outer"]).representative_point())]
        new = [{"outer": ring(q.exterior), "holes": [ring(h) for h in q.interiors]} for q in polys(lot.intersection(B)) if q.area > 12]
        if new: save(f, old + new); index["lots"] = sorted({*index["lots"], k})
        mine = [q for q in st if B.contains(Point(q[:2]))]; rest = [q for q in A["stalls"].get(k, []) if not zone.contains(Point(q[:2]))]; total += len(mine)
        if mine or rest: A["stalls"][k] = rest + mine
    save(SF, A); (D / "city.json").write_text(json.dumps(index, separators=(",", ":")) if "\n" not in (D / "city.json").read_text() else json.dumps(index, indent=1), encoding="utf8", newline="\n")
    # 4. bare ground of the aerial to grass, with a little unevenness so it does not look flat
    for i, j in cells:
        f = D / f"city/aerial/{i}_{j}.jpg"
        if not f.exists(): continue
        im = Image.open(f).convert("RGB"); W, H = im.size; x0, y0 = geo.xy(*geo.cell_box(i, j)[:2]); x1, y1 = geo.xy(*geo.cell_box(i, j)[2:]); m = Image.new("L", im.size); d = ImageDraw.Draw(m)
        for p in rings: d.polygon([((x - x0) / (x1 - x0) * W, (y1 - y) / (y1 - y0) * H) for x, y in p.exterior.coords], fill=255)
        noise = Image.effect_noise((W // 8, H // 8), 40).resize(im.size).filter(ImageFilter.GaussianBlur(3)); grass = Image.merge("RGB", [noise.point(lambda v, b=b: int(b + (v - 128) * .28)) for b in (104, 122, 78)])
        im.paste(grass, (0, 0), m.filter(ImageFilter.GaussianBlur(1.5))); im.save(f, quality=84)
    print(n[0], "old buildings on rebuilt sites,", n[1], "with a drive through them,", cut, "trees out;", round(lot.area), "m2 paved,", total, "stalls")


if __name__ == "__main__": main()