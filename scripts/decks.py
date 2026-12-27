"""Make raised roads continuous over the whole map.

  python scripts/decks.py            # after lidar.py, city.py and river.py; rewrites data/derived/roads and data/city/raised.json
  python scripts/decks.py --check    # only counts loose ends, writes nothing

lidar.py measures raised roads one area at a time. Areas disagreed where they meet, pieces were missing, and over some short
bridges it had measured treetops or signs and run long ramps down from them. Here all roads are one network:
  1. roads that are not bridges lie on the ground: the bare-earth elevation already contains their embankments,
  2. a bridge starts and ends at the height of the road that leads to it (the measured height is kept where it agrees within 2.5 m),
  3. bridges that share a mapped point get one height there, and no deck climbs more than 8 percent from its ends,
  4. a road that joins a bridge above the ground comes down from it at no more than 6 percent (paths and driveways steeper),
  5. bridges that lidar.py left out get a straight deck between their ends, and one that simply ends comes down to the ground.
  6. last, all slopes are rounded together (smooth): no kink where a ramp starts, ends or changes grade, and where a ramp still lies
     beside the road it leaves, both keep one height until they have parted.
  0. where two highways lie on top of each other the lidar only saw the upper one, so the lower deck goes CLEAR + DECK below it (stacked).
  7. a road that crosses over another one without meeting it leaves at least CLEAR metres for the traffic below.
Heights in RIVER are estimates: there the lidar saw cables, trusses or water instead of the road.
"""
import array, collections, gzip, heapq, itertools, json, math, pathlib, sys

from roadwidth import road_width

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / "data/city"; F = ROOT / "data/derived/roads"
KX, KY = 111320 * math.cos(math.radians(38.627)), 110950
STEP, RAMP = 6, .06
SHORT = {"service": .12, "footway": .25, "cycleway": .12, "path": .25, "pedestrian": .25, "track": .15}   # paths and driveways climb in short steep ramps
WIDE = {"motorway": 12, "trunk": 12, "motorway_link": 7, "trunk_link": 7, "primary": 13, "secondary": 11, "tertiary": 9.5, "primary_link": 7, "secondary_link": 7, "tertiary_link": 7, "residential": 8, "unclassified": 8, "living_street": 6, "road": 7,
        "service": 4.5, "footway": 2, "cycleway": 3, "path": 2, "pedestrian": 4, "track": 3}
# Deck height by easting: metres above the map's zero, for bridges where the lidar did not see the road. Estimated.
RIVER = {
    "Stan Musial Veterans Memorial Bridge": [(449, 43), (890, 44.5), (1290, 41), (2392, 17)],
    "Doctor Martin Luther King Bridge": [(526, 36.2), (757, 38.4), (950, 39.6), (1110, 38), (1303, 31.5), (1736, 23)],
    "McKinley Bridge": [(-592, 29), (-189, 28), (71, 27.5), (324, 30.5), (584, 35), (749, 34.7), (1215, 26)],
    "Old Chain of Rocks Bridge": [(848, 24), (1150, 35), (1300, 38.8), (1500, 41), (1700, 40), (2000, 34), (2239, 23.5)],   # smoothed from the lidar
    "New Chain of Rocks Bridge": [(934, 23), (1150, 31), (1400, 33), (1800, 30), (2511, 17)],
}


def load():
    g = json.loads((D / "ground.json").read_text()); a = array.array("H"); a.frombytes(gzip.decompress((D / "ground.bin.gz").read_bytes())); nx, ny = g["nx"], g["ny"]
    lon = lambda j: (j * .0064 + 90.191) * KX; lat = lambda i: (i * .005 - 38.627) * KY
    x0, x1, y0, y1 = lon(g["cols"][0]), lon(g["cols"][1]), lat(g["rows"][0]), lat(g["rows"][1]); sx, sy = (x1 - x0) / (nx - 1), (y1 - y0) / (ny - 1)
    z = [array.array("H", (v & 65535 for v in itertools.accumulate(a[j * nx:(j + 1) * nx]))) for j in range(ny)]
    def ground(x, y):                                   # the same triangles as liftAt in viewer/terrain.js
        u = min(nx - 1.001, max(0, (x - x0) / sx)); v = min(ny - 1.001, max(0, (y - y0) / sy)); i, j = int(u), int(v); a, b = u - i, v - j; p, q = z[j], z[j + 1]
        return (p[i] + a * (p[i + 1] - p[i]) + b * (q[i + 1] - p[i + 1]) if a >= b else p[i] + b * (q[i] - p[i]) + a * (q[i + 1] - q[i])) * .05
    ways = {}
    for f in sorted((ROOT / "data/tiles").glob("*_*.json")):
        for e in json.loads(f.read_text(encoding="utf8")).get("elements", []):
            t = e.get("tags") or {}
            if e["type"] == "way" and t.get("highway") in WIDE and e["id"] not in ways and t.get("name") != "Eads Bridge":
                p = [((q[1] if isinstance(q, list) else q["lon"]), (q[0] if isinstance(q, list) else q["lat"])) for q in e["geometry"]]
                if len(p) > 1: ways[e["id"]] = ({**t, **TAGS.get(e["id"], {})}, [((a + 90.191) * KX, (b - 38.627) * KY) for a, b in p])
    return g, ground, ways


