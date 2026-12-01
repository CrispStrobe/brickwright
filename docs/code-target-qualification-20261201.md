# Code target qualification, 1 December 2026

The current Brickwright compiler package is ACK
`ac29fdc5988477925998cc3a63ad9b5840137f14`. It supplies 45 artifact-export routes across nine targets and 24
Run and Download routes for EMVM, EM22, EM24, and EM44. These builds compile locally.
See [artifact format tests](../test/ack-build-artifacts.test.mjs) and
[EM22 execution tests](../test/ack-em22-console.test.mjs).

The local build used Emscripten 4.0.23 and the completed native staging
tree from the same ACK commit. One upstream fixture for each of the 148
pairs emitted an artifact at both optimization levels. The receipts
record the package digest and the hash for each artifact.
[`-O0` receipt](receipts/ack-main-20261201-compile.json)
[`-O1` receipt](receipts/ack-main-20261201-compile-o1.json)

The source-addressed release reuses the verified native and Wasm compiler
outputs and updates the filesystem decoder. Its archive SHA-256 is
`3366296ab2c63d8b35feab9f4729bd19e5fae53122b0a36e0efe1d3d2760a30e`.
All 296 repeat compiles from the release produced byte-identical artifacts
against the two receipts above. The release manifest and all 145 payload
hashes passed consumer verification.
[ACK source-addressed release](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-ac29fdc5988477925998cc3a63ad9b5840137f14)

## ACK candidates

