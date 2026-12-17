# Reusable emulator packages

Keep the existing suppliers as the source of truth. Start with versioned
packages and documented entry points in bw-board and bw-circuit-ui. Give a
module its own repository when it has an independent release cycle, a useful
consumer outside Brickwright, and a dependency graph that stands on its own.
Brickwright should consume the same released artifact as those consumers.
The Media Lab supplies versioned media manifests and source provenance.

## Candidates

| Order | What exists | First standalone deliverable |
| --- | --- | --- |
| 1 | W65C02 and documented-opcode NMOS 6502 cores | Bus callback API and a CLI that runs a redistributable ROM fixture. Next expose a functional 6502 bench and a KIM-1 monitor profile. |
| 2 | Instruction-stepped Z80 core, Z80 bench, CP/M and Spectrum machine support | Core API and CLI, then a CP/M serial profile and Spectrum screen/input profile. Keep the optional floooh/chips cycle backend separately declared. |
| 3 | Functional 8086/8088, experimental 286 and 386 AT machines, and the 386 worker session | Headless PC runner with media slots, keyboard, screen capture, terminal I/O and disk export. Add a standalone PC player over the same worker API. Report coverage per CPU and profile. |
| 4 | CARDIAC, MCS-48/8049 with Kosmos CP1, and TMS1600 with Busch Microtronic | Small standalone trainers. Provide program loading and stepping in the CLI and the corresponding card tray, keypad or display in an embeddable player. Keep optional firmware packages separate. |
| 5 | Circuit engines and device models in bw-board, with board authoring in bw-circuit-ui | CLI for circuit validation, simulation and signal capture, plus an embeddable editor. Start with shared VIA, ACIA, UART, video and timer devices. Keep circuit-owned clocks and buses in the wired API. |
| 6 | RV32 core and machine, UART, interrupts, timer and virtual block device | Deterministic execution API and serial CLI using a bare-metal fixture. Add a Linux serial/disk profile once its separate guest-image contract passes. |
| Later | Game Boy and Game Boy Color candidate | Qualify DMG first and CGB second using the [Game Boy integration roadmap](../notes/game-boy-integration.md). |
| Later | AVR, 8051/STC, RP2040, ESP8266 and LabWired adapters | Publish a stable adapter contract over the existing suppliers. Record each supplied engine and firmware license. Take NES and Amiga through their own supplier qualification before advertising reusable targets. |

Keep a CPU-only package distinct from complete computers. Publishing a CPU
API does not require bundling its ROMs, device graphics, disks or operating
system. A functional machine owns its configured peripherals. A wired machine
takes memory, I/O and timing from the circuit and must detect disconnections.
Expose these as explicit capabilities, with independent tests for each mode.

## Public surfaces

- **API.** Begin with JS/TypeScript exports for reset, bounded stepping, state,
  memory and bus callbacks. Add versioned machine capabilities and media
  slots. Keep worker transport, frame production and input at the machine
  boundary. Expose a C or WASM ABI only for a qualified portable backend.
- **CLI.** Run an authored program or load a manifest with explicit limits.
  Offer scriptable input, standard output for guest output and an optional
  machine-readable result. Keep media acquisition explicit. Ship one fixture
  and a reproducible invocation with each package.
- **GUI.** Provide a small embeddable emulator or trainer. Use the same
  session API for Controller integration and the standalone demo. Reuse
  bw-circuit-ui for circuit-authoring surfaces. Keep Brickwright's project
  format and editor outside the emulator package.

## Standalone delivery

Publish the engine as an ESM package with explicit exports and TypeScript
declarations. Keep the CPU and functional machine modules independent of
host filesystem, console and worker APIs. A thin host supplies I/O and a
clock. The CLI, a browser page and Brickwright all use the same public
session contract and guest fixtures.

| Deliverable | Initial build path | Qualification |
| --- | --- | --- |
| JavaScript library and browser demo | Versioned ESM package and browser build with a Web Worker for machine sessions | Install in a clean Node project and a plain browser page. Keep optional firmware and disks in separately verified packs. |
| Desktop CLI | Bundle the Node CLI, then package the Node runtime and its worker assets. Evaluate Node single-executable applications for a one-file download. | Run without a system Node installation. Prove worker loading, media paths, file permissions, keyboard, deterministic stop and exit status after relocating the release. |
| Compact desktop CLI | Prototype a dependency-free 6502 or Z80 CLI using QuickJS and a small host adapter. Use `qjsc` and the target compiler to generate an executable for each target. | Measure binary size, startup and sustained execution against Node. Check terminal behavior and the same CPU/guest fixtures. Pin the QuickJS compiler and runtime together, as its bytecode is version-specific. |
| Desktop graphical player | Reuse the browser player under Tauri, including display, keyboard, optional audio and explicit media open/save | Package and sign per platform. Test a clean install and all relevant input/display features on each qualified system. |
| Native embedding | Evaluate a C ABI or WASM package for a qualified portable core when a consumer needs it | Version the ABI, verify bounds and timing, and compare the same guest and trace fixtures with the JavaScript engine. |

