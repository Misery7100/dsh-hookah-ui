# Spec 0021 rows 3-6: draws icon.svg and .github/assets/banner-{dark,light}.svg from src/client/brand-art.js.
# Run from the repository root: python3 .telltale/specs/0021-*/art.py
# Needs node, rsvg-convert, Pillow, fontTools and Noto Sans (OFL; its letters end up as paths).
import json, math, pathlib, subprocess, tempfile
from PIL import Image
B = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import * as b from './src/client/brand-art.js'; console.log(JSON.stringify({ ...b }))"], check=True, capture_output=True, text=True).stdout)
TAGLINE = json.loads(pathlib.Path('locale/en.json').read_text())['meta']['description']
RIM = B['BOWL'][:B['BOWL'].index('Z') + 1]
BODY = B['MARK'].replace(RIM, '', 1)
# ---- icon: 36 box, as dsh draws plugin artwork -------------------------------------
def icon():
    s = 1.16
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><style>.i{fill:#2b2b2b}.h{stroke:#2b2b2b}.e{fill:#c4633f}@media (prefers-color-scheme:dark){.i{fill:#e8e8e8}.h{stroke:#e8e8e8}.e{fill:#e08a6b}}</style>'
            f'<g transform="translate({18 - 13.5 * s:.3f} {18 - 12.1 * s:.3f}) scale({s})"><path class="i" d="{BODY}"/><path class="h" d="{B["HOSE"]}" fill="none" stroke-width="1.3" stroke-linecap="round"/><path class="e" d="{RIM}"/></g></svg>\n')

# ---- dot matrix -------------------------------------------------------------------
def raster(svg, w, h):
    with tempfile.TemporaryDirectory() as d:
        a, b = pathlib.Path(d, 'a.svg'), pathlib.Path(d, 'b.png')
        a.write_text(svg); subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), '-o', b, a], check=True)
        im = Image.open(b).convert('RGBA'); bg = Image.new('RGBA', im.size, (0, 0, 0, 255)); bg.alpha_composite(im)
        return bg.convert('L')
def noise(i, j): n = math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return n - math.floor(n)
def dots(cells, step, ink, cls='', rmax=.92, op=1.0, levels=6):
    """cells: {(col,row): 0..1}; one path per dot size, each dot a zero-length round stroke."""
    by = {}
    for (i, j), v in cells.items():
        k = round(min(1, v) * levels)
        if k: by.setdefault(k, []).append((i, j))
    out = ''
    for k, pts in sorted(by.items()):
        d = ''.join(f'M{(i + .5) * step:g} {(j + .5) * step:g}h0' for i, j in pts)
        out += f'<path d="{d}" stroke-width="{step * rmax * (.3 + .7 * k / levels):.2f}" opacity="{op * (.35 + .65 * k / levels):.2f}"/>'
    return f'<g stroke="{ink}" stroke-linecap="round" fill="none"{cls}>{out}</g>'
def hookah_cells(cols, rows, s, ox, oy):
    """The mark at s cells per unit, lit from the upper left like the home screen's."""
    lin = lambda i, x0, x1, a, b: f'<linearGradient id="{i}" x1="{x0}" x2="{x1}" gradientUnits="userSpaceOnUse"><stop stop-color="rgb({a},{a},{a})"/><stop offset="1" stop-color="rgb({b},{b},{b})"/></linearGradient>'
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cols} {rows}"><defs>{lin("b",7.9,14.1,255,150)}{lin("t",6,16,255,140)}{lin("s",9.4,13,255,150)}{lin("m",19,21.3,255,160)}'
           f'<radialGradient id="g" cx="8.6" cy="15.6" r="6.6" gradientUnits="userSpaceOnUse"><stop stop-color="#969696"/><stop offset=".35" stop-color="#464646"/><stop offset="1" stop-color="#6e6e6e"/></radialGradient>'
           f'<radialGradient id="w" cx="8.4" cy="18.4" r="7" gradientUnits="userSpaceOnUse"><stop stop-color="#fff"/><stop offset=".55" stop-color="#c8c8c8"/><stop offset="1" stop-color="#787878"/></radialGradient><clipPath id="v"><path d="{B["VASE"]}"/></clipPath></defs>'
           f'<g transform="translate({ox} {oy}) scale({s})"><path d="{B["VASE"]}" fill="url(#g)"/><g clip-path="url(#v)"><rect y="18.2" width="24" height="8" fill="url(#w)"/></g><path d="{B["VASE"]}" fill="none" stroke="#ebebeb" stroke-width=".4"/>'
           f'<path d="{B["BOWL"]}" fill="url(#b)"/><path d="{B["TRAY"]}" fill="url(#t)"/><path d="{B["STEM"]}" fill="url(#s)"/><path d="{B["HOSE"]}" fill="none" stroke="#bebebe" stroke-width="1.3" stroke-linecap="round"/><path d="{B["TIP"]}" fill="url(#m)"/></g></svg>')
    px = raster(svg, cols, rows).load(); body, coal = {}, {}
    for i in range(cols):
        for j in range(rows):
            v = px[i, j] / 255 * (.82 + .3 * noise(i, j))
            if v < .1: continue
            u, w = (i + .5 - ox) / s, (j + .5 - oy) / s
            (coal if 8.2 < u < 13.8 and w < 2.4 else body)[i, j] = v
    return body, coal
