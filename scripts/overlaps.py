"""Find buildings that are drawn into each other, over the whole map.

  python scripts/overlaps.py --check   # only counts and lists
  python scripts/overlaps.py           # writes data/derived/overlaps.json: the shapes the viewer leaves out

Standard library only. For every pair of drawn shapes that share ground, the shape that says less goes: one the lidar step found by itself
before a mapped one (unless it is three times as big), an ordinary building before a hand-built landmark's outline, a small piece inside a bigger
one that lidar measured whole. A tower that rises out of a lower base stays. Pairs that only touch along a wall (less than 12 percent of the smaller one) are kept as they are mapped."""
import collections, json, math, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import clear_roads as c
import geo

ROOT = Path(__file__).resolve().parent.parent
CELL = 30


def area(r): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2


def shapes(name):
    """Every outline that starts in this cell, as parse() in viewer/geometry.js reads them: key, where from, tags, ring, lidar record type and height."""
    out, seen = [], set(); L = ROOT / f"data/derived/lidar/{name}.json"; rec = json.loads(L.read_text(encoding="utf8"))["buildings"] if L.exists() else {}
    for f in (ROOT / f"data/tiles/{name}.json", ROOT / f"data/derived/footprints/{name}.json"):
        if not f.exists(): continue
        for e in json.loads(f.read_text(encoding="utf8"))["elements"]:
            t = e.get("tags") or {}; b, p = t.get("building", "no") != "no", t.get("building:part", "no") != "no"
            if not b and not p: continue
            ll = lambda q: tuple(q) if isinstance(q, list) else (q["lat"], q["lon"])
            if e["type"] == "way" and e.get("geometry") and len(e["geometry"]) > 3: rings = [(f"w{e['id']}", [ll(q) for q in e["geometry"]])]
            elif e["type"] == "relation": rings = [(f"r{e['id']}.{n}", r) for n, r in enumerate(geo.assemble([[ll(q) for q in m["geometry"]] for m in e["members"] if m["type"] == "way" and m["role"] == "outer" and m.get("geometry")]))]
            else: continue
            if "%d_%d" % geo.cell_of(*rings[0][1][0]) != name if rings else True: continue
            for k, r in rings:
                again = k in seen; seen.add(k); q = rec.get(k) or {}; pts = [c.xy(list(v)) for v in r][:-1]
                if len(pts) > 2: out.append([k + ("#2" if again else ""), "found" if t.get("found") else "part" if p and not b else "osm", {v: t[v] for v in ("name", "building", "layer", "min_height", "height", "building:levels") if v in t}, pts, q.get("t"), q.get("h")])
    return out


