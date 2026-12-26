"""Road widths, read the same way everywhere (viewer/roads.js has the same rule in widthOf).

OpenStreetMap widths are metres unless they carry a unit: 36'0", 24 ft and 24' are feet. A width far from what the kind of road
and its lanes suggest is a slip, so it is kept between 0.6 and 1.6 times that."""
import re


def metres(v):
    """A mapped width in metres, or None if it can't be read."""
    m = re.fullmatch(r"""\s*(\d+(?:\.\d+)?)\s*(m|ft|feet|'|)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in|''))?\s*""", str(v or ""))
    if not m: return None
    a, unit, inch = float(m[1]), m[2], float(m[3] or 0)
    return a * .3048 + inch * .0254 if unit in ("ft", "feet", "'") else a


def road_width(tags, usual):
    w = metres(tags.get("width")); return usual if not w else min(1.6 * usual, max(.6 * usual, w))