Targets start with macOS arm64, Linux x86-64, and Windows x86-64. Add macOS
x86-64, Linux arm64 and Windows arm64 where builds and clean-machine checks
are available. Keep Linux libc compatibility explicit. A download matrix
contains target-specific binaries from a shared source revision alongside
their checksums and notices. Release builds run on demand after the relevant
source checks, with target-system smoke tests before publishing.

QuickJS provides its own host interfaces. Replace Node-specific imports
through an adapter and bundle dynamic modules deliberately. The existing
386 worker uses a Node adapter today, so begin with the Node package
there. QuickJS is a size and portability experiment for small cores, with
throughput measured separately. Tauri hosts the graphical player on the
platform WebView and keeps the CLI independently installable.
[QuickJS documentation](https://www.bellard.org/quickjs/quickjs.html)
[Node single executable applications](https://nodejs.org/api/single-executable-applications.html)
[Tauri distribution](https://v2.tauri.app/distribute/)

### Runtime comparison

Use Node/V8 as the baseline for existing machine workers. Test Bun's
JavaScriptCore with the identical ESM core and guest. Its bundled executable
is also a CLI delivery candidate after worker and media loading are checked.
Bun's experimental ahead-of-time mode is a separate benchmark arm. Deno's
default V8 build is another packaging path. Its QuickJS target is
experimental.
[Node and V8](https://nodejs.org/learn/getting-started/the-v8-javascript-engine)
[Bun runtime](https://bun.com/docs/runtime)
[Bun compiler](https://bun.com/docs/compiler)
[Deno compile](https://docs.deno.com/runtime/reference/cli/compile/)

Measure cold startup and binary size separately from sustained guest
throughput, CPU time, memory and I/O responsiveness. Use matching program,
media and runtime configuration, and compare paused registers, memory and
visible output before interpreting timings. Audit the complete standalone
binary before publishing, including Bun's statically linked LGPL
JavaScriptCore and any source or relinking obligations that apply.
[Bun license and linked libraries](https://bun.com/docs/project/license)

### Porffor native experiment

Porffor is an MIT-licensed ahead-of-time JavaScript compiler that emits C
or builds a native executable. Evaluate the unchanged W65C02 core with a
synchronous RAM and ROM harness before trying Z80. Pin the compiler
revision, preserve the generated C and record executable size, startup,
CPU time and conformance against Node/V8. Verify instruction and bus
traces, interrupt delivery and fault behavior before broadening the
host surface. Include a clean build and run for every advertised target.
[Porffor repository](https://github.com/CanadaHonk/porffor)
[Compiler and compatibility documentation](https://porffor.dev/docs)

Porffor's current documentation lists macOS and Linux on x64 and arm64,
with the compiler under WSL on Windows. Establish native Windows output
with a real target build before promising a Windows release. Its partial
worker support and missing WebAssembly runtime leave the existing 386
worker and optional Wasm acceleration outside this pilot. A qualified pure
CPU build can still be useful as an independently installable CLI.
[Porffor platform and runtime limits](https://porffor.dev/docs)

## Standalone package and runtime roadmap

| Task | Scope | Done when |
| --- | --- | --- |
| EMBED-0 | Audit files, dependencies and ROM rights. Pick the supplier repository and stable boundaries. Decide whether new first-party files use MPL 2.0. | The release has a per-file license inventory, notices, redistributable fixtures and a source-delivery record for covered binaries. |
| EMBED-1/2 | Release 6502/65C02 first, then Z80. Package KIM-1, CP/M and Spectrum as optional machine profiles with separate media. | The standalone consumer and Brickwright install the same release and pass the corresponding CPU and machine fixtures. |
| EMBED-3/4 | Use the x86 worker for the PC runner. Apply the package boundary to the trainers, circuit tools, RV32 and MCU integration adapters. | Each advertised surface passes its own headless, display/input, or wired execution checks. |
| EMBED-5 | Expose ESM and TypeScript entry points, a scriptable CLI, and a browser Worker. Share a bounded session contract across integrations. | A separately installed consumer can step, reset, read state and supply memory or media. Versioned result schemas support parity checks. |
| EMBED-6 | Package the existing Node/V8 path. Compare Node single executables and Deno compile with V8 for the portable CLI. | macOS arm64, Linux x86-64 and Windows x86-64 binaries are independently installed, relocated and run on their own target without a separately installed runtime. Worker and media files are exercised when included. |
| EMBED-7 | Benchmark Bun/JavaScriptCore and compact QuickJS. Keep Bun's AOT mode a separate candidate and treat Deno's QuickJS path as experimental. | Publish matching CPU/guest results, binary size, startup, sustained process CPU, memory and responsiveness, plus the bundled-runtime license review. |
| EMBED-8 | Compile the unchanged W65C02 and then Z80 core with Porffor, first with a synchronous RAM/ROM harness. Preserve emitted C and compiler identifiers. | A native pilot passes the CPU conformance suite for its claimed coverage, matches the reference bus/interrupt traces, and builds and runs on each claimed target. Native Windows proof is separate from WSL. |
| EMBED-9 | Package the embeddable browser GUI and Tauri player. Keep firmware packs separately versioned and build releases on demand. | Screen, input, and optional sound match the CLI/API session. Target checks cover signing, notices, checksums and installation. Add macOS x86-64, Linux arm64, Windows arm64 and mobile only after their own checks. |
| EMBED-10 | Compare runtime and emulator changes on FreeDOS boot and DIR, TOPBENCH and Whetstone. Observe CPU-owned worker boundaries and report simulated time per wall second. | Repeated paired runs agree on the guest state and work completed. Publish raw timings and separate cold startup from sustained guest CPU use before picking a default. |

The EMBED-5 package candidate, `@crispstrobe/cpu-cores`, now builds as a
16.3 kB local npm tarball with no runtime dependencies. A separate offline
installation reproduced both CPU probe traces and resolved the packaged
TypeScript declarations. Version 0.2.0 adds the installed `bw-cpu-run`
command for bounded W65C02, NMOS 6502 and Z80 raw ROM execution. Its
offline install checks covered guest stop states, instruction budgets,
RAM inspection and invalid inputs. Version 0.3.0 adds a module Worker
with bounded run requests, snapshots and reset. The Worker and CLI share
raw ROM execution. Deno ran the Worker from a fresh tarball install
and resolved the message types. Deno and a windowless macOS WebKit
view reproduced the CLI's Z80 result. Other browser engines and a
registry release remain open.
Version 0.4.0 adds the EMBED-9 static browser ROM runner for the
same Worker. It ships built-in CPU demos, local ROM loading, step
and batch run controls, reset, register and cycle output, and a RAM
inspector. The installed page passed desktop and narrow viewport
checks in macOS WebKit. Brickwright exposes this package in **Machines → CPU ROM runner**.
The app stages the pinned static files during integration and GUI builds.
After staging, the runner loads its Worker and ROM locally. The macOS WebKit
smoke test exercised the staged runner in an iframe. Desktop installation and
additional browser engines remain open.
[Package interface, CLI, Worker and browser runner](https://github.com/CrispStrobe/bw-board/blob/f19506a8648d6d8dbeed190ebde606b2a18267cc/docs/PORTABLE-CPU-PACKAGE.md)

The EMBED-5/6 CPU fixture now matches on Node and Deno and in relocated
macOS arm64 standalone binaries built with both runtimes. This is the first
target receipt for this fixture. Linux and Windows qualification remain open.
[Portable 6502 fixture and build commands](https://github.com/CrispStrobe/bw-board/blob/532bccec7fd715b97c95a75d6403e14459b1e148/docs/PORTABLE-6502-PROBE.md)

The Z80 CPU fixture produced identical traces on Node, Deno and Bun.
Relocated Deno and Bun executables matched the same result on macOS arm64.
Bun also ran the W65C02 and NMOS 6502 fixture in source and standalone form.
This adds a JavaScriptCore compatibility check for EMBED-7. Sustained
benchmarks and the Z80 machine profiles remain open.
[Z80 and Bun qualification](https://github.com/CrispStrobe/bw-board/blob/c6fbdbcd58f808856cdd67e406191ffe0fcf5aad/docs/PORTABLE-Z80-PROBE.md)

The same CPU fixtures now cross-build from macOS for GNU/Linux x86-64
and Windows x64. Both Linux executables exited successfully in a diskless
Debian 13 guest and matched the reference traces byte for byte. Windows
has PE32+ build evidence. Its runtime and installation checks remain open
under EMBED-6.
[Cross-build commands and Linux execution evidence](https://github.com/CrispStrobe/bw-board/blob/d9e029e5760e3f4068d870dcd426970b4590689c/docs/PORTABLE-CPU-TARGETS.md)

The EMBED-8 macOS arm64 pilot now builds both CPU probes with Porffor alpha
27. The relocated 6502 and Z80 executables matched the Node traces. Two
emissions of each C file were identical, and a direct Clang build of that C
also matched. Native executable sizes were 697,088 bytes and 548,128 bytes
respectively. This covers the authored CPU fixtures. Wider conformance,
throughput and more platforms remain open.
[Porffor build commands and trace evidence](https://github.com/CrispStrobe/bw-board/blob/3e699ef422c1ea704d6f0ad8336cb6c76f626bac/docs/PORTABLE-CPU-PORFFOR.md)

For EMBED-7, both QuickJS CPU probes now match the reference traces as
relocated macOS arm64 standalone executables of about 1.05 MB each. Three
runs of fixed W65C02 and Z80 instruction loops matched final state and work
across Node, Porffor and QuickJS. Median whole-process CPU time was 211 ms
for Node, 577 ms for Porffor and 4,230 ms for QuickJS. These measurements
cover the fixed loops. Real guest throughput and input responsiveness
remain open.
[QuickJS builds and runtime comparison](https://github.com/CrispStrobe/bw-board/blob/472e2fd284f870832281736121ec601759114aa1/docs/PORTABLE-CPU-QUICKJS.md)

EMBED-6 now has a manually triggered Windows x64 check that builds and
executes both standalone binaries with their runtime dependencies off PATH.
The first run is pending.
[Windows probe run](https://github.com/CrispStrobe/bw-board/actions/runs/49640643845)

The initial FreeDOS byte-immediate comparison matched all four guest results.
Its two timing pairs disagreed on whether the candidate saved CPU under a
changing host load. Use the same probe for the quiet-host follow-up.
[FreeDOS comparison and probe](https://github.com/CrispStrobe/bw-board/commit/944c79aa77ec86a511d0fb0c19c7f8730ff332ba)

The first EMBED-3 CLI runs the functional 386 Worker from a bw-board checkout.
It accepts local BIOS, floppy and ATA media, schedules raw keyboard and COM1
input, streams serial output, and saves the display, floppy and final state.
The Bochs legacy BIOS booted an authored floppy in the VGA profile and emitted
its marker. All 15 focused CLI and Worker tests passed on macOS arm64 with
Node 22.
[386 PC runner usage](https://github.com/CrispStrobe/bw-board/blob/76bc444ce0c803758e62501959b531be0918982a/docs/PORTABLE-386-PC-RUNNER.md)

The independent functional package `@crispstrobe/pc-emulator@0.1.0`
builds as a 610 kB tarball with browser and Node Worker APIs, TypeScript
declarations, the same CLI and two optional WASM modules with their sources.
A clean offline Node 22 installation matched UART, registers and RAM across
the CLI and API fixture runs. Windowless macOS WebKit ran the installed
Worker with and without WASM initialization. Deno resolved both type exports.
Registry publishing and standalone binaries remain open.
[386 PC package and installation commands](https://github.com/CrispStrobe/bw-board/blob/21717f13149fdce46f0e8a5a0f79d50fde0a628c/packages/pc-emulator/README.md)

Version 0.2 adds a static 386 player to the installed package. It uses
the functional Worker for local BIOS and disk boot, CGA/VGA display,
keyboard input, serial output and floppy export. Brickwright opens the same player
from **Machines → 386 PC player**. Integration and GUI builds stage its
digest-verified files from the exact bw-board revision. Once staged, the
player loads its Worker and locally selected media without a network request.
The windowless WebKit probe exercised the staged player in the rendered
Machines dialog using a fixture machine store and a timer for display
refresh. Native installers remain open.
[386 browser player and test commands](https://github.com/CrispStrobe/bw-board/blob/fe4793ecbbbb049c38fe9de44020c56eabb02753/packages/pc-emulator/README.md#browser-player)

Version 0.3 adds ASCII line input to the standalone player's COM1 panel.
The Worker refuses a byte while the UART buffer is full so the browser can
retry without overwriting unread input. A windowless WebKit probe verified
full-buffer retry, pause, discard and reset. Brickwright pins the same revision.
[COM1 input and test instructions](https://github.com/CrispStrobe/bw-board/blob/eda40ad5e3c12325eeb1c02f8f44b4b2d6aee385/packages/pc-emulator/README.md#browser-player)

Version 0.4 adds relative PS/2 pointer input for VGA guests in the standalone
player and Brickwright's Machines dialog. The browser probe verified guest
motion, short clicks, and button release when focus left the player. A guest
that has yet to enable the mouse can still receive keyboard input.
[PS/2 player usage and tests](https://github.com/CrispStrobe/bw-board/blob/d49ad607ba27fb2fad9a2c45331bc66ed321f960/packages/pc-emulator/README.md#browser-player)

Version 0.5 adds ATA hard disk export to the player, Worker API and CLI.
The Worker reuses the stopped and idle snapshot checks. The browser test
verified that an active transfer produces no download and that a completed
guest write is present in the exported image. CLI output requires a new file.
[ATA disk export usage](https://github.com/CrispStrobe/bw-board/blob/7ef13daeb27a461a9b26c5ea412e8cce26872699/docs/PORTABLE-386-PC-RUNNER.md)

Version 0.6 accepts an explicit heads-by-sectors layout for raw ATA disks
and derives cylinders from the image size. In VGA mode the BIOS receives
that geometry. Custom-layout downloads record the layout in the filename.
Bochs BIOS booted and read sectors with 8x32 and 16x63 layouts and booted
the exported 8x32 image again.
[ATA layout usage and BIOS fixture](https://github.com/CrispStrobe/bw-board/blob/2391dc3ad7b1ae54cdf2f07af4a150627939bafa/docs/PORTABLE-386-PC-RUNNER.md#bios-layout-check)

Version 0.7 adds **Run demo** in the standalone player and `--demo` in
the CLI. Both boot an original AT/CGA ROM without local media. The guest
renders a keyboard scan-code display and echoes COM1 input. The browser
probe verified that reset boots the same demo again.
[Built-in 386 demo usage](https://github.com/CrispStrobe/bw-board/blob/91e14dcd4540795bdb6e56eec8e56e31430584a8/packages/pc-emulator/README.md#browser-player)

Version 0.8 adds a boot-order selector for the VGA profile and the CLI's
`--boot-order` flag. Real Bochs BIOS runs covered both orders with both
drives mounted, plus fallback from an absent floppy or unbootable hard
disk. The browser probe verified the guest saw the selected order after
boot and reset.
[Boot priority usage and BIOS checks](https://github.com/CrispStrobe/bw-board/blob/cb7880e356059e9b02afe01946f5e435b1e2bebf/docs/PORTABLE-386-PC-RUNNER.md#boot-priority-check)

Version 0.9 adds `bw-pc-serve` to the standalone npm package. It serves
the player at a loopback URL and chooses a free port by default. Offline
installation and windowless WebKit checks exercised the installed launcher.
All 96 browser assets retained their existing Brickwright pin digests.
[Standalone launcher usage](https://github.com/CrispStrobe/bw-board/blob/51176ae4581cee8c1e9ff453206070ba5af4b81f/packages/pc-emulator/README.md#browser-player)

Version 0.10 adds **Type into guest** under the screen in the standalone
player and Brickwright's Machines dialog. It sends printable ASCII as US
keyboard scan codes, with optional Enter and on-screen navigation keys.
The installed browser test verified the bytes received by the guest.
[Guest keyboard usage](https://github.com/CrispStrobe/bw-board/blob/f739d8993ff0d85ea7ec0973705c971bd401ea68/packages/pc-emulator/README.md#browser-player)

Version 0.11 adds **Change floppy** to the standalone player and the
player in Brickwright's Machines dialog. Use **Save floppy** first to
keep guest writes, then choose a new image and select **Mount in A:**.
The guest continues from its current state and sees the drive's disk-change
signal. The player refuses a swap while the floppy controller is busy.
[Live floppy usage](https://github.com/CrispStrobe/bw-board/blob/49cceadfb5cf9268e62c126000195cc35cfdc7ab/packages/pc-emulator/README.md#browser-player)

Version 0.12 adds **Eject floppy** under **Change floppy**. An idle floppy
can be removed without rebooting, and the guest sees an empty drive.
Reset cancels unfinished floppy I/O and keeps the current media.
[Floppy eject and reset usage](https://github.com/CrispStrobe/bw-board/blob/b40a384387bca8a984d7028c953c13befc0907c4/packages/pc-emulator/README.md#browser-player)

Version 0.13 adds **Write-protect floppy** to the boot form and **Change
floppy** controls. The guest sees a write-protected disk for the selected
mount, including after reset. The standalone CLI exposes the same option
as `--floppy-read-only`.
[Floppy write-protection usage](https://github.com/CrispStrobe/bw-board/blob/4d8334253ac4f3b15e3adb5c4c894684ecad23ba/packages/pc-emulator/README.md#browser-player)

Version 0.14 adds **New FAT12 floppy** under **Change floppy**. Pick a
capacity of 360, 1200 or 1440 KiB to mount an empty DOS data disk. Use
**Save floppy** to export it. The CLI accepts `--blank-floppy KIB`.
[Blank floppy usage](https://github.com/CrispStrobe/bw-board/blob/4ecd5bb8a93c2d10c119746834cb5b9d339f7d0d/packages/pc-emulator/README.md#browser-player)

Version 0.15 adds **Files for new floppy**. Pick local files with DOS
8.3 names before creating the FAT12 disk. The guest sees them in the root
directory under uppercase names. The CLI accepts repeatable
`--floppy-file FILE` with `--blank-floppy KIB`.
[Floppy file import usage](https://github.com/CrispStrobe/bw-board/blob/93448110214583fe8d55d24ecdab5863c11fd814/packages/pc-emulator/README.md#browser-player)

Version 0.16 adds **Browse files** and **Download file** in **Change
floppy**. The player reads the idle FAT12 disk into a snapshot and lets you
download individual root files with ASCII DOS short names. Browse again
after the guest saves to see the new contents.
[Floppy file download usage](https://github.com/CrispStrobe/bw-board/blob/90858748de18963b3e6d1e3d89fffbf08bce9185/packages/pc-emulator/README.md#browser-player)

Version 0.17 protects guest floppy writes during disk changes and new
boots. Use **Save floppy** to download the current revision or select
**Allow discarding unsaved floppy writes** before changing disks. The
permission applies to the displayed revision.
[Floppy write guard usage](https://github.com/CrispStrobe/bw-board/blob/1c1fef6e5a097ef41b48d97cd31f41988bfc82f3/packages/pc-emulator/README.md#browser-player)

Version 0.18 protects pending or unsaved ATA hard-disk writes when
starting another guest. Finish the guest's disk activity and use
**Save hard disk**, or explicitly allow the hard-disk writes to be discarded.
[Hard-disk write guard usage](https://github.com/CrispStrobe/bw-board/blob/7534ad01d5f3d2921ef8f8309b3a376754817096/packages/pc-emulator/README.md#browser-player)

Version 0.19 keeps the current guest until a replacement Worker starts.
A failed setup restores the guest's run or pause state and retains its
console and mounted media.
[Replacement boot behavior](https://github.com/CrispStrobe/bw-board/blob/6c7d630f8e89f559166fb9d60da6c23ce8463c47/packages/pc-emulator/README.md#browser-player)

Version 0.20 adds **Cancel boot** while the player reads boot media or
starts the replacement Worker. The current guest returns to its prior
run or pause state.
[Boot cancellation usage](https://github.com/CrispStrobe/bw-board/blob/6fbc0250a4b8d52dcad7facbe33f8d73627a45a2/packages/pc-emulator/README.md#browser-player)

Version 0.21 adds a **Speed** selector to the 386 browser player. The
scheduler uses elapsed frame time and offers 0.5×, 1×, 2× and 4× pacing
with a bounded amount of guest work per display frame.
[Portable player speed control](https://github.com/CrispStrobe/bw-board/blob/e97123019fd49e2bcd73cadb2618bec779f22f40/packages/pc-emulator/README.md#browser-player)

Version 0.22 fixes a missed breakpoint in the opt-in 386 WASM backend
when a batch returns to the address where execution resumed. The functional
Worker uses the interpreter directly for 16-bit guest code. The browser
player keeps the interpreter default and supports ATA master export.
[Portable 386 execution notes](https://github.com/CrispStrobe/bw-board/blob/61dc7fd493ee0bc261ccaeb5d9f3bb176ebb28c5/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.23 adds **Execution → WASM blocks (experimental)** to the 386
player's boot form. The CLI accepts `--native-blocks`. Both execution
backends export the ATA master from a paused guest with an idle drive.
WASM accelerates eligible 32-bit code. The interpreter remains the default.
[Portable 386 WASM and export usage](https://github.com/CrispStrobe/bw-board/blob/da4e0058a024a069aeecfa9913f4cae11af371a1/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.24 shows actual WASM steps and batches in **Execution statistics**
below the 386 screen. The CLI's `--report FILE` records the execution mode,
WASM counters, elapsed simulated time, wall time and ratio to real time.
[Portable 386 measurements](https://github.com/CrispStrobe/bw-board/blob/726187fc2755c31db993079b88c4e0a7e5256134/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.25 reads plain 386 option ROM, BIOS and extended RAM pages
directly after resolving aliases. VGA and memory-mapped device reads
retain their device behavior. The 16-bit VGA-profile register loop ran
about 20% faster in the local interpreter benchmark.
[Portable 386 interpreter measurements](https://github.com/CrispStrobe/bw-board/blob/9d84c08608bde8a2b8b6c414523fada0adb13efb/docs/PORTABLE-386-PC-RUNNER.md#interpreter-rom-and-ram-read-throughput)

Version 0.26 invalidates cached WASM decode misses when the guest writes
to the corresponding code page. CPU stores and native string copies both
allow replacement instructions to enter WASM on the next visit.
[Portable 386 code replacement and measurements](https://github.com/CrispStrobe/bw-board/blob/9df4f717f869ee72a7f8e85d4a31f9a9508f1f24/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.27 retries cached WASM decode misses when the guest remaps code
and clears mapped misses on reset. Simultaneous native starts share the
machine's WASM RAM. An asset read or compile failure can be retried after
the asset is repaired.
[Portable 386 remap and startup behavior](https://github.com/CrispStrobe/bw-board/blob/d0bffd522f7fc0a3274302d9f50350f92b29f59c/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.28 retries a supported WASM load when the interpreter fills its
data translation or the operand moves to an eligible page. The 386
interpreter remains responsible for page walks and precise faults.
[Portable 386 data-page retry and measurements](https://github.com/CrispStrobe/bw-board/blob/e2e2d5ffd6edf012d5043b690e38d48b431c6fd7/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.29 extends a previously shortened 386 WASM block when its
trailing read becomes eligible and preceding instructions preserve the
address registers. Refreshing a block keeps other entries in a full cache.
[Portable 386 block recovery and measurements](https://github.com/CrispStrobe/bw-board/blob/a68b08cf7a10588383130c011a4d246d9bf6276e/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.30 keeps loads in the same 386 WASM block when earlier MOVs
establish their address registers. The dispatcher selects each RAM page
from the known MOV values, and WASM checks the address when it executes
the load.
[Portable 386 MOV and load benchmarks](https://github.com/CrispStrobe/bw-board/blob/073455c58f7b3f152fb88cdf49317824362a5b78/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.31 also batches loads whose addresses come from scaled LEA or
immediate ADD. WASM checks each effective address at execution. The
decoder defers calculations that depend on values read from guest memory.
[Portable 386 address arithmetic and measurements](https://github.com/CrispStrobe/bw-board/blob/102defbcb1226dbdc37b41b20853c862e556e310/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.32 projects immediate AND, OR, SHL and SHR when selecting RAM
pages for later loads in a 386 WASM block. The dispatcher verifies the
actual read address when the block runs.
[Portable 386 mask and shift batching measurements](https://github.com/CrispStrobe/bw-board/blob/0b38e3ee0a80199617f7f18ca1d99f0bfbb6fc49/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.33 checks a shared RAM read guard once per 386 WASM batch when
multiple loads use the same linear page and segment. Each load keeps its
own address and width checks.
[Portable 386 guard reuse and measurements](https://github.com/CrispStrobe/bw-board/blob/ec0cc63ee25865496af6696e712fa7bfead7b496/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.34 keeps unchanged prepared instructions in the WASM buffer
between successive 386 batches. The dispatcher still validates code and
RAM on each batch, and a runner checks that decoded blocks belong to its
board.
[Portable 386 instruction residency and measurements](https://github.com/CrispStrobe/bw-board/blob/34b736e6f556f25edb8e2ddec40403e424f8df7d/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.35 keeps the 386 CPU cycle total in JavaScript and adds the
retired instruction and REP iteration counts from each WASM batch.
Acceleration stays available past the former 32-bit cycle cutoff.
[Portable 386 long-running cycle accounting and measurements](https://github.com/CrispStrobe/bw-board/blob/de22e514a6c1a104cfaa6a0fb604bfc62cdd133f/docs/PORTABLE-386-PC-RUNNER.md#experimental-32-bit-wasm-dispatch)

Version 0.35.1 retains newer PS/2 mouse motion and button events when
the guest refuses a sample already in flight.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/00ca6c7205f3c9926b3d758b79e11cfacde8a722/packages/pc-emulator/README.md#browser-player)

Version 0.35.2 retries PS/2 pointer packets when the guest's keyboard
controller queue is temporarily full. A quick click keeps its press
and release in order.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/7d2a257333872516e78b3c255ba837d5be66e96b/packages/pc-emulator/README.md#browser-player)

Version 0.35.3 keeps serial and mouse input queued when a previously
scheduled display frame arrives after Pause. After Resume, the next
frame attempts serial delivery and the mouse release before advancing
the guest.
[Portable 386 player pause and resume](https://github.com/CrispStrobe/bw-board/blob/9805b1004950b1e0d5aedbb74eea7cabbb1a9e93/packages/pc-emulator/README.md#browser-player)

Version 0.35.4 splits large pointer movements into ordered PS/2 packets.
The remaining motion stays ahead of later button events while it fits
in the bounded input queue.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/07b11a49a8a2ffe9e4158a6b93227bce750cf0c9/packages/pc-emulator/README.md#browser-player)

Version 0.36.0 lets guests in PS/2 Remote Mode read accumulated motion
and current button state with the Read Data command. Pending samples
survive a checkpoint restore or an 8042 reply queue refusal.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/dfd11e5b7214dd3642d226f962b1f2084e95bbb5/packages/pc-emulator/README.md#browser-player)

Version 0.36.1 applies the guest-selected PS/2 2:1 scaling curve to
streamed mouse movement. Read Data still returns raw mouse counts.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/2d7a49ce6b9f26764e477089095dcc478ce20c75/packages/pc-emulator/README.md#browser-player)

Version 0.36.2 supports PS/2 Wrap Mode for guest mouse diagnostics.
The 8042 echoes bytes through the aux port until the guest exits Wrap Mode.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/bf4691b20d6e919984fd24410d294632d3c2dce8/packages/pc-emulator/README.md#browser-player)

Version 0.36.3 preserves PS/2 mouse motion for Read Data when the guest
disables automatic reports in Stream Mode. Re-enabling reports clears pending
motion before the next streamed packet.
[Portable 386 player pointer behavior](https://github.com/CrispStrobe/bw-board/blob/f37dc935a3d393e5e3800f0a24d7a83482a307f2/packages/pc-emulator/README.md#browser-player)

Version 0.36.4 restores custom ATA geometry from the player export filename
when the layout field is blank. The player validates the layout against the
image size, and a manual entry takes precedence.
[Portable 386 player ATA disks](https://github.com/CrispStrobe/bw-board/blob/25ae8e557ff463b7c102d7a9a0b0cbedf1ba6d7a/packages/pc-emulator/README.md#browser-player)

Version 0.36.5 guards a floppy write or format before the first sector
commits. A boot attempt preserves the running guest unless the operator
explicitly allows discarding the active write.
[Portable 386 player disks](https://github.com/CrispStrobe/bw-board/blob/3381291881fe558eb547f543682606efeb6bec12/packages/pc-emulator/README.md#browser-player)

Version 0.36.6 restores the guest's prior run or pause state when a floppy
or ATA export is refused. A successful export still leaves the guest paused.
[Portable 386 player disks](https://github.com/CrispStrobe/bw-board/blob/c783832239f7eb59d446f4eb2e601e3aedcb448d/packages/pc-emulator/README.md#browser-player)

Version 0.36.7 protects active floppy and hard-disk writes when the
operator selects Reset. Reset proceeds after the write finishes or after
the operator explicitly allows discarding it. Committed writes survive Reset.
[Portable 386 player disks](https://github.com/CrispStrobe/bw-board/blob/9297cbd4b6d3aaab10be61652c2efff7311f079a/packages/pc-emulator/README.md#browser-player)

Version 0.36.8 focuses the guest display when entering full screen.
Shift+Esc returns focus to the full-screen toggle. A normal mouse click
preserves the position used to calculate the next movement packet.
[Portable 386 player input](https://github.com/CrispStrobe/bw-board/blob/02282840c92c542537aa20c10d4c3fb58919062d/packages/pc-emulator/README.md#browser-player)

Version 0.36.9 keeps covered controls out of the tab order in full screen.
The controls below the display scroll independently when needed.
Escape exits full screen when focus is on the full-screen toggle.
[Portable 386 player input](https://github.com/CrispStrobe/bw-board/blob/7f1520ef5241373dd1053b2cbbf06edc0ccca537/packages/pc-emulator/README.md#browser-player)

Version 0.36.10 forwards Num Lock, Scroll Lock, keypad digits and keypad
operators as PC Set 1 scan codes. The guest distinguishes the keypad from
the dedicated cursor keys.
[Portable 386 player input](https://github.com/CrispStrobe/bw-board/blob/bc556f6959fd17de6a8f6c4b70974e8aab8745f9/packages/pc-emulator/README.md#browser-player)

Version 0.36.11 accepts an explicit UTC guest clock at boot in the CLI
and Worker API. The clock advances with simulated cycles, and Reset returns
it to the configured start time.
[Portable 386 clock options](https://github.com/CrispStrobe/bw-board/blob/d016175137a2897f5b8d02989307a3368a1cc45e/packages/pc-emulator/README.md)

## Licensing and release evidence

Retain the existing license and notices on each file and track contributions
and dependencies before deciding to add MPL 2.0. Use MPL for new first-party
files where we want reciprocal sharing of distributed changes. Existing MIT
releases remain available on those terms. If a new MPL file incorporates
permissive code, keep the original notices and follow Mozilla's combination
guidance. Third-party cores, ROMs, disks and OS images retain their own terms
and need independent redistribution decisions.
[Mozilla MPL FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)
[Permissive code in MPL files](https://www.mozilla.org/en-US/MPL/2.0/permissive-code-into-mpl/)

MPL 2.0 permits combining covered code with separately licensed files,
including proprietary ones. Distributors of covered executable files must
make the corresponding covered source available and tell recipients how to
obtain it. Check the actual release contents, including bundled or minified
JavaScript and WASM, before publishing.
[Mozilla Public License 2.0, sections 3.1–3.3](https://www.mozilla.org/en-US/MPL/2.0/)

For a first release, require a clean external install, a public API version,
artifact checksums and dependency notices, the existing CPU conformance suite
for the admitted variants, and one real headless guest result. A GUI claim
adds a real screen/input run. A wired claim adds a test proving a missing
wire affects execution. Validate Brickwright against the exact released
artifact before updating its pin.
