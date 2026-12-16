# Optional machine route qualification

The **Optional machine route qualification** workflow runs one selected original
browser verifier against a production app built from that workflow's checkout.
It is available through `workflow_dispatch`; it does not add guest boots to a
push, pull request, `ci:build`, or CrispBASIC production selection.

Choose the exact route in the workflow's required `route` input. The job installs
the locked dependencies, vendors and integrates the pinned app, applies the
ordinary overlays, builds the app, and drives it with Chromium. Its original
verifier receives the actual served URL and the media files it expects for local-upload routes. Download routes fetch the pinned media in the app.
Each run retains its source SHA, selected route, Node version, input identities,
build log, server log and complete proof output. A failed download, checksum,
build or browser assertion fails that run. Different requests do not cancel one
another. The job is capped at 40 minutes; the selected browser step at 15 minutes.
These are initial bounds, not measured successful timings.

## Original media and scope

`scripts/prepare-machine-route-media.mjs` selects only the chosen route's inputs.
It reads URLs, sizes and SHA256s from the current app's literal const declarations
and `bw-machines/guest-downloads.json`. It does not evaluate the modules, execute
their functions, substitute new pins, or accept an arbitrary download URL.
Every response is size-bounded while streaming and must match the complete
declared length and SHA256 before a file is written. An existing file is never
overwritten. All downloads stay under the runner's temporary media directory;
they do not enter the application build or the retained proof artifact.

