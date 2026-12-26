"""The whole Mississippi inside the map, from the USGS bare-earth elevation grid, where water is dead flat.

  python scripts/river.py      (after scripts/city_ground.py and scripts/city.py; standard library only)

Also removes lidar shapes that stand on the water.

The old pieces came from map cells and stopped between them. The survey flew the two banks on different days, so its water
stands about 4 m higher on the Illinois side; the level used here is that of the St. Louis side (measured in long flat
stretches, straight lines between them: LEVEL). Replaces the Mississippi pieces in data/city/water.json and lowers the river
bed in data/city/ground.bin.gz to half a metre under that level so the bank step in the survey does not stick out.
"""
import array, collections, gzip, itertools, json, math, pathlib, struct, sys
D = pathlib.Path(__file__).resolve().parent.parent / "data/city"; g = json.loads((D / "ground.json").read_text())
LEVEL = [[-11317, 5.25], [-9139, 5.5], [-7687, 5.7], [-6235, 6.05], [-4783, 6.3], [-3331, 6.4], [-1879, 6.5], [1751, 6.6], [3203, 6.8], [5381, 7.05], [8285, 7.75], [10463, 8.35], [11915, 8.75], [13367, 9.2], [15545, 11.05], [16975, 11.2]]
# West bank by Chain of Rocks, where the survey is flat over the waterworks and houses too: a line kept just east of the
# buildings, Riverview Drive and the trail in OpenStreetMap. Estimated.
BANK = [[13450, 165], [13690, 325], [13950, 430], [14210, 700], [14450, 745], [14640, 765], [14810, 855], [15000, 860], [15236, 870], [15345, 915], [15560, 950], [15800, 1130]]
KX, KY = 111320 * math.cos(math.radians(38.627)), 110950; nx, ny = g["nx"], g["ny"]
x0, y0 = (g["cols"][0] * .0064 + 90.191) * KX, (g["rows"][0] * .005 - 38.627) * KY; sx, sy = .0064 * KX / g["per"], .005 * KY / g["per"]


def level(y):
    for (a, p), (b, q) in zip(LEVEL, LEVEL[1:]):
        if y <= b: return p + (q - p) * max(0, (y - a) / (b - a))
    return LEVEL[-1][1]


def thin(r, t):                                          # Douglas-Peucker on a closed ring
    def go(p, q):
        st, keep = [(p, q)], {p, q}
        while st:
            p, q = st.pop(); (ax, ay), (bx, by) = r[p], r[q % len(r)]; L = math.hypot(bx - ax, by - ay) or 1; w, m = 0, None
            for n in range(p + 1, q):
                d = abs((r[n][0] - ax) * (by - ay) - (r[n][1] - ay) * (bx - ax)) / L
                if d > w: w, m = d, n
            if w > t: keep.add(m); st += [(p, m), (m, q)]
        return keep
    h = max(range(len(r)), key=lambda n: math.dist(r[0], r[n])); return [r[n] for n in sorted((go(0, h) | go(h, len(r))) - {len(r)})]


