# Platform and architecture support

There is no single universal support level. CrispBASIC has an interpreter,
an independent compiler, SDL application bundles, and logical simulation
adapters. A target in one route does not automatically exist in the others.

The compiler catalog contains **37 canonical application targets**, including
expanded KIM-1, EM44 and EM22 with compact CPU qualification, and covers
the application routes in the [pinned target reference](compiler-platforms/target-reference.json).
The full target names, formats, CPU requirements and language profiles are in
[COMPILATION-TARGETS.md](COMPILATION-TARGETS.md). This page records the host and
graphics distinctions that a target count alone cannot describe.

## Desktop and browser hosts

| Host / architecture | Independent compiled application | `--backend native` CLI | Full SDL application | Restricted WASM interpreter |
| --- | --- | --- | --- | --- |
| Linux x86-64 | `native`, actual ELF executable tests | Yes | Native pack and replay viewer | Node and browser |
| Linux ARM64 | `native`, actual ARM64 ELF CI and CPU-emulation comparisons | Yes | Native pack and replay viewer | Node; browser uses the common restricted WASM artifact |
| Linux ARMv7 hard-float | `native` / `lxthumb2`, CPU-emulated execution | Yes, VFPv3-D16 | Native pack, requires NEON; CPU-emulated qualification | Common WASM artifact; no separate ARMv7 Node/browser qualification claim |
| macOS ARM64 | `native`, actual Mach-O compiler CI | Yes (`macos-arm64`, Apple clang; local `test:native`, no CI gate yet) | Native `.app` ZIP and replay viewer; dedicated native execution gate | Actual macOS Node CLI CI |
| macOS x86-64 | `native`, dedicated Intel Mach-O compiler execution gate | No headless native CLI backend | Native `.app` ZIP and replay viewer; dedicated Intel execution gate | Dedicated Intel Node CLI gate |
| Windows x86-64 | `native`, MinGW C99; real PE execution gate | No headless native CLI backend | Native self-extracting `.exe` and replay viewer; dedicated native execution gate | Node CLI plus fresh Windows Emscripten interpreter/application build gates |
| Windows ARM64 | `native`, pinned native LLVM-MinGW; dedicated ARM64 PE execution gate | No | Native self-extracting ARM64 `.exe`; dedicated native execution gate, with results recorded separately | Dedicated ARM64 Node CLI execution gate |
| Browser with required WASM features | Portable compiled WASI/Brickwright application host, page or disposable worker; C generation for all 37 targets | Not applicable | Full SDL WASM pack, captured replay and live VDU stream | Interpreter worker runtime; separate compiled-application browser gate |

Windows native compiled programs use binary C standard streams, preserving
VDU bytes and byte `0x1a` input. Staging uses `program.exe`; CLI output defaults
to `.exe` on Windows. The new gate checks actual PE machine identity, two
fresh executions per fixture, fixed expected bytes and an independent pinned
WASM interpreter. Read the
[Windows qualification record](validation/shared-graphics-platforms-20261130/README.md)
for that job's observed result; the presence of a job is not a passing result.

`native` uses the host C toolchain; it is not a cross-OS alias. The SDL package
targets are `linux-x64`, `linux-arm64`, `linux-armv7`, `macos-arm64`,
`macos-x64`, `windows-x64`, `windows-arm64` and `web`. Native macOS/Windows packs embed the full
interpreter but do not add a headless `--backend native` CLI backend. Their
SDL, font and networking dependencies are statically built from pinned source;
operating-system drivers/frameworks remain required. See
[SDL-BUNDLING.md](SDL-BUNDLING.md) for the formats and dependencies and the
[desktop qualification record](validation/native-desktop-sdl-20261130/README.md)
for observed execution evidence. A native job definition or a successful
cross-build alone does not establish native execution.

