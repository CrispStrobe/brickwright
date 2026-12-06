# Spectrum and micro:bit V2 qualification, 5 December 2026

The compiled IDE, board and CrispLib integration at [checkpoint `e9f643b`](https://github.com/CrispStrobe/crispbasic/commit/e9f643b9ffbcda2e4c43037deb00b5c81f785c52) produced the following target artifacts on Linux x64.

## ZX Spectrum

SDCC 4.2.0 #13081 linked the [scrolling BASIC test](../../tests/compiler-spectrum.test.mjs) into a 16,384-byte ROM with SHA-256 `85385c63baed6aac0c0ea6c65eb9924a07865d3eacc973c110368338fbd90b8b`. The pinned Brickwright Z80 and ULA booted it twice, with initial display RAM filled with `00` and `A5`. Both runs reached HALT after wrapping the text, scrolling it one row and printing the integer 7. The test compared all 6,144 bitmap bytes to the expected glyphs and positions, and all 768 attributes to `47` hex. The final bitmap SHA-256 was `4432a0df586d9c83515a30edb61dbcdc87a89b798a2a9d3fe1287d273cf7912b`. Physical Spectrum hardware remains untested.

From the CrispBASIC repository, with SDCC on PATH:

```sh
work=$(mktemp -d)
git clone --filter=blob:none --no-checkout https://github.com/CrispStrobe/bw-board.git "$work/bw-board"
git -C "$work/bw-board" sparse-checkout set src
git -C "$work/bw-board" checkout --detach b63701e58f47b949503a0779eb8453bab3262c91
CRISPBASIC_SPECTRUM_BOARD="$work/bw-board" node --test tests/compiler-spectrum.test.mjs
```

## BBC micro:bit V2

Both fixtures went through the public `compile` command for the nRF52833. The SDK linked the ARM ELF and packaged the Intel HEX. The ELF symbol table contained the 1,164-byte floating-point formatter `_printf_float` in both images. The `_scanf_float` symbol was absent from each. The figures below describe linked firmware. Device execution remains open.

| BASIC fixture | Flash bytes | Static RAM bytes | Packaged firmware.hex SHA-256 |
| --- | ---: | ---: | --- |
| `examples/compiler/targets/numeric.bas` | 51,544 | 1,068 | `efcee52a4daf08ceda49b7363c3f183fda21eb3e43afd37576a7087b315abf23` |
| `examples/compiler/return-parameters.bas` | 31,816 | 1,108 | `e6d1c5ca96815cf8c68e52601c196d02938cd1dc13bc9619dab88fcd66900a13` |

The SDK reported 524,288 bytes of flash and 126,976 bytes of static RAM available after reserving 4,096 bytes for the stack. The build used PlatformIO Core 6.1.18, Nordic nRF52 platform 10.9.0, Arduino Nordic nRF5 framework 1.800.0 and ARM GCC 7.2.1 (PlatformIO package 1.70201.0).

From the repository, with PlatformIO Core 6.1.18 on PATH:

```sh
work=$(mktemp -d)
node bin/crispbasic.mjs compile examples/compiler/targets/numeric.bas --target microbit-v2 --timeout 900000 --json -o "$work/numeric.zip" > "$work/numeric.json"
node bin/crispbasic.mjs compile examples/compiler/return-parameters.bas --target microbit-v2 --timeout 900000 --json -o "$work/return.zip" > "$work/return.json"
unzip -p "$work/numeric.zip" firmware.hex | sha256sum
unzip -p "$work/return.zip" firmware.hex | sha256sum
```