BRIDGES = {"musial": "Stan Musial Veterans Memorial Bridge", "king": "Doctor Martin Luther King Bridge", "mckinley": "McKinley Bridge", "poplar": "Bernard F. Dickmann Bridge", "oldchain": "Old Chain of Rocks Bridge", "newchain": "New Chain of Rocks Bridge"}

# Eastings between which viewer/landmarks/bridges.js draws its own piers, so the viewer leaves out its plain ones.
OWN = {"Stan Musial Veterans Memorial Bridge": [560, 9999], "Doctor Martin Luther King Bridge": [690, 9999], "McKinley Bridge": [470, 9999], "Bernard F. Dickmann Bridge": [440, 1105], "Old Chain of Rocks Bridge": [848, 9999], "New Chain of Rocks Bridge": [934, 9999]}
BIKE = 6412513   # the bikeway hung on the side of McKinley Bridge: it takes the bridge's height from its first pier

# Railway lines with models of their own in bridges.js (and Eads Bridge): the plain rail decks from the lidar are left out along them.
RAILS = [[(543, 285), (1307, 181)], [(18, 5165), (141, 5203), (640, 5358)],
         [(323, -1259), (1000, -1484)], [(323, -1257), (288, -1250), (234, -1254), (162, -1286), (106, -1339), (63, -1419), (43, -1519), (45, -1614), (-20, -1905), (-63, -2084)],
         [(323, -1257), (178, -1211), (14, -1154), (-68, -1115), (-155, -1062), (-234, -1012), (-269, -975), (-363, -855)]]


# Map tags put right after looking at Street View: westbound I-64 past the 14th Street warehouse is the upper deck, but has no bridge tag there.
TAGS = {118575786: {"bridge": "yes", "layer": "3"}}
isbridge = lambda t: t.get("bridge") not in (None, "no") and t.get("tunnel") in (None, "no")
MODELS = {1416872738, 73755690, 1416159085}   # zoo footbridges with models of their own (zoo.js): the only roads that no file draws
CLEAR, DECK = 4.8, 1.5                        # free height below a bridge, and how thick the viewer draws its deck
FLAT = {1331876916}   # a footbridge at the zoo that is only a ramp on the ground (see zoo.py)


