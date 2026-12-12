# Adapt the converted BBCZ80 ACORN module (BBC MOS calls) to CrispBASIC CPC
# and mark it as an altered version (zlib clause 2): the MOS entries become
# the platform layer's OSWRCH / OSWORD / OSBYTE (src/cpc.s), a CALL to &FFxx
# goes to the layer's OSVEC instead of jumping into ROM, and TIME$ is the
# 24 characters of "Day,dd Mon yyyy.hh:mm:ss" without a terminator.
import sys
path = sys.argv[1]
s = open(path).read()
def sub(old, new):
    global s
    assert s.count(old) == 1, old
    s = s.replace(old, new)
sub('OSWRCH\t=\t0x0FFEE\t\n', '\t.globl\tOSWRCH\n')
sub('OSWORD\t=\t0x0FFF1\t\n', '\t.globl\tOSWORD\n')
sub('OSBYTE\t=\t0x0FFF4\t\n', '\t.globl\tOSBYTE, OSVEC\n')
sub('\tjp\t0(iy)', '\tjp\tOSVEC')
sub('\tld\tbc, #25', '\tld\tbc, #24')
s = ('; ALTERED: converted to sdasz80 syntax for CrispBASIC CPC (Brickwright);\n'
     '; MOS entries are the CPC layer\'s, CALL &FFxx goes to OSVEC, TIME$ is 24\n'
     '; characters. Original: BBCZ80 ACORN.Z80 by R.T. Russell.\n') + s
open(path, 'w').write(s)
