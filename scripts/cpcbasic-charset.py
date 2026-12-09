# Generate overlay/scratch-gui/static/cpcbasic/cpcCharset.js, the character
# table CPCBasic draws text with. Upstream CPCBasic copies the Amstrad ROM
# font; this replacement uses no Amstrad glyph. ASCII and Latin-1 come from
# Spleen 5x8 by Frederic Cambus (BSD-2-Clause), fcambus/spleen at commit
# 64aa9c9e106206d4b37d132d1dc6ee4336bf917e, file spleen-5x8.bdf; every other
# glyph is drawn below.
#
# Usage: python -I scripts/cpcbasic-charset.py spleen-5x8.bdf \
#            overlay/scratch-gui/static/cpcbasic/cpcCharset.js
import sys
bdf, out = sys.argv[1], sys.argv[2]

def load_bdf(path):
    glyphs, cur, rows, box = {}, None, None, None
    for line in open(path):
        w = line.split()
        if not w: continue
        if w[0] == 'ENCODING': cur = int(w[1])
        elif w[0] == 'BBX': box = list(map(int, w[1:5]))
        elif w[0] == 'BITMAP': rows = []
        elif w[0] == 'ENDCHAR':
            bw, bh, bx, by = box
            # Spleen 5x8: font ascent 7, descent 1 -> top row = 7 - (by + bh)
            cell = [0] * 8
            top = 7 - (by + bh)
            for i, r in enumerate(rows):
                y = top + i
                if 0 <= y < 8: cell[y] = (int(r, 16) >> (8 - bw)) << (5 - bw - bx) if bw <= 8 else 0
            glyphs[cur] = cell
            rows = None
        elif rows is not None: rows.append(w[0])
    return glyphs

spleen = load_bdf(bdf)

def bold(cell5):
    # 5-px design -> 8 px: double each pixel to the right, centred (1 px left margin).
    return [((r | (r >> 1)) << 1) & 0xff if False else (((r << 3) | (r << 2)) >> 1) & 0xff for r in cell5]

def art(text):
    rows = [r for r in text.strip('\n').split('\n')]
    assert len(rows) == 8, text
    return [sum(0x80 >> i for i, ch in enumerate(r.ljust(8)) if ch == '#') for r in rows]

def grid(fn): return [sum(0x80 >> x for x in range(8) if fn(x, y)) for y in range(8)]

glyph, source = [None] * 256, [None] * 256
def put(c, g, s): glyph[c], source[c] = g, s

# 0-31 control pictures: an outlined box carrying the code as a 5-bit pattern.
for c in range(32):
    put(c, grid(lambda x, y, c=c: x in (0, 7) or y in (0, 7) or (y == 4 and 1 <= x <= 5 and (c >> (5 - x)) & 1)
                or (y == 2 and x == 6)), 'drawn: control picture')
for c in range(32, 127): put(c, bold(spleen[c]), 'Spleen 5x8')
put(127, grid(lambda x, y: (x + y) % 2 == 0), 'drawn: checker')
for n in range(16):
    put(128 + n, grid(lambda x, y, n=n: n >> ((x >= 4) + 2 * (y >= 4)) & 1), 'drawn: quadrants')
for n in range(16):
    def f(x, y, n=n):
        cx, cy = x in (3, 4), y in (3, 4)
        return (cx and cy) or (n & 1 and cx and y < 4) or (n & 4 and cx and y > 3) or \
               (n & 2 and cy and x > 3) or (n & 8 and cy and x < 4)
    put(144 + n, grid(f), 'drawn: line joints')
for i, cp in enumerate([0x5E, 0xB4, 0xA8, 0xA3, 0xA9, 0xB6, 0xA7, 0x60, 0xBC, 0xBD, 0xBE, 0xB1, 0xF7, 0xAC, 0xBF, 0xA1]):
    put(160 + i, bold(spleen[cp]), 'Spleen 5x8')
