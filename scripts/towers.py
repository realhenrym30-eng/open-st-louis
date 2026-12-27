"""Measured shapes of the tall buildings: outline (OpenStreetMap) and the tiers of the 2017 USGS lidar, for viewer/landmarks/towers.js.

`python scripts/towers.py bigs.json big-shapes.js` does the same for the large low buildings (viewer/landmarks/big-looks.js). A third argument `new` or a comma list of ids only does those.
Reads scripts/towers.json { id: {name, addr, main, keys, guess} }, writes viewer/landmarks/tower-shapes.js: at (map metres), deg, h, and tiers from the ground up as
[top, [ring, ...]] in building axes. Every tier's ring holds the ones above it. Needs shapely."""
import glob, json, math, sys
from pathlib import Path
from shapely.geometry import Polygon, MultiPolygon, box
from shapely import affinity
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1]; KX, KY = 111320 * math.cos(math.radians(38.627)), 110950


def parts(g): return [p for p in getattr(g, "geoms", [g]) if isinstance(p, Polygon) and p.area > 20]


def tidy(g, base, least=30):
    """Plain straight-sided shapes: near the whole outline becomes the outline, near a rectangle becomes one."""
    out = []
    for p in parts(g.buffer(1.2, join_style=2).buffer(-1.2, join_style=2)):
        if p.area < least: continue
        x0, y0, x1, y1 = p.bounds; r = box(x0, y0, x1, y1)
        if p.area > .86 * base.area: out.append(base); continue
        if p.area < .8 * r.area:      # an L, U or T: straighten the steps left by the measuring grid
            q = p.simplify(2.3); q = q if q.is_valid and q.area > .8 * p.area else p.simplify(1); r = Polygon(q.exterior)
        q = r.intersection(base.buffer(.3)); out += [Polygon(a.exterior) for a in parts(q) if a.area > least]
    return out


