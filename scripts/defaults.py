"""Which mapped buildings get a default model (viewer/landmarks/defaults.js): the most common kinds of places, found by name and tags.

Writes data/derived/defaults.json: { key: [kind, brand, x, y, deg] }, x/y the middle in map metres, deg the direction of the wall that looks at
the nearest street. Hand-built landmarks are left out, so are towers and names that only sound like one (a bank's garage, "Shell Building").
Run again after the map or viewer/landmarks/ changes."""
import json, math, re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]; KX, KY = 111320 * math.cos(math.radians(38.627)), 110950
# kind, brand, what the name must hold
BRANDS = [("gas", b, r) for b, r in dict(phillips66="phillips 66", quiktrip="quiktrip", circlek="circle k", bp=r"\bbp\b|amoco", seven="7-eleven", mobil=r"\bmobil\b|on the run", shell=r"^shell$|shell gas", conoco="conoco", zx=r"^zx$", gasmart=r"gas[- ]?mart|speedie gas|speedy gas|saaz", motomart="moto mart", loves="^love's", other=r"midwest petroleum|fuels?$|food & fuel|good trip|standard oil|energy express|crown food mart|zamani|^midwest$|costco gas").items()]
BRANDS += [("food", b, r) for b, r in dict(mcdonalds="mcdonald", tacobell="taco bell", burgerking="burger king", jack="jack in the box", whitecastle="white castle", wendys="wendy's", chickfila="chick-fil", sonic=r"^sonic", arbys="arby", hardees="hardee", popeyes="popeyes", kfc=r"^kfc", churchs="church's chicken", rallys="rally's", culvers="culver", canes="raising cane", steaknshake="steak '?n shake", lions="lion's choice", panda="panda express", chipotle="chipotle", imos="^imo's", dominos="domino", pizzahut="pizza hut", papajohns="papa john", subway="^subway", jimmyjohns="jimmy john", panera="panera|louis bread").items()]
BRANDS += [("coffee", b, r) for b, r in dict(starbucks="starbucks", dunkin="dunkin", sevenbrew="7 brew", scooters="scooter's coffee", other=r"\bcoffee\b").items()]
BRANDS += [("pharmacy", "walgreens", "walgreens"), ("pharmacy", "cvs", r"\bcvs\b")]
BRANDS += [("market", b, r) for b, r in dict(schnucks="schnucks", aldi="^aldi$", savealot="save-a-lot", dierbergs="dierbergs", other=r"supermarket$|food market|food outlet|m & l foods|winland foods|fairgrounds market|yours market|zee bee").items()]
BRANDS += [("bank", b, r) for b, r in dict(boa="^bank of america$", us=r"^u\.s\. bank$", pnc="^pnc bank$", regions="^regions bank$", simmons="simmons bank", commerce="^commerce bank$", other=r"\bbank\b|credit union|bankcentre").items()]
BRANDS += [("auto", b, r) for b, r in dict(autozone="autozone", oreilly="o'reilly auto", jiffy="jiffy lube", firestone="firestone", dobbs="dobbs", midas="midas", meineke="meineke", napa="napa auto", other=r"\bauto\b|automotive|transmission|\btires?\b|muffler|car wash|carquest|vehicare|car restoration").items()]
NOT = re.compile(r"building|lofts?\b|theat|garage|library|retirement|sprinkler|plaza|office|diaper|federal reserve|museum|warehouse|roastery|salvage")
CHURCH = re.compile(r"church|chapel|tabernacle|temple|cathedral|baptist|assembly of god|synagogue|\bmosque\b"); NOTCHURCH = re.compile(r"rectory|cent(er|re)\b|\bhall\b|office|school|library|convent|parish$|house$|garage|chicken|ministr|museum|university")
SCHOOL = re.compile(r"\bschool|academy|elementary"); NOTSCHOOL = re.compile(r"retirement|apartments|lofts|stadium|field|gym|garage|museum")
SHOP = {"convenience": ("gas", "shop"), "supermarket": ("market", "other"), "car_repair": ("auto", "other"), "car_parts": ("auto", "other"), "tyres": ("auto", "other"), "chemist": ("pharmacy", "other")}

