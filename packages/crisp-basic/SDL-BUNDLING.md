# Full SDL application bundles

The `sdl` profile packages the complete native SDL host from the pinned BBCSDL
revision in `sdl/upstream.lock.json`. It retains upstream graphics, pixel
readback, keyboard and mouse events, sound and envelopes, files, `TIME$`,
`EVAL`, raw memory, native `SYS`/`CALL`, OS commands and the target's inline
assembler. It embeds BASIC source and the interpreter; it does not translate
BASIC into another language.

The explicit `headless` profile remains available for terminal programs and the
restricted WASM worker. Its capabilities differ. A GUI program's direct
reference execution must use the full SDL host described here: SDL keyboard
input and display output are not the headless session's line-input protocol.

## Native macOS and Windows packs

The desktop builder supplies `macos-arm64`, `macos-x64`, `windows-x64` and
`windows-arm64`.
It builds the pinned BBCSDL sources with static SDL2, SDL2_ttf, SDL2_net,
FreeType and zlib dependencies. The exact upstream commits and license choices
are in [desktop-dependencies.lock.json](sdl/desktop-dependencies.lock.json).
FreeType uses the permissive FTL option; the package records its required
attribution and the additional BSD/MIT/zlib notices. Optional HarfBuzz is
disabled, so complex text shaping is outside this initial static pack.

Install Git, Node 22+, CMake 3.24+, Ninja, and NASM for x64. macOS uses the
Apple command-line Clang toolchain; Windows x64 uses MinGW GCC, and Windows
ARM64 uses the pinned native LLVM-MinGW toolchain described in
[PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md). Then run:

```sh
npm run build:sdl:native
```

The default output is `.build/sdl/native/<host-target>/runtime`. Select `CC`,
`NASM`, `CMAKE`, or `CRISP_BASIC_UPSTREAM` explicitly where required. The
first build fetches only the named immutable source trees. Dependency sources
are exported from Git objects; local upstream checkout modifications are not
used. Windows cross-builds from Linux are also available with an explicit
`CRISP_BASIC_TARGET=windows-x64`, `CC` and optional `WINDRES`/`OBJDUMP` tools;
a cross-build remains separate from actual Windows execution.

The builder checks complete Mach-O/PE executable structure and the selected
CPU. It rejects non-system dynamic-library imports, retaining the actual
`otool`/`objdump` dependency census in `runtime.json`. Neither desktop route
requires a separately installed SDL, FreeType or Homebrew runtime. macOS still
uses the operating system's frameworks; Windows uses its system DLLs and the
C runtime selected by the toolchain.

```sh
# On Apple Silicon; packaging on macOS seals the complete application.
crispbasic bundle demo.bas --target macos-arm64 -o demo.app.zip
# Unzip, then launch the contained CrispBASIC.app, or run its launcher directly:
CrispBASIC.app/Contents/MacOS/launcher
CrispBASIC.app/Contents/MacOS/launcher --bundle-info

# On Windows x64:
crispbasic bundle demo.bas --target windows-x64 -o demo.exe
```

macOS receives a relocatable `.app` ZIP. Its Mach-O runtime and launcher are
ad-hoc signed during the native build. On macOS, packaging re-signs the
assembled app's launcher and seals all resources; it verifies the complete
app before writing the ZIP. The separately signed runtime and all resource
bytes stay intact. Cross-host packaging from an existing verified pack remains
available but is explicitly marked `unsealed-cross-host`: sign the assembled
app on macOS (`codesign --force --sign - CrispBASIC.app` and
`codesign --verify --strict --deep CrispBASIC.app`) before distributing it.
Source, resources, metadata and notices are separate files inside the app.
The `.app` remains on disk; modifying sealed resources invalidates its signature.
Developer ID signing, notarization and App Store distribution are separate
release tasks. The pinned interpreter still imposes its 260-byte path
capacity; the launcher rejects overly long application paths explicitly.