Windows ARM64 SDL uses the same immutable dependency source commits as the
other desktop packs, with the pinned native `aarch64-w64-mingw32-clang`
LLVM-MinGW toolchain. Both launcher and runtime must be ARM64 PE executables.
The host patch preserves Windows ARM64's separate integer and floating-point
argument registers for native `SYS` calls. The execution gate runs the actual
host, tests mixed integer/double SDL calls and inline ARM64 assembly, and
executes each relocated application twice. The native Windows ARM64 SDL job
passed in the complete #49 qualification at candidate
`fbb72e4112008d6fdbc405d85a16a6e5254924c2`, merged as
`8353c95b4faad6765332f9aaf2a93e8ca8860235` with the same tested tree.
The [immutable final receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
also record successful native compiler and portable CLI ARM64 jobs. This
qualifies those actual Windows ARM64 executions; Windows native compiled
graphics pipes remain explicitly unsupported.

These Windows ARM64 jobs also passed in the full 26-job qualification for
[PR #53](https://github.com/CrispStrobe/crispbasic/pull/53), candidate
`6c6b2921d5e7175fd5ea1d3d6cf42bb0fb9442fc`, merged as supplier
`944b88cc20b0e32944dd66f010fce2d395cec4c1` with tree
`ce9400d9578710b80895956d70e28199deff3509`. The
[#53 immutable evidence](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
records every job and its actual execution steps, including the two Linux
setup retries that recovered from Ubuntu package-index mismatches.

The [Windows ARM64 cross-build record](validation/desktop-arm64-signing-20261201/README.md#executed-windows-arm64-cross-build)
documents a successful full LLVM-MinGW build, ARM64 PE/system-DLL inspection
and exact package-resource checks; it is historical cross-build evidence,
superseded for native execution by the combined qualification above.

SDL web qualification runs Chromium, Firefox and Linux WebKit. Android/iOS
packaging, credentialed Developer ID/notarization qualification, and actual
Safari/device qualification remain separate work.

The BASIC-written IDE has a separate [build and execution status](docs/ide-build-status.md).
`stage:ide` assembles a verified SDLIDE development directory for a built native
runtime; `bundle:ide` packages that exact stage with the unchanged `SDLIDE.bbc`
entry identity. Linux x64 has recorded 16 checks through a relocated executable:
open/edit/exact-save/run/return/quit, an uninstrumented saved-file reopen/run,
resource verification and cleanup. The direct stage retains its separate
13-check evidence. These offscreen/software-rendering checks open documents by
command-line path; native window-manager, file-picker, debugger and add-in
workflows remain separate.

The macOS IDE layout places code in `Contents/MacOS`, resources in
`Contents/Resources`, and one validated internal compatibility link for the
original editor's child-runtime lookup. Native signing/relocation tests and
Windows descendant-lifetime tests are selected in the changed candidate's
existing SDL jobs. Local Linux structural checks do not qualify macOS signing,
Windows execution or complete IDE interaction on those hosts. Linux ARM64
selects installed startup/run/cleanup checks; ARMv7 retains its QEMU stage
startup check, with installed child execution explicitly separate. Every changed
candidate still needs its own hosted qualification. The
[3 December package record](validation/ide-packaging-20261203/README.md)
predates native compilation of both editors. The
[IDE build guide](docs/ide-build-status.md) records the subsequent Linux x64
and macOS ARM64 executions.

## From implemented hosts to downloadable releases

Linux, macOS and Windows each have x86-64 and ARM64 C99 application and full
SDL package routes. A source build, execution of its exact artifact, and a
versioned release installed by another user are separate states. The records
above preserve their original tested revisions; a later source change does
not inherit that qualification automatically. The
[desktop release plan](PLAN.md#desktop-packages-and-release) lists the
remaining packaging and installation checks. On Debian 13.7 x86-64, the
relocated development SDK compiled and ran edited BASIC with GCC and Clang
and executed both packaged and freshly built SDL applications in isolation.
[Linux x86-64 installation and ELF requirements](validation/linux-x64-install-20261205/README.md)

The Linux desktop SDK now stages x86-64 and AArch64 archives. The
current replay verified both installations on Ubuntu 24.04 with glibc
2.39. It ran x86-64 natively and AArch64 under QEMU user-mode. Native
ARM64 installation and published SDK assets remain delivery gates.
[Linux SDK installation receipts](validation/linux-sdk-20261213/README.md)

A local macOS ARM64 run
installed the private development tarball offline, relocated it, and used
it to compile a native program and bundle a signed SDL sample.
[macOS ARM64 installation receipt](validation/macos-arm64-install-20261205/README.md)

The next [desktop delivery milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone)
covers all six OS/architecture cells. It requires durable SDK/tool/runtime
and application assets, a declared OS/libc floor, exact source and provider
identities, hashes and licence notices, and clean installation and execution
after relocation. Checks must use the downloaded assets without the original
build tree or an undeclared compiler/runtime. CI artifact retention alone
does not satisfy that delivery gate. Published C99, SDL and hosted-EM packages
must report their own status and prerequisites.

Existing C99 desktop delivery proceeds independently of ACK's future native
64-bit backends. Hosting ACK's tools or an EM44 interpreter in a 64-bit process
also does not establish a 64-bit EM word/pointer model. Full EM reference
execution, the integer-only compact EMVM and BBCSDL interpretation have
different language/runtime contracts; see the
[runtime roles](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone).

SC05 applies to the actual compiler, linked runtime, SDK and redistributed
libraries. The default-production dependency goal is MIT/BSD/Apache, with GPL
tools limited to explicitly optional/reference routes. Existing BBCSDL and
PicoBB zlib notices and FreeType's FTL option retain their real names and
obligations; their disposition is part of that inventory, not an assertion
that the goal is already closed.

## Optional macOS distribution signing

Ordinary CI uses ad-hoc signing with no timestamp and seals the completed
application's resources. Developer ID signing is opt-in. On macOS, set
`CRISP_BASIC_MACOS_SIGN_IDENTITY` to the exact **Developer ID Application**
identity or its 40-digit certificate SHA-1, then build and bundle with the
same value:

```sh
export CRISP_BASIC_MACOS_SIGN_IDENTITY='Developer ID Application: Example (ABCDEFGHIJ)'
npm run build:sdl:native
node bin/crispbasic.mjs bundle examples/hello.bas --target macos-arm64 -o hello.app.zip --json
```

The build signs and verifies both native executables with the hardened
runtime and a secure timestamp. The bundler requires a runtime pack signed
with the same configured identity, verifies its nested runtime, and signs
the completed app without altering the runtime's authenticated bytes.
Developer ID signing is refused on other operating systems; a missing
identity or incompatible pack never silently falls back to ad-hoc signing.

| Optional environment variable | Contract |
| --- | --- |
| `CRISP_BASIC_MACOS_SIGN_KEYCHAIN` | Keychain containing the signing identity; its path is redacted from build command receipts. |
| `CRISP_BASIC_MACOS_ENTITLEMENTS` | Alternative runtime entitlement plist. The default checked-in plist allows MAP_JIT and executable memory for the full native assembler/USR contract; the launcher receives neither entitlement. |
| `CRISP_BASIC_MACOS_NOTARIZE_PROFILE` | Existing `notarytool` keychain profile. Only the completed application is submitted. The API accepts no Apple ID password. |
| `CRISP_BASIC_MACOS_NOTARIZE_KEYCHAIN` | Optional keychain holding that notarization profile; requires the profile to be set. |

Set the notarization profile when creating the final bundle to request
submission. The operation must return `Accepted`, then staple and validate
the ticket and re-verify the app signature before replacing an output file.
The final ZIP is made with Apple's `ditto` to preserve ticket metadata.
Before writing the destination, the bundler extracts that final ZIP into a
fresh directory, verifies its app signature and every signed payload byte,
and validates the restored stapled ticket. Ad-hoc archives receive the same
signature and payload round-trip checks, without a notarization claim.
Rejected or incomplete submissions leave an existing destination intact.
The returned distribution receipt retains the submission ID, status and
notary log separately from the already sealed application metadata, and
records these final archive checks under `archiveVerification`.
Developer ID timestamps and notarization are external distribution steps;
their output is not claimed to be byte-reproducible.

The manual [`sdl-macos-distribution.yml`](.github/workflows/sdl-macos-distribution.yml)
workflow provides the same path for each macOS architecture. Configure its
`macos-distribution` environment with variable `MACOS_SIGN_IDENTITY`, secrets
`MACOS_CERTIFICATE_BASE64` and `MACOS_CERTIFICATE_PASSWORD`, and, for the
optional notarization input, variables `MACOS_NOTARY_APPLE_ID` and
`MACOS_NOTARY_TEAM_ID` plus secret `MACOS_NOTARY_APP_PASSWORD`. It imports
credentials into a temporary keychain, executes signed runtime and relocated
application fixtures, optionally notarizes the final sample, uploads the
distribution/evidence, and removes the keychain. It does not publish a release.
PR and ordinary qualification workflows request no distribution credentials.

The default entitlement profile does not disable library validation. Programs
loading additional native libraries must supply suitable signed libraries or
an explicitly reviewed entitlement profile and qualify that distribution.
The usual ad-hoc execution gate validates signing mechanics; it does not
establish that a credentialed Developer ID or Apple notarization run passed.
The distribution sequence follows Apple's
[notarization workflow](https://developer.apple.com/documentation/security/customizing-the-notarization-workflow)
and [hardened runtime configuration](https://developer.apple.com/documentation/xcode/configuring-the-hardened-runtime).
The Windows ARM64 SYS adjustment follows Microsoft's
[ARM64 ABI convention](https://learn.microsoft.com/en-us/cpp/build/arm64-windows-abi-conventions?view=msvc-170).

## Native artifact and Windows toolchain contracts

The native compiler checks the emitted application's format and architecture
before it replaces an output file. Linux builds require a matching ELF
executable or PIE with a file-backed executable entry. macOS builds require
a matching x64 or ARM64 Mach-O executable and a valid entry command. Windows
requires a matching PE machine/class, complete headers, non-overlapping
sections, valid image/file alignment, and a nonzero entry point backed by
executable file bytes. Header-only files, BSS/padding entry points and
truncated images are rejected. Native build
receipts retain the checked ABI beside the artifact hash. A compiler process
exiting successfully is insufficient when its output is truncated, belongs
to another architecture or has the wrong format. Structural checks are
separate from actual execution and do not establish deployment compatibility
or peripheral behavior.

Windows Emscripten entry points are resolved without a command shell:
an explicit `emcc.bat` or `emcc.py` locates the sibling Python source and
uses `EMSDK_PYTHON`, `PYTHON`, or a discoverable Python 3 executable.
Paths containing spaces and shell metacharacters remain individual argument
values. WASI SDK `clang` and linker lookup resolve native `.exe` suffixes.
The interpreter receipt records the resolved compiler command, and changes
to the resolver invalidate cached WASM build provenance.

The Windows WASM gate installs the pinned SDK in a path containing spaces,
builds the restricted interpreter on Windows, and builds both application
targets. It compares two executions of each fixture against fixed bytes and
an independent interpreter, preserving complete artifacts and command records.
It also builds the full SDL web runtime through shell-free `emcc`, `embuilder`
and `em-config` resolution, retaining command provenance, input hashes and all
runtime notices. This Windows build gate is separate from SDL browser execution
on Linux and does not qualify a native Windows SDL package.

## Qualification after source updates

`ci:full` selects every runtime, compiler, graphics and target family.
Family labels remain available for focused qualification. Direct and compact
target workflows follow new commits, reopened PRs and ready-for-review
transitions while their selection labels remain present. Unrelated labels
and ordinary pushes cannot cancel a different selected qualification run.
Expanded PR jobs wait until the PR is ready; explicit manual dispatch remains
available for a draft. Only actual successful jobs at the candidate revision
count toward its qualification.

## Other compiled architectures

| Family | Canonical routes | Executed artifact / qualification boundary | Graphics |
| --- | --- | --- | --- |
| Linux cross targets | `lx386`, `lxthumb2`, `lxppc`, `lx68k` | Real static ELF builds and CPU/OS-call execution tests; selected libc defines the minimum ABI | Console/VDU output; replay on a supported SDL host |
| WASM | `wasm32-wasi`, `wasm32-brickwright` | Production direct/worker command hosts in Node and browsers; the second adds six GPIO/timing imports and all 18 logical profiles | Exact console/VDU output; live shared SDL display with ordered readback/input/timing/sound requests, or captured replay |
| RP2040 | `pico`, `rp2040-sram` | Flash UF2/ELF/BIN or SRAM image; firmware and machine-adapter tests are separate routes | UART/VDU output; no display driver implied |
| AVR | `arduino-uno`, `arduino-nano`, `arduino-mega`, `atmega168p` | Actual binary64-capable AVR toolchain and per-device memory limits; Uno has repeated machine-adapter execution | UART/VDU output; no SDL |
| SDK boards | `microbit-v2`, `esp8266`, `stm32`, `pybadge`, `esp32`, `esp32-c3`, `esp32-s3` | Complete pinned SDK builds and firmware packaging, with actual target/flash/RAM checks | Console and digital I/O; on-board displays and general peripherals are not automatically supported |
| Generic RV32 | `riscv32` | Real RV32IMAC/ILP32 binary and repeated console-machine execution | Console only; no input or GPIO in this generic contract |
| 8080 / Z80 | `cpm8080`, `cpmz80` | Compact C89, CP/M COM image and CPU execution | Compact console subset |
| ZX Spectrum 48K and 128K | `zx-spectrum-rom` | Compact C89, standalone reset ROM and ASCII text through ULA screen RAM | Output-only compact subset |
| 8086 / PDP-11 | `msdos`, `unixv7`, `bk10dx` | Compact C89; real DOS MZ, UNIX V7 or BK image and CPU/OS-call harnesses | Compact console subset; BK additionally requires its EIS ROM contract |
| 6502 / 65C02 | `bbct`, `bbctiny`, `bbct6502`, `eater6502` | Compact C89; MOS images or Eater ROM with reset vector | Compact console subset |
| 8051 / 6303 | `stc89c52rc`, `fuzix6303` | Compact C89; bounded flash/FUZIX images and machine execution harnesses | Compact console subset |
| 68000 | `ataritos`, `amigacpm` | Compact C89; genuine TOS relocation or CP/M-68K format, separate from Linux m68k | Compact console subset |

There are 14 canonical flash/ROM firmware routes in the catalog. They do not
all run the same language profile: STC89C52RC and Eater 6502 use the compact
integer compiler, while the other firmware routes use the documented C99
subset. Resource limits, toolchain requirements and supported pins remain
target-specific. Build and emulator evidence does not establish physical-board
flashing, electrical behavior or complete peripheral support.

The `lx386` name does not establish original 80386 compatibility: the qualified
Debian libc requires i686. Linux m68k uses a 68020/68881 ABI, while TOS and
CP/M-68K use 68000-only startup/arithmetic. These CPU/OS requirements are
deliberate parts of the catalog, not interchangeable architecture names.

Planned additions are selective: Linux RISC-V64 needs an explicit ISA/ABI and
native or CPU/OS execution gate; FreeBSD needs its own OS/libc and packaging
contract; RP2350/Pico 2 needs a pinned board/SDK, a selected ARM or RISC-V CPU
mode, resource checks and real firmware execution. Existing ELF-header
recognition or a logical board profile qualifies none of those routes. Their
[owners and entry gates](docs/ack-em-roadmap.md#selective-follow-on-platforms)
follow the desktop delivery work; they are not current target promises.

## Browser compilation and compiled application execution

The [compiled-WASM API](COMPILED-WASM.md) exposes the shared target catalog,
browser BASIC-to-C compilation, closed-stdio WASI execution and a disposable
worker lifecycle. All 35 application targets are available for C generation;
firmware and historical-system binaries still require their external C
toolchains. Both compiled WASM targets can execute through the portable host.
Logical board descriptors cover all 18 profiles and remain separate from
firmware and CPU emulation.

Qualification builds 28 actual applications, checks exact console bytes and
board traces, compares console behavior with Node's independent WASI, and
repeats direct and worker execution. Portable-host CI consumes the same
digest-checked binaries on Linux ARM64, both macOS architectures and both
Windows architectures. Linux/Windows Emscripten and Linux Clang WASI builds
are separate gates. Compiled application browser checks run in Chromium,
Firefox and Playwright's Linux WebKit; the latter does not qualify the
macOS Safari application or iOS. The validation report records the observed outcomes;
adding a gate is not itself a successful host execution.

## Graphics support is a separate contract

The [shared SDL graphics APIs](GRAPHICS.md) support both captured replay and
live browser byte streams through the same BBCSDL renderer. The live route
connects either compiled WASM target through worker output callbacks with
bounded asynchronous backpressure. The browser remains responsive while the
producer waits for the renderer. Both WASM targets can use the typed graphics
request ABI for keyboard/mouse replies, `POINT`/`TINT`, `WAIT`, `SOUND` and
`ENVELOPE`. Requests execute after preceding VDU commands, with cancellation
and independent queue/request budgets.

Native C99 now has an explicit `allowNativeGraphics` / `--allow-native-graphics`
route to a separate pinned full SDL renderer on Linux/macOS. Its pipe protocol
orders output with a byte watermark and validates the same sixteen operations,
including `POS`, `VPOS`, screen character readback and string width. Native
Windows pipe execution is refused; Windows SDL interpreter packages and WASM
graphics retain their existing support. Local Linux execution and the added
Linux/macOS hosted gates are recorded separately in the qualification evidence.

The full SDL interpreter/bundler retains the wider BBC BASIC language surface.
Compiled programs have VDU emission, replay, interactive WASM display and the
opt-in native host described above. Compact
targets continue to reject the broader graphics syntax rather than claiming
that desktop SDL runs on small machines. Brickwright's partial canvas preview
also remains a separate consumer.

## Work still needed for broader parity

- Complete versioned six-cell desktop delivery and hosted-EM package
  qualification under SC04/SC05/SC07, keeping implemented, executed,
  distributed and consumer-adopted status separate.
- Perform credentialed qualification of optional Developer ID/notarized macOS
  distributions. The native SDL packages, including Windows ARM64, passed the
  recorded #53 hosted gate; those executions do not establish a publicly
  signed and notarized distribution.
- Implement and qualify a Windows compiled-graphics transport before enabling
  it there. The composed native graphics route passed its selected Linux
  x64/ARM64 and macOS x64/ARM64 jobs in the same recorded qualification.
  Ordinary compiled `INPUT` still uses finite supplied input; graphical key
  requests remain a separate route.
- Execute on further browser/device environments. The recorded native,
  portable and SDL jobs qualify their respective routes; physical desktop
  displays, input peripherals and audio devices remain separate qualification.
- Display/peripheral adapters for boards that have hardware beyond the
  documented digital-I/O/timing and console interfaces.
- Physical-board and desktop-device qualification where only build or
  emulator evidence currently exists.

Use `compile --list-targets --json` for the compiler inventory and ordinary
`--list-targets` for logical simulation profiles. They answer different
questions. The [portability guide](PORTABILITY.md) describes Circuit, CAD and
producer integrations; a logical profile does not itself compile firmware.
