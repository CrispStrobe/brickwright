# Media lab in Machines

This inventory covers the 41 manifests on media-lab main at `32bd673b1e46fd767cd54f44fc70f0cdb142ce23`. Each entry needs an exact artifact or a reproducible build, a reviewed redistribution licence, a compatible machine and a guest-output check through its ordinary UI. A program can appear under its host CPU without being presented as a bootable operating system. The library fetches reviewed media on demand. ROMs with unclear redistribution terms stay out of its downloadable entries.

[Media-lab projects at the reviewed revision](https://github.com/CrispStrobe/brickwright-media-lab/tree/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects) · [Candidate ledger at that revision](https://github.com/CrispStrobe/brickwright-media-lab/blob/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/docs/CANDIDATES.md)

In Machines, a CPU with both launch paths offers **All paths**, **Circuits** and **Functional (fast)**. Circuits opens examples in the Circuit editor and includes firmware for the current board when available. Functional (fast) starts the virtual machine and opens its console or display in Controller. The Circuit firmware entry starts on Circuits when it has presets. For example, 8086 offers the wired blink board and the virtual CGA test under the same CPU. The available choices depend on the CPU and the firmware. A circuit can still contain functional chip models, and a virtual guest needs its own hardware qualification before it can run through a circuit.

## Direct downloads

The normal library fetches pinned Media Lab assets from GitHub Raw when the user
selects Run. Content served there can be read by the browser. Some publisher
download servers omit cross-origin headers even when their downloads work in a
web browser tab. Those archives previously appeared as required local inputs
in Machines.

The desktop app downloads the reviewed FreeDOS boot archive, guest packages and
runtime dependencies for SQLite, DOjS, TPASM and GrafX2 on demand. A checksum and
exact size identify every archive. Optional local overrides are under each entry’s
ⓘ control. The FreeDOS 1.4 boot download uses the publisher’s ibiblio mirror.
SQLite, TPASM and GrafX2 use the pinned Media Lab downloads in both browser and
desktop. They share a minimal FreeDOS floppy with matching kernel and FreeCOM
source. DOjS uses a source-built VGA package with the keyboard and BMP export exercise. The
package omits Glide, dynamic extensions, networking and the noncommercial examples.
The original release ZIP remains a local override.
[DOjS VGA binary, source and notices](https://github.com/CrispStrobe/brickwright-media-lab/tree/46390571a06ee1ef43696464e1df34e496a720ec/projects/dojs-dos)

Berkeley Logo 3.6, ALICE Pascal and OpenGEM also use the Media Lab floppy.
Their programs still come from their existing checksum-pinned publisher URLs.
Each entry offers an optional local boot disk under ⓘ.
[Media Lab boot and runtime downloads](https://github.com/CrispStrobe/brickwright-media-lab/tree/c84d85eba292ea27665c6851087754b2a33c961b/projects/dos-guest-media)

WDe, lDebug and gifsicle use the same boot floppy and fetch the selected DOS
executables from Media Lab. gifsicle also fetches the existing CWSDPMI archive.
Optional local files remain under ⓘ. The pinned tools archives keep the original
executables and their notices, with corresponding source for WDe and gifsicle.
[Tool artifacts and source](https://github.com/CrispStrobe/brickwright-media-lab/tree/d45e9f7669735afdebf9cdb1f06ea699d57d9304/projects/dos-guest-media/tools)

**FreeDOS 1.4 (XT)** under 8086 and **FreeDOS VGA** under 80386 start
at the FreeCOM prompt without a local disk. The same 720 KiB and 1,200 KiB
floppies fill the boot field in other DOS lessons. Supply any program or
runtime archive requested on the row. The 386 action also accepts a selected
local floppy or hard disk and keeps its BIOS and VGA ROM overrides.
[FreeDOS images and corresponding source](https://github.com/CrispStrobe/brickwright-media-lab/tree/23e7838ab732a5f0a1a2c15ebfe468e1bfe31403/projects/dos-guest-media)

### Media Lab redistribution

Host reviewed game and tool archives separately from the app. Record each
binary's exact version, checksum, upstream provenance, component licenses and
notices. For GPL components, make the corresponding source and build scripts
available alongside the binary unless the component's redistribution terms
provide a specific alternative. Use the bytes downloaded from Media Lab to
retest each Machines entry. [GNU GPLv2 redistribution guidance](https://www.gnu.org/licenses/old-licenses/gpl-2.0-faq.html)

- Begin with the shared FreeDOS boot floppy and only the runtime files used by
  these guests. Inventory the boot image’s contents and source packages. SQLite's
  FreeDOS archive and the CWSDPMI package already contain nested source archives,
  which need checking against their binaries.
- Check the exact notices and source for TPASM, DOjS and GrafX2, including
  their bundled extenders and libraries. The DJGPP 2.05 notice expressly covers
  redistribution of its original `EMU387.DXE` when recipients receive enough
  information to obtain DJGPP. CuteMouse ships its driver source and license.
- Use immutable Media Lab URLs and SHA-256 pins. Enable one-click browser Run
  once all required files for a guest are available through that route.

The 8086 and 80386 PDOS/86 entries can download the same original public-domain
floppy from Media Lab on the web and desktop. Local import remains available.

The [FreeDOS candidate review](https://github.com/CrispStrobe/brickwright-media-lab/blob/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/docs/CANDIDATES.md#freedos-catalog-additions) adds assemblers and editors, graphics and animation tools, DOS games, browser and networking programs, and audio tools. The review includes updated component-level license references. uHex, AMB Reader, TinyASM, lDebug, offline MicroWeb, WDe, gifsicle, ImgEdit, TPASM, DOjS, SQLite and GrafX2 are integrated from this section. The remaining candidates still need the individual artifact and runtime checks listed there.

| Manifest | Machines handoff or work remaining |
| --- | --- |
| ACK | Three DOS programs under 8086. Pascal and Modula-2 print primes. C prints factorials. The media-lab copy of the BSD-3-Clause licence is linked per entry, and each COM has its own SHA-256. The ACK cross-compiler runs on the build host. The current Media Lab plan also records reproducible CP/M and DOS language qualification, including BASIC FOR-loop fixtures. [ACK plan](https://github.com/CrispStrobe/brickwright-media-lab/blob/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/ack/PLAN.md) |
| fe, zForth, partcl and uBASIC for DOS | Existing named entries under 8086. |
| ELKS | Existing 8086 lesson with a terminal in Controller. |
| zForth for CP/M and CP/M-80 software | Existing Z80 entries. CP/M Sieve has an editable C route. |
| Z80 ACIA Echo | **Run** starts the virtual Z80. **Run on circuit** opens the Z80 serial breadboard and uses its extracted MC6850 at ports $80 and $81. Both run the same bundled 28-byte ROM. Send two lines in Controller to check the echo. |
| BBC BASIC for Z80 | Existing serial and VDP lessons boot CP/M. The media-lab manifest describes a separate BDOS-shim workflow. |
| Microsoft BASIC for 6502 | One 6502 lesson offers Run and Run on circuit. Both launch the same SHA-256-checked Microsoft BASIC V1.1 ROM. The circuit action opens the Ben Eater breadboard and extracts its bus and 65C51 ACIA. Both routes accept commands in Controller. |
| Tali Forth 2 with framebuffer | The Machines entry runs the same pinned framebuffer ROM on the virtual 65C02 and the Ben Eater circuit. The circuit route keeps its extracted VIA and ACIA and observes writes to the framebuffer in shared RAM. Switch between ACIA and Screen in Controller to define words and inspect all 2,048 pixels. |
| 6502 Animation Lab | The 6502 Machines entry runs the same MIT ROM on the functional machine and the Ben Eater breadboard. Controller shows each complete 100 × 64 frame when the guest publishes it at $0200. Source editing and rebuilding are part of the Media Lab CLI lesson. |
| Linux on RISC-V | Existing Linux lesson and cold-boot option. |
| PicoBB | Existing RP2040 entry using the reviewed filesystem-enabled revision. |
| PiccoloBASIC and Stefan’s BASIC | Machines offers both UART firmware images under RP2040. The active firmware selects BAS syntax and Controller handles console input. The Media Lab recipes document the UART builds and their filesystem dependencies. [PiccoloBASIC](https://github.com/CrispStrobe/brickwright-media-lab/tree/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/piccolobasic-rp2040) · [Stefan’s BASIC](https://github.com/CrispStrobe/brickwright-media-lab/tree/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/stefan-basic-rp2040) |
| TOPBENCH and Native 386 Sieve | Both run from the 80386 Machines group. Sieve loads the MIT raw binary in 32-bit protected mode and validates its AT UART output and guest halt. |
| Whetstone | The existing benchmark panel retains the separately reviewed Painter Engineering permission and runtime notices. No new Machines entry was added under that grant. |
| F83 and VolksForth | These interactive Forth-83 interpreters run under 8086 in Machines. Fetch the exact upstream COM files by commit and verify their SHA-256 at launch. Controller accepts interactive word definitions and execution. F83 is public domain and VolksForth is BSD-2-Clause. |
| Small-C | Runs under 8086 in Machines. The compiler, assembler and linker share a DOS filesystem during each build. The C tab opens the editable sample. Controller runs the resulting executable and shows its output. The machine fetches checksum-pinned tools and links to the upstream public-domain notice. |
| MINIX 2.0.4 | Runs under 80386 in Machines with a checksum-pinned floppy and the bundled free AT BIOS. Boot with `=` in Controller and log in as `root`. The GUI regression exercises the keyboard, full screen and a root-directory listing from the shell. [Floppy and licence](https://github.com/CrispStrobe/brickwright-media-lab/pull/45) |
| MikeOS 4.7 | Machines → 80386 boots a pinned 1.44 MB Media Lab floppy with the bundled AT BIOS and VGA. The publisher’s verified ZIP and raw floppy remain available as local overrides. In Controller, choose Cancel for the CLI. SIZE checks a disk file and LINES opens the 320 × 200 VGA demo. Esc reboots MikeOS. COPY and Save image preserve files written on the guest floppy. [Release provenance and browser check](https://github.com/CrispStrobe/brickwright-media-lab/blob/5537d067efcce3f188a9b2764c4862cff7e93e66/projects/mikeos-at/README.md) |
| MikeOS BASIC | Machines → 80386 downloads the same reviewed MikeOS floppy, opens the tile calculator in BAS and runs it in Controller. Code and the green flag write the current ASCII source to AUTORUN.BAS on a fresh copy of the selected MikeOS floppy. Answer INPUT in Controller. Save image preserves the source on the exported floppy. [Sample and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/5537d067efcce3f188a9b2764c4862cff7e93e66/projects/mikeos-at/README.md#basic-from-code) |
| MINIX 1.7.5 | The 8086 release reaches the boot monitor. Its RAM disk still exceeds the current memory profile. |
| Multitasking MS-DOS | The MIT beta recipe reaches its banner and then faults before a prompt. Build the mainstream version and verify the interactive shell before admitting it. |
| ALICE Pascal | In Machines → 80386, select the official FreeDOS 1.4 Floppy Edition ZIP or its 1.2 MB boot image. The launcher verifies the media, adds the checksum-pinned ALICE files to a session copy and opens the demo in Controller. F1 runs the demo. Save image in Controller downloads the current floppy. Reopen it from Machines → 80386 → FreeDOS VGA. The startup script preserves the saved workspace. |
| OpenGEM 7 RC3 | In Machines → 80386, select the official FreeDOS 1.4 Floppy Edition ZIP or its boot image. Controller displays the 640 × 480 desktop and routes the pointer through the PS/2 driver. Save image keeps the guest floppy. Optional applications and alternate video drivers remain open. |
| Sopwith Author’s Edition | Machines → 8086 starts the original novice flight from the local `swauth.zip` and the official 1.2 MB FreeDOS boot media. The archive includes a Microsoft runtime, so the executable comes from the user’s copy. Controller renders 320 × 200 CGA. Live checks cover throttle, climb and full screen. Serial multiplayer remains open. |
| Berkeley Logo 3.6 | Machines → 8086 opens editable Logo in Code and a 640 × 200 CGA turtle display in Controller. Run Logo and the green flag run the current source with the original FreeDOS guest interpreter. The Controller exports `SQUARE.LGO` and the floppy. Code opens `.lg` or `.lgo` and saves `.lgo`. The 5.3 extended-memory executable reached its prompt on a FreeDOS 80386 through a locally imported Machines manifest. The test placed `UCBLOGO.EXE`, `ZPM.EXE` and `LOGOLIB/MESSAGES` from the publisher archive on the boot disk, with `MESSAGES` in the root and the root on PATH. Typing `print sum 20 22` in Controller returned `42`. A named 5.3 entry and the full upstream procedure/help library remain open. [Exercise and publisher archive](https://github.com/CrispStrobe/brickwright-media-lab/blob/75e1bcd9029e9bfa7d73b415ffd0f7fcf17be424/projects/berkeley-logo-dos/README.md) |
| PDOS/86 | Both entries verify the publisher’s 360 KiB `flop360.img` before boot. Machines → 8086 uses PC/XT and CGA for `DIR` and `TYPE`. Allow about three minutes for PCOMM. Machines → 80386 → PDOS/86 (AT with RTC) supplies the clock needed to create files and renders the VGA console in Controller. `COPY` and `TYPE` verify the new file on AT. `VER` remains unqualified on XT. |
| uHex 1.0.4a | Machines offers the same checksum-pinned uHex ZIP for 8086 and 80386 with the official FreeDOS 1.4 boot media. Use 720 KiB on XT or 1.2 MB on AT. In Controller, change a byte, save with Alt+S and press Esc to flush the write. Save image exports the floppy. Reboot the download with Boot a local 8086 floppy on XT or FreeDOS VGA on AT. [Package and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/fbf55ce/projects/uhex/README.md) |
| AMB Reader (DOS) | Machines → 8086 launches the original AMB Reader on the official FreeDOS 1.4 720 KiB XT boot image. Supply the original reader ZIP and optionally a local .amb book. In Controller, use Tab and Enter to open a link and Esc to return to the index. The starter manual sources build with the pinned host AMBPACK release. [Manual, package and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/d30ca5aea3cd46b58e528c6bf731896cf5d8f8d2/projects/amb-reader/README.md) |
| TinyASM (DOS) | Machines → 8086 uses the official FreeDOS 1.4 720 KiB boot image and the exact TinyASM 2020-11-27a ZIP. The sample or optional ASCII ASM file opens in Code. Assemble & Run and the green flag boot a fresh copy of the selected floppy and run TinyASM. Controller shows build errors or program output. Save image preserves the source, listing and COM for a reboot. [Sample and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/07f5782/projects/tinyasm-xt/README.md) |
| lDebug r10 (DOS) | Machines → 80386 mounts the original lDebug r10 ZIP and FreeDOS 1.4 1.2 MB boot floppy. In Controller, use G 103 for the CMP breakpoint, T to step to JNZ and R AX 2B to change the outcome on the next run. Q returns to DOS. The original TinyASM exercise and release checksums are in [Media Lab](https://github.com/CrispStrobe/brickwright-media-lab/blob/0de786b/projects/ldebug-r10/README.md). |
| MicroWeb 2.1 (offline) | Machines → 8086 uses the official FreeDOS 1.4 1.2 MB boot media and original MicroWeb ZIP. Brickwright builds the CGA data pack from FUNSCII and renders two local HTML pages and a GIF in Controller. Import an optional ASCII start page. Keyboard navigation and output are verified at 640 × 200. The packet-driver and HTTP path remains open. [Source, assets and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/d848edd/projects/microweb-offline/README.md) |
| WDe 1.1 (FAT12) | Machines → 80386 boots the official FreeDOS 1.4 1.2 MB media with the pinned GPL-2.0-only WDe archive and an original 64 KiB FAT12 volume. Controller renders all 50 guest text rows. Chromium followed a root directory entry, edited a byte, exported the floppy, and reopened the edited file after booting the export. [Exercise and source](https://github.com/CrispStrobe/brickwright-media-lab/blob/8905aa6/projects/wde-fat12/README.md) |
| gifsicle 1.92a (DOS) | Machines → 80386 builds a looping animation from two original frames with distinct delays. Run downloads the FreeDOS boot image, gifsicle and CWSDPMI. Controller exports the generated GIF inside the writable floppy. The independent QEMU control and Brickwright’s FreeDOS VGA path both produced the expected 24 × 16 frames at 80 ms and 240 ms. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/a7580d4f10d59417cfad24d08e0610ce77586cde/projects/gifsicle-dos/README.md) |
| ImgEdit (DOS) | Machines → 80386 accepts the original ImgEdit ZIP and downloads the pinned FreeDOS floppy and CuteMouse ZIP when downloads are enabled. Local overrides remain available. Controller displays the 320 × 200 VGA guest. The original 24 × 24 indexed BMP uses the guest palette. Chromium painted one pixel, saved and decoded the result, then booted the exported floppy and verified the edit in ImgEdit’s preview. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/ef12ce2/projects/imgedit-dos/README.md) |
| GrafX2 2.2 (DOS) | Machines → 80386 opens the original DOS editor in 320 × 200 VGA with a starter BMP and PS/2 mouse. Select a color, paint, then right-click the guest disk icon and confirm to save. Controller exports the saved BMP, and the Machines entry takes it as optional input. The FreeDOS VGA profile supplies the refresh signal required by the bundled BIOS delay routine. The DOS port’s keyboard save shortcut and Lua remain unqualified. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/ec97b606560bc8739ce209a3bacd42d79c9cf169/projects/grafx2-dos/README.md) |
| TPASM 1.12 (DOS) | Machines → 80386 opens editable 6502 ASM. Select the official FreeDOS boot media, TPASM DOS ZIP and DJGPP 2.05 ZIP. The 386 runs the original assembler with software floating point. Controller downloads the generated Intel HEX. Chromium edited the sample and matched the downloaded file to the floppy. Importing that file into the KIM-1 stored $2B at $0010. The pinned assembler mishandles some plain 6502 memory operands. [Exercise, package pins and limits](https://github.com/CrispStrobe/brickwright-media-lab/blob/ee57513/projects/tpasm-dos/README.md) |
| DOjS 1.14.0 (DOS) | Machines → 80386 opens original JavaScript in Code and runs it inside FreeDOS. Controller renders the VGA 320 × 240 Mode X framebuffer. Space moves the square and writes FRAME.BMP. Chromium checked the edited source, full-screen input, guest exit and byte-for-byte BMP export from the floppy. [Exercise, package pins and scope](https://github.com/CrispStrobe/brickwright-media-lab/blob/aa5f820e20a58766eaafa17ee0207c4cd2e32e7e/projects/dojs-dos/README.md) |
| SQLite 3.46.1r1 (DOS) | Machines → 80386 opens the SQL worksheet in Code and the SQLite shell in Controller. Run SQL and the green flag run the edited worksheet from a fresh copy of the starter or chosen LAB.DB. Chromium verified the edited total of 61, the saved QUERY.SQL, the verified database import, and the green flag on the restored database. Code opens and saves standalone .sql files. The DOS port uses a single process and a memory journal. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/b52c7c28f64cb78a88c83b3cd17d660f138eb516/projects/sqlite-dos/README.md) |
| Zmiy 0.85.2 | In Machines → 8086, select the official FreeDOS 1.4 Floppy Edition ZIP or its 720 KiB boot image and the original Zmiy ZIP. The SHA-256 checked session boots a PC/XT with CGA. Controller takes XT keyboard input for steering, pause, resume and exit. |
| Sudoku86 1.0.3 | In Machines → 80386, select the original Sudoku86 ZIP. Brickwright downloads FreeDOS and the same reviewed CuteMouse archive used by ImgEdit, and copies the driver notice to the guest floppy. The 16-bit game uses the AT profile for PS/2 mouse input. Controller shows the native 320 × 200 VGA puzzle. Save image exports the floppy, including changes written with F5. |
| Freedoom with FastDoom | The SHA-256 checked VGA release starts under FreeDOS 1.4 and reads the Phase 1 WAD. The 4 and 8 MiB probes reached texture initialization. The 4 MiB QEMU comparison also reached this screen while continuing ATA reads. Keep the game staged until startup, Controller input and prebuilt component notices are verified. |
| ACE KIM | Run the separately checksum-pinned MIT BIOS 1.8 and KC Monitor 1.1 from Machines → KIM-1. The removable Controller widget uses the ACE 65C02 keypad and LCD model. Press Esc to open the monitor and Ins to edit the displayed byte. Firmware and RAM belong to the current session. |
| KIM-1 expansion demos | KIM-4 RAM Check and K-1008 Checkerboard run their checksum-pinned MIT paper tapes from Machines on a KIM-1 circuit at 1 MHz. The RAM check configures all three modules and writes $5A at $0300. The video preset adds a removable 320 × 200 Controller widget. The programmable memory card verifies writes at $0400 and $FFF9. The SPI SD and Corsham entries each read the first 16 bytes of block 1 through their own interface and copy them to $0310–$031F. The tapes open in Code. Expansion hardware and mounted images belong to the current session. |
| CP/M-65 | Machines offers SPI SD, Corsham DSK and K-1013 under KIM-1. All three drives boot directly from matching BSD-2-Clause Media Lab archives containing the boot loader, system files and HELLO.ASM. Each drive also accepts its original upstream ZIP as a local override. The app verifies a SHA-256 pin and expected lengths before opening either archive. The bundled ROM now exposes the serial bit-delay entries used by the guest. Controller hosts the terminal and full-screen control. Each drive boots, runs `DIR` and returns to `A>`. |
| Tiny BASIC for KIM-1 | Machines → KIM-1 downloads the pinned GPL binary and opens the BASIC serial prompt in Controller. The plain monitor build supports immediate expressions and numbered programs with LIST, RUN and numeric INPUT. Media Lab hosts the binary and corresponding source. [Build and emulator proof](https://github.com/CrispStrobe/brickwright-media-lab/blob/cceb7b34277a7d189129321f930a70baf2d9f951/projects/kim1-tiny-basic/README.md) |
| KIM-1 programmable memory card | The expansion lesson models the address map. The physical Pico card firmware remains a separate hardware target. |
| Corsham xKIM | In Machines → KIM-1, select the locally built 8 KiB ROM and optional 8.3 files or a FAT12/16/32 image. The bundled monitor starts xKIM on the expanded KIM-1. In Controller, `D` lists the mounted files and `T` reads one through the Corsham port. Use `S` to save Intel HEX, `L` to reload it and Export files to download the session as a ZIP. Images import compatible root files into the session. ZIP export preserves guest edits and Save image downloads a boot-sector-preserving copy of the mounted FAT image. The Corsham RTC starts from UTC. In Controller, `C` reads it. The protocol also supports setting the session clock. The Corsham timer can pulse the KIM-1 IRQ or NMI through optional TIMER_OUT wiring. A Media Lab guest checks the protocol and interrupt delivery. |
| Bad Apple and tron-0xf | The 6502 demo needs a verified player image, SD card and framebuffer. The Spectrum game requires a compatible ROM with reviewed redistribution rights as well as the tape. |

Imported 80386 manifests can boot a floppy and mount a separate FAT16 hard disk with its own geometry. The live regression in `scripts/verify-i80386-data-disk.mjs` boots FreeDOS through Machines and reads a marker placed after 28 MiB on C: in Controller.

For remaining candidates, review the exact source and every included dependency before assigning a library licence. Prioritize MIT, Apache-2.0, BSD and CC0 projects. GPL and LGPL media can be offered as separate downloads under their licence terms. Continue beyond the ledger by CPU, with a boot or interpreter acceptance test and at least one meaningful user action for each entry.
