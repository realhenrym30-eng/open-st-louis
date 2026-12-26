"""Turn mapped outlines plus lidar into measured building blocks for hand-made models. Run from the project folder.
  python tools/massing.py x0 y0 deg key...          prints one JSON line per building, in a model's own axes (u, v, metres)
Each building: ring (outline), a (its own angle), g (ground), blocks: [u0, u1, v0, v1, ridge axis, eave, ridge] in the
building's own turned axes, biggest first. axis '-' is a flat roof at the first height. tall: spots well above their block.
Outline: OpenStreetMap. Heights: 2017 USGS lidar, above the ground it recorded. No lidar: blocks have null heights."""
import json, math, sys
import buildings as b

def inside(p, r):
    q = False
    for a, d in zip(r, r[1:] + r[:1]):
        if (a[1] > p[1]) != (d[1] > p[1]) and p[0] < (d[0] - a[0]) * (p[1] - a[1]) / (d[1] - a[1]) + a[0]: q = not q
    return q

def height_at(l):
    """Function (x, y) -> metres above ground, or None."""
    if not l or l.get("t") == "absent": return None
    if l["t"] == "surface":
        ca, sa = math.cos(l["a"]), math.sin(l["a"])
        def f(x, y):
            i, j = round((x * ca + y * sa - l["u0"]) / l["s"]), round((-x * sa + y * ca - l["v0"]) / l["s"])
            return l["dm"][j * l["nx"] + i] / 10 if 0 <= i < l["nx"] and 0 <= j < l["ny"] else None
        return f
    L = l["layers"]
    def f(x, y):
        h = L[0]["top"]
        for q in L[1:]:
            for poly in q["rings"]:
                if inside((x, y), [tuple(p) for p in poly[0]]) and not any(inside((x, y), [tuple(p) for p in o]) for o in poly[1:]): h = q["top"]
        return h
    return f

def med(v, k=.5): v = sorted(v); return v[min(len(v) - 1, int(len(v) * k))] if v else None

def blocks(ring, H, least=3.2, most=9):
    """Cover a mostly right-angled outline with its biggest rectangles, so crossing roofs meet by themselves."""
    A = max(zip(ring, ring[1:] + ring[:1]), key=lambda e: math.dist(*e)); w = {}
    for p, q in zip(ring, ring[1:] + ring[:1]): t = round(math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) % 90, 0); w[t] = w.get(t, 0) + math.dist(p, q)
    best = max(w, key=lambda t: sum(v for s, v in w.items() if min(abs(s - t), 90 - abs(s - t)) <= 2)); near = [(s, v) for s, v in w.items() if min(abs(s - best), 90 - abs(s - best)) <= 2]
    deg = sum((s if abs(s - best) < 45 else s - 90 if s > best else s + 90) * v for s, v in near) / sum(v for _, v in near); deg = deg - 90 if deg > 45 else deg
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); R = [(x * c + y * s, -x * s + y * c) for x, y in ring]
    def axis(k):   # wall lines, set by the longest wall near each; jogs under 1.3 m are ignored
        w = {}
        for p, q in zip(R, R[1:] + R[:1]):
            if abs(p[k] - q[k]) < .35 and math.dist(p, q) > .8: x = round((p[k] + q[k]) / 2, 1); w[x] = w.get(x, 0) + math.dist(p, q)
        o = []
        for x in sorted(w, key=lambda x: -w[x]):
            if all(abs(x - y) > 1.3 for y in o): o.append(x)
        return sorted(o) if len(o) > 1 else [min(p[k] for p in R), max(p[k] for p in R)]
    U, V = axis(0), axis(1)
    ok = [[sum(inside((U[i] + (U[i + 1] - U[i]) * a, V[j] + (V[j + 1] - V[j]) * z), R) for a in (.2, .5, .8) for z in (.2, .5, .8)) >= 6 for j in range(len(V) - 1)] for i in range(len(U) - 1)]
    left = {(i, j) for i in range(len(U) - 1) for j in range(len(V) - 1) if ok[i][j]}; cell = lambda i, j: (U[i + 1] - U[i]) * (V[j + 1] - V[j]); total = sum(cell(*q) for q in left) or 1; out = []
    rects = []
    for i0 in range(len(U) - 1):
        for j0 in range(len(V) - 1):
            j1 = len(V) - 1
            for i1 in range(i0 + 1, len(U)):
                k = j0
                while k < j1 and ok[i1 - 1][k]: k += 1
                j1 = k
                if j1 == j0: break
                rects.append((i0, i1, j0, j1))
    while left and len(out) < most:
        def gain(r): return sum(cell(i, j) for i in range(r[0], r[1]) for j in range(r[2], r[3]) if (i, j) in left)
        r = max(rects, key=gain); g = gain(r)
        if g < max(8, total * .012): break
        left -= {(i, j) for i in range(r[0], r[1]) for j in range(r[2], r[3])}; u0, u1, v0, v1 = U[r[0]], U[r[1]], V[r[2]], V[r[3]]
        if min(u1 - u0, v1 - v0) < least and g < 60: continue
        out.append([u0, u1, v0, v1])
    B, tall = [], []
    for u0, u1, v0, v1 in out:
        if not H: B.append([round(q, 1) for q in (u0, u1, v0, v1)] + ["-", None, None]); continue
        g = [(u, v, H(u * c - v * s, u * s + v * c)) for u in frange(u0 + .5, u1) for v in frange(v0 + .5, v1)]; g = [q for q in g if q[2] is not None]
        if not g: B.append([round(q, 1) for q in (u0, u1, v0, v1)] + ["-", None, None]); continue
        def slope(k, lo, hi):   # fit: height falls evenly from the middle line to both walls
            m, half = (lo + hi) / 2, (hi - lo) / 2; near = med([q[2] for q in g if abs(q[k] - m) < half * .22]); edge = med([q[2] for q in g if .55 < 1 - (1 - abs(q[k] - m) / half) and .72 < abs(q[k] - m) / half < .92])
            return (near, edge, near - edge) if near is not None and edge is not None else (0, 0, -9)
        a, z = slope(1, v0, v1), slope(0, u0, u1); ax, (hi, lo, d) = max((("u", a), ("v", z)), key=lambda q: q[1][2] + (.8 if (q[0] == "u") == (u1 - u0 > v1 - v0) else 0))
        if d < 1.2: h = med([q[2] for q in g]); row = ["-", round(h, 1), None]
        else: k = d / (.82 - .11); row = [ax, round(max(1, hi + k * .11 - k), 1), round(hi + k * .11, 1)]
        B.append([round(q, 1) for q in (u0, u1, v0, v1)] + row); top = row[2] or row[1]
        for u, v, h in g:
            if h > top + 2.2 and not any(math.hypot(u - t[0], v - t[1]) < 5 for t in tall): tall.append([round(u, 1), round(v, 1), round(h, 1)])
    return round(deg, 1), B, tall[:8]

