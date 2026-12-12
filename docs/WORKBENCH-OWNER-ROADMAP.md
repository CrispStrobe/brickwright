# Brickwright workbench requests

This is the durable backlog for the retro machines, circuit examples, and workbench UI. Keep each item here when work moves between agents, repositories, or builds. Mark an item verified with the commit and the exact test or observed workflow. A working boot, a rendered widget, and a passing program each provide different evidence.

## Current priorities

1. Make the machine paths predictable. Run current Code from the green flag, keep guest input and output in Controller, and keep debugger inspection independent of the selected right-pane view.
2. Organize Machines by CPU or device. Place 8086 ELKS, DOS programs, and video and input presets together. Place TOPBENCH and 386 boot media together under 80386. Apply the same ordering to saved images, lessons, downloads, and compatible circuit examples. Preserve search and the single-machine filter.
3. Fix PicoBB LittleFS and its console. Check mounting an initialized filesystem and actually saving, loading, and executing a BASIC program. Test raw terminal control sequences, keyboard input, and fullscreen with the real guest.
4. Keep filling the functional circuit coverage gap. Use the CLI and report startup and lesson behavior independently.
5. Unify editor overflow menus around the Robots design after the machine work. Include CAD and FPGA capabilities in the local test build.

## Repositories, releases, and desktop builds

