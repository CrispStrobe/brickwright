# ACK execution in Brickwright

Brickwright ships the [ACK Wasm release](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-ac29fdc5988477925998cc3a63ad9b5840137f14)
for `ac29fdc5988477925998cc3a63ad9b5840137f14`. The build receipt identifies
the reused compiler and runner binaries and the source-bound decoder update.
The package manifest lists supported compilation targets and languages.
Brickwright exposes Run profiles for combinations verified with the production
machine loaders and guest emulators.

## Runnable profiles

| ACK target | Brickwright execution | Qualified languages |
| --- | --- | --- |
| `emvm` | Scratch stage profile and EMVM text console in Controller | C, Pascal, Modula-2, ACK BASIC |
| `em22` | Scratch stage profile and EM22 text console in Controller | C, Pascal, Modula-2, ACK BASIC |
| `em24` | Scratch stage profile and EM24 text console in Controller | C, Pascal, Modula-2, ACK BASIC |
| `em44` | Scratch stage profile and EM44 text console in Controller | C, Pascal, Modula-2, ACK BASIC |
| `cpm` | CP/M console on the Z80 bench | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam |
| `msdos86` | 8086 DOS services | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam |
| `linux68k` | Static Linux ELF with console output in Controller | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam, Algol 68S |
| `z80bench` | Z80 ROM with a port-0 console | C, Pascal, Modula-2, ACK BASIC |
| `pc86` | PC/XT BIOS-service bench booting the generated disk | C, Pascal, Modula-2, ACK BASIC |
| `msdos386` | 386 AT/VGA booting FreeDOS with CWSDPMI | C, Pascal, Modula-2, ACK BASIC |
| `pdpv7` | PDP-11/45 UNIX V7 with Open SIMH and a local RL02 image | C, Pascal, Modula-2, ACK BASIC |
| `mcs51` | Generic 8052, 32 KiB external XDATA, UART output in Controller | C, Pascal, Modula-2, integer ACK BASIC |
| `stc12` | STC12C5A60S2 firmware and serial | Small C and Pascal programs |
| `stc15` | STC15F2K60S2 firmware and serial | C, Pascal, Modula-2, ACK BASIC within the board's RAM limits |
| `stc15w` | STC15W408AS firmware and serial | Compact C |
| `stc89` | STC89C52RC firmware and serial | Compact C |

Choose Fortran or Occam from the Code tab’s **+** menu. The Examples
gallery offers a greeting and a sum-of-squares program for both CP/M and
DOS 8086. Their offline builds are exercised at optimization levels 0 and 1.

PC/XT images are padded to the bench's 360 KiB floppy geometry. DOS 386
compilation is local and launching downloads the pinned FreeDOS and CWSDPMI
media. The 386 DOS service bench alone cannot run these DPMI executables.

The STC12 has 1 KiB of XDATA, and the STC15 has 1792 bytes. STC12 startup
reported `0xED` on the tested Modula-2 and BASIC programs. A C program using
formatted output also exceeded its available runtime memory. The larger STC15
ran the BASIC greeting, while a larger BASIC arithmetic fixture also reached
`0xED`. Both 256-byte-XDATA boards ran compact integer C with UART output.
Their tested Pascal console programs hit the runtime's memory limit.
The hosted compiler can still produce artifacts for some of the excluded pairs.

Select **Generic 8052 (32 KiB XDATA)** to run generic ACK firmware. The
Controller shows UART output, and Code reports the firmware's exit or trap
byte. Use the **Send 42 over the 8052 UART** example in each supported
language. Scratch stage continues to offer the Intel HEX download. The
[8052 core build notes](../scripts/patches/emu8052-console.md) record the
UART patch and execution scope.

## PDP-11 UNIX V7

