"""Make raised roads continuous over the whole map.

  python scripts/decks.py            # after lidar.py, city.py and river.py; rewrites data/derived/roads and data/city/raised.json
  python scripts/decks.py --check    # only counts loose ends, writes nothing

lidar.py measures raised roads one area at a time, so roads disagreed where areas meet, some pieces were missing, and
side roads stayed on the ground beside a high end. Here all roads are one network:
  1. every raised road gets one height profile along its whole mapped line (gaps are bridged in a straight line),
  2. roads that share a mapped point get one height there,
  3. a road that joins a high point from the ground ramps down from it at no more than 6 percent,
  4. a raised road that simply ends comes down to the ground.
Heights stay as measured by lidar except for the joins and ramps, and for the decks in RIVER, which are estimates:
there the lidar saw cables, trusses or water instead of the road.
"""
import array, collections, gzip, heapq, itertools, json, math, pathlib, sys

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
                if len(p) > 1: ways[e["id"]] = (t, [((a + 90.191) * KX, (b - 38.627) * KY) for a, b in p])
    return g, ground, ways


BRIDGES = {"musial": "Stan Musial Veterans Memorial Bridge", "king": "Doctor Martin Luther King Bridge", "mckinley": "McKinley Bridge", "poplar": "Bernard F. Dickmann Bridge", "oldchain": "Old Chain of Rocks Bridge", "newchain": "New Chain of Rocks Bridge"}

# Eastings between which viewer/landmarks/bridges.js draws its own piers, so the viewer leaves out its plain ones.
OWN = {"Stan Musial Veterans Memorial Bridge": [560, 9999], "Doctor Martin Luther King Bridge": [690, 9999], "McKinley Bridge": [470, 9999], "Bernard F. Dickmann Bridge": [440, 1105], "Old Chain of Rocks Bridge": [848, 9999], "New Chain of Rocks Bridge": [934, 9999]}
BIKE = 6412513   # the bikeway hung on the side of McKinley Bridge: it takes the bridge's height from its first pier

# Railway lines with models of their own in bridges.js (and Eads Bridge): the plain rail decks from the lidar are left out along them.
RAILS = [[(543, 285), (1307, 181)], [(18, 5165), (141, 5203), (640, 5358)],
         [(323, -1259), (1000, -1484)], [(323, -1257), (288, -1250), (234, -1254), (162, -1286), (106, -1339), (63, -1419), (43, -1519), (45, -1614), (-20, -1905), (-63, -2084)],
         [(323, -1257), (178, -1211), (14, -1154), (-68, -1115), (-155, -1062), (-234, -1012), (-269, -975), (-363, -855)]]


