# Media lab in Machines

Media Lab main has 57 `brickwright-media.json` catalog files at `0039e231063a1cb922e45253dff2bff9701b3d91`. This count includes upstream manifests that still need a Brickwright launch path. Each entry needs an exact artifact or a reproducible build, a reviewed redistribution licence, a compatible machine and a guest-output check through its ordinary UI. A program can appear under its host CPU without being presented as a bootable operating system. The library fetches reviewed media on demand. ROMs with unclear redistribution terms stay out of its downloadable entries.

[Media-lab projects at the reviewed revision](https://github.com/CrispStrobe/brickwright-media-lab/tree/0039e231063a1cb922e45253dff2bff9701b3d91/projects) · [Candidate ledger at that revision](https://github.com/CrispStrobe/brickwright-media-lab/blob/0039e231063a1cb922e45253dff2bff9701b3d91/docs/CANDIDATES.md)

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

The [FreeDOS candidate review](https://github.com/CrispStrobe/brickwright-media-lab/blob/0039e231063a1cb922e45253dff2bff9701b3d91/docs/CANDIDATES.md#freedos-catalog-additions) adds assemblers and editors, graphics and animation tools, DOS games, browser and networking programs, and audio tools. The review includes updated component-level license references. uHex, AMB Reader, TinyASM, lDebug, offline MicroWeb, WDe, gifsicle, ImgEdit, TPASM, DOjS, SQLite and GrafX2 are integrated from this section. The remaining candidates still need the individual artifact and runtime checks listed there.

| Manifest | Machines handoff or work remaining |
| --- | --- |
| CHIP-8 Pulse Panel | Media Lab packages the MIT-licensed source, original ROM and offline Octo player. Media Lab also publishes the C-Octo WebAssembly runtime with its dependency notices. The verifiers check the 64 × 32 framebuffer, keypad, XOR, timers and reset. The Brickwright Controller integration is under review in [#2204](https://github.com/CrispStrobe/brickwright/pull/2204). [Manifest and proof](https://github.com/CrispStrobe/brickwright-media-lab/tree/0039e231063a1cb922e45253dff2bff9701b3d91/projects/chip8-octo) |
| PDP-11 UNIX V7 | Code can download the hash-pinned RL02 kit after the user accepts the Caldera Ancient UNIX terms. Code runs supported ACK programs on a fresh copy. The pinned guest disk passed the C, Pascal, Modula-2 and BASIC checks at both optimization levels. **Machines → PDP-11 → UNIX V7 command console** runs shell lines in Controller and preserves writes on the session's RL02 disk. Save image exports that disk. Open RL02 disk reopens it offline. Each line boots a fresh shell on the current disk, so combine cd with the command that needs it. This product includes software developed or owned by Caldera International, Inc. [Kit manifest and notices](https://github.com/CrispStrobe/brickwright-media-lab/tree/0039e231063a1cb922e45253dff2bff9701b3d91/projects/pdp11-unix-v7) |
| ACK | Three DOS programs under 8086. Pascal and Modula-2 print primes. C prints factorials. The media-lab copy of the BSD-3-Clause licence is linked per entry, and each COM has its own SHA-256. The ACK cross-compiler runs on the build host. The current Media Lab plan also records reproducible CP/M and DOS language qualification, including BASIC FOR-loop fixtures. [ACK plan](https://github.com/CrispStrobe/brickwright-media-lab/blob/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/ack/PLAN.md) |
| Cowgol BBC Tube | The pinned DFS disk and all eight members passed archive verification. The supplier’s replay compiled Mandelbrot in three guest stages, assembled it with host tools and matched 2,440 output bytes. A Brickwright BBC Tube runtime, guest-native assembly and boot qualification remain open. [Disk, receipt and notices](https://github.com/CrispStrobe/brickwright-media-lab/tree/0039e231063a1cb922e45253dff2bff9701b3d91/projects/cowgol-bbc-tube) |
| fe, zForth, partcl and uBASIC for DOS | Existing named entries under 8086. |
| Relay Room (DOS) | Machines → 8086 downloads the XT boot floppy, the original checksum-pinned Frotz 2.55 ZIP from the Interactive Fiction Archive and the Brickwright story from Media Lab. Local overrides remain available under ⓘ. Solve the relay puzzle in Controller and use the guest's SAVE and RESTORE commands. [Story source and DOS verification](https://github.com/CrispStrobe/brickwright-media-lab/tree/590a17a09bc9f6878952d1a3f66e1494914858e7/projects/punyinform-zmachine) |
| Sopwith Author’s Edition (DOS) | Machines → 8086 downloads the 1.2 MiB boot floppy from Media Lab and the checksum-pinned DOS ZIP from the upstream release tree. Controller hosts the CGA screen and keyboard. Local files remain available under ⓘ. |
| ELKS | Machines → 8086 includes the original ELKS shell and an ELKS BASIC lesson. The latter opens a numbered listing in BAS, runs it on the pinned ELKS floppy, and accepts input in Controller. Save image exports the running floppy. Open saved floppy restores its listing and files. |
| zForth for CP/M and CP/M-80 software | Existing Z80 entries. CP/M Sieve has an editable C route. |
| Z80 ACIA Echo | **Run** starts the virtual Z80. **Run on circuit** opens the Z80 serial breadboard and uses its extracted MC6850 at ports $80 and $81. Both run the same bundled 28-byte ROM. Send two lines in Controller to check the echo. |
| BBC BASIC for Z80 | The serial and VDP lessons boot CP/M 2.2. The headless Media Lab proof displayed BASIC arithmetic on the TMS9918A, then saved an edited program, booted the exported disk and verified LIST and RUN. The Controller download and reopen workflow is under review in [#2291](https://github.com/CrispStrobe/brickwright/pull/2291). [VDP and disk proof](https://github.com/CrispStrobe/brickwright-media-lab/blob/0039e231063a1cb922e45253dff2bff9701b3d91/projects/bbc-basic-z80/proof-vdp.mjs) |
| Microsoft BASIC for 6502 | One 6502 lesson offers Run and Run on circuit. Both launch the same SHA-256-checked Microsoft BASIC V1.1 ROM. The circuit action opens the Ben Eater breadboard and extracts its bus and 65C51 ACIA. Both routes accept commands in Controller. |
| Tali Forth 2 with framebuffer | The Machines entry runs the same pinned framebuffer ROM on the virtual 65C02 and the Ben Eater circuit. The circuit route keeps its extracted VIA and ACIA and observes writes to the framebuffer in shared RAM. Switch between ACIA and Screen in Controller to define words and inspect all 2,048 pixels. |
| Tali Forth recovery worksheet | Choose **Run recovery worksheet** in Machines to boot the functional 65C02 and execute the pinned public-domain script over its paced ACIA. Controller opens the terminal for the guest replies, including two expected diagnostics, dictionary rollback and the retained definition returning `42`. **Edit worksheet in Code** opens the same Forth source. Run and the green flag boot a fresh functional guest with the current source, including expected replies. **Run worksheet on circuit** sends the pinned exercise through the extracted breadboard ACIA. **Run on circuit** opens the same breadboard for manual input. |
| 6502 Animation Lab | The 6502 Machines entry runs the same MIT ROM on the functional machine and the Ben Eater breadboard. Controller shows each complete 100 × 64 frame when the guest publishes it at $0200. Source editing and rebuilding are part of the Media Lab CLI lesson. |
| Steamboat Willie | Machines offers Original and Extra BW under 6502. Both functional catalog launches passed the headless check with their pinned ROM and SD images and produced changing 100 × 64 frames for Controller. Rendered Controller playback remains to qualify. [Published media and source](https://github.com/CrispStrobe/brickwright-media-lab/tree/acad5702f8fe1234807caedf4e784ad5762138d0/projects/steamboat-willie) |
| Linux on RISC-V | Existing Linux lesson and cold-boot option. |
| xv6 x86 | Machines → 80386 boots two pinned ATA disks and opens COM1 in Controller. Run `bwlesson` to see the child process send 42 over a pipe. **Save filesystem** preserves files written in the guest. The same Machines entry reopens the saved filesystem while fetching the reviewed boot disk. [Publisher and lesson files](https://github.com/CrispStrobe/brickwright-media-lab/tree/fd2dc10a49d357673c615bc491a5b9ba212d9a7c/projects/xv6-x86) |
| Pico Logo on RP2040 | Machines offers Hello and the interactive Parcel puzzle. The two compiled UART applications download from an immutable Media Lab commit with pinned checksums. Controller shows their output and takes Parcel choices. The guest binaries also import directly through their manifests. An editable Logo Code profile and Pico 2 execution remain open. [Firmware and runtime notices](https://github.com/CrispStrobe/brickwright-media-lab/tree/fa14267f8edbcad94b30d14cbf3aed9907ccebc4/projects/pico-logo-rp2040) |
| PicoBB | Existing RP2040 entry using the reviewed filesystem-enabled revision. |
| PiccoloBASIC and Stefan’s BASIC | Machines offers both UART firmware images under RP2040. The active firmware selects BAS syntax and Controller handles console input. The Media Lab recipes document the UART builds and their filesystem dependencies. [PiccoloBASIC](https://github.com/CrispStrobe/brickwright-media-lab/tree/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/piccolobasic-rp2040) · [Stefan’s BASIC](https://github.com/CrispStrobe/brickwright-media-lab/tree/32bd673b1e46fd767cd54f44fc70f0cdb142ce23/projects/stefan-basic-rp2040) |
| TOPBENCH and Native 386 Sieve | Both run from the 80386 Machines group. Sieve loads the MIT raw binary in 32-bit protected mode and validates its AT UART output and guest halt. |
| Whetstone | The existing benchmark panel retains the separately reviewed Painter Engineering permission and runtime notices. No new Machines entry was added under that grant. |
| F83 and VolksForth | These interactive Forth-83 interpreters run under 8086 in Machines. Fetch the exact upstream COM files by commit and verify their SHA-256 at launch. Controller accepts interactive word definitions and execution. F83 is public domain and VolksForth is BSD-2-Clause. |
| DeSmet C on ELKS | In Machines → 8086, desktop Run downloads the two pinned ELKS 0.9.2 publisher images and builds the work floppy locally. In the browser, select both original release images in the info panel. Either route can reopen a prepared or saved work floppy. Run opens the source in C, compiles inside ELKS and shows the result in Controller. Save image preserves the source and guest files. [Media Lab proof and provenance](https://github.com/CrispStrobe/brickwright-media-lab/tree/main/projects/elks-desmet-c) |
| Small-C | Runs under 8086 in Machines. The compiler, assembler and linker share a DOS filesystem during each build. The C tab opens the editable sample. Controller runs the resulting executable and shows its output. The machine fetches checksum-pinned tools and links to the upstream public-domain notice. |
| MINIX 2.0.4 | Runs under 80386 in Machines with a checksum-pinned floppy and the bundled free AT BIOS. Boot with `=` in Controller and log in as `root`. The GUI regression exercises the keyboard, full screen and a root-directory listing from the shell. [Floppy and licence](https://github.com/CrispStrobe/brickwright-media-lab/pull/45) |
| MINIX 2.0.4 · native C | Machines → 80386 boots the reviewed hard disk with the native compiler, headers and linker. Desktop Run downloads the publisher gzip. In a browser, choose that gzip or the prepared `minix204.img` on the row. The desktop puts the same local override behind ⓘ. Log in as `root` in Controller and run `cc` in the guest. The app supplies the disk geometry. The headless `reopened` path shut down MINIX with `shutdown -h now`, booted a fresh machine from the ATA snapshot, and recovered the source and executable. Rebuilding an edited program on the reopened disk and Controller export remain open. [Publisher disk and C exercise](https://github.com/CrispStrobe/brickwright-media-lab/tree/0039e231063a1cb922e45253dff2bff9701b3d91/projects/minix-2.0-native-cc) |
| ZX Spectrum 48K and 128K Code integration | Machines ROM, tape and snapshot sessions keep the Spectrum identity in Code. The quick picker uses the selected machine and editor profile. The twelve assembly and twelve C examples compile to standalone ROMs and have framebuffer or keyboard checks on both models. Sinclair BASIC source requires a corresponding interpreter route. |
| MikeOS 4.7 | Machines → 80386 boots a pinned 1.44 MB Media Lab floppy with the bundled AT BIOS and VGA. The publisher’s verified ZIP and raw floppy remain available as local overrides. In Controller, choose Cancel for the CLI. SIZE checks a disk file and LINES opens the 320 × 200 VGA demo. Esc reboots MikeOS. COPY and Save image preserve files written on the guest floppy. Reopen that disk from the same Machines entry. [Release provenance and browser check](https://github.com/CrispStrobe/brickwright-media-lab/blob/5537d067efcce3f188a9b2764c4862cff7e93e66/projects/mikeos-at/README.md) |
| MikeOS BASIC | Machines → 80386 downloads the same reviewed MikeOS floppy, opens the tile calculator in BAS and runs it in Controller. Code and the green flag write the current ASCII source to AUTORUN.BAS on a fresh copy of the selected MikeOS floppy. Answer INPUT in Controller. Save image preserves the source on the exported floppy. Reopening the disk in the MikeOS BASIC entry restores AUTORUN.BAS in BAS and runs it against that disk. [Sample and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/5537d067efcce3f188a9b2764c4862cff7e93e66/projects/mikeos-at/README.md#basic-from-code) |
| MINIX 1.7.5 | Machines → 8086 boots the publisher floppy. At the boot monitor, set `rootdev=fd0`, then boot and log in as `root`. The CLI verifies a synced file after reopening the saved floppy. |
| Multitasking MS-DOS | The MIT beta recipe reaches its banner and then faults before a prompt. Build the mainstream version and verify the interactive shell before admitting it. |
| ALICE Pascal | In Machines → 80386, click Run. Brickwright verifies the downloaded FreeDOS boot image, adds the checksum-pinned ALICE files to a session copy and opens the demo in Controller. F1 runs the demo. Save image in Controller downloads the current floppy. Reopen it from Machines → 80386 → FreeDOS VGA. The startup script preserves the saved workspace. |
| OpenGEM 7 RC3 | In Machines → 80386, click Run to download the pinned FreeDOS boot image. Controller displays the 640 × 480 desktop and routes the pointer through the PS/2 driver. Save image keeps the guest floppy. Optional applications and alternate video drivers remain open. |
| Sopwith Author’s Edition | Machines → 8086 starts the original novice flight from the local `swauth.zip` and the official 1.2 MB FreeDOS boot media. The archive includes a Microsoft runtime, so the executable comes from the user’s copy. Controller renders 320 × 200 CGA. Live checks cover throttle, climb and full screen. Serial multiplayer remains open. |
| Berkeley Logo 3.6 | Machines → 8086 opens editable Logo in Code and a 640 × 200 CGA turtle display in Controller. Run Logo and the green flag run the current source with the original FreeDOS guest interpreter. The Controller exports `SQUARE.LGO` and the floppy. Code opens `.lg` or `.lgo` and saves `.lgo`. [Exercise and publisher archive](https://github.com/CrispStrobe/brickwright-media-lab/blob/75e1bcd9029e9bfa7d73b415ffd0f7fcf17be424/projects/berkeley-logo-dos/README.md) |
| Berkeley Logo 5.3 | Machines → 80386 boots the extended-memory release in Controller with a 320 × 200 VGA display. Choose the original `blogo.exe` archive. The app builds a FreeDOS floppy with the SHA-256-verified interpreter, extender and messages. The extender stays in the user-supplied archive. Use the Controller keyboard and export the floppy to keep guest-written programs. Code integration for the AT release and the full procedure/help library remain open. [Publisher archive and documentation](https://people.eecs.berkeley.edu/~bh/logo.html) |
| SvarDOS 20250427 | Machines → 80386 opens the publisher ZIP, its original floppy, or a floppy exported from Controller with Save image. Press Esc at the language menu to enter the recovery shell and try VER or DIR INSTALL.COM. Select the saved floppy under the same entry to reopen guest files. [Media and installation notes](https://github.com/CrispStrobe/brickwright-media-lab/tree/main/projects/svardos) |
| EDR-DOS 20260309 | The XT and AT Machines entries can start the publisher's verified floppy directly on the web. Media Lab hosts the unchanged release ZIP and both upstream source archives. Desktop keeps the publisher downloader. Under ⓘ, choose the original ZIP, original floppy or a 1.44 MiB floppy exported with Save image in Controller. The saved floppy must retain the release boot sector. |
| PDOS/86 | Both entries verify the publisher’s 360 KiB `flop360.img` before boot. Machines → 8086 uses PC/XT and CGA for `DIR` and `TYPE`. Allow about three minutes for PCOMM. Machines → 80386 → PDOS/86 (AT with RTC) supplies the clock needed to create files and renders the VGA console in Controller. `COPY` and `TYPE` verify the new file on AT. On both models, `VER` prints the reported DOS version and then fails to return to the prompt within 31 guest seconds. Use `DIR` and `TYPE` to check the session. |
| uHex 1.0.4a | Desktop Machines downloads the original uHex ZIP from the FreeDOS publisher and the pinned boot floppy from Media Lab. It uses 720 KiB on XT and 1.2 MiB on AT. In a browser, select the original uHex ZIP and download the boot floppy or supply it locally. In Controller, change a byte, save with Alt+S and press Esc to flush the write. Save image exports the floppy. Reboot the download with Boot a local 8086 floppy on XT or FreeDOS VGA on AT. [Package and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/fbf55ce/projects/uhex/README.md) |
| AMB Reader (DOS) | Desktop Machines → 8086 downloads the pinned FreeDOS XT floppy and original AMB Reader ZIP. On the web, choose the original reader ZIP. An optional local .amb book works on either route. In Controller, use Tab and Enter to open a link and Esc to return to the index. The starter manual sources build with the pinned host AMBPACK release. [Manual, package and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/d30ca5aea3cd46b58e528c6bf731896cf5d8f8d2/projects/amb-reader/README.md) |
| TinyASM (DOS) | Desktop Machines → 8086 downloads the pinned FreeDOS XT floppy and original TinyASM 2020-11-27a ZIP. On the web, choose the original TinyASM ZIP. The sample or optional ASCII ASM file opens in Code. Assemble & Run and the green flag boot a fresh copy of the selected floppy and run TinyASM. Controller shows build errors or program output. Save image preserves the source, listing and COM for a reboot. [Sample and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/07f5782/projects/tinyasm-xt/README.md) |
| GW-BASIC (FreeDOS XT) | Machines → 8086 downloads a checksum-pinned 720 KiB Media Lab floppy and opens its numbered source in BAS with the interactive PC/XT console in Controller. The original program prints 91. Changing line 20 in BAS and running again prints 140 and writes the value to FAT12. Code can also select the GW-BASIC profile for an independent listing. The interpreter is the pinned MIT rebuild of the 1983 source. [Image, source and verification](https://github.com/CrispStrobe/brickwright-media-lab/tree/c5175dad632c609d22c03b7031f52bb5d8b41e1d/projects/gwbasic-dos) |
| lDebug r10 (DOS) | Machines → 80386 mounts the original lDebug r10 ZIP and FreeDOS 1.4 1.2 MB boot floppy. In Controller, use G 103 for the CMP breakpoint, T to step to JNZ and R AX 2B to change the outcome on the next run. Q returns to DOS. The original TinyASM exercise and release checksums are in [Media Lab](https://github.com/CrispStrobe/brickwright-media-lab/blob/0de786b/projects/ldebug-r10/README.md). |
| MicroWeb 2.1 (offline) | Desktop Machines → 8086 downloads the pinned 1.2 MiB boot floppy from Media Lab and the original MicroWeb ZIP from the publisher. On the web, choose the original MicroWeb ZIP. Brickwright builds the CGA data pack from FUNSCII and renders two local HTML pages and a GIF in Controller. Import an optional ASCII start page. Keyboard navigation and output are verified at 640 × 200. The packet-driver and HTTP path remains open. [Source, assets and verification](https://github.com/CrispStrobe/brickwright-media-lab/blob/d848edd/projects/microweb-offline/README.md) |
| WDe 1.1 (FAT12) | Machines → 80386 boots the official FreeDOS 1.4 1.2 MB media with the pinned GPL-2.0-only WDe archive and an original 64 KiB FAT12 volume. Controller renders all 50 guest text rows. Chromium followed a root directory entry, edited a byte, exported the floppy, and reopened the edited file after booting the export. [Exercise and source](https://github.com/CrispStrobe/brickwright-media-lab/blob/8905aa6/projects/wde-fat12/README.md) |
| gifsicle 1.92a (DOS) | Machines → 80386 builds a looping animation from two original frames with distinct delays. Run downloads the FreeDOS boot image, gifsicle and CWSDPMI. Controller exports the generated GIF inside the writable floppy. The independent QEMU control and Brickwright’s FreeDOS VGA path both produced the expected 24 × 16 frames at 80 ms and 240 ms. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/a7580d4f10d59417cfad24d08e0610ce77586cde/projects/gifsicle-dos/README.md) |
| ImgEdit (DOS) | Machines → 80386 downloads the pinned original ImgEdit ZIP, FreeDOS floppy and CuteMouse ZIP when downloads are enabled. Local overrides remain available. Controller displays the 320 × 200 VGA guest. The original 24 × 24 indexed BMP uses the guest palette. Chromium painted one pixel, saved and decoded the result, then booted the exported floppy and verified the edit in ImgEdit’s preview. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/ef12ce2/projects/imgedit-dos/README.md) |
| GrafX2 2.2 (DOS) | Machines → 80386 → Run downloads the pinned media and opens the original DOS editor in 320 × 200 VGA with a starter BMP and PS/2 mouse. Select a color, paint, then right-click the guest disk icon and confirm to save. Controller exports the saved BMP, and the Machines entry takes it as optional input. The FreeDOS VGA profile supplies the refresh signal required by the bundled BIOS delay routine. The DOS port’s keyboard save shortcut and Lua remain unqualified. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/ec97b606560bc8739ce209a3bacd42d79c9cf169/projects/grafx2-dos/README.md) |
| TPASM 1.12 (DOS) | Machines → 80386 → Run downloads the pinned FreeDOS, TPASM and runtime media and opens editable 6502 ASM. The 386 runs the original assembler with software floating point. Controller downloads the generated Intel HEX. Chromium edited the sample and matched the downloaded file to the floppy. Importing that file into the KIM-1 stored $2B at $0010. The pinned assembler mishandles some plain 6502 memory operands. [Exercise, package pins and limits](https://github.com/CrispStrobe/brickwright-media-lab/blob/ee57513/projects/tpasm-dos/README.md) |
| DOjS 1.14.0 (DOS) | Machines → 80386 → Run downloads the pinned guest media, opens original JavaScript in Code and runs it inside FreeDOS. Controller renders the VGA 320 × 240 Mode X framebuffer. Space moves the square and writes FRAME.BMP. Chromium checked the edited source, full-screen input, guest exit and byte-for-byte BMP export from the floppy. [Exercise, package pins and scope](https://github.com/CrispStrobe/brickwright-media-lab/blob/aa5f820e20a58766eaafa17ee0207c4cd2e32e7e/projects/dojs-dos/README.md) |
| SQLite 3.46.1r1 (DOS) | Machines → 80386 opens the SQL worksheet in Code and the SQLite shell in Controller. Run SQL and the green flag run the edited worksheet from a fresh copy of the starter or chosen LAB.DB. Chromium verified the edited total of 61, the saved QUERY.SQL, the verified database import, and the green flag on the restored database. Code opens and saves standalone .sql files. The DOS port uses a single process and a memory journal. [Exercise and package pins](https://github.com/CrispStrobe/brickwright-media-lab/blob/b52c7c28f64cb78a88c83b3cd17d660f138eb516/projects/sqlite-dos/README.md) |
| Zmiy 0.85.2 | Desktop Machines → 8086 downloads the pinned 720 KiB boot floppy and the FreeDOS 1.4 Zmiy package. Its executable and notices match the author ZIP. On the web, choose either ZIP. The SHA-256 checked session boots a PC/XT with CGA. Controller takes XT keyboard input for steering, pause, resume and exit. |
| Sudoku86 1.0.3 | Desktop Machines → 80386 downloads the pinned FreeDOS floppy, the FreeDOS Sudoku86 package with the original game files, and CuteMouse. On the web, choose either the original or FreeDOS Sudoku86 ZIP. Local floppy, game ZIP and CuteMouse overrides allow restricted builds to run the guest without downloads. The 16-bit game uses the AT profile for PS/2 mouse input. Controller shows the native 320 × 200 VGA puzzle. Save image exports the floppy, including changes written with F5. |
| Floppy Bird | Machines → 80386 downloads the original 1.44 MB floppy from the publisher’s pinned commit. The entry also accepts the exact floppy as a local override. Click the Controller screen and press Space to start. The pinned AT emulator renders the 320 × 200 title and gameplay and accepts keyboard input. [Publisher and license](https://github.com/icebreaker/floppybird/tree/5c8f3d1fd6e5d8243240d49428bfad36ba95b909) |
| Freedoom with FastDoom | The SHA-256 checked VGA release starts under FreeDOS 1.4 and reads the Phase 1 WAD. The 4 and 8 MiB probes reached texture initialization. The 4 MiB QEMU comparison also reached this screen while continuing ATA reads. Keep the game staged until startup, Controller input and prebuilt component notices are verified. |
| ACE KIM | Run the separately checksum-pinned MIT BIOS 1.8 and KC Monitor 1.1 from Machines → KIM-1. The removable Controller widget uses the ACE 65C02 keypad and LCD model. Press Esc to open the monitor and Ins to edit the displayed byte. Firmware and RAM belong to the current session. |
| KIM-1 expansion demos | KIM-4 RAM Check and K-1008 Checkerboard run their checksum-pinned MIT paper tapes from Machines on a KIM-1 circuit at 1 MHz. The RAM check configures all three modules and writes $5A at $0300. The video preset adds a removable 320 × 200 Controller widget. The programmable memory card verifies writes at $0400 and $FFF9. The SPI SD and Corsham entries each read the first 16 bytes of block 1 through their own interface and copy them to $0310–$031F. The tapes open in Code. Expansion hardware and mounted images belong to the current session. |
| CP/M-65 | Machines offers SPI SD, Corsham DSK and K-1013 under KIM-1. All three drives boot directly from matching BSD-2-Clause Media Lab archives containing the boot loader, system files and HELLO.ASM. Each drive also accepts its original upstream ZIP as a local override. The app verifies a SHA-256 pin and expected lengths before opening either archive. The bundled ROM now exposes the serial bit-delay entries used by the guest. Controller hosts the terminal and full-screen control. After a command returns to `A>`, Save image exports the current raw disk. Open the CP/M-65 info control to load it on the same drive and keep guest changes across sessions. |
| Tiny BASIC for KIM-1 | Machines → KIM-1 downloads the pinned GPL binary and opens the BASIC serial prompt in Controller. The plain monitor build supports immediate expressions and numbered programs with LIST, RUN and numeric INPUT. **Run Total example** loads the checksum-pinned Media Lab listing, verifies it with LIST, and prints `TOTAL42`. Edit line 10 in Controller and run it again. **Edit Total in Code** opens the same listing in BAS. Run or the green flag starts a new KIM-1 guest with your edits. Answer INPUT in Controller. Media Lab hosts the binary and corresponding source. [Build and emulator proof](https://github.com/CrispStrobe/brickwright-media-lab/blob/cceb7b34277a7d189129321f930a70baf2d9f951/projects/kim1-tiny-basic/README.md) |
| KIM-1 programmable memory card | The expansion lesson models the address map. The physical Pico card firmware remains a separate hardware target. |
| Corsham xKIM | In Machines → KIM-1, select the locally built 8 KiB ROM and optional 8.3 files or a FAT12/16/32 image. The bundled monitor starts xKIM on the expanded KIM-1. In Controller, `D` lists the mounted files and `T` reads one through the Corsham port. Use `S` to save Intel HEX, `L` to reload it and Export files to download the session as a ZIP. Images import compatible root files into the session. ZIP export preserves guest edits and Save image downloads a boot-sector-preserving copy of the mounted FAT image. The Corsham RTC starts from UTC. In Controller, `C` reads it. The protocol also supports setting the session clock. The Corsham timer can pulse the KIM-1 IRQ or NMI through optional TIMER_OUT wiring. A Media Lab guest checks the protocol and interrupt delivery. |
| Bad Apple and tron-0xf | The 6502 demo needs a verified player image, SD card and framebuffer. The Spectrum game requires a compatible ROM with reviewed redistribution rights as well as the tape. |

Imported 80386 manifests can boot a floppy and mount a separate FAT16 hard disk with its own geometry. The live regression in `scripts/verify-i80386-data-disk.mjs` boots FreeDOS through Machines and reads a marker placed after 28 MiB on C: in Controller.

The Media Lab CLI update reports the x86 benchmark archive checks and each nested benchmark separately. Local runs on the pinned 386 verified Native Sieve’s UART output and halt, all six TOPBENCH numeric results, and Whetstone’s software floating-point validation. The older 8086 Whetstone build is still unqualified. [Media Lab #137](https://github.com/CrispStrobe/brickwright-media-lab/pull/137)

Brickwright’s [browser-free qualification commands](MACHINE-ROUTE-QUALIFICATION.md)
expose 75 route IDs across seven scripts with a shared JSON format. On the
current board pin, all 37 routes available in the default DOS sweep passed.
Berkeley Logo 5.3 passed separately with the checksum-verified
publisher archive supplied as a local file.

For remaining candidates, review the exact source and every included dependency before assigning a library licence. Prioritize MIT, Apache-2.0, BSD and CC0 projects. GPL and LGPL media can be offered as separate downloads under their licence terms. Continue beyond the ledger by CPU, with a boot or interpreter acceptance test and at least one meaningful user action for each entry.


## Compiler and media intake — 4 December 2026

- MikeOS disk input and cold reopen are verified in the Media Lab CLI. The
  verifier can emit JSON and identifies skipped checks explicitly. [MikeOS verification](https://github.com/CrispStrobe/brickwright-media-lab/pull/132) [JSON verifier](https://github.com/CrispStrobe/brickwright-media-lab/pull/133)
- The Cowgol BBC Tube candidate fetches the supplier's compiler disk and
  verifies each archive member. The native Tube and bw-board candidate both
  reproduced the 2,440-byte Mandelbrot result. An installed Brickwright
  launch route remains open. [Media Lab package](https://github.com/CrispStrobe/brickwright-media-lab/pull/134) [Cowgol BBC core integration](https://github.com/CrispStrobe/cowgol/pull/103)
- Brickwright's compiler intake adds offline Cowgol EM22 to the CP/M routes,
  includes its 8086 signed division fix, and updates the ACK compiler package
  to support mixed C and EM modules. [Brickwright PR #2281](https://github.com/CrispStrobe/brickwright/pull/2281)
- CrispBASIC's current standalone SDLIDE passed 48 local package and process
  checks. Four Linux process cases skipped on macOS. All 11 compiler files
  still match Brickwright's locked hashes. Compose the downstream pin with
  the active Code and gallery candidate before qualifying the app. [CrispBASIC source](https://github.com/CrispStrobe/crispbasic/commit/80d53fa36c5c9874c63b3a5dd7f9f99eb8e5f9cd) [Brickwright PR #2220](https://github.com/CrispStrobe/brickwright/pull/2220)

## Language and media expansion — 5 December 2026

- Cowgol's native CLI builds STC89C52RC firmware through ACK. ACK Pascal adds
  offline authoring on STC89C52RC and STC15W408AS, with 12 gallery examples
  per board. Browser qualification and physical-board execution are separate.
- CrispBASIC compiles for expanded NMOS KIM-1 and produces Intel HEX accepted
  by the existing program loader. Its compiled output was verified through
  the monitor TTY. Pending upstream qualification and downstream pin intake.
  [CrispBASIC #88](https://github.com/CrispStrobe/crispbasic/pull/88)
- The Cowgol BBC Tube disk archive and BBC BASIC CP/M disk round-trip are on
  Media Lab main. The BBC BASIC proof saves a program in the original guest
  and reloads it from the exported disk in a fresh CLI process. Controller
  still needs a validated CP/M disk import and snapshot path.
  [BBC Tube archive](https://github.com/CrispStrobe/brickwright-media-lab/pull/134) [CP/M disk round-trip](https://github.com/CrispStrobe/brickwright-media-lab/pull/135)

## CP/M drive A in Controller

The BBC BASIC and TMS9918A session offers **Save image** and **Open disk**
with the CP/M disk adapter. Save the program in the guest before exporting
`cpm-drive-a.img`. Open disk validates the 256,256-byte image and its
CCP/BDOS system tracks before restarting the same machine at `A>`. Use
`BBCBASIC` and `LOAD` to continue the program. The serial-only CP/M lesson
keeps its existing launch path. [Engine API and proof](https://github.com/CrispStrobe/bw-board/pull/836)

With the CP/M disk adapter pinned, run
`BW_VERIFY_CPM_DRIVE=1 node scripts/verify-machine-library-launch.mjs <app-url>`
to check the download, rejection of a mismatched disk while BASIC remains
responsive, and reopening the download through the Controller file picker.

## xKIM removable media

xKIM checks the file size and contents of the selected ROM, FAT image and
loose files before attaching them to the session. A cancelled read cannot
replace the active machine. ZIP export captures the current guest filenames
and bytes together, and checks the same 8.3 names and file limits as import.
FAT reads reject overlapping file and directory allocations and ambiguous
short names. DOS guest tools can read FAT subdirectories using either case.

Run `node scripts/verify-kim1-xkim-media.mjs /path/to/xKIM.bin` with the
locally built ROM to exercise the KIM monitor and Corsham disk through the
Controller terminal code. The check lists and reads the mounted image, saves
Intel HEX inside the guest, verifies both exports, and loads the saved program
from the updated image in a fresh guest.

## CP/M-65 local media

SPI SD, Corsham DSK and K-1013 accept the matching Media Lab Pascal-M ZIP
offline. Local compact repacks are checked against the pinned tape and disk
contents. Saved raw disks must match the selected drive's geometry and boot
track. Cancellation during file read, checksum verification or ZIP expansion
stops the load before the guest starts.

Run the guest check with the pinned Media Lab Pascal ZIP for the chosen drive.

```sh
node scripts/verify-kim1-pascal-source.mjs /path/to/corsham-pascal.zip --drive sdshield
```

The check compares hosted, local and repacked archives, runs the Machines
sample, compiles edited Code, checks failures and reopens the exported disk
in a fresh guest.