GREEK = ['''
.....
.##.#
#..#.
#..#.
#..#.
.##.#
.....
.....''', '''
.##..
#..#.
###..
#..#.
#..#.
###..
#....
.....''', '''
.....
#...#
.#.#.
..#..
.#.#.
..#..
..#..
.....''', '''
.###.
#....
.##..
#..#.
#..#.
.##..
.....
.....''', '''
.....
.###.
#....
.##..
#....
.###.
.....
.....''', '''
.##..
#..#.
####.
#..#.
#..#.
.##..
.....
.....''', '''
#....
.#...
.#...
.##..
#..#.
#...#
.....
.....''', '''
.....
#..#.
#..#.
#..#.
###.#
#....
#....
.....''', '''
.....
#####
.#.#.
.#.#.
.#.#.
.#..#
.....
.....''', '''
.....
.####
#..#.
#..#.
#..#.
.##..
.....
.....''', '''
..#..
.###.
#.#.#
#.#.#
.###.
..#..
..#..
.....''', '''
.....
#.#.#
#.#.#
#.#.#
.###.
..#..
..#..
.....''', '''
.....
#...#
.#.#.
..#..
.#.#.
#...#
.....
.....''', '''
.....
.#.#.
#...#
#.#.#
#.#.#
.#.#.
.....
.....''', '''
#####
#....
.#...
..#..
.#...
#####
.....
.....''', '''
.###.
#...#
#...#
#...#
.#.#.
##.##
.....
.....''']
def art5(t):
    rows = t.strip('\n').split('\n'); assert len(rows) == 8
    return [sum(1 << (4 - i) for i, ch in enumerate(r) if ch == '#') for r in rows]
for i, t in enumerate(GREEK): put(176 + i, bold(art5(t)), 'drawn: Greek')
misc = [lambda x, y: x == y, lambda x, y: x == 7 - y, lambda x, y: x + y >= 7 and x >= y,
        lambda x, y: x + y >= 7 and x <= y,
        lambda x, y: abs(x - 3.5) <= 0.5 + (y - 1) * 0.5 and abs(x - 3.5) >= (y - 1) * 0.5 - 0.5 and 1 <= y <= 5,
        lambda x, y: abs(y - 3.5) <= 0.5 + (6 - x) * 0.5 and abs(y - 3.5) >= (6 - x) * 0.5 - 0.5 and 2 <= x <= 6,
        lambda x, y: abs(x - 3.5) <= 0.5 + (6 - y) * 0.5 and abs(x - 3.5) >= (6 - y) * 0.5 - 0.5 and 2 <= y <= 6,
        lambda x, y: abs(y - 3.5) <= 0.5 + (x - 1) * 0.5 and abs(y - 3.5) >= (x - 1) * 0.5 - 0.5 and 1 <= x <= 5,
        lambda x, y: x + y <= 7 and x <= y, lambda x, y: x + y <= 7 and x >= y,
        lambda x, y: abs(x - 3.5) + abs(y - 3.5) <= 3.5, lambda x, y: x == y or x == 7 - y,
        lambda x, y: x % 4 < 2, lambda x, y: (x + 2 * y) % 4 == 0, lambda x, y: (x + y) % 2 == 0,
        lambda x, y: (x + y) % 4 != 0]
for i, f in enumerate(misc): put(192 + i, grid(f), 'drawn: graphics')
for i, f in enumerate([lambda x, y: y < 2, lambda x, y: x > 5, lambda x, y: y > 5, lambda x, y: x < 2]):
    put(208 + i, grid(f), 'drawn: edge bars')
for i, f in enumerate([lambda x, y: x + y < 8, lambda x, y: x >= y, lambda x, y: x + y >= 7, lambda x, y: x <= y]):
    put(212 + i, grid(f), 'drawn: half triangles')
shade = lambda x, y: (x + y) % 2 == 0
for i, f in enumerate([lambda x, y: y < 4, lambda x, y: x > 3, lambda x, y: y > 3, lambda x, y: x < 4,
                       lambda x, y: x + y < 8, lambda x, y: x >= y, lambda x, y: x + y >= 7, lambda x, y: x <= y]):
    put(216 + i, grid(lambda x, y, f=f: shade(x, y) and f(x, y)), 'drawn: partial shades')
