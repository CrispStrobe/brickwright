# ACK execution in Brickwright

Brickwright ships the [ACK Wasm package built by GitHub Actions](https://github.com/CrispStrobe/ack/actions/runs/47234175160)
at revision `5c3397562c445045bc0b906ef22dd87c2696dc59`. The build receipt
identifies the SDK, source tree, and archive hashes. This revision fixes division
of the smallest signed integer by one on the 8086. Brickwright verifies the
generated programs in DOS and PC/XT at both compiler optimization levels.
The package manifest lists supported compilation targets and languages.
Brickwright exposes Run profiles for combinations verified with the production
machine loaders and guest emulators.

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
| `msdos386` | 386 AT/VGA booting FreeDOS with CWSDPMI | C, Pascal, Modula-2, ACK BASIC |
| `pdpv7` | PDP-11 UNIX V7 on Open SIMH using a local RL02 disk | C, Pascal, Modula-2, ACK BASIC |
| `mcs51` | Generic 8052, 32 KiB XDATA and a UART output console | C, Pascal, Modula-2, ACK BASIC |
| `stc12` | STC12C5A60S2 firmware and serial | Small C and Pascal programs |
| `stc15` | STC15F2K60S2 firmware and serial | C, Pascal, Modula-2, ACK BASIC within the board's RAM limits |
| `stc15w` | STC15W408AS firmware and serial | Compact C |
| `stc89` | STC89C52RC firmware and serial | Compact C |

Choose Fortran or Occam from the Code tab’s **+** menu. The Examples
gallery offers a greeting and a sum-of-squares program for both CP/M and
DOS 8086. Their offline builds are exercised at optimization levels 0 and 1.

For an EM example, select **Scratch Stage** in Code and open **Print 42
in EM22**, **EM24**, or **EM44** from Examples. The selected model compiles
and runs offline. Output streams to Controller and stays available in Code
after completion. The Download action saves the linked `.out` image. The
console treats input as end-of-file and denies guest file access. **Stop**
handles both compilation and execution.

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

## Stage a released compiler package

ACK's **Brickwright ACK Wasm package** workflow builds the compiler with its
pinned SDK. It verifies four CP/M source languages offline and checks recursive
C firmware on all five 8051 targets at both optimization levels. It also checks
that MINIX68K programs using `execn` and `execnl` link at both levels.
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
  test/ack-8052-console.test.mjs test/ack-execution-qualification.test.mjs \
  test/compiler-machine-routes.test.mjs \
  test/code-example-profile-picker.test.mjs
```

## Repeat the checks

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

In Code, choose **Scratch stage / In-app** and the **CrispBASIC** BASIC
profile. Select **CrispBASIC · EM22** or **CrispBASIC · EM44** from Run to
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
source stays in Code, and the PC/XT profile has six examples of its own.

Choose **CrispBASIC · DOS 8086** to run a compact BASIC program in the DOS
console in Controller. The matching download saves `crispbasic-msdos86.com`.
The DOS profile has six examples, including a calculation across the 16-bit
boundary.

The same bundled compilers are available from the terminal.

```sh
brickwright crispbasic build hello.bas --target msdos86 --out hello.com
```

Choose `cpm` for a CP/M `.COM`, `pc86` for a 360 KiB boot floppy,
or `em22` or `em44` for a linked image that `brickwright ack em-run` can execute.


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
console. The matching download saves `ack-msdos86.com`. Five examples
exercise the DOS profile. The [pinned ACK build](https://github.com/CrispStrobe/ack/actions/runs/47169706660)
matched DOS artifacts from readable and compact EM22 against native ACK.
The [pinned ACK build](https://github.com/CrispStrobe/ack/actions/runs/47119040844)
executed readable and compact EM22 modules in both the full interpreter and
CP/M, and matched native ACK’s output bytes at both optimization settings.

`Run linked EM image…` in the Code file menu opens a finished EM22, EM24
or EM44 load image and runs it in Controller. Brickwright reads the model from
the image header and shows the guest exit status in Code. The open source and
selected machine remain available, and Stop cancels a pending read or run.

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
Use `--target msdos86 --out hello.com` to link a DOS 8086 executable. The
bundled ACK linker supports this with the existing Cowgol EM22 host stages.
Pass `--emit-em hello.e` to keep the readable module for Code as well.

Use `-I DIRECTORY` for additional Cowgol include directories and
`--bindir DIRECTORY` if the host stages are outside the checkout’s `bin`
directory. With `--target linux386`, the command exports an executable Linux
i386 ELF. The Code tab can open the linked EM44 image from **File → Run linked
EM image…**.