# The next most common kinds, tried after the ones above: kind, building tags, shop tags, names, names to leave alone.
MORE = [("library", "", "", r"\blibrary\b", "museum|marketplace|annex"), ("police", "", "", r"\bpolice\b", "memorial|garage"), ("post", "", "", r"\bpost office\b|^usps", "old |lofts"),
        ("dollar", "", "variety_store", r"dollar (general|tree)|family dollar", "^$"), ("storage", "", "storage_rental", r"\bstorage\b", "cold|salt"), ("funeral", "", "funeral_directors", r"funeral|mortuary", "^$"), ("laundry", "", "laundry dry_cleaning", r"laundromat|laundry|coin wash|cleaners", "lofts|old "),
        ("dealer", "", "car motorcycle truck", r"^$", "^$"), ("parking", "parking", "", r"parking garage|\bgarage$|parking structure", "transit|bus|fire|metro"), ("hotel", "hotel", "", r"\b(hotel|motel|inn|suites)\b", "lofts|apartments|old "),
        ("medical", "hospital", "", r"hospital|medical (center|building|office)|clinic|health (center|care)|urgent care", "animal school|garage"), ("dine", "restaurant", "deli bakery alcohol", r"restaurant|\bcafe\b|\bgrill\b|\bpizza|\bbar\b|\bpub\b|tavern|\bbbq\b|diner|chicken|chop suey|bistro|steakhouse", "building|supply|museum"),
        ("loft", "", "", r"\blofts?\b", "church|school"), ("flats", "apartments dormitory yes;apartments", "", r"apartments?\b|condominiums?\b|\bmanor\b", "garage|club"), ("office", "office government", "", r"office building|professional building|\bcorporate\b", "post"),
        ("works", "warehouse industrial manufacture", "wholesale", r"warehouse|\bsupply\b|manufacturing|industries", "museum|lofts"), ("salon", "", "hairdresser beauty tattoo", r"barber|beauty|\bsalon\b|nails", "supply")]

BIG = dict(flats=9000, loft=9000, hotel=9000, medical=16000, parking=16000, office=12000, works=30000, storage=12000, library=6000, dealer=9000)      # may be taller than a shop; largest outline in m2


def kind(t):
    n = (t.get("name") or "").lower().replace("\u2019", "'")
    if t["building"] == "roof": return None
    if n and not NOT.search(n):
        for k, b, r in BRANDS:
            if re.search(r, n): return k, b
    if n and CHURCH.search(n) and not NOTCHURCH.search(n) or t["building"] in ("church", "chapel") and not (n and NOTCHURCH.search(n)): return "church", ""
    if n and SCHOOL.search(n) and not NOTSCHOOL.search(n) or t["building"] == "school" and not (n and NOTSCHOOL.search(n)): return "school", ""
    if t["building"] == "fire_station" or "engine house" in n: return "fire", ""
    if t.get("shop") in SHOP and not NOT.search(n): return SHOP[t["shop"]]
    for k, b, s, r, no in MORE:
        if (t["building"] in b.split() or t.get("shop") in s.split() or n and re.search(r, n)) and not (n and re.search(no, n)): return k, ""


