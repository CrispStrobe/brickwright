#!/bin/sh
# Host build of CrispBASIC Compact: plain C89 + stdio, any cc (clang, gcc).
#   sh compact/hal/host/build.sh            -> compact/build/host/cbasic
#   CC=gcc CFLAGS=-O0 sh compact/hal/host/build.sh
set -e
cd "$(dirname "$0")/../.."
B=build/host
mkdir -p "$B"
${CC:-cc} -std=c89 -pedantic -Wall -Wno-long-long -fno-strict-aliasing ${CFLAGS:--O2} \
  -DHAL_HAS_TIME -DCB_LOCO -DHAL_HAS_FILES -Isrc -o "$B/cbasic" \
  src/fp.c src/fpio.c src/fmath.c src/fconsts.c src/strs.c src/token.c \
  src/expr.c src/stmt.c src/prog.c src/out.c src/repl.c src/machine.c src/loco.c src/files.c \
  hal/host/hal_host.c
echo "built compact/$B/cbasic"