Select **PDP-11 UNIX V7**, then **C**, **Pascal**, **Modula-2** or **ACK BASIC** and open
**Print 42 on UNIX V7** from Examples. Use **Load UNIX V7 disk** to supply
`unix_v7_rl.dsk`, then click **Run**. Review the license in the
[SIMH UNIX V7 kit](https://simh.trailing-edge.com/kits/uv7swre.zip) and extract
that file. Brickwright checks the 10 MiB image against SHA-256
`235426852d2fdc2b7b3432f46bb2174d579a6e730f84d66f1464a2ae564a1c81`.
The app keeps the chosen disk in memory. Every run replaces the alternate
RK kernel slot in a disposable copy with a 0407 executable up to 50,990
bytes and boots the preserved RL kernel. The source disk stays intact.

The Controller shows captured console output at completion. The
non-interactive runner caps console output at 256 KiB and has a 15-second
deadline. Stop or changing routes releases the guest worker. The machine
profile also downloads `ack-pdpv7.out`; Scratch stage offers the wider
artifact export including ACK BASIC.

The old V7 runtime returned with an extra stack word when UNIX rejected
a signal registration during BASIC startup. The merged fix restores the
handler and unwinds the stack. Brickwright applies it to the pinned
multi-target Wasm compiler by replacing only `signal.o` and rebuilding
the symbol index in the V7 `libsys.a`. The package manifest records the
original compiler revision and the merged runtime revision
`ce8e09ba702ae85148672a33f5cfcd11bcd6cf65`.
The [intake script](../scripts/package-ack-pdp11-runtime.py) verifies the
source, object and base filesystem hashes and compares every archive member.
Retire this overlay when the reconciled multi-target package ships the fix.
[ACK PR #97](https://github.com/CrispStrobe/ack/pull/97)

```sh
BW_PDP11_V7_DISK=/absolute/path/unix_v7_rl.dsk node --test test/ack-pdp11.test.mjs
node scripts/verify-code-ack-pdp11.mjs http://localhost:8601/ /absolute/path/unix_v7_rl.dsk
```

Unit tests compile and boot all four Code examples at both optimization
levels from the pristine disk and check its hash after execution. The BASIC
arithmetic control also runs at both optimization levels. The
browser script checks the selector, examples, Controller, downloads,
incorrect media, Stop, route switching and local-only compilation.

## EMVM console

With **Scratch stage** selected, choose **ACK (in-app WASM) · EMVM
console** under Profile and load **Print 42 in EMVM** from Examples.
Run compiles source with the packaged ACK compiler and opens the
Controller text console. Download saves the same kind of 16-bit
`ack-emvm.out` bytecode. The interpreter supports integer arithmetic
and a compact set of monitor calls. The console sends EOF on input.
The worker has a 15-second deadline and a 256 KiB output limit.

The interpreter is built from ACK main
[462a80f53](https://github.com/CrispStrobe/ack/tree/462a80f53c55852299be1eb69b6cbf90f46db029/util/emvm).
The native and Wasm interpreters agreed on exact output and exit zero for
the four Code examples at `-O0` and `-O1`. Unit tests also cover invalid
headers, a nonzero exit, console EOF, and a divide-by-zero trap. The
live Code test covers the example, profile, downloads, the trap notice,
streamed output from a running program, Stop, and machine changes.

```sh
node scripts/package-ack-emvm.mjs /absolute/path/to/ack
node scripts/package-ack-emvm.mjs --check
node --test test/ack-emvm.test.mjs
node scripts/verify-code-ack-emvm.mjs http://localhost:8601/
```

Set `BW_EMVM_NATIVE` to an ACK native `emvm` binary for the byte-for-byte
oracle in the unit test. The browser compiler and interpreter are both
local assets.

## EM22, EM24, and EM44 consoles

With **Scratch stage** selected, choose the **EM22**, **EM24**, or **EM44**
console Profile and load its **Print 42** example. Run opens Controller and
Download saves the corresponding `ack-em22.out`, `ack-em24.out`, or
`ack-em44.out`. The examples exercise floating-point arithmetic. The compiler
and runner check the 2/2, 2/4, and 4/4 word and pointer widths respectively.

Brickwright builds ACK's full interpreter from
[ACK main after PR #68](https://github.com/CrispStrobe/ack/tree/919090f403c49f2df89ef40c3eafe16fbccf7ced)
with a console-specific patch. The worker uses a fresh in-memory filesystem and
provides EOF as input. The console accepts standard I/O monitor calls and
rejects guest file access and unordered floating-point comparisons. The
worker limits are 64 MiB Wasm memory, 64 KiB console output, and a 15-second
deadline. The source-addressed compiler release reuses the compiler stage
and archive bytes from that source and updates the host filesystem decoder.
The V7 archive incorporates the signal fix directly.

```sh
python3 scripts/package-ack-em22.py --ack /absolute/path/to/ack
python3 scripts/package-ack-em22.py --check
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-em22-console.test.mjs
node scripts/verify-code-ack-emvm.mjs http://localhost:8601/ em22
node scripts/verify-code-ack-emvm.mjs http://localhost:8601/ em24
node scripts/verify-code-ack-emvm.mjs http://localhost:8601/ em44
```

## Linux 68K console

Select **Scratch stage**, then **Fortran**, **Occam**, or **Algol 68S** and
**ACK · Linux 68K console**. **Greet the console** and **Add three squares**
run in Controller and download as `ack-linux68k.elf`. Stop cancels
compilation or execution. Changing profiles or machines releases the
worker and removes the terminal.

The static-ELF runner uses a console subset of the Linux ABI and a scoped
Motorola floating-point decoder backed by Berkeley SoftFloat Release 3e.
The decoder executes the instructions used by the tested ACK Algol
programs, including extended-precision register arithmetic. Unsupported
FPU encodings report the guest opcode and PC.
[Musashi source and qualification](https://github.com/CrispStrobe/Musashi/blob/c455953fc2d0129a2a81fbfc3c2b5284c0ab3ca5/wasm/ACK-FPU-QUALIFICATION.md)

## Other packaged targets

Under Scratch stage, Code can now download supported artifacts for
`linux386`, `linuxmips`, `linuxppc`, `mcs51`,
`minix68k`, `osx386`, `osxppc`, `pdpv7`, and `rpi`. The builds and
their app routes are documented in the
[expanded qualification inventory](code-target-qualification-20261201.md).
The table below gives the remaining runtime requirements.

| ACK targets | Requirement for a Brickwright Run profile |
| --- | --- |
| `linux386`, `linuxmips`, `linuxppc` | A matching Linux guest and executable loader for each CPU/ABI. |
| `minix68k` | A 68K MINIX guest. Brickwright's existing PC MINIX disks use x86. |
| `osx386`, `osxppc` | A compatible Darwin guest for each architecture. |
| `rpi` | A VideoCore IV runner. Brickwright's Raspberry Pi Pico engine simulates RP2040. |

## Stage a released compiler package

ACK's **Brickwright ACK Wasm package** workflow builds the compiler with its
pinned SDK and verifies four CP/M source languages offline before publishing.
The prerelease tag is `brickwright-wasm-<full ACK revision>`. Download
`ack-wasm.zip`, `manifest.json`, `build-receipt.json`, and `SHA256SUMS`
from that release into one directory.

```sh
node scripts/package-ack-wasm.mjs --stage-release /path/to/release FULL_ACK_REVISION
node scripts/package-ack-wasm.mjs --check
```

Staging checks the receipt, source revision, archive inventory, and each
file's SHA-256 before replacing the packaged compiler and its generated
profile registry. Before staging, you can qualify an extracted candidate
against Brickwright's shipped profiles and machine loaders.

```sh
BW_ACK_WASM_PACKAGE=/path/to/extracted-package BW_ACK_WASM_REVISION=FULL_ACK_REVISION \
  node --test --test-concurrency=1 --import ./scripts/lib/register-gui-scope.mjs \
  test/ack-execution-qualification.test.mjs test/compiler-machine-routes.test.mjs \
  test/code-example-profile-picker.test.mjs
```

## Repeat the checks

Set `BW_ACK_FREEDOS_MEDIA` to a directory containing the pinned
`freedos-1200.img` and `cwsdpmi.zip` from the machine media catalog, then run:

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-execution-qualification.test.mjs
node scripts/verify-code-ack-execution.mjs http://localhost:8601/ "$BW_ACK_FREEDOS_MEDIA"
node scripts/verify-code-in-app-compilers.mjs http://localhost:8601/
```

The execution unit tests use the bundled compiler workers, the production disk
and firmware loaders, and actual CPU emulators. The editor tests use the Code
Run controls and read live serial or VGA text. Supplying the local DOS media
makes the browser test repeatable while retaining production checksum checks.
