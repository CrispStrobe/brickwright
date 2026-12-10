# Inline assembly on existing interpreters

These lessons target the assembler built into each interpreter. Use trusted
source and match the program to the CPU before running it. The Linux examples
execute on the selected native processor. The standard restricted WASM
interpreter refuses assembly, CALL and USR. See the
[assembler roadmap](../../docs/assembler-roadmap.md) for the separate guest
profiles.

Every example resets `P%` to the same buffer on both passes. `OPT 0` allows
the assembler to discover label addresses, then `OPT 2` checks the result.
Make the suggested edit and run the program again. The BASIC variable changes
the machine code emitted by the assembler.

| Source | What to inspect | Initial result | Edited result |
| --- | --- | --- | --- |
| [Linux x86-64](native/linux-x64.bas) | ECX counts iterations. EAX accumulates sevens and returns the result through USR. | 42 | Change n% from 6 to 9 for 63. |
| [Linux AArch64](native/linux-arm64.bas) | W1 counts down. W0 holds the result. SUBS sets the flags for B.NE. | 42 | Change n% from 6 to 9 for 63. |
| [Linux ARMv7](native/linux-armv7.bas) | R1 counts down. R0 returns the result and BX LR returns control. | 42 | Change n% from 6 to 9 for 63. |
| [Z80 multiply](z80/multiply.bas) | EXX moves the low word to alternate HL, then LD HL,0 clears the high word. | 42 | Change n% from 6 to 9 for 63. |
| [Z80 table](z80/table.bas) | CALL writes eight bytes to a separate DIM block. BASIC prints them one per line. | 6, 12, 18, 24, 30, 36, 42, 48 | Change n% from 6 to 9 for 9, 18, 27, 36, 45, 54, 63, 72. |
| [PicoBB Thumb](pico/thumb.bas) | A forward branch skips MOVS. A% and B% supply R0 and R1. USR returns R0 and CALL stores R1 at the address in R0. | 42, 72, 12345678 (hex) | Change n% from 2 to 5 for 45, 75, 12345678 (hex). |

Use a positive count for the multiply loops. They subtract one before
testing for zero. The Pico example uses the aligned `entry` and `write`
labels for its calls. It requires the console firmware. The logical pin
simulation in a browser has a different host contract.

## Find the edited instruction

Read the bytes **after** `NEXT`. For example, insert `PRINT ~code%%?1` on
x86-64 and check that the value changes from 6 to 9. The following offsets
count bytes from the start of the routine. Each column shows the complete
instruction in increasing address order, in hex.

| Interpreter | Address | Instruction | Initial bytes | Edited bytes |
| --- | --- | --- | --- | --- |
| x86-64 | `code%%` | `MOV ECX,n%` | `B9 06 00 00 00` | `B9 09 00 00 00` |
| AArch64 | `code%%` | `MOV W1,#n%` | `C1 00 80 52` | `21 01 80 52` |
| ARMv7 | `code%` | `MOV R1,#n%` | `06 10 A0 E3` | `09 10 A0 E3` |
| Z80 multiply | `code%` | `LD B,n%` | `06 06` | `06 09` |
| Z80 table | `code%+6` | `ADD A,n%` | `C6 06` | `C6 09` |
| PicoBB Thumb | `entry+4` | `ADDS R0,R0,#n%` | `02 30` | `05 30` |

On AArch64 the immediate starts at bit 5. The edit changes two bytes.
On the Pico, inspect the byte at `entry?4` even though the forward branch
skips the second instruction. The skipped instruction still occupies two
bytes in RAM.

## Run the checks

The portable source test checks listing preparation and exact diagnostic
boundaries in all four ordinary compiler census profiles.

```sh
node --test tests/assembler-existing.test.mjs
```

On a matching Linux host with the [native toolchain](../../native/README.md),
build the interpreter, then run the two variants. For the ARM Linux runners use
the same target, executable and runner settings as the
[CPU emulation suite](../../CPU-EMULATION.md). Apple Silicon SDL uses its
own allocation and instruction cache handling in the
[SDL bundle tests](../../tests/bundle-sdl.test.mjs).

```sh
npm run build:native
node --test tests/assembler-existing-native.test.mjs
```

To repeat the ARM checks on a Linux x86-64 host with the cross toolchains
and QEMU installed, use these settings from the repository root.

```sh
check_arm_listing() {
    CC="$2-gcc" CRISP_BASIC_TARGET="$1" npm run build:native || return
    CRISP_BASIC_TEST_NATIVE_TARGET="$1" \
    CRISP_BASIC_TEST_NATIVE_EXECUTABLE=".build/targets/$1/crispbasic-native" \
    CRISP_BASIC_TEST_NATIVE_RUNNER="{\"executable\":\"$3\",\"args\":[\"-cpu\",\"$4\",\"-L\",\"/usr/$2\"]}" \
        node --test tests/assembler-existing-native.test.mjs
}
check_arm_listing linux-armv7 arm-linux-gnueabihf qemu-arm cortex-a7
check_arm_listing linux-arm64 aarch64-linux-gnu qemu-aarch64 cortex-a53
```