The AMB route also rebuilds the existing checked app book with only the workshop
article's heading changed to “Floppy Workshop Revised.” The original book's
SHA256 and every member's checksum must match first. The rebuild adjusts its
length and checksum using the original format's directory layout and BSD sum.
The [AMB format specification](https://mateusz.fr/amb/archiwum/format-20250826.txt)
defines those fields. The unchanged verifier then asks the actual guest reader
to open both the original article and the revised book.

The `machine-guest-downloads` selection uses the original verifier's `--web`
mode, so the real app's pinned web downloader acquires its four guest sets (DOjS, SQLite, TPASM and GrafX2). It
does not qualify the native IPC transport branch. The ALICE Pascal, OpenGEM,
TPASM, GrafX2 and DOjS selections also use `--download` and continue through
each guest's interactive acceptance checks. The scripts still accept manual
media for local qualification. Berkeley Logo, gifsicle, ImgEdit, lDebug and
SQLite also acquire media in the app. Their verifiers cover drawing, animation
export, saved bitmap edits, guest stepping and database persistence respectively.
`pdos86-machine` uses the
original `--download` route and its default XT profile; it does not claim the
separate AT profile. WDe, Sopwith, MikeOS, MikeOS BASIC and Floppy Bird also start directly from
Machines. Their checks cover FAT12 edits and reopening the disk, CGA flight
controls, the MikeOS shell and VGA demo, edited BASIC source and a saved disk, and the original boot game's palette and gameplay. A completed run
qualifies its selected route at the recorded checkout.

## Local reproduction

Use the same locked root/GUI dependencies and ordinary vendor, integration,
overlay and webpack preparation as the workflow. Serve that build on loopback
and install the root's pinned Playwright Chromium. Then, for example:

```sh
node scripts/verify-dojs-machine.mjs http://127.0.0.1:8621/ --download
```

The media output directory must be fresh. The workflow contains the exact arguments
for each of the 29 choices. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` is the original
verifiers' optional local browser override; hosted execution uses the installed
pinned Playwright browser. Some original guests download additional runtime
assets through their existing app contracts, so their real network access is
part of that selected qualification.

## Code editor routes

`verify-code-editor-routes.mjs` is separate from the media workflow. It runs in
the existing CrispBASIC production job, which already restores that run's real
qualified WASM payload. Its own loopback server drives the completed production
build. The target chooser, console conversion and other original branches all
remain enabled, and its failure does not depend on an earlier unrelated browser
gate passing. Its original output is retained with the production artifact.

The existing broad Build/browser preparation does not stage CrispBASIC WASM on
a clean checkout. Placing this proof in the dedicated production job supplies
the actual runtime whose response and execution the verifier asserts.

## Browser-free PC/XT and 386 checks

With the locked root dependencies installed, list the disk routes, run the available
routes together, or select individual routes.

```sh
node scripts/verify-dos-guests.mjs --list
node scripts/verify-dos-guests.mjs
node scripts/verify-dos-guests.mjs --json elks-basic elks-desmet svardos-at
node scripts/verify-dos-guests.mjs --require-all --json > dos-qualification.json
```

The default run reports any route that lacks optional media as skipped. An
explicit selection or `--require-all` makes missing media a failure.
`--list --json` returns the inventory without booting guests. A JSON run
writes one report to stdout with the board pin, counts and per-route results,
including wall-clock milliseconds for the routes that ran. Progress goes to
stderr. The exit code is 1 for a failed route and 2 for invalid arguments.

The CLI uses the Machines archive pins and boot configuration, then runs the
original guests on the pinned PC/XT with CGA or the 386 VGA profile with the
bundled firmware. Berkeley Logo draws a 45-unit square from edited Code
source. Sopwith responds to flight controls by scrolling the terrain and
lifting the plane. Floppy Bird changes its palette and enters gameplay.
MikeOS verifies a file after rebooting a guest-saved floppy. MikeOS BASIC
checks the original and edited results, then reloads the edited source from
the saved floppy and runs it again.

TinyASM checks the exact COM produced from edited Assembly and runs it from
the reopened XT floppy. uHex saves a one-byte edit and verifies it after reboot
on both the XT and AT profiles. Zmiy exercises CGA movement, pause, resume, and
return to DOS. Sudoku86 verifies selection on the VGA display and the saved
81-cell puzzle. PDOS/86 checks interactive directory and file reads in PCOMM.

The pinned PDOS/86 floppy reproduces the same `VER` failure on XT and AT.
After a fresh **A:\]** prompt, enter `VER`. Both report DOS 4.0, print
`Detected genuine PDOS-16`, and continue executing without returning to PCOMM
within 31 guest seconds. The matching PCOMM source requests memory-management
statistics immediately after that message. The two profiles both reached
code at segment `3479h` after that point. The AT `COPY` and `TYPE` checks
passed in a separate session.

An independent check used QEMU 8.2.2, SeaBIOS 1.16.3, the `pc` machine with
TCG and 16 MiB RAM, and the same 360 KiB floppy in snapshot mode. The
publisher download and the pinned Media Lab copy had identical SHA-256
digests. `DIR` listed `README.TXT` and returned to PCOMM. `VER` printed
`Detected genuine PDOS-16`, then cleared VGA text memory. The CPU was still
executing and no prompt returned within 25 seconds of host time. The
failure therefore also occurs outside Brickwright. The precise guest or
firmware fault is still open.

GW-BASIC rebuilds an edited worksheet, checks its output file, and runs it
after a reboot. AMB Reader opens the linked article from the original book
and a revised local copy. MicroWeb follows both offline links and verifies
the decoded GIF on the CGA screen. Relay Room restores a Quetzal story save
after a reboot. EDR-DOS writes a file and reads it after reopening the saved
floppy on both XT and AT.

The system checks exercise MS-DOS 4 on XT and AT and FreeDOS on XT. They
list a file from the original boot image, write a file, and read it after reopening the
saved floppy. The GLaBIOS launch checks the mapped ROM against the catalog
digest and exercises MS-DOS file commands under that firmware. MINIX 1.7
boots from the floppy, accepts the date and root login, and reads a synced
file after reboot. MINIX 2 boots in protected mode on the 386, accepts a root
login, and completes a shell pipeline on its 80×50 text console. PDOS/86 on the AT verifies a 728-byte copy in
PCOMM.

The ELKS BASIC lesson checks original, edited, and reopened worksheets.
The ELKS DeSmet route builds a work floppy from the publisher images,
compiles edited C, and rebuilds the restored listing. SvarDOS uses the
publisher ZIP, exits the installer to SvarCOM, and reads back a file from
the saved floppy.

The CLI uses the app's native artifact pins for archives downloadable by the
desktop app. The original guest loaders still validate the downloaded files.

The other checks verify the Intel HEX from edited TPASM source, a live
SQLite update and follow-up query, keyboard input at the lDebug breakpoint,
the saved byte inside WDe's FAT12 image, the edited DOjS VGA frame and bitmap
export after Space, the live OpenGEM pointer, ALICE Pascal's result after F1,
the timing of the gifsicle animation, the pixel saved by ImgEdit, and the
GrafX2 pointer.

The downloaded media and guest disks stay in memory. All selected checks run
before the command reports a failing exit status. The hosted browser workflow
also covers the Machines dialog, Controller presentation and browser downloads.

### 8086 ROM presets

```sh
node scripts/verify-8086-rom-presets.mjs
node scripts/verify-8086-rom-presets.mjs cga-demo keyboard-demo
```

The CLI launches all ten functional 8086 ROM presets using the same preset
configuration as Machines. It checks rendered CGA text and graphics, VGA,
Hercules and EGA frames, live serial echo, keyboard scan codes, timer-driven
updates and GPIO changes. The Machines render test also selects EGA and checks
the ROM and display profile handed off by the Run button.

## Browser-free DOS language checks

With the locked root dependencies installed, run the ten catalog launches
through the same media handoff and DOS Console runner used by Machines.

```sh
node scripts/verify-dos-languages.mjs
node scripts/verify-dos-languages.mjs ack-pascal ack-c ack-modula2 small-c
node scripts/verify-dos-languages.mjs ubasic-dos f83 volksforth
```

fe Lisp and partcl Tcl exercise arithmetic and recursion in the mounted
programs. zForth runs the published word definitions and countdown. uBASIC
runs the catalog source, then runs an edited Code buffer in a separate guest
session. F83 and VolksForth identify their own release banners, accept a new
word through the console, and calculate 49. The published ACK Pascal and
Modula-2 samples print the primes through 47. The ACK C sample prints every
factorial from 1! to 8!. Small-C builds the original and an edited worksheet
inside DOS and reports the missing header from a deliberately broken source.
The script starts no browser and retains media in memory.


## Browser-free native 386 benchmarks

With Node 22.15 or later and the locked root dependencies installed, run the
same verified assets and native engine as the Benchmarks panel.

```sh
node scripts/verify-native-benchmarks-cli.mjs
node scripts/verify-native-benchmarks-cli.mjs native-sieve
node scripts/verify-native-benchmarks-cli.mjs --list --json
node scripts/verify-native-benchmarks-cli.mjs --json
```

The Sieve checks Stop during native execution and checks the exact count
and sum from a fresh run. TOPBENCH verifies the screen score and CGA query
contract. Whetstone verifies its double-precision module results. The
checks report guest completion and output. The JSON report gives elapsed host
time per check, including media preparation and any cancellation probe.

## Browser-free Z80 and 6502 machine checks

With Node 22.15 or later and the locked root dependencies installed, run the
production Machines media handoff and debug runner from the CLI.

```sh
node scripts/verify-8bit-machines.mjs
node scripts/verify-8bit-machines.mjs cpm-bbc-vdp 6502-bbc-video
node scripts/verify-8bit-machines.mjs 6502-steamboat-original 6502-steamboat-extra-bw
node scripts/verify-8bit-machines.mjs --list --json
node scripts/verify-8bit-machines.mjs --json cpm-bbc-vdp 6502-bbc-video
```

- CP/M Workbench lists the mounted files, reads its guide, and runs both
  programs.
- The serial and TMS9918 BBC BASIC lessons both evaluate an expression and
  return to CP/M. The VDP check also verifies a changing 256×192 framebuffer.
- CP/M zForth runs the edited Code worksheet and leaves it readable on drive A.
- The virtual Z80 MC6850 echoes two complete serial lines.
- The 6502 BBC-style video lesson draws in all seven modes after keyboard input.
- Both Steamboat catalog variants download the pinned ROM and companion SD
  image, then produce three distinct 100 × 64 frames through the functional
  6502 runner. The checks verify the video widget and the VSYNC NMI declaration.
- The 6502 Microsoft BASIC lesson gets through both startup prompts and
  evaluates an expression sent over the ACIA.

These checks cover the guest output and framebuffer through the production
runner. The hosted browser suite covers Controller layout and focus.

The eight-bit, 8086 ROM, 6502 firmware, Pico and Unix, MINIX native C, DOS
guest, and native 386 benchmark scripts share the same report format. Use
`--list` to see route IDs without booting, and use `--json` to write the board
pin and per-route results to standard output. Progress and failures go to
standard error in JSON mode.
A failed route returns exit code 1 after the remaining selected routes finish.

## Browser-free Pico BASIC and Unix guest checks

With Node 22.15 or later and the locked root dependencies installed, run the
pinned media through the Machines loader and Controller terminal transport.

```sh
node scripts/verify-pico-linux-machines.mjs
node scripts/verify-pico-linux-machines.mjs stefan linux-riscv xv6
```

PicoBB BBC BASIC, CrispBASIC on PicoBB, PiccoloBASIC, and Stefan’s BASIC each
run a Code worksheet and then run it again from the live UART prompt. The
PicoBB checks also reject LittleFS startup errors. Linux restores the
published snapshot and runs `uname -a`. The two-disk xv6 guest runs the
published fork-and-pipe lesson and a shell pipeline over COM1. It also
creates a directory and file, exports the writable filesystem, reopens it
with the reviewed boot disk, and reads and removes the file. The probe
checks that the stock filesystem stays intact and that the previous session's
export becomes unavailable after shutdown.

## Browser-free 6502 firmware workloads

Run the published firmware from the Machines catalog through the CLI.

```sh
node scripts/verify-6502-firmware.mjs
node scripts/verify-6502-firmware.mjs tali-recovery kim1-tiny-basic ace-kim
```

The Animation Lab check compares every pixel across two complete loops.
Tali Forth accepts new and redefined words over the ACIA, then draws a
grayscale checkerboard. Its separate recovery route runs an edited worksheet
through stack underflow and an undefined word to the new expected result.
The KIM-1 Tiny BASIC route runs Total, edits a listing line, and handles
numeric input. ACE KIM verifies both ROMs, an LCD boot and reset, and keypad
writes that change guest RAM and remain visible when revisiting the address.

## Browser-free KIM-1 expansion checks

Run the five published Machines tapes on the KIM-1 circuit device with the
locked dependencies installed.

```sh
node scripts/verify-kim1-expansions.mjs
node scripts/verify-kim1-expansions.mjs video sd-read corsham-read
```

The CLI verifies the downloaded tapes and expansion images against their pins.
The shared launch routine mounts each expansion and presses GO on the circuit
device at 1 MHz. The RAM check exercises three backplane modules. The video
check compares all 8,000 visible K-1008 bytes with the checkerboard. The memory
card check verifies both the guest write via the keypad and the unmapped reset
vector. SPI SD and Corsham each return the expected 16 bytes from block 1 with
only the intended device mounted. The hosted browser probe covers the
Controller layout and painted canvas.

## Browser-free CP/M-65 assembler and disk checks

With the locked dependencies installed, run the three checksum-pinned hosted
development archives. Each drive exercises an assembler route and a disk
persistence route.

```sh
node scripts/verify-kim1-cpm65-code.mjs --hosted
node scripts/verify-kim1-cpm65-code.mjs --hosted k1013
```

SPI SD, Corsham DSK, and K-1013 each assemble an edited worksheet in the guest
and run the resulting COM file. In a separate session, each device renames
`HELLO.ASM`, exports the image in memory, and reads the renamed file after
reopening the saved bytes. The Corsham check also verifies that a bad opcode
produces a diagnostic and that the terminal accepts a follow-up command.
For assembler checks on the original local ZIPs, use their directory in place
of `--hosted`.

## Browser-free UNIX V7 Code gallery

```sh
node scripts/verify-pdp11-gallery.mjs --hosted
node scripts/verify-pdp11-gallery.mjs /path/to/unix_v7_rl.dsk pascal ack-basic
```

The verifier uses the same pinned V7 kit and RL02 staging code as Code. It
compiles all 48 original gallery sources with the packaged ACK compiler and
runs each executable in the production PDP-11 worker with the same two-minute
guest deadline as Code. It checks every output line and the exit status, then
verifies that the original
RL02 image hash is unchanged. Choose a language or an exact example ID to run
a smaller set. See the [Ancient UNIX notice](https://github.com/CrispStrobe/brickwright-media-lab/blob/322937a64254e96117ff02f6a0fc2aabc345d30e/projects/pdp11-unix-v7/AncientUnix.pdf)
for the terms of the hosted kit.

## Browser-free MINIX native C check

```sh
node scripts/verify-minix-native-cc.mjs /path/to/hd-64MB.img.gz
```

The check uses the Machines compiler-disk preparation and the functional AT
Controller route. It logs in through the emulated keyboard, writes and compiles
a short C program, and verifies its exit status in VGA text. A second boot
from the prepared disk changes the multiplier and checks the new result.
Pass the original publisher gzip to exercise both the gzip and prepared-image
paths in the same run.

```sh
node scripts/verify-minix-native-cc.mjs /path/to/hd-64MB.img.gz reopened
node scripts/verify-minix-native-cc.mjs /path/to/hd-64MB.img.gz persisted
```

The `reopened` check verifies the saved source and executable. The
`persisted` check also rebuilds an edited program on the reopened disk.

The reopen workflow compiles on the hard disk, shuts down MINIX with
`shutdown -h now`, waits for the boot monitor, then attempts a stopped
ATA snapshot and fresh boot. The shutdown matters because it lets MINIX
close the filesystem before the emulator stops.

Earlier runs on the pinned image and `bw-board` revision `b63701e5`
sometimes stalled at `sync` after a successful build. A separate trace saw
the final two-sector ATA write complete with status `0x50` and no ATA
error. Headless QEMU also reproduced the stall on the full publisher disk
with IDE and 64 MiB of RAM. On another QEMU boot, `cc` returned zero but
`/bin/sync` failed to return within 60 seconds before the new executable
had run.

Two QEMU boots used fresh copies of the publisher disk with the boot monitor
set to the BIOS disk driver. The guest reported `bios-d0` and accepted a
source-file write. One run printed a zero compiler exit status and did not
return to the prompt within 50 seconds. In the other, a clean-disk `sync`
returned, but the compile-and-sync chain did not reach its build marker
within 65 seconds. The Brickwright CLI also booted with `bios-d0` on a
copy of its verified prepared disk. It compiled and ran the program, which
returned 42, then timed out after 120 seconds at `sync`.
A follow-up in headless QEMU used a checksum-verified publisher disk with
write-through IDE caching. A single guest command line compiled and ran the
program, then completed `/bin/sync`. A read-only filesystem inspection
found the 29-byte C source and the 972-byte executable in the root directory.
A fresh QEMU boot from that copy invoked unclean-shutdown recovery and did
not reach login within 65 seconds. The publisher's `/etc/fstab` sets both
`root` and `usr` to `unknown`, and the recovery branch of `/etc/rc` tries
to check those names and mount a separate `/usr`. This image has `/usr` on
the root filesystem. Brickwright's headless runner likewise returned 42,
confirmed `sync` and accepted the ATA snapshot, then stopped at the same
recovery sequence during the fresh boot.

The orderly shutdown path passed in QEMU and in the Brickwright CLI at
`b63701e5`. Both emulators booted the saved disk in a fresh machine, read
the C source and ran the saved executable to exit status 42. In Brickwright,
the separate edited rebuild probe reached the guest shell but timed out
before it returned 48, even with a new source and output filename. QEMU
confirmed the new source write, then stalled during the build. A separate
QEMU boot ran `cc -E edit.c` before running the saved executable. It printed
the correct edited source but did not return to the shell before the
65-second deadline. Those checks read the first 4,000 bytes of color text
memory. A missed marker there could mean that the guest had scrolled it
outside the observer's window.

The decoded first MINIX console page exposed that failure in QEMU 11.0.2.
The guest rebooted from an orderly shutdown and ran the restored executable
to exit status 42. A new source and output filename compiled to exit status
48. The next `ps -ax` command finished, but its final marker and shell prompt
were present only beyond the first 4,000 bytes. Both the `update` and `cron`
daemons were still running.

On the Brickwright batch at `b75360488`, reading the whole first console page
also made the existing headless `persisted` case pass, including the edited
build after reopening. The pinned CGA-compatible and VGA 386 targets latched
a guest-written display start address of 80 character cells, but returned the
same framebuffer as at address zero. The board renderer and the Controller
browser journey have separate qualification.
[MINIX shutdown procedure](https://minix1.woodhull.com/current/2.0.4/wwwman/man8/usage.8.html)
[MINIX boot monitor](https://www.minix3.org/previous-versions/Intel-2.0.4/wwwman/man8/monitor.8.html)
[Media Lab MINIX evidence](https://github.com/CrispStrobe/brickwright-media-lab/blob/206e77de1b29cdb0be362775e3c06dc4367b8d6b/projects/minix-2.0-native-cc/README.md)

## Browser-free CHIP-8 Pulse Panel check

```sh
node scripts/verify-chip8-pulse-panel.mjs
```

The check uses the same pinned runtime and ROM as **Machines → CHIP-8 →
Run in Controller**. It compares all 2,048 pixels at boot, after simulated
keypad and keyboard input, and after reset. The component tests exercise the
canvas, input release on unmount, widget persistence, and cancelled downloads.

Run the optional hosted `chip8-pulse-panel-browser` route to exercise the full
app. It downloads the pinned WASM and ROM, checks the rendered frames and both
inputs, and verifies full screen, widget removal and re-addition, and reset.

## BASIC Code profile audit, December 12

The first audit covers the Code selector and the Controller connection for the
PC/XT, 386 AT and micro:bit V2.

| Machine and profile | Run and output | Input and availability |
| --- | --- | --- |
| 8086 native BASIC and MS-DOS 2.0 | Code Run and the green flag execute edited source and print to Controller | Real MS-DOS accepted an interactive shell command after the program |
| 8086 uBASIC | DOS service bench executes the edited listing and publishes the final output to Controller | This route runs a batch listing to completion |
| 80386 MikeOS BASIC | The Code profile uses the same floppy builder as the Machines lesson | Numbers typed into Controller go to the running guest |
| micro:bit V2 BASIC | C99 source export remains available without the firmware compiler. Simulated firmware runs require the configured compiler and LabWired | Check the selected machine and output in Controller when firmware runs |
| Scratch-stage BASIC after changing from micro:bit | The in-app interpreter opens its Controller VDU | The browser proof observes text painted to the real canvas |

The browser proofs cover these routes in `verify-code-basic-profiles.mjs`,
`verify-mikeos-basic.mjs`, and `verify-code-microbit-basic.mjs`. The micro:bit
verifier requires its optional firmware mode to claim an actual firmware run.

The VPS production build tested the application changes from `764565a31`
alongside CPCBasic PR #2689 and the Controller cleanup from `c065ce389`.
All three 8086 profiles passed through Code Run and the green flag. The
80386 verifier accepted keyboard input from the direct Code profile, reran
edited source from the Machines lesson, and restored the last valid listing
from an exported floppy with its media download blocked. The micro:bit
verifier downloaded C99 and confirmed the explicit Scratch-stage fallback
renders in Controller. The build had no micro:bit firmware compiler service.