On Apple Silicon, ordinary `DIM` storage is writable data and cannot be
assumed executable. Inline ARM64 assembly must use a separate `MAP_JIT`
allocation through native `SYS`, call `pthread_jit_write_protect_np(0)` before
writing instructions and `pthread_jit_write_protect_np(1)` before `USR`/`CALL`,
then release the allocation with `munmap`. `P%` and `Q%` carry the low and high
32 bits of the assembly address: `P%=(machine%% <<<32) >>32` and
`Q%=machine%%>>32`. The native qualification executes this exact
path and checks that the machine code returns 42; it does not claim that
executing code from an ordinary `DIM` buffer works on Apple Silicon. The
interpreter heap and its allocation rules remain upstream's. See Apple's
[JIT porting requirements](https://developer.apple.com/documentation/apple-silicon/porting-just-in-time-compilers-to-apple-silicon)
for the platform's per-thread memory protections.

Windows receives a single self-extracting PE executable. A random private
extraction directory has an ACL restricted to the current user and SYSTEM.
It launches the runtime directly using correctly quoted arguments and a
Windows job object, retains binary stdout/stderr, and removes extraction
files after ordinary exit. A forcibly terminated Windows launcher can leave
its private temporary files, while the job object terminates its child.
Resource names reject Windows device aliases, alternate streams, invalid
characters and case-folding collisions before packaging. The original source
and embedded assets are not needed after packaging. Both desktop formats
preserve the caller's working directory for external files.

The `Full native SDL` CI jobs build and actually run both macOS and both
Windows architectures. Each requires nine fixtures covering graphics and `POINT` /
`TINT`, sound/envelopes, native SDL system calls, raw byte output, mouse state,
error traps, resources, caller-directory files, exit status, and inline machine
code. Each fixture executes directly and twice after package relocation.
Those hosted results establish the corresponding native execution; structural
checks and the local Linux/Windows cross-build alone do not. See the
[initial desktop qualification record](validation/native-desktop-sdl-20261130/README.md)
and the later [Windows ARM64 receipts](PLATFORM-SUPPORT.md#desktop-and-browser-hosts).

Windows ARM64 requires actual ARM64 runtime and launcher PE files; executing
x64 files under emulation does not qualify this route. Its native `SYS`
argument handling and inline ARM64 assembly have separate execution checks.

## Package the unchanged SDLIDE

Use the dedicated IDE route after building a current native runtime and staging
the locked resources. The following example is for a native Apple Silicon Mac:

```sh
CRISP_BASIC_TARGET=macos-arm64 npm run build:sdl:native
npm run stage:ide -- --upstream .build/BBCSDL \
  --runtime-pack .build/sdl/native/macos-arm64/runtime \
  --output .build/ide/macos-arm64
npm run bundle:ide -- --runtime-pack .build/ide/macos-arm64 \
  --output .build/CrispBASIC-IDE-macos-arm64.app.zip
```

Both outputs must be new. For Linux, select its native target and an output
without the `.app.zip` suffix; for Windows select the native Windows target and
an `.exe` output. The target is inferred from the verified stage unless supplied
explicitly. An older runtime pack lacking the `crispbasic-sdl-entry-v1` launcher
capability is refused: rebuild the runtime before staging it.

`bundle:ide` verifies the checked-in IDE manifest, original runtime receipt,
complete expected inventory, every resource hash and the original tokenized
editor. It preserves those bytes at `examples/tools/SDLIDE.bbc`, which the
unchanged editor also uses to parse its command line. It neither decodes the
editor into text nor renames it to `main.bas`. Generic application bundling
keeps its existing text contract and user asset namespace. Malformed or
nonboolean executable flags, symlink inputs, altered/missing/extra inventory
and path collisions fail before replacing an output.

| macOS IDE item | Location inside `CrispBASIC.app/Contents` |
| --- | --- |
| Native launcher and runtime | `MacOS/launcher`, `MacOS/bbcsdl` |
| BASIC libraries | `Resources/lib/` |
| Original editor, toolbar and keyword files | `Resources/examples/` |
| Verified binary entry descriptor | `Resources/crispbasic/entrypoint` |
| Compatibility path for original child execution | `Resources/bbcsdl` is a relative symlink to `../MacOS/bbcsdl` |

Every macOS SDL app carries this link, not only the IDE: BBCSDL's `@lib$` is
`Resources/lib/` in each of them, and the compiled-graphics renderer, which runs
the IDEs compiled to C, starts their child interpreter as `@lib$+"../bbcsdl"`.

The ZIP writer accepts only that generated internal symlink and requires its
included executable target. On macOS, assembly creates the real link before
resource sealing; strict signature verification, archive round-trip and
relocation tests check it afterward. The existing native ad-hoc signing and
cross-host `unsealed-cross-host` distinction still apply. Developer ID signing,
notarization and complete native IDE interaction require their own evidence.

The Linux and Windows self-extracting IDE launchers retain extracted resources
until owned descendants finish, while preserving the original editor's exit
status. This is necessary because unchanged SDLIDE's automatic run/quit path
can exit before the generated program finishes reading runtime resources.
Linux uses a subreaper and a separate runtime process group; Windows observes
its job's active process count. Ordinary text applications retain their existing
lifetime behavior. The macOS application stays on disk.

The [IDE guide](docs/ide-build-status.md) records the exact development-package
scope and [Linux interaction evidence](validation/ide-packaging-20261203/README.md).
The staged inventory excludes the upstream Create Application tool and other
unqualified optional extensions. A working interpreter-backed package does
not establish whole-IDE independent compilation or a published release.

## Versioned desktop delivery

These builders produce runtime packs and application bundles from source.
The [six-cell delivery milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone)
covers Linux, macOS and Windows on x86-64 and ARM64 with durable versioned
assets, declared host requirements, source/tool identities, hashes and complete
notices. Release qualification must download the published pack, install it
in a fresh location, package an application, then relocate and execute that
application without the original source or build tree. Existing relocation
tests are useful evidence, but do not by themselves establish a downloadable
release or a fresh installation of its SDK.

Keep the interpreter, launcher, font/network libraries and system dependencies
explicit. BBCSDL's zlib licence and FreeType's FTL option retain their actual
notices; SC05 records their disposition against the agreed default-production
policy. C99 compiled applications, hosted ACK tools/EM runners and SDL bundles
are separate release assets with separate execution receipts.

macOS ad-hoc signing and native execution do not establish credentialed
Developer ID/notarization. The implemented
[optional distribution workflow](PLATFORM-SUPPORT.md#optional-macos-distribution-signing)
needs its own successful credentialed receipt. Windows SDL bundles also do
not close the separate Windows compiled-graphics transport gap.

## Build a Linux native runtime pack

On Debian or Ubuntu, install the target's GCC, SDL2 development/runtime packages,
zlib development package, and NASM for x64:

```sh
sudo apt-get install gcc nasm libsdl2-dev libsdl2-ttf-dev libsdl2-net-dev zlib1g-dev
node scripts/build-sdl-native.mjs
```

The output is `.build/sdl/native/linux-x64/runtime` on an x64 machine. The builder
uses `git show` to read the pinned commit, checks each source SHA-256, and works
in a separate directory. The upstream checkout is not patched. Source inputs
are reproducible; machine code also depends on the selected compiler and system
libraries.

Targets are `linux-x64`, `linux-arm64`, and `linux-armv7`. For example:

```sh
CRISP_BASIC_TARGET=linux-arm64 CC=aarch64-linux-gnu-gcc \
  CRISP_BASIC_SDL_PREFIX=/path/to/target/usr \
  node scripts/build-sdl-native.mjs
```

`CC`, `NASM`, `CRISP_BASIC_UPSTREAM`, `CRISP_BASIC_SDL_PREFIX` and
`CRISP_BASIC_SDL_LIBDIR` select the compiler, assembler, existing BBCSDL checkout,
target header/library prefix and library directory. Cross builds need an
explicit `CC` and matching SDL/zlib target libraries. The default library
directory is `PREFIX/lib/<target-triplet>`. A custom prefix must include the
SDL development packages' `share/doc/*/copyright` notices; packaging refuses
to omit these redistribution notices.

**ARMv7 requires NEON and the hard-float ABI**, matching upstream's full SDL
audio mixer. The headless ARMv7 profile requires only VFPv3-D16. The runtime
receipt and bundle metadata record the full host's CPU requirement.

## Package and run

```sh
crispbasic bundle demo.bas --profile sdl --target linux-x64 \
  --runtime-pack .build/sdl/native/linux-x64/runtime --output demo
./demo
./demo --bundle-info
```

The single ELF file contains the interpreter, SDL2, SDL2_ttf, SDL2_net,
`libstb`, BASIC source, explicit application resources, metadata and notices.
A matching launcher is already compiled into the runtime pack, so packaging
does not require GCC. Runtime and launcher hashes are checked against the pack
receipt, along with ELF class, machine and ARM hard-float ABI.

The launcher extracts ordinary files into a new private directory under
`TMPDIR` or `/tmp`, executes the runtime, waits and removes that directory.
The temporary filesystem must allow execution. No separate BASIC interpreter
or Node.js installation is required to run the resulting application. Normal
platform dependencies remain: a compatible Linux loader/glibc, zlib, FreeType,
HarfBuzz, and the graphics/audio/input dependencies and drivers of the selected
SDL build. These dependencies appear in the receipt and `--bundle-info`;
the application is not statically linked. Optional shared libraries such as
Box2D are not automatically discovered or bundled.

`PRINT` and VDU output render in the SDL window. Input uses SDL's keyboard and
event system. `END` and source fallthrough close the application; `QUIT`
preserves the exit status. `ON ERROR` remains active, and completing an error
handler still closes the application. There is no artificial execution deadline
or output limit. The launcher forwards SIGINT, SIGTERM and SIGHUP and cleans up
after normal child termination.

## Files and resources

Supply each resource explicitly:

```sh
crispbasic bundle demo.bas --profile sdl \
  --asset assets/picture.png=images/picture.png \
  --asset assets/data.bin=data/input.bin --output demo
```

The program can use `OPENIN(@dir$+"data/input.bin")`. Asset paths must be
relative, cannot contain parent/control segments, and cannot replace the
embedded program. Resources continue to work after relocating the executable
and deleting their original source files. Fonts and BASIC libraries are
explicit resources too; their licenses remain the distributor's responsibility.
No optional fonts, libraries or application data are inferred from source text.

Ordinary relative file operations preserve the **caller working directory**.
For example, `OPENOUT("result.bin")` writes where the user launched the program.
`@dir$` points to the extracted source and resources. Files written there are
temporary and removed at exit. `@lib$` points to the runtime's `lib/` directory;
a custom runtime pack can include additional libraries there, with their hashes
and notices recorded in its receipt.

## Direct source execution and byte parity

Run numbered or unnumbered source through the full SDL host:

```sh
node scripts/run-sdl-native.mjs demo.bas
```

The runner preserves the original program directory for `@dir$` and the caller
working directory for external files. It prepares temporary numbered Latin-1
source using the same `prepareSource` function as bundling; BBCSDL's original
`lexan` tokenizes both. `CRISP_BASIC_SDL_RUNTIME_PACK` selects a nondefault pack.

An optional raw VDU tee captures bytes while retaining the real display queue:

```sh
CRISP_BASIC_VDU_STDOUT=1 node scripts/run-sdl-native.mjs demo.bas > source.vdu
CRISP_BASIC_VDU_STDOUT=1 ./demo > bundled.vdu
cmp source.vdu bundled.vdu
```

The output includes CR/LF, control characters, NUL and high-bit bytes. It is
neither screenshot data nor UTF-8-normalized terminal text. Time, random seeds,
pointer state, paths and other external inputs must be controlled or excluded
from deterministic byte comparisons. This comparison uses the same interpreter
and demonstrates that packaging preserves execution. The independent C99
compiler has a separate differential corpus.

## Qualification

```sh
node --test tests/bundle-sdl.test.mjs
```

The dedicated suite fails if its selected runtime pack is absent. It compares
direct source and relocated single-file applications, checking drawing and
`POINT`, real sound/envelope queue completion, SDL `SYS`, `EVAL`, memory access,
the target's inline assembly/`USR`, `TIME$`, mouse access, error trapping, external files,
embedded resources, direct source runner semantics, exit statuses and cleanup.

The recorded qualification on 2026-11-28 is **36 tests passed, zero failures and
zero skips**:

| Target | Execution environment | Result |
| --- | --- | --- |
| Linux x64 | Native x86-64 | 12/12 passed |
| Linux ARMv7 | QEMU 10.0.13, Cortex-A7 | 12/12 passed |
| Linux ARM64 | QEMU 10.0.13, Cortex-A53 | 12/12 passed |

All three suites assemble and execute target machine code through `USR`, using
an explicitly four-byte-aligned entry address. The builds used Debian GCC
14.2.0-19 and the pinned BBCSDL revision. The tracked
[`validation/native-bundles.json`](validation/native-bundles.json) records the
input hashes, runtime and launcher hashes, target CPUs, results and limits.
ARM execution is CPU emulation; physical ARM hardware was not used.

Tests default to SDL's offscreen video driver, software renderer and dummy audio
device. Applications retain upstream's normal desktop renderer selection. The
software renderer is used because this workspace's offscreen OpenGL readback
was unstable even for direct source execution. Dummy audio verifies queue and
mixer behavior without claiming audible speaker output. Physical keyboard,
pointer and speaker behavior requires desktop/hardware qualification.

Cross-target execution uses the native suite's explicit runner settings. When
matching ARMhf dependencies are installed in normal system multiarch locations:

```sh
CRISP_BASIC_TEST_NATIVE_TARGET=linux-armv7 \
CRISP_BASIC_SDL_RUNTIME_PACK=.build/sdl/native/linux-armv7/runtime \
CRISP_BASIC_TEST_NATIVE_RUNNER='{"executable":"qemu-arm","args":["-cpu","cortex-a7","-L","/"]}' \
  node --test tests/bundle-sdl.test.mjs
```

For an isolated target filesystem, replace the `-L` argument with that root;
it must contain the target loader and the runtime's shared-library dependencies.
The harness passes the emulator's argument vector to both the outer launcher
and its extracted interpreter, without requiring global binfmt registration.
For the direct source runner, `CRISP_BASIC_SDL_RUNNER` accepts the same JSON
object; set `CRISP_BASIC_TARGET` or the explicit pack. These are testing and
development inputs. Native applications execute their interpreter directly.

The adaptations in `sdl/patch-upstream.mjs` are limited to source transport,
optional program/caller directory overrides, optional raw VDU capture and
application lifetime. They retain the upstream graphics/audio, file handling,
native call dispatch, assembler, expressions and statements.
