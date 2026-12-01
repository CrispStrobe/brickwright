# ACK execution in Brickwright

The qualified compiler for this pass is the packaged ACK PR #63 artifact from
`68e4084addf1bed99f559ac32c9795af71c4927a`. The package manifest lists what can
compile. Brickwright's Run profiles also require a compatible machine loader
and witnessed guest output.

## Runnable profiles

| ACK target | Brickwright execution | Qualified languages |
| --- | --- | --- |
| `emvm` | Scratch stage profile and EMVM text console in Controller | C, Pascal, Modula-2, ACK BASIC |
| `cpm` | CP/M console on the Z80 bench | C, Pascal, Modula-2, ACK BASIC |
| `msdos86` | 8086 DOS services | C, Pascal, Modula-2, ACK BASIC |
| `z80bench` | Z80 ROM with a port-0 console | C, Pascal, Modula-2, ACK BASIC |
| `pc86` | PC/XT BIOS-service bench booting the generated disk | C, Pascal, Modula-2, ACK BASIC |
| `msdos386` | 386 AT/VGA booting FreeDOS with CWSDPMI | C, Pascal, Modula-2, ACK BASIC |
| `pdpv7` | PDP-11/45 UNIX V7 with Open SIMH and a local RL02 image | C, Pascal, Modula-2 |
| `mcs51` | Generic 8052, 32 KiB external XDATA, UART output in Controller | C, Pascal, Modula-2, integer ACK BASIC |
| `stc12` | STC12C5A60S2 firmware and serial | Small C and Pascal programs |
| `stc15` | STC15F2K60S2 firmware and serial | C, Pascal, Modula-2, ACK BASIC within the board's RAM limits |
| `stc15w` | STC15W408AS firmware and serial | Compact C |
| `stc89` | STC89C52RC firmware and serial | Compact C |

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

Select **PDP-11 UNIX V7**, then **C**, **Pascal** or **Modula-2** and open
**Print 42 on UNIX V7** from Examples. The first Run asks for
`unix_v7_rl.dsk`. Review the license in the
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

The current app compiler carries the older PDP-11 signal wrapper. When V7
rejects a signal registration during BASIC startup, the wrapper returns
with an extra stack word. The bad return lands outside the program text.
The supplier fixtures reported exit 132, and a fresh disposable image
reproduced the fault with exit 139. Native SIMH instruction history showed
a failed `signal` syscall followed by the bad return.
[ACK PR #97](https://github.com/CrispStrobe/ack/pull/97) restores the old
handler and unwinds the stack. The rebuilt native ACK compiler's C
regression fixture and BASIC greeting and arithmetic fixtures all passed
under the pinned Open SIMH Wasm engine at `-O0` and `-O1`. Enable BASIC
Run once the fix is in the multi-target Wasm package and the Code example
passes the same editor-to-Controller test.

```sh
BW_PDP11_V7_DISK=/absolute/path/unix_v7_rl.dsk node --test test/ack-pdp11.test.mjs
node scripts/verify-code-ack-pdp11.mjs http://localhost:8601/ /absolute/path/unix_v7_rl.dsk
```

Unit tests compile and boot all three Code examples at both optimization
levels from the pristine disk and check its hash after execution. The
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

## Other packaged targets

Under Scratch stage, Code can now download supported artifacts for
`em22`, `linux386`, `linuxmips`, `linuxppc`, `mcs51`,
`minix68k`, `osx386`, `osxppc`, `pdpv7`, and `rpi`. The builds and
their app routes are documented in the
[expanded qualification inventory](code-target-qualification-20261201.md).
The table below gives the remaining runtime requirements.

| ACK targets | Requirement for a Brickwright Run profile |
| --- | --- |
| `em22` | Qualify the full ACK EM interpreter contract. The EMVM profile uses the compact integer runtime. |
| `linux386`, `linux68k`, `linuxmips`, `linuxppc` | A matching Linux guest and executable loader for each CPU/ABI. |
| `minix68k` | A 68K MINIX guest. Brickwright's existing PC MINIX disks use x86. |
| `osx386`, `osxppc` | A compatible Darwin guest for each architecture. |
| `pdpv7` (ACK BASIC) | Adopt the signal fix from ACK #97 in the multi-target Wasm package, then qualify hello and arithmetic at both optimization levels and through Code. |
| `rpi` | A VideoCore IV runner. Brickwright's Raspberry Pi Pico engine simulates RP2040. |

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