def beside(p, line, far=13):
    for a, b in zip(line, line[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]; m = min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.hypot(p[0] - a[0] - dx * m, p[1] - a[1] - dy * m) < far: return True
    return False


def smooth(R, ways, at, node, floor, turns=300):
    """Round every slope over the whole network at once. Returns the largest change of grade per 6 m before and after."""
    wide = lambda i: WIDE[ways[i][0]["highway"]]; where, val, G, first, nb, pin = {}, [], [], {}, [], set()
    for i, (S, P, V, g, Z, river) in R.items():             # one unknown per point; points that roads share are the same unknown
        ids = []
        for k in range(len(P)):
            q = node(P[k]) if k in V else None
            if q is not None and q in where: n = where[q]; G[n] = max(G[n], floor.get((i, k), -99))
            else:
                n = len(val); val.append(Z[k]); G.append(max(g[k], floor.get((i, k), -99))); nb.append([])
                if q is not None: where[q] = n
            ids.append(n)
        first[i] = ids
        for a, b, s, t in zip(ids, ids[1:], S, S[1:]):
            if a != b: w = 1 / max(1, t - s); nb[a].append((b, w)); nb[b].append((a, w))
        for e, f in ((0, 1), (-1, -2)):                      # where the road goes on along the ground, it leaves the ground gently
            if any(j not in R for j in at[node(P[e])]):
                pin.add(ids[e])
                if Z[e] - g[e] < .4 and S[-1] > 45: pin.add(ids[f]); val[ids[f]] = max(g[f], min(Z[f], Z[e] + (g[f] - g[e]) + .06))
    def kink():
        out = []
        for i, ids in first.items():
            S = R[i][0]
            if ways[i][0]["highway"] in SHORT: continue
            out += [abs((val[c] - val[b]) / max(3, S[k + 1] - S[k]) - (val[b] - val[a]) / max(3, S[k] - S[k - 1])) for k, (a, b, c) in enumerate(zip(ids, ids[1:], ids[2:]), 1)]
        out.sort(); return [round(100 * out[int(len(out) * f)], 1) for f in (.5, .95, .99, .999)]
    grid = collections.defaultdict(list)
    for i, ids in first.items():
        P = R[i][1]
        for k in range(1, len(P)):
            for c in {(int(p[0] // 20), int(p[1] // 20)) for p in (P[k - 1], P[k])}: grid[c].append((i, k))
    pair = [[] for _ in val]; joined = 0; meet = collections.defaultdict(list)
    for q, n in where.items():
        for i in at[q]:
            if i in R: meet[i].append(q)
    def forked(i, j, p):                                      # close to a point where both roads meet
        return any(q in where and j in at[q] and math.dist(p, q) < 70 for q in meet[i])
    for i, ids in first.items():                             # still side by side with another road at about the same height
        if ways[i][0]["highway"] in SHORT: continue
        for k, p in enumerate(R[i][1]):
            best = {}
            for u in (-1, 0, 1):
                for v in (-1, 0, 1):
                    for j, m in grid.get((int(p[0] // 20) + u, int(p[1] // 20) + v), ()):
                        if j == i or ways[j][0]["highway"] in SHORT or ids[k] in (first[j][m - 1], first[j][m]): continue
                        a, b = R[j][1][m - 1], R[j][1][m]; dx, dy = b[0] - a[0], b[1] - a[1]; f = min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); d = math.hypot(p[0] - a[0] - dx * f, p[1] - a[1] - dy * f)
                        if d < (wide(i) + wide(j)) / 2 - .8 and d < best.get(j, (99,))[0]:
                            A, B = first[j][m - 1], first[j][m]
                            if abs(val[A] + (val[B] - val[A]) * f - val[ids[k]]) < 2.2 or forked(i, j, p): best[j] = (d, A, B, f, min(1, ((wide(i) + wide(j)) / 2 - .8 - d) / 2.5))
            for _, A, B, f, u in best.values(): pair[ids[k]].append((A, B, f, u)); joined += 1
    start, before = list(val), kink()
    for _ in range(turns):
        for n in range(len(val)):
            if n in pin or not nb[n]: continue
            t = w = 0
            for m, a in nb[n]: t += val[m] * a; w += a
            t /= w
            if pair[n]: m = sum(u for *_, u in pair[n]) or 1e-9; q = sum((val[A] + (val[B] - val[A]) * f) * u for A, B, f, u in pair[n]) / m; m = .65 * min(1, m); t = (1 - m) * t + m * q   # the hold on each other fades as they part
            val[n] = max(G[n], .025 * start[n] + .975 * t) if len(nb[n]) > 1 or pair[n] else val[n]
    # Kinks left where a road rests on a fixed height: share each one out over its three points until none is sharper than LIM.
    LIM = .025; three = []
    for i, ids in first.items():
        S = R[i][0]
        if ways[i][0]["highway"] in SHORT or R[i][5]: continue
        three += [(a, b, c, 1 / max(3, S[k] - S[k - 1]), 1 / max(3, S[k + 1] - S[k])) for k, (a, b, c) in enumerate(zip(ids, ids[1:], ids[2:]), 1) if len({a, b, c}) == 3]
    for m, v in enumerate(nb):                               # and where one road simply goes on as the next
        if len(v) == 2 and v[0][0] != v[1][0] and m not in v[0][:1] + v[1][:1]: three.append((v[0][0], m, v[1][0], min(1 / 3, v[0][1]), min(1 / 3, v[1][1])))
    for turn in range(250):
        for a, b, c, s, t in (three if turn % 2 else reversed(three)):
            bend = (val[c] - val[b]) * t - (val[b] - val[a]) * s; lim = LIM * .5 * (1 / s + 1 / t) / 6; e = bend - lim if bend > lim else bend + lim if bend < -lim else 0
            if not e: continue
            fa, fb, fc = a not in pin, b not in pin, c not in pin; q = fa * s * s + fb * (s + t) ** 2 + fc * t * t
            if not q: continue
            e *= .9 / q
            if fa: val[a] = max(G[a], val[a] - e * s)
            if fb: val[b] = max(G[b], val[b] + e * (s + t))
            if fc: val[c] = max(G[c], val[c] - e * t)
    for i, ids in first.items():
        if not R[i][5]: R[i][4][:] = [max(g, val[n]) for n, g in zip(ids, R[i][3])]
    return before, kink(), joined


def neighbours(R, ways, skip, ground, datum, road_width, far=16):
    """Roads just outside each cell, [id, half width, on a driveway, points], so that kerbs, walls and lines near the edge stop for them too."""
    out = collections.defaultdict(list); W, H = .0064 * KX, .005 * KY
    where = lambda x, y: (math.floor((38.627 + y / KY) / .005), math.floor((-90.191 + x / KX) / .0064))
    for i, (t, p) in ways.items():
        k = t["highway"]
        if i in skip or k in ("footway", "cycleway", "path", "pedestrian", "track"): continue
        up = i in R; Q = [(x, y, z - g, g + datum) for (x, y), g, z in zip(R[i][1], R[i][3], R[i][4])] if up else p; w = road_width(t, max(WIDE[k], float(t["lanes"]) * 3.4 if str(t.get("lanes", "")).isdigit() else 0)) / 2; per = collections.defaultdict(list)
        for n, (a, b) in enumerate(zip(Q, Q[1:])):
            own = where((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    c = own[0] + di, own[1] + dj; x0, y0 = (c[1] * .0064 + 90.191) * KX, (c[0] * .005 - 38.627) * KY
                    if c != own and up and max(a[0], b[0]) > x0 - far and min(a[0], b[0]) < x0 + W + far and max(a[1], b[1]) > y0 - far and min(a[1], b[1]) < y0 + H + far: per[c].append(n)
                    elif not up and max(a[0], b[0]) > x0 - far and min(a[0], b[0]) < x0 + W + far and max(a[1], b[1]) > y0 - far and min(a[1], b[1]) < y0 + H + far and not (max(q[0] for q in p) > x0 and min(q[0] for q in p) < x0 + W and max(q[1] for q in p) > y0 and min(q[1] for q in p) < y0 + H): per[c].append(n)
        for c, N in per.items():
            run = []
            for n in N + [None]:
                if run and n != run[-1] + 1 if n is not None else run: out[f"{c[0]}_{c[1]}"].append([i, round(w, 2), int(k == "service"), [[round(v, 2) for v in q] for q in Q[run[0]:run[-1] + 2]]]); run = []
                if n is not None: run.append(n)
    return out


def centre_lines(R, ways):
    """Middle line and width of each river bridge, for viewer/landmarks/bridges.js: [x, y, deck height, full width] about every 15 m."""
    out = {}
    for key, name in BRIDGES.items():
        L = [(list(zip(o[1], o[4])), max(WIDE[ways[i][0]["highway"]], float(ways[i][0].get("lanes") or 0) * 3.5)) for i, o in R.items() if name in (ways[i][0].get("name"), ways[i][0].get("bridge:name")) and (ways[i][0]["highway"] not in SHORT or name.startswith("Old")) and ways[i][0].get("bridge") and ways[i][0].get("oneway") != "x"]
        if not L: continue
        x0, x1 = min(p[0] for l, _ in L for p, _ in l), max(p[0] for l, _ in L for p, _ in l); n = max(2, round((x1 - x0) / 15)); row = []
        for m in range(n + 1):
            x = x0 + (x1 - x0) * m / n; hit = []
            for l, w in L:
                for (a, u), (b, v) in zip(l, l[1:]):
                    if min(a[0], b[0]) - .01 <= x <= max(a[0], b[0]) + .01 and abs(b[0] - a[0]) > .01: q = min(1, max(0, (x - a[0]) / (b[0] - a[0]))); hit.append((a[1] + (b[1] - a[1]) * q, u + (v - u) * q, w)); break
            if hit: lo, hi = min(h[0] - h[2] / 2 for h in hit), max(h[0] + h[2] / 2 for h in hit); row.append([round(x, 1), round((lo + hi) / 2, 1), round(sum(h[1] for h in hit) / len(hit), 2), round(hi - lo, 1)])
        out[key] = row
    (ROOT / "viewer/landmarks/bridge-decks.js").write_text("// Made by scripts/decks.py: middle line of each river bridge, [x, y, deck height, width].\nexport default " + json.dumps(out, separators=(",", ":")) + ";\n", encoding="utf8")


def main(check=False):
    g, ground, ways = load(); datum = g["datum_m"]; old, meta, files = collections.defaultdict(list), {}, {}
    for f in sorted(F.glob("*_*.json")):
        if f.stem.startswith("ids"): continue
        files[f.stem] = json.loads(f.read_text())
        for r in files[f.stem].get("roads", []): old[r["id"]].append(r["pts"]); meta[r["id"]] = r
    listed = set(json.loads((D / "raised.json").read_text())); skip = listed & MODELS
    node = lambda p: (round(p[0], 1), round(p[1], 1)); at = collections.defaultdict(list)
    for i, (t, p) in ways.items():
        if i not in skip:
            for q in p: at[node(q)].append(i)

    def line(p):                                        # samples every 6 m with the mapped points among them
        S, P, V, s = [0.], [p[0]], {0: 0}, 0.
        for k, (a, b) in enumerate(zip(p, p[1:])):
            L = math.dist(a, b); n = max(1, math.ceil(L / STEP))
            for m in range(1, n + 1): S.append(s + L * m / n); P.append((a[0] + (b[0] - a[0]) * m / n, a[1] + (b[1] - a[1]) * m / n))
            s += L; V[len(P) - 1] = k + 1
        return S, P, V

    def deck(q, x, y):                                  # what the viewer draws for a stored point
        G = ground(x, y); h = q[2]; t = min(1, max(0, (h - .3) / 1.7)); return G + (max(q[3] - datum, G - h + .1) - G) * t * t * (3 - 2 * t) + h

    title = lambda t: t.get("bridge:name") or t.get("name")
    for i, (t, p) in ways.items():
        if isbridge(t) and i not in old and i not in skip and i not in FLAT: old[i] = []
    R = {}
    for i, parts in old.items():
        if i not in ways or not isbridge(ways[i][0]) and not check: continue
        t, p = ways[i]; S, P, V = line(p); G = [ground(*q) for q in P]; Z = [None] * len(P); grid = collections.defaultdict(list)
        for pts in parts:
            for a, b in zip(pts, pts[1:]): grid[int((a[0] + b[0]) // 24), int((a[1] + b[1]) // 24)].append((a, b))
        for k, (x, y) in enumerate(P):
            best = (9., None)
            for u in (-1, 0, 1):
                for v in (-1, 0, 1):
                    for a, b in grid.get((int(x // 12) + u, int(y // 12) + v), ()):
                        dx, dy = b[0] - a[0], b[1] - a[1]; m = min(1, max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))); d = math.hypot(x - a[0] - dx * m, y - a[1] - dy * m)
                        if d < best[0]: best = (d, [a[w] + (b[w] - a[w]) * m for w in range(4)])
            if best[1] and best[0] < 3.5: Z[k] = max(G[k], deck(best[1], x, y))
        c = RIVER.get(title(t)) if t.get("bridge") else None
        if c:
            for k, (x, _) in enumerate(P):
                for (a, u), (b, v) in zip(c, c[1:]):
                    if a <= x <= b or (a, u) == c[0] and x < a or (b, v) == c[-1] and x > b: Z[k] = u + (v - u) * min(1, max(0, (x - a) / (b - a))); break
        if any(v is not None for v in Z): R[i] = [S, P, V, G, Z, bool(c)]

    def stacked(R):
        """Highways right above each other: the measured height belongs to the upper one (by map layer), the lower one gets its clearance."""
        big = [i for i, (t, _) in ways.items() if t["highway"].split("_")[0] in ("motorway", "trunk", "primary", "secondary") and isbridge(t)]; grid = collections.defaultdict(list); lay = lambda i: num(ways[i][0].get("layer")) or 1; out = collections.Counter(); ties = collections.Counter()
        num = lambda v: float(v) if str(v or "").replace(".", "", 1).isdigit() else 0
        for i in big:
            if i not in R: S, P, V = line(ways[i][1]); R[i] = [S, P, V, [ground(*q) for q in P], [None] * len(P), False]
            for k, q in enumerate(R[i][1]): grid[int(q[0] // 12), int(q[1] // 12)].append((i, k))
        def way(i, k): P = R[i][1]; a, b = P[max(0, k - 1)], P[min(len(P) - 1, k + 1)]; L = math.dist(a, b) or 1; return (b[0] - a[0]) / L, (b[1] - a[1]) / L
        half = {i: max(WIDE[ways[i][0]["highway"]], num(ways[i][0].get("lanes")) * 3.5) / 2 for i in big}; pairs = []
        for i in big:
            S, P, V, G, Z, _ = R[i]
            for k, q in enumerate(P):
                gx, gy, u = int(q[0] // 12), int(q[1] // 12), way(i, k); best = {}
                for a in range(gx - 1, gx + 2):
                    for b in range(gy - 1, gy + 2):
                        for j, m in grid[a, b]:
                            d = math.dist(q, R[j][1][m])
                            if j != i and d < best.get(j, (99,))[0]: best[j] = (d, m)
                for j, (d, m) in best.items():
                    w = way(j, m); side = abs((R[j][1][m][0] - q[0]) * u[1] - (R[j][1][m][1] - q[1]) * u[0])
                    if abs(u[0] * w[1] - u[1] * w[0]) > .26 or side > half[i] + half[j] - 4 or d > 9: continue
                    if any(set(at[node(R[i][1][n])]) & {j} for n in V if abs(S[n] - S[k]) < 90): continue     # they meet here
                    if lay(j) == lay(i): ties[min(i, j), max(i, j)] += 1; continue
                    if lay(j) > lay(i): pairs.append((i, k, j, m))
        for i, k, j, m in pairs:                                # the upper one first
            if R[i][4][k] is not None and not R[j][5]: R[j][4][m] = max(R[j][4][m] or -99, R[i][4][k])
        for i, k, j, m in sorted(pairs, key=lambda e: -lay(e[2])):
            top = R[j][4][m]
            if top is None or R[i][5]: continue
            z = max(R[i][3][k], top - CLEAR - DECK)
            if R[i][4][k] is None or R[i][4][k] > z + .3: R[i][4][k] = z; out[i, j] += 1
        for i in [i for i in big if all(z is None for z in R[i][4])]: del R[i]
        print("stacked highways, points of the lower deck put below the upper:", [(i, j, ways[i][0].get("name"), n, [round(v) for v in ways[i][1][0]]) for (i, j), n in out.items()], "\n  same layer on top of each other:", [(k, n, [round(v) for v in ways[k[0]][1][0]]) for k, n in ties.items() if n > 2], flush=True)
    if not check: stacked(R)

    def loose():
        n = collections.Counter()
        for i, (S, P, V, G, Z, _) in R.items():
            for k in V:
                nb = [j for j in at[node(P[k])] if j != i] or [m for m in V if m != k and node(P[m]) == node(P[k]) and i not in R]
                if Z[k] is None: n["gap"] += 1; continue
                if not nb: n["dead end"] += k in (0, len(P) - 1) and Z[k] - G[k] > 1; continue
                for j in nb:
                    if j in R:
                        z = [R[j][4][m] for m in R[j][2] if node(R[j][1][m]) == node(P[k])]
                        if z and (z[0] is None or abs(z[0] - Z[k]) > .5): n["step between raised roads"] += 1
                    elif Z[k] - G[k] > .8: n["path or driveway passing below" if ways[j][0]["highway"] in SHORT else "ground road under a raised end"] += 1
        return dict(n)

    print(len(ways), "roads,", len(R), "raised. Before:", loose(), flush=True)
    if check: return
    # Gaps: a straight line between what is known.
    def bridge(o):
        S, Z = o[0], o[4]; K = [k for k, z in enumerate(Z) if z is not None]
        if not K: Z[0], Z[-1] = o[3][0], o[3][-1]; K = [0, len(Z) - 1]
        for k in range(len(Z)):
            if Z[k] is None:
                a = max((q for q in K if q < k), default=None); b = min((q for q in K if q > k), default=None)
                Z[k] = Z[b] if a is None else Z[a] if b is None else Z[a] + (Z[b] - Z[a]) * (S[k] - S[a]) / (S[b] - S[a])
            Z[k] = max(Z[k], o[3][k])
    known = {i: [z is not None for z in o[4]] for i, o in R.items()}
    for o in R.values(): bridge(o)
    if BIKE in R:
        S, P, V, G, Z, _ = R[BIKE]; c = RIVER["McKinley Bridge"]; up = P[-1][0] > P[0][0]
        for k in (range(len(P) - 1, -1, -1) if up else range(len(P))):
            x, y = P[k]
            if x > 379 and y > 4140: Z[k] = next(u + (v - u) * (x - a) / (b - a) for (a, u), (b, v) in zip(c, c[1:]) if a <= x <= b)
            else: q = k + 1 if up else k - 1; Z[k] = max(Z[k], Z[q] - .07 * abs(S[q] - S[k])) if 0 <= q < len(P) else Z[k]
    # The height at which a ground road reaches point q: its own ground there or a little way along, where the bank is already full height.
    def reach(q):
        A = ground(*q)
        for j in at[q]:
            if j in R: continue
            if j not in lines: S, P, V = line(ways[j][1]); lines[j] = (S, P, V, [ground(*p) for p in P])
            S, P, V, G = lines[j]
            for k0 in [k for k in V if node(P[k]) == q]: A = max(A, max(G[k] - .08 * abs(S[k] - S[k0]) for k in range(len(S)) if abs(S[k] - S[k0]) <= 30))
        return A
    lines = {}; seen = collections.defaultdict(list)
    for i, o in R.items():
        for k in o[2]: seen[node(o[1][k])].append((i, k))
    goal = {}
    for q, v in seen.items():
        river = [R[i][4][k] for i, k in v if R[i][5]]; a = sorted(river or [R[i][4][k] for i, k in v if known[i][k]]); G = ground(*q); ends = any(k in (0, len(R[i][1]) - 1) for i, k in v); others = [j for j in at[q] if j not in R]
        m = (a[(len(a) - 1) // 2] + a[len(a) // 2]) / 2 if a else None
        if river: z = m
        elif len(v) == 1 and not ends: continue             # something touches the middle of a bridge: it takes the bridge's height
        elif len(v) == 1: A = reach(q) if others else G; z = m if others and m is not None and abs(m - A) < 2.5 else A
        else: z = m if m is not None else max(reach(q), G)
        goal[q] = max(z, G)
    for _ in range(60):                                      # no impossible grades between the points of a bridge: the higher one gives way
        moved = 0
        for i, o in R.items():
            if o[5]: continue
            K = [k for k in sorted(o[2]) if node(o[1][k]) in goal]
            for a, b in zip(K, K[1:]):
                p, q = node(o[1][a]), node(o[1][b]); lim = .08 * (o[0][b] - o[0][a]) + .2
                for hi, lo in ((p, q), (q, p)):
                    if goal[hi] - goal[lo] > lim:
                        z = max(goal[lo] + lim, ground(*hi))
                        if z < goal[hi] - .01: goal[hi] = z; moved += 1
        if not moved: break
    for i, o in R.items():
        S, P, V, G, Z, river = o; K = [(S[k], goal[node(P[k])], Z[k]) for k in sorted(V) if node(P[k]) in goal]
        if river or not K: continue
        for k, s in enumerate(S):
            if s <= K[0][0] or len(K) == 1: near = [K[0]] if s <= K[0][0] else [K[-1]]
            elif s >= K[-1][0]: near = [K[-1]]
            else: near = next([a, b] for a, b in zip(K, K[1:]) if a[0] <= s <= b[0])
            if len(near) == 1: chord, d = near[0][1], near[0][1] - near[0][2]; u = abs(s - near[0][0])
            else: (a, za, ma), (b, zb, mb) = near; f = (s - a) / ((b - a) or 1); chord = za + (zb - za) * f; d = (za - ma) + ((zb - mb) - (za - ma)) * f; u = min(s - a, b - s)
            z = Z[k] + d if known[i][k] else chord; Z[k] = max(G[k], min(max(z, chord - .03 * u), chord + .05 * u))
    # Bridges that cross another road: free height below them.
    floor, tight, crossing = {}, 0, collections.defaultdict(list)
    for i, (t, p) in ways.items():
        if i in skip: continue
        for k, (a, b) in enumerate(zip(p, p[1:])):
            for gx in range(int(min(a[0], b[0]) // 40), int(max(a[0], b[0]) // 40) + 1):
                for gy in range(int(min(a[1], b[1]) // 40), int(max(a[1], b[1]) // 40) + 1): crossing[gx, gy].append((i, a, b))
    num0 = lambda v: float(v) if str(v or "").lstrip("-").replace(".", "", 1).isdigit() else 0
    def height(j, x, y):
        if j not in R: return ground(x, y)
        S, P, V, G, Z, _ = R[j]; k = min(range(len(P)), key=lambda k: (P[k][0] - x) ** 2 + (P[k][1] - y) ** 2); return Z[k]
    def rank(i): t = ways[i][0]; return (num0(t.get("layer")) or (1 if isbridge(t) else 0), isbridge(t), i in R)
    need = {}
    for i, (S, P, V, G, Z, river) in R.items():
        if river or not isbridge(ways[i][0]): continue
        done = set()
        for k in range(1, len(P)):
            a, b = P[k - 1], P[k]
            for gx in {int(a[0] // 40), int(b[0] // 40)}:
                for gy in {int(a[1] // 40), int(b[1] // 40)}:
                    for j, c, d in crossing[gx, gy]:
                        if j == i or (j, k) in done or rank(j) >= rank(i): continue
                        r = (b[0] - a[0], b[1] - a[1]); q = (d[0] - c[0], d[1] - c[1]); det = r[0] * q[1] - r[1] * q[0]
                        if abs(det) < 1e-6: continue
                        u = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / det; v = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / det
                        if not (0 <= u <= 1 and 0 <= v <= 1): continue
                        x, y = a[0] + r[0] * u, a[1] + r[1] * u
                        if abs(det) < .26 * math.hypot(*r) * math.hypot(*q): continue          # lanes that merge, not a crossing
                        if any(j in at[node(P[m])] and abs(S[m] - S[k]) < 60 for m in V): continue
                        done.add((j, k)); kind = ways[j][0]["highway"]; free = 2.6 if kind in ("footway", "path", "pedestrian", "cycleway", "track") else 4.2 if kind in SHORT else CLEAR
                        z = height(j, x, y) + free + (.5 if ways[i][0]["highway"] in SHORT else DECK); have = Z[k - 1] + (Z[k] - Z[k - 1]) * u
                        if z > have + .1:
                            tight += 1; half = (WIDE[kind] / 2 + 1) / max(.35, abs(det) / (math.hypot(*r) * math.hypot(*q))); z = min(z, have + 7)
                            for m in range(len(P)):
                                if abs(S[m] - (S[k - 1] + (S[k] - S[k - 1]) * u)) <= half + STEP: need[i, m] = max(need.get((i, m), -99), z)
    for (i, m), z in need.items():
        S, P, V, G, Z, _ = R[i]; floor[i, m] = z
        for k in range(len(S)): Z[k] = max(Z[k], z - SHORT.get(ways[i][0]["highway"], .05) * abs(S[k] - S[m]))
    print("bridges too low over another road, raised:", tight, flush=True)
    # Ramps: ground roads that meet a high point come down from it.
    top = {}; heap = []
    for q in seen:
        z = max(R[i][4][k] for i, k in seen[q])
        if z - ground(*q) > .3: heapq.heappush(heap, (-z, q)); top[q] = z
    new, low = {}, set()
    while heap:
        z, q = heapq.heappop(heap); z = -z
        if z < top.get(q, 0) - .01: continue
        for i in at[q]:
            if i in R: continue
            if i not in lines: S, P, V = line(ways[i][1]); lines[i] = (S, P, V, [ground(*p) for p in P])
            S, P, V, G = lines[i]; slope = SHORT.get(ways[i][0]["highway"], RAMP)
            if slope != RAMP:                           # too short to climb there: it passes below and stays on the ground
                k0 = next(k for k in V if node(P[k]) == q); far = max(S[k0], S[-1] - S[k0])
                if far * slope < z - G[k0] and i not in new: low.add((i, q)); continue
            o = new.setdefault(i, list(G))
            for k0 in [k for k in V if node(P[k]) == q]:
                for k in range(len(S)): o[k] = max(o[k], z - slope * abs(S[k] - S[k0]))
                for k in V:
                    y, p = z - slope * abs(S[k] - S[k0]), node(P[k])
                    if y > G[k] + .3 and y > top.get(p, -99) + .05: top[p] = y; heapq.heappush(heap, (-y, p))
    ramps = 0
    for i, Z in new.items():
        S, P, V, G = lines[i]
        if max(z - h for z, h in zip(Z, G)) > .3: R[i] = [S, P, V, G, Z, False]; ramps += 1
    # Raised roads met by a ramp from another road take that height too, until every shared point agrees.
    where = collections.defaultdict(list)
    for i, o in R.items():
        for k in o[2]: where[node(o[1][k])].append((i, k))
    for q, v in where.items():
        if len(v) > 1:
            z = max(R[i][4][k] for i, k in v)
            if any(R[i][4][k] < z - .02 for i, k in v): heapq.heappush(heap, (-z, q)); top[q] = z
    while heap:
        z, q = heapq.heappop(heap); z = -z
        if z < top.get(q, 0) - .01: continue
        for i, k0 in where[q]:
            S, P, V, G, Z, _ = R[i]
            if Z[k0] >= z - .02: continue
            up = z - Z[k0]
            for k in range(len(S)): Z[k] = max(Z[k], min(z, Z[k] + up) - .08 * abs(S[k] - S[k0])) if k != k0 else z
            for k in V:
                p = node(P[k])
                if len(where[p]) > 1 and Z[k] > min(R[j][4][m] for j, m in where[p]) + .02 and Z[k] > top.get(p, -99): top[p] = Z[k]; heapq.heappush(heap, (-Z[k], p))
    # A ramp that ends at nothing comes down all the way, as steeply as its length needs.
    for i, (S, P, V, G, Z, _) in R.items():
        for e, step in ((0, 1), (len(P) - 1, -1)):
            if len(at[node(P[e])]) == 1 and Z[e] - G[e] > .1:
                near = next((k for k in (range(1, len(P)) if step > 0 else range(len(P) - 2, -1, -1)) if k in V and any(j != i for j in at[node(P[k])])), len(P) - 1 - e); L = abs(S[near] - S[e]) or 1; reach = min(L, max(20, (Z[e] - G[e]) / .08)); d = Z[e] - G[e]
                k = e
                while 0 <= k < len(P) and abs(S[k] - S[e]) < reach: Z[k] = max(G[k], Z[k] - d * (1 - abs(S[k] - S[e]) / reach)); k += step
    # Ease jolts in the measured heights between the points that have to stay.
    for i, (S, P, V, G, Z, c) in R.items():
        if ways[i][0]["highway"] in SHORT or c: continue
        fixed = {k for k in V if len(at[node(P[k])]) > 1} | {0, len(P) - 1}
        for _ in range(400):
            hit = [k for k in range(1, len(Z)) if abs(Z[k] - Z[k - 1]) > .085 * (S[k] - S[k - 1]) and max(Z[k] - G[k], Z[k - 1] - G[k - 1]) > .5]
            if not hit: break
            for k in {m for h in hit for m in (h - 1, h)} - fixed: Z[k] = max(G[k], (Z[k - 1] + Z[k + 1]) / 2)
    steep = sum(ways[i][0]["highway"] not in SHORT and any(abs(b - a) > .16 * (t - s) + .3 and max(a - g, b - h) > 1 for a, b, s, t, g, h in zip(o[4], o[4][1:], o[0], o[0][1:], o[3], o[3][1:])) for i, o in R.items())
    if "--list" in sys.argv:
        for i, (S, P, V, G, Z, _) in R.items():
            b = max(range(1, len(S)), key=lambda k: abs(Z[k] - Z[k - 1]) / max(3, S[k] - S[k - 1])); q = abs(Z[b] - Z[b - 1]) / max(3, S[b] - S[b - 1])
            if q > .15 and Z[b] - G[b] > 1 and ways[i][0]["highway"] not in SHORT: print("STEEP", i, ways[i][0].get("name"), ways[i][0]["highway"], round(q, 2), [round(v) for v in P[b]], "len", round(S[-1]), "above ground", round(Z[b] - G[b], 1), round(Z[b - 1] - G[b - 1], 1), "measured" if i in old else "ramp")
    print("ramps added:", ramps, " roads with a stretch over 16 percent:", steep, " After:", loose(), flush=True)

    for i, (S, P, V, G, Z, river) in R.items():              # the ground must not come through at the edges of the road
        h = WIDE[ways[i][0]["highway"]] / 2
        if river: continue
        for k in range(1, len(P) - 1):
            a, b = P[k - 1], P[k + 1]; L = math.dist(a, b) or 1; nx, ny = -(b[1] - a[1]) / L * h, (b[0] - a[0]) / L * h
            top = max(ground(P[k][0] + nx * f, P[k][1] + ny * f) for f in (-1, -.5, .5, 1)) - .12
            if G[k] < top: floor[i, k] = max(floor.get((i, k), -99), min(top, G[k] + .9, G[k] + .04 * min(S[k], S[-1] - S[k])))
    print("change of grade per 6 m, percent (middle, 95, 99, 99.9 of 100 points), before / after, points beside another road:", *smooth(R, ways, at, node, floor), flush=True)
    centre_lines(R, ways)
    for i in [i for i, o in R.items() if max(z - h for z, h in zip(o[4], o[3])) <= .3]: del R[i]          # back on the ground: drawn as ordinary streets
    per = collections.defaultdict(list); cell = lambda a, b: f"{math.floor((38.627 + (a[1] + b[1]) / 2 / KY) / .005)}_{math.floor((-90.191 + (a[0] + b[0]) / 2 / KX) / .0064)}"
    num = lambda v: float(v) if str(v or "").replace(".", "", 1).isdigit() else 0
    for i, (S, P, V, G, Z, _) in sorted(R.items()):
        t = ways[i][0]; m = meta.get(i); k = t["highway"]; usual = max(WIDE[k], num(t.get("lanes")) * 3.5 if k != "footway" else 0)
        head = {q: v for q, v in m.items() if q != "pts"} if m else {"id": i, "kind": k, "bridge": bool(t.get("bridge")), "width": usual, "tags": {q: t[q] for q in ("name", "lanes", "oneway") if q in t}}
        if i in TAGS: head["bridge"] = isbridge(t)
        head["width"] = round(road_width(t, usual), 1); head.pop("own", None); own = [385, 9999] if i == BIKE else OWN.get(t.get("bridge:name")) or OWN.get(t.get("name"))
        if own and t.get("bridge"): head["own"] = own
        pts = [[round(x, 1), round(y, 1), round(max(0, z - h), 2), round(h + datum, 2)] for (x, y), h, z in zip(P, G, Z)]; run, was = [], None
        for a, b in zip(pts, pts[1:]):
            c = cell(a, b)
            if c != was:
                if len(run) > 1: per[was].append({**head, "pts": run})
                run, was = [a], c
            run.append(b)
        if len(run) > 1: per[was].append({**head, "pts": run})
    beyond = neighbours(R, ways, skip, ground, datum, road_width)
    some = next(iter(files.values())); lost = 0
    for c in set(files) | set(per) | {c for c in beyond if (ROOT / "data/derived/lidar" / f"{c}.json").exists()}:
        if c not in files and not (ROOT / "data/derived/lidar" / f"{c}.json").exists(): lost += 1; continue
        rail = [r for r in files.get(c, {}).get("roads", []) if r["id"] not in ways and not any(sum(beside(q, l) for q in r["pts"]) > .6 * len(r["pts"]) for l in RAILS)]
        (F / f"{c}.json").write_text(json.dumps({"dataset": files.get(c, some).get("dataset"), "made_by": "scripts/lidar.py raised_roads(), joined up by scripts/decks.py", "roads": rail + per.get(c, []), "near": beyond.get(c, [])}, separators=(",", ":")))
    (D / "raised.json").write_text(json.dumps(sorted(skip | set(R)))); print("cells outside the detailed area:", lost)


if __name__ == "__main__":
    main("--check" in sys.argv)
