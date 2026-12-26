"""List mapped buildings in a box: middle, size, wing width, id, name, lidar height. Run from the project folder.
  python tools/buildings.py -10880 1880 -9500 2590 [smallest area]        (x0 y0 x1 y1, metres from 38.627 N 90.191 W)
"""
import glob, json, math, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
KX, KY = 111320 * math.cos(math.radians(38.627)), 110950
def xy(p):
    la, lo = (p["lat"], p["lon"]) if isinstance(p, dict) else p[:2]
    return (lo + 90.191) * KX, (la - 38.627) * KY
def near(name, x0, y0, x1, y1):
    i, j = map(int, name.split("_")); lo, la = (j * .0064 + 90.191) * KX, (i * .005 - 38.627) * KY
    return x0 - 1200 < lo < x1 + 600 and y0 - 1200 < la < y1 + 600
def load(x0, y0, x1, y1):
    E, L = {}, {}
    for f in (ROOT / "data/tiles").glob("7*_-*.json"):
        if near(f.stem, x0, y0, x1, y1):
            for e in json.load(open(f, encoding="utf8"))["elements"]: E[(e["type"], e["id"])] = e
    for f in (ROOT / "data/derived/lidar").glob("7*_-*.json"):
        if near(f.stem, x0, y0, x1, y1): L.update(json.load(open(f, encoding="utf8")).get("buildings") or {})
    return E, L
def outline(e):
    g = e.get("geometry")
    if not g: g = max((m.get("geometry") or [] for m in e.get("members", []) if m.get("role") != "inner"), key=len, default=[])
    return [xy(p) for p in g if p]
def height(l):
    if not l: return ""
    return f"h {l.get('h')}" + (f" eave {l['eave']}" if "eave" in l else "") + f" ({l.get('t')})"
if __name__ == "__main__":
    x0, y0, x1, y1 = map(float, sys.argv[1:5]); least = float(sys.argv[5]) if len(sys.argv) > 5 else 150; E, L = load(x0, y0, x1, y1); O = []
    for (ty, i), e in E.items():
        t = e.get("tags") or {}
        if not t.get("building"): continue
        g = outline(e)
        if len(g) < 4: continue
        x, y = sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)
        if not (x0 < x < x1 and y0 < y < y1): continue
        ring = list(zip(g, g[1:] + g[:1])); A = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in ring)) / 2; U = sum(math.dist(a, b) for a, b in ring)
        if A >= least: k = ty[0] + str(i); O.append((-A, f"{x:.0f},{y:.0f}", f"{A:.0f} m2", f"wing {2 * A / U:.0f} m", k, t.get("name", ""), len(g), height(L.get(k))))
    for o in sorted(O): print(*o[1:], sep="  ")