The candidate inventory contains 148 pairs across 23 targets from the
[merged ACK #68 catalog](https://github.com/CrispStrobe/ack/blob/919090f403c49f2df89ef40c3eafe16fbccf7ced/wasm/targets.json).
Brickwright has 71 Run pairs, including four generic 8052 routes, four
PDP-11 UNIX V7 routes, and 24 in-app EM console routes. Another 37 pairs are
download-only, and 40 have no enabled route.
The 8052 pairs still support the earlier Scratch-stage artifact export.
The remaining candidates need Code editor routes and matching execution
support for Run. BASIC in this table means ACK BASIC.

| Compiler target | Run profiles | Download profiles added | Other candidates |
| --- | --- | --- | --- |
| `cpm` | C, Pascal, Modula-2, BASIC, Fortran, Occam | — | — |
| `em22` | C, Pascal, Modula-2, BASIC, Fortran, Occam | All Run profiles | — |
| `em24` | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | All Run profiles | — |
| `em44` | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | All Run profiles | — |
| `emvm` | C, Pascal, Modula-2, BASIC | C, Pascal, Modula-2, BASIC | Fortran, Occam |
| `linux386` | — | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | — |
| `linux68k` | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | All Run profiles | — |
| `linuxmips` | — | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | — |
| `linuxppc` | — | C, Pascal, Modula-2, BASIC, Fortran, Occam, Algol 68S | — |
| `mcs51` | C, Pascal, Modula-2, BASIC | C, Pascal, Modula-2, BASIC | Fortran, Occam |
| `minix68k` | — | C, Pascal, Modula-2, BASIC | Fortran, Occam, Algol 68S |
| `msdos386` | C, Pascal, Modula-2, BASIC | — | Fortran, Occam, Algol 68S |
| `msdos86` | C, Pascal, Modula-2, BASIC, Fortran, Occam | — | — |
| `osx386` | — | C, Pascal, Modula-2, BASIC | Fortran, Occam, Algol 68S |
| `osxppc` | — | C, Pascal, Modula-2, BASIC | Fortran, Occam, Algol 68S |
| `pc86` | C, Pascal, Modula-2, BASIC | — | Fortran, Occam |
| `pdpv7` | C, Pascal, Modula-2, BASIC | C, Pascal, Modula-2, BASIC | Fortran, Occam |
| `rpi` | — | C, Pascal, Modula-2, BASIC | Fortran, Occam |
| `stc12` | C, Pascal | — | Modula-2, BASIC, Fortran, Occam |
| `stc15` | C, Pascal, Modula-2, BASIC | — | Fortran, Occam |
| `stc15w` | C | — | Pascal, Modula-2, BASIC, Fortran, Occam |
| `stc89` | C | — | Pascal, Modula-2, BASIC, Fortran, Occam |
| `z80bench` | C, Pascal, Modula-2, BASIC | — | Fortran, Occam |

The generic 8052 Run profile boots the packaged C, Pascal, Modula-2 and
integer ACK BASIC listings on a standard 8052 console core with 32 KiB XDATA.
Unit tests run both optimization levels. The Code test checks UART output,
Stop, target switching and downloading the firmware. See the
[8052 build notes](../scripts/patches/emu8052-console.md).
For PDP-11 V7, Code stages the executable in a fresh copy of the user's
verified RL02 disk and boots it with the packaged Open SIMH worker. C,
Pascal, Modula-2 and ACK BASIC each have a runnable example. The packaged
V7 archive incorporates the merged [signal-wrapper fix](https://github.com/CrispStrobe/ack/pull/97).
See [PDP-11 instructions and tests](ACK-EXECUTION-QUALIFICATION.md#pdp-11-unix-v7).

EMVM uses the compact integer runtime from ACK main `462a80f53`.
C, Pascal, Modula-2 and BASIC each ran the same example under the native
ACK runner and the packaged Wasm interpreter. Code retains the .out
download on the EMVM profile. EM22 has a separate console profile for the
same languages with floating-point support. See [the EMVM qualification](ACK-EXECUTION-QUALIFICATION.md#emvm-console)
and [the EM22 qualification](ACK-EXECUTION-QUALIFICATION.md#em22-em24-and-em44-consoles). EM24 and EM44 use the same checked runner with distinct word and pointer widths.
The three floating-point EM models also run Fortran and Occam. EM24 and
EM44 run Algol 68S. Those eight routes have dedicated gallery entries,
source files, and .out downloads. All eight gallery programs ran in
Chromium and macOS WKWebView. Chromium also verified the downloaded
image widths, worker teardown after Stop and machine changes, and
the diagnostic for denied file access. The unit test compiles and
runs each gallery entry at both optimization levels.

The Fortran and Occam profiles also run CP/M and DOS 8086 .COM files from
Scratch stage or the matching machine. Both optimization levels passed
each upstream greeting and algorithm fixture and both single-file Code
examples per language. The upstream algorithms exercise formatted Fortran
I/O and separate translation units, and Occam channel transfers with
nested parallelism.
The Chromium gate covers eight live Code runs, executes each downloaded
.COM, verifies terminal cleanup on machine changes, and checks that Stop
cancels a held compiler startup before it launches a guest.
The same eight routes produced the expected Controller output in a
visible macOS WKWebView. A hidden view attached the guest but received
zero animation frames, so it could not qualify guest execution.
[Live gate](../scripts/verify-code-ack-retro-frontends.mjs)

The Linux 68K profile runs the Fortran, Occam, and Algol 68S console lessons
in Controller and offers a static ELF download. The upstream greeting and
runtime fixtures for each language passed at both optimization levels.
Chromium verified both Code examples per language, the downloaded
executables, Stop during worker startup, and terminal cleanup after a
machine change. The unit test also checks that the console refuses open.
[Live Linux 68K check](../scripts/verify-code-ack-linux68k.mjs)

The previously failing Algol F-line opcode `0xf23c` now executes via the
Musashi fork's scoped FPU decoder. The package source commit is
`5314281ae0992237bba50e14565e245a744f328a`. The two Algol fixtures passed
in Node, Chromium, and macOS WKWebView with the same worker API.
[Musashi package and license manifest](https://github.com/CrispStrobe/Musashi/blob/c455953fc2d0129a2a81fbfc3c2b5284c0ab3ca5/dist/web/manifest.json)

Fortran, Occam, and Algol 68S also export static Linux ELF files for i386,
little-endian MIPS, and big-endian PowerPC from Scratch stage. The
artifact validator checks the architecture, byte order, segment bounds, and
that the entry points to file-backed executable data. The live download
gate checks the same bytes from Code with remote requests blocked.
[Live download check](../scripts/verify-code-ack-downloads.mjs)

## Cowgol build targets

The [Cowgol main catalog](https://github.com/CrispStrobe/cowgol/blob/f140190f84062ab074ce036d55dd4f0ba8db9996/doc/brickwright-targets.json)
enumerates 23 build targets. This checkpoint qualifies two new console
routes. The in-app WASI and Brickwright builds start with the source in
Code, run in a worker and offer the produced binary for download.

| Target IDs | Brickwright status |
| --- | --- |
| `wasm32-wasi`, `wasm32-brickwright` | Console Run and Download tested. Requires the configured compiler. The Brickwright host supports print callbacks. |
| `cpm8080`, `cpmz80` | Existing offline compiler and CP/M runtime. The updated supplier assembler/toolchain bundle still needs a consumer intake. |
| `arduino-uno`, `arduino-nano`, `atmega168p`, `eater6502`, `riscv32`, `msdos` | Existing machine routes with a configured compiler. Requalify against the main pin before changing their build endpoints or claims. |
| `cgen-host`, `cgen-console`, `wasm-tools` | Supplier build tools and C entry points. Need a standalone export or runtime contract before adding Code actions. |
| `arduino-mega`, `rp2040-sram`, `microbit-v2`, `esp8266`, `stm32`, `pybadge`, `esp32`, `esp32-c3`, `esp32-s3`, `stc89c52rc` | Candidate firmware routes. Each needs its pinned driver, exact device loader, positive console or digital I/O evidence, and negative format checks. |

## Upstream identities checked

| Repository | Observed ref |
| --- | --- |
| ACK main and packaged compiler | `ac29fdc5988477925998cc3a63ad9b5840137f14` |
| Cowgol master | `d371255e5611e4ab4b0c34a2023e4f4f9d296740` |
| CrispBASIC main | `38117d7cfda90e2b782a88719858b7973ed9f134` |
| bw-board master | `17e4db8b3bfe3171a1571e184f84c8033642ce71` |
| bw-circuit-ui master | `a1f737d362e90371f43415544d0c44de6038e01c` |

The board runtime still uses its previously qualified package. Brickwright
main through #2052 incorporates the CrispBASIC compiler and interpreter
source pin `f835e719ca5ee2c7172282a8a498fa6426acf119` and the Cowgol CP/M
package with the owned assemblers. Cowgol's direct application compiler
uses the separate `f140190f84062ab074ce036d55dd4f0ba8db9996` source pin.

### Supplier intake gates

- Cowgol #35 adopts its own Z80 assembler for the portable CP/M path.
  The hosted candidate archive identifies source `ae95b0c702827d3e8763db27376296a03691f096`
  and SHA-256 `31ec1113859c05c8ea263b25d7072de7cf193fbbd29524f2a7a5e4287a1c849f`.
  All 31 payload hashes matched. The upstream compiler API built the ten
  existing Brickwright gallery programs on both CP/M profiles with the
  owned assemblers. All 20 .COM files terminated with the expected console
  text in the Brickwright CP/M emulator. Brickwright #2051 adopted the
  owned assemblers through its packaged CP/M worker. This update leaves
  the direct Cowgol Wasm application path on its separate compiler pin.
- CrispBASIC #30 adds compiled structures, scoped error handling and
  additional control flow. Stage the compiler and runtime from the same
  upstream revision. Run a structure, error-handler and GOSUB fixture
  through the in-app compiler. Render a program with text and graphics
  through the Controller SDL widget and verify cancellation and a retained
  completed frame before updating the profile pin.
- bw-board's XT changes move the motherboard into the existing source
  graph. Update the board package and verify the external BIOS reaches
  POST, the existing ACK PC/XT boot image runs, and the 8086 DOS route
  still boots. Exercise machine switch and Stop with a live Controller
  terminal before replacing the board package.
