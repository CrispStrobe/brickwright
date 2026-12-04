# Building and running the IDE

Status: 3 December 2026.

CrispBASIC can build the native BBCSDL graphical host and use it to run the
upstream BASIC-written SDLIDE. A fresh Linux x64 build has opened the unchanged
SDLIDE and executed a program through its `-r` run path. The independent
BASIC-to-C compiler cannot yet compile the complete SDLIDE or TouchIDE.

Three separate deliverables matter here:

| Deliverable | Current position |
| --- | --- |
| Native graphical interpreter | Buildable for the seven native targets below; existing SDL application gates exercise their host and packaging contracts. |
| IDE running on that interpreter | Local Linux x64 startup and a bounded SDLIDE run-program probe are recorded. A complete distributable IDE asset manifest and full GUI qualification remain open. |
| IDE compiled independently to C/native code | Both unchanged IDEs are refused on every audited compiler route. Embedding the interpreter with BASIC source does not establish this capability. |

The [source lock](../ide/upstream.lock.json) identifies SDLIDE and TouchIDE at
BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. It is an audit inventory
of those two source files, **not an IDE distribution manifest**. Brickwright's
Code editor is a separate consumer; its build and packaging belong to
[Brickwright](../BRICKWRIGHT.md).

## Platforms

The [SDL target catalog](../scripts/sdl-native-targets.mjs) and
[platform guide](../PLATFORM-SUPPORT.md) define these routes. The package formats
describe the application bundler; a complete IDE package has not been qualified
for each cell.

| Target | Graphical host and application format | IDE-specific evidence or next gate |
| --- | --- | --- |
| `linux-x64` | ELF host; self-extracting application | Fresh local host build, unchanged SDLIDE startup and `-r` child-program execution. Complete editing/file/debugger workflows remain to test. |
| `linux-arm64` | AArch64 ELF; self-extracting application | Existing native SDL application gate; full IDE execution remains separate. |
| `linux-armv7` | ARMv7 hard-float ELF; SDL audio requires NEON | Existing QEMU execution gate; full IDE and physical-device execution remain separate. |
| `macos-arm64` | ARM64 Mach-O; `.app.zip` | Appropriate native target for an M1 Mac with ARM64 Node/toolchain. Existing native SDL gate; full IDE execution remains separate. |
| `macos-x64` | Intel Mach-O; `.app.zip` | Existing Intel SDL gate; full IDE execution remains separate. |
| `windows-x64` | x64 PE; self-extracting `.exe` | Existing native Windows SDL gate; full IDE execution remains separate. |
| `windows-arm64` | ARM64 PE; self-extracting `.exe` | Native LLVM-MinGW route and ARM64 SDL gate; full IDE execution remains separate. |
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

## Run the pinned SDLIDE during development

The public command is `npm run run:sdl -- ...`; its script is
[`scripts/run-sdl-native.mjs`](../scripts/run-sdl-native.mjs). It accepts text
`.bas` and tokenized `.bbc` input. The runner preserves the original program
path for `@dir$`, while `@lib$` resolves beside the native runtime. Building the
host alone does not populate the IDE's libraries, toolbar images or fonts.

The following POSIX-shell example stages the startup code/data for a Linux x64
development run from the exact Git tree. On native Apple Silicon select
`macos-arm64` instead. It uses the BBCSDL Git checkout acquired by the builder;
set `ide_upstream` to the checkout actually selected through
`CRISP_BASIC_UPSTREAM` if different.

```sh
ide_target=linux-x64
ide_upstream="$PWD/.build/BBCSDL"
ide_commit=6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f
ide_pack="$PWD/.build/sdl/native/$ide_target/runtime"
ide_stage="$PWD/.build/ide-upstream/examples/tools"
mkdir -p "$ide_stage" "$ide_pack/lib" "$ide_pack/examples"

for name in SDLIDE.bbc SDLIDE.bmp SDLIDEdark.bmp; do
  git -C "$ide_upstream" show "$ide_commit:examples/tools/$name" > "$ide_stage/$name"
done
for name in fnusing stringlib sortlib dlglib script utf8lib; do
  git -C "$ide_upstream" show "$ide_commit:lib/$name.bbc" > "$ide_pack/lib/$name.bbc"
done
git -C "$ide_upstream" show "$ide_commit:examples/keywords.txt" > "$ide_pack/examples/keywords.txt"
```

