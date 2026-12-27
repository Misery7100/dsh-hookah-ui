# Makes allo.woff2 (spec 0042 row 12): the Latin and Russian letters of Allo, sharp (ROND 0) and spaced for small text
# (opsz 9), without its ligatures, which turn a typed -> into an arrow.
#   pip install fonttools brotli
#   python make.py <fonts/webfonts/AlloVariable.woff2 of the npm package allo-font 1.2.5>
import io, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont, newTable
from fontTools.varLib import instancer

# The stylesheet's 400 and 600 are the design's 370 and 510: strokes as thin as the reference's.
TEXT, STRONG, BOLD = 370, 510, 700
CHARS = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2BB, 0x2BD), 0x2C6, 0x2DA, 0x2DC, 0x300, 0x301, 0x303, 0x304,
         0x308, 0x329, *range(0x400, 0x460), 0x490, 0x491, *range(0x2000, 0x2070), 0x20AC, 0x20BD, 0x2116, 0x2122,
         *range(0x2190, 0x2194), 0x2212, 0x2215, 0x2248, 0x2260, 0x2264, 0x2265, 0x2713, 0x2717, 0xFEFF, 0xFFFD]

font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'opsz': 9, 'ROND': 0, 'wght': (300, TEXT, BOLD)})
data = io.BytesIO(); font.save(data); data.seek(0); font = TTFont(data)
options = subset.Options()
options.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum']
options.name_IDs = ['*']
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=CHARS)
subsetter.subset(font)
axis, = font['fvar'].axes
axis.minValue, axis.defaultValue, axis.maxValue = 300, 400, 700
font['fvar'].instances = []
font['avar'] = scale = newTable('avar')
scale.majorVersion, scale.minorVersion = 1, 0
scale.segments = {'wght': {-1.0: -1.0, 0.0: 0.0, (600 - 400) / (700 - 400): (STRONG - TEXT) / (BOLD - TEXT), 1.0: 1.0}}
font.flavor = 'woff2'
font.save(Path(__file__).with_name('allo.woff2'))