def smoke_cells(cols, rows, path, reach):
    """Curling smoke: `path(t)` gives the centre line (cells) for t 0..1, wider and thinner as it rises."""
    out = {}
    pts = [(*path(t / 240), t / 240) for t in range(241)]
    for i in range(cols):
        for j in range(rows):
            v = 0
            for px, py, t in pts:
                w = 1.1 + reach * t
                d2 = ((i - px) ** 2 + (j - py) ** 2) / (w * w)
                if d2 < 5: v = max(v, math.exp(-d2) * (1 - t) ** .8 * min(1, t * 12 + .3))
            v *= .75 + .5 * noise(i, j)
            if v > .08: out[i, j] = v
    return out

def outline(text, x, y, size, fill):
    """Text as one path, so the banner needs no font where it is shown (Noto Sans, OFL)."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    f = TTFont('/usr/share/fonts/noto/NotoSans-Regular.ttf'); gs, cm = f.getGlyphSet(), f.getBestCmap(); k = size / f['head'].unitsPerEm
    out, pen_x = '', 0
    for ch in text:
        g = gs[cm[ord(ch)]]; pen = SVGPathPen(gs, ntos=lambda v: f'{v:g}'); g.draw(pen)
        if pen.getCommands(): out += f'<path transform="translate({pen_x} 0)" d="{pen.getCommands()}"/>'
        pen_x += g.width
    return f'<g fill="{fill}" transform="translate({x} {y}) scale({k:g} {-k:g})">{out}</g>'

# ---- banner, 1280 x 320 -------------------------------------------------------------
TH = {'dark': {'bg0': '#1f1f1f', 'bg1': '#161616', 'ink': '#ededed', 'sec': '#9b9b9b', 'inv': '#181818', 'grid': '#ffffff', 'go': .055, 'ember': '#e08a6b', 'edge': '#333333', 'dot': '#d8d8d8', 'glow': .11},
      'light': {'bg0': '#fbfbfa', 'bg1': '#f1f0ee', 'ink': '#1f1f1f', 'sec': '#6b6b6b', 'inv': '#ffffff', 'grid': '#000000', 'go': .07, 'ember': '#c4633f', 'edge': '#dddcd9', 'dot': '#3a3a3a', 'glow': .10}}
MOVE = ('@keyframes hui-rise{0%,100%{opacity:.35}50%{opacity:1}}@keyframes hui-coal{from{opacity:.65}to{opacity:1}}.s{animation:hui-rise 4.8s ease-in-out infinite}.c{animation:hui-coal 1.8s ease-in-out infinite alternate}'
        '@media (prefers-reduced-motion:reduce){.s,.c{animation:none}}')
def word(t):
    """'hookah' + HARNESS, 24 units tall, x from 0."""
    b = (f'<g transform="translate({B["BADGE_SHIFT"]} 0)"><rect x="129.348" y="5.5" width="52" height="14" rx="2" fill="{t["ink"]}"/>' + ''.join(f'<path d="{d}" fill="{t["inv"]}"/>' for d in B['BADGE_LETTERS']) + '</g>')
    return f'<g transform="translate(-26.96 0)"><path d="{B["LETTERS"]}" fill="{t["ink"]}"/>{b}</g>'
def smoke(cells, step, ink, rows, op, bands=8):
    by = {}
    for (i, j), v in cells.items(): by.setdefault(int(j / rows * bands), {})[i, j] = v
    return ''.join(dots(c, step, ink, f' class="s" style="animation-delay:{-k * .6:.1f}s"', op=op) for k, c in sorted(by.items()))
def banner(theme):
    t = TH[theme]; W, H, step = 1280, 320, 4
    defs = (f'<defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1" fill="{t["grid"]}" opacity="{t["go"]}"/></pattern><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{t["bg0"]}"/><stop offset="1" stop-color="{t["bg1"]}"/></linearGradient>'
            f'<radialGradient id="e" cx="960" cy="110" r="420" gradientUnits="userSpaceOnUse"><stop stop-color="{t["ember"]}" stop-opacity="{t["glow"]}"/><stop offset="1" stop-color="{t["ember"]}" stop-opacity="0"/></radialGradient><clipPath id="c"><rect width="{W}" height="{H}" rx="16"/></clipPath></defs>')
    base = ''.join(f'<rect width="{W}" height="{H}" fill="url(#{i})"/>' for i in 'bpe')
    cols, rows, s = W // step, H // step, 2.36; ox, oy = 240 - 13.5 * s, 75.5 - 23.25 * s
    body, coal = hookah_cells(cols, rows, s, ox, oy)
    top = (ox + 11 * s, oy + .6 * s)
    path = lambda q: (top[0] - 46 * q ** 1.7 + 6 * math.sin(q * 9) * (q + .1), top[1] - 26 * q ** .75)
    k = 3.7
    art = (dots(body, step, t['dot'], op=.85) + dots(coal, step, t['ember'], ' class="c"') + smoke(smoke_cells(cols, rows, path, 4.2), step, t['dot'], 26, .6)
           + f'<g transform="translate(88 {142 - 12 * k}) scale({k})">{word(t)}</g>' + outline(TAGLINE, 90, 142 + 12 * k + 30, 25, t['sec']))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><title>Hookah Harness</title><style>{MOVE}</style>{defs}<g clip-path="url(#c)">{base}{art}</g>'
            f'<rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="15.5" fill="none" stroke="{t["edge"]}"/></svg>\n')
if __name__ == '__main__':
    pathlib.Path('icon.svg').write_text(icon())
    for theme in TH: pathlib.Path(f'.github/assets/banner-{theme}.svg').write_text(banner(theme))
