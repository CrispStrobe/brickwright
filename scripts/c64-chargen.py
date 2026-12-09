# Generate a 4 KiB Commodore 64 character ROM in the PETSCII screen-code
# layout, without any Commodore glyph: letters, digits and punctuation from
# Spleen 5x8 (BSD-2-Clause, fcambus/spleen 64aa9c9e106206d4b37d132d1dc6ee4336bf917e),
# widened to 8x8; graphics drawn here from their Unicode meanings.
# Usage: python -I c64-chargen.py spleen-5x8.bdf chargen.bin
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
            cell, top = [0] * 8, 7 - (by + bh)
            for i, r in enumerate(rows):
                if 0 <= top + i < 8: cell[top + i] = (int(r, 16) >> (8 - bw)) << (5 - bw - bx)
            glyphs[cur], rows = cell, None
        elif rows is not None: rows.append(w[0])
    return glyphs

spleen = load_bdf(bdf)
bold = lambda c5: [(((r << 3) | (r << 2)) >> 1) & 0xff for r in c5]
text = lambda ch: bold(spleen[ord(ch)])
def grid(fn): return [sum(0x80 >> x for x in range(8) if fn(x, y)) for y in range(8)]
def art(t):
    rows = t.strip('\n').split('\n'); assert len(rows) == 8
    return [sum(0x80 >> i for i, ch in enumerate(r.ljust(8)) if ch == '#') for r in rows]

H = lambda y0, y1: grid(lambda x, y: y0 <= y <= y1)          # horizontal band
V = lambda x0, x1: grid(lambda x, y: x0 <= x <= x1)          # vertical band
def box(up=0, right=0, down=0, left=0):
    return grid(lambda x, y: (x in (3, 4) and ((up and y <= 4) or (down and y >= 3))) or
                (y in (3, 4) and ((left and x <= 4) or (right and x >= 3))))
def arc(corner):
    # rounded corner joining the centre lines; corner in 'dr','dl','ur','ul'
    pts = set()
    for x in range(8):
        for y in range(8):
            dx = x - (7 if 'r' in corner else 0); dy = y - (7 if 'd' in corner else 0)
            r = (dx * dx + dy * dy) ** 0.5
            if 2.6 <= r <= 4.6: pts.add((x, y))
    return grid(lambda x, y: (x, y) in pts)
shade = lambda f: grid(lambda x, y: (x + y) % 2 == 0 and f(x, y))
SPADE = art('''
...##...
..####..
.######.
########
########
...##...
..####..
........''')
HEART = art('''
.##..##.
########
########
########
.######.
..####..
...##...
........''')
CLUB = art('''
...##...
..####..
...##...
.##..##.
########
.##..##.
...##...
..####..''')
DIAMOND = art('''
...##...
..####..
.######.
########
.######.
..####..
...##...
........''')
PI = art('''
........
........
#######.
.##.##..
.##.##..
.##.##..
.##..##.
........''')
CHECK = art('''
........
.......#
......##
#....##.
##..##..
.####...
..##....
........''')
DISC = grid(lambda x, y: (x - 3.5) ** 2 + (y - 3.5) ** 2 <= 10)
RING = grid(lambda x, y: 6 <= (x - 3.5) ** 2 + (y - 3.5) ** 2 <= 13.5)

def common(n):
    # Screen codes 27-63 are the same in both sets.
    special = {27: text('['), 28: text('£' if 0xA3 in spleen else '#') if False else bold(spleen[0xA3]),
               29: text(']'), 30: art('''
...##...
..####..
.######.
...##...
...##...
...##...
...##...
...##...'''), 31: art('''
........
..##....
.##.....
########
.##.....
..##....
........
........''')}
    if n in special: return special[n]
    return text(chr(n))  # 32-63 are ASCII space .. '?'

graphics = {
    64: H(3, 4), 65: SPADE, 66: V(3, 4), 67: H(2, 3), 68: H(2, 2), 69: H(1, 1), 70: H(5, 5),
    71: V(2, 2), 72: V(5, 5), 73: arc('dl'), 74: arc('ur'), 75: arc('ul'),
    76: grid(lambda x, y: x == 0 or y == 7), 77: grid(lambda x, y: x == y or x == y + 1),
    78: grid(lambda x, y: x + y in (7, 8)), 79: grid(lambda x, y: x == 0 or y == 0),
    80: grid(lambda x, y: x == 7 or y == 0), 81: DISC, 82: H(6, 6), 83: HEART, 84: V(1, 1),
    85: arc('dr'), 86: grid(lambda x, y: x == y or x + y == 7 or x == y + 1 or x + y == 8), 87: RING,
    88: CLUB, 89: V(6, 6), 90: DIAMOND, 91: box(1, 1, 1, 1), 92: shade(lambda x, y: x < 4), 93: V(3, 4),
    94: PI, 95: grid(lambda x, y: x >= y), 96: [0] * 8, 97: V(0, 3), 98: H(4, 7), 99: H(0, 0),
    100: H(7, 7), 101: V(0, 0), 102: grid(lambda x, y: (x + y) % 2 == 0), 103: V(7, 7),
    104: shade(lambda x, y: y >= 4), 105: grid(lambda x, y: x + y <= 7), 106: V(6, 7),
    107: box(1, 1, 1, 0), 108: grid(lambda x, y: x >= 4 and y >= 4), 109: box(1, 1, 0, 0),
    110: box(0, 0, 1, 1), 111: H(6, 7), 112: box(0, 1, 1, 0), 113: box(1, 1, 0, 1), 114: box(0, 1, 1, 1),
    115: box(1, 0, 1, 1), 116: V(0, 1), 117: V(0, 2), 118: V(5, 7), 119: H(0, 1), 120: H(0, 2),
    121: H(5, 7), 122: grid(lambda x, y: x == 7 or y == 7), 123: grid(lambda x, y: x < 4 and y >= 4),
    124: grid(lambda x, y: x >= 4 and y < 4), 125: box(1, 0, 0, 1), 126: grid(lambda x, y: x < 4 and y < 4),
    127: grid(lambda x, y: (x < 4) == (y < 4)),
}
set1 = [text('@')] + [text(c) for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'] + [common(n) for n in range(27, 64)] + \
       [graphics[n] for n in range(64, 128)]
set2_over = {64: H(3, 4), 91: box(1, 1, 1, 1), 92: shade(lambda x, y: x < 4), 93: V(3, 4),
             94: grid(lambda x, y: (x + y) % 2 == 1), 95: grid(lambda x, y: (x - y) % 4 in (0, 1)),
             105: grid(lambda x, y: (x + y) % 4 in (0, 1)), 122: CHECK}
set2 = [text('@')] + [text(c) for c in 'abcdefghijklmnopqrstuvwxyz'] + [common(n) for n in range(27, 64)] + \
       [set2_over.get(n) or (text(chr(n)) if 65 <= n <= 90 else graphics[n]) for n in range(64, 128)]
rom = bytearray()
for s in (set1, set2):
    assert len(s) == 128
    for g in s: rom += bytes(g)
    for g in s: rom += bytes(b ^ 0xff for b in g)   # 128-255: reverse video
assert len(rom) == 4096
open(out, 'wb').write(rom)
print('ok', len(rom))