The Z80 suite loads each numbered listing into four fresh environments.
The [portable guest](Z80.md) runs it in the editable source interpreter. The
BBCZ80 runner supplies a console shim. Full CP/M boots from the system image
and runs BBCBASIC.COM from a RAM disk. The CPC harness uses both rebuilt
[CrispBASIC CPC ROMs](../../rom/cpc/README.md) with Open CPC firmware.
Set the paths below to the respective checkouts. The [firmware checkout](https://github.com/CrispStrobe/open-cpc-firmware)
supplies the font for the CPC test harness.

```sh
export BRICKWRIGHT=/path/to/brickwright
export BW_BOARD=/path/to/bw-board
static="$BRICKWRIGHT/overlay/scratch-gui/static"
export BBCZ80_COM="$static/roms/bbcbasic.com"
export BW_CHIPS="$static/chips"
export CPC_FIRMWARE="$static/cpc-open/cpc-firmware.rom"
export CPC_FONT=/path/to/open-cpc-firmware/font/charset.bin
sh rom/cpc/build.sh
node --test tests/assembler-bbcz80-oracle.test.mjs tests/assembler-existing-z80.test.mjs
```

To run the PicoBB check, prepare Brickwright with its board dependencies,
set `BRICKWRIGHT` as above, and use the [pinned firmware with LittleFS](../../docs/picobb.md).
The test verifies the UF2 digest before booting it, checks that the typed
commands match CrispBASIC's listing adapter, and compares all three UART
output lines for both values of n%.

```sh
export PICOBB_UF2="$PWD/.build/picobb/bbcbasic_console_pico_filesystem.uf2"
node --test tests/assembler-existing-pico.test.mjs
```

## Execution evidence, 10 December 2026

The extended Z80 comparison passed 32 tests across the console runner,
CP/M, CPC and portable source. Each assembled the same 696 instructions
into 1,416 bytes in eleven batches. Each also executed both edits of both
lessons and the separate USR and CALL checks. The new [whole-array
fixture](../../tests/support/z80-oracle.mjs) reads both dimensions and
the five-byte image of 3.625 through an array descriptor. All four
paths then print −3.625, 1.25 and −12 after changes through the array,
an aliased cell and a signed integer stored in a type 5 scalar.
The CPC run used both upper ROMs rebuilt from this checkout with SDCC 4.5.0.
See [the Z80 guide](Z80.md) for the calling convention.
The BBCZ80 and portable encoding checks need
only BW_BOARD and BBCZ80_COM and can run in the first test file alone.

### Original machine baseline

All 20 combinations of program, operand and machine passed under Node
24.22.3. Each ran again with extra BASIC lines to read back the machine
code after execution. The 20 additional runs matched all 324 expected
bytes, including branch displacements, returns and the Z80 table address
allocated in each run. The original six listings are unchanged.

| Route | Combinations | Output checked | Bytes per readback |
| --- | ---: | --- | ---: |
| Linux x86-64, direct execution | 2 | 42 and 63 | 15 |
| Linux AArch64, QEMU Cortex-A53 | 2 | 42 and 63 | 24 |
| Linux ARMv7 hard-float, QEMU Cortex-A7 | 2 | 42 and 63 | 24 |
| BBCZ80 runner, CP/M 2.2 cold boot and CPC 6128 with two rebuilt upper ROMs | 12 | Both products and all eight table entries on each machine | 16 or 13 |
| RP2040 emulator, PicoBB console firmware | 2 | Both USR returns and the 32-bit CALL store over UART | 12 |

The Linux binaries used [the pinned BBCSDL sources](../../upstream.lock.json),
GCC 14.2.0, NASM 2.16.03 and GNU binutils 2.44. The ARM runs used QEMU
user mode 10.0.13. NASM, GNU as and SDASZ80 (SDCC 4.5.0) independently
assembled equivalent instruction sequences to check the expected bytes.
For the Thumb check, `ADDS R0,#n` selects PicoBB's two-operand encoding.

Machine inputs came from [bw-board 6cda632](https://github.com/CrispStrobe/bw-board/tree/6cda6322fcdc2aee6be9e92efcb8ac74a9b23544),
[Brickwright 2d9a529](https://github.com/CrispStrobe/brickwright/tree/2d9a52977a77d419cec02fa4acddeb0f28dc95f1)
and the [Open CPC font](https://github.com/CrispStrobe/open-cpc-firmware/tree/2c16cff3e136ebace69c7a4cea888132231578b9).
Both rp2040js 1.3.3 and 1.3.4 passed with the [LittleFS image](https://github.com/CrispStrobe/brickwright-media-lab/tree/acad5702f8fe1234807caedf4e784ad5762138d0/projects/picobb-rp2040)
matching [the firmware lock](../../pico/picobb.lock.json).
The ARM, Z80 and Pico results cover emulated execution. No physical
boards or graphics paths were tested.
