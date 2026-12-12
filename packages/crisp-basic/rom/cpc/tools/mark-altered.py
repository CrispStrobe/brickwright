# Mark the converted MAIN module as an altered version (zlib clause 2) and
# give the start-up banner our name; Russell's copyright notice stays.
import sys
path = sys.argv[1]
s = open(path).read()
old = '.ascii\t"BBC BASIC (Z80) Version 5.00  "'
assert old in s, 'banner not found'
s = s.replace(old, '.ascii\t"CrispBASIC CPC (from BBCZ80 5)"')
s = ('; ALTERED: converted to sdasz80 syntax for CrispBASIC CPC (Brickwright);\n'
     '; start-up banner renamed. Original: BBCZ80 MAIN.Z80 by R.T. Russell.\n') + s
open(path, 'w').write(s)
