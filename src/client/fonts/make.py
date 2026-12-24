# Makes the fonts in this folder: Inter Tight with 0.036em more after every character (spec 0042 row 12). The space is in
# the font and not in the stylesheet, so it goes with this font only: not with one chosen in dsh's settings, code or
# other scripts.
#   pip install fonttools brotli
#   python make.py <folder with inter-tight-{latin,cyrillic}-wght-normal.woff2 of @fontsource-variable/inter-tight>
import sys
from pathlib import Path
from fontTools.ttLib import TTFont

for part in ('latin', 'cyrillic'):
    font = TTFont(Path(sys.argv[1], f'inter-tight-{part}-wght-normal.woff2'))
    more = round(0.036 * font['head'].unitsPerEm)
    metrics = font['hmtx'].metrics
    for glyph, (advance, side) in metrics.items():
        # An accent that stands over the letter before it has no width, and gets none.
        if advance > 0:
            metrics[glyph] = (advance + more, side)
    font.save(Path(__file__).with_name(f'inter-tight-{part}.woff2'))
