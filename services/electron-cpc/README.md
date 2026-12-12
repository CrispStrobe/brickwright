# Open CPC runtime for Electron Starter

These are unmodified files from [Brickwright #2647 at 79c5e0dc](https://github.com/CrispStrobe/brickwright/tree/79c5e0dce6084e05d259682ab23596a24560ccd4/overlay/scratch-gui).
The CPC subset contains the firmware, extension, BBCZ80 and MOS/assembler
ROMs, their notices, the full upstream manifest, the chips core and its
session adapter. The Compact ROMs named in that manifest are unused here.
The [loader](../../scripts/lib/electron-cpc-runtime.mjs) verifies the exact
dependencies before use. Keep this set together. Its file block is at
`&AE90`, and the expansion bank routines depend on the same RAM map.

When the regular machine profiles ship this exact set, point the loader and
packager at that copy, remove this directory and rerun the gallery, both
guided tours and the independent Compact and C64 checks. To refresh the
pin, take the same files from one reviewed revision and update the hashes
and revision together. Do not mix the two firmware generations.