def one(names):
    """Overlapping pairs for one block of cells (first item) with its neighbours to compare against."""
    S = [s for n in names for s in shapes(n)]; mine = {s[0] for s in shapes(names[0])}; grid = collections.defaultdict(list); box = []
    for i, s in enumerate(S):
        x, y = [p[0] for p in s[3]], [p[1] for p in s[3]]; box.append((min(x), min(y), max(x), max(y)))
        for gx in range(int(box[-1][0] // CELL), int(box[-1][2] // CELL) + 1):
            for gy in range(int(box[-1][1] // CELL), int(box[-1][3] // CELL) + 1): grid[gx, gy].append(i)
    pairs, out = {(a, b) for L in grid.values() for n, a in enumerate(L) for b in L[n + 1:]}, []
    for i, j in pairs:
        A, B = S[i], S[j]
        if A[0] == B[0] or A[0] not in mine and B[0] not in mine: continue
        a, b = box[i], box[j]; x0, y0, x1, y1 = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
        if x1 - x0 < .4 or y1 - y0 < .4: continue
        aa, ab = area(A[3]), area(B[3]); s = max(.35, math.sqrt((x1 - x0) * (y1 - y0)) / 22); n = 0; y = y0 + s / 2
        while y < y1:
            x = x0 + s / 2
            while x < x1:
                if c.inside(x, y, A[3]) and c.inside(x, y, B[3]): n += 1
                x += s
            y += s
        if n * s * s > max(1.5, .04 * min(aa, ab)): out.append([[A[0], *A[1:3], round(aa), *A[4:]], [B[0], *B[1:3], round(ab), *B[4:]], round(n * s * s / min(aa, ab), 2), [round((x0 + x1) / 2), round((y0 + y1) / 2)]])
    return out


def main():
    cells = {p.stem for p in (ROOT / "data/tiles").glob("7*_*.json")}; jobs = []
    for n in sorted(cells): i, j = map(int, n.split("_")); jobs.append([n] + [k for k in (f"{i + a}_{j + b}" for a in (-1, 0, 1) for b in (-1, 0, 1)) if k != n and k in cells])
    pairs = {}
    with ProcessPoolExecutor(6) as ex:
        for rows in ex.map(one, jobs, chunksize=6):
            for r in rows: pairs[tuple(sorted((r[0][0], r[1][0])))] = r
    prints = json.loads((ROOT / "data/derived/landmark-footprints.json").read_text(encoding="utf8")); marks = set(prints); kind = collections.Counter(); drop, rows = {}, []
    rank = lambda s: (s[0] in marks, not s[0].endswith("#2"), {"found": 0, "part": 1, "osm": 2}[s[1]], s[2].get("building") != "roof", s[4] is not None, s[3])
    for (a, b), (A, B, f, at) in sorted(pairs.items()):
        if A[0].split("#")[0] == B[0].split("#")[0]: kind["same shape twice"] += 1; rows.append((f, A, B, at)); continue
        if A[0] in marks and B[0] in marks: kind["both inside a hand-built landmark"] += 1; continue
        lo, hi = sorted((A, B), key=rank); part = "part" in (A[1], B[1]); up = any(float(str(s[2].get("min_height", 0)).split()[0] or 0) > 2 for s in (A, B) if str(s[2].get("min_height", "0")).replace(".", "", 1).isdigit())
        if part: kind["a mapped part of the same building"] += 1; continue
        if up or "roof" in (A[2].get("building"), B[2].get("building")): kind["a canopy or a raised piece"] += 1; continue
        k = f"{lo[1]} in {'landmark' if hi[0] in marks else hi[1]}, " + ("most of it" if f > .5 else "a good part" if f > .12 else "an edge"); kind[k] += 1; rows.append((f, lo, hi, at))
        big, small = (A, B) if A[3] >= B[3] else (B, A); same = small[3] > .85 * big[3]
        if "found" in (A[1], B[1]) and f > .12:
            if lo[1] == "found" and hi[1] != "found" and lo[3] > 3 * hi[3] and hi[0] not in marks and (hi[5] or 0) < (lo[5] or 0) + 3: lo, hi = hi, lo
            drop[lo[0]] = hi[0]
        elif hi[0] in marks and f > .3: drop[lo[0]] = hi[0]
        elif f > .5 and same: drop[lo[0]] = hi[0]
        elif f > .5 and small[0] not in marks and (small[5] is None or big[4] in ("levels", "surface") and big[5] > small[5] - 2): drop[small[0]] = big[0]
        elif f > .5: kind["  of these, a tower on a lower base: kept"] += 1
    print(len(pairs), "overlapping pairs:"); [print(f"  {n:6d}  {k}") for k, n in kind.most_common()]; print(len(drop), "shapes to leave out")
    if "--check" in sys.argv:
        for key in ("found", "osm"):
            for r in sorted((r for r in rows if r[1][1] == key and r[2][1] != "found"), key=lambda r: -r[0] * r[1][3])[:12]: print("  ", r)
        return
    (ROOT / "data/derived/overlaps.json").write_text(json.dumps(sorted(drop), separators=(",", ":")), encoding="utf8")


if __name__ == "__main__": main()