def main():
    B, S, L = {}, {}, {}
    marks = set(re.findall(r"'([wr]\d+(?:\.\d+)?)'", "\n".join(" ".join(re.findall(r"keys: \[[^\]]*\]", f.read_text(encoding="utf8"))) for f in (ROOT / "viewer/landmarks").glob("*.js"))))
    drop = set(json.loads((ROOT / "data/derived/overlaps.json").read_text()))
    for f in (ROOT / "data/tiles").glob("7*_*.json"):
        for e in json.loads(f.read_text(encoding="utf8")).get("elements", []):
            if e["type"] != "way" or not e.get("geometry"): continue
            t = e.get("tags") or {}; p = [((q[1] + 90.191) * KX, (q[0] - 38.627) * KY) if isinstance(q, list) else ((q["lon"] + 90.191) * KX, (q["lat"] - 38.627) * KY) for q in e["geometry"]]
            if t.get("building") and t["building"] != "no" and len(p) > 3: B[f"w{e['id']}"] = (t, p[:-1])
            elif t.get("highway") in ("primary", "secondary", "tertiary", "residential", "unclassified", "trunk", "living_street"):
                w = {"residential": 6, "unclassified": 4}.get(t["highway"], 0)      # a main street counts as nearer than a side street
                for a, b in zip(p, p[1:]):
                    for g in {(math.floor(x / 120), math.floor(y / 120)) for x, y in (a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))}: S.setdefault(g, []).append((a, b, w))
    for f in (ROOT / "data/derived/lidar").glob("7*_*.json"):
        for k, b in json.loads(f.read_text()).get("buildings", {}).items(): L[k] = b.get("h")
    area = lambda p: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2; mid = lambda p: (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))

    def front(p):
        best = (1e9, 0); cells = {(math.floor(x / 120) + i, math.floor(y / 120) + j) for x, y in p for i in (-1, 0, 1) for j in (-1, 0, 1)}
        segs = [s for c in cells for s in S.get(c, [])]
        for v in p:
            for a, b, w in segs:
                dx, dy = b[0] - a[0], b[1] - a[1]; m = min(1, max(0, ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); q = (a[0] + dx * m, a[1] + dy * m); d = math.dist(v, q) + w
                if d < best[0]: best = (d, math.degrees(math.atan2(q[1] - v[1], q[0] - v[0])) + 90)
        w = best[1]; top = None
        for a, b in zip(p, p[1:] + p[:1]):
            n, d = math.dist(a, b), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            for dd in (d, d + 90, d + 180, d + 270):
                if abs((dd - w + 540) % 360 - 180) <= 45 and (top is None or n > top[0]): top = (n, dd)
        deg = (top[1] if top else 0) % 360; c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); U = [q[0] * c + q[1] * s for q in p]; V = [q[1] * c - q[0] * s for q in p]; u, v = (min(U) + max(U)) / 2, (min(V) + max(V)) / 2
        return [round(u * c - v * s, 1), round(u * s + v * c, 1), round(deg, 1)]
    out = {}
    for k, (t, p) in B.items():
        if k in marks or k in drop: continue
        q = kind(t)
        if not q or area(p) < 45: continue
        h = L.get(k) or 0
        if q[0] in BIG:
            if h > 34 or area(p) < 70 or area(p) > BIG[q[0]]: continue
        elif q[0] not in ("church", "school") and (h > 13 or area(p) > (12000 if q[0] == "market" else 4500)) or q[0] == "church" and area(p) > 3500 or q[0] == "school" and h > 26: continue
        out[k] = [*q, *front(p)]
    # Fuel canopies: named ones, and nameless ones next to a station. The shop and its canopy share one brand; a nameless building right beside a named canopy is taken for its shop.
    named = {k: next((b for g, b, r in BRANDS if g == "gas" and re.search(r, (t.get("name") or "").lower())), "") for k, (t, p) in B.items() if t["building"] == "roof" and k not in marks and k not in drop and 60 < area(p) < 900}
    canopy = {k: b for k, b in named.items() if b}; spots = [(mid(B[k][1]), v[1]) for k, v in out.items() if v[0] == "gas"] + [(mid(B[k][1]), b) for k, b in canopy.items()]
    near = lambda c, L, r: min(((math.dist(c, g), b) for g, b in L if math.dist(c, g) < r), default=None)
    for k in named:
        n = near(mid(B[k][1]), spots, 48)
        if k in canopy or n: canopy[k] = canopy.get(k) or n[1]
    tops = [(mid(B[k][1]), b) for k, b in canopy.items() if b not in ("shop", "other")]
    for k, v in out.items():
        n = v[0] == "gas" and v[1] in ("shop", "other") and near(mid(B[k][1]), tops, 48)
        if n: v[1] = n[1]
    shops = [(mid(B[k][1]), 1) for k, v in out.items() if v[0] == "gas"]
    plain = [(mid(p), k) for k, (t, p) in B.items() if k not in out and k not in marks and k not in drop and not t.get("name") and not t.get("shop") and t["building"] in ("yes", "retail", "commercial") and 40 < area(p) < 600]
    for k, b in list(canopy.items()):
        c = mid(B[k][1]); n = None if near(c, shops, 48) else near(c, plain, 32)
        if n and n[1] not in out: out[n[1]] = ["gas", b, *front(B[n[1]][1])]
        out[k] = ["canopy", b, *front(B[k][1])]
    (ROOT / "data/derived/defaults.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf8")
    print(len(out), "buildings", Counter(v[0] for v in out.values()).most_common()); print({k: Counter(v[1] for v in out.values() if v[0] == k).most_common() for k in ("gas", "canopy", "food", "bank", "market", "auto", "coffee", "pharmacy")})


if __name__ == "__main__": main()
