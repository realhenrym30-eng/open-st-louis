"""Which mapped buildings get a default model (viewer/landmarks/defaults.js): the most common kinds of places, found by name and tags.

Writes data/derived/defaults.json: { key: [kind, brand, x, y, deg] }, x/y the middle in map metres, deg the direction of the wall that looks at
the nearest street; "row" entries end with a list of single houses. Hand-built landmarks are left out, so are towers and names that only sound like one (a bank's garage, "Shell Building").
Run again after the map or viewer/landmarks/ changes."""
import json, math, re
from collections import Counter
from itertools import accumulate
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


# Neighbourhoods with a look of their own: kind of house, box in map metres (x from, to, y from, to), usual width of a lot. The first box that fits counts.
# The boxes are drawn by hand around the streets, not taken from the city's neighbourhood map.
HOODS = [("dogtown", -9830, -8440, -900, 620, 9.4), ("frame", -12200, -10700, -2750, -950, 13), ("carondelet", -7000, -5300, -9900, -7770, 9.8), ("ranch", -8700, -7000, -8300, -6500, 13),   # Dogtown, Maplewood, Carondelet, Boulevard Heights
         ("gate", -3560, -2760, -1560, -600, 11), ("mansion", -4300, -3560, -2000, -1480, 17), ("bungalow", -9830, -8130, -2200, -900, 10.6), ("soulard", -3300, -2220, -4700, -3880, 7.6),   # Gate District, Compton Heights, Clifton Heights, Marine Villa
         ("northside", -6800, -4900, 7200, 9000, 10.6), ("bungalow", -4600, -2800, 9000, 10300, 10.6), ("soulard", -1300, -200, 1900, 3100, 7.8), ("grove", -6750, -5200, -400, 700, 9.2),   # Walnut Park, Baden, Old North, Forest Park Southeast
         ("grove", -6900, -5200, 2850, 3900, 9.6), ("mansion", -8800, -6900, 2900, 3900, 14), ("tudor", -10600, -9750, 1000, 1700, 15), ("tudor", -12900, -11900, 900, 1900, 15),   # Fountain Park, West End, DeMun, the Moorlands
         ("soulard", -2220, -830, -3160, -1660, 7.4), ("soulard", -3300, -2220, -3880, -2660, 7.4), ("soulard", -2750, -2220, -2660, -1560, 7.6), ("lafayette", -2750, -1600, -1550, -560, 7.8),   # Soulard, Benton Park, McKinley Heights, Lafayette Square
         ("hill", -8130, -6760, -1790, -400, 8.4), ("hill", -9830, -8440, -900, 620, 9.4), ("tudor", -11050, -9130, -5440, -3770, 13.5), ("bungalow", -11050, -9130, -3770, -2200, 11),   # The Hill, Dogtown, St. Louis Hills, Lindenwood Park
         ("bungalow", -9130, -6350, -6000, -2900, 10.6), ("bungalow", -6350, -5000, -6300, -3900, 10.4), ("bungalow", -6870, -4700, -7770, -6000, 10.4), ("bungalow", -6000, -4200, 5000, 6600, 10.4),   # North Hampton to Princeton Heights, Bevo, Holly Hills, Penrose
         ("mansion", -6700, -4700, 1780, 2850, 16), ("soulard", -2300, -900, 3900, 5000, 7.8), ("grove", -4200, -2300, 4600, 6300, 9.4), ("grove", -5000, -3300, -6700, -3900, 9.2),   # Central West End, Hyde Park, O'Fallon, Dutchtown
         ("grove", -3400, -2220, -4500, -1560, 9), ("grove", -10300, -8300, 2200, 3900, 11), ("grove", -7000, -3400, -3900, -900, 9.4)]      # Gravois and Fox Park, Skinker DeBaliviere and the Loop, around Tower Grove Park
LOW = ("hill", "bungalow", "tudor", "dogtown", "frame", "carondelet", "ranch", "northside")


def hood(x, y): return next((q for q in HOODS if q[1] < x < q[2] and q[3] < y < q[4]), None)


HOUSE = ("yes", "house", "detached", "residential", "semidetached_house", "terrace")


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


