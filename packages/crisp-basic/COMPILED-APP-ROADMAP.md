# Compiled graphical application roadmap

## Coordination with native NES and Amiga guests — 14 December 2026

[Shared roadmap](https://github.com/CrispStrobe/brickwright/blob/main/docs/NES-AMIGA-ROADMAP.md); [CrispBASIC tasks](PLAN.md#nes-and-amiga-native-compilation--14-december-2026). RETRO-01 reuses direct-c-v1, CBAPP graphics semantics and existing callbacks but maps only proven guest operations through bounded platform-specific providers (NES tiles/sprites, Amiga OCS bitplanes/audio). Do not put SDL or the full BBCSDL renderer inside a retro guest, silently weaken BASIC semantics, or require completing CBAPP desktop/mobile packaging before compact cartridges or bare 68000 images. CBAPP's existing lifecycle, physical host, app packaging and native distribution gates stay unchanged. NES-04/AMIGA-07 get separate compiler, boot, source-map and resource receipts.

## Goal and scope

Deliver graphical applications whose authored program is compiled ahead of
time, with native packages for Linux, macOS, Windows, Android and iOS, and a
compiled WebAssembly application for the web. The application opens its own
window or browser canvas, handles input and sound, and carries its declared
resources. A recipient does not need Brickwright, Node.js, Python, a BASIC
installation or a C compiler to run a native package.

This plan owns the CrispBASIC compiler, BBC graphics host, application SDK and
packager work. Brickwright owns Blocks/pseudocode semantics, its shared app
runtime and the export UI in the [native application compilation
roadmap](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md).
The two repositories qualify the complete path using immutable supplier pins.
SDL supplies display, input and audio services; it is not an intermediate
source language. BBCSDL is also the existing interpreter/reference host.

The initial compiled route is supported BASIC to CrispBASIC C99 to Clang and
the target SDK, linked with the application host. Brickwright may lower a
qualified pseudocode subset to that BASIC route, or compile its own generated
C against a separately specified app runtime. BBC VDU/graphics support alone
does not implement Scratch sprites, costumes, broadcasts or concurrent scripts.
CrispLLVM can provide a qualified browser C-to-Wasm toolchain; target SDK and
linking evidence are required before advertising any additional output there.
ACK remains useful for its separate compact/retro and future native targets;
its current C89 subset is not a prerequisite for rich C99 graphical delivery.

CBAPP-00 has an implemented supplier admission slice, described in
[Preparing a compiled application](COMPILED-APPS.md). CBAPP-01a/02a add a
[direct C callback boundary and callable entry](docs/compiled-app-host.md).
CBAPP-02b.1 adds cooperative cancellation through a separate control entry,
including compute-only loops and provider-owned wake/join behavior.
CBAPP-01b.1 adds the [Linux SDL renderer development host](docs/compiled-app-sdl.md),
with separately linked generated BASIC, ordered graphics readback and actual
SDL event-loop cancellation. Its execution evidence is dummy/software;
physical desktop and distribution qualification remain open.
CBAPP-01b.2a adds provider-owned keyboard state and cancellable GET/INKEY/WAIT,
with independent pinned input/timing comparisons and synthetic SDL events.
CBAPP-01b.2b.1 adds MOUSE, cursor control and resize-aware graphics
coordinates. CBAPP-01b.2b.2 adds bounded line editing and a separate optional
input status table for Escape without changing host/control ABI 1.
CBAPP-01b.2b.3a adds owned sound queues and SDL output with a separate
headless PCM qualification scope. Physical input/audio devices and the
extended editor controls remain open.
Consumer adoption and every complete CBAPP acceptance task below remain open. Existing
implementations and observations in the next section are starting evidence,
not completion of general app export.
Task IDs describe work in this repository; they do not replace P19/P20, SC,
EM or W64 acceptance in the [shared roadmap](docs/ack-em-roadmap.md).

## Starting evidence, 13 December 2026

Inspected source: `dce4f8bca704db539fd8dd28820550980f01f828`.

| Existing route | What it establishes | Remaining app-export work |
| --- | --- | --- |
| Independent C99 compiler and native artifact validation | Supported BASIC produces executable C, with actual ELF, Mach-O and PE qualification on declared desktop cells | A general graphical application descriptor, host linkage and distributable app package |
| `runCompiledNativeSDL` | Compiled application exchanges ordered VDU and typed requests with the pinned SDL renderer | The public runner uses Node and a separate renderer process; it is a development interface |
| IDE-specific in-process previews | Generated editor code runs in a shared library, with a compiled worker and a memory bridge to BBCSDL on desktop platforms | The fixed dispatcher is still BASIC executed by the full BBCSDL host; this is not yet a general C-only graphics host or public app SDK |
| SDL interpreter bundles | Native and web packages include BASIC, a verified interpreter/runtime, explicit assets and notices | Preserve this compatibility route as interpreter-backed packaging; do not report it as AOT compilation |
| Compiled WASM sessions and `createSDLStream` | Compiled logic can use live graphics, input, sound and readback through the versioned browser host | Standalone compiled-app export, lifecycle and resource packaging independent of the editor/compiler service |

See [compiler commands](COMPILER.md), [platform execution evidence](PLATFORM-SUPPORT.md),
[graphics contracts](GRAPHICS.md), [IDE results](docs/ide-build-status.md),
[in-process builder](validation/ide-e2e-20261204/build-in-process-ide.mjs),
[bridge](validation/ide-e2e-20261204/in-process-bridge.c) and
[dispatcher](validation/ide-e2e-20261204/in-process-dispatch.mjs).
The existing [desktop CMake project](sdl/desktop/CMakeLists.txt) links the
interpreter core as well as SDL; a new host must identify which services and
state it actually needs before claiming that the interpreter is absent.
The latest browser startup-call work and Brickwright's compiled Arcade route
are useful integration evidence, not mobile or native-package qualification.

## Product and dependency contract

An AOT application may include its C support runtime, SDL and other declared
libraries. Its ordinary program logic must execute generated native code, or
generated Wasm on the web. No request may silently switch to interpreting
authored BASIC because a compiler feature, library or SDK is missing.
The separately named interpreter bundle remains available for programs outside
the compiled profile. A hybrid application that deliberately runs BASIC
children must declare that interpreter component and the relevant source in
its package receipt.

The new dependency policy accepts MIT/BSD/Apache, the already accepted MPL,
and **LGPL components**. Original compiler and runtime code stays BSD-3-Clause;
upstream SDL/BBCSDL and other code retain their actual licenses. For each LGPL
component, record its exact version, license version, link mode, source and
modifications, notices, and the applicable replacement/relinking and source
delivery obligations. Choose a distribution arrangement that satisfies those
terms on the target platform. LGPL acceptance is not permission to relabel
GPL-only libraries or fonts; those retain their explicit optional/reference
role under [SC05](docs/ack-em-roadmap.md#sc05). Audit the selected toolchain,
SDK, linked libraries, fonts, media and redistributed tools separately.

Native artifacts remain platform-specific. A successful C build is followed
by linking, execution, package relocation and distribution checks for that
OS/CPU. Store submission, credentialed signing and physical-device behavior
are separate results. Web output is Wasm plus its browser host and resources,
not an ELF/Mach-O/PE executable.

## Relationship to Brickwright NA and NCOMP

CBAPP supplies the compiled BASIC application profile. Brickwright
[NA-09](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md#na-09--adopt-the-compiled-crispbasic-application-sdk)
pins that profile, connects authoring and export, and verifies the returned
application. Use the same descriptor, capability decisions and source map at
both ends. CBAPP-04–09 qualify runnable BASIC packages. Brickwright verifies
its own export path and package receipts using the exact supplier pin.

Keep BASIC VDU state, readback and ordered requests in the CBAPP provider.
Use a provider adapter if Brickwright NA-04 adopts shared platform services
for frame presentation, input, audio or storage. Preserve the `direct-c-v1`
callback contract and the controlled entry. Qualify shutdown and reclamation
under CBAPP-02b.2 before reusing a provider across runs. Scratch keeps the
sb3-creator game model and Arcade keeps its PXT-referenced semantics.
[Shared platform interface](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md#na-04--provide-the-sdl-application-host)

The [NCOMP roadmap](NATIVE-COMPILER-ROADMAP.md#relationship-to-cbapp-and-brickwright-na)
changes how the BASIC compiler is built, run and embedded. CBAPP can use the
current compiler while NCOMP progresses in parallel. NCOMP-04 can become an
optional provider once it preserves admission, generated output, diagnostics,
source maps and artifact receipts. The app package lists the libraries needed
at runtime. A tool needed only to produce the build belongs in its build
receipt.

## Desktop priority, product distinction and delivery order

A compiler that runs on a desktop, emitted C99, a host development executable,
a relocated graphical application and a signed distributable have separate
receipts. **CBAPP uses admitted BASIC → C99 → platform Clang/SDK → native
app**, not an ACK native64 code generator. The independent
[ACK W5–W9 desktop backend plan](https://github.com/CrispStrobe/ack/blob/main/doc/WIDE-MODEL-TASKS.md#native64-desktop-implementation-slices-open-unless-cited-as-qualified)
does not block CBAPP. A runnable graphical package does not need the BASIC
compiler, Brickwright, Node or a separately installed interpreter on the
recipient system. Do not silently substitute the interpreter or IDE process.

First close the shared descriptor, C host and lifecycle contract in
**CBAPP-00–03** with one graphical Linux fixture. Once that host contract
is stable, progress **CBAPP-05a Apple Silicon and CBAPP-06a Windows x64 in
parallel** with Linux packaging, then qualify CBAPP-05b Intel macOS and
CBAPP-06b Windows ARM64 as their own cells. Unavailable hosted runner capacity
does not block independently reproducible implementation or review; it leaves
the native execution gate explicitly pending. Pin the minimum OS/SDK,
architecture, compiler/CRT, SDL provider, dynamic library and signing
arrangement *in each first platform implementation PR*, not retroactively.

Each independently passing OS/CPU/source-profile cell may be released as a
correctly labeled portable/ad-hoc package. **CBAPP-05/06 parent completion**
still requires all their stated architectures; universal Mac packaging,
Windows installers and credentialed signatures are distinct later gates.
Start Android, iOS and web lifecycle probes against the shared host ABI early.
Expand source compatibility in CBAPP-10 without demanding whole-IDE parity.
CBAPP-11 ties real Brickwright exports to downloaded packages.

## CBAPP-00 — Application descriptor and capability profiles

**Owner:** compiler/host maintainers, with the Brickwright app-runtime owner.

- [x] **CBAPP-00a: supplier admission and C emission.** The browser-safe
  `compiler/app` API and `app check` / `app emit-c` CLI implement version-1
  descriptors for the bounded `bbc-aot-v1` Linux x64/binary64 profile. Parsed
  source requirements, physical/BASIC locations, exact resource checks and
  input/C hashes are available. `app build` reports `app-host-unavailable`;
  no standalone graphics provider or runnable package is implied.
- [ ] **CBAPP-00b: consumer adoption.** Brickwright must consume the exact
  supplier revision and share the positive/negative contract fixtures,
  before the joint descriptor acceptance below is complete.

- [ ] Specify a versioned descriptor for entry source/module, target OS/CPU,
  numeric profile, required host operations, resources, app identity and
  build settings. Choose the public CLI/API only after comparing the existing
  `compile`, `bundle` and compiled-session APIs. The implemented `app` command
  keeps descriptor-based preparation separate from those existing routes;
  host linkage and consumer acceptance remain open.
- [ ] Name the AOT, interpreter-bundle and explicit hybrid profiles. Define
  supported `SYS`, `OSCLI`, `EVAL`, `CHAIN`/`RUN`, files and native libraries
  per profile. A closed set of precompiled children can use a compiled entry
  registry; dynamic BASIC loading requires a declared compatibility runtime
  or a positioned refusal.
- [ ] Agree on the host boundary with Brickwright: BBC byte/VDU semantics,
  scalar widths, buffers and ownership, event ordering, time, cancellation,
  return/error values and capability negotiation. Keep generic sprite/runtime
  calls distinct from the BBC graphics adapter.

**Done when:** one descriptor selects an admitted graphical fixture and
rejects an unsupported operation before producing a runnable package. Missing
SDKs and unsupported profiles are distinguished from source errors. The
descriptor and negative cases are consumed by both repositories.

## CBAPP-01 — Promote the in-process host into a reusable C library

**Depends on:** CBAPP-00. **Owner:** native graphics/runtime maintainers.

- [x] **CBAPP-01a: direct C provider boundary.** `--host direct-c-v1`
  exports ABI 1 callbacks for exact output/input bytes, time and typed BBC
  requests. Generated code links with a separate native C provider without
  pipes or an interpreted dispatcher. The executable probe qualifies that
  interface; it does not supply or qualify the SDL renderer.
- [ ] **CBAPP-01b: pinned SDL provider and bootstrap.** Implement the
  callbacks with the pinned renderer, extract the required initialization
  state and identify the complete linked dependency closure. Close the
  window/pixel/input/sound acceptance below with actual SDL execution.
  - [x] **CBAPP-01b.1: renderer and readback development bootstrap.** The
    [development builder](docs/compiled-app-sdl.md) uses the [verified source
    boundary](docs/compiled-app-sdl-extraction.md), owned renderer state and
    digest-checked bitmap font extraction. Generated BASIC links separately
    into a Linux x64 ELF with no interpreter/dispatcher symbols. Tests compare
    exact VDU bytes, complete RGB frames and POINT/TINT/cursor/character/WIDTH
    results with the patched pinned reference. Real SDL_QUIT events cancel
    compute-only and pending-readback programs, with wake/join before renderer
    destruction; AddressSanitizer checks invalid accesses. Evidence is
    dummy/software, with system SDL dependencies and a one-run process
    lifetime. Input/audio, physical desktop and distributable package
    acceptance remain open. [Execution record](validation/compiled-app-sdl-20261213/README.md)
  - [ ] **CBAPP-01b.2: keyboard, mouse and audio.** Add provider-owned input queues,
    coordinate mapping, SOUND/ENVELOPE state, cancellation of queued/waiting
    work and independent PCM/input comparisons. This completes the wider
    fixture only after the actual device/window acceptance succeeds.
    - [x] **CBAPP-01b.2a: keyboard and cancellable waits, headless implementation.**
      The host owns the 255-byte queue and held-key/button state, preserves
      pinned SDL text/special-key mappings, and implements GET/GET$, timed
      and negative INKEY, and WAIT without blocking the display thread.
      Window close wakes active requests before worker join; Escape remains
      a catchable error at the typed-request boundary. Independent source
      mapping, actual interpreter input/timing comparisons and sanitizer
      cancellation checks are recorded in the [execution evidence](validation/compiled-app-sdl-input-20261213/README.md).
      The ordinary executable has no test event-injection hook. Physical
      keyboard layouts, IME composition and real held-key/device behavior
      remain separate acceptance; line INPUT is supplied by the next slice.
    - [ ] **CBAPP-01b.2b: mouse coordinates, cursor, line input and audio.**
      - [x] **CBAPP-01b.2b.1: mouse polling and cursor control.** The
        [Linux SDL provider](docs/compiled-app-sdl.md#mouse-coordinates-and-cursor-control)
        implements MOUSE reads and ON/OFF/TO. A shared display rectangle
        accounts for resize, zoom and pan. Motion, button and focus events
        update the same state as held-button INKEY. The [paint example](examples/compiler/compiled-app-mouse.bas)
        uses generated native code. The [qualification](validation/compiled-app-sdl-mouse-20261214/README.md)
        checks both transforms and the cursor aliases against pinned C.
        Physical devices, desktop cursor appearance and compositor restrictions
        still need separate qualification.
      - [x] **CBAPP-01b.2b.2: bounded line editing.** Service INPUT and
        INPUT LINE through the owned queue and a 255-byte display-thread
        editor. Prompts, field parsing, edits, termination and Escape have
        independent pinned reference comparisons; close wakes the borrowed
        byte result before worker join. The separate optional input table
        retains host/control ABI 1. [Form example](examples/compiler/compiled-app-line-input.bas)
        and [execution evidence](validation/compiled-app-sdl-line-input-20261214/README.md).
        History/screen-copy/clipboard commands fail explicitly; physical
        input, IME composition and extended editor controls remain open.
      - [ ] **CBAPP-01b.2b.3: audio and device acceptance.** Own SOUND and
        ENVELOPE queues, wake blocked producers on close and compare PCM.
        Exercise the complete window, input and sound fixture on a real desktop.
        - [x] **CBAPP-01b.2b.3a: owned audio and headless PCM qualification.**
          The [Linux SDL host](docs/compiled-app-sdl.md#sound-and-envelope)
          owns SOUND/ENVELOPE queues and lazily opens SDL audio through
          provider `sdl2-renderer-audio-v1`. Full queues leave requests
          cancellable while events continue; final audio-state destruction
          follows worker join and callback termination. Escape quiets sound
          before error-handler recovery. Pinned tables, scalar widths,
          envelope aliases and sample arithmetic define the sound profile.
          Invalid level-table arguments and missing audio devices fail
          explicitly. The [sound example](examples/compiler/compiled-app-sound.bas)
          uses generated native code; END closes without draining queued
          audio. [Execution evidence](validation/compiled-app-sdl-audio-20261214/README.md)
          records the headless comparison and lifecycle scope.
        - [ ] **CBAPP-01b.2b.3b: physical window, input and sound acceptance.**
          Exercise the complete graphical fixture on a real desktop with
          keyboard, pointer, audible output, device errors and clean shutdown.
          Headless PCM and synthetic-event checks do not close this gate.

- [ ] Inventory the IDE bridge, generated C hooks, BBCSDL graphics state,
  VDU/text/palette implementation, sound queues and typed request handlers.
  Reuse verified behavior while removing IDE filenames, menus and launch
  assumptions from the public host.
- [ ] Implement a C-callable graphics host and native bootstrap. Replace the
  interpreted request dispatcher for the AOT profile. Prefer the pinned SDL2
  and existing renderer semantics for the first slice; a separate SDL upgrade
  must not be hidden in this extraction. Brickwright can use SDL3 for its new
  app host through an explicit provider adapter; each provider records its
  major version and ABI, without requiring an all-at-once BBCSDL migration.
- [x] Link a renderer/readback program directly to the host and publish the
  exact linked-component inventory. `build-receipt.json`, `app.map`, program
  and executable symbols, ELF dependencies and resolved library hashes
  accompany each development build. Resources still fail admission. The
  provider handles line input, keyboard, mouse, WAIT and SOUND/ENVELOPE requests.
  Raw VDU services outside the renderer fail explicitly.
  This bounded profile does not qualify the wider input/sound fixture below.

**Done when:** a native app launched without Node/Python/BASIC executables
opens a window, draws text and primitives, accepts keyboard/mouse input,
plays a short sound, reads a pixel and closes normally. Its link map and
execution evidence show the authored program compiled to machine code and
no interpreted control dispatcher on the selected AOT path. Compare pixels,
bytes, request order and sound completion with the pinned reference.

## CBAPP-02 — Compiled entry, event loop and lifetime

**Depends on:** CBAPP-01. **Owner:** compiler/runtime maintainers.

- [x] **CBAPP-02a: explicit one-run entry and return.** The generated
  `crispbasic_app_run` owns its termination frame, copies the versioned host
  table, rejects invalid/repeated/reentrant calls and returns BASIC status
  after ordinary completion, END, QUIT and unhandled errors. It requires
  serialized calls and admits one valid run per translation unit/process.
- [ ] **CBAPP-02b: owned instances, cancellation and renderer lifetime.**
  Global BASIC storage and allocations are not yet reusable app instances.
  Qualify worker/display scheduling, blocked input, cancellation, reclamation
  and restart before advertising repeated in-process start/stop.
- [x] **CBAPP-02b.1: cooperative provider cancellation.** The additive
  `crispbasic_app_run_controlled` entry copies a separate versioned control
  table, polls executed statements/loop boundaries and host calls, and returns
  `CRISPBASIC_APP_CANCELLED` (`-3`) without entering BASIC `ON ERROR`. Native
  probes cover tight loops, recursion, provider wake/join and compatibility
  with the original host ABI. Providers must wake their own blocked callbacks;
  long runtime operations have no fixed cancellation-latency guarantee.
- [ ] **CBAPP-02b.2: renderer shutdown and reclamation.** The actual SDL
  worker/display protocol now wakes pending callbacks and joins before
  releasing renderer-owned state, with normal/compute/readback sanitizer
  checks. BASIC allocations and the upstream graphics scratch cache still
  have process lifetime. Own and reclaim them and reset global state before
  admitting reusable instances or restart. The fixed keyboard state has no
  separate heap allocation and text input stops after worker join. The audio
  provider frees owned synthesis state after worker join and callback
  termination; OFF, Escape or removal can close the device earlier. This
  does not reclaim the BASIC or graphics scratch allocations.

- [x] Connect the documented generated-program entry/exit interface to the
  actual Linux SDL display host. A synchronous bounded mailbox keeps byte and
  request ordering while the main thread pumps events and presentation.
  Other platforms and the wider input/audio lifecycle remain unqualified.
- [ ] Define how input, timers, `WAIT`, sound, errors and cancellation cross
  the worker/event-loop boundary. Browser suspension must preserve the C
  stack; mobile suspend/resume must not restart a program silently.
- [ ] Make allocations, windows, devices, streams and outstanding requests
  belong to an app instance. Define restart/quit and avoid a detached worker
  accessing freed renderer state. Reuse existing ordered-request tests where
  they express the same contract.

**Done when:** the fixture survives repeated start/stop, blocked input,
queued audio, resize and error exit without leaks, stale callbacks or a hung
window. Platform-specific termination is recorded; safe in-process reuse is
not inferred from process-exit cleanup.

## CBAPP-03 — Resources, filesystem and deterministic packaging

**Depends on:** CBAPP-00 and CBAPP-02. **Owner:** package/runtime maintainers.

- [ ] **CBAPP-03a, first desktop build contract:** pin OS/SDK and CPU floor,
  Clang/CRT and SDL provider/ABI, resource layout, runtime-library closure,
  license/notices and package receipt schema. Verify from the selected
  platform's actual native build, not a Linux cross-target assumption.
  This decision gate can be drafted while CBAPP-02 lifecycle work continues;
  it must pass before that OS/CPU package can be advertised.

- [ ] Generalize the existing asset, hash, notice and architecture checks
  for compiled apps. Include images, audio, fonts, optional compiled modules,
  entry metadata and icons explicitly; validate paths and reject collisions.
- [ ] Separate read-only packaged resources, user documents, preferences and
  temporary storage. Preserve byte-oriented BASIC files and define platform
  path/text conversion. Do not silently reinterpret Latin-1 BASIC strings as
  Unicode source or discard characters from Brickwright input.
- [ ] Record source-to-BASIC/C mappings, supplier/toolchain/SDK identities,
  flags, ABI, runtime/resource digests and license inventory. Build a minimal
  native launcher where platform packaging needs one; recipients must not
  rely on a separately installed scripting runtime.

**Done when:** move the package to a path with spaces, remove access to the
build tree, disable network access and run/edit/save/reopen the fixture on
its declared host. Missing or modified required assets and wrong-architecture
libraries fail clearly. Inspect the package's complete dependency closure.

## CBAPP-04 — Linux graphical packages

**Depends on:** CBAPP-03. **Owner:** Linux SDK/package maintainers.

- [ ] Deliver x86-64 first, then AArch64, using Clang plus a declared libc/OS
  baseline and matching SDL/runtime libraries. Keep the existing GCC route
  as an explicitly inventoried comparison/build option.
- [ ] Publish a relocatable app directory/archive with an ELF launcher and
  desktop entry. Select any AppImage or other installer as an additional
  packaging format, not a substitute for dependency and execution checks.
- [ ] Exercise the declared X11/Wayland paths, audio and input, resource
  writes and cleanup. Retain dummy/Xvfb probes for automation while recording
  real desktop qualification separately.

**Done when:** clean-install and relocated-package replay pass natively on
both CPUs, with window interaction, sound and saved bytes recorded. An ARM64
cross-build or QEMU run alone does not close its native cell.

## CBAPP-05 — macOS graphical applications

**Depends on:** CBAPP-00–03 (not on ACK W8 or NCOMP). **Owner:** macOS
SDK/package maintainers. Each cell has its own minimum macOS/Xcode/SDK,
SDL provider, Mach-O architecture, runtime, license and resource receipt.

- [ ] **CBAPP-05a — Apple Silicon ARM64 app, first local delivery.**
  Build generated C99, the C-only SDL host and a native entry with Apple Clang.
  Package the actual Mach-O executable, frameworks/fonts/icons/resources and
  declared library closure in an .app bundle, with writable user data outside
  the bundle. Exercise SDL's main-thread event loop, keyboard/IME, Retina
  scaling, resize, pointer, audible audio, device errors, cancellation/clean
  exit and save/reopen on native ARM64. Inspect executable symbols/dependencies
  and reject stale/incorrect resource hashes. Relocate to a path containing
  spaces and non-ASCII characters, remove build tools/tree, disable network
  and run normally; record source, SDK and package SHA-256.
- [ ] **CBAPP-05b — Intel x86-64 app independently qualified.**
  Reuse the admitted C99 source and provider interface with an x86-64
  Apple Clang build, not an ARM64 binary through Rosetta. Check Intel-native
  execution and the same input/audio/file/lifecycle and relocation fixture;
  pin and test its own macOS deployment floor and linked dependencies.
- [ ] **CBAPP-05c — distribution options (separate):** after both slices,
  optionally combine universal binaries with architecture-specific receipts;
  verify library architecture closure. Developer ID signing, entitlements,
  nested signatures, notarization/stapling, quarantine and a downloaded
  clean-host verification each require their own credentialed evidence.
  Local ad-hoc execution does not imply notarization or App Store readiness.

**Done per advertised cell:** the built .app actually runs with compiled
program logic on the stated native CPU, renders, handles input/audio, saves,
restarts/cleans up and passes relocated/offline package checks without
Brickwright, Node, BASIC or build tools. Both CPU cells close the CBAPP-05
parent; signed distribution is not required for a clearly labeled local
portable/ad-hoc release.

## CBAPP-06 — Windows graphical applications

**Depends on:** CBAPP-00–03 (not on ACK W7 or NCOMP). **Owner:** Windows
SDK/package maintainers. Select and pin the **first** actual Clang/Windows
SDK + CRT/link ABI (LLVM-MinGW or qualified clang-cl/MSVC SDK), GUI subsystem,
SDL provider, DLL policy and minimum supported Windows build.

- [ ] **CBAPP-06a — Windows x64 GUI PE and portable ZIP first.** Build
  admitted C99 program and C-only SDL host as a genuine x86-64 GUI-subsystem
  PE executable, with manifest/icons/resources and all non-system DLLs.
  Inspect machine type/subsystem, imports and dependency closure; reject wrong
  architecture, missing DLLs, unsupported operations and stale assets.
  Validate wide-path handling (including spaces/non-ASCII), DPI awareness,
  keyboard/IME, mouse, audible audio/device failures, resize, cancellation,
  save/reopen and clean process exit on **native Windows x64**. Extract the
  portable ZIP in an unrelated user directory, remove compiler/Node/BASIC
  and build tree, run offline and retain independent expected output/frame/
  PCM/files/status checks plus package hashes.
- [ ] **CBAPP-06b — Windows ARM64, separate cell.** Implement or qualify the
  matching native ARM64 toolchain/CRT, SDL and DLL architecture, and repeat
  the native relocation/execution fixture. Running x64 via emulation does not
  close ARM64; this does not block a passing x64 portable release.
- [ ] **CBAPP-06c — installer and Authenticode, separate distribution.**
  Add upgrade/uninstall, install permissions, shortcuts, signing and
  downloaded signed-package verification with tamper/missing-DLL controls.
  Unsigned portable ZIP is an explicitly identified earlier deliverable,
  not a silently signed installer.

**Done per advertised cell:** a clean relocated native CPU package executes
compiled BASIC GUI logic with graphics, input, audio, assets, save/reopen and
shutdown, and has no undeclared installed compiler/Node/BASIC/interpreter or
non-system DLL dependency. Both CPUs close CBAPP-06 parent; signing/installer
claims require their own evidence.

## CBAPP-07 — Android graphical applications

**Depends on:** CBAPP-00 through CBAPP-03. **Owner:** mobile host/package maintainers.

- [ ] Pin Android SDK/NDK and Gradle inputs. Compile generated C and the host
  with NDK Clang, integrate SDL's Android application/activity lifecycle, and
  package arm64-v8a native libraries, resources and a manifest in an APK.
- [ ] Add x86-64 emulator coverage for development independently of physical
  ARM64 execution. Specify the minimum API level, permissions, writable app
  storage and document import/export.
- [ ] Exercise touch, soft keyboard/IME, orientation, background/foreground,
  surface recreation and audio interruption. Ship generated native code in
  the package; on-device compilation or downloaded executable modules are
  separate capabilities, not implicit prerequisites.

**Done when:** install, launch, suspend/resume, save/reopen and uninstall the
APK on an actual ARM64 device. Record the device/API/ABI, visible graphics,
input and sound. Produce an AAB/store-ready signing path as a separate
distribution result; an emulator-only run does not close this task.

## CBAPP-08 — iOS graphical applications

**Depends on:** CBAPP-00 through CBAPP-03. **Owner:** mobile host/package maintainers.

- [ ] Provide a pinned Xcode project/toolchain recipe using Apple Clang,
  generated C, SDL's iOS host and declared frameworks. Link program modules
  ahead of time; do not copy the desktop `dlopen`/child-process architecture
  into the iOS app lifecycle.
- [ ] Build an ARM64 device app and a matching simulator build as separate
  artifacts. Define bundle assets, sandbox documents, file-picker exchange,
  touch/IME, safe areas, orientation and audio-session behavior.
- [ ] Qualify suspend/resume, interruption and process restoration. Record
  provisioning/signing inputs separately from source compatibility. Review
  the actual distribution route and dependency arrangement before a store
  submission; a simulator build is not an installable signed device release.

**Done when:** the compiled fixture installs and runs on a physical iOS
device, survives the lifecycle cases and preserves saved data. Simulator,
device and credentialed distribution receipts identify their SDK and artifact
hashes independently. No universal BBCSDL/desktop SYS compatibility is implied.

## CBAPP-09 — Standalone compiled web applications

**Depends on:** CBAPP-00 through CBAPP-03. **Owner:** compiled-WASM/SDL web maintainers.

- [ ] Package emitted Wasm, the browser host, resources and notices without
  the Brickwright editor or a runtime compiler-service dependency. Preserve
  the existing compiled-worker/SDL-stream route while qualifying a reusable
  C/SDL web host against the same app fixture.
- [ ] Qualify Emscripten/Clang SDK output and the exact CrispLLVM input,
  imports, libc/math, exceptions and graphics ABI it can supply. WASI console
  output alone does not establish an SDL graphical build.
- [ ] Declare worker/thread and COOP/COEP requirements, startup audio gesture,
  storage persistence, input/touch and resource loading. An offline HTTP/PWA
  package can require a local origin; `file:` support is a separately tested
  capability. Provide an actionable result for missing required features.

**Done when:** the exported package runs with the editor and build service
unavailable, from a declared local/static origin with network disabled after
installation. Qualify Chromium, Firefox and Safari/WebKit independently,
including actual Android/iOS browsers for mobile claims, and record graphics,
sound, save/reopen, stop/restart and cache-upgrade behavior.

## CBAPP-10 — Compiler compatibility and source diagnostics

**Depends on:** CBAPP-00; grows with each host slice. **Owner:** compiler maintainers.

- [ ] Define the first admitted BASIC graphics/app corpus and keep its
  numeric, string, array, procedure, error and file semantics. Preserve
  target-specific refusals and independent BBCSDL comparison anchors.
- [ ] Audit `SYS`, raw memory, callbacks, dynamic libraries, `EVAL` and
  `CHAIN` individually. Add compiled implementations in bounded slices where
  needed; record interpreter-backed children only in the explicit hybrid
  profile. Desktop IDE compatibility and mobile app compatibility have
  different host requirements.
- [ ] Compose source locations from Brickwright blocks/pseudocode through
  generated BASIC and C to runtime diagnostics and available native/Wasm
  debug metadata. Runtime errors must identify authored code, not just a
  support-runtime C line. Decide which debugger operations each app permits.

**Done when:** the same source fixture produces independently checked results
on its admitted profiles, an intentionally unsupported operation retains its
authored location, and one runtime error and one breakpoint map back through
the exported program. No automatic BASIC coercion may silently change the
consumer's pseudocode semantics.

## CBAPP-11 — Brickwright adoption, releases and user workflow

**Depends on:** the chosen platform task, CBAPP-10 and matching Brickwright tasks.
**Owner:** package maintainers with the Brickwright export owner.

- [ ] Publish versioned host headers/libraries, build recipes and fixtures.
  Bind each exported app to the actual compiler/runtime/SDK version and
  immutable Brickwright supplier pin. Keep per-target support and release
  availability visible in machine-readable capability metadata.
- [ ] In Brickwright, compile an authored graphical Blocks/pseudocode project
  through the qualified frontend, then repeat with authored BASIC. Export,
  relocate and execute the apps without the editor. Include real assets,
  input, animation, sound and saved state; unsupported sprite/concurrency or
  hardware features must be diagnosed before export.
- [ ] Document build-machine prerequisites versus recipient requirements,
  package formats and signing/distribution state. Test downloaded release
  artifacts from clean environments and preserve source/resource/license
  receipts with the release.

**Done when:** each advertised platform has a completed end-to-end exported
application receipt, independent output anchors and documented limitations.
No global completion mark substitutes for an untested OS/CPU, mobile device,
browser or distribution route.

## Verification and roadmap maintenance

Implementation follows the [compiler working rules](PLAN.md#working-rules)
and [CI/integration policy](docs/ci.md). Existing renderer, compiler, package,
source-mapping and lifecycle suites are reused where they verify the new
contract. Add tests for remaining semantic or host risks, not copies of
implementation details. C emission, linking, execution, packaging and public
download verification are recorded separately with exact commits and inputs.

This document adds planning scope only. It does not enable a new export
command, broaden a runtime capability, qualify a platform or change existing
application behavior.