Supply the configured fonts before launching. The unmodified SDLIDE defaults
are `DejaVuSans.ttf` and `DejaVuSansMono.ttf` below the runtime's `lib/`
directory. A configured installation may select other available fonts. Font
selection and its applicable notices are separate from the new two-file IDE
audit lock; this work does not provide a redistributable font manifest.

```sh
CRISP_BASIC_TARGET="$ide_target" CRISP_BASIC_SDL_RUNTIME_PACK="$ide_pack" \
  npm run run:sdl -- "$ide_stage/SDLIDE.bbc"
```

For native Windows, use the same target-relative layout with `bbcsdl.exe`,
the Windows toolchain described above, and PowerShell environment syntax.
`npm run build:sdl:native` and `npm run run:sdl -- path/to/SDLIDE.bbc` are the
same public commands; the preceding shell assignments/loops are POSIX examples.

This is a development startup recipe. It does not collect every optional IDE
tool. Profiling, variable inspection, cross-reference/search, macros and other
menu actions reference additional sibling `.bbc` helpers and data. A release
must resolve and inventory their complete dependencies, preserve notices, and
exercise those features after installation and relocation. Files copied next
to a runtime during development are not automatically included in its verified
runtime receipt or an application bundle.

The general `crispbasic bundle --profile sdl` command embeds the interpreter,
BASIC program and explicit assets. It does not discover IDE dependencies or
automatically reproduce this `@lib$`/`@dir$` layout. There is no supported
one-command complete IDE bundle implied by this recipe.

## What the real build and run exposed

The [December 3 evidence](https://github.com/CrispStrobe/crispbasic/tree/5d526889e163ea1c1f049a817dc59b22a51220a8/validation/ide-build-audit-20261203)
records the unchanged IDE blobs, compiler attempts, fresh Linux build, screen
capture and execution probes. The local SDLIDE `-r` probe printed its child
program's marker and displayed the editor afterward. The bounded observation
ended at its timeout with the editor still running; it is not a successful
clean-exit or complete mouse/keyboard/file-menu test.

Three production gaps were repaired:

- The direct SDL runner decoded every file as UTF-8. It now applies the same
  text/tokenized selection and interpreter decoding used by the public bundle
  route. The independent compiler's tokenized-input boundary stays intact.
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

The executor initially lacked Linux SDL development headers. Its diagnostic
prefix combined exact pinned public headers with authenticated CI shared
libraries. An initial build exposed the absence of a generated Linux
`SDL_config.h`; running the pinned configure script supplied the actual libc
and stdio declarations. The resulting fresh build and runtime tests pass.
The receipt preserves this environment failure and the distinct header/runtime
versions; it does not claim identical-source dependency qualification or
replace the normal platform builds.

## Independent compiler boundary

Reproduce the unchanged-source audit after acquiring the pinned BBCSDL tree:

```sh
npm run --silent audit:ide -- --upstream .build/BBCSDL > .build/ide-audit.json
```

The [audit script](../scripts/audit-ide.mjs) verifies each locked binary's size
and SHA-256, decodes it outside the independent compiler, and attempts C
generation for all 35 catalog targets plus native `binary64`: **72 attempts,
72 refusals, no emitted C**. Native probes enable the existing file-I/O and
graphics opt-ins. Both IDEs pass interpreter source preparation.

| Unchanged program | First compiler refusal |
| --- | --- |
| SDLIDE | `unsupported-syntax`, physical line 4882, column 52: the `%` in the numeric-named structure field declaration `DIM pal{0%(15)}`. |
| TouchIDE | `unsupported-continuation`, physical line 397, column 64: its continued `ON CLOSE LOCAL IF ...` handler is outside the compiled continuation subset. |

These are first diagnostics, not a complete list of missing language/runtime
features. Fixing either first refusal does not establish whole-IDE compilation.
Further work must preserve the originals and qualify their event handling,
library/native interfaces, memory operations and program-launch behavior in
bounded slices. The compact MCU/retro profiles retain their existing resource
and language limits. Full IDE browser and additional native-platform execution,
complete application assets, signing and durable releases remain independent
delivery gates in [PLAN.md](../PLAN.md).