| ID | Request and acceptance |
| --- | --- |
| REL-01 | Locate Brickwright, bw-board, bw-parts, bw-circuit-ui, sb3-creator, media-lab, firmware-private, and the clean-room records. Work from current remotes in isolated worktrees. Leave other sessions' worktrees alone. |
| REL-02 | Preserve the Brickwright and Brickwright Legacy rename, repository links, and references in Markdown and workflows. Verify the Vercel assignments for brickwright.vercel.app and brickwright-legacy.vercel.app and track GitHub Pages separately. Compare the deployed commit with the verified source. |
| REL-03 | Before each batch, fetch the latest GitHub default branches and current PR heads for the affected repositories. Bring relevant commits, PRs, and branches into the isolated integration checkout before editing so work already underway is visible. In particular check the Logikus, Microtronic, CARDIAC, and CAD changes. Record the tested revisions of each supplier before merging and verify the remote main or master result. The current integration is in [draft PR 1853](https://github.com/CrispStrobe/brickwright/pull/1853). |
| REL-04 | Build, sign, launch, and test the macOS app locally. Include CAD and FPGA in the build, keep their visibility configurable under Workspace, and verify the exact build shown in About. Give the native Editors menu a plain Circuit label. Route the native About command to the usual About and Licenses dialog. |
| REL-05 | Recheck desktop hangs, reloads, and high memory use, including the earlier CoreAudio report and the Controller and VDP test apps. Keep machine teardown, audio teardown, and the circuit/device reseat paths under test. Record whether a source audit, a runtime test, or both catch each failure. |

## Kosmos CP series and Busch Microtronic

| ID | Request and acceptance |
| --- | --- |
| CP-01 | Preserve the clean-room separation for the 2,048-byte CP1 8049 monitor. One author develops the observable contract from documentation and black-box observations. An independent author receives only that contract. Compare original and new monitors with keypad, display, teaching instructions, errors, memory, ports, and authorized historical programs. Record authoring and oracle evidence, timing deviations, and build reproducibility. |
| CP-02 | Complete CP2 cassette, CP3 expansion, and CP4/CP5 circuit and connector behaviors. Treat cassette compatibility as its own milestone. Default to Brickwright firmware, support user-imported monitors, and use a firmware-specific semantic debugger profile derived from each build. Check expansion I/O through actual circuit wires. |
| CP-03 | Keep original manuals and program listings out of shipped assets unless redistribution is verified. Create original shippable CP1 programs for tasks covered by sections 1.16–1.77 and 2.1–2.25, track one row per task, and add original examples beyond the manual. Check each lesson through the new monitor. [Kosmos CP1 manual index](https://www.rigert.com/ee-wiki/index.php?title=Kosmos_CP1) |
| CP-04 | Make CP selectable as an Intel 8049 machine in Code, offer its dialect under + only when inactive, and consider a CP Blocks extension. Load examples into the normal Code editor, Circuit, Controller, and appropriate debugger. Keep the keypad and seven-segment display as one Controller widget, avoid duplicate faces, align the segments, and keep explanations behind working help icons. |
| MICRO-01 | Integrate the latest Busch Microtronic work and verify the TMS1600 core and independent monitor using a clean-room contract and an oracle. Compare with the authorized Busch-2090 and Microtronic emulator references. Keep source in Code, the keypad and displays in Controller, circuit wiring in Circuit, and low-level controls in Debugger. [Busch-2090](https://github.com/lambdamikel/Busch-2090) · [Microtronic emulator](https://github.com/lambdamikel/microtronic-emulator) |

## KIM-1 and 6502

| ID | Request and acceptance |
| --- | --- |
| KIM-01 | Write and verify an independent KIM-1 monitor. Compare both monitors, check independent authorship, and run available third-party ROMs when authorized. Keep authorized reference ROMs separate from redistributable media. Check CPU, RAM, both 6530 RIOTs, I/O, timers and mask ROMs, keyboard, display, paper tape, and cycle fidelity against the comparison set. |
| KIM-02 | Verify paper-tape import and KIM-1 expansions, including KIM-2 through KIM-5, resident assembler/editor, programmable memory card, SD, and ACE keypad and LCD. Track working features and remaining ROM or device dependencies separately. Review which assets belong in public media-lab or firmware-private. |
| KIM-03 | Wire KIM-1 into Code, Circuit, Controller, and the selected right-pane debugger. Make its keypad and display removable Controller widgets, remove the extraneous monitor label, and fix stale 6502 debugger sessions and displays that appear only after a tab switch. Add a separate schematic-based wired replica with actual 6502, RIOT, memory, keypad, and display parts alongside the compact black-box example. |
| 6502-01 | Run the Klaus Dormann NMOS 6502 and 65C02 binaries and record the success traps. Test wired benches through Build Machine, review coarse address decode, open-bus and mirror notes against the actual wiring, and keep those notes distinct from dangerous electrical warnings. [Functional tests](https://github.com/Klaus2m5/6502_65C02_functional_tests) |
| 6502-02 | Verify LCD Hello, VDP Hello, Aurora/65, MS BASIC, and Tali Forth. Exercise input and output and switch serial routing among the Controller terminal, a bound Controller monitor, and an explicitly selected debugger console. Keep raster video in Controller. Verify part/widget binding and user-created LCD/VDP widgets, retained layout, and the BIOS/firmware association after Build Machine. |
| 6502-03 | Track a BBC Micro/Electron-style video implementation with 160×256 through 640×256 graphics and the requested 20-, 40-, and 80-column text modes including 80×32. Test its real pixels and guest text separately from the TMS9918A and from a software serial mirror. **Verified for modes 0–6** in the virtual 6502 lesson. |

KIM comparison references include schematics, ROMs, documentation, and independently implemented monitors. Record the exact revision and purpose for each source used.

- Hardware, documentation, and firmware archives. [Build KIM](https://6502.org/trainers/buildkim/buildkim.htm) · [Build KIM monitor source](https://6502.org/trainers/buildkim/kim-src.htm) · [Patric Sokoll museum](https://patric-sokoll.de/Computermuseum/MOS%20KIM-1/MOS%20KIM-1.html) · [Hans Otten manuals and software](https://retro.hansotten.nl/6502-sbc/kim-1-manuals-and-software/kim-1-manuals-and-software/) · [Software](https://retro.hansotten.nl/6502-sbc/kim-1-manuals-and-software/kim-1-software/) · [KIM-5](https://retro.hansotten.nl/6502-sbc/kim-1-manuals-and-software/kim-system-products/kim-5-resident-assembler-editor/) · [Bitsavers](https://bitsavers.trailing-edge.com/components/mosTechnology/kim-1/) · [Zimmers firmware](https://www.zimmers.net/anonftp/pub/cbm/firmware/computers/) · [cc65 target](https://cc65.github.io/doc/kim1.html)
- Implementations and expansions. [KIM Uno guide](https://obsolescence.wixsite.com/obsolescence/kim-uno-how-to-use) · [maxstrauch/kim-uno](https://github.com/maxstrauch/kim-uno) · [eduardocasino/kim-1](https://github.com/eduardocasino/kim-1) · [Programmable memory card](https://github.com/eduardocasino/kim-1-programmable-memory-card) · [KIM1-Demo](https://github.com/netzherpes/KIM1-Demo) · [wutka emulator](https://github.com/wutka/kim1-emulator) · [GrantMeStrength/KIM1](https://github.com/GrantMeStrength/KIM1) · [commodoreihs/kim1541](https://github.com/commodoreihs/kim1541) · [KIM1 FPGA](https://github.com/JeremyJStarcher/kim1-fpga) · [maksimKorzh/kim1](https://github.com/maksimKorzh/kim1) · [Go simulator](https://github.com/jrydval/kim1-simulator-go) · [netzherpes/KIM1541](https://github.com/netzherpes/KIM1541) · [KIM1 Black Pill](https://github.com/wutka/kim1-blackpill) · [KIM-1 replica](https://github.com/CircuitMonkey/mos-kim1-replica)

## Firmware library, execution, and machine UI

[Media-lab project inventory and candidate roadmap](MEDIA-LAB-LIBRARY-ROADMAP.md) tracks each manifest, licence review and remaining launch work.

| ID | Request and acceptance |
| --- | --- |
| MACHINE-01 | Show machine-family groups with relevant lessons, presets, compatible examples, and local media. Make the library discoverable from Circuit’s overflow even with a blank board. Give Build Machine an obvious entry so it can be used before loading an example. Offer compatible virtual and breadboard routes where both exist. Keep legal import choices and freely licensed media discoverable without mixing unrelated OS forms or large descriptions into every listing. |
| MACHINE-02 | Validate the 8086, 8088, 80186, 80286, and 80386 entry points. Cover serial shell, CGA text and graphics, VGA, EGA, Hercules, keyboard, timers, GPIO, ELKS, FreeDOS, 386 diagnostics, DOS Tcl and Forth, local disk import, and CPU-appropriate presets. Test keyboard and mouse on the real guests. Keep Controller full-screen usable and remove the blank top area. |
| MACHINE-03 | Keep separate CP/M 2.2 BBC BASIC lessons for serial and a real VDP. Verify disk listing, interpreter startup, and an arithmetic result on the raster. Open CP/M Sieve’s actual C source in Code and run it with the current guest in Controller. Rebuild edits into a CP/M .COM using the SDCC startup and BDOS layout. Keep the live hosted compiler in the Controller browser gate. |
| MACHINE-04 | Make raw terminals, serial consoles, and guest video consistent in Controller, with working help, fullscreen, input, and retained state when switching panes. Keep machine-specific panels modular and removable. Check Linux RISC-V cold boot and snapshot, move its bwb# and uname -a guidance behind ⓘ, and verify hosted C compilation after editing. |
| MACHINE-05 | Define the green flag around the active editor and program, including Tcl, Forth, C/ASM, and teaching dialects. Verify with an older debugger image still attached. Keep Code examples compatible with the selected machine and make fullscreen catalog browsing available. |
| MACHINE-06 | Verify Logikus and CARDIAC machine-specific Controller widgets can be added, moved, removed, and used alongside ordinary widgets. Show Logikus only for projects with its machine or controls. Open circuit-less CARDIAC lessons with Code and Controller. Fit its layout to the canvas, keep status at the bottom, align the listing, preserve the example name, and verify the input deck, output tray, memory, and reset behavior. |
| MACHINE-07 | Re-test every supported machine and simulator profile after the integration. Exercise the normal GUI handoff and verify guest output and input. Keep CLI, unit, firmware, browser, and desktop evidence labeled by scope. Track physical hardware and untested third-party media separately. |

### Standalone KIM-1 terminal commands

Boot waits for a fresh guest prompt and drained input. Commands with a
prompt matcher also wait for the guest to finish reading the input. A stalled
guest stops stepping and shows its last output with the error.
Startup scripts own input until they return to a confirmed prompt. If a
scripted check fails at that prompt, Code receives the diagnostic and
Controller can still accept commands. Closed terminals ignore old scheduled
steps and subscriptions. File and disk exports run one at a time per terminal.

[Prompt and lifetime regressions](../test/kim1-tty-lifetime.test.mjs) ·
[CP/M-65 test with published media](../scripts/verify-kim1-cpm65-code.mjs)

### G-Pascal resident serial transfer

Before uploading source, Code Run drains previously submitted Controller input
and waits for the monitor to issue its next prompt. Both routes retry a refused
serial byte after the guest's pacing interval. Stop and reset cancel a paused
transfer, and queued program input stays out of the monitor's completion
acknowledgement. A run can still recognize the resident start banner after
subsequent output fills the transcript window.

The real ROM tests execute all 12 G-Pascal examples. A monitor regression
starts a Controller `LIST ALL`, runs new Code after the first character was
sent, and verifies that the listing and the new program both complete.
[Test routes](../test/gpascal-code.test.mjs) · [Serial protocol tests](../test/gpascal-serial.test.mjs)

### Local guest program and release image reads

Code imports keep the selected program name and boot bytes together across
asynchronous reads and machine changes. Retrying a boot gets fresh bytes.
CP/M admits raw Z80 programs that start with bytes also used by DOS
executables. The DeSmet C lesson checks that both ELKS release files are selected
before reading them and retains the mounted work disk for subsequent edits.
The Berkeley Logo DOS routes stop preparing guest media when their launch is
cancelled. Read failures name the affected file or operation.

- [File intake and cancellation checks](../test/local-guest-program-reads.test.mjs)
- [Saved DeSmet floppy checks](../test/kim1-xkim-fat.test.mjs)
- [DeSmet and Logo guest checks](../scripts/verify-dos-guests.mjs)

### In-app SQLite worker and Code ownership

The in-app profile validates SQL and database input before starting the Wasm
worker. Transferring work leaves the editor's database buffer available. A
completed worker response must fit the result display limits, and long text
is shortened without splitting a Unicode character. Code applies a result
only to the document that started it.

### DOS SQLite worksheet and database intake

Code Run reuses the active FreeDOS SQLite session. It retries only the
keyboard byte the guest refuses, stops sending when the machine changes, and
reports an unfinished SQL statement at the continuation prompt. The database
import validates the file contents and size before preparing the guest media.
The downloaded-guest checks cover multiline SQL and the database round trip
between the in-app and DOS engines.

### Pico BASIC hardware serial sessions

The hardware console captures a prepared listing before waiting for its boot
prompt. Terminal input shares one ordered writer with uploads and cursor
replies, and pastes are paced to the UART without splitting UTF-8 characters.
Disconnecting retires queued writes and the prompt parser. Cancelling a native
port request returns immediately while preserving the current port owner.

### Pico BASIC listings and saved flash

Code validates Pico BASIC listings before UART transfer, including duplicate
line numbers, standalone editor commands, and generated line prefixes that
would exceed the firmware limit. Closing an emulator detaches its LittleFS
bytes before notifying the project. Restoring a saved project owns a copy of
the decoded filesystem. The PicoBB firmware test saves a program with LittleFS,
boots a fresh emulator with the restored partition, and runs the loaded program.

### Controller serial input and Linux lifetime

The shared serial queue validates complete writes before delivery and keeps
paced refills tied to the current queue when a guest resets. Linux holds
input while its UART is temporarily absent and drops pending input on console
replacement. Terminal keys preserve valid UTF-8 across browser engines and
leave nonprinting control values with the host.

### Controller PC keyboard and pointer input

The PC console leaves host shortcuts and input-method composition with the
host. The enhanced keyboard encodes the ISO extra key, Print Screen, and
Pause in set 1. The PS/2 pointer tracks the source of a drag so a second
pointer cannot move or release it. The bounded UART queue accepts valid
byte sequences and encodes text as UTF-8 before checking available space.

### Controller disk imports and exports

Saved Z80 CP/M drive images are checked before restarting the guest. The
replacement preserves the machine and display preset, clears the previous
program launch and debugger metadata, and starts at the prompt. A pending
selection cannot load into a different machine. The shared Controller exporter
rejects invalid captures before opening a file dialog and stops staging when
its console is retired. A headless regression saves a program with CP/M,
reopens that drive, and verifies the program's output in VDP memory.

### Spectrum 48K and 128K media intake

The Machines dialog validates local ROM, tape, and snapshot selections before
starting the guest. The Spectrum runner boots from ROM 0 and attaches the
selected tape, second ROM, or snapshot. OpenSE BASIC validates its published ROM
checksum before starting, and pending imports preserve cancellation.

Headless tests cover local TAP/TZX and SNA/Z80 media, prepared manifests, and
Controller output. With the published OpenSE ROM, they also boot the guest,
restore a snapshot, and run edited BASIC through the Code worker. Nineteen
regression cases fail against the previous implementation.

### CrispBASIC on the Spectrum models

Code offers a compiled CrispBASIC profile and twelve examples on each Spectrum
model. The bundled compiler generates C89 for hosted SDCC Z80. The standalone
16 KiB ROM covers integer arithmetic, control flow and text output through ULA
screen RAM. C89 source export remains available with remote toolchains disabled.

`test/spectrum-asm-examples.test.mjs` verifies the ROM reset vector, image bounds
and exact screen text for all twelve examples on both simulated machines.
`scripts/verify-code-spectrum-basic.mjs` exercises Code Run on 48K and the green
flag on 128K, checks the greeting in Controller and verifies the ROM download on
both models. It verifies that global Stop halts the runner, then edits the BASIC
source and checks the new output on rerun. The CrispBASIC production workflow
runs this check against the hosted SDCC compiler. Keyboard input and physical hardware
qualification remain open.

### CrispBASIC on micro:bit and Calliope

The host interpreter belongs to Scratch stage / In-app. An existing portable or
explicitly connected circuit project can still use the host to drive its circuit.
The micro:bit V2 profile exports the source produced by the pinned SDK compiler.
Its examples are scoped to that profile. Calliope mini 1.x uses the
board-specific C99 source target. The browser compiler and vendored interpreter
source both use CrispBASIC `dfe01f91ad89d8c47476854c1aa685a2521ce295`.
This revision includes the `debugLines` option for the AVR source-debug build (#130), and Calliope C99 generation, Spectrum C89 ROM generation,
the micro:bit V2 SDK linker change for floating-point output, and numeric READ support for a bare decimal point in DATA. The GUI
needs a configured compiler endpoint and bundled LabWired to offer Run.
[CrispBASIC PR #86](https://github.com/CrispStrobe/crispbasic/pull/86)
[CrispBASIC PR #90](https://github.com/CrispStrobe/crispbasic/pull/90)
[Calliope compiler setup](../services/calliope-crispbasic/README.md)

### CrispBASIC on expanded KIM-1

Select **KIM-1**, **BAS**, and **CrispBASIC · Expanded KIM-1 (C89 source)**.
The profile offers twelve examples and exports C89 from the current listing,
including edits. It uses the compact signed-integer dialect. The KIM-1
monitor workflow uses an Intel HEX image linked at `$2000`. [Build and import the image](KIM1-CIRCUITS.md#compiled-crispbasic)

| ID | Request and acceptance |
| --- | --- |
| BASIC-KIM-01 | Configured Code Run and the green flag compile the active listing with cc65 and boot it through the monitor TTY in Controller. Both the service and app validate the image in `$2000–$3BFF`. The full-app acceptance workflow checks all twelve lessons in the monitor and exercises Code Run, Green Flag, Stop, cancellation and recovery in the built editor. Set `BW_CRISPBASIC_KIM1_ENDPOINT` for the intended distribution and qualify this route on native WebViews. |

[Linux compiler service deployment](../services/kim1-crispbasic/README.md#linux-deployment)

Run the firmware probe with the packaged compiler, LabWired assets, ARM GNU
GCC, binutils, and newlib-nano on PATH.

```sh
node scripts/verify-calliope-basic-firmware.mjs <new-output-directory> packages/scratch-gui/static/crispbasic-compiler/src/compiler/index.mjs
```

The builder links a Cortex-M0 application at `0x18000`, verifies the reset
vector and flash bounds, and reserves 4 KiB for stack. LabWired observed GPIO
0, 1, 2, and 22 switch high and low in response to BASIC writes and toggles on
printed pads P0–P3. Each 10 ms output pulse measured 11 ms at 1 ms sampling.
BASIC read back each output and then read P0 with its input pull-up enabled
and disabled. A control that swapped P0 and P1 failed the physical-pin
sequence assertion. The compiler tests rejected reserved pins before they
reached the host ABI. UART0 on GPIO 24/25 printed a count and `4.25`, read a
complete `INPUT LINE`, and reported 54 ms across a 50 ms delay.

The manufacturer uses DAL aliases P12, P0, P1, and P16 for the four ring pads.
The generated HEX is for LabWired. All twelve examples ran against the
configured HTTP compiler and the board model. The Chromium preview verified
Code Run, the green flag, UART input and output, P3 high and low, Stop,
machine-change cleanup, and rejection of a micro:bit V2 compiler response.
[Manufacturer test](https://github.com/calliope-mini/calliope-demo/blob/6a17a469d0d52627ad8a4de4c2257539f77c6ad4/source/RunTests.cpp#L136-L147)
[DAL aliases](https://github.com/calliope-mini/microbit-dal/blob/ae1b5379d3bf9477ce95afa9b7e2ab9b96a2f559/inc/drivers/MicroBitPin.h#L47-L70)
[nRF51 definitions](https://github.com/calliope-mini/mbed-classic/blob/4542494d839390a46197d60e34ce656ecdfef36b/targets/hal/TARGET_NORDIC/TARGET_MCU_NRF51822/TARGET_NRF51_CALLIOPE/PinNames.h)

When a compiler is configured for micro:bit V2, the download menu also builds
flashable Intel HEX with the pinned `nordicnrf52@10.9.0` SDK. Brickwright checks record lengths,
checksums, flash bounds and the nRF52833 reset vector before saving it. The
browser gate builds two different listings and checks both downloads.
With LabWired bundled, Code Run and the green flag boot that same HEX on the
micro:bit V2 model. Serial appears in Controller. The browser test checks Stop
and a rerun with edited source that reads back P0. A separate LabWired probe
measured a 401 ms high pulse on P0 for a 400 ms `PROCdelay` and received `4.25`
over emulated serial.

| ID | Request and acceptance |
| --- | --- |
| BASIC-NRF-01 | **Code HEX download implemented.** Deploy the configured compiler to the intended distribution and qualify `PRINT` over USB serial and one GPIO lesson on a physical V2. Use the same BASIC source, HEX bytes and board revision when recording the hardware result. |
| BASIC-NRF-02 | **Firmware execution verified on the micro:bit V2 model.** Code Run, green flag, Stop, edited rerun and Controller serial passed. The Controller P0 indicator shows input, high and low from the modeled GPIO registers and clears on Stop or machine change. |
| BASIC-NRF-03 | **Calliope mini 1.x simulator execution verified.** Code Run and the green flag boot the nRF51 model. Controller shows serial and four ring-pad outputs. The twelve examples are scoped to this profile. Configure the compiler endpoint in distributions that offer simulator Run. Qualify other Calliope revisions separately and verify a flash image on physical mini 1.x hardware before offering a download. |

### CrispBASIC project profiles

The Code profile registry keeps the in-app interpreter on Scratch stage.
Selecting it from another machine requires switching to the in-app target.
An explicitly connected circuit may use the Circuit host profile.

| Boards | Current Brickwright path | Next execution gate |
| --- | --- | --- |
| Pico, micro:bit V2, PyBadge M4, RISC-V, Spectrum 48K/128K, Uno and ATmega328P | Board-specific profiles with their configured simulator or firmware toolchain. PicoBB sends BASIC to its installed firmware. | Preserve those routes through editor switches and exercise their matching stop and output paths. |
| Classic Nano and Mega 2560 | Board-specific C99 source export and a configured BASIC compiler service. GCC 14.2.0 built all 12 examples per board within application flash and SRAM budgets. In the assembled editor, Code Run and the green flag both booted edited BASIC on the matching AVR model, printed `4.25` in the Controller serial widget, and removed the session on Stop. | Deploy a compiler endpoint for release builds that offer simulator Run. See [compiler configuration and live test](../services/pybadge-crispbasic/README.md#avr-basic-simulators). |
| ATmega168P | Board-specific C99 source export and configured simulator Run. Twelve lessons fit the 16 KiB flash and 512-byte static SRAM budgets. Code Run and the green flag both boot on the ATmega168P model. Code reports flash and SRAM refusals and can run a corrected listing. | Deploy a compiler endpoint for release builds that offer simulator Run. |
| NodeMCU ESP8266 | Board-specific C99 source export and configured simulator Run. All twelve BASIC examples executed on the pinned open-runtime model. The simulator path offers Controller UART and circuit GPIO. The pinned PlatformIO SDK builds hardware firmware through the separate C99 path. | Configure the open-runtime endpoint in release builds that offer simulator Run. |
| ATtiny85, ATtiny88, STM32F030, generic SAMD51, Arduboy, PyBadge LC | No qualified board-specific CrispBASIC run. | Add and verify target-specific runtime and pin contracts. The STM32F103 and PyBadge M4 toolchains cover their stated boards. |
| Calliope mini 1.x | C99 source export and configured LabWired Run. Controller shows UART and ring-pad GPIO. | Deploy a release compiler endpoint and qualify physical flashing separately. |

The shared editor, desktop release and mobile bundle workflows forward the
`BW_CRISPBASIC_AVR_BOARD_ENDPOINT`, `BW_CRISPBASIC_CALLIOPE_ENDPOINT`,
`BW_CRISPBASIC_ESP8266_ENDPOINT`, `BW_CRISPBASIC_KIM1_ENDPOINT`,
`BW_CRISPBASIC_MICROBIT_ENDPOINT` and
`BW_CRISPBASIC_PYBADGE_ENDPOINT` repository variables to webpack. Vercel reads
the same variables from its build environment. Set the complete compile
route for each service. Record the distribution's configured Run, output and
Stop proof against the production endpoint before marking a release qualified.

The catalog audit records the BASIC editor profile alongside each board compiler's
Run action. The eight configurable board routes each have twelve authored
lessons. For a localhost preview, the compiler's origin allowlist must include
the editor's exact URL origin, including its port. The KIM-1 and Calliope
services support loopback-only ports and can be reached through SSH port
forwarding when the browser runs on another host. Keep preview compiler URLs
out of release build variables.

The desktop and mobile release bundles build the in-app WASM interpreter
with the SDK from CrispBASIC's toolchain lock. Their shared web build verifies
the emitted interpreter and compiler files before Android, iOS, or desktop
packaging consumes them. Qualify Run and Stop in each native WebView.

### BASIC-ESP-01. Release the open-runtime ESP8266 simulator profile

**Evidence.** On Linux, CrispBASIC `15cb79e9ffee9859c04a9568c15fcdb85798ec92`
and `espressif8266@4.2.1` built a NodeMCU 1.0 greeting with 266,139 bytes of
flash and 28,276 bytes of static RAM. The build was for physical hardware and
has no board-run receipt. SDK terms restrict use to ESP8266 hardware.
[Espressif SDK license](https://github.com/espressif/ESP8266_NONOS_SDK/blob/master/License)

The simulator proof uses Brickwright's pinned
[esp8266js runtime](https://github.com/CrispStrobe/esp8266js/tree/a241f9555b4666baed200efd7a2b42fd598648af/firmware).
The linker keeps startup and interrupts in instruction RAM and maps the
C library's code into flash. It checks the permitted link inputs and
reserves the top 8 KiB of data RAM for the stack. The host heap splits and
coalesces free blocks. The probe verifies realloc data preservation,
calloc zeroing and overflow, and recovery of a 64,000-byte span.

The same image printed `42` and `4.25`, produced a 19.929 ms GPIO2 pulse for
`PROCdelay(20)`, read a 61-character UART line, and ran 2,400 string
allocation cycles. A 100,000-byte allocation produced a BASIC error.
After reset the program booted and accepted a different input. The
119,624-byte probe image had SHA-256
`96aa8c4960ba8c4da9f7cab52d43d8cd2a4bae49575093b520b27aa7ce53c15d`.

With dependencies integrated, run the proof using the above runtime commit
and the Xtensa LX106 GCC 10.3.0 compiler supplied by the PlatformIO toolchain.

```sh
node scripts/probe-esp8266-crispbasic.mjs /path/to/esp8266js /path/to/xtensa-lx106-elf-gcc
```

**Integration.** Code Run and the green flag boot the source-built
open-runtime firmware through the ESP8266 runner. Controller serial displays
partial prompts and feeds the receiver in order as FIFO space becomes
available. The editor test sent a line longer than 128 bytes and checked
the exact echo. Stop, a rejected source build followed by another run, and
switching from BAS to C were verified in Chromium. A frame budget and
cycle-aligned idle deadlines keep the editor responsive when firmware waits
for an interrupt.

**Board adapter.** The bw-board adapter advances idle time to whole CPU cycles.
Its regression tests cover sub-cycle budgets, timer delivery, and the timed
GPIO2 blink. Brickwright pins `d36b771665b017472bdbb240e86e4f9ead5fdd41` and keeps
its per-frame wall-time budget. A Chromium preview built with this pin passed
Code Run, the green flag, a 191-byte UART echo, Stop, recovery after a rejected
compile, and switching from BASIC to C.
[bw-board PR #835](https://github.com/CrispStrobe/bw-board/pull/835)

The twelve lessons compiled and ran through the hosted builder with checks
for UART output and timed GPIO. The endpoint accepts BASIC source and audits
its link inputs. The Code client checks the open-runtime boot receipt. Use
the simulator's supported GPIO pins for the lessons. GPIO16 remains
available through the physical NodeMCU SDK path. See
[service configuration and test commands](../services/pybadge-crispbasic/README.md#nodemcu-esp8266-simulator).

## Workbench UI and circuit examples

| ID | Request and acceptance |
| --- | --- |
| UI-01 | Use the Robots overflow pattern across Code, Circuit, CAD, and FPGA where applicable, then review Blocks. Use shared icon, typography, spacing, keyboard, and dismissal conventions. Put every clipped action in overflow and preserve its accessible name. In maximized Code collapse top chrome and move the language menu and actions to overflow. **Shared overflow verified in all six editors.** |
| UI-02 | Keep Circuit examples filters in at most two rows, put search and filters together when room allows, and keep them visible on scroll. Use continuous scrolling, a one-line count, subtle category borders, and compact stars. Fix collapsed rails so Examples sits against the bottom and arrows do not overlap Examples or Parts. Keep CP1 boards in their intended parts order. Use the same compact style for Code’s filtered picker and a full library option. |
| UI-03 | Keep primary Code and Controller controls in one compact row where possible. Show short labels or clear icons with hints, group help contextually, and keep longer text behind ⓘ or ?. Show SPIKE arena only when the project has a suitable hub. Use a compact debugger icon. Check the header question mark position beside the editor tabs, compact History icon, and right-pane collapse chevron alignment. Consider keeping Run Python inline and placing NuttX and MicroPython image under Run on. |
| UI-04 | Match Circuit undo/redo to Costumes. Reduce the oversized vertical and horizontal scrollbars, including Robots and Costumes. Give Circuit zoom −, +, and editable percentage controls in overflow. Keep visual and keyboard behavior consistent in regular, narrow, and maximized panes. |
| UI-05 | Fit debugger run, history, session, and divergence controls into compact rows. Keep return-stack, simulation tick and DC explanations behind contextual help. Group simulator actions near Build Machine and respect backend capability. Keep advanced diagnostics off by default with a Workspace setting. Keep the debugger out of the Scratch Stage and other selected right-pane views. |
| UI-06 | Improve the CAD Models and CAD Shapes extension gallery cards with illustrated artwork and small distinct icons. Verify the Workspace CAD and FPGA controls and check other regressions after enabling both in the desktop build. **Gallery and Workspace toggles verified in Chromium and macOS WebKit.** |
| UI-07 | Fix and verify Run as MakeCode Arcade through the ordinary Code action, including a minimal Scratch script, conversion reporting, and unsupported variable visibility operations. **Verified in Chromium and macOS WebKit.** |
| UI-08 | Use one Code help button for contextual help, capabilities, notices and conversion reports. Show an unread count and keep one dismiss button per notice plus a clear-all action. Keep notices out of the editor layout. Make the Scratch stage picker dismiss on outside click and keep the machine row on one line. Use plain names for every language in the overflow. A Scratch example opens the Stage only when its compiled blocks interact with it. |
| ARCADE-01 | Audit the full Code example library against MakeCode Arcade. Fix Rift Rally's independent inputs and visible variable handling first. Record each example's conversion issues, distinguish hardware-target lessons from Arcade candidates, and run a gameplay check per converted title. |
| CIRCUIT-01 | Exercise all 1,971 catalog variants through the CLI, then add distinct functional checks until each lesson’s actual behavior is evidenced. Repair observed issues, including Button counter with LED blinks, Automatic Night Light target reseats, PWM, and calibration fixtures. Guard against a component or device error crashing or reloading the app. |
| CIRCUIT-02 | The audit has a functional result for each of 1,971 circuit variants. Keep the original verdicts and rerun each affected variant after repairs. See the follow-up totals below. |

### Circuit audit denominator

The current Examples index has 807 entries. Of these, 780 have a circuit file or a named board variant. The other 27 are program entries with no bench in this audit. The CLI counts a default circuit once unless a named variant already points to it, then checks every named device variant. That produces 722 default-circuit rows and 1,249 device-specific rows, for 1,971 audit cases. A red circuit diagnostic can be the expected outcome of a lesson that deliberately ships a wiring fault.

The follow-up exercised all 501 previously unverified cases across 195 lesson IDs. Of these, 230 passed and 271 failed. A deeper screen test also found that the previously passing default voltmeter drops its unit at midrange. The net result is **1,699 passing and 272 failing variants**, with a verdict for every variant. A pass covers the assertion recorded for that variant. The PRECHIN A2 learning board is an authored wiring reference. Its pass checks topology and shared nets, with no bundled program to execute. The subagent exercised 363 variants, including the previously passing voltmeter and the 13 remaining discrete-computer lessons. [Per-variant verdicts](receipts/2026-11-26-circuit-functional-follow-up.tsv)

- **Program and display output.** The string repair passed all 143 affected Strings and Character Analysis variants. The display repair cleared another 59 failures and rechecked the previously passing bargraph variant. The voltmeter and ammeter now show measured values with units across all 18 variants. [String repair results](receipts/2026-11-26-circuit-string-repair.tsv) · [Display repair results](receipts/2026-11-26-circuit-display-repair.tsv)
- **Inputs and wiring.** All 11 Ping variants now measure their wired echo and report the distance. The 8086 Blink program drives the wired 8255 output on the normal flag path. The flyback benches now include the explicit winding and reproduce the unclamped transient. The keypad, sampler and retro console pass their display and input checks. [Meter, Ping and 8086 repair results](receipts/2026-11-26-circuit-meter-ping-8086-repair.tsv) · [Peripheral repair results](receipts/2026-11-26-circuit-peripheral-repair.tsv)
- **Calibration and documentation.** All seven servo variants reproduce the full sweep at 0.5–2.5 ms. Two compiled 8051 firmware variants reproduced that range in the CPU simulator.
- **Analog timing and displays.** All 16 remaining analog lessons passed. They cover the 555 latch, threshold, retrigger and timing controls, two LM358 oscillators, two LED counters, all eight miniorgan tones, and the revised Meissner oscillator. The Meissner test changes the live knob setting and reverses both switches. It measured a 913 Hz receiver tone with repeated cuts of transistor bias, recovery of the steady carrier, and less than 5 µV of RF after reversal. The repair uses the transmitter’s own envelope and an LM393 feedback stage. The ledger has **1,971 passing checks** across 1,971 variants, including the static A2 wiring reference. [Analog repair results](receipts/2026-11-26-circuit-analog-repair.tsv)
- **Startup.** The fibre-optic PLL advanced the full 1 ms in 162 seconds in the circuit worker. Its separate waveform check also passed. All 1,971 variants have a passing startup result.

The combined JSON ledger and individual raw receipts are in `artifacts/circuit-functional-follow-up/`. Generate a targeted receipt with `npm run cli -- circuit test EXAMPLE_ID --json`. Use `--device` for a named target and `--behavior-timeout-ms` for a slow scenario such as the eight-bit machine. Merge new receipts with [the ledger tool](../scripts/circuit-audit-ledger.mjs). The follow-up covers simulated behavior and records physical quantities from the circuit model.

## Verified in the current integration

- All five BASIC profiles ran edited Code through both Run BASIC and the green flag. The MS-DOS 2.0 profile launched from AUTOEXEC and accepted an interactive DOS command. The uBASIC library item loaded an editable example. After a DOS session, selecting CP1 restored its source and keypad. CARDIAC ran its cards after switching from Debugger back to Controller, and the wired night-light opened its source and Controller. The workspace reload preserved preferences. [BASIC browser check](../scripts/verify-code-basic-profiles.mjs) · [Machine recovery browser check](../scripts/verify-code-machine-recovery.mjs)
- The FreeDOS 1.4 GUI check declined installation with the Controller keyboard, listed the attached C: drive, and received a PS/2 packet in the guest. The same guest accepted typed input after switching tabs. The KIM-1 browser check exercised physical switches and LEDs, source entry, single-step, paper tape, KIM-2 and SPI disk attachment, and both the bundled and a session-mounted ROM. [FreeDOS browser check](../scripts/verify-i80386-freedos-real-browser.mjs) · [KIM-1 browser check](../scripts/verify-kim1-circuits-browser.mjs)
- The assembled 8086 programs now expose a CGA screen, DOS console, and 8255 controls in Controller. The browser entered a key on the screen, checked the program's INT 21h result, and closed PC0 to drive PA0–PA3. ELKS fullscreen showed the 37-pixel controls header and the full canvas with zero vertical scrolling. All 72 catalog project handoffs passed in one browser suite, including the wired 8086 Blink lesson. [8086 browser check](../scripts/verify-i8086-browser.mjs) · [ELKS fullscreen check](../scripts/verify-machine-video-boot.mjs) · [Project handoff check](../scripts/verify-machine-project-library.mjs)
- The production browser reused the same Microtronic board across Code, Controller and Circuits. It added the keypad widget, ran and validated edited source, toggled external I/O, wrote a word from the keypad, and reopened the saved circuit. The native TMS1600 model exercised the wired lesson, independent clock output, and single-stepped a newly loaded `.MIC`-format program. [Microtronic browser check](../scripts/verify-microtronic-circuit.mjs) · [TMS1600 browser check](../scripts/verify-tms1600-browser.mjs)
- Closing Machines cancels a KIM-1 paper-tape launch while its board is loading or after the launch has been scheduled. A newer selection also invalidates the scheduled run. The ownership tests verify that a current request starts once and that a missing board reports a timeout. [KIM-1 paper-tape launch checks](../test/kim1-tape-launch-ownership.test.mjs)
- The KIM-1 CP/M-65 ASM worksheet uses the saved disk selected in Machines. On a disk with an existing build, edited source and its executable receive an unused name, and the previous build remains available. [Machines handoff regression](../test/machine-manager-native-blocks-ui.test.mjs) · [Guest check](../scripts/verify-kim1-cpm65-code.mjs)
- CP/M-65 ASM Run stays active through guest startup and assembly. Stop, a source edit, or a machine switch cancels the pending assembler. A compilation failure reaches Code and leaves the Controller transcript open. [Code handoff checks](../test/kim1-cpm65-code.test.mjs) · [Guest check](../scripts/verify-kim1-cpm65-code.mjs)
- Opening a saved CP/M-65 ASM disk in Code recovers the highest-numbered valid worksheet name in user area zero. Disks without an ASM worksheet open the starter example. Changed-length reads are rejected before boot-track verification. [Worksheet and media checks](../test/kim1-cpm65-code.test.mjs) · [Guest check](../scripts/verify-kim1-cpm65-code.mjs)
- The current NMOS 6502 core reached the Klaus Dormann success trap at `$3469` after 30,646,177 instructions. The W65C02 core reached the extended-opcode success trap at `$24F1` after 21,986,986 instructions. Both used the unmodified external binaries at `7954e2dbb49c`. [Dormann test suite](https://github.com/Klaus2m5/6502_65C02_functional_tests/tree/7954e2dbb49c469ea286070bf46cdd71aeb29e4b)
- Both RISC-V C routes compiled and executed edited programs from Code. CP/M booted imported media, returned the directory and valid 8.3 names, and the separate installed BBC BASIC lesson launched the interpreter. RISC-V Linux booted from snapshot and from scratch. Its terminal accepted commands, Ctrl-C, history, backspace, ANSI color and a 2 KiB paste. [CP/M and Linux browser check](../scripts/verify-cpm-system.mjs)
- The BBC BASIC VDP lesson renders the CP/M directory, interpreter banner, and the result of `PRINT 2+2` on the 256×192 TMS9918A Controller canvas. The browser sends commands through the display keyboard path and matches the visible raster glyphs. [Machine library launch check](../scripts/verify-machine-library-launch.mjs)
- The Controller browser suite ran Linux commands, tested help and fullscreen, switched panes with the same guest, and checked CP/M Sieve source and output plus the green flag’s Tcl precedence. The Code suite compiled edited RISC-V C with hosted GCC. The direct x86 debugger route ran 8086, 80286, and 80386 BIOSes and showed video in Controller. These cover the integration through `d9c4794`.
- Starting another Machines action cancels a pending media launch and clears its busy indicator. The rendered test switches from a pending Z80 lesson to a Circuit example, verifies only the new request completes, and checks that the dialog closes once. [Machines launch ownership](../test/machine-manager-native-blocks-ui.test.mjs)
- Local DOS packages participate in Machines launch ownership. A package cancels a pending 386 boot, and starting the 386 again cancels the package before it can take over. The rendered test admits a real STORED ZIP and verifies that the latest request completes and closes the dialog once. [Machines DOS package regression](../test/machine-manager-native-blocks-ui.test.mjs)
- The latest library and hardware sweeps cover 25 launch paths, both Spectrum profiles with authored ROMs, the G-Pascal ROM, KIM-1, CP1, Microtronic, and the separate BBC BASIC TMS9918A lesson. They give a baseline for rerunning acceptance after the menu and PicoBB work. Firmware coverage remains limited to the specific images and interactions exercised. [Project, firmware, BASIC and recovery results for 4774bf1](receipts/2026-11-26-machine-workbench.tsv)
- Microtronic follow-up covers first-open source handoff from the wired lesson, switching away to an ATmega Code profile, shared Examples and program actions, and a default Controller face with room for its register and wiring sections. The focused Node tests cover board ownership and run the published circuit against the pinned engine. The rendered layout still needs qualification. [Node handoff tests](../test/microtronic-workbench-handoff.test.mjs) · [Wired circuit tests](../test/microtronic-circuit-adoption.test.mjs)
- KIM-03 now has a wired I/O regression for switching from KIM-1 to ATmega328P. It checks that the old trainer leaves the circuit, the keypad and K-1008 disappear from Controller play mode, and the saved widget layout remains editable. It also checks that detaching K-1008 hides only the display. [KIM-1 Controller binding tests](../test/kim1-controller-binding.test.mjs)
- ACE KIM now hides its saved Controller face in play mode when the session stops. Edit mode still exposes the saved widget. The pinned ROMs booted locally and the keypad write survived reset. The browser check covers the stopped face and an ordinary widget alongside it. [ACE KIM firmware and widget tests](../test/ace-kim-library.test.mjs) · [Machines browser check](../scripts/verify-ace-kim-machines.mjs)
- CP-04 places the Kosmos CP1 display and keypad in a saved Controller widget. The Code and Controller views still use one machine. Removing the widget leaves the program loaded, and adding it again reconnects the display. [Controller widget test](../test/cp1-controller-widget.test.mjs) · [Code and Controller browser check](../scripts/verify-code-c-cp1-routes.mjs)
- MACHINE-06 now preserves the CARDIAC widget placement across machine changes. An inactive face is available in Controller Edit mode. Running CARDIAC respects a face the user removed. [CARDIAC routing tests](../test/cardiac-integration-routing.test.mjs) · [Machines browser check](../scripts/verify-firmware-cardiac-browser.mjs)
- Logikus switches, lamps, and the Test button retain their signal when renamed in Controller. The saved layout keeps the link, and Add Widget recognizes renamed controls. The regression exercises legacy controls, renamed input and output, save and reopen, and release of Test on removal. [Logikus Controller regression](../test/logikus-integration.test.mjs)
- The raw Controller terminal marks historical output separately from live output. Reopening Controller restores the display without sending duplicate terminal replies. The xterm regression test covers a query split across the replay boundary. A cold-boot Linux guest passed all five terminal checks, including interrupt, history, editing, and a 4 KB paste. [Controller terminal test](../test/linux-terminal-ui.test.mjs) · [Linux guest terminal checks](../test/linux-terminal.test.mjs)
- New work should reference this roadmap and link passing checks or receipts before changing a status. Track each still-open acceptance item even when its broader feature has landed.

## Follow-up receipts

- A replacement Controller serial session starts with an empty transcript and displays its own output when it arrives. Reopening an existing session replays its saved output. The rendered regression test also verifies that a late callback from the previous guest cannot replace current output. [Controller serial session test](../test/machine-terminal-ui.test.mjs)

- The 74HC595 chaser and binary-counter lessons pass on all 22 catalog variants. The CLI reads current through the eight wired LEDs. It checks a complete chaser sweep and verifies counts 0–7 and 248–255 followed by rollover in the counter. It advances the program's counter variable between the two ranges to keep the test budget small. The [browser gate](../scripts/verify-circuit-shift-registers.mjs) selects a different target in Code and verifies that Sim drives the LEDs on the new Circuit board. The existing 6502 Wave 7 assertions about debugger integration and the Pico motor schematic comparison still require maintenance.

- Build `d708267` passed all 25 firmware-library launch checks. The Controller browser gate edited CP/M Sieve to enumerate primes below 60 and confirmed that a syntax error preserves the running guest. The signed native build includes CAD and FPGA. The same edited-source check passed against the production compiler `e992c0d`. The SDCC implementation and Linux CI are recorded in the merged [compiler PR 21](https://github.com/CrispStrobe/stc-compiler/pull/21).

- Machines uses the declared CPU to group native Circuit ROM lessons. All five shipped CrispLib W65C22 SPI and I²C ROMs appear under 6502. A comparison of the 825 existing gallery entries preserved all 72 Machines rows. [Native ROM catalog checks](../test/machine-library-circuit-programs.test.mjs)

- The Buzzer Siren CLI check verifies the connected buzzer alternates 440 Hz and 880 Hz at 500 ms intervals on all 11 catalog variants. The 6502 CRTC lesson produced a 640×256 framebuffer with the last cell populated and lit pixels at the bottom right. Fresh CLI runs also passed all 11 Button Counter and all 10 Automatic Night Light variants, including the latter on STM32F030.

- Opening a Circuit ROM lesson from Machines waits for the Circuit designer before choosing the boot route. A cold open stages the shipped CrispBASIC ROM on the wired board, leaves it paused, and drops the open when a newer selection takes over. A designer load failure reports its error before any ROM is fetched. [Starter ownership checks](../test/circuit-starter-ownership.test.mjs)
- Closing Machines cancels a pending Circuit example open through the Circuit journey. Opening the same example again starts a fresh request and can complete normally. [Rendered Machines cancellation check](../test/machine-manager-native-blocks-ui.test.mjs)

- CPU grouping and the PicoBB Controller workflow are exercised by [the Machines browser gate](../scripts/verify-machine-groups-picobb.mjs). The formatted PicoBB flash recipe and independent emulation proof are pinned at [media-lab d6f09f7](https://github.com/CrispStrobe/brickwright-media-lab/tree/d6f09f79a6c73a2fcdf7f53b75624aa01f096baf/projects/picobb-rp2040).
- Wired firmware and saved wired configurations retain the Machines request through Circuit handoff. When the firmware has reached the debugger and is still attaching, closing Machines cancels its launch and releases the pending request. [Machines cancellation checks](../test/machine-manager-native-blocks-ui.test.mjs) · [Wired firmware handoff test](../test/circuit-starter-ownership.test.mjs)
- Code overflow uses the Robots popup groups and full-width icon rows. ASM Blink 0 opens a machine selector when needed and exposes the resulting output in Controller. The browser gate exercises both launch controls, the two wired STC12 chips, wired and virtual 6502, virtual Z80, and cancellation. [Blink and overflow browser gate](../scripts/verify-asm-blink-machines.mjs)
- Build `22a9fdd` passed [the editor menu browser gate](../scripts/verify-editor-overflow-style.mjs) for Blocks, Code, Circuit, Robots, embedded CAD, and FPGA. It zooms the Blocks workspace by keyboard, verifies focus restoration, and checks languages and commands in maximized Code. It uses the pane divider to move FPGA workspace navigation into More and back, preserving the Verilog draft. The separate signed macOS test bundle launched.
- [The right-pane lifecycle tests](../test/debugger-pane-state.test.mjs) verify Controller ownership and preserved debugger identity. [The live machine browser gate](../scripts/verify-controller-machine-io.mjs) covers Linux commands and switching panes, CP/M Sieve, and current-Code precedence. [The firmware matrix](../scripts/verify-controller-machine-library.mjs) covers the library’s 25 launch paths.
- The pane lifecycle tests verify that Scratch and device views retain the Circuit designer and debugger in their own hosts. React reconciliation keeps the same designer element and running debugger across dock changes. All 20 checks passed, and deliberately mounting the designer in the Stage host failed three checks. [Pane lifecycle tests](../test/debugger-pane-state.test.mjs)
- The current host check measured CoreAudio at about 18 MiB resident. The earlier multi-gigabyte observation has no confirmed cause in this record. Keep REL-05 open.

- Build `30589c6` passed all 26 firmware-library browser launch checks and 38 focused Node tests. Its **BBC-style video on 6502** lesson under Machines → 6502 uses board pin `7dde2ff0`. The ROM boots and draws bitmap text, packed-colour bars, and the last character cell from CPU RAM. The emulator check covers all seven layouts, exact RGB decoding, and snapshot restore. The browser gate switches modes from the Controller keyboard, checks native canvas pixels and the 4:3 display, and enters and exits full screen. The virtual lesson models active pixels and the BBC memory layout through mode 6. [Firmware and model scope](../firmware/bbc-video-6502/README.md) · [Emulator check](../test/bbc-video-6502.test.mjs) · [Controller browser gate](../scripts/verify-controller-machine-library.mjs)

- Build `22a9fdd` ran the minimal `STAGE → WHEN flag clicked → say "Hello world"` script through Code → Run as MakeCode Arcade in Chromium and macOS WebKit. The check observes the compiled speech, the running simulator and its rendered pixels. The same program with show/hide variable blocks runs and reports exactly those two unsupported operations. [Code Arcade browser check](../scripts/verify-code-arcade-run.mjs)

- Machines reads the same Circuit catalog formats as the Circuit Gallery and cancels its request when dismissed. The dialog tests open a wired 6502 VDP example from a wrapped catalog and verify cancellation on Close. [Machines dialog checks](../test/machine-manager-native-blocks-ui.test.mjs)

- Build `7d2c007` puts Load example first in Code overflow and uses the short Scratch stage label. Kosmos CP1 is left-aligned in the Intel 8049 group and can launch by keyboard. Game titles drop appended editorial copy. Chromium and macOS WebKit both passed the menu check. [Code machine menu check](../scripts/verify-code-machine-menu.mjs)
- Machines keeps the selected execution path while searching. The path selector remains available when the matches belong to the other route. [Machines dialog regression](../test/machine-manager-native-blocks-ui.test.mjs)
- PicoBB now answers cursor-position queries from the same xterm parser used by Controller. The startup size probe reports the edge and restores the actual cursor, so the LittleFS line begins intact. Chromium and macOS WebKit both mounted the filesystem, saved and reloaded a program, and ran another command after leaving full screen. [PicoBB browser check](../scripts/verify-machine-groups-picobb.mjs)
- Machines search filters the three local 386 boot routes individually. The selected ZIP stays attached while switching between local media search results. [Machines dialog regression](../test/machine-manager-native-blocks-ui.test.mjs)
- Machines imports its own Export all JSON backup as a single transaction. Successful import and export clear a rejected raw DOSBox configuration when they replace the footer contents.
- Machines search matches CPU names and identifiers alongside firmware titles and recognizes the localized 8086 graphics action. Escape dismisses the dialog and cancels its pending launch.
- A saved profile stays protected from deletion during its boot. Changing a local XT floppy or an xKIM launch input cancels the previous read. xKIM requires an image before Run is available in FAT mode. [Machines dialog checks](../test/machine-manager-native-blocks-ui.test.mjs)
- The gallery uses the illustrated CAD model and shape posters with a distinct geometry icon for Shapes. Chromium and macOS WebKit decoded both images on each card, added both extensions, and verified CAD and FPGA defaults, toggle behavior, and persistence. [CAD gallery and Workspace check](../scripts/verify-cad-gallery-workspace.mjs)
- The raw DOSBox HDD boot waits for its selected configuration to finish reading, then uses the new disk geometry. Editing the import field supersedes a pending file read. An unreadable configuration keeps boot blocked until a file is read successfully or the user edits the draft. Machines requires a supported DOSBox section header in configuration files and preserves section names appearing inside imported JSON titles. A raw HDD launch replaces an active DOS ZIP launch once disk and configuration validation succeed. Selecting a replacement HDD cancels the previous raw boot while its image is still reading. [Machines dialog regression](../test/machine-manager-native-blocks-ui.test.mjs)
- DOSBox import handles CR-only line endings, quiet autoexec commands and quoted executable paths. It follows drive switches, retains explicit CPU variants, rejects false executable suffixes, and keeps host mount paths as provenance. [DOSBox import tests](../test/dosbox-quoted-paths.test.mjs)
- Media Lab imports preserve boot order, CPU settings and quirks, resolve companion files relative to the manifest, and report invalid entries by path. The CLI retains good entries when neighboring files are unreadable or malformed. Imported DOS guests on the 8088, 80186 and 80286 routes opened and read a mounted companion file. [Media Lab activation tests](../test/machine-manifest-media.test.mjs) · [CLI checks](../test/machine-manager-cli.test.mjs)
- Machine activation rejects empty boot images and companion ROMs and identifies the failing slot in download errors. DOS and CP/M accept direct companion URL references and validate mount names before fetching. DOS refuses conflicting names that differ only by case. Generated Spectrum and 65C02 screens avoid existing Controller widget names. The CLI lists boot references and companion names with sizes unread. [Activation tests](../test/bw-machines.test.mjs) · [CLI checks](../test/machine-manager-cli.test.mjs)
- Controller keyboard steering sends XT control-key sequences and reads past zero bytes. It completes accepted scans when a widget is removed, rejects callbacks from obsolete runs, and keeps overlapping keypad presses in order. The XT keyboard ROM echoed Controller input through the emulated PIC and PPI to CGA memory with steps between scans. Verify unpaced input from the rendered Controller on XT boards with a single hardware latch as part of the keyboard route audit. [Controller and XT regressions](../test/bw-machines.test.mjs)
- Code launches the current compiled file on the selected CP/M route. The real system keeps its VDP BIOS and companion files, and the shim can replace a previously selected ROM. Current Forth and DOS worksheets replace guest files using the guest’s case-insensitive names. Revoked requests discard late fetch failures, checksum results and attachment acknowledgements. [Launch regressions](../test/bw-machines.test.mjs) · [Real CP/M and VDP check](../test/cpm-lesson.test.mjs)
- Controller preserves widget identity when display names collide. A temporary VGA fallback uses a distinct name and is removed when its run ends. Invalid frames leave the last usable canvas intact, loss of signal clears pixels, and source changes update the screen even between frame counters. Removing a monitor stops polling. Restarting ignores callbacks from the previous run. [Controller video regressions](../test/machine-video-mirror.test.mjs)
- Saved Machines validates and detaches configurations before writing. Invalid copies and imports leave the library intact. Copies always get a new ID. IndexedDB serializes deletion and copying, rolls back a failed batch, retries failed opens, and closes its connection during a schema upgrade. The storage tests exercise writes through a headless IndexedDB implementation. [Saved library checks](../test/machine-store-import-atomic.test.mjs)
- Local floppy loading checks the selected file extent before hashing, identifies missing ZIP members, and keeps raw images usable when the publisher ZIP has the same size. Cancellation reaches companion downloads and stops obsolete verification. The pinned XT BIOS booted the selected image and ran its boot sector in the emulator. [Floppy and XT checks](../test/local-floppy-media.test.mjs)
- The Machines browser path can combine a local-only DOS package with its pinned FreeDOS boot image or runtime downloads. Required inputs still gate Run in restricted builds. A retired native launch stops waiting for its pending media reply, and verified desktop bytes are copied before hashing and use. [Download tests](../test/machine-guest-downloads.test.mjs) · [Machines row checks](../test/machine-manager-native-blocks-ui.test.mjs)
- DOS guest preparation detects changed file lengths, unsupported FreeDOS formats and ZIP entries that would collide on a DOS disk. Cancellation supersedes late read and checksum errors. Headless checks booted uHex on both XT and AT using a selected ZIP plus downloaded boot media, and exercised Sopwith, WDe, Relay Room and SQLite with the pinned emulator. [DOS guest qualification](../scripts/verify-dos-guests.mjs)
- Changing FreeDOS VGA media cancels a boot during local image reads and aborts any pending hosted floppy download. The profile can start the replacement immediately. BIOS-only boot likewise cancels when a selected BIOS or VGA ROM is replaced. [Machines dialog regression](../test/machine-manager-native-blocks-ui.test.mjs)
- The 386 forward-boot control runs the current Machines chooser and boot handler. It checks delayed file reads, waits for committed state, and verifies the disk geometry. The historical source still projects to the same hash. [Forward-boot control](../test/i80386-hdd-gui-actual.test.mjs)
- bw-board #778 merged as `d21d6d8b` after 15 GitHub checks passed. The merge includes #770, #776 and #777, and the patch from #765 passed 14 STC15 checks against the pinned emulator. Fixed the CARDIAC target assertion and registered the callback test in the external-input census. Closed #772 and #774 after confirming their heads were already in master. Closed #765 after confirming patch equivalence on master. [Merged supplier PR](https://github.com/CrispStrobe/bw-board/pull/778) · [Full board CI](https://github.com/CrispStrobe/bw-board/actions/runs/45947021716)
- Code accepts `DEVICE ARDUBOY` in To blocks and preserves the device through SB3 save and readback. Run Python stays on the toolbar, and the desktop NuttX and MicroPython image commands are under Run on in the overflow menu. Chromium and macOS WebKit both verified conversion, menu interaction and inline Python output. [Browser check](../scripts/verify-code-arduboy-python.mjs) · [SB3 regression test](../test/arduboy.test.mjs)
- Code readback now converts top-level Python and JavaScript statements and loose Forth commands to a green-flag script. Verified Pseudocode, Python, JavaScript, C firmware, BASIC, fe, Tcl and Forth through To blocks in Chromium and macOS WebKit. Also verified the explicit Python → Pseudo → Blocks path and that an unsupported statement leaves the loaded project in place. [Browser check](../scripts/verify-code-language-readback.mjs) · [Reader tests](../test/code-tab-language-readback.test.mjs)
- The wired 6502 browser check now adds and binds its own Controller widgets. A 16×2 LCD bound to the circuit LCD renders LCD Hello, and a new video widget bound to the TMS9918 board part matches the VDP Hello framebuffer pixels. The same run checks MS BASIC and Tali Forth input, console routing, Aurora/65, the transition to KIM-1, and Scratch Stage ownership. [6502 browser check](../scripts/verify-retro-6502-browser.mjs)
- Fresh browser runs also passed five ASM Blink machine choices, PicoBB filesystem save and reload, and the Controller Linux, CP/M Sieve, and current-Code Tcl checks. [ASM choices](../scripts/verify-asm-blink-machines.mjs) · [PicoBB](../scripts/verify-machine-groups-picobb.mjs) · [Controller and green flag](../scripts/verify-controller-machine-io.mjs)
- The bidirectional Code check ran Blocks → language → Blocks for all eight two-way Code languages in Chromium and WebKit. Each resulting program ran and produced 42. Chromium exercised all 56 directed language switches. The compiler check round-tripped all 64 source and destination combinations using the same sample. C and BASIC keep their authored source, generated Scratch BASIC preserves its no-chip mode and supported scalar names, and ASM and NQC drafts survive Code edits. The micro:bit MicroPython preview has a working export and tab return. [Code matrix](../scripts/verify-code-conversion-matrix.mjs) · [Authored source check](../scripts/verify-code-language-readback.mjs)
- REL-03 supplier evidence is green for the exact bw-board master merge `d21d6d8b`, including the test, vectors, corpus, and 80186 jobs. The current app package still uses `7dde2ff0`. [Post-merge board CI](https://github.com/CrispStrobe/bw-board/actions/runs/45948852701)
- The workbench draft absorbed the published JavaScript plan and the owned Python/JS console candidate from PR #1855. Build `5972a11` keeps the Code overflow and conversion paths and passes the full 56-switch browser matrix. Rendered Chromium and WebKit both verified Python input, Stage Stop, two sequential JS input replies, overflow Stop on a busy worker, and clean restart. The workbench ran 325 focused unit tests across Code, CARDIAC, Logikus, About, and editor menus. [Runtime plan](CODE-RUNTIME-AND-GAME-EXPORT.md) · [Rendered console check](../scripts/verify-code-console-browser.mjs) · [Upstream runtime candidate](https://github.com/CrispStrobe/brickwright/pull/1855)
- MACHINE-06 requalification passed on `5972a11`. CARDIAC ran the card deck, and its moved, removed and re-added machine widget retained the output beside an ordinary button. The Logikus browser gate passed its eight scenarios, including on-demand widgets, physical controls, truth-table safety, fault replay and narrow layouts. The same build passed all six editor overflow checks, the CAD gallery and Workspace toggles, and the Controller Linux, CP/M and Tcl workflows. [CARDIAC](../scripts/verify-firmware-cardiac-browser.mjs) · [Logikus](../scripts/verify-logikus-browser.mjs) · [Editor overflow](../scripts/verify-editor-overflow-style.mjs) · [Controller](../scripts/verify-controller-machine-io.mjs)
- Local macOS test package `5972a11` was signed ad hoc and launched. The new embedded runtime, About assets and CAD manifest match the web build. A live native Editors check found the plain Circuit label and activated Circuit. Selecting About from the native application menu opened the licence dialog and displayed build `5972a11`. Freshness remains open for the combined integration's pre-existing gallery deltas. The runtime integration changes no example files or vendor pins. [Microtronic gallery owner](https://github.com/CrispStrobe/brickwright/pull/1846)

- Chromium and macOS WebKit passed UI-08 through the Code and Circuit tabs. The browser check exercises the unread count, per-item dismissal, clear all, a failed conversion behind help, a transition from the debugger to Rift Rally on Scratch Stage, plain language labels, one-line Machine labels, and outside-click dismissal of the macOS picker. The compiled Blocks → Code → Blocks matrix still produces 42 in all eight two-way languages, and all 56 Code language switches pass in Chromium. [Menu and Stage check](../scripts/verify-compact-editor-menus.mjs) · [Code matrix](../scripts/verify-code-conversion-matrix.mjs)
- The machine-library browser pass covered DOS Tcl and Forth, BBC BASIC on CP/M with TMS9918A, PicoBB startup, TOPBENCH, a blank-workspace 386 BIOS boot, a virtual 8086 CGA preset from Machines in a blank Circuit editor, CP1, Microtronic, Night Light reseating, and Circuit zoom. MACHINE-02 still tracks separate 8088, 80186 and 80286 launch coverage. [Machine-library check](../scripts/verify-machine-library-launch.mjs)
- ARCADE-01 restored Rift Rally's independent W/S and arrow paddles and compact variable monitors. The pinned Arcade simulator returned positions of +135 and −135 for the two paddles and painted 13 colours. The browser-pointer fixture verifies topmost hit selection, a second hit after hiding the top sprite, and Scratch coordinate translation. [Rift Rally tests](../test/arcade-code-example-controls.test.mjs) · [Browser pointer test](../test/arcade-code-example-pointer.test.mjs)

- The Code and Circuit Arcade audit enumerated 68 candidates. All reached the pinned Arcade simulator across the first pass and the two compiler-fix reruns. Six named gameplay checks cover actual input, state or rendering. Each example's unsupported operations and adaptations remain in its receipt. Full gameplay parity and PyBadge's Controller bindings remain open. [Arcade audit](ARCADE-CODE-EXAMPLE-AUDIT.md)

- The next production candidate incorporates Brickwright main `99fb44979` with the qualified bw.11 CAD and Robot Lab engine, plus the scoped JavaScript task changes from PR #1855 at `b875bc6b8`. The locally installed Jolt tarball matches the lockfile SHA-512. All 115 Code execution and editor-ownership controls passed. The hosted examples-gallery check and the existing 386 workflow source-control check still failed on the inspected PR head. [CAD and Robot Lab change](https://github.com/CrispStrobe/brickwright/commit/99fb44979fc2e98e6db75cdee60fbc15c9871d08) · [JavaScript candidate](https://github.com/CrispStrobe/brickwright/pull/1855) · [Gallery check](https://github.com/CrispStrobe/brickwright/actions/runs/45965021137/job/140391536708) · [386 workflow controls](https://github.com/CrispStrobe/brickwright/actions/runs/45965021191/job/140391536745)
- Chromium and WebKit downloaded the actual Rift Rally `.mkcd` from Code and ran both independent paddles from those bytes. The 8086 production-browser proof passed local assembly, CGA pixels, typed input, 8255 output, early benchmark cancellation and target reconstruction. [Arcade export check](../scripts/verify-code-arcade-run.mjs) · [8086 check](../scripts/verify-i8086-browser.mjs)

- The production review includes the current heads of PRs #1837 and #1846–#1852. PR #1855's scoped worker changes were applied to the integration branch. PR #1833 needs its STC15 firmware delivery and teaching lessons reconciled with the newer board pin and Code ownership changes. Its current head fails hosted build and unit checks. PR #1800 remains a disabled MakeCode experiment with its full importer and guest qualification outstanding. [STC15 adoption](https://github.com/CrispStrobe/brickwright/pull/1833) · [MakeCode experiment](https://github.com/CrispStrobe/brickwright/pull/1800)
- The combined branch's hosted gallery check reported 188 stale files compared with its recorded `sb3-creator` pin. Several are locally repaired circuit and lesson files. Reconcile those fixes with the supplier tree before regenerating the vendor snapshot. [Combined gallery check](https://github.com/CrispStrobe/brickwright/actions/runs/45966221050/job/140395408882)
- The latest combined end-to-end job found missing passing CI evidence for the old `bw-board` pin `7dde2ff0`. The pin now uses qualified master merge `d21d6d8b`, which contains the old revision and the final STC15, native callback, and circuit-model updates. `npm run verify:bwboard-ci` passed for this exact commit, including the required vectors and program corpus. The 8051 teaching integration in Brickwright PR #1833 remains a separate app change. [Old combined check](https://github.com/CrispStrobe/brickwright/actions/runs/45971808906/job/140413806655) · [Passing board CI](https://github.com/CrispStrobe/bw-board/actions/runs/45948852701)
- Against the qualified board pin, 75 of 75 focused tests passed, including the shipped 6502 LCD and both video paths, the Microtronic wired I/O lesson, and 8086 video, input, and checkpoints. The Chromium CARDIAC and CP1 fixtures passed 10 and six live checks respectively. The root qualification install now pins the same xterm version as the GUI. The CP1 runner checks the built fixture so dependency optimization cannot delay the exercise during navigation. [Focused 6502 cases](../test/retro-6502-workbench.test.mjs) · [CARDIAC fixture](../scripts/verify-cardiac-lab-browser.mjs) · [CP1 fixture](../scripts/verify-cp1-runner-browser.mjs)
- The production integration also brings in `main` at `d1e76cc60` for the latest native CAD actuator playback and PR #1855 at `adfe53db0` for versioned Code documents. These document changes validate authored source identity and reject stale saves at the project-bundle boundary. [CAD update](https://github.com/CrispStrobe/brickwright/commit/d1e76cc60) · [Code update](https://github.com/CrispStrobe/brickwright/commit/adfe53db0)

- Candidate `7ae170e50` built successfully with CAD and FPGA enabled. The built CAD and Robot Lab assets matched their manifests. The browser machine-library and Code console checks passed. The separate PicoBB browser gate saved a BASIC program to LittleFS, cleared it from memory, reloaded and ran it, and verified terminal input after exiting full screen. [Machine library](../scripts/verify-machine-library-launch.mjs) · [PicoBB](../scripts/verify-machine-groups-picobb.mjs)
- MACHINE-02 now has rendered browser coverage for all five x86 selections. Imported 8088 and 80186 ROMs paint CGA text and read the `A` key from Controller in full screen. The 80186 ROM uses PUSHA and POPA. The 8088 check covers the functional 8086 core route. The 8086, 80286, and 80386 Debugger selections boot their BIOS, paint Controller video, and enter and exit full screen. [Imported firmware](../scripts/verify-imported-machine-profiles.mjs) · [BIOS launch](../scripts/verify-x86-debugger-picker.mjs)
- The 8051 emulator pin now matches the board adapter's checkpoint build `0x80510103`. The exact upstream WASM and JavaScript hashes matched. All 11 oscillator, checkpoint and serial tests passed, including a complete SDCC-compiled guessing game. All eight supplier firmware checks passed with the same local WASM, covering ADC, 1T and 12T Timer0 interrupts, and the STC15 hourglass. The six teaching lessons and their app delivery remain in PR #1833. [App checks](../test/b11-8051-serial-input.test.mjs) · [Pin recipe](../scripts/sync-emu8051-wasm.mjs)
- Chromium also exercised the STC12C5A60S2 Blink 0 workflow using the rebuilt WASM served into the existing production frontend. The green flag and Assemble & Run both drove repeated pulses on P1.0. [Blink check](../scripts/verify-asm-blink-machines.mjs)
- The CP1 connector check now passes against Circuit UI `d9e0982aa`. Build Machine requests retained firmware autostart only on the 6502 bench. CP1 keeps its extractor configuration and ROM handling. The Chromium connector check passed all 13 observations, including 40 contacts in each orientation and both ROM upload cases. The React 16 shared-runner fixture passed all six observations, and the focused CP1 and 6502 app suite passed all 42 tests. [Circuit UI fix](https://github.com/CrispStrobe/bw-circuit-ui/commit/d9e0982aa186bb1d75406367e7e57803c03fd8ad) · [Shared-runner fixture](../scripts/verify-cp1-runner-browser.mjs)
- The 386 HDD snapshot harness now supplies terminal lifecycle state required by the real runner methods it executes. All 67 snapshot and download checks passed locally, including the four cases that previously failed before reaching their assertions. [Snapshot harness](../test/debug-runner-hdd-snapshot.test.mjs) · [Download checks](../test/i80386-hdd-download.test.mjs)
- The additional STC15 circuit run finished with all five tests passing against the vendored WASM. It verified hourglass current and ghosting, the clock's wired seven-segment display, both ADC input extremes, and RTC rollover through the physical circuit. [Supplier suite](https://github.com/CrispStrobe/bw-board/blob/d21d6d8b819263eb08231134b7556efa82289a90/test/bw8051-1-circuits.test.mjs)
- The gallery and compiler freshness comparisons now match supplier `a1948b232`. Its workbench branch starts from the previously adopted pin and carries back the exact repaired gallery files and the existing Arduboy and generated BASIC compiler changes. The comparison found zero differences across 6,112 gallery files and every mapped compiler file. The supplier regression run had 7,390 passes, zero failures, and 1,435 skips for missing sibling inputs. A repeat CLI check passed the Arduino Uno servo sweep, including the full travel and 0.5, 1.5, and 2.5 ms pulses. The LED hourglass passed startup and its behavior recheck timed out locally. Its prior functional receipt remains linked above. [Gallery source](https://github.com/CrispStrobe/sb3-creator/commit/ff9a0623) · [Compiler source](https://github.com/CrispStrobe/sb3-creator/commit/a1948b232fd27e0076882bd864695e385f477910)
- The current LM358 model puts the multimeter amplifier at 88.58 mV at half load travel. The lesson and gallery guide now teach the gain slope, input-bias offset and full-travel clipping in place of the old zero-bias result. All 14 Wave 2 bench tests passed, and the multimeter CLI passed startup and its declared voltage measurement. The gallery and compiler both match supplier `1b414786`. The local full corpus run passed 16 of 17 tests. Ten benches exhausted the existing 15-second measurement budget during the catalog-wide test. [Wave 2 measurements](LESSON-REVIEW-WAVE-2.md) · [Gallery guide](../overlay/scratch-gui/examples/76-multimeter/EXPECTED.md)
- The voltmeter and ammeter now have offline AVR images rebuilt from the repaired example programs. The image survey handles Logikus lessons that open native presets. All 17 image tests passed. The CLI exercised the program and display at three settings on all nine voltmeter and nine ammeter variants, including the display units. [Image provenance](../overlay/scratch-gui/static/lesson-images/manifest.json) · [Image tests](../test/shipped-lesson-images.test.mjs)
- The machine media audit accounts for the production catalog and two test fixtures. All 16 fetch-pinning tests passed. The debugger harness now runs the shared runner's current terminal and teardown methods. All 27 ESP32-S040 host tests and all six ROM handoff tests passed, including a wired 6502 boot that passes the declared ROM to the designer once. [Fetch audit](../test/fetch-pinning.test.mjs) · [ESP32 host tests](../test/esp32s040-host.test.mjs) · [ROM handoff tests](../test/example-rom-autoload.test.mjs)
- The previous hosted build also failed the independent SPIKE gate. The previous full unit run has additional failures in CPX docking, Code and project import, notices, and browser wait accounting. These remain release qualification items on the combined draft. [Hosted build](https://github.com/CrispStrobe/brickwright/actions/runs/46014563749/job/140562226511) · [Hosted unit shard](https://github.com/CrispStrobe/brickwright/actions/runs/46014563749/job/140562226681)
- The bundled STC15 emulator passed the multimeter firmware-to-display test for volts, amps, temperature and MODE cycling. The local GUI built with CAD and FPGA enabled. Shared Chromium checked both updated English hints and opened the multimeter project, then passed all nine 6502, KIM-1 and Scratch Stage checks. The local build started from `4a912db` with the lesson corrections in the working tree. Its emitted offline AVR image files match the rebuilt assets byte for byte. Hosted qualification tracks the committed branch. [6502 browser checks](../scripts/verify-retro-6502-browser.mjs) · [Multimeter firmware test](https://github.com/CrispStrobe/bw-board/blob/d21d6d8b819263eb08231134b7556efa82289a90/test/multimeter-chain.test.mjs)
- The independent SPIKE gate now checks the current inline and overflow buttons and prints TAP failure names in CI. All 262 SPIKE tests passed. The focused CPX, MakeCode import, native confirmation, and LT1001 checks passed alongside the SPIKE Code controls. The CPX restore test executes the current dock initializer with and without an active CPX program. Shared Chromium on the existing local build passed all ten CPX checks and all 30 circuit-rendering checks, including the DIP artwork and physical LT1001 solve. Circuit fixture loading now waits for the published model. The browser wait census passes at 120,080 ms of unconditional CI waits. [SPIKE suite](../scripts/verify-independent-spike.mjs) · [CPX check](../scripts/verify-cpx-circuit-face.mjs) · [Circuit-rendering check](../scripts/verify-circuit-rendering.mjs)
- The DOS, CP/M and free 386 BIOS provenance records now follow bw-board `d21d6d8b`. The admission tool verified the retained binaries and construction inputs before updating the pin. The notices cover the two pinned MPL extensions and both video ROMs. All 22 notices checks passed, and the BBC-style 6502 ROM rebuilt byte for byte. Hosted qualification on the combined draft remains open. [Binary admission](../scripts/admit-static-provenance.mjs) · [Third-party notices](../THIRD-PARTY-NOTICES.md)

- The media-lab audit recorded 31 manifests. Under 8086, Machines now runs three reviewed ACK DOS programs from immutable media, each with a SHA-256 and the linked BSD-3-Clause licence. Shared Chromium verified their actual Controller output. The 8086 DOS service layer also reproduced the upstream Pascal clean-up message after the correct primes. [Media inventory](MEDIA-LAB-LIBRARY-ROADMAP.md) · [Browser launch checks](../scripts/verify-machine-library-launch.mjs)

- Controller, machine-screen, debugger session and divergence, Blink target and local 386 media labels now use the English and German tables. The localisation and Machines suites passed alongside fetch pinning. The debugger, Code ownership and Logikus focused regressions passed.
- A Chromium check with an English browser selected German through Settings, opened Machines, verified the translated 386 local-media controls and the ACK Pascal licence link, and launched Pascal into a Controller terminal with a German fullscreen control. Machines now reads the same active app locale as Controller. [Rendered check](../scripts/verify-machine-library-launch.mjs)

### Machine-filtered Code tabs and BASIC profiles

- Filter the Code tabs and language menus by the selected machine and preserve
  authored source when its tab is out of view. Keep Scratch stage as the
  general-purpose authoring target.
- Offer only matching BASIC runtimes in the profile selector. PicoBB source
  runs through the pinned RP2040 UART firmware with its output in Controller.
- PiccoloBASIC and Stefan’s BASIC have separate Pico profiles and drafts.
  Stefan’s BASIC runs numbered listings and accepts live input in Controller.
  Track transport, dialect, firmware and Code execution qualification in [the language matrix plan](LANGUAGE-DEVICE-MATRIX-PLAN.md#code-when-a-machine-is-selected).

- The Pico BASIC actions in Code offer the selected BOOTSEL image and a
  prompt-paced UART transfer to Controller. Physical-board qualification
  still requires a Pico and a 3.3 V USB-to-UART adapter.
- Stefan’s BASIC supports LittleFS save, catalog, reload, and simulated
  reruns. The firmware initializes erased flash and keeps a nonblank
  unmountable partition intact until an explicit format.
- A saved Brickwright project and its history carry the simulated Pico flash
  filesystem for PicoBB, Stefan’s BASIC and PiccoloBASIC. Restoring a
  project gives each interpreter its saved disk when the matching firmware
  boots.
