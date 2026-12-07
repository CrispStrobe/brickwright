# CrispBASIC on RV32, built by stc-compiler's GCC 8.3 bundle

The program `10 FOR I = 1 TO 3 / 20 PRINT I / 30 NEXT I / 40 END`, generated as
C by CrispBASIC's `riscv32` target, lowered with `#line` markers for
`editor.bas` (basic-source-lines.js, stride 0) and built the way
stc-compiler's `riscv32-gcc` target builds it (`riscv-gcc/` bundle: GCC 8.3.0,
picolibc, `-march=rv32imac -mabi=ilp32 -Os -ffunction-sections
-fdata-sections -Wl,--gc-sections`) plus `-g`. Built on Linux x86-64 on
2026-12-06.

- `image.json`: the loadable `{entry, segments}` image (bytes base64), as the
  service returns it. It is byte-identical to the build without `-g` and
  without the markers.
- `decodedline.txt`: the `./main.c` unit of the bundle's own `objdump
  --dwarf=decodedline` (binutils 2.32), which ends sequences without `-` rows.
