#!/bin/sh
# SPDX-License-Identifier: BSD-3-Clause
# Minimal pinned FCC 6303 toolchain for CrispBASIC's direct FUZIX target.
set -eu
prefix=${1:?Usage: install-fcc6303.sh ABSOLUTE_PREFIX}
case "$prefix" in /*) ;; *) printf '%s\n' 'The installation prefix must be absolute.' >&2; exit 2 ;; esac
fcc_revision=7b2a72edea6967e7df0b32e1e898fdea1754cc67
bin_revision=791db957f9fb451dfb0b7faf8a77aa435a75ed7b
fcc_source=${FCC_SOURCE_DIR:-$prefix/src/fcc}
bin_source=${FCC_BINTOOLS_SOURCE_DIR:-$prefix/src/bintools}
jobs=${JOBS:-2}
host_cc=${CC:-cc}
mkdir -p "$prefix/bin" "$prefix/lib/6303/include" "$prefix/tmp"
export TMPDIR="$prefix/tmp"
checkout() {
    repository=$1 directory=$2 revision=$3
    if [ ! -d "$directory/.git" ]; then
        mkdir -p "$directory"
        git -C "$directory" init -q
        git -C "$directory" remote add origin "$repository"
        git -C "$directory" fetch -q --depth 1 origin "$revision"
        git -C "$directory" checkout -q --detach FETCH_HEAD
    fi
    [ "$(git -C "$directory" rev-parse HEAD)" = "$revision" ] || {
        printf '%s\n' "Toolchain source must be at pinned commit $revision: $directory" >&2; exit 2;
    }
    git -C "$directory" diff --quiet
}
checkout https://github.com/EtchedPixels/Fuzix-Compiler-Kit.git "$fcc_source" "$fcc_revision"
checkout https://github.com/EtchedPixels/Fuzix-Bintools.git "$bin_source" "$bin_revision"
make -C "$fcc_source" -B -j "$jobs" CC="$host_cc" CCROOT="$prefix" cc cc0 cc1.6800 cc2.6800 copt
make -C "$fcc_source/Preprocessor" -j "$jobs" CC="$host_cc" cpp.o hash.o main.o token1.o token2.o
# glibc >= 2.38 supplies strlcpy/strlcat. Older hosts can set FCC_CPP_LIBS=-lbsd.
# Word splitting of this optional, user-supplied linker flag list is intentional.
"$host_cc" -O2 "$fcc_source/Preprocessor/cpp.o" "$fcc_source/Preprocessor/hash.o" \
    "$fcc_source/Preprocessor/main.o" "$fcc_source/Preprocessor/token1.o" \
    "$fcc_source/Preprocessor/token2.o" -o "$prefix/lib/cpp" ${FCC_CPP_LIBS:-}
make -C "$bin_source" -j "$jobs" CC="$host_cc" as6800 ld6800 nm6800
cp "$fcc_source/cc" "$prefix/bin/fcc"
for file in cc0 cc1.6800 cc2.6800 copt rules.6800 cc.hlp; do cp "$fcc_source/$file" "$prefix/lib/$file"; done
for file in as6800 ld6800 nm6800; do cp "$bin_source/$file" "$prefix/bin/$file"; done
# The upstream common archive-order script calls nmz80 for the shared object format.
ln -sf nm6800 "$prefix/bin/nmz80"
PATH="$prefix/bin:$PATH" make -C "$fcc_source/support6303" -B -j "$jobs" lib6303.a
cp "$fcc_source/support6303/lib6303.a" "$prefix/lib/6303/lib6303.a"
# Upstream's 6303 archive omits the generic 6800-compatible long-add helper.
"$prefix/bin/fcc" -m6303 -c "$fcc_source/support6800/__plusl.s" -o "$prefix/lib/6303/plusl.o"
ar q "$prefix/lib/6303/lib6303.a" "$prefix/lib/6303/plusl.o"
rm "$prefix/lib/6303/plusl.o"
cat >"$prefix/toolchain-provenance.json" <<EOF
{"fcc":"$fcc_revision","bintools":"$bin_revision","target":"6303","runtimeAdjustment":"include upstream generic6800 __plusl helper"}
EOF
printf '%s\n' "FUZIX_CC=$prefix/bin/fcc"
