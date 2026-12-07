# ACK execution in Brickwright

Brickwright ships [ACK Wasm revision `23e920745`](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-23e920745b21230ddbe432dd23f657b57e748837).
Its archive SHA-256 is `3a5d9566986c2f08414b92c21ac60dbf3c98f3f76f230fce075f405f9934d02c`.
Brickwright verifies the archive, package inventory and both Pascal provider
receipts during intake. The package adds the Linux 68000 console target. It also carries ACK's EM
source-stop fixes (em_int line stops, CrispStrobe/ack#174, #180), which Code's
source debugger for the EM22/EM44 routes uses.

Brickwright checks loop rotation, word wraparound, byte locals, volatile
stores, and long shifts on the generic 8052 and STC15 at both optimization
levels. It also checks signed division on DOS and PC/XT at both levels.

An earlier [ACK Wasm release](https://github.com/CrispStrobe/ack/releases/tag/brickwright-wasm-c0dd3410151a26ff5bafe4da09079b84b85b78c2)
has archive SHA-256 `68b85c5753d5d9d68d524e22896bb90eb2d81433008643e9d60684d4fa48b2fa`
and carries the same 145 compiler payload assets as its predecessor.
The merge at
`5c3d21e91a821032a0a7f1e466c75d4f1248a9a7` landed DOS 8086
execution tests. ACK #125 checked 24 existing DOS 8086 cells per host across
six languages, two fixtures and optimization levels 0 and 1. Its package
audit found all 145 assets and 551 decoded filesystem payloads unchanged
from the previous `4c9ee7a2d19df66f12568a034bdc3f3c14e91806` release.
[ACK DOS 8086 qualification](https://github.com/CrispStrobe/ack/pull/125) ·
[Package comparison](https://github.com/CrispStrobe/ack/blob/5c3d21e91a821032a0a7f1e466c75d4f1248a9a7/doc/audit/2026-12-03/dos86-matrix/package-comparison/comparison.json)
The released compiler lineage includes the
[DOS386 qualification](https://github.com/CrispStrobe/ack/pull/126). It covers 28 existing cells per host across seven languages. An independent
audit of the [retained CI evidence](https://github.com/CrispStrobe/ack/actions/runs/47036602915)
verified 364 DOS86 and DOS386 execution observations, including repeated
native runs, plus the separate Occam gate. Compared with the `ea20570`
release, only the DOS386 loader changed among the 551 decoded files. Its
SHA-256 matches the independently reassembled loader from ACK #128.

## Runnable profiles

| ACK target | Brickwright execution | Qualified languages |
| --- | --- | --- |
| `cpm` | CP/M console on the Z80 bench | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam |
| `msdos86` | 8086 DOS services | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam |
| `emvm` | Scratch Stage console on the compact 16-bit integer EMVM | C, Pascal, Modula-2, ACK BASIC |
| `em22` | Scratch Stage console, 2-byte words and 2-byte pointers | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam |
| `em24` | Scratch Stage console, 2-byte words and 4-byte pointers | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam, Algol 68S |
| `em44` | Scratch Stage console, 4-byte words and 4-byte pointers | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam, Algol 68S |
| `linux68k` | Scratch Stage console on Musashi with the 68K FPU | C, Pascal, Modula-2, ACK BASIC, Fortran, Occam, Algol 68S |
| `z80bench` | Z80 ROM with a port-0 console | C, Pascal, Modula-2, ACK BASIC |
| `pc86` | PC/XT BIOS-service bench booting the generated disk | C, Pascal, Modula-2, ACK BASIC |
| `msdos386` | 386 AT/VGA booting FreeDOS with CWSDPMI | C, Pascal, Modula-2, ACK BASIC, Occam, integer and text Fortran |
| `pdpv7` | PDP-11 UNIX V7 on Open SIMH using a local RL02 disk | C, Pascal, Modula-2, ACK BASIC |
| `mcs51` | Generic 8052, 32 KiB XDATA and a UART output console | C, Pascal, Modula-2, ACK BASIC |
| `stc12` | STC12C5A60S2 firmware and serial | Small C and Pascal programs |
| `stc15` | STC15F2K60S2 firmware and serial | C, Pascal, Modula-2, ACK BASIC within the board's RAM limits |
| `stc15w` | STC15W408AS firmware and serial | Compact C and Pascal |
| `stc89` | STC89C52RC firmware and serial | Compact C and Pascal |

For STC15W408AS and STC89C52RC, select Pascal and the board in Code. The
small integer and text lessons run through the packaged firmware compiler
and the serial console. From the CLI use `ack build` with `--target stc15w`
or `--target stc89` to export Intel HEX. The qualified lessons fit both
boards at optimization levels 0 and 1. Large libraries can exceed flash,
and the guest runtime and data share a tight RAM budget.

Choose Fortran or Occam from the Code tab’s **+** menu. The Examples
gallery offers a greeting and a sum-of-squares program for both CP/M and
DOS 8086. Their offline builds are exercised at optimization levels 0 and 1.

Occam also has twelve lessons on **FreeDOS 386 (DPMI)**. Each lesson ran
under Brickwright's FreeDOS and CWSDPMI loader with exact console output.
The **FreeDOS 386 (integer and text)** Fortran profile has twelve lessons
that produce exact output with the released stack loader from
[ACK #128](https://github.com/CrispStrobe/ack/pull/128). A separate Fortran
`REAL` probe reproduced incorrect output on the previous emulator path.
The in-app and selected-machine Run entries now stop with an x87 diagnostic
when an ACK guest first attempts floating-point execution.
The same loader allows all twelve Algol 68S lessons to exit, but only three
match expected output. The rectangle lesson prints `ZZ` in Brickwright and
`42` in DOSBox 0.74-2 with the same executable and CWSDPMI build. That lesson
executes 199 x87 instructions at 26 sites. The Brickwright 386 model has no
coprocessor and treats those instructions as a decode with no arithmetic or
writeback. Algol 68S FreeDOS profiles remain disabled pending x87 support.
[bw-board #829](https://github.com/CrispStrobe/bw-board/pull/829) adds an
opt-in diagnostic that stops both floating-point probes before they can
produce the corrupt output.

For an EM example, select **Scratch Stage** in Code and open **Print 42
in EM22**, **EM24**, or **EM44** from Examples. The selected model compiles
and runs offline. Output streams to Controller and stays available in Code
after completion. The Download action saves the linked `.out` image. The
console treats input as end-of-file and denies guest file access. **Stop**
handles both compilation and execution.

In the BASIC tab on Scratch Stage, select **CrispBASIC · EM44 (Controller)**
or **CrispBASIC · EM22 (Controller)**. Each profile keeps its own BASIC draft.
Run BASIC or use the green flag to compile and run the compact integer
program offline. The BASIC source remains editable, and Controller displays
its output. The compact lessons include tests of arithmetic across the EM22 16-bit word boundary.
Download saves `crispbasic-em44.em` or `crispbasic-em22.em`, which can be reopened through
**Run linked EM image…**. The console sends end-of-file for input.

**Compile BASIC for another target → ACK EM44 console** also opens the
generated C for inspection. Select **ACK · EM44** from the C tab to run it.
The generated C is tied to the EM44 ABI and is refused by the EM22 and EM24
routes.

The EM console interpreter is built from ACK revision
`919090f403c49f2df89ef40c3eafe16fbccf7ced` with the console patch in this repo.
`python3 scripts/package-ack-em22.py --check` verifies the shipped assets.
The Node regression suite exercises all gallery language and model pairs at
both optimization levels.

The full app browser probe also checks Fortran, Occam, and Algol 68S. It
compiles and runs a greeting on each of their available profiles and checks
for fresh output in Controller without a hosted compiler request. To run
those profiles against an assembled preview:

```sh
node --import ./scripts/lib/register-gui-scope.mjs \
  scripts/verify-code-ack-execution.mjs http://localhost:8601/ '' fortran occam algol68
```

For compact integer bytecode, open **Print 42 in EMVM** in the Scratch
Stage Code gallery. **Run** streams output to Controller and **Download**
saves `ack-emvm.out`. The interpreter treats input as end-of-file and the
worker enforces a 15-second deadline and a 256 KiB output limit. The
pinned source revision and artifact hashes are in
`overlay/scratch-gui/static/ack-emvm/manifest.json`.

```sh
node scripts/package-ack-emvm.mjs --check
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-emvm.test.mjs
```

Pass a local ACK checkout containing the pinned revision to the packaging
script to rebuild the runtime. Set `BW_EMVM_NATIVE` to a matching native
EMVM executable to compare the gallery output and exit status in the tests.

Choose **Linux 68K console** from the Scratch Stage Run menu. Fortran,
Occam, and Algol 68S have greeting and sum-of-squares examples. Run opens
Controller and presents output when the guest exits. Download saves a
big-endian 68K ELF executable as `.elf`. The console runs static executables
with 1 MiB of guest RAM and bounded execution and output. Standard input
returns end-of-file and the console denies guest file access. **Stop**
handles both the offline compilation and the emulator worker.

In **Code → Scratch Stage**, the **Download** menu also offers ELF files
for **Linux i386**, **Linux MIPS**, and **Linux PowerPC**. All seven ACK
source languages in the Linux 68K row can build these files at optimization
levels 0 and 1. Run the downloaded file on its matching Linux target.
Brickwright checks the architecture, byte order, and executable entry point
before saving the file.

PC/XT images are padded to the bench's 360 KiB floppy geometry. DOS 386
compilation is local and launching downloads the pinned FreeDOS and CWSDPMI
media. The 386 DOS service bench alone cannot run these DPMI executables.

In Code, choose **PDP-11 UNIX V7** and open **Print 42 on UNIX V7**.
Use **Load UNIX V7 disk** to select the original `unix_v7_rl.dsk` extracted
from the [UNIX V7 RL02 kit](https://simh.trailing-edge.com/kits/uv7swre.zip),
then press **Run**. Brickwright checks the 10 MiB disk hash and stages the
program on a disposable copy. Controller shows output when the program exits. **Stop** cancels the
boot or execution, and **Download** saves `ack-pdpv7.out` without loading
the disk. The guest worker has a two-minute deadline.

To repeat the full PDP-11 tests, set `BW_PDP11_V7_DISK` to the path of the
pristine disk and run:

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-pdp11.test.mjs
node scripts/verify-code-ack-pdp11.mjs http://localhost:8601/ "$BW_PDP11_V7_DISK"
```

In Code, open C, Pascal, Modula-2, or ACK BASIC and select **Generic 8052
(32 KiB XDATA)**. Load **Send 42 over the 8052 UART** from Examples.
**Run** compiles offline and streams UART output to Controller. **Stop**
cancels the compile or emulator, and **Download** saves `ack-mcs51.ihx`.
The bench models UART output and ACK's exit byte. Firmware for specific STC
devices uses the separate STC profiles.

The STC12 has 1 KiB of XDATA, and the STC15 has 1792 bytes. STC12 startup
reported `0xED` on the tested Modula-2 and BASIC programs. A C program using
formatted output also exceeded its available runtime memory. The larger STC15
ran the BASIC greeting, while a larger BASIC arithmetic fixture also reached
`0xED`. Both 256-byte-XDATA boards ran compact integer C with UART output.
Their tested Pascal console programs hit the runtime's memory limit.
The hosted compiler can still produce artifacts for some of the excluded pairs.

## Other packaged targets

| ACK targets | Requirement for a Brickwright Run profile |
| --- | --- |
| `linux386`, `linuxmips`, `linuxppc` | ELF download is available. Running in Brickwright requires a matching guest and loader for each CPU/ABI. |
| `minix68k` | A 68K MINIX guest. Brickwright's existing PC MINIX disks use x86. |
| `osx386`, `osxppc` | A compatible Darwin guest for each architecture. |
| `rpi` | A VideoCore IV runner. Brickwright's Raspberry Pi Pico engine simulates RP2040. |

### Linux 68000 console

The native ACK compiler from [#198 at `9defcfc`](https://github.com/CrispStrobe/ack/tree/9defcfc16a9c405a6b7c042b95ae3c36ee674bfd)
compiled eight C fixtures plus Pascal and Modula-2 greetings from
`tests/m68k4/` with and without `-O`. On 6 December 2026, all 20
`-mlinux68000` ELFs exited zero with the expected console output and empty
stderr in Brickwright's Musashi worker in Chromium 151.0.7922.34. The same
files passed under QEMU 8.2.2 with `qemu-m68k -cpu m68000`. The latter
checks the binaries against the original 68000 instruction set.

The packaged `linux68000` profile runs C, Pascal and Modula-2 source in
the Musashi console worker with the CPU set to MC68000. All 36 bundled
examples across the three languages passed in the installed Wasm runner.
A separate opcode check confirms that the MC68000 rejects a 68020-only
instruction that runs on the 68040. Code Run opens the Controller console
and the download action exports the ELF.
This profile covers integer and text programs. Floating-point programs
use the separately qualified Linux m68k profile.

The shipped Wasm files match the Musashi fork's
[distribution manifest](https://github.com/CrispStrobe/Musashi/blob/295d79520f0b3cf00c7b16092b22528c1dc4b13a/dist/web/manifest.json).
The manifest identifies source commit `3434b29b120820b7e953ba71a66b505e4055455e`,
which is now in the fork's default `main` branch. Brickwright verifies the
bundled files against those hashes.

## EM44 compiler and runner qualification

[ACK #130](https://github.com/CrispStrobe/ack/pull/130) owns the external-EM
input contract. [Cowgol #61](https://github.com/CrispStrobe/cowgol/pull/61)
provides the direct EM44 emitter, and
[CrispBASIC #73](https://github.com/CrispStrobe/crispbasic/pull/73) provides
the compact C89 compiler target.

The browser qualification ran 51 ACK language, target and machine
combinations using the packaged compiler, with expected console output on
each route. The CrispBASIC EM44 profile ran twelve portable console lessons and five compact integer lessons
against exact output checks. Its browser test also exercises both Run
controls, Stop on a running interpreter, and recovery with a new program.

Cowgol revision `6b3572c5aad95b3b40b75408f25034a8e2a463f2` generated a
readable EM44 module on Linux x86-64. Brickwright's bundled ACK package
linked it as an EM44 image and a static Linux i386 ELF. The Brickwright
interpreter and a Linux host both printed `Cowgol EM44: 42` and exited
successfully. ACK's subsequent qualified build produced the same EM44
image and console bytes from that input.

To repeat the Cowgol handoff, build the host EM compiler stages described
in [Cowgol's ACK backend guide](https://github.com/CrispStrobe/cowgol/blob/6b3572c5aad95b3b40b75408f25034a8e2a463f2/doc/ack-em-backend.md)
and save an EM module with `python3 scripts/build-em.py -o program.e program.cow`.
From Brickwright, use:

```sh
node bin/bwlite.mjs ack em-build program.e -o program.out
node bin/bwlite.mjs ack em-run program.out
node bin/bwlite.mjs ack em-build program.e --target linux386 -o program.elf
```

**Cowgol · EM44 (Controller)** uses the bundled Cowgol Wasm worker and
the packaged ACK external-EM44 linker. From Scratch stage, select that
profile to compile and run in Controller or download a linked
`program.em`. The Cowgol frontend limits a single array and the static
workspace to 65,535 bytes, including when targeting EM44.

The same offline Cowgol package can emit a readable module from the CLI.
Pass it to ACK's separate Linux i386 linker when you need an ELF.

```sh
brickwright cowgol build program.cow --target em44 --out program.e
brickwright ack em-build program.e --model em44 --target linux386 --out program.elf
```

## Cowgol EM22 compiler integration

Cowgol [PR #66](https://github.com/CrispStrobe/cowgol/pull/66) added a
16-bit EM backend. At `4737f60d9bdb94f4f327dc59a61d391e324a98e4`,
its native host stages compile Cowgol to EM22. Brickwright's bundled ACK
package links the resulting module to an EM22 interpreter image, an
8080 CP/M `.COM`, or a PC/XT floppy. The CLI qualification pins Cowgol
`db9e57d7bc63f854984c665a0c4f1853e5c4b6a0` and runs its separate arithmetic
and file workloads on both destinations. The offline EM22 compiler in Code is
built from the same revision. An 8086 raises a divide error for any quotient
of -32768, so 16-bit `MIN / 1` and `MIN % 1` need Cowgol's divisor-1 guard
(Cowgol #75) or ACK's i86 code generator fix (ACK #152). The bundled ACK
package has the latter, and `test/cowgol-wasm.test.mjs` runs the case on the
PC/XT and in DOS. Without either fix, the 8086 resumes after the fault and
the program prints `0001 ffff` instead of `8000 0000`. Cowgol also qualifies a native
`pc86` link upstream. Use `--emit-em` to open the readable module in
Code or export it as a PC/XT floppy from the EM22 tab.

**Cowgol source in Code.** From Scratch stage, select **Cowgol · EM22
(Controller)**. Code Run and the green flag compile the active draft,
link an EM22 image, and execute it in Controller. Download produces
a linked `program.em` that **Run linked EM image…** can reopen. All
22 gallery programs are checked against their expected output.

**Cowgol · CP/M (8080, via EM22)** offers a second route to the CP/M
machine beside Cowgol's own Z80 and 8080 backends: the same EM22 module is
linked by ACK's 8080 code generator and booted under CP/M. The two routes
produce different code from the same source, so they can be compared on
one machine. `test/cowgol-wasm.test.mjs` runs all 22 gallery programs this
way.

The offline compiler package builds Cowgol's
`cowfe-for-em22-with-ncgen`, `cowbe-for-em22-with-ncgen`, and
`cowlink-for-em22-with-ncgen` as fixed-memory Emscripten modules. Use the
generated C from the pinned Cowgol build and the runtime headers from the
same checkout. Precompute the wrapped `rt/em22/cowgol.cos` with that
checkout's `cowwrap-with-ncgen`. Each stage receives only its declared
inputs in a fresh MEMFS and copies out its declared output.

The pilot produced byte-identical modules in a Node host, a Chromium
worker, and the Linux native stages. Both modules linked using the
shipped ACK Wasm package and matched their upstream expected output in
the full EM22 interpreter and the 8080 CP/M runner.

| Cowgol fixture | Readable module SHA-256 |
|---|---|
| `tests/em/edges.test.cow` | `c5696c2b647c955e8168a18662300e3529c3d2ec448802e7dd42258cb1442d35` |
| `tests/em/files.test.cow` | `9a93525ca85c89529fd25d16f909266af50ec4b7de14fc56d4bc3804f3bd2b57` |

A missing include produced the frontend diagnostic in both Node and
Chromium. A fresh worker successfully compiled the arithmetic fixture
again after that error.

The two Cowgol EM profiles each share the 22 qualified console lessons.
Both EM packages pin Cowgol `db9e57d7bc63f854984c665a0c4f1853e5c4b6a0`,
which includes the divisor-1 guards ([Cowgol #75](https://github.com/CrispStrobe/cowgol/pull/75))
and EM line information for source debugging (`cowfe -g`,
[Cowgol #112](https://github.com/CrispStrobe/cowgol/pull/112)).
Its linker emits guards for signed 16-bit minimum divided by one and the
corresponding remainder on 8086 and 8088. The package regression checks
both guards in the generated EM and verifies the expected output on DOS
and PC/XT.

The package records the source revision, compiler flags, hashes of
the generated C and wrapped runtime, and the relevant notices. It
adds its files to the existing Cowgol integrity manifest and keeps the
EM22 and EM44 runtime files separate from each other and the CP/M inputs.

To reproduce the package, build the pinned native stages as described
below. Wrap the model's `cowgol.cos` with `cowwrap-with-ncgen` and pass
it to the staging script with the clean checkout and Emscripten 6.0.2
license. Start from the CP/M bundle and stage either model, then use
that output directory as the base for the other model.

```sh
python3 scripts/stage-cowgol-em-wasm.py /path/to/cowgol /path/to/cpm-dist \
  /path/to/cowgol.coo /path/to/emscripten/LICENSE /path/to/new-dist --model em22
node scripts/package-cowgol-wasm.mjs --from /path/to/new-dist
node scripts/package-cowgol-wasm.mjs --check
```

Use `--generated` if the exact checkout's native build ran on another
host. Run `test/cowgol-wasm.test.mjs` to check the packaged stages and
the gallery. Run `node scripts/verify-code-cowgol-em.mjs URL em22`
and repeat with `em44` against the assembled frontend to check Code Run,
the green flag, Stop, Download, navigation, and error recovery.

The Code tab's Download menu also offers a 360 KiB PC/XT floppy
from Cowgol EM22 and an i386 ELF from Cowgol EM44 when the matching
ACK package capability is present. Both compile the active Cowgol draft
offline. The floppy boots in Brickwright's 8086 disk loader. The ELF
is a download for an i386 Linux runtime.

Select **Cowgol · PC/XT boot floppy** on Scratch stage to compile and boot
the current draft directly in Controller. The profile shares the 22
console lessons with Cowgol EM22. Code Run and the green flag attach the
floppy while keeping the Cowgol draft and project machine selection.

Select **Cowgol · DOS 8086** on Scratch stage to compile the active draft
into an 8086 DOS program and run it in the Controller's DOS Console.
**.COM · DOS 8086 (Cowgol EM22)** downloads `program.com`. This profile
uses the packaged Cowgol EM22 stages and the ACK package's external EM22
DOS linker. Its 22 console lessons share the EM22 examples and exercise
output and normal guest exit in Brickwright's 8086 bench.

## Stage a released compiler package

ACK's **Brickwright ACK Wasm package** workflow builds the compiler with its
pinned SDK. It verifies four CP/M source languages offline and checks recursive
C firmware on all five 8051 targets at both optimization levels. It also checks
that MINIX68K programs using `execn` and `execnl` link at both levels.
The prerelease tag is `brickwright-wasm-<full ACK revision>`. Download
`ack-wasm.zip`, `manifest.json`, `build-receipt.json`, and `SHA256SUMS`
from that release into one directory. Also download `pascal-em44.json`
and `pascal-provider.json` when the sums list them.

```sh
node scripts/package-ack-wasm.mjs --stage-release /path/to/release FULL_ACK_REVISION
node scripts/package-ack-wasm.mjs --check
```

Staging checks the receipt, source revision, archive inventory, and each
file's SHA-256 before replacing the packaged compiler and its generated
profile registry. Before staging, you can qualify an extracted candidate
against Brickwright's shipped profiles and machine loaders. To qualify
Code routes and gallery examples for newly available targets, stage the
release first, then run the gallery tests using the bundled package.

```sh
BW_ACK_WASM_PACKAGE=/path/to/extracted-package BW_ACK_WASM_REVISION=FULL_ACK_REVISION \
  node --test --test-concurrency=1 --import ./scripts/lib/register-gui-scope.mjs \
  test/ack-8052-console.test.mjs test/ack-execution-qualification.test.mjs \
  test/compiler-machine-routes.test.mjs \
  test/code-example-profile-picker.test.mjs
```

## Repeat the checks

The linked-image browser check opens EM22, EM24 and EM44 files through
Code's file menu, verifies Controller output and each guest exit status,
and checks draft preservation and rejection of an unlinked image:

```sh
node scripts/verify-code-linked-ack-images.mjs http://localhost:8601/
```


Set `BW_ACK_FREEDOS_MEDIA` to a directory containing the pinned
`freedos-1200.img` and `cwsdpmi.zip` from the machine media catalog, then run:

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-execution-qualification.test.mjs
node scripts/verify-code-ack-execution.mjs http://localhost:8601/ "$BW_ACK_FREEDOS_MEDIA"
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-in-app-compilers.mjs http://localhost:8601/
```

CI passes `--ack-cowgol-only` to run the bundled Cowgol and ACK profiles.
Run without that flag against a build with the CrispBASIC interpreter assets
to include the CrispBASIC interpreter and compiled CP/M example.

CI also runs `verify-code-crispbasic-cpm.mjs` directly with the packaged
CrispBASIC and ACK compilers. It blocks remote requests and checks the result
in Controller and source retention in Code. It needs no interpreter assets.

Set `BW_ACK_VERIFY_TARGETS` to a comma-separated list such as
`linux68k,mcs51,msdos386` to exercise a subset of the firmware, console and
DOS guest probe. Pass language IDs after the media directory to narrow the
source languages. The probe checks that each requested target ran. The
dedicated PDP-11 probe loads the UNIX V7 disk independently.

The execution unit tests use the bundled compiler workers, the production disk
and firmware loaders, and actual CPU emulators. The editor tests use the Code
Run controls and read live serial or VGA text. Supplying the local DOS media
makes the browser test repeatable while retaining production checksum checks.

## Run compiled CrispBASIC in Code

In Code, choose **Scratch stage / In-app** and BASIC. Select the dedicated **CrispBASIC · EM22 (Controller)** or
**CrispBASIC · EM44 (Controller)** profile to
compile and execute the portable-integer program in Controller. The paired
Download option saves `crispbasic-em22.em` or `crispbasic-em44.em`. Open the
image again through **Run linked EM image…**.

Both profiles support signed 32-bit integers, static arrays, control flow and
console output. EM22 uses a 16-bit word and pointer model, and its gallery
includes a program that calculates past the 16-bit boundary. The bundled
compiler pins the tested EM22 implementation from [CrispBASIC #77](https://github.com/CrispStrobe/crispbasic/pull/77).

Choose **CrispBASIC · PC/XT boot floppy** to compile the same compact BASIC
profile for the virtual 8086 and open its screen in Controller. The matching
download saves a 360 KiB bootable floppy as `crispbasic-pc86.img`. The BASIC
source stays in Code, and the PC/XT profile has eighteen checked examples.

Choose **CrispBASIC · DOS 8086** to run a compact BASIC program in the DOS
console in Controller. The matching download saves `crispbasic-msdos86.com`.
The DOS profile has eighteen examples, including a calculation across the 16-bit
boundary.

The same bundled compilers are available from the terminal.

```sh
brickwright crispbasic build hello.bas --target msdos86 --out hello.com
```

Choose `cpm` for a CP/M `.COM`, `pc86` for a 360 KiB boot floppy,
or `em22` or `em44` for a linked image that `brickwright ack em-run` can execute.


## Run compact Logo in Code

In Code, choose **Scratch stage / In-app** and Logo, then select
**Compact Logo · ACK EM44** or **Compact Logo · ACK EM22** as the profile.
Run compiles the Logo source to C89 with CrispLogo's own compiler, `logoc
--target c89`, builds that C offline with the packaged ACK compiler and
runs it on the full `em_int` interpreter for the selected model. Output
appears in Controller and stays in Code. **Save EM44 image** or **Save EM22
image** downloads `logo-em44.em` or `logo-em22.em`. The **Berkeley Logo on
FreeDOS** profile keeps the existing DOS guest. When the build disallows
downloadable machine images, Compact Logo · ACK EM44 is the default.

Compact Logo is CrispLogo's console subset: procedures with inputs,
`OUTPUT` and `STOP`, `MAKE`, `LOCAL` and `LOCALMAKE`, quoted words,
`PRINT`, `IF`, `REPEAT` and `REPCOUNT`, and checked integer arithmetic and
comparison from −32767 through 32767. Up to 16 procedure calls can be
active at once. [CrispLogo's compact C89 guide](https://github.com/CrispStrobe/CrispLogo/blob/main/docs/COMPACT-C89.md)
lists the operations and limits. `logoc` refuses turtle graphics, lists,
fractional numbers and input. Its `editor.lgo:LINE:COLUMN` diagnostic
appears in Code, and the line is highlighted. ACK is not run for refused
source. Errors at run time use the same form, for example `editor.lgo:4:7:
numeric word outside compact range -32767..32767`. Output printed before
the error stays visible, and Code highlights the reported line.

The compiler is CrispLogo's WebAssembly `logoc` package. Brickwright pins
its archive in `crisplogo-compiler.lock.json` and stages it unchanged in
`static/crisplogo-compiler/`:

```sh
node scripts/package-crisplogo-compiler.mjs --check
nice -n 19 node --test test/logo-em44-code.test.mjs
```

The test compiles CrispLogo's qualified compact cases with the locked
`logoc`, builds them with the packaged ACK and runs each one on EM44 and
EM22. It checks the exact exit status, stdout and stderr: the console
fixture, the range failure, the 16-bit bounds, the depth limit, underflow
and a product that overflows. It also covers logoc's refusals, the Code
Run, Download and Stop paths and line highlighting. Logo has no
source-line debugger on these profiles. `logoc` emits no `#line` markers.

## Open an EM module in Code

Choose **EM44** from the Code tab’s **+** menu, open a readable `.e` file, or
select an EM44 module from Examples. The module starts with `mes 2,4,4` and
exports `$main`. **Run** links it with ACK’s C runtime and opens Controller
for console output. **Stop** cancels the link or the interpreter.
The Download menu offers the original source, the linked EM image and a Linux
i386 executable.

Opening a readable `.e` file selects its Code language from the leading
model declaration. Choose **EM22** or open a module beginning with
`mes 2,2,2` to run it in Controller and download the linked EM22 image.
To boot the same source on the virtual 8086, choose **ACK (in-app WASM) ·
PC/XT boot floppy** from Run. This opens the PC screen in Controller while
keeping the EM22 document in Code. **ACK .IMG** downloads the boot floppy.
Five PC/XT examples cover console output, addition, multiplication, a
procedure call, and a countdown branch.
Choose **ACK (in-app WASM) · CP/M (8080)** from Run to link a CP/M
program and open its serial terminal in Controller on the Z80 bench. The
matching **ACK .COM** download saves the native CP/M program. The CP/M
profile covers the same EM22 instructions and adds a keyboard exercise.
The terminal returns to the CP/M 2.2 prompt when the program exits.
Choose **ACK (in-app WASM) · DOS 8086** to run an EM22 module in the DOS
console. **ACK .COM · DOS 8086** downloads `ack-msdos86.com`. Twelve
examples exercise the DOS profile. The [pinned ACK build](https://github.com/CrispStrobe/ack/actions/runs/47169706660)
matched DOS artifacts from readable and compact EM22 against native ACK.
The [pinned ACK build](https://github.com/CrispStrobe/ack/actions/runs/47119040844)
executed readable and compact EM22 modules in both the full interpreter and
CP/M, and matched native ACK’s output bytes at both optimization settings.

`Run linked EM image…` in the Code file menu opens a finished EM22, EM24
or EM44 load image and runs it in Controller. Brickwright reads the model from
the image header and shows the guest exit status in Code. The open source and
selected machine remain available, and Stop cancels a pending read or run.

## Genuine Z80 ROM through ACK

The **Z80 bench ROM (Z80)** profile uses ACK's `z80native` backend. It is
available for C, Pascal, and Modula-2 when the installed ACK manifest advertises
the target and frontend. It appears on the Z80 bench and in the in-app Run menu.
It boots a 32 KiB ROM at `0x0000` and reports port-0 writes in Controller.
Download saves the `.bin` image. The twelve console examples per frontend use
integer operations and run until the processor halts.

The existing `z80bench` profile generates 8080 instructions. The `cpm` profile
builds a `.COM` for the CP/M operating system. Each profile keeps its own Run
choice and example scope.

The candidate [ACK Wasm package](https://github.com/CrispStrobe/ack/pull/210)
matched native bytes under Node and Chromium for twelve cases across both
optimization levels and all three frontends. Brickwright's gallery test covers
the thirty-six lessons through its pinned board adapter. Release availability
follows the bundled compiler manifest.

The native compiler built all 36 lessons at both optimization levels.
All 72 ROM executions halted with their expected port-0 output. The
Modula-2 coordinates lesson takes more than one second of simulated CPU
time, so the native preflight allowed up to eight seconds for Modula-2.

## Open compiled artifacts in Code

Use **Run DOS .COM…**, **Run CP/M .COM…**, or **Boot PC/XT .IMG…** in the Code
file menu to open artifacts from the compiler downloads or the Brickwright CLI.
Choose the target used to build a `.COM` program. The PC/XT action accepts
360 KiB boot images. Brickwright opens the guest in Controller and keeps the
authored source in the editor.

## Run linked EM from the CLI

Use the same bundled interpreter outside the Code tab with
`brickwright ack em-run program.out`. It selects the model from the linked image
header, supports EM22, EM24 and EM44, and returns the guest’s exit status.
Execution uses an isolated worker with a deadline. An ACK Wasm package
containing the full EM44 interpreter also supports `--stdin FILE`.

To link an EM44 module emitted by Cowgol or another producer, use
`brickwright ack em-build program.e --out program.out`. The command accepts
readable `.e` and compact `.k` modules in link order and uses ACK’s C runtime.
Select `--target linux386` for a native Linux executable. Supply
`--package DIRECTORY` if the bundled ACK revision predates external EM.
The directory must contain the extracted, manifest-verified ACK Wasm release.

With an ACK Wasm package that advertises external EM22, use `--model em22`
to produce a linked EM22 image or `--target cpm` to produce an 8080 CP/M
`.COM` from the same modules. Use `--target pc86` to export a 360 KiB PC/XT
boot floppy. In Code, open the readable EM22 module and choose the
**ACK .IMG** download for the same destination. The [bundled ACK build](https://github.com/CrispStrobe/ack/actions/runs/47150158668)
booted both readable and compact EM22 inputs on an 8086 emulator.
Use `brickwright ack em-build MODULE.e --target msdos86 --out MODULE.COM`
for a DOS 8086 executable. The same target accepts compact `.k` modules.
The full EM22 interpreter also supports `brickwright ack em-run IMAGE --stdin FILE`.

## Compile Cowgol source from the CLI

In a trusted Cowgol checkout with the native build prerequisites installed,
build the stages for the model you want. EM22 requires Cowgol
[`4737f60d` or later](https://github.com/CrispStrobe/cowgol/pull/66).

```sh
python3 scripts/build-native.py -j2 bin/cowfe-for-em-with-ncgen \
  bin/cowbe-for-em-with-ncgen bin/cowlink-for-em-with-ncgen bin/cowwrap-with-ncgen
python3 scripts/build-native.py -j2 bin/cowfe-for-em22-with-ncgen \
  bin/cowbe-for-em22-with-ncgen bin/cowlink-for-em22-with-ncgen bin/cowwrap-with-ncgen
```

From Brickwright, pass the checkout to the CLI. Brickwright uses Cowgol’s host
stages to compile the source and its bundled ACK Wasm package to link the image.

```sh
brickwright cowgol em-build hello.cow --cowgol-dir /path/to/cowgol --out hello.em
brickwright ack em-run hello.em
brickwright cowgol em-build hello.cow --cowgol-dir /path/to/cowgol \
  --target cpm --out hello.com --emit-em hello.e
```

Use `--target em22` for a linked EM22 image. `--target cpm` compiles for the
same EM22 model and links an 8080 CP/M `.COM`. If you pass `--emit-em`, you can
open the generated `.e` in the Code tab.
`--target pc86` uses the same Cowgol EM22 stages to build a PC/XT floppy for
the 8086 disk loader.

Brickwright’s Cowgol integration tests check the upstream integer suite’s
1,074 output lines on EM22, CP/M, DOS 8086, and the PC/XT, with optimization
enabled and disabled. This covers signed division and remainder at the 16-bit
boundary as well as shifts, comparisons, and casts at all six integer types.
See [Cowgol’s operator suite](https://github.com/CrispStrobe/cowgol/pull/75).

Use `--target msdos86 --out hello.com` to link a DOS 8086 executable. The
bundled ACK linker supports this with the existing Cowgol EM22 host stages.
Pass `--emit-em hello.e` to keep the readable module for Code as well.

Use `-I DIRECTORY` for additional Cowgol include directories and
`--bindir DIRECTORY` if the host stages are outside the checkout’s `bin`
directory. With `--target linux386`, the command exports an executable Linux
i386 ELF. The Code tab can open the linked EM44 image from **File → Run linked
EM image…**.

## Saved Pascal projects

A Pascal project keeps the language ID `pascal`. The Code document records its engine,
library provider and the selected Run action for each machine, including Scratch Stage.
Opening a historical Pascal document adopts that machine's existing ACK action from
the browser preference. A historical file moved to another browser can recover its
saved machine and that browser's ACK default. The old format did not store the action.
Later saves carry the explicit choice inside the project's Code section.

The editor retains literal source, including line endings, for the selected engine
and inactive engine drafts. An unavailable engine, provider or saved profile leaves
the text open for editing and source export. Its compile, binary export and Run
actions stay unavailable. When a project contains more than one engine draft, its
Dialect selector switches between them. Only ACK is installed as a Code engine in
this revision. A provider-bound standalone Pascal checksum uses the Stage EM44
action. Existing plain ACK Pascal projects retain their Run and binary export routes.

The Runnable profiles table above records the runtime and qualification for each
ACK target. In `bw-lang/ack.js`, `ACK_PLATFORMS` gives the machine and artifact
format, `ackInAppRoutes` and `ackAvailableRoutes` provide the Run choices, and
`ackArtifactExportRoutes` lists the export-only cross-targets. See
[`bw-matrix/code-languages.js`](../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js)
for the Code selector and [`bw-lang/ack.js`](../overlay/scratch-gui/src/lib/bw-lang/ack.js)
for the packaged-versus-hosted compiler decision. ALICE Personal Pascal remains
the `alice-pascal` FreeDOS media entry on the 386 Machines/Controller route. Its
Artistic-1.0 package and guest media policy belong to the
[machine library](../overlay/scratch-gui/src/lib/bw-machines/library-media.js).

Intake on 5 December 2026 used Brickwright `9be69617f8b3` with the packaged
ACK revision `d4a11b4828d5`. [#2250](https://github.com/CrispStrobe/brickwright/pull/2250)
(Code IDE), [#2281](https://github.com/CrispStrobe/brickwright/pull/2281)
(compiler package intake) and [#2284](https://github.com/CrispStrobe/brickwright/pull/2284)
(compact STC Pascal) were open. The latter two require their own integration and
qualification before their target or package claims apply to the default branch.

### Editable CrispLib CRC on the full EM44 interpreter

In **Code**, select **Pascal**, leave the machine on the Stage, choose the EM44
profile and open **CRC-16 checksum (CrispLib)** in Examples. Run the example,
change the final digit of `input` to `8`, and run again. The input literal in
this lesson accepts two or more ASCII characters. The library also handles empty
buffers and individual bytes through its block and byte entry points.

The source in the editor includes the two original Pascal routines and their MIT
notice. Brickwright compiles the entire document locally with its installed ACK
package (`d4a11b4828d5b6a0f500d9d63bfef38641b0eb4f`, optimization level 1).
The example selects `standalone-pascal` and `bw-ack-in-app-em44-run`. Its linked
image runs in the full EM interpreter with four-byte words and pointers.
CrispLib's routine offsets and digests are in
[the authored example](../overlay/scratch-gui/src/lib/code-example-pascal-crc.js).
[Upstream routines and license](https://github.com/CrispStrobe/CrispLib/tree/505ecb6803dff500fe5f908851c3946592f7439c)

Chromium 151.0.7922.34 loaded the gallery record, Code document model,
`compileAck`, and `runAckExternalEm` from a local origin with external HTTP
blocked. Both linked images were 3,601 bytes. Each execution returned status 0
and empty stderr. The browser attached the edited Code document to an SB3 using
`attachBrickwrightState`. A fresh browser context with empty storage loaded those
archive bytes through `extractBrickwrightState`, recovered the selected provider
and profile, and compiled the same second image.

| ASCII input | Controller text | SHA-256 of editor source (2,912 bytes) | SHA-256 of linked EM44 image |
| --- | ---: | --- | --- |
| `123456789` | `10673` | `b68d13820a3f9cdece1d81da42c7fe90ec6d5fbf7022ba005d163b86bec04666` | `e5cf8f075c9dde3bd4a2bde8ac7487af3e244cc3242bc19cba46de38e970c492` |
| `123456788` | `14736` | `282a0f20f8b36833260ec0edbd31c36be75ed1fce789736f9905b2f0734efb3f` | `56d4e9fb2d486678baa8b573bc2bebab468f0c0320685296c3a484eebab9d27d` |

The source-module replay uses root npm dependencies and Playwright Chromium.
Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to select an installed Chromium.
It reads the gallery, project and runtime modules directly from the checkout.
The Node worker regression runs all seven pinned vectors through both routines,
checks a malformed edit at its authored line, and compiles a correction. The
Code component regression opens the gallery item, runs both source versions,
saves an SB3 and clears storage. A fresh editor then opens the archive and
prints 14736 through the restored provider. The assembled-app browser gate
drives the gallery, Code Run, green flag and File menu in Chromium.

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/ack-pascal-crc.test.mjs test/code-source-document-bundle.test.mjs
node scripts/verify-pascal-crc-modules.mjs
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-in-app-compilers.mjs "$APP_URL" --pascal-crc-only
```

### C89 provider for the EM44 checksum

The **Library provider** menu in the CRC lesson reads the installed ACK package’s
public capabilities. The production pin `d4a11b4828d5` offers standalone Pascal
and disables C89 with the required capability in its label. A saved C89 draft
remains editable there. Run and export report the missing capability and preserve
the selected provider. Switching to standalone restores its own draft.

An installation advertising Pascal C provider v1 for EM44 with C, Pascal and
the full EM runner can also select **CrispLib · C89**. The first switch carries
the input and caller across a change in library declarations. If the learner has
changed the declarations, the previous provider retains the complete source.
For a completely rearranged program the editor opens the destination template
and reports where to find the original. Subsequent switches restore each
provider’s edited source, including after project save and reopen.

The consumer imports five virtual compiler files from [CrispLib’s C89 SDK](https://github.com/CrispStrobe/CrispLib/pull/14).
The ZIP is 8,117 bytes with SHA-256 `f23d235f688f094262bb82162306ecf2c81c9a1de59efd93e40522447b140e7c`.
The importer verifies that digest and each member digest. The package supplies
the Pascal main, C adapter, CRC implementation and two C89 headers. Build and
Run submit the **current editor text** as `checksum.p` alongside the unchanged C
and header files. The checked result must report the requested provider, both C
sources, the correct output filename and a linked EM44 image before replacing
the previous Controller session or offering a download.

Chromium 151.0.7922.34 and Node ran the ACK #172 candidate whose manifest hash
is `5522d379ddb525e30e27bb6d7ae80984e3249df6135b246be1bf67cb32d078a9`.
Both outputs exited zero with empty stderr. A fresh Chromium context imported
the edited program and provider from the real SB3 sidecar and rebuilt the same
3,509-byte image. With a missing C source or a provider declaring EM22, the
compiler refused the request and the editor retained the successful Controller
session. The assembled GUI has its own replay command below. Run it on the actual
release installation when updating the ACK pin.

| Input | Output | SHA-256 of editor text | SHA-256 of linked EM44 image |
| --- | --- | --- | --- |
| `123456789` | `10673` | `d267ed7280d7149157ef17d87b9f68adf658e88c3b91140eb900792e3850909b` | `a57af92db7c3319a515dad638e4387f95a304ad2afb51470ccf27d94ba4f8509` |
| `123456788` | `14736` | `12ab53f14303f6098126da94aedcd5eaf98526a887fcd4158d9ee323161fff7a` | `6f438d228cb11a82a7ed26608cf70cbcb95056c7783d0de4134daf1c72a8ddb8` |

```sh
node scripts/import-pascal-crc-c89.mjs "$CRISPLIB_C89_ZIP" --check
node --test --test-concurrency=1 --import ./scripts/lib/register-gui-scope.mjs test/ack-pascal-c89.test.mjs test/code-source-document-bundle.test.mjs
BW_REQUIRE_PASCAL_C89=1 BW_ACK_WASM_PACKAGE="$ACK_CANDIDATE" BW_ACK_WASM_REVISION=734ac2999c30323dda7d699130ee4fa4abbd3ff5 \
  node --test --test-concurrency=1 --import ./scripts/lib/register-gui-scope.mjs test/ack-pascal-c89.test.mjs test/code-source-document-bundle.test.mjs
node scripts/verify-pascal-crc-modules.mjs --c89 "$ACK_CANDIDATE"
node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-in-app-compilers.mjs "$APP_URL" --pascal-c89-only
```

The combined SB3 regression saves a project with [G-Pascal](GPASCAL-EXECUTION.md) selected and independently edited standalone and C89 ACK drafts. A fresh store restores the 6502 source, both Stage inputs, their original line endings and the capability check on the saved C89 provider. The test is in `test/code-source-document-bundle.test.mjs`.

[Standalone SDK and source map](https://github.com/CrispStrobe/CrispLib/pull/13) ·
[Public compiler qualification](https://github.com/CrispStrobe/ack/pull/171) ·
[Pascal-main/C89 package candidate](https://github.com/CrispStrobe/ack/pull/172)
