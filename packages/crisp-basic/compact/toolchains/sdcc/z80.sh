#!/bin/sh
# SDCC 4.5 Z80 builds for the toolchain comparison (TOOLCHAINS.md), made with
# the regular build script (hal/cpc/build.sh, unchanged) and copied to
# compact/build/tc/sdcc-z80-OPT:
#   sh compact/toolchains/sdcc/z80.sh OPT
#     OPT  default  pure C float core, SDCC's default allocator   (variant c)
#          size     pure C, --max-allocs-per-node 100000          (variant c + the release flag)
#          asm      asm float core, --max-allocs-per-node 100000  (variant release, the shipped image)
# SDCC has no faster code option worth having: --opt-code-speed is larger,
# not faster, and miscompiled VAL() (compact/README.md); the build script
# refuses it. The default allocator is the "speed of compiling" setting.
set -e
cd "$(dirname "$0")/../.."
O=${1:-size}
case $O in
  default) V=c; F=;;
  size)    V=c; F="--max-allocs-per-node 100000";;
  asm)     V=release; F=;;
  *) exit 2;;
esac
SDCCFLAGS="$F" sh hal/cpc/build.sh $V >/dev/null 2>&1 || { echo "sdcc z80 $O: build failed" >&2; exit 1; }
[ $V = release ] && S=build/cpc || S=build/cpc-$V
B=build/tc/sdcc-z80-$O
rm -rf "$B"; mkdir -p build/tc; cp -R "$S" "$B"
node --input-type=module -e "
import { sizes } from './tools/sizes.mjs'; import fs from 'node:fs';
const s = sizes('$B');
const m = Object.fromEntries(Object.entries(s.modules).filter(([k]) => k !== 'crt0'));
fs.writeFileSync('$B/sizes.json', JSON.stringify({ modules: m, total: s.total }) + '\n');
console.log('built compact/$B', JSON.stringify({ modules: m, total: s.total }));
"
