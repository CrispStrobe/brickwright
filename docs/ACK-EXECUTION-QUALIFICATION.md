# ACK execution in Brickwright

The qualified compiler for this pass is the packaged ACK PR #63 artifact from
`68e4084addf1bed99f559ac32c9795af71c4927a`. The package manifest lists what can
compile. Brickwright's Run profiles also require a compatible machine loader
and witnessed guest output.

## Runnable profiles

| ACK target | Brickwright execution | Qualified languages |
| --- | --- | --- |
| `cpm` | CP/M console on the Z80 bench | C, Pascal, Modula-2, ACK BASIC |
| `msdos86` | 8086 DOS services | C, Pascal, Modula-2, ACK BASIC |
| `z80bench` | Z80 ROM with a port-0 console | C, Pascal, Modula-2, ACK BASIC |
| `pc86` | PC/XT BIOS-service bench booting the generated disk | C, Pascal, Modula-2, ACK BASIC |
| `msdos386` | 386 AT/VGA booting FreeDOS with CWSDPMI | C, Pascal, Modula-2, ACK BASIC |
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

## Other packaged targets

Under Scratch stage, Code can now download supported artifacts for
`em22`, `emvm`, `linux386`, `linuxmips`, `linuxppc`, `mcs51`,
`minix68k`, `osx386`, `osxppc`, `pdpv7`, and `rpi`. The builds and
their app routes are documented in the
[expanded qualification inventory](code-target-qualification-20261201.md).
The table below gives the remaining runtime requirements.

| ACK targets | Requirement for a Brickwright Run profile |
| --- | --- |
| `em22`, `emvm` | An ACK EM bytecode interpreter integrated into the app. |
| `linux386`, `linux68k`, `linuxmips`, `linuxppc` | A matching Linux guest and executable loader for each CPU/ABI. |
| `minix68k` | A 68K MINIX guest. Brickwright's existing PC MINIX disks use x86. |
| `osx386`, `osxppc` | A compatible Darwin guest for each architecture. |
| `pdpv7` | A PDP-11 UNIX V7 guest. |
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