ICONS = ['''
.######.
#......#
#.#..#.#
#......#
#.#..#.#
#..##..#
#......#
.######.''', '''
.######.
########
##.##.##
########
##.##.##
###..###
########
.######.''', '''
...##...
..####..
...##...
.##..##.
########
.##..##.
...##...
..####..''', '''
...#....
..###...
.#####..
#######.
.#####..
..###...
...#....
........''', '''
.##.##..
#######.
#######.
#######.
.#####..
..###...
...#....
........''', '''
...#....
..###...
.#####..
#######.
#######.
...#....
..###...
........''', '''
..####..
.#....#.
#......#
#......#
#......#
#......#
.#....#.
..####..''', '''
..####..
.######.
########
########
########
########
.######.
..####..''', '''
########
#......#
#......#
#......#
#......#
#......#
#......#
########''', '''
########
########
########
########
########
########
########
########''', '''
....####
......##
.....#.#
.####..#
#....#..
#....#..
#....#..
.####...''', '''
..####..
.#....#.
.#....#.
..####..
....#...
..#####.
....#...
....#...''', '''
....##..
....#.#.
....#..#
....#...
..###...
.####...
.###....
........''', '''
..######
..#....#
..#....#
..#....#
###..###
###..###
##...##.
........''', '''
#..#..#.
.#.#.#..
..###...
###.###.
..###...
.#.#.#..
#..#..#.
........''', '''
...##...
..####..
.##..##.
.......#
.##..##.
..####..
...##...
........''', '''
...##...
..####..
.######.
...##...
...##...
...##...
...##...
...##...''', '''
...##...
...##...
...##...
...##...
...##...
.######.
..####..
...##...''', '''
...#....
..##....
.#######
########
.#######
..##....
...#....
........''', '''
....#...
....##..
#######.
########
#######.
....##..
....#...
........''', '''
...##...
...##...
..####..
..####..
.######.
.######.
########
........''', '''
########
.######.
.######.
..####..
..####..
...##...
...##...
........''', '''
......##
....####
..######
########
..######
....####
......##
........''', '''
##......
####....
######..
########
######..
####....
##......
........''', '''
..##....
..##....
.####...
#.##.#..
..##....
.#..#...
.#..#...
.#..#...''', '''
....##..
....##..
...####.
..#.##.#
....##..
...#..#.
..#...#.
.#....#.''', '''
..##....
#.##.#..
.####...
..##....
..##....
.#..#...
#....#..
........''', '''
....##..
..#.##.#
...####.
....##..
....##..
...#..#.
..#....#
........''', '''
....###.
.......#
..###...
.#####..
#######.
#######.
.#####..
..###...''', '''
...##...
..####..
.##..##.
...##...
...##...
.##..##.
..####..
...##...''', '''
...##...
..####..
.##..##.
...##...
...##...
...##...
########
........''', '''
...##...
..####..
.##..##.
##....##
#......#
#......#
########
........''']
for i, t in enumerate(ICONS):
    g = art(t)
    # The suit icons sit one row lower, on the text baseline.
    if 224 + i in (227, 228, 229): g = [0] + g[:7]
    put(224 + i, g, 'drawn: icon')
assert all(g is not None for g in glyph), [i for i, g in enumerate(glyph) if g is None]
rows = ['\t[' + ', '.join(f'0x{b:02x}' for b in g) + f'], // 0x{c:02x} {source[c]}' for c, g in enumerate(glyph)]
open(out, 'w').write('''// cpcCharset.js
//
// Brickwright replacement for CPCBasic's character table. The code layout
// follows the CPC (0-31 control pictures, 32-126 ASCII, 128-143 quadrants,
// 144-159 line joints, 160-191 Latin-1 and Greek, 192-255 graphics and
// symbols). No glyph is taken from Amstrad ROMs. ASCII and Latin-1 are
// Spleen 5x8 by Frederic Cambus (BSD-2-Clause, see LICENSE-Spleen),
// widened to 8x8; every other glyph is drawn by
// scripts/cpcbasic-charset.py in the Brickwright repository.
// Generated; do not edit by hand.

"use strict";

/* eslint-disable array-element-newline */

var cpcBasicCharset = [ // eslint-disable-line no-unused-vars
''' + '\n'.join(rows) + '\n];\n\n/* eslint-enable array-element-newline */\n')
print('ok')