def main():
    a = array.array("H"); a.frombytes(gzip.decompress((D / "ground.bin.gz").read_bytes()))
    full = [[v & 65535 for v in itertools.accumulate(a[j * nx:(j + 1) * nx])] for j in range(ny)]
    S = 2; i0 = int((-7500 - x0) / sx) // S * S; Z = [r[i0::S] for r in full[::S]]; NY, NX = len(Z), len(Z[0])
    # Dead flat both ways, and part of a long flat run in its row or column.
    flat = [bytearray(NX) for _ in range(NY)]
    for lines, put in ((Z, lambda j, i: (j, i)), (list(zip(*Z)), lambda j, i: (i, j))):
        for j, r in enumerate(lines):
            st = 0
            for i in range(1, len(r) + 1):
                if i == len(r) or abs(r[i] - r[i - 1]) > 1:
                    if i - st >= 8 and 80 < r[st] < 320:
                        for k in range(st, i): p, q = put(j, k); flat[p][q] += 1
                    st = i
    core = [bytearray(1 if v == 2 else 0 for v in r) for r in flat]
    def spread(m, r, to):                                # grow (to=1) or shrink (to=0) a mask by r samples
        for lines in (0, 1):
            m = [bytearray(v) for v in zip(*m)]
            for k, row in enumerate(m):
                o = bytearray(row); n = len(row)
                for i in range(n):
                    if row[i] == to and not (row[max(0, i - 1)] == to and row[min(n - 1, i + 1)] == to):
                        for q in range(max(0, i - r), min(n, i + r + 1)): o[q] = to
                m[k] = o
        return m
    wide = spread(spread(core, 3, 1), 3, 0)              # closes the seams between survey days, keeps the banks
    J, I = round((300 - y0) / sy / S), round((1000 - x0) / sx - i0) // S; assert core[J][I], "no water where the river is downtown"
    river = [bytearray(NX) for _ in range(NY)]; Q = collections.deque([(J, I)]); river[J][I] = 1; n = 0
    while Q:
        j, i = Q.popleft(); n += 1
        for p, q in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
            if 0 <= p < NY and 0 <= q < NX and wide[p][q] and not river[p][q]: river[p][q] = 1; Q.append((p, q))
    seen = [bytearray(r) for r in river]                 # specks inside the river (bridge piers, survey ripples) count as water
    for j in range(1, NY - 1):
        for i in range(1, NX - 1):
            if seen[j][i] or not river[j][i - 1]: continue
            C = [(j, i)]; seen[j][i] = 1; k = 0
            while k < len(C):
                b, c = C[k]; k += 1
                for p, q in ((b + 1, c), (b - 1, c), (b, c + 1), (b, c - 1)):
                    if 0 <= p < NY and 0 <= q < NX and not seen[p][q]: seen[p][q] = 1; C.append((p, q))
            if len(C) < 230:
                for b, c in C: river[b][c] = 1
    for j in range(NY):
        y = y0 + j * S * sy
        for (a0, p0), (b0, q0) in zip(BANK, BANK[1:]):
            if a0 <= y < b0:
                for i in range(max(0, min(NX, round((p0 + (q0 - p0) * (y - a0) / (b0 - a0) - x0) / sx - i0) // S))): river[j][i] = 0
    # Bank line: half way in a small blur of the mask.
    B = [[0.0] * (NX + 2) for _ in range(NY + 2)]
    for j in range(NY):
        lo, hi = max(0, j - 1), min(NY, j + 2)
        for i in range(NX): B[j + 1][i + 1] = sum(river[p][q] for p in range(lo, hi) for q in range(max(0, i - 1), min(NX, i + 2))) / 9
    T = .5; seg = {}
    for j in range(NY + 1):
        for i in range(NX + 1):
            c = (B[j][i] > T, B[j][i + 1] > T, B[j + 1][i + 1] > T, B[j + 1][i] > T)
            if all(c) or not any(c): continue
            e = ((j, i, 0, 1), (j, i + 1, 1, 0), (j + 1, i, 0, 1), (j, i, 1, 0))
            for k in range(4):                           # leave the water over edge k, come back over edge m
                if c[k] and not c[(k + 1) % 4]:
                    m = (k + 1) % 4
                    while not c[(m + 1) % 4]: m = (m + 1) % 4
                    seg[e[k]] = e[m]
    pt = lambda e: (lambda j, i, dj, di: (lambda t: (round(x0 + (i0 + (i - 1 + di * t) * S) * sx, 1), round(y0 + (j - 1 + dj * t) * S * sy, 1)))((T - B[j][i]) / (B[j + dj][i + di] - B[j][i])))(*e)
    loops = []
    while seg:
        s, k = seg.popitem(); L = [s]
        while k != s and k in seg: L.append(k); k = seg.pop(k)
        loops.append([pt(e) for e in L])
    area = lambda r: sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(r, r[1:] + r[:1])) / 2
    loops.sort(key=lambda l: -abs(area(l))); outer = thin(loops[0], 3); holes = [thin(l, 3) for l in loops[1:] if abs(area(l)) > 2500 and area(l) * area(loops[0]) < 0]
    if area(outer) < 0: outer.reverse(); holes = [h[::-1] for h in holes]
    w = json.loads((D / "water.json").read_text()); w["water"] = [q for q in w["water"] if "Mississippi" not in (q["name"] or "")] + [{"name": "Mississippi River", "level": None, "outer": outer, "holes": [h for h in holes if len(h) > 3]}]
    w["river_level"] = LEVEL; w["river_source"] = "USGS 3DEP bare-earth elevation (public domain), traced by scripts/river.py"; (D / "water.json").write_text(json.dumps(w, separators=(",", ":")))
    low = 0
    for j in range(ny):
        m = river[min(NY - 1, j // S)]; bed = round((level(y0 + j * sy) - .5) / g["unit_m"]); r = full[j]
        for i in range(i0, nx):
            if m[min(NX - 1, (i - i0) // S)] and r[i] != bed: r[i] = bed; low += 1
    out = array.array("H")
    for r in full: out.append(r[0]); out.extend((r[i] - r[i - 1]) & 65535 for i in range(1, nx))
    (D / "ground.bin.gz").write_bytes(gzip.compress(out.tobytes(), 9, mtime=0))
    if len(sys.argv) > 1: json.dump([x0 + i0 * sx, y0, S * sx, S * sy, [bytes(r).hex() for r in river]], open(sys.argv[1], "w"))   # the mask, for other tools
    xs, ys = zip(*outer); print(f"river {area(outer) / 1e6:.1f} km2 before islands, {len(outer)} points, {len(holes)} islands {sum(abs(area(h)) for h in holes) / 1e6:.1f} km2; x {min(xs):.0f}..{max(xs):.0f}, y {min(ys):.0f}..{max(ys):.0f}; bed samples {low}")

    clear(lambda x, y: (lambda j, i: 0 <= j < NY and 0 <= i < NX and river[j][i])(round((y - y0) / sy) // S, (round((x - x0) / sx) - i0) // S))


def clear(wet):
    """Barges and boats that the lidar step took for buildings: remove them, near and far. Trees on the water too."""
    gone, boats, R = 0, [], D.parent / "derived"
    for f in sorted((R / "footprints").glob("*.json")):
        d = json.loads(f.read_text()); keep = []
        for e in d["elements"]:
            p = [((q[1] if isinstance(q, list) else q["lon"]), (q[0] if isinstance(q, list) else q["lat"])) for q in e.get("geometry", [])]; p = [((a + 90.191) * KX, (b - 38.627) * KY) for a, b in p]
            if (e.get("tags") or {}).get("found") == "lidar" and p and sum(map(lambda q: bool(wet(*q)), p)) > .3 * len(p): gone += 1; xs, ys = zip(*p); boats.append([round(sum(xs) / len(p)), round(sum(ys) / len(p)), round(max(xs) - min(xs)), round(max(ys) - min(ys))])
            else: keep.append(e)
        if len(keep) < len(d["elements"]): d["elements"] = keep; f.write_text(json.dumps(d, separators=(",", ":")))
    trees = 0
    for f in sorted((R / "trees").glob("*.json")):
        d = json.loads(f.read_text())
        if "trees_x_y_height" not in d: continue
        k = [q for q in d["trees_x_y_height"] if not wet(q[0], q[1])]
        if len(k) < len(d["trees_x_y_height"]): trees += len(d["trees_x_y_height"]) - len(k); d["trees_x_y_height"] = k; f.write_text(json.dumps(d, separators=(",", ":")))
    org = lambda i, j: ((j * .0064 + 90.191) * KX, (i * .005 - 38.627) * KY); far = []
    for name in ("far.bin.gz", "far-trees.bin.gz"):
        b = gzip.decompress((D / name).read_bytes()); o, k, n0 = bytearray(), 0, 0
        while k < len(b):
            i, j, n = struct.unpack_from("<hhh", b, k); k += 6; X, Y = org(i, j); rec = []
            for _ in range(n):
                if "trees" in name: v = struct.unpack_from("<hhh", b, k); size = 6; bad = wet(X + v[0] / 10, Y + v[1] / 10)
                else: m = struct.unpack_from("<h", b, k)[0]; size = 8 + 4 * m; v = struct.unpack_from(f"<{2 * m}h", b, k + 8); bad = sum(bool(wet(X + v[q] / 10, Y + v[q + 1] / 10)) for q in range(0, 2 * m, 2)) > .3 * m and not (m < 12 and max(v[::2]) - min(v[::2]) < 160 and max(v[1::2]) - min(v[1::2]) < 160)
                if bad: n0 += 1
                else: rec.append(b[k:k + size])
                k += size
            o += struct.pack("<hhh", i, j, len(rec)) + b"".join(rec)
        (D / name).write_bytes(gzip.compress(bytes(o), 9, mtime=0)); far.append(n0)
    print("removed", gone, "false buildings,", trees, "false trees; far blocks and trees", far)
    if boats: (D / "false-boats.json").write_text(json.dumps({"source": "2017 USGS lidar shapes that stood on the river: centre x, y, size. Barges or boats on the survey day.", "shapes": sorted(boats)}, separators=(",", ":")))


if __name__ == "__main__": main()
