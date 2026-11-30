# PicoBB: interpreting CrispBASIC on RP2040

This route runs an actual BBC BASIC interpreter on the Pico, rather than running host WASM against a logical Pico profile or compiling the BASIC into firmware. CrispBASIC supplies a portable library written in ordinary BASIC, a source-to-console listing adapter, locked firmware inputs and shared qualification fixtures. The pinned upstream [PicoBB](https://github.com/Memotech-Bill/PicoBB) firmware is **unmodified**.

| Route | What executes | Where |
| --- | --- | --- |
| `--backend wasm --target pico` | Host BBCSDL interpreter and logical pin bridge | Browser/Node WASM; no RP2040 instructions |
| PicoBB (this guide) | Upstream console interpreter, authored program and portable BASIC library | RP2040 UART console; emulator execution is separately qualified |
| `compile --target pico` | Independent compiler's generated C and Pico SDK runtime | RP2040 firmware; no BASIC interpreter |

See [named logical targets](../BOARD-TARGETS.md) and [compiled MCU firmware](../COMPILING-BOARDS.md) for the other routes.

## Rebuild the pinned firmware

The source of truth is [pico/picobb.lock.json](../pico/picobb.lock.json). It records the PicoBB revision, its **own** BBCSDL and LittleFS revisions, Pico SDK 2.1.1, the build configuration, toolchain identity, firmware digests and BASIC library digest. The BBCSDL revision differs from the native/WASM CrispBASIC lock.

The reviewed firmware uses Ubuntu 24.04's ARM GCC 13.2.1 (see the exact package version in the lock). On Linux, with Git, CMake, Make, Python 3, a host C compiler, ARM GCC and its required toolchain libraries available:

```sh
bash pico/build-firmware.sh .build/picobb
```

Use a dedicated build/output directory. The script creates and removes its work tree (also configurable through `PICOBB_WORK`); do not point that variable at valuable existing files. It fetches locked Git objects, builds `BOARD=pico STDIO=UART SERIAL_DEV=0 SOUND=NONE`, creates the empty LittleFS media with the upstream utilities, and compares both output SHA-256 digests with the reviewed media.

| Artifact | Meaning |
| --- | --- |
| `bbcbasic_console_pico.uf2` | Console interpreter firmware |
| `bbcbasic_console_pico_filesystem.uf2` | Firmware plus the initial 128 KiB LittleFS image used for emulator qualification |
| `receipt.json` | Source revisions, compiler versions, build command, expected and actual hashes |

A digest mismatch is a failed reproduction, not a new qualified image. Changing SDK, compiler or media requires deliberate review and renewed execution evidence. Firmware is rebuilt, not vendored into the BASIC package. Preserve upstream and SDK notices when redistributing it; see [third-party notices](../THIRD-PARTY-NOTICES.md).

## Prepare and submit BASIC source

The pinned console accepts numbered BASIC through UART0. The independent [listing adapter](../pico/picobb-library.mjs) accepts text, preserves the physical-line identity of user code, appends the portable library, then appends `RUN`. A console sender must issue `NEW` before entering the listing, own transport pacing and prompt/completion detection, and not treat echoed characters as program output.

```js
import {crispBasicPicoProgram} from './pico/picobb-library.mjs';

const program = crispBasicPicoProgram(
    'PROCpinMode(15, "output")\nPROCdigitalWrite(15, 1)\nPROCdelay(10)\nEND\n'
);
console.log(['NEW', ...program.commands].join('\n'));
console.log(program.sourceMap);
```

This example prepares the listing; it does not open a serial port, flash a device or run the program. The returned `commands` end with the 57 library lines and `RUN`, `lines` identifies authored and BASIC line numbers, and `sourceMap` maps BASIC numbers back to physical source lines. The sender supplies the initial `NEW`. The package does not provide a standalone PicoBB serial upload command.

Source constraints are deliberately stricter than the native/WASM hosts:

- Numbered or unnumbered source, never mixed. User numbers must be increasing and between 1 and 65279; unnumbered programs use physical line numbers.
- Printable ASCII on nonblank lines, no tabs or accented characters, and at most 240 characters per typed line including its number.
- Library lines start at 65280 with `END` so falling off the authored program does not run library definitions. Normal user `DEF` overrides retain BBC BASIC's lookup semantics.
- Invalid input produces `PicoBBSourceError` with the offending physical line where applicable. Tokenized inputs are not accepted by this text adapter.

## Portable digital-I/O and timing

Use the same six library names as the WASM simulation bridge: `PROCpinMode`, `PROCdigitalWrite`, `PROCdigitalToggle`, `FNdigitalRead`, `PROCdelay` and `FNmillis`. The library uses PicoBB's documented `SYS` access to pico-sdk GPIO and timer functions, not a JavaScript bridge.

| Contract | PicoBB behavior |
| --- | --- |
| Admitted pins | GP2–GP22 and GP25–GP28; GP0/GP1 reserved for UART0; GP23/GP24 excluded |
| Modes | `"input"`, `"output"`, `"input-pullup"` |
| Initialization | First portable call releases admitted pins, disables pulls, clears output latches and establishes timer origin |
| Write/toggle | Requires output direction; write takes numeric 0 or 1, toggle XORs the retained hardware latch |
| Read | Samples GPIO input; an undriven plain input is not the deterministic host's floating-input error model |
| Delay | Nonnegative integer milliseconds, bounded accumulated time; waits against the RP2040 timer |
| Millis | Accumulated requested portable delay, starting at zero; not arbitrary elapsed wall-clock time |

The library's ordinary validation errors use BASIC errors 201–205 for invalid pin, mode, level, time and non-output writes/toggles. An excessive accumulated delay prints a time-limit message and ends. It does not expose every MCU peripheral or promise the restricted WASM host's isolation: this is a real interpreter with its own `SYS` facilities.

## Reproduce the qualification

In this repository:

```sh
node --test tests/picobb-library.test.mjs
npm run build:wasm
node --test tests/picobb-reference.test.mjs
```

The first suite checks the exact library hash, source numbering, console-line limits, pin inventory and approved library calls. The second runs the **actual** built BBCSDL WASM interpreter with a deterministic logical host restricted to the PicoBB pins. Neither test runs the RP2040 firmware.

The [shared corpus](../pico/qualification-corpus.mjs) contains fixed expected UART output, pad-state changes, input stimuli and delay deadlines for five programs: blink, procedure pulses, Pico pin I/O, latch/mode retention and caught errors. A separate refusal checks that console pins cannot be disturbed.

The firmware-execution leg lives in [Brickwright's RP2040 test](https://github.com/CrispStrobe/brickwright/blob/main/test/crispbasic-picobb-rp2040.test.mjs). In a compatible, prepared Brickwright checkout (with the supplier and machine revisions pinned for that checkout), use:

```sh
PICOBB_UF2=/absolute/path/to/bbcbasic_console_pico_filesystem.uf2 \
  CRISPBASIC_PICOBB_REQUIRED=1 \
  node --test test/crispbasic-picobb-rp2040.test.mjs
```

The test verifies the firmware hash, boots the actual interpreter on the RP2040 machine, types the source and library, drives circuit inputs, checks the prompt, output and ordered pad transitions, and compares transition times with the portable delay anchors. With the required flag, missing firmware is a failure, not a skip.

One known emulator gap is explicit in the corpus: the rp2040js adapter's output-pad read-back can be stale while driving. The Pico pin-I/O fixture records distinct expected emulator output for that column; it does not qualify output-pad read-back on silicon. Timing checks require transitions at or after their anchors and before the following delay deadline, not zero instruction overhead. Physical hardware and full PicoBB language compatibility require their own tests.

## Ownership

The library, listing adapter, firmware lock and reference fixtures are maintained here. The consumer's actual serial/machine and circuit integration is maintained in Brickwright. Keep the mirrored library byte-identical and update the lock and shared expectations with any deliberate contract change. See [architecture](../ARCHITECTURE.md) and [portable simulation](../SIMULATION.md).
