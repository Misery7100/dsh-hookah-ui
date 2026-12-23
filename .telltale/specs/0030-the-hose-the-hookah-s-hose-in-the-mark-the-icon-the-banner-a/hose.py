# Spec 0030 row 2: writes HOSE, TIP and MOUTH in src/client/brand-art.js: the S-shaped hose as the outline of what shows of
# it. It passes behind the flask, so it stops GAP from the flask's edge. Run from the repository root:
# python3 .telltale/specs/0030-*/hose.py
import json, math, pathlib, re, subprocess
CENTRE = [((12.8, 11.1), (16.9, 11.1), (18.9, 13.4), (18.9, 16.2)), ((18.9, 16.2), (18.9, 20), (15.4, 21.6), (11, 20.4)), ((11, 20.4), (6.6, 19.2), (3, 17.6), (3, 13.4))]
HALF, GAP = .65, .7
MOUTH = dict(x=3, y=13.6, angle=88, wide=1.1, narrow=.72, long=4.6)   # degrees, 90 points up

art = pathlib.Path('src/client/brand-art.js'); text = art.read_text()
flask = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { VASE } from './src/client/brand-art.js'; console.log(JSON.stringify(VASE))"], check=True, capture_output=True, text=True).stdout)

def cubic(p, n):
    for i in range(n + 1):
        t = i / n; a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
        yield tuple(a * p[0][k] + b * p[1][k] + c * p[2][k] + d * p[3][k] for k in (0, 1))
def outline(path):
    """The flask's body (its second subpath: a line and cubics) as points."""
    nums = [float(v) for v in re.findall(r'-?\d*\.?\d+', path[path.index('M', 1):])]
    at, pts, k = (nums[2], nums[1]), [], 3
    while k + 5 < len(nums):
        c = nums[k:k + 6]; pts += list(cubic((at, (c[0], c[1]), (c[2], c[3]), (c[4], c[5])), 60)); at = (c[4], c[5]); k += 6
    return pts
def away(p, pts): return min(math.dist(p, q) for q in pts)
def inside(p, pts):
    hit = False
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: hit = not hit
    return hit

glass = outline(flask)
line = [p for i, c in enumerate(CENTRE) for p in list(cubic(c, 90))[1 if i else 0:]]
def side(sign):
    out = []
    for i, p in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]; l = math.dist(a, b)
        out.append((p[0] - sign * (b[1] - a[1]) / l * HALF, p[1] + sign * (b[0] - a[0]) / l * HALF))
    return out
shows = lambda p: not inside(p, glass) and away(p, glass) >= GAP
def edge(a, b):
    """The points between two cuts, on the line that keeps GAP from the flask."""
    n = max(2, round(math.dist(a, b) / .12)); out = []
    for i in range(1, n):
        p = [a[k] + (b[k] - a[k]) * i / n for k in (0, 1)]; q = min(glass, key=lambda g: math.dist(g, p)); d = math.dist(p, q) or 1e-9
        s = -1 if inside(p, glass) else 1; out.append(tuple(q[k] + s * (p[k] - q[k]) / d * GAP for k in (0, 1)))
    return out
L, R = side(1), side(-1)
lv, rv = [shows(p) for p in L], [shows(p) for p in R]
def thin(pts, step=.28):
    keep = [pts[0]]
    for p in pts[1:-1]:
        if math.dist(p, keep[-1]) >= step: keep.append(p)
    return keep + [pts[-1]]
cap = [(12.8 + HALF * math.cos(a), 11.1 + HALF * math.sin(a)) for a in (math.radians(90 + i * 22.5) for i in range(1, 8))]   # the round start, inside the port
i0, j0 = lv.index(False), rv.index(False)                              # where it goes behind
i1, j1 = len(L) - lv[::-1].index(False), len(R) - rv[::-1].index(False)   # and comes out
right = thin(L[:i0]) + edge(L[i0 - 1], R[j0 - 1]) + thin(R[:j0])[::-1] + cap[::-1]
left = thin(L[i1:]) + thin(R[j1:])[::-1] + edge(R[j1], L[i1])
f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
def d(pts):
    # Clockwise, like the mark's other shapes: where two overlap in one path, opposite turns would cut a hole.
    area = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
    return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in (pts if area > 0 else pts[::-1])) + 'Z'
m = MOUTH; c, s = math.cos(math.radians(m['angle'])), -math.sin(math.radians(m['angle']))
at = lambda t, w: f'{f(m["x"] + c * t - s * w)} {f(m["y"] + s * t + c * w)}'
tip = f'M{at(0, -m["wide"])}L{at(m["long"], -m["narrow"])}A{m["narrow"]} {m["narrow"]} 0 0 1 {at(m["long"], m["narrow"])}L{at(0, m["wide"])}Z'
text = re.sub(r"(?m)^export const TIP = '.*'$", f"export const TIP = '{tip}'", text)
text = re.sub(r"(?m)^export const HOSE = '.*'$", f"export const HOSE = '{d(right) + d(left)}'", text)
mouth = at(m['long'] + m['narrow'], 0).replace(' ', ', ')
text = re.sub(r"(?m)^export const MOUTH = .*$", f"export const MOUTH = [{mouth}]", text)
art.write_text(text); print(len(d(right) + d(left)), 'characters of hose; the mouthpiece ends at', at(m['long'] + m['narrow'], 0))
