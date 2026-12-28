"""Cuts the logo (Mr. Coal in one colour) out of his outline in plugins/ui/coal/figure.js.

Prints the paths for plugins/ui/client/brand-art.js. Needs shapely, which the plugin does not:
  python3 -m venv /some/where && /some/where/bin/pip install shapely && /some/where/bin/python logo.py
"""
from math import hypot
from shapely import set_precision
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

WHOLE = [(6, 1), (27, -14), (54, -16), (82, -15), (84, -5), (104, -1), (106, 29), (105, 70), (100, 80), (79, 83), (40, 83.4), (6, 83), (0, 77), (-2, 42), (1, 11)]
RIM = [(-6, 1.2), (6, 1), (61, 0), (63, 10), (83, 14), (85, 44), (84, 73), (79, 83), (76.6, 87.8)]
# On the mark's 24-unit box: 22.6 units wide, in the middle.
K = 22.6 / 108
BOX = [K, 0, 0, K, 12 - 52 * K, 12 - 33.5 * K]


def wedge(line, a, b):
    """A crack: a line that is `a` wide where it starts and `b` where it ends."""
    left, right = [], []
    for i, (x, y) in enumerate(line):
        p, q = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        dx, dy = q[0] - p[0], q[1] - p[1]
        w = (a + (b - a) * i / (len(line) - 1)) / 2 / hypot(dx, dy)
        left.append((x - dy * w, y + dx * w))
        right.append((x + dy * w, y - dx * w))
    return Polygon(left + right[::-1]).buffer(0)


def eyes(k, down=0):
    return [Polygon([(x - 5 * k, y - 8.6 * k), (x + 5 * k, y - 9 * k), (x + 5.3 * k, y + 8.4 * k), (x - 5.2 * k, y + 8.8 * k)]) for x, y in ((23, 47 + down), (44, 47 + down))]


def edges(w):
    return [LineString(p).buffer(w / 2, cap_style='flat', join_style='mitre') for p in (RIM, [(61, 0), (84, -16.4)], [(83, 14), (107, -3.1)])]


def path(shape):
    out = ''
    for one in sorted(getattr(shape, 'geoms', [shape]), key=lambda p: -p.area):
        if one.area < .15:
            continue
        one = orient(one, -1)  # evenodd or nonzero: the eyes turn the other way
        for ring in (one.exterior, *one.interiors):
            out += 'M' + 'L'.join(f'{x:.2f} {y:.2f}'.replace('.00', '') for x, y in list(ring.coords)[:-1]) + 'Z'
    return out


def cut(holes):
    return path(set_precision(affine_transform(Polygon(WHOLE).difference(unary_union(holes)), BOX), .01))


# It tapers out before the foot, like the one in the tab: at 24 px one that runs through is a second edge.
CRACK = [(62, 4), (57.5, 18), (66, 33), (59.5, 50), (62.5, 63)]
print(f"export const COAL = '{cut([*edges(4.4), *eyes(1.15), wedge(CRACK, 6, 1.6)])}'")
print(f"export const COAL_SMALL = '{cut([*edges(7.5), *eyes(1.5, 2), wedge([(66, 6), (60, 18), (68, 32), (63, 48)], 8, 3)])}'")