def beside(p, line, far=13):
    for a, b in zip(line, line[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]; m = min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
        if math.hypot(p[0] - a[0] - dx * m, p[1] - a[1] - dy * m) < far: return True
    return False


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
    listed = set(json.loads((D / "raised.json").read_text())); skip = listed - set(old)     # models of their own, or left flat on purpose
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
        if t.get("bridge") and title(t) in RIVER and i not in old: old[i] = []
    R = {}
    for i, parts in old.items():
        if i not in ways: continue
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

    def loose():
        n = collections.Counter()
        for i, (S, P, V, G, Z, _) in R.items():
            for k in V:
                nb = [j for j in at[node(P[k])] if j != i]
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
    # One height per shared point: the river decks decide where they take part, else the middle of what was measured there.
    seen = collections.defaultdict(list)
    for i, o in R.items():
        for k in o[2]: seen[node(o[1][k])].append((i, k))
    goal = {}
    for q, v in seen.items():
        a = [R[i][4][k] for i, k in v if R[i][5]] or [R[i][4][k] for i, k in v if known[i][k]] or [R[i][4][k] for i, k in v]; a.sort(); G = ground(*q)
        z = a[len(a) // 2] if len(a) % 2 else (a[len(a) // 2 - 1] + a[len(a) // 2]) / 2; others = [j for j in at[q] if j not in R]; ends = all(k in (0, len(R[i][1]) - 1) for i, k in v)
        if len(v) == 1 and not others and not ends: continue
        if len(v) == 1 and not others: z = G              # simply ends: come down
        elif z - G < 1.2 and others: z = G                # nearly on the ground beside a ground road
        goal[q] = max(z, G)
    # Two passes: end heights that would need an impossible grade over a short road give way, the lower end wins on non-bridges.
    for _ in range(40):
        moved = 0
        for i, o in R.items():
            K = [k for k in sorted(o[2]) if node(o[1][k]) in goal]
            for a, b in zip(K, K[1:]):
                p, q = node(o[1][a]), node(o[1][b]); L = o[0][b] - o[0][a]; lim = .08 * L + .2
                if goal[p] - goal[q] > lim and not o[5]: goal[q] = goal[p] - lim; moved += 1
                elif goal[q] - goal[p] > lim and not o[5]: goal[p] = goal[q] - lim; moved += 1
        if not moved: break
    for i, o in R.items():
        S, P, V, G, Z, _ = o; K = [(S[k], goal[node(P[k])] - Z[k]) for k in sorted(V) if node(P[k]) in goal]
        if not K: continue
        for k in range(len(Z)):
            s = S[k]
            if s <= K[0][0]: d = K[0][1]
            elif s >= K[-1][0]: d = K[-1][1]
            else: d = next(u + (v - u) * (s - a) / ((b - a) or 1) for (a, u), (b, v) in zip(K, K[1:]) if a <= s <= b)
            Z[k] = max(G[k], Z[k] + d)
    # Ramps: ground roads that meet a high point come down from it.
    lines = {}; top = {}; heap = []
    for q, z in goal.items():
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
            if all(j == i for j in at[node(P[e])]) and Z[e] - G[e] > .1:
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

    centre_lines(R, ways)
    per = collections.defaultdict(list); cell = lambda a, b: f"{math.floor((38.627 + (a[1] + b[1]) / 2 / KY) / .005)}_{math.floor((-90.191 + (a[0] + b[0]) / 2 / KX) / .0064)}"
    num = lambda v: float(v) if str(v or "").replace(".", "", 1).isdigit() else 0
    for i, (S, P, V, G, Z, _) in sorted(R.items()):
        t = ways[i][0]; m = meta.get(i); k = t["highway"]
        head = {q: v for q, v in m.items() if q != "pts"} if m else {"id": i, "kind": k, "bridge": bool(t.get("bridge")), "width": max(WIDE[k], num(t.get("lanes")) * 3.5 if k != "footway" else 0), "tags": {q: t[q] for q in ("name", "lanes", "oneway") if q in t}}
        head.pop("own", None); own = [385, 9999] if i == BIKE else OWN.get(t.get("bridge:name")) or OWN.get(t.get("name"))
        if own and t.get("bridge"): head["own"] = own
        pts = [[round(x, 1), round(y, 1), round(max(0, z - h), 2), round(h + datum, 2)] for (x, y), h, z in zip(P, G, Z)]; run, was = [], None
        for a, b in zip(pts, pts[1:]):
            c = cell(a, b)
            if c != was:
                if len(run) > 1: per[was].append({**head, "pts": run})
                run, was = [a], c
            run.append(b)
        if len(run) > 1: per[was].append({**head, "pts": run})
    some = next(iter(files.values())); lost = 0
    for c in set(files) | set(per):
        if c not in files and not (ROOT / "data/derived/lidar" / f"{c}.json").exists(): lost += 1; continue
        rail = [r for r in files.get(c, {}).get("roads", []) if r["id"] not in ways and not any(sum(beside(q, l) for q in r["pts"]) > .6 * len(r["pts"]) for l in RAILS)]
        (F / f"{c}.json").write_text(json.dumps({"dataset": files.get(c, some).get("dataset"), "made_by": "scripts/lidar.py raised_roads(), joined up by scripts/decks.py", "roads": rail + per.get(c, [])}, separators=(",", ":")))
    (D / "raised.json").write_text(json.dumps(sorted(listed | set(R)))); print("cells outside the detailed area:", lost)


if __name__ == "__main__":
    main("--check" in sys.argv)