def row(p, deg, rec, lot=9.4, least=4.4):
    """Houses standing a metre apart come out of the lidar as one long shape. Cuts such a row into single houses about one lot wide, at the lowest places
    of the measured roofs where those are known. Returns [x, y, width, depth, height, eave] for each; the cuts are an estimate, not a survey."""
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); R = [(x * c + y * s, y * c - x * s) for x, y in p]; u0, u1 = min(q[0] for q in R), max(q[0] for q in R); n = max(1, round((u1 - u0) / lot)); g = (u1 - u0) / n
    def cut(u):      # where the line at u runs inside the outline
        v = sorted(a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]) for a, b in zip(R, R[1:] + R[:1]) if (a[0] > u) != (b[0] > u)); return list(zip(v[::2], v[1::2]))
    dm = rec.get("dm") if rec.get("t") == "surface" else None
    if dm:
        ca, sa = math.cos(rec["a"]), math.sin(rec["a"])
        def top(u, v):
            x, y = u * c - v * s, u * s + v * c; i, j = round((x * ca + y * sa - rec["u0"]) / rec["s"]), round((y * ca - x * sa - rec["v0"]) / rec["s"]); return dm[j * rec["nx"] + i] / 10 if 0 <= i < rec["nx"] and 0 <= j < rec["ny"] else 0
    B = [u0 + i * g for i in range(n + 1)]
    if dm:
        for i in range(1, n):
            best = None
            for k in range(-4, 5):
                u = B[i] + k * .5; a = [top(u, v0 + m) for v0, v1 in cut(u)[:1] for m in range(2, int(min(v1 - v0, 16)), 2)]
                if a and (best is None or sum(a) / len(a) + abs(k) * .05 < best[0]): best = (sum(a) / len(a) + abs(k) * .05, u)
            if best: B[i] = best[1]
    out = []
    for a, b in zip(B, B[1:]):
        w = min(b - a - (.3 if lot < 8 else .9), lot * 1.24); m = (a + b) / 2; T = [q[0] for q in (cut(m - w * .3), cut(m), cut(m + w * .3)) if q]
        if w < 4 or not T: continue
        v0 = sorted(q[0] for q in T)[len(T) // 2]; v1 = sorted(q[1] for q in T)[len(T) // 2]; d = min(v1 - v0 - .3, 19)
        if d < 6: continue
        h, eave = rec.get("h") or 0, None
        if dm:
            z = sorted(top(m + i * w / 5, v0 + 1 + j * (d - 2) / 6) for i in (-2, -1, 0, 1, 2) for j in range(7)); h, low = z[int(len(z) * .88)], z[int(len(z) * .3)]
            if h - low > 1.7: eave = round(max(low, h - 4.5), 1)
        if h < least: continue
        v = v0 + d / 2 + .15; out.append([round(m * c - v * s, 1), round(m * s + v * c, 1), round(w, 1), round(d, 1), round(min(h, 16), 1), eave])
    return out


# Everything still without a type: guessed from size, height, land use and the street. Looks: viewer/landmarks/types.js.
CITY = lambda x: x > -10300                     # about the city limit; west of it lie the suburbs
SUBURB = [("ranch", "ranch", "cape", "split"), ("colonial", "colonial", "tudor", "cape"), ("cape", "ranch", "bungalow", "cape"), ("split", "ranch", "colonial", "ranch"), ("colonial", "tudor", "foursquare", "colonial")]
OLD = [("bungalow", "foursquare", "grove"), ("foursquare", "northside", "bungalow"), ("bungalow", "cape", "bungalow"), ("northside", "grove", "foursquare")]


def chance(x, y, n): return (int(abs(x * 7.3) + abs(y * 13.7)) * 2654435761 >> 7) % n


def nameless(t, a, h, m, big, dist, use):
    x, y = m; b = t.get("building", "yes"); c = chance(x, y, 12); near = dist < (34 if big else 45)
    if b in ("roof", "carport"): return "shelter" if 14 < a < 700 and 2.2 < h < 8 else None
    if h < 2 or b in ("bridge", "silo", "storage_tank", "tower", "greenhouse", "stadium", "ruins", "construction", "grandstand", "bunker"): return None
    if b in ("garage", "garages") and a < 700: return "garage"
    if b in ("house", "detached") and 460 <= a < 1800 and h > 3.8 and not CITY(x): return "estate"
    if a < 24: return "shed" if h < 4.5 else None
    if a < (82 if h < 5.2 else 58): return "garage" if use not in ("industrial", "railway") else "shed"
    if b == "shed": return "shed" if a < 90 else "metalshed"
    if b in ("university", "college", "school", "public", "civic"): return "hall" if a < 9000 and h < 30 else None
    if b == "industrial" or use in ("industrial", "railway"):
        if a > 14000 or h > 30: return None
        return ("storefront" if h > 6.4 else "smallshop") if big and dist < 16 and a < 420 and CITY(x) else "lowoffice" if c == 11 or a < 420 and c > 8 else "brickworks" if h > 7 and c < 8 or c < 3 else "metalshed"
    if b in ("commercial", "retail") or use in ("commercial", "retail"):
        if a > 14000 or h > 30: return None
        if h > 13: return "lowoffice" if c < 7 else "walkup"
        if a < 700: return ("storefront" if CITY(x) and c < 10 else "lowoffice") if h > 6.4 else "smallshop"
        if a > 5500: return "bigbox"
        return ("lowoffice" if c < 6 or not CITY(x) else "storefront") if h > 7.4 else "strip" if c < 9 else "smallshop"
    if a > 9000 or h > 30: return None
    if big and near and dist < 16 and CITY(x) and b == "yes" and a < 900: return "storefront" if h > 6.2 else "smallshop"
    if a < 460 and h < 14: return "house" if h > 3.2 else "garage"
    if b in ("apartments", "residential", "dormitory", "terrace"): return "garden" if not CITY(x) or c < 4 else "walkup"
    if big and near: return "storefront" if h > 7 and a < 1600 and CITY(x) else "strip" if h < 7 else "lowoffice"
    return ("walkup" if CITY(x) else "garden") if h > 7.4 else "metalshed" if c < 4 else "lowoffice"


# Downtown and Downtown West: more types for its ordinary blocks, the tall ones too (viewer/landmarks/downtown-types.js). A guess from size, height and chance; needs checking.
DOWN = (-2500, 650, -900, 1950)
PLAIN = ("storefront", "lowoffice", "walkup", "brickworks", "metalshed", "loft", "works", "office", "flats", "hall", "strip", "smallshop", "garden", "bigbox")


def downtown(q, t, a, h, m):
    if not (DOWN[0] < m[0] < DOWN[1] and DOWN[2] < m[1] < DOWN[3]) or q and q not in PLAIN: return q
    b, n = t.get("building", "yes"), (t.get("name") or "").lower()
    if not q and (a < 110 or not 4 < h < 70 or b in ("roof", "carport", "greenhouse", "bridge", "silo", "storage_tank", "tower", "stadium", "ruins", "construction", "public", "government", "train_station", "transportation")): return q
    if not q and (b == "parking" or "garage" in n): return "parking" if h > 7 else q
    c = chance(m[0], m[1], 24); live = b in ("apartments", "residential", "dormitory") or "loft" in n or "apartment" in n
    pick = lambda *z: z[c % len(z)]
    if b == "hotel" or "hotel" in n: return pick("oldhotel", "oldhotel", "deco")
    if live: return q if q and h < 7.5 else pick("newflats", "romanesque", "newflats", "oldhotel") if h < 15 else pick("romanesque", "glazedblock", "daylight", "romanesque", "oldhotel", "coldstore", "romanesque", "deco") if h < 50 else pick("deco", "concreteblock", "oldhotel")
    if h < 5: return q
    if h < 7.6: return pick(q or "showroom", "showroom", "ribbon", q or "smallshop") if a < 260 else pick("showroom", "ribbon", q or "showroom", "daylight", "oldbank" if a < 700 else "showroom", q or "ribbon")
    if h < 13: return pick("ironfront", q or "storefront", "storefront", "showroom", "ribbon", "glazedblock") if a < 420 else pick("romanesque", "daylight", "showroom", "ribbon", "coldstore", "glazedblock", "oldtheatre" if 500 < a < 1800 else "daylight", "newflats", "glassbox", "ironfront" if a < 900 else "romanesque", q or "brickworks", "deco")
    if h < 34: return pick("romanesque", "glazedblock", "daylight", "ironfront" if a < 700 and h < 22 else "romanesque", "deco", "concreteblock", "coldstore", "ribbon", "newflats" if h < 25 else "glazedblock", "glassbox", "romanesque", "oldhotel")
    return pick("glazedblock", "deco", "concreteblock", "oldhotel", "glassbox", "ribbon", "romanesque")


# A second round of looks (viewer/landmarks/more-types.js), so the same few don't repeat. Which building gets which is a guess from size, height, place and chance; needs checking.
def vary(q, t, a, h, m, tall=False):
    c = chance(m[0] + 31.7, m[1] - 12.9, 60); n = (t.get("name") or "").lower(); b = t.get("building", "yes"); city = CITY(m[0])
    if b == "greenhouse" and a > 8: return "greenhouse"
    if b == "grandstand" and a < 3000: return "bleachers"
    if b in ("guardhouse", "guard_booth", "gatehouse") and a < 60: return "booth"
    pick = lambda *z: next((k for k, w in zip(z[::2], accumulate(z[1::2])) if c < w), q)      # kind, share out of 60, ...
    if q == "church":
        if a < 330 and h < 12: return pick("whitechapel", 22, "tentchurch", 7)
        if a > 700 and h > 14: return pick("twinchurch", 24)
        return pick("tentchurch", 14 if city else 26)
    if q == "school": return pick("lowschool", 34) if h < 9 else q
    if q == "garage": return "carriage" if h > 4.8 and a > 38 and c < 40 else q
    if q == "foursquare": return pick("twoflat", 24, "queenanne", 10, "craftsman", 8 if h < 8.5 else 0) if city else pick("queenanne", 8, "craftsman", 14)
    if q == "bungalow": return pick("craftsman", 12) if h < 8 else pick("twoflat", 14)
    if q == "northside": return pick("twoflat", 18) if h > 6.4 else q
    if q == "soulard": return pick("flounder", 5) if a < 130 else pick("tavern", 2)
    if q == "ranch": return pick("midcentury", 9, "raisedranch", 10)
    if q == "split": return pick("raisedranch", 24, "midcentury", 6)
    if q == "colonial": return pick("raisedranch", 5) if h < 8.5 else q
    if q == "cape": return pick("craftsman", 9)
    if q in ("garden", "flats"): return pick("townhomes", 16 if q == "garden" else 5, "gallery", 16 if q == "garden" else 8, "castleflats", 4 if q == "garden" else 14) if 5.4 < h < 17 and a < 4000 else q
    if q == "walkup": return pick("castleflats", 18, "gallery", 7, "twoflat", 8 if a < 260 and h < 10 else 0) if h > 6 else q
    if q in ("storefront", "smallshop"): return pick("tavern", 13 if a < 420 else 0, "glazedshops", 14 if h < 7.6 and a > 110 else 0, "mansardoffice", 5 if h < 8 else 0, "workshop", 8 if h < 7 else 0)
    if q == "strip": return pick("glazedshops", 16 if city else 4, "workshop", 8)
    if q == "lowoffice": return pick("mansardoffice", 16 if h < 8 and a < 1500 else 0, "workshop", 8 if h < 6 and a < 900 else 0, "barrel", 6 if 250 < a < 2500 and city else 0)
    if q in ("brickworks", "works"): return pick("sawtooth", 13 if a > 700 and h > 5.8 else 0, "barrel", 13 if 250 < a < 2600 else 0, "truckdock", 6 if a > 1500 else 0)
    if q == "metalshed": return pick("truckdock", 22 if a > 1300 and h > 5.4 else 0, "workshop", 20 if a < 900 and h < 8 else 0, "barrel", 7 if 250 < a < 2200 else 0, "carwash", 1 if 120 < a < 420 and h < 6 else 0)
    return q


def main():
    B, S, L, Q = {}, {}, {}, {}
    marks = set(re.findall(r"'([wr]\d+(?:\.\d+)?)'", "\n".join(" ".join(re.findall(r"keys: \[[^\]]*\]", f.read_text(encoding="utf8"))) for f in (ROOT / "viewer/landmarks").glob("*.js"))))
    drop = set(json.loads((ROOT / "data/derived/overlaps.json").read_text()))
    G = {}      # land use around a place, 60 m squares
    for f in (ROOT / "data/tiles").glob("7*_*.json"):
        for e in json.loads(f.read_text(encoding="utf8")).get("elements", []):
            if e["type"] != "way" or not e.get("geometry"): continue
            u = (e.get("tags") or {}).get("landuse")
            if u in ("industrial", "commercial", "retail", "railway"):
                z = [((q[1] + 90.191) * KX, (q[0] - 38.627) * KY) if isinstance(q, list) else ((q["lon"] + 90.191) * KX, (q["lat"] - 38.627) * KY) for q in e["geometry"]]
                for j in range(math.floor(min(q[1] for q in z) / 60), math.floor(max(q[1] for q in z) / 60) + 1):
                    y = j * 60 + 30; xs = sorted(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) for a, b in zip(z, z[1:] + z[:1]) if (a[1] > y) != (b[1] > y))
                    for x0, x1 in zip(xs[::2], xs[1::2]):
                        for i in range(math.ceil((x0 - 30) / 60), math.floor((x1 - 30) / 60) + 1): G[i, j] = u
            t = e.get("tags") or {}; p = [((q[1] + 90.191) * KX, (q[0] - 38.627) * KY) if isinstance(q, list) else ((q["lon"] + 90.191) * KX, (q["lat"] - 38.627) * KY) for q in e["geometry"]]
            if t.get("building") and t["building"] != "no" and len(p) > 3: B[f"w{e['id']}"] = (t, p[:-1])
            elif t.get("highway") in ("primary", "secondary", "tertiary", "residential", "unclassified", "trunk", "living_street"):
                big = t["highway"] in ("primary", "secondary", "trunk"); w = {"residential": 6, "unclassified": 4}.get(t["highway"], 0)      # a main street counts as nearer than a side street
                for a, b in zip(p, p[1:]):
                    for g in {(math.floor(x / 120), math.floor(y / 120)) for x, y in (a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))}: S.setdefault(g, []).append((a, b, w, big))
    for f in (ROOT / "data/derived/lidar").glob("7*_*.json"):
        for k, b in json.loads(f.read_text()).get("buildings", {}).items():
            L[k] = b.get("h")
            if b.get("t") != "absent": Q[k] = b
    found = {}      # shapes the lidar found in those neighbourhoods, not mapped as buildings
    for f in (ROOT / "data/derived/footprints").glob("7*_*.json"):
        for e in json.loads(f.read_text(encoding="utf8")).get("elements", []):
            p = [((q[1] + 90.191) * KX, (q[0] - 38.627) * KY) if isinstance(q, list) else ((q["lon"] + 90.191) * KX, (q["lat"] - 38.627) * KY) for q in e.get("geometry") or []]
            if len(p) > 3: found[f"w{e['id']}"] = (e.get("tags") or {}, p[:-1])
    area = lambda p: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2; mid = lambda p: (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))

    gap = [0, 0]      # how far the street is, and whether it is a big one

    def front(p):
        best = (1e9, 0); cells = {(math.floor(x / 120) + i, math.floor(y / 120) + j) for x, y in p for i in (-1, 0, 1) for j in (-1, 0, 1)}
        segs = [s for c in cells for s in S.get(c, [])]
        for v in p:
            for a, b, w, big in segs:
                dx, dy = b[0] - a[0], b[1] - a[1]; m = min(1, max(0, ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / (dx * dx + dy * dy or 1))); q = (a[0] + dx * m, a[1] + dy * m); d = math.dist(v, q) + w
                if d < best[0]: gap[1] = big; best = (d, math.degrees(math.atan2(q[1] - v[1], q[0] - v[0])) + 90)
        gap[0] = best[0]; w = best[1]; top = None
        for a, b in zip(p, p[1:] + p[:1]):
            n, d = math.dist(a, b), math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            for dd in (d, d + 90, d + 180, d + 270):
                if abs((dd - w + 540) % 360 - 180) <= 45 and (top is None or n > top[0]): top = (n, dd)
        deg = (top[1] if top else 0) % 360; c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); U = [q[0] * c + q[1] * s for q in p]; V = [q[1] * c - q[0] * s for q in p]; u, v = (min(U) + max(U)) / 2, (min(V) + max(V)) / 2
        return [round(u * c - v * s, 1), round(u * s + v * c, 1), round(deg, 1)]
    out = {}

    def long(p):      # the same for a long row: the side whose whole length lies nearest a street
        z = [0, 0]
        for a, b in zip(p, p[1:] + p[:1]): n, d = math.dist(a, b), 4 * math.atan2(b[1] - a[1], b[0] - a[0]); z[0] += n * math.cos(d); z[1] += n * math.sin(d)
        best = None
        for q in range(4):
            deg = (math.degrees(math.atan2(z[1], z[0])) / 4 + q * 90) % 360; c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); U = [x * c + y * s for x, y in p]; V = [y * c - x * s for x, y in p]; w, d = max(U) - min(U), max(V) - min(V); near = []
            for g in (.2, .5, .8):
                u, v = min(U) + w * g, min(V); x, y = u * c - v * s, u * s + v * c; m = (999, 0)
                for i in (-1, 0, 1):
                    for j in (-1, 0, 1):
                        for a, b, _, big in S.get((math.floor(x / 120) + i, math.floor(y / 120) + j), []):
                            dx, dy = b[0] - a[0], b[1] - a[1]; e = min(1, max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy or 1))); X, Y = a[0] + dx * e, a[1] + dy * e; l = math.dist((x, y), (X, Y))
                            if l < m[0] and (X - x) * s - (Y - y) * c > .7 * l: m = (l, big)
                near.append(m)
            near.sort(); score = near[1][0] + (0 if w >= d * .8 else 25)
            if best is None or score < best[0]: best = (score, near[1], [round((min(U) + max(U)) / 2 * c - (min(V) + max(V)) / 2 * s, 1), round((min(U) + max(U)) / 2 * s + (min(V) + max(V)) / 2 * c, 1), round(deg, 1)])
        gap[0], gap[1] = best[1]; return best[2]

    why = Counter(); homes = Counter((math.floor(mid(p)[0] / 160), math.floor(mid(p)[1] / 160)) for _, p in [*B.values(), *found.values()] if 75 < area(p) < 420)

    def use(m):      # the land use on the map, or "industrial" where hardly any house stands around
        i, j = math.floor(m[0] / 160), math.floor(m[1] / 160); return G.get((math.floor(m[0] / 60), math.floor(m[1] / 60))) or ("industrial" if sum(homes[i + x, j + y] for x in (-1, 0, 1) for y in (-1, 0, 1)) < 34 else None)

    def house(k, p, h):
        v = long(p) if area(p) > 280 else front(p); c, s = math.cos(math.radians(v[2])), math.sin(math.radians(v[2])); U = [x * c + y * s for x, y in p]; V = [y * c - x * s for x, y in p]; w, d = max(U) - min(U), max(V) - min(V)
        if gap[0] > (45 if area(p) > 280 else 34): why['far from a street'] += area(p) > 280; return      # further back stand the garages on the alley
        q = hood(*mid(p)); big = q[0] in ("tudor", "mansion", "ranch", "frame", "gate")
        if w < (24 if big else 13) and d < 26 and area(p) < (460 if big else 280): out[k] = [q[0], "", *v]
        elif not gap[1] and area(p) / w < 30:
            r = row(p, v[2], Q.get(k, {}), q[5], 3.7 if q[0] in LOW else 4.4)
            if r: out[k] = ["row", q[0], *v, r]
        else: why['big street' if gap[1] else 'too deep'] += 1
    for k, (t, p) in found.items():
        if k not in marks and k not in drop and k in Q and 58 < area(p) < 9000 and hood(*mid(p)) and use(mid(p)) != "industrial" and (3.9 if hood(*mid(p))[0] in LOW else 4.9) < (L.get(k) or 0) < 16.5: house(k, p, L[k])
    for k, (t, p) in B.items():
        if k in marks or k in drop: continue
        q = kind(t)
        h = L.get(k) or 0; m = mid(p)
        if not q and t["building"] in HOUSE and not t.get("name") and not t.get("shop") and hood(*m) and 58 < area(p) < 4500 and (3.9 if hood(*m)[0] in LOW else 4.9) < h < 16.5:
            house(k, p, h); continue
        if not q or area(p) < 45: continue
        if q[0] in BIG:
            if h > 34 or area(p) < 70 or area(p) > BIG[q[0]]: continue
        elif q[0] not in ("church", "school") and (h > 13 or area(p) > (12000 if q[0] == "market" else 4500)) or q[0] == "church" and area(p) > 3500 or q[0] == "school" and h > 26: continue
        out[k] = [*q, *front(p)]
    fresh = Counter()      # all the rest
    for k, v in out.items():
        if v[0] in PLAIN and k in B: v[0] = downtown(v[0], B[k][0], area(B[k][1]), L.get(k) or 0, mid(B[k][1]))
    for k, (t, p) in [*found.items(), *B.items()]:
        if k in out or k in marks or k in drop or len(p) < 3: continue
        a, m, h = area(p), mid(p), L.get(k) or 0; lot = Q.get(k)
        if a < 9 or not lot and k not in B: continue
        if not lot:      # newer than the height survey: guess the height from the mapped floors, else from the size
            try: h = float(t['building:levels']) * 3.3 + .6
            except (KeyError, ValueError): h = 2.8 if a < 60 else 7 if a < 420 and t.get('building') in HOUSE else 3.2 if t.get('building') in ('roof', 'garage', 'shed', 'service', 'carport') else 6
            L[k] = h
        v = front(p); near, big = gap; q = nameless(t, a, h, m, big, near, use(m))
        z = q; q = downtown(q, t, a, h, m); fresh["downtown"] += q != z; q = q or (vary(None, t, a, h, m) if t.get('building') in ('greenhouse', 'grandstand', 'guardhouse') else None)
        if not q or a > 1800 and lot and lot.get("t") == "levels" and len(lot.get("layers") or []) > 2: continue      # a big building in several steps keeps its measured shape
        if q == "house":
            z = hood(*m); c = chance(m[0], m[1], 12); street = chance(math.floor(m[0] / 260), math.floor(m[1] / 260), 60); w = (OLD[street % 4] if CITY(m[0]) else SUBURB[street % 5])
            q = z[0] if z else "duplex" if c == 0 and a > 170 else "modern" if c == 1 and h > 7 else w[c % len(w)]
            if near > 55 and a < 110: q = "garage"
        elif q in ("walkup", "garden", "lowoffice") and k in found and not big and near < 45 and a < 5000 and 4.4 < h < 13 and CITY(m[0]) and not use(m):      # houses a metre apart that the lidar sees as one
            z = hood(*m); w = long(p); U = [x * math.cos(math.radians(w[2])) + y * math.sin(math.radians(w[2])) for x, y in p]
            if a / (max(U) - min(U)) < 30:
                y = row(p, w[2], lot, z[5] if z else 10.6, 3.7)
                if y: out[k] = ["row", z[0] if z else OLD[chance(math.floor(m[0] / 260), math.floor(m[1] / 260), 60) % 4][0], *w, y]; fresh["row"] += len(y); continue
        if q in ("garage", "shed") and near > 20: v[2] = round((v[2] + 180) % 360, 1)      # garages open to the alley behind
        out[k] = [q, "", *v]; fresh[q] += 1
    was = Counter(v[0] for v in out.values())
    for k, v in out.items():
        t, p = B.get(k) or found[k]
        if v[0] != "row" and v[1] == "" or v[0] in ("church", "school", "flats", "works"): v[0] = vary(v[0], t, area(p), L.get(k) or 0, mid(p))
    print("types without a name:", dict(fresh.most_common()))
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
    print(sum(len(v[5]) for v in out.values() if v[0] == "row"), "houses in rows", dict(sum((Counter({v[1]: len(v[5])}) for v in out.values() if v[0] == "row"), Counter())), "left alone:", dict(why)); print(len(out), "buildings", Counter(v[0] for v in out.values()).most_common()); print({k: Counter(v[1] for v in out.values() if v[0] == k).most_common() for k in ("gas", "canopy", "food", "bank", "market", "auto", "coffee", "pharmacy")})


if __name__ == "__main__": main()