def main(src="towers.json", dst="tower-shapes.js", only=""):
    want = json.loads((ROOT / "scripts" / src).read_text(encoding="utf8")); names, old = list(want), {}
    if only:      # just these ids (comma list, or "new"); the others stay as they are in the file
        for l in (ROOT / "viewer/landmarks" / dst).read_text(encoding="utf8").splitlines():
            if l.startswith('  "'): old.update(json.loads("{" + l.strip().rstrip(",") + "}"))
        want = {i: v for i, v in want.items() if i not in old or i in only.split(",")}
    keys = {v["main"] for v in want.values()} | {k for v in want.values() for k in v["keys"]}; P, L = {}, {}
    for f in glob.glob(str(ROOT / "data/tiles/7*.json")) + glob.glob(str(ROOT / "data/derived/footprints/7*.json")):
        for e in json.loads(Path(f).read_text(encoding="utf8")).get("elements", []):
            k = f"w{e['id']}" if e.get("type", "way") == "way" else f"r{e['id']}.0"
            if k not in keys: continue
            g = e.get("geometry") or max((m["geometry"] for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")), key=len, default=[])
            if len(g) > 3: P[k] = Polygon([((q[1] + 90.191) * KX, (q[0] - 38.627) * KY) if isinstance(q, list) else ((q["lon"] + 90.191) * KX, (q["lat"] - 38.627) * KY) for q in g]).buffer(0)
    for f in glob.glob(str(ROOT / "data/derived/lidar/7*.json")):
        for k, b in json.loads(Path(f).read_text(encoding="utf8")).get("buildings", {}).items():
            if k in keys: L[k] = b
    out = {}
    for i, v in want.items():
        base = max(parts(P[v["main"]]), key=lambda p: p.area); c = list(base.exterior.coords); a, b = max(zip(c, c[1:]), key=lambda s: math.dist(*s)); deg = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); deg = (deg + 45) % 90 - 45
        o = (base.centroid.x, base.centroid.y); loc = lambda g: affinity.rotate(affinity.translate(g, -o[0], -o[1]), -deg, origin=(0, 0)); B = loc(base).simplify(.15); T = []; g0 = min([L[k]["g"] for k in v["keys"] if k in L and L[k].get("g")] or [0])
        for k in v["keys"]:
            r = L.get(k)
            if not r or k not in P or not r.get("h") or k in v.get("guess", {}): continue      # guess: built after the lidar
            K = loc(max(parts(P[k]), key=lambda p: p.area)).simplify(.15); up = r["g"] - g0
            if r["t"] == "levels":
                T += [(l["top"] + up, unary_union([loc(Polygon(q[0])).buffer(0) for q in l["rings"]]) if l.get("rings") else K, K) for l in r["layers"]]
            elif r["t"] == "surface":
                C, S, n, s = math.cos(r["a"]), math.sin(r["a"]), r["nx"], r["s"]; cells = []; Q = K.buffer(.2)
                for j in range(r["ny"]):
                    for m in range(n):
                        z = r["dm"][j * n + m] / 10; x, y = r["u0"] + (m + .5) * s, r["v0"] + (j + .5) * s; q = affinity.rotate(box(x - s / 2 - .01, y - s / 2 - .01, x + s / 2 + .01, y + s / 2 + .01), math.degrees(r["a"]), origin=(0, 0)); q = loc(q)
                        if Q.contains(q.centroid): cells.append((z, q))
                zs = sorted(z for z, _ in cells); N = len(zs); tops = []; h = 3
                while h < zs[-1] + 2:      # flat levels: 2 m of height that hold at least 5 % of the roof
                    n2 = sum(h <= z < h + 2 for z in zs)
                    if n2 >= max(6, .05 * N): w = [z for z in zs if h <= z < h + 2]; t = sum(w) / len(w); tops.append([t, n2]) if not tops or t - tops[-1][0] > 3 else None; h += 2
                    else: h += 1
                tops = tops or [[zs[int(N * .8)], N]]
                for q, (t, _) in enumerate(tops):
                    lo = (tops[q - 1][0] + t) / 2 if q else 0; T.append((t + up, unary_union([c for z, c in cells if z >= lo]) if q else K, K))
        T += [(m, loc(P[k]), loc(P[k])) for k, m in v.get("guess", {}).items()]      # newer than the lidar: floors from the map times 3.5 m
        T.sort(key=lambda t: t[0]); tiers = []
        for t in sorted({round(t[0], 1) for t in T}):
            if tiers and t - tiers[-1][0] < 1.6: continue
            shape = unary_union([g.buffer(.4) for z, g, _ in T if z >= t - .05]).buffer(-.4); R = tidy(shape, B)
            if R: tiers.append([t, [[[round(x, 1), round(y, 1)] for x, y in (p if p.exterior.is_ccw else p.reverse()).exterior.coords[:-1]] for p in R]])
        if not tiers: tiers = [[v.get("h", 40), [[[round(x, 1), round(y, 1)] for x, y in (B if B.exterior.is_ccw else B.reverse()).exterior.coords[:-1]]]]]
        out[i] = dict(at=[round(o[0], 1), round(o[1], 1)], deg=round(deg, 2), h=round(tiers[-1][0], 1), tiers=tiers)
    done = out; out = {i: done.get(i) or old[i] for i in names}
    (ROOT / "viewer/landmarks" / dst).write_bytes(("// Written by scripts/towers.py from OpenStreetMap outlines and 2017 USGS lidar. Do not edit.\nexport const SHAPE = {\n" + "".join(f"  {json.dumps(i)}: {json.dumps(v, separators=(',', ':'))},\n" for i, v in out.items()) + "};\n").encode())
    for i, v in done.items(): print(i, v["h"], [(t, [round(Polygon(r).area) for r in R], [len(r) for r in R]) for t, R in v["tiers"]])


if __name__ == "__main__": main(*sys.argv[1:])
