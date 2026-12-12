# Building and running the IDE

CrispBASIC supports an interpreter-backed SDLIDE package and a separate
native compiled route for SDLIDE and TouchIDE. Choose the interpreter
package to run the original SDLIDE program, or the compiled build to run
the editors as native code against the pinned BBCSDL SDL host.

| Route | Verified behavior |
| --- | --- |
| Interpreter-backed SDLIDE | Linux x64 recorded 13 directory and 16 relocated-package checks, including open, edit, exact save, Run, return, quit and uninstrumented reopen/run. [PR #79](https://github.com/CrispStrobe/crispbasic/pull/79) |
| Compiled SDLIDE and TouchIDE on Linux x64 | Both editors edited, saved and ran the fixture headlessly. The saves matched the expected 233 bytes and TouchIDE created the 107-byte starter file. [Linux replay](../validation/ide-runtime-qualification-20261205/linux-combined-replay.json) |
| Compiled SDLIDE and TouchIDE on Linux ARM64 | The relocated archive and both launchers passed headless checks. Both editors saved, reopened, edited again, ran and exited. TouchIDE also created a new file. [Linux ARM64 results](https://github.com/CrispStrobe/crispbasic/actions/runs/48937098662) |
| Compiled SDLIDE and TouchIDE on macOS arm64 | Both editors build as ad-hoc signed Finder previews with the opt-in reference fonts. Local headless checks cover edit, save and Run in both editors, SDLIDE breakpoints and stepping, readable menus in light and dark mode, the PRINT tooltip and TouchIDE file operations. [Build and verification](../validation/ide-e2e-20261204/README.md#finder-previews-on-macos) |
| Compiled SDLIDE and TouchIDE on Windows x64 and ARM64 | Relocated portable executables pass SDLIDE chooser, save, Run, light and dark menu rendering, PRINT tooltip, breakpoint and stepping checks, plus TouchIDE tap-to-Run and new-file creation. The same runs exercise standalone compiled graphics, timer progress and Escape during renderer reply publication. The six SDLIDE menu medians with the hidden native Windows SDL driver ranged from 9–14 ms on x64 and 8–10 ms on ARM64. [x64 CI](https://github.com/CrispStrobe/crispbasic/actions/runs/47857077336) · [ARM64 CI](https://github.com/CrispStrobe/crispbasic/actions/runs/47857084595) |
| Web | The SDL web host has its own runtime and packaging tests. Full compiled SDLIDE and TouchIDE execution in a browser is still open. |

Versioned releases build and check packages for macOS, Linux and Windows on
x64 and ARM64. macOS previews are ad-hoc signed and target macOS 15.
Linux and Windows archives contain both launchers and shared resources.
Windows creates a separate workspace and preferences directory per editor
under `%LOCALAPPDATA%/CrispBASIC IDE Preview`. The preview ZIPs do not include
Windows Authenticode signatures or Apple notarization.

For the macOS compiled previews, follow the linked build sequence with
`--readable-menus`. The two native SDL test commands default to the dummy
video driver on macOS. Their command lines and the IDE interaction probes
are listed in the [headless reproduction steps](../validation/ide-e2e-20261204/README.md#reproduce).

The [source lock](../ide/upstream.lock.json) identifies SDLIDE and TouchIDE at
BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. It is an audit inventory
of those two source files, **not an IDE distribution manifest**. Brickwright's
Code editor is a separate consumer; its build and packaging belong to
[Brickwright](../BRICKWRIGHT.md).

## 0.1.0-dev.11 Linux ARM64 candidate

The [ARM64 run](https://github.com/CrispStrobe/crispbasic/actions/runs/48937098662)
verified commit `3731d1eaf146c52803a83ef43c84b3da24c58f9e` with the dummy
display. Both editors wrote the same 233-byte file. A fresh process in
each editor opened those bytes and saved the same 246-byte second edit.
All four runs produced the pinned child screenshot and exited normally.
SDLIDE accepted input after 0.96–0.97 s. Its two Run menu samples took
75 ms and 79 ms. TouchIDE accepted input after 0.35–0.36 s. These
measurements cover the headless renderer on the hosted runner.
Each SDLIDE menu sample made ten renderer memory reads (operation 51,
21–23 ms combined), eight SYS requests (operation 22, 16–17 ms combined),
and one event poll (operation 24, under 2 ms). Profile the memory and SYS
calls against the interpreter when repeating the menu check on a desktop.

## 0.1.0-dev.10 package verification

The [tagged build](https://github.com/CrispStrobe/crispbasic/actions/runs/47990603561)
produced both editors for all six desktop targets. The packaged fixtures ran
from paths with spaces. Linux x64 and ARM64 preserved the same 233-byte
edit in both editors and produced matching child output. Their SDLIDE Run
menu took 67 ms and 103 ms respectively in the dummy display probe. Windows
hidden native-window menu medians ranged from 9–11 ms on x64 and 8–9 ms on
ARM64.

The Apple silicon ZIPs were also downloaded and checked locally. SDLIDE
saved and reopened a file before running it, and TouchIDE reopened that
saved file. Both produced the same child screenshot. SDLIDE passed File
and Run menu contrast checks in light and dark mode and opened through
macOS Launch Services. Hidden Cocoa medians ranged from 37–54 ms in that
session. The Linux timing is a single Run-menu sample. The macOS and
Windows medians cover all six menus and use five samples per menu.

## Native host and interpreter-backed package formats

The [SDL target catalog](../scripts/sdl-native-targets.mjs) and
[platform guide](../PLATFORM-SUPPORT.md) define these routes. The package formats
describe the generic SDL application bundler. The compiled IDE preview checks
listed above cover a separate build and packaging route.

| Target | Graphical host and application format | IDE-specific evidence or next gate |
| --- | --- | --- |
| `linux-x64` | ELF host; self-extracting application | Fresh local host build; 13 recorded directory checks and 16 relocated-package checks for unchanged SDLIDE open/edit/save/run/return/quit and uninstrumented saved-file reopen/run, with package resource-lifetime and cleanup checks. Native window-manager behavior, file menus, debugger and add-ins remain separate. |
| `linux-arm64` | AArch64 ELF; self-extracting application | Existing native SDL application gate; the new relocated IDE startup/clean-quit test is selected here. Current candidate execution and broader GUI qualification remain separate. |
| `linux-armv7` | ARMv7 hard-float ELF; SDL audio requires NEON | Existing QEMU execution gate also selects the new relocated IDE startup/clean-quit test. Current candidate execution, full GUI and physical-device evidence remain separate. |
| `macos-arm64` | ARM64 Mach-O; `.app.zip` | M1/native ARM64 route; package code now puts IDE libraries/examples in Resources and retains a link to the signed runtime in MacOS. Native sealing/archive verification of this layout and installed IDE GUI execution remain required. |
| `macos-x64` | Intel Mach-O; `.app.zip` | The same package layout is implemented for Intel; native signing, relocation and IDE interaction require their own execution evidence. |
| `windows-x64` | x64 PE; self-extracting `.exe` | Original-entry packaging and child Job Object lifetime are implemented; native Windows package execution, job membership/termination and IDE GUI qualification remain required. |
| `windows-arm64` | ARM64 PE; self-extracting `.exe` | Native LLVM-MinGW runtime route and the same package implementation; ARM64 execution must qualify the new launcher, child-job lifetime and installed IDE workflow. |
| `web` | Full SDL WASM runtime and an isolated HTML application | Existing graphical runtime/browser gates; no full SDLIDE/TouchIDE browser qualification from these checks. |

Linux/macOS/Windows native host support does not establish a native Android or
iOS IDE package. This repository has no native Android/iOS IDE build recipe.
Browser execution on those devices, actual Safari, signing and store delivery
also need their own evidence. The browser host uses a virtual filesystem and
its supported SYS wrappers; it cannot inherit the native IDE's process/native
library assumptions. See [SDL-WEB.md](../SDL-WEB.md).

## Build the native host

Install the prerequisites in [SDL-BUNDLING.md](../SDL-BUNDLING.md), then run:

```sh
npm run build:sdl:native
```

The default follows the native Node host and writes
`.build/sdl/native/<target>/runtime`. Linux needs matching SDL2, SDL2_ttf and
SDL2_net development/runtime packages, GCC and NASM on x64. macOS and Windows
use the desktop builder with pinned static dependency sources, CMake and Ninja.
The macOS route needs Apple's command-line tools; Windows x64 needs MinGW GCC,
and Windows ARM64 uses the pinned LLVM-MinGW toolchain.

On an M1 Mac, use native ARM64 Node and tools so the default is `macos-arm64`.
An Intel process under emulation selects a different host target. These are
separate architecture builds, not a universal macOS binary.

The public entry also supports the existing Linux-to-Windows cross-builds:

```sh
CRISP_BASIC_TARGET=windows-x64 CC=x86_64-w64-mingw32-gcc npm run build:sdl:native
CRISP_BASIC_TARGET=windows-arm64 CC=/path/to/aarch64-w64-mingw32-clang npm run build:sdl:native
```

The selected toolchain and its required sibling tools must exist. Missing `CC`
and unsupported cross-host requests fail before acquisition. A successful cross
build still needs execution on its Windows target.

## Stage and run the pinned SDLIDE

After building the host, use the versioned
[resource inventory](../ide/resources.lock.json) to create a separate directory:

```sh
ide_target=macos-arm64
CRISP_BASIC_TARGET="$ide_target" npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack ".build/sdl/native/$ide_target/runtime" \
  --output ".build/ide/$ide_target"
CRISP_BASIC_TARGET="$ide_target" \
CRISP_BASIC_SDL_RUNTIME_PACK="$PWD/.build/ide/$ide_target" \
  npm run run:sdl -- ".build/ide/$ide_target/examples/tools/SDLIDE.bbc"
```

This POSIX-shell example selects native Apple Silicon. Set `ide_target` to
`linux-x64`, `linux-arm64` or another built native target as appropriate; the
builder's default follows the native Node process. For Windows use PowerShell
for the environment assignments and select `windows-x64` or `windows-arm64`.
The stage's executable is `bbcsdl.exe` on Windows and `bbcsdl` elsewhere.
`CRISP_BASIC_UPSTREAM` may select another checkout for the build; pass that same
checkout explicitly to `stage:ide`.

The output must be a **new directory**. The stager reads immutable Git objects
from the locked commit, verifies each SHA-256/size, and copies only files in the
original runtime receipt and the IDE resource inventory. A partial Git clone
may fetch missing objects through Git. Changed upstream working-tree files are
not used. The runtime pack and source files remain intact; no output replacement
is offered. Missing/corrupt resources, wrong runtime/IDE pins, symlinked runtime
inputs, target path collisions and reserved receipt names are refused.

The manifest contains 27 upstream files: SDLIDE, its two toolbar images,
keywords, core libraries, debugger/default add-in resources, the two default
DejaVu fonts and the BBCSDL licence. It also carries the two fonts' complete
embedded permission notices. The staged receipt includes the manifest digest,
original runtime receipt digest and every new resource hash. The
[third-party notices](../THIRD-PARTY-NOTICES.md#optional-sdlide-resource-stage)
describe their actual licences.

The public runner is `npm run run:sdl -- ...`. Text input keeps the strict
UTF-8-to-Latin-1 preparation contract. Validated tokenized `.bbc` input now goes
to the full native host's original binary loader, preserving literal bytes
and original BASIC record numbers, including zero. Binary inputs above 4 MiB
or paths longer than the host's 255 UTF-8-byte limit fail before launch.
The runner keeps the original `@dir$`, caller working directory, arguments and
batch lifetime. The independent compiler and general bundle/session text
transport are unchanged.

This directory stage does not include the upstream Create Application tool,
other editors/chooser, printing providers, offline help or arbitrary user
add-ins/fonts. Debugger and add-in files are present for separate interaction
qualification; their presence alone does not establish those workflows.
The unchanged chooser selects FreeSans, so it remains separate from the
DejaVu-based SDLIDE stage. Its direct-runner transport repair has its own
unchanged-source screenshot and byte/error-record regressions.

## Package the unchanged SDLIDE

`npm run bundle:ide` packages the checked-in SDLIDE resource closure as a native
development application. It verifies the complete stage again, preserves the
original binary `SDLIDE.bbc` and its argument identity, and uses the native
binary loader. The general `crispbasic bundle --profile sdl` command retains
its normal application contract. Whole-IDE independent compilation is not part
of either packaging route.

For a complete build/stage/package sequence on an M1 Mac, use native ARM64
Node/tools and the prerequisites above:

```sh
CRISP_BASIC_TARGET=macos-arm64 npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime \
  --output .build/ide/macos-arm64
npm run bundle:ide -- --runtime-pack .build/ide/macos-arm64 \
  --target macos-arm64 --output .build/CrispBASIC-IDE-macos-arm64.app.zip
```

Both output paths must be new. If the directory already exists from an earlier
build, choose a new stage name and pass that name to `bundle:ide`. The runtime
must be rebuilt for the new program-entry launcher before staging: an older
launcher is refused. The command accepts only the unchanged checked-in resource
manifest and its verified runtime inventory; custom stages retain separate
package qualification. The [directory launch command above](#stage-and-run-the-pinned-sdlide)
remains available before or after creating the package. The ZIP contains
`CrispBASIC.app`; extract it to a persistent location before launching it. Its
display title is CrispBASIC IDE. Native execution of this new IDE layout still
needs the Mac-specific checks described below.

For an already built and staged Linux x64 runtime, the equivalent package step
is:

```sh
npm run bundle:ide -- --runtime-pack .build/ide/linux-x64 \
  --target linux-x64 --output .build/CrispBASIC-IDE-linux-x64
```

### Resources and child-program lifetime

The unchanged editor parses arguments around the literal `SDLIDE.bbc` name.
The IDE package preserves that name and the original tokenized bytes, instead
of preparing a replacement `program/main.bas`. The package's separate
`crispbasic/entrypoint` descriptor leaves ordinary application assets named
`entrypoint` available to the general bundler.

Linux IDE packages extract to a private temporary directory. They retain that
directory until the editor and its launched descendants have exited, preserving
the editor's own exit status. This matters when the original `-r -a` options
launch a program and then close the editor: the child can still need bundled
libraries or resources. The installed-package regression reproduced a missing
resource before the lifetime repair and passes after it, including a delayed
child read and repeated relocated execution. Windows implements the analogous
ownership through a Job Object; native Windows execution must still qualify
job membership, termination and the complete IDE workflow.

The macOS IDE app keeps executable code in `Contents/MacOS` and places libraries,
examples, fonts and other IDE data in `Contents/Resources`. In particular,
`Resources/lib` and `Resources/examples` preserve the editor's library-relative
resource lookup. The controlled internal link
`Resources/bbcsdl -> ../MacOS/bbcsdl` preserves its child-executable lookup while
the actual runtime remains in the code directory. The archive/signing code
checks this one internal link and the extracted bytes. This replaces the earlier
reverted all-data-under-MacOS experiment; native signing, archive relocation and
actual installed-IDE interaction remain gates for both Mac architectures.

### macOS signing and distribution

On macOS, with no signing environment overrides, packaging applies an **ad-hoc
signature and resource seal**. The bundler verifies the runtime, signs the app,
verifies it with strict/deep checks, extracts the produced ZIP and verifies the
restored signature, file contents and internal link. Any failure prevents a
successful distribution result. A cross-host archive is explicitly recorded as
`unsealed-cross-host`; it does not establish these native macOS checks.

**Developer ID distribution** is a separate explicit configuration. Set
`CRISP_BASIC_MACOS_SIGN_IDENTITY` to the intended Developer ID Application
identity when building the runtime and packaging the app; the signed runtime
must use the same identity and hardened-runtime contract. The optional keychain
and entitlements settings remain those documented in
[SDL-BUNDLING.md](../SDL-BUNDLING.md). Notarization additionally requires an
explicit `CRISP_BASIC_MACOS_NOTARIZE_PROFILE`; the existing path submits the
archive, checks acceptance, staples the app and verifies the restored package.
An ad-hoc seal is not a Developer ID or notarization result. Neither the new
layout nor the Linux GUI evidence establishes credentialed macOS distribution.

The package still has the development inventory's declared exclusions. Upstream
Create Application assumes different dynamic libraries/frameworks and template
downloads and remains excluded. Printing, offline help, arbitrary user add-ins
and the chooser retain their separate boundaries. Versioned releases and full
menu/debugger/add-in interaction on every OS remain Priority 19/20 acceptance
work.

## What the real build and run exposed

The [earlier December 3 evidence](https://github.com/CrispStrobe/crispbasic/tree/5d526889e163ea1c1f049a817dc59b22a51220a8/validation/ide-build-audit-20261203)
records the unchanged IDE blobs, compiler attempts, fresh Linux build, screen
capture and execution probes. The local SDLIDE `-r` probe printed its child
program's marker and displayed the editor afterward. The bounded observation
ended at its timeout with the editor still running; it is not a successful
clean-exit or complete mouse/keyboard/file-menu test.

The [directory continuation](../validation/ide-directory-followthrough-20261203/README.md)
adds fresh Linux x64 builds, a relocated resource-stage test, and a real
interaction verifier. Its 13 checks use public SDL keyboard/text/quit events
against the unchanged editor. Ctrl+S must save independently specified exact
bytes; F9 must produce exact file/stdout markers and a separately observed
child exit code zero; the parent must render afterward, quit normally and
write preferences. A second invocation without the event helper reopens and
runs the saved file with the original `-r -a` options. All 13 checks passed
with the fresh diagnostic runtime; screenshots and process streams are kept.

Reproduce that bounded Linux x64 interaction check after staging:

```sh
node scripts/verify-ide-linux.mjs \
  --runtime-pack "$PWD/.build/ide/linux-x64" \
  --sdl-include /usr/include/SDL2 \
  --output .build/ide-interaction-linux-x64
```

The output directory must be new. This diagnostic needs a C compiler and SDL2
headers; its test-only `LD_PRELOAD` helper is restricted to the exact editor
and generated child paths. It does not modify BASIC or production runtime
code. It is not a macOS/Windows or full-menu qualification. Two retained harness
failures established the editor's exact save formatting and the need to wait
between injected events; neither is presented as an interpreter repair.
The directory verifier's earlier stream-lifetime repair and its regressions
remain in the preserved history; the recorded directory replay passes all
13 checks on the fresh runtime.

The [package continuation](../validation/ide-packaging-20261203/linux/gui-README.md)
adds a recorded **16-check relocated-package replay**. It verifies the original
editor and all 48 extracted runtime resources before permitting any input events,
then performs the editing lifecycle above. Both invocations remove their private
extraction directories and preserve package bytes. The first child's actual
exit code is observed independently; the second invocation uses no preload
helper or injected events. Run that package mode with:

```sh
node scripts/verify-ide-linux.mjs \
  --runtime-pack "$PWD/.build/ide/linux-x64" \
  --bundle "$PWD/.build/CrispBASIC-IDE-linux-x64" \
  --sdl-include /usr/include/SDL2 \
  --output .build/ide-gui
```

The verifier copies the executable to its own relocated path and uses a private
temporary directory. Its process selection proves the actual parent chain back
to the spawned launcher and gates the exact editor PID/argument only after
checking the extracted bytes. The initial attempt relied on an optional procfs
child-list interface absent in this executor and failed before injecting input;
that failure, the repair and the successful replay are all preserved. Reports
bind results to exact verifier/helper/runtime/package hashes. Independent review
then reproduced a failure-cleanup gap when a TERM-resistant runtime descendant
used a separate process group. Cleanup now proves owned process identities and
ancestry, rediscovers groups during its grace period and escalates nested groups
before the wrapper. The first hosted #79 Linux build then exposed rejection of
valid unrelated kernel-process records with group/session zero. The narrow
repair excludes those records from ownership discovery and retains positive
owned-group/signaling guards. Seven focused lifecycle tests and the actual
native-launcher replay pass; the original hosted failure is preserved. The
[final package replay](../validation/ide-packaging-20261203/linux/gui-package-kernel-fix/report.json)
again passes all 16 checks using the repaired verifier and the final package.

Keep the replay output and installation/temporary paths short. On the pinned
Linux runtime, `RUN` copies at most 259 command bytes, including quotes and
arguments. A longer output directory made the unchanged editor's generated
command 269 bytes and truncated a quoted filename, producing an unterminated
shell quote. The identical package and verifier pass all 16 checks with the
shorter directory. This is a retained upstream runtime limit, not a package
repair; the [original failure and diagnosis](../validation/ide-packaging-20261203/linux/gui-README.md)
record the exact paths and byte counts.

Use ordinary filesystem paths for runtime qualification. The pinned non-Windows
interpreter routes every `/dev`-prefixed path to device channels, including
ordinary files under `/dev/shm`; a retained bounded probe demonstrates different
pointer/EOF behavior for those files. That pre-existing limitation caused one
trial suite to fail. The final 39-test native SDL suite passes under `/tmp`
without changing runtime code or test assertions. The
[original failure and diagnosis](../validation/ide-packaging-20261203/validation/native-shm-path-probe/README.md)
remain part of the evidence.

These recorded runs use SDL offscreen/software rendering and command-line
document opening. They do not establish native window-manager or file-picker
behavior, debugger/add-in interaction, concurrent instances or another OS.
The complete current-head/current-main hosted gate remains necessary for PR #79.
Its native macOS/Windows SDL jobs retain the actual IDE development archive or
executable, verified stage and package receipts alongside the runtime. These are
candidate CI artifacts with retention limits, not versioned public releases.

The native resource test is separate: `npm run test:ide:stage-native` checks
relocation, isolated user/temp paths, unchanged SDLIDE startup and original
`-a` clean quit. It is included in the existing Linux x64/ARM64/ARMv7 SDL jobs,
whose receipts are uploaded with the runtime artifacts. macOS/Windows skip
that test explicitly until their OS-profile isolation is qualified.

Four production gaps were repaired across the earlier two continuations:

- The direct SDL runner previously decoded every file as UTF-8. #76 repaired
  file selection; the next continuation preserves validated binary bytes
  through the native loader instead of routing them through strict text.
  This fixes the unchanged chooser's C1-byte failure without changing the
  independent compiler's tokenized-input boundary.
- The public native builder selected its implementation solely from the host
  OS, blocking Linux-to-Windows targets already supported by the desktop
  builder. It now routes by the selected SDL target; bundle help also exposes
  the existing desktop architectures and correct package lifetimes.
- SDL child processes inherited the parent's startup overrides and could run
  the parent source again. The native host now consumes those overrides after
  loading the source/path/cwd and retains batch behavior in process-local
  state. The real child-source, cwd and exit-status regression passes, along
  with ordinary and trapped parent `END` checks. These tests are required in
  the existing native SDL platform jobs.
- The new resource stager initially reserved only the exact `runtime.json`
  spelling. Review reproduced case aliases and directory-prefix collisions
  when preparing Windows/macOS packs on Linux. Target-normalized receipt
  names are now refused before publication, with the original failures kept.

The executor initially lacked Linux SDL development headers. Its diagnostic
prefix combined exact pinned public headers with authenticated CI shared
libraries. An initial build exposed the absence of a generated Linux
`SDL_config.h`; running the pinned configure script supplied the actual libc
and stdio declarations. The resulting fresh build and runtime tests pass.
The receipt preserves this environment failure and the distinct header/runtime
versions; it does not claim identical-source dependency qualification or
replace the normal platform builds.

## Independent compiler boundary

### December 4 baseline (`work/ide-e2e-20261204`)

`node scripts/audit-ide.mjs` now emits C for both unchanged IDEs on exactly one
route, native `native-bbcsdl` with file I/O and native graphics: 2 of 74
attempts. The other 72 refuse. SDLIDE's 36 refuse at 17:1
(`unsupported-memory-profile`): `HIMEM = PAGE + &1000000` needs hosted memory
profile 1, which no compact, board, WASM or `lx*` target has, and binary64 has
no exact address contract. TouchIDE's 36 refuse at 9:4 (`unsupported-sys-call`):
`SYS("SDL_IsChromebook")` needs the native SDL provider, and binary64 cannot hold
native addresses.

The two emitted programs were linked and run on macOS arm64 against the pinned
BBCSDL renderer. Results are in the
[end-to-end record](../validation/ide-e2e-20261204/README.md):

| | SDLIDE | TouchIDE |
| --- | --- | --- |
| C / binary | 11.1 MB / 2.47 MB, 0 warnings | 4.1 MB / 0.90 MB, 0 warnings |
| `cc -Os` time | 30 s (71 s under heavy load) | 14 s (33 s) |
| Drawn and driven | main window, `-t` file load, F9 `*RUN @lib$+"../bbcsdl"` child run, Cmd+Q quit | file list, selection, file menu, Edit listing, CHAIN run (exit 7) |
| Against the reference | same screens; child output identical | `chained.bmp` byte-identical; start-up VDU stream an exact prefix (redraw count differs) |

Running them needs the opt-in reference font layer (`npm run stage:sdl-fonts`).
Without it, `*FONT` raises 246 No such font, as a reference installation without
its `lib/` fonts does. The December 4 run recorded these gaps:

- slow renderer round trips (start-up, and ON TIME handlers that make many
  requests per tick);
- the absent SDLIDE keyword database in the renderer layout;
- input paths that were not exercised (mouse, touch, debugger, saving);
- no Linux or Windows run.


The [December 4 HIMEM audit](../validation/ide-himem-20261204/ide-audit.json)
covers 36 catalog targets plus native binary64. `*ESC OFF`, `*SYS 4` and
`*KEY 2 #` (14–16) compile where a graphics host exists, and
`HIMEM = PAGE + &1000000` (17) compiles through hosted memory profile 1 on the
native `native-bbcsdl` route. That route now stops at the Windows-branch
`SYS "SetWindowText", @hwnd%, Title$` at physical 41:1. The other 36 SDLIDE
attempts stop at 17:1 with `unsupported-memory-profile`. The
[record-join audit](../validation/ide-onclose-20261204/ide-audit.json) admits
TouchIDE's continued `ON CLOSE`/`ON ERROR` handlers, its continued `WHEN` and
its continued `SYS ... TO`. Its whole-file continuation scan now completes. All 37
TouchIDE routes stop at the OS call `SYS("SDL_IsChromebook")` at 9:4;
`ON CLOSE` itself refuses as `unsupported-event-handler`. Both original files
retain their locked hashes. The runnable native SDLIDE package uses the interpreter-backed
route described above.

Reproduce the unchanged-source audit after acquiring the pinned BBCSDL tree:

```sh
npm run --silent audit:ide -- --upstream .build/BBCSDL > .build/ide-audit.json
```

The [audit script](../scripts/audit-ide.mjs) verifies each locked binary's size
and SHA-256, decodes it outside the independent compiler, and attempts C
generation for every catalog target plus native `binary64`. The historical
[#79 audit](../validation/ide-packaging-20261203/validation/ide-audit-current-main.json)
has 36 catalog targets, including EM22: **74 attempts, 74 refusals, no emitted
C**. Its native probes enable file-I/O and graphics; both IDEs pass interpreter
source preparation. The earlier 35-target/72-attempt receipt is also historical.
Neither snapshot qualifies the later #80 compiler changes. Their historical
first diagnostics remain preserved below.

| Unchanged program | First compiler refusal in the historical #79 audit |
| --- | --- |
| SDLIDE | `unsupported-syntax`, physical line 4882, column 52: the `%` in the numeric-named structure field declaration `DIM pal{0%(15)}`. |
| TouchIDE | `unsupported-continuation`, physical line 397, column 64: its continued `ON CLOSE LOCAL IF ...` handler is outside the compiled continuation subset. |

The [#80 candidate audit](../validation/ide-compiler-layout-20261203/ide-audit-candidate.json)
repeats all 74 attempts against the same locked originals: **74 refusals, zero
emitted C**, with both interpreter preparations accepted. All 16 recorded
source-input hashes were checked unchanged before and after the audit.

| Unchanged program | First compiler refusal in the candidate audit |
| --- | --- |
| SDLIDE | `unsupported-continuation`, physical/BASIC line 1866, column 67: a continued `IF` is outside the compiled continuation subset. The historical numeric-member lexical refusal is removed. |
| TouchIDE | `unsupported-continuation`, physical/BASIC line 397, column 64: the continued `ON` handler remains outside the compiled continuation subset. |

These are whole-file scanner diagnostics, not the earliest source-order
dependencies. SDLIDE already uses OS commands at physical line 14 and
interpreter-memory names at 17; TouchIDE uses an OS command at 6 and SYS at 9.
Fixing a later scanner refusal may therefore expose an earlier parser refusal.
It does not establish whole-IDE compilation.

The #80 member-name implementation preserves exact spellings, arrays, nested
structures, strings, prototypes, parameters and dimensioned scope. Its value
model admits `pal.0%(5)` without claiming a native address for `pal{}`. Typed
nested reference chains and whitespace separating numeric reference paths are
explicitly refused. Outer declarations require an unsuffixed adjacent `name{`
and, for structure arrays, adjacent `{(`. `@` names remain outside the new
surface; binary64 numeric `%%` members are admitted on the native and WASM
routes and refused only on binary64 board routes. Numeric DATA structure references retain a conservative
source-wide refusal when any numeric READ is present; quoted literals and
string-only literal DATA have their separate supported behavior.

Active undimensioned LOCAL structure use has an explicit, untrappable runtime
unsupported diagnostic, except direct prototype use retains Bad DIM (10).
Ordinary missing/null PRIVATE/restored-null member lookup retains No such
variable (26). These boundaries are specified in the
[compiler guide](../COMPILER.md#digit-leading-structure-members-and-lookup-boundaries);
they do not imply compatibility for undefined interpreter memory behavior.
The current-head hosted qualification gate remains pending; this audit neither
links an IDE nor executes a generated IDE application.

Further work must preserve the originals and qualify their event handling,
library/native interfaces, memory operations and program-launch behavior in
bounded slices. The compact MCU/retro profiles retain their existing resource
and language limits. Full IDE browser and additional native-platform execution,
complete application assets, signing and durable releases remain independent
delivery gates in [PLAN.md](../PLAN.md).