def frange(a, z):
    while a < z: yield a; a += 1

def work(E, L, x0, y0, deg, key):
    """One building in the axes of a model standing at x0, y0 and turned by deg."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); e = E[("way" if key[0] == "w" else "relation", int(key[1:].split(".")[0]))]
    g = b.outline(e); g = g[:-1] if math.dist(g[0], g[-1]) < .1 else g; r = [((x - x0) * c + (y - y0) * s, -(x - x0) * s + (y - y0) * c) for x, y in g]
    if sum(a[0] * d[1] - d[0] * a[1] for a, d in zip(r, r[1:] + r[:1])) < 0: r.reverse()
    l = L.get(key) or next((L[f'{key}.{i}'] for i in range(6) if f'{key}.{i}' in L), None); h = height_at(l); f = h and (lambda u, v: h(x0 + u * c - v * s, y0 + u * s + v * c)); a, B, tall = blocks(r, f)
    return {"key": key, "name": (e.get("tags") or {}).get("name", ""), "ring": [[round(u, 1), round(v, 1)] for u, v in r], "a": a, "blocks": B, "tall": tall, "g": (l or {}).get("g")}

GROUPS = {   # hand-made campus groups: file name -> where the model stands and which buildings are in it
  "campus": {
    "west": [-10450, 2400, "r1159116 w120125030 r12372248 w899660192 w112889068 w911296886 w44076776 w136596323 w44078280 w185357811 w111861293 w44077043 w112889073 w112889065 w911296894 w185357815 w185357809 w185357807 w185357810 w185357808 w916169745 w916169744"],
    "middle": [-10080, 2400, "w185357795 w697249228 w111861291 w112889074 w111861297 w111861292 w700923535 w112889069 w120125038 w112889064 w120125028 w120125039 w461391323 w111861298 w111861294 w120125029 w120125037 w120125041 w111861290 w111861296 w899660194 w899660193 w185357814 w44076461 w185357816 w75609430 w381112555"],
    "east": [-9720, 2330, "w44076320 w697027368 w185357805 w917590653 w846607742 w846607752 w846607745 w846607740 w120125032 w120125035 w120125031 w120125033 w120125036"],
    "south": [-10680, 2010, "w543845052 w185357800 w136596328 w136596334 w136596335 w543845059 w136596333 w543845047 w136596326 w136596325 w136596331 w136596327 w185357792 w185357787 w185357799 w185357789 w185357798 w543845050 w185357806 w75503648 w916171850 w1526824477"]},
}
def group(name):
    out = {}
    for g, (x0, y0, keys) in GROUPS[name].items():
        E, L = b.load(x0 - 900, y0 - 900, x0 + 900, y0 + 900); out[g] = {}
        for k in keys.split():
            r = work(E, L, x0, y0, -7, k); out[g][k] = r; print(g, k, r["name"], r["a"], r["blocks"], "tall", r["tall"][:4])
    p = b.ROOT / "viewer/landmarks" / f"{name}-data.js"; p.write_text("// Made by tools/massing.py. Outlines: OpenStreetMap. Heights: 2017 USGS lidar; null means the lidar has none.\nexport default " + json.dumps(out, separators=(",", ":")).replace("},\"", "},\n\"") + ";\n", encoding="utf8")

if __name__ == "__main__":
    if sys.argv[1] in GROUPS: group(sys.argv[1]); sys.exit()
    x0, y0, deg = map(float, sys.argv[1:4]); E, L = b.load(x0 - 900, y0 - 900, x0 + 900, y0 + 900)
    for k in sys.argv[4:]: print(json.dumps(work(E, L, x0, y0, deg, k), separators=(",", ":")))
