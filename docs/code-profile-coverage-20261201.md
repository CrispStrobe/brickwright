# Code examples and compiler coverage, 1 December 2026

This audit compares the Code tab's built-in example catalog and execution matrix
with the current CrispStrobe forks. A compiler target can produce an artifact
before Brickwright has a loader and runtime for it. “Wasm-hosted compiler” means
that a compiler runs in the app. “Wasm application” means that it emits a Wasm
program that needs its own execution host.

## Examples

CPCBasic has 13 in-app lessons, including the original box. The 12 new lessons
cover text and colour, arithmetic, input, arrays, sorting, DATA, loops, strings,
plots, charts and timed animation. Every listing passed the runtime test for its
expected text, pixels or animation. All 13 also ran from the Code example picker
in the production web build with remote requests blocked.

The clearest gaps in the built-in Code catalog are:

| Profile or route | Missing coverage |
| --- | --- |
| ACK Pascal, Modula-2 and ACK BASIC | No Code gallery examples on any route, including in-app CP/M, DOS, Z80 bench, Linux 68K and the enabled 8051 profiles. Compiler test fixtures exist separately. |
| C profiles | The in-app and Z80 C lessons select ACK CP/M. The catalog also has DOS 8086, hosted RISC-V and Arduboy lessons. The plain direct C, SDCC Z80, shecc and Smaller C actions have no dedicated variants. Common board gaps include Uno, Nano, Mega, ATmega328P, ATmega168P, ATtiny88/85, Pico, STM32F030, ESP8266 and Eater 6502. A lesson for one compiler on a machine is insufficient to qualify that machine's other compilers. |
| CrispBASIC compilation | No dedicated examples that select compiled CP/M or the conditional AVR Run route. The existing BBC-style source lessons are linked to the interpreter or PicoBB. |
| Cowgol | Ten common lessons cover the in-app path. The catalog also adds Z80 and AVR variants when their compiler is available. DOS, RISC-V and Eater 6502 have no dedicated Code gallery variants. The upstream Wasm application profiles have no Code integration or gallery entries yet. |
| Other gaps | fe, Forth and Tcl lessons are tagged for DOS or RISC-V, leaving the in-app DOS-backed gallery scope empty. The general catalog has no direct mapping for STC89C52, Uno/Nano or the ZX machines in ASM. AVR assembly also has a separate options-row selector. The SPIKE Python profile lacks dedicated general Code examples. |

Several BASIC hardware combinations surface the host interpreter in the
matrix. Their empty machine gallery scopes are distinct from a missing
native BASIC lesson. The machine library also supplies its own guest worksheets
for some BASIC implementations. The gaps above refer to the normal Code catalog
and skip export-only actions.

## Supplier and Brickwright execution status

| Supplier | Current fork | Brickwright status |
| --- | --- | --- |
| CrispBASIC | Main is `1d415494`, with #26–#29 work on compiler targets, worker execution, live graphics and desktop packages. All 11 files in Brickwright's compiler lock match current main byte for byte. | The app uses the interpreter and offers C source generation for all 34 profiles. Compiled CP/M 8080 runs through ACK, and compiled Uno/ATmega328P requires the configured binary64 AVR service. The two compiled Wasm targets and shared live SDL renderer still need an app Run adapter and Code lifecycle tests. |
| ACK | Main is `ecb53baf`. Merged Wasm hosting covers CP/M plus the STC12/STC15/STC15W/STC89/generic 8052 and Z80 bench compiler package. The merged packages cover C, Pascal, Modula-2 and ACK BASIC. Open #68 at `4d9cb494` packages 148 language/target pairs across 23 targets. At this snapshot #63 and #68 both need merge conflict resolution. | The integration branch pins #63 at `445e667d` and exposes CP/M, DOS 8086, PC/XT, Z80 bench, Linux 68K, FreeDOS 386 DPMI and selected 8051 language/part pairs. Its other supplier targets still need a matching guest or bytecode runtime. DPMI also requires its guest media. |
| Cowgol | Main is `bb18e623` with the #31 owned 8080 assembler and #32 qualification. GitHub still defaults to master, which is at #30, `f765aee`. The catalog has 23 build targets, including two emitted Wasm targets and a separate Wasm-hosted compiler toolchain. | The app still pins `79fae512` for its offline worker and offers in-app CP/M (8080 and Z80) and a subset of other machine routes through configured toolchains. The new CP/M package and both emitted Wasm targets still need worker and asset adoption. |

### What the remaining targets require

- **CrispBASIC:** `wasm32-wasi` and `wasm32-brickwright` both have supplier
  worker hosts. The latter adds GPIO and timing callbacks. The current supplier
  also delivers native SDL packages for macOS Intel/ARM64 and Windows x64, with
  Windows ARM64 using the web package for SDL. The Linux ELF builds, AVR and
  RP2040 firmware, micro:bit and other SDK boards, and compact targets such as
  PDP-11 V7, BK, BBC MOS, FUZIX, Atari TOS and Amiga CP/M-68K each need their
  corresponding app loader, runtime and execution checks. The C preview is
  already available for their target IDs. [Supplier platform matrix](https://github.com/CrispStrobe/crispbasic/blob/1d41549437c32a9d927ad0d7381d090cbc881821/PLATFORM-SUPPORT.md)
- **ACK:** #68 adds Fortran and Occam on all 23 candidate compiler targets and
  Algol 68S on ten. It records 408 checked target executions and 184
  explicit not-run cells per completed matrix, with final embedding evidence
  still pending at its saved head. Its extra families include EM22/24/44/EMVM,
  Linux i386/MIPS/PPC, Minix 68K, historical macOS, PDP-11 V7, generic 8052 and
  VideoCore IV. Native Wasm application output is outside ACK's published
  contract. Brickwright's existing V7 harness proof and earlier failed cases
  are in the [execution qualification](brickwright-execution-qualification-20261201.md).
  [ACK main](https://github.com/CrispStrobe/ack/blob/ecb53bafbd27dcae1033f83691081c12412b760e/README.md)
  · [Candidate target catalog](https://github.com/CrispStrobe/ack/blob/4d9cb494d1d25df07d953166878eba021f4c4895/wasm/targets.json)
  · [Candidate qualification](https://github.com/CrispStrobe/ack/pull/68)
- **Cowgol:** The portable compiler tools currently emit C, so a link step is
  needed to produce the final console or firmware application. The two emitted
  Wasm profiles have a separate application runner. Firmware ports include
  AVR Mega, RP2040 SRAM, micro:bit V2, ESP8266/ESP32 variants, STM32 Blue Pill,
  PyBadge and STC89C52RC. The new CP/M package still uses zmac for Z80 and uses
  Cowgol's assembler by default for 8080. For this audit, both variants compiled
  from the published ZIP in Node on macOS, booted and printed the expected line
  on Brickwright's installed `bw-board` CP/M machine, and returned to the
  prompt. This exercises the supplier API and board outside the Code tab.
  [Target catalog](https://github.com/CrispStrobe/cowgol/blob/bb18e62388b65c4dbbc91f655d10e1e7d4197615/doc/brickwright-targets.json)
  · [A02 qualification and archive](https://github.com/CrispStrobe/cowgol/tree/bb18e62388b65c4dbbc91f655d10e1e7d4197615/reports/a02-continuation-20261201)
