# Native graphical application compilation

## Related native guest targets — 14 December 2026

The [NES/Amiga roadmap](NES-AMIGA-ROADMAP.md) is a separate, coordinated target track. RETRO-01 shares NA-03/04's platform seam with CrispBASIC CBAPP, not its desktop SDL ABI inside a guest. Reuse the merged [Arcade TS-to-C native probe](ARCADE-LINUX-AOT-PROBE.md) (#2760–#2778 and later admitted slices): NA-02/03 already have concrete implementation evidence, while their complete gates remain open. Extract portable scene/game semantics from SDL presentation and input/audio; constrain NES tile/sprite/asset and RAM behavior, use explicit Amiga OCS/OS providers. RETRO-03 follows NA-03d's existing Scratch game-model C backend, not a second generator. Genuine .nes, bare 68000/boot media and HUNK artifacts have their own compiler/runtime/debug/release receipts. Do not block or relabel modern desktop/mobile/Wasm AOT, PXT firmware or optional VM exports. Native guest profiles and installed emulator packages are separate products.

Status: full platform cells remain open; bounded deliveries are recorded below.
Requested on 13 December 2026. This document extends the
[project plan](../PLAN.md), the [JavaScript/Python export plan](CODE-RUNTIME-AND-GAME-EXPORT.md)
and the [LLVM roadmap](LLVM-WASM-ROADMAP.md) without replacing their recorded
qualification or pending work.

### First contract delivery — 13 December 2026

The [application source and build contract](NATIVE-APP-CONTRACT.md) now
implements a bounded NA-00/01 foundation and the preparatory NA-10 CLI path:
immutable Blocks/authored snapshots, source/asset-bound projection validation,
aggregate structural refusals, versioned descriptors, provider/toolchain/SDK
locks, output/dependency/source-map receipts and actual binary format/CPU checks.
The CLI exposes `app snapshot`, `app describe`, `app inspect` and `app verify`,
plus the explicit experimental `app build` provider below and `app desktop`
for creating a launcher after relocation.
Focused source, receipt, artifact and CLI tests run in the default PR source suite.

The existing Code export adapters remain separate consumers. A separate
[bounded Linux Arcade AOT probe](ARCADE-LINUX-AOT-PROBE.md) has also landed;
its observed frame/input/audio behavior does not close general Arcade support.
The [Linux CLI provider](NATIVE-APP-LINUX-PROVIDER.md) now connects an explicitly
admitted authored JavaScript/Arcade document to the probe and shared contracts.
It returns an ELF application directory and archive, exact source/statement
maps, build locks and verified receipts. Build/link/package are separate from
execution/signing, and cancellation preserves existing destinations.
The public verifier checks Unix executable permissions separately from binary
digests, including a permission-only corruption and repair of the delivered ELF.
Blocks/pseudocode/BASIC adapters, other editor modes, external-resource and
project-archive adapters, production source-profile admission, portable SDL
lifecycle and platform qualification
remain open. No new platform cell is qualified by the contract itself.

### Saved editor document delivery — 14 December 2026

The Linux provider now accepts the ordinary authored JavaScript/Arcade Code
document with its reviewed generation preferences retained. The shim driver,
synchronous generation without event wrappers, CrispBASIC projection
preference and either BASIC line-number setting have explicit admission.
Unknown, mistyped or other settings refuse at their option paths. The selected
authored text, revision and complete preference object remain in the snapshot;
the provider never deletes options or regenerates the source to admit it.

The source regression constructs the actual editor state and exercises its
authored-source, autosave and reopen methods. Its complete saved fixture is
also the input to the native CLI replay: snapshot, describe, build, relocate
and execute with no development tools on `PATH`. A BASIC preference-only
change keeps identical program bytes and native observations while changing
the source and receipt identities. An authored edit changes the executable,
movement and tone. Stale descriptors and selected generated views still fail.

This is a bounded NA-00/10 source handoff. General `.sb3` surface/resource
adapters, editor build/export controls and general Blocks/pseudocode/BASIC
applications remain open. The [provider guide](NATIVE-APP-LINUX-PROVIDER.md)
lists the exact admitted options and build-identity boundary. The source
producer check runs in the default source suite; the Linux workflow executes
the native consumer and retains the tested package.

Local qualification passed 6 actual-editor producer tests, the complete
1,116-test source suite, 131 Linux lowering/package/provider checks and 15
integration policy/mirror checks, all with zero skips. The combined native
run includes the landed image-animation and Fx8 velocity implementations.
Fresh hosted qualification and the independent integration blockers below
still govern PR #2759; this local result does not mark its merge complete.

### Authored saved-project delivery — 14 December 2026

`brickwright app snapshot saved-arcade.sb3 --kind authored` now reads the
current project bundle's explicitly selected authored Arcade document. It
preserves text, revision and complete editor preferences. The optional source
`origin` records the exact archive and consumed project/bundle members; its
selected-source digest must match the captured document. The shared descriptor,
source map and build receipt bind that origin through the full snapshot digest.
Standalone JSON and Blocks snapshot identities are unchanged.

The saved graph and referenced Scratch media are validated as archive context,
and the GUI's normal empty Controller is admitted. They never become runtime
resources or substitute for the selected program. Other project surfaces,
customized/nonempty Controllers, legacy/future bundles and unknown resources
remain explicit refusals. Native source admission still rejects unsupported
external-resource operations and selected generated views.

All 11 real-producer checks pass: the actual editor, GUI Controller collection
callback and project-bundle save routine reproduce the retained archive. All
135 Linux lowering/package/provider checks also pass with zero skips, including
saved SB3 through snapshot, describe, build, relocation and execution with an
empty `PATH`. An unrelated saved image change keeps authored source and program
behavior while changing archive/snapshot/receipt identities; a code edit changes
the executable, movement and tone. The native job installs the already locked
JSZip dependency closure with TypeScript and retains the tested input SB3.
The full source suite passes 1,161/1,161, including 45 CLI checks; the claim,
tracked mirror, audit and CI-census checks pass 31/31. All report zero skips.

This closes the bounded NA-00/10 authored Arcade archive handoff. Complete
project-surface/resource conversion, editor build controls and all parent
platform milestones remain open. PR #2759 still requires selected integration
checks; this source adapter does not waive independent failures.

## Goal and architectural decision

Export a supported Blocks or pseudocode project as an application whose user
program executes ahead-of-time compiled machine code on macOS, Windows,
Linux, Android and iOS, or compiled WebAssembly on the web. Graphics, input,
audio, resources and saved data are part of the application. A native recipient
must not need Brickwright, Node.js, Python, a BASIC installation or a compiler.
An application directory, `.app`, APK or other platform package is a valid
standalone result; one executable file is not a universal packaging format.

Use each profile's existing source representation. Scratch Blocks and Stage
Pseudocode already converge on the versioned `bwgame-model-v1` export model.
Add a native backend to that model under NA-03d. MakeCode Arcade uses its
typed source and the pinned PXT runtime as its reference under NA-02/03.
Both compiled routes can use the low-level SDL host in NA-04. Scratch owns its
event ordering, clone state and costume coordinates. Arcade owns its frame
phases, sprite physics, camera and tilemaps. Each backend preserves source
locations and builds with the appropriate platform Clang and SDK.

Supported BASIC can take the existing CrispBASIC C99 route, extended by its
[compiled application roadmap](https://github.com/CrispStrobe/CrispBASIC/blob/main/COMPILED-APP-ROADMAP.md).
Lowering pseudocode through BASIC is an optional, explicitly admitted profile,
not a requirement for every Scratch/Arcade application. BBC graphics primitives
alone do not implement costumes, sprites, broadcasts, tilemaps or game physics.

SDL is a C-facing platform library, not an intermediate source language.
Evaluate SDL3 for the new host: upstream recommends it for new work. Retain the
working SDL2 BBCSDL provider while introducing a versioned adapter; a wholesale
BBCSDL migration is not a prerequisite. See the upstream
[SDL2 status](https://wiki.libsdl.org/SDL2/FrontPage),
[SDL3 platforms](https://wiki.libsdl.org/SDL3/FrontPage) and
[main-loop contract](https://wiki.libsdl.org/SDL3/README-main-functions).

## Current evidence and boundaries

**Historical planning baseline, 13 December 2026:**
[`9ed0d10ac9735265ee9e749e81957660536ae216`](https://github.com/CrispStrobe/brickwright/tree/9ed0d10ac9735265ee9e749e81957660536ae216).
The newer compiled CrispBASIC Wasm/Arcade integration at that revision is
useful host evidence; it does not qualify desktop or mobile app packages.

### Integration continuation — 14 December 2026

[PR #2759](https://github.com/CrispStrobe/brickwright/pull/2759) owns this integration.
The following earlier results include local continuation work under the
[qualification repair claim](../lanes/2026-12-14-native-app-qualification-repair.md);
they do not establish a fresh hosted verdict for the eventual integration head.

| Check | Observed result |
| --- | --- |
| Selected Linux lowering, package and provider checks | 128/128 passed, including the actual native delivery path and integrated Arcade tile-overlap callbacks |
| Source/build contracts | 46/46 passed |
| Full source suite | 1,110/1,110 passed |
| Supplier pin-history and absence checks | 73/73 passed with the full histories present |
| Emitted production editor startup payload | 1,281 KiB gzip, below the unchanged 1,300 KiB ceiling |

The four test runs above reported zero skips. They retain the bounded Linux
profile and the distinction between building, independently executing and
signing an application.

The missing Electron availability import is repaired; 19 real React tests
passed. A supplementary offline replay in Chromium 158 also exited
successfully: NMOS/W65C02/Z80/Electron gallery choices, English and German
Starter and Expanded lessons, German INTRO-to-PIANO debugger controls, saved
song edits and offline `.sb3` reruns. Its browser version and flags differ from
CI, so this is additional rendered evidence rather than a replacement for the
selected CI browser checks or a native platform qualification.

The wired gallery's missing `resolveCodeTarget` import is also repaired.
All ten split-actions tests pass, including the actual callback, shipped
sources and benches, target aliases and a removed-import mutation. The rebuilt
browser passes STM32 source/bench loading and ATmega328P/ESP8266 status-LED
execution. The final 6502 C case loads the correct source and circuit, but
its hosted compiler POST returned `ERR_EMPTY_RESPONSE`; the local build also
lacked the optional LabWired Wasm asset. Its checksum execution remains
unqualified locally, with the original assertions unchanged.

**Earlier follow-up:** the preceding candidate `1dceb6cf` passed the hosted
[132-test native package run](https://github.com/CrispStrobe/brickwright/actions/runs/49217171991)
and the compiled Electron/6502 and graphics steps in the
[CrispBASIC run](https://github.com/CrispStrobe/brickwright/actions/runs/49217171977).
Its source checks, production build and corpus also passed. Remaining
simulation mock failures, audit report comparison and the six-route micro:bit
matrix expectation are repaired under the
[bounded fixture claim](../lanes/2026-12-14-native-app-integration-fixtures.md).
Only the two actually executed Pico suites acquire execution pointers.

### Final execution qualification — 14 December 2026

The complete native Linux lowering/package/provider run passes **139/139**
checks, including moving sprite overlaps and multiple sprite/tile callback
registrations. Its 15 recorded compiler/provider inputs remain unchanged
through the final main and supplier combination. The final source suite passes
**1,217/1,217**, and the final Controller lifecycle/handoff group passes
**185/185**, both with zero skips. The source suite uses a 192 MiB Node heap
limit after two retained process interruptions; no assertions or selection changed.
The earlier Robot/gallery/firmware/catalog observation remains **543/543** at its
recorded main2ea inputs. The later main2609 group completes 24 files with 938
passes and two existing PicoBB skips; its firmware-export process is interrupted
and requires complete hosted qualification.

Five peripheral fixtures retain accepted seats and their original electrical
partitions through the actual Circuit loader and save/reopen. The membrane
keypad uses an explicit eight-lead ribbon/header carrier. Missing carriers,
row shorts and disconnected controller rail feeds fail. The final combination
preserves main's 55 Pico 2 ELF images and five Pico GPIO/motor UF2 images.
Its supplier qualification executes 45 named firmware routes and 205
simulator scenarios across five languages, with rejection controls retained.

The ROM campaign has 216 passing checks across 19 files, composed from the
latest complete-file executions. Original failures and bounded cursor/capacity
harness repairs remain recorded. All 152 compiled Electron matrix builds and
four HTTP build/debug checks passed. The seven CPC tests retain all bilingual
reports as framed diagnostics, with zero raw stdout. Nineteen execution
pointers identify those actual successful runs. All 182 recorded ROM inputs
and the three matrix/HTTP sources still match the final combination.

The [complete qualification record](validation/native-app-final-gates-20261214/README.md)
and [final supplier record](validation/native-app-final-gates-20261214/final-combination/README.md)
distinguish measured source identities, package verification methods, original
failures and the local HTTPS limit on complete ASM execution. The current
supplier owners have landed. The published candidate must pass the complete
selected production, Build, native Linux and supplier gates. In particular,
the entire CrispBASIC production job must execute ASM, profile-picker and
matrix-UI commands successfully. Earlier dated observations remain intact;
all NA parent tasks and platform cells retain their independent completion
criteria.

### Authored source and compiler representation

The Code tab preserves one authored document with language, code, revision,
runtime and target. Generated views are projections tied to that revision;
they do not become authored source automatically. Pseudocode is the shared
readable interchange and can be that authored document. The shared
`SB3Creator` parser constructs an SB3 project, and the existing generators
walk its block graph. The game export model is another derived representation.
These are compatible ownership rules, not competing editable sources of truth.

An export must snapshot the selected authored revision, or the current edited
Blocks project and assets, and record which owns it. Parse authored pseudocode
through the existing parser. Do not force Blocks through a lossy pretty-print
round trip, silently substitute an old graph for new text, or make generated
BASIC/C an independently authoritative copy. Source maps must retain authored
lines and stable block identities.

The contracts are implemented in
[authored document state](../overlay/scratch-gui/src/lib/code-source-document.js),
[document records](../overlay/scratch-gui/src/lib/code-source-document-record.js),
the upstream [sb3-creator](https://github.com/CrispStrobe/sb3-creator), and
[Arcade conversion](../overlay/scratch-gui/src/lib/bw-makecode/export-arcade.js).
Native export must obey this existing ownership rather than introducing a
new editable IR.

### What MakeCode compiles today

| Route | Actual product | Reuse and remaining boundary |
| --- | --- | --- |
| Current project graph to Arcade Static TypeScript and assets, then PXT native compile | ARM Thumb game code linked with the exact prebuilt C++ runtime base; board-specific UF2/HEX | Genuine MCU firmware. The ordinary route does not emit per-game C and does not produce a macOS/Windows/mobile app. |
| PXT simulator compile | `binary.js` plus the simulator runtime | Useful behavioral reference; JavaScript execution is a separately named profile. |
| Upstream PXT `hw---vm` | PXT VM bytecode plus a native SDL host | Useful graphics/input/audio, assets and scheduler reference. The opcode interpreter means this is not per-program AOT. |
| Upstream PXT `hw---rpi` | ARM Thumb/Linux ELF route | A bounded ARM32 Linux route, not a general x64/AArch64 desktop backend. |
| Brickwright SAMD native-game route | Source-built ARM ELF executed by the LabWired CPU simulator | Genuine guest machine code and useful replay evidence; it does not establish a native host-OS graphical export. |
| Existing JavaScript/Python game exporters | Standalone web/JS or editable Python and their support runtimes | Preserve these useful products under their own execution/packaging profiles. They do not close this AOT milestone. |

The browser [PXT adapter](../overlay/scratch-gui/src/lib/bw-makecode/pxt-runtime.js)
requests native compile options, selects the runtime by `extinfo.sha`, and
invokes the PXT compile worker. The [CLI](../scripts/makecode.mjs) follows the
same project/source conversion boundary. A saved imported project reuses its
retained MakeCode files while the program fingerprint is current. A fresh
import can remain the selected source while its imported buffer is unchanged
and it is not known stale. Otherwise, export uses the selected current authored
input or current graph. The current hardware table excludes `rpi` and `vm`.
Unsupported conversions can currently produce warnings/comments, so release
quality native export needs an admission gate before compiling or packaging.

The pinned upstream Arcade `v4.2.1` source contains
[`hw---vm/sdlmain.cpp`](https://github.com/microsoft/pxt-arcade/blob/v4.2.1/libs/hw---vm/sdlmain.cpp)
and its [target configuration](https://github.com/microsoft/pxt-arcade/blob/v4.2.1/pxtarget.json).
PXT `v13.2.1` explicitly selects VM, processor or JS emission in its
[emitter](https://github.com/microsoft/pxt/blob/v13.2.1/pxtcompiler/emitter/emitter.ts).
The matching common-packages `v14.1.4`
[VM](https://github.com/microsoft/pxt-common-packages/blob/v14.1.4/libs/core---vm/vm.cpp)
interprets opcodes. Much of the Arcade game SDK, including its
[scene loop](https://github.com/microsoft/pxt-common-packages/blob/v14.1.4/libs/game/scene.ts),
is TypeScript compiled along with the game. Reusing the SDL renderer alone
therefore does not supply the sprite/tilemap/event implementation. The legacy
SDL host's platform conditionals are reuse candidates, not evidence of six
currently qualified app packages.

See also [MakeCode workflows](MAKECODE-WORKFLOWS.md),
[conversion journey](ARCADE-CONVERSION-JOURNEY.md) and
[SAMD adoption scope](SAMD-NATIVE-GAME-ADOPTION.md).

## Artifact, tooling and dependency contract

Each build receipt identifies source and asset digests, source revision,
language/runtime profile, compiler and supplier commits, target OS/CPU,
SDK/sysroot, flags, host ABI and output hashes. Report C generation, linking,
execution, installable packaging and signed distribution separately. Inspect
the actual artifact format and dependency closure and run it outside the build
tree; a renamed archive or generated CMake project is not a completed export.

The AOT route may link SDL and a compiled support runtime. Its normal program
logic must not fall back to JS, Python, BASIC or PXT bytecode interpretation.
Interpreter bundles and deliberate hybrid profiles remain separately labeled
choices with declared components. Unsupported operations and missing SDKs
produce distinct, source-located errors before a release package is returned.

Use native Clang/clang-cl, Apple Clang/Xcode and Android NDK Clang for the
corresponding platform builds. Emscripten is the first graphical web toolchain
to qualify. CrispLLVM is an optional build provider after its exact sysroot,
libraries and graphical host imports pass the same contract; a WASI console
pack does not supply SDL or an OS SDK. Adding all desktop/mobile SDKs to a
browser compiler is not a prerequisite for native app export. ACK remains a
separate compact/retro backend and can acquire additional explicitly qualified
targets; it is not the critical path for modern graphical packages.

The repository owner accepts **LGPL**, in addition to the already accepted
permissive licenses and MPL. Reuse an appropriate LGPL component when its
technical and distribution requirements fit; pygame need not be replaced just
because it uses LGPL. Inventory each linked or redistributed library, font,
asset and build tool by exact version and license. Record LGPL version, link
mode, notices, modifications, corresponding source and any replacement or
relinking requirements for the chosen package. GPL-only components retain
their separate optional/reference status; this decision does not change them.
[SDL itself is zlib-licensed](https://www.libsdl.org/license.php); dependencies
retain their own terms.

## Platform completion matrix

Every row is independently qualified. Pin OS/SDK/API floors in the first
implementation task; the table does not silently change existing support floors.

| Target | Baseline artifact | Required execution cells |
| --- | --- | --- |
| macOS | Mach-O program in `.app`, resources and declared libraries | Apple Silicon and x86-64 separately; universal packaging optional afterward |
| Windows | GUI PE `.exe` and required DLLs/resources, portable ZIP first | x64 first, ARM64 separately; x64 emulation does not qualify ARM64 |
| Linux | ELF and relocatable app directory/archive | x86-64 and AArch64 separately, declared X11/Wayland/audio paths |
| Android | NDK native program/runtime libraries in APK; AAB distribution separately | Physical arm64-v8a device, x86-64 emulator as a separate development cell |
| iOS | Ahead-of-time linked device app with resources; signed distribution separately | Physical ARM64 device and simulator artifacts recorded separately |
| Web | Wasm, browser host, resources and offline/PWA metadata as declared | Chromium, Firefox and Safari/WebKit; actual mobile browsers for mobile claims |

Android Activity/JNI and iOS application glue are ordinary platform services;
they do not change the compiled status of the game logic. Signing,
notarization, provisioning and store delivery are separate receipts from a
local runnable build. Native user packages must run without development tools;
web packages may require a declared static/local HTTP origin and browser.

## Desktop application priority and independent completion cells

For the first modern desktop packages, use generated C/C++ (or CrispBASIC C99)
and the pinned **platform Clang + SDK + SDL host**. ACK's separate
[native64 desktop backend plan](https://github.com/CrispStrobe/ack/blob/main/doc/WIDE-MODEL-TASKS.md#native64-desktop-implementation-slices-open-unless-cited-as-qualified)
does **not** gate NA-05 or NA-10. A compiler hosted on macOS/Windows, a C
source ZIP, an interpreter bundle, a native AOT console executable, an actual
graphical package and a signed installer are distinct output profiles.

The initial vertical path is **NA-00/01 → admitted NA-03/04 or pinned
CBAPP-00–03 → one platform-specific NA-05/09/10/11 execution cell**. Start
Linux x86-64 as the shared host/ABI fixture, then progress **Apple Silicon
(NA-05b.1) and Windows x64 (NA-05c.1) in parallel** as soon as the shared
host contract is stable. Intel macOS and Windows ARM64 retain separate DoDs;
the first supported per-OS/CPU/profile package does not need every other CPU,
source language or signing option to ship. Pin compiler/SDK, minimum OS,
SDL provider, CRT/framework/DLL policy and link mode in each first platform
implementation PR. User code must be compiled, never silently interpreted.

For every **advertised** source-profile and OS/CPU pair, record emitted source
and source-map checks, actual compiler/linker flags, app assets and dependency
closure, native execution of graphics/input/sound/files/start-stop, package
relocation/offline replay, and source/SDK/runtime/package hashes. Other source
profiles and CPU cells remain explicitly unsupported/pending. A queued or
cancelled GitHub runner is **missing native execution evidence**, not a
successful test and not a reason to block unrelated implementation, review
or narrower qualified host tests.

## Scoped tasks

All tasks are open. Names below identify owning components, not permission to
edit vendored copies: follow [upstream ownership](VENDORING-REGIME.md), publish
supplier commits, then adopt immutable pins. Each subtask can land separately
with its own evidence; a parent remains open until all required slices close.

### NA-00 — Freeze the authoritative source and reject lossy export

**P0 · Brickwright source/export integration + sb3-creator · no prerequisites.**

The current Blocks slice is available through **Blocks to web game** and
**Blocks to Python + pygame game**. Each export records the serialized project
graph and digests of the saved archive entries in `export-report.json`.
Both exporters take the same saved input. Applying an editor listing with
**To blocks** changes that input. Draft edits in Code stay editable until
applied. Unsupported blocks and missing assets refuse the export with their
target and block or asset reference. Project switches and edits during export
cancel the pending download.


- [ ] Snapshot authored language/text/revision/runtime or current Blocks and
  assets; bind every derived representation and build to that snapshot.
- [ ] Define admitted source profiles for Scratch-style projects, Arcade and
  generated BASIC. Preserve numeric/string/list behavior, project metadata,
  costumes, palettes, sounds and block/source identities.
- [ ] Convert all unsupported operations, lost assets and stale projections
  into a complete diagnostic list. No release export may silently compile
  comments, stubs or an older imported MakeCode file map.

**Done when:** text edits, block edits and asset-only edits all change the
correct build input; saved/reopened projects produce the same snapshot;
unsupported blocks and a deliberately stale projection fail at their authored
locations without destroying the editable project.

### NA-01 — Version application profiles and build receipts

**P0 · Brickwright export/build integration · depends on NA-00.**

**Implemented contract slice:** `bw-app` now provides the shared v1 producer
and consumer validators and a CLI receipt verifier. It distinguishes execution
kinds and stages; binds source, assets, target, required operations, dependency
inventory and exact compiler/runtime/SDK locks; and checks supplied artifacts
and source maps. Native verification also checks executable ELF entry mappings
and POSIX owner-execute permission. The bounded authored Arcade Linux provider
uses this contract; broader profile admission and editor integration remain
open. See [the contract](NATIVE-APP-CONTRACT.md) and
[the provider guide](NATIVE-APP-LINUX-PROVIDER.md).

- [ ] Define a descriptor for source/profile, entry points, required runtime
  operations, assets, target, app identity and build settings.
- [ ] Name native AOT, Wasm AOT, JS/Python package, interpreter and explicit
  hybrid results distinctly. Define required/optional operations and refusal
  behavior; a successful target must implement all required operations.
- [ ] Bind the descriptor to compiler/runtime/SDK locks, source maps, output
  and dependency digests, package format and qualification status.

**Done when:** producer and consumer validate the same descriptor; missing
libraries, mismatched source revisions, wrong architectures and an interpreter
artifact presented as AOT are rejected with actionable diagnostics.

### NA-02 — Select Arcade lowering and SDL reuse with a vertical probe

**P0 · Brickwright Arcade integration + compiler/runtime suppliers · depends on NA-00/01.**

**Landed probe slice:** the [Linux Arcade AOT probe](ARCADE-LINUX-AOT-PROBE.md)
records actual SDL/ELF execution for one strictly admitted source subset and
PXT frame/input comparison. It has a separate owner and receipt; the PXT VM
reference failed with `NO_BASE_HEX`, and general lowering and the complete task
acceptance remain open. The bounded authored Linux provider now connects this
probe to the shared source/build contract.

- [ ] Reproduce the pinned PXT Thumb/firmware and VM/SDL paths with one game.
  Inventory TypeScript SDK code, native shims, assets, fibers, GC and licenses;
  distinguish verified reuse from platform conditionals and unbuilt targets.
- [ ] Compare PXT typed-IR-to-C/C++ lowering, including the required TypeScript
  game SDK, with direct lowering of an admitted current project model. Record
  semantic coverage, maintenance ownership, unsupported extensions, generated
  code size and debugging implications. Keep the PXT VM as a reference or
  explicitly named compatibility option, not the AOT implementation.
- [ ] Produce one Linux graphical AOT probe and a decision record identifying
  the backend/runtime owners, SDL version and host ABI. Reuse upstream code
  where appropriate; do not make a new runtime repository without deciding
  ownership and consumer/versioning boundaries.

**Done when:** an actual ELF runs a game with input, moving graphics and sound,
and artifact inspection shows compiled user logic. The decision records how
the selected route will preserve Arcade SDK behavior and the remaining work
in NA-03/04. A wrapped VM or native-only renderer does not pass this probe.

### NA-03 — Implement admitted native semantics in bounded slices

**P1 · sb3-creator general lowering/runtime; Brickwright Arcade adapter or selected PXT backend · depends on NA-02.**

**Landed probe slices:** the separate [Linux Arcade AOT probe](ARCADE-LINUX-AOT-PROBE.md)
now records bounded integer values, control flow and procedures, periodic update
callbacks, and sprite destruction/recreation with creation-order layering. Its
documented fixtures compare native SDL frames with pinned PXT and exercise late
timers and repeated replacement. These admitted subsets do not yet provide the
general value, scheduling, ownership or graphics semantics required below; the
shared source/build contract and installable package integration remain open.

- [ ] **NA-03a, values and control:** define the derived native representation,
  numeric/string/list conversions, variables, arrays, procedures, closures and
  control flow for each admitted profile. Lower to inspectable C/C++; preserve
  source maps and positioned refusals. Do not impose C integer behavior on
  Scratch/Arcade without an explicit profile rule.
- [ ] **NA-03b, lifetime and scheduling:** implement allocation/GC or ownership
  needed by that profile, cooperative scripts/fibers, waits, events,
  broadcasts, cancellation, clones and teardown. Generated code must yield
  to the platform host; unsupported concurrency features block admission.
- [ ] **NA-03c, graphics and games:** implement the admitted sprite/costume,
  backdrop/tilemap, layering, collision, animation, controller and audio APIs.
  Preserve Arcade palette/scene/physics behavior separately from Scratch
  coordinates, costume centers and script semantics. Declare unsupported
  extensions explicitly instead of mapping them to superficially similar APIs.

**Done per slice:** independent behavioral anchors and replay against the
pinned existing runtime cover the admitted operations and their edge cases;
the same fixture executes from native generated code, and every excluded
operation refuses before packaging. The first released subset is documented
without implying full Scratch, TypeScript or Arcade compatibility.

#### NA-03d — Add C output to the Scratch game export model

**P1 · sb3-creator compiler and runtime, Brickwright export integration · depends on NA-00/01.** The headless slice can start alongside NA-04. The graphical package also needs NA-04 and NA-05a.

- [ ] Use the saved Blocks graph or the exact Stage Pseudocode revision and
  its current media through the existing
  [standalone source adapter](../overlay/scratch-gui/src/lib/standalone-game-source.js).
  Use the upstream [game model and capability report](https://github.com/CrispStrobe/sb3-creator/blob/204cfc87e4f160f7c22103ee7c1c1665297bbf39/docs/GAME-EXPORT.md).
  Extend sb3-creator's existing model and opcode lowering for a C backend.
  Keep the editable JS and Python exports available with their current hosts.
- [ ] Emit resumable C functions with explicit per-script state and a bounded
  step interface. Start with one Scratch fixture covering flag, key input,
  broadcast-and-wait, a procedure that yields, a clone-local variable,
  costume changes and stop/restart. Carry original block IDs, authored lines
  where available, and asset hashes into the receipt. Refuse out-of-scope
  operations with a block ID or source location before writing an artifact.
- [ ] Drive the same fixture and timed inputs through pinned Scratch VM,
  standalone JS, standalone Python and generated C. Assert expected script
  order, score, clone state and costume transitions at named checkpoints.
  Record known runtime approximations and keep any unresolved behavior
  outside the admitted native subset.

**Done when:** one real Blocks project and one equivalent authored Stage
Pseudocode project build from their current inputs, and the relocated Linux
SDL package plays the fixture with visible costume changes and keyboard input.
A stop/restart run exercises cleanup and a positioned rejection test
exercises an unsupported opcode. Retain the source map, asset hashes, replay
and platform receipt. The headless traces qualify semantics and the SDL run
qualifies actual presentation and input.

### NA-04 — Provide the SDL application host

**P1 · selected shared-host owner + Brickwright runtime integration · depends on NA-01/02; developed alongside NA-03.**

- [ ] Define versioned calls for framebuffer/texture/palette updates, sizing,
  keyboard/controller/touch input, clocks, audio queues, resources, storage,
  errors and shutdown. Specify byte widths, buffer ownership and threading.
  Keep profile language/physics semantics outside this low-level host boundary.
- [ ] Share frame upload and presentation, input events, PCM output, asset
  access and lifecycle between the Arcade and Scratch compiled adapters.
  Specify which side controls the clock and event pump and when frame/audio
  buffers may be reused. Keep Arcade scene timing and Scratch script timing
  in their respective runtimes. Use the same host contract for Linux SDL and
  the browser adapter when qualifying NA-08.
- [ ] Implement the selected SDL provider, with SDL3 preferred for new host
  work, and a distinct BBCSDL/SDL2 adapter where required. Identify exactly
  which PXT SDL services can be reused.
- [ ] Handle host-owned event loops, high-DPI scaling, resize, audio gestures
  or interruptions, suspend/resume and resource cleanup. Use SDL callbacks or
  a documented yielding interface compatible with mobile and browser hosts.

**Done when:** one deterministic replay exercises frame output, input, sound,
storage and repeated start/stop without a hung window or stale callback.
Pixel/audio tolerances, device-dependent behavior and the platform thread
contract are explicit. Qualify the same host interface with one fixture per
profile, using Arcade/PXT and Scratch VM as separate behavioral references.
Record reproducible frame and audio results, input mapping and clean restart
for each claimed SDL or web backend.

### NA-05 — Deliver desktop packages, one OS/CPU at a time

**P1 · desktop build/package integration · depends on NA-01/03/04 for the
chosen source profile, or on pinned CBAPP-00–03 through NA-09 for BASIC.**
Each platform build/qualification cell can close independently without
broad Scratch/Arcade/IDE parity. The parent stays open until its named CPU
cells and required profile-specific acceptance pass.

**Experimental Linux delivery slice:** the
[Linux AOT package command](LINUX-AOT-PACKAGING.md) returns an actual
relocatable x86-64 ELF archive for the admitted Arcade TypeScript probe.
It includes exact source, generated C, runtime sources, file checksums and
the observed system-library dependency closure. Independent qualification
extracts and executes original and edited game archives without the build
tree or development tools on PATH, checking full frames, input and queued
sound. SDL2 and platform libraries remain declared system dependencies.
The package builder keeps execution `not-run`; the qualification publishes
its own archive-bound observations. This is a bounded NA-05a delivery slice;
`app desktop` verifies the delivered provider directory and generates an
external [desktop entry](NATIVE-APP-LINUX-PROVIDER.md#generate-a-linux-desktop-entry)
for the actual installed location. The general Blocks/pseudocode source
contract, OS floor, desktop menu presentation, saved data, physical
display/audio providers and additional CPUs remain open.

- [ ] **NA-05a, Linux:** first relocate an x86-64 ELF graphical app using
  the admitted host, libraries/assets and declared X11/Wayland/audio paths.
  Pin libc/OS floor. AArch64 and other display/audio profiles are separate
  native acceptance cells and do not hold up an x86-64-only package.
- [ ] **NA-05b.1, Apple Silicon macOS:** using Apple Clang and pinned Xcode/
  SDK, deliver a genuine ARM64 Mach-O .app with resources and declared
  frameworks/SDL libraries. Observe SDL main-thread/event handling,
  keyboard/IME, Retina/DPI scaling, resize, audio, save/reopen, error exit,
  repeated start/stop and bundle-vs-user-data paths. Relocate the package to
  a path with spaces/non-ASCII, hide build tools/tree, run offline on a real
  ARM64 Mac and retain artifact and architecture/SDK hashes.
- [ ] **NA-05b.2, Intel macOS:** build a separate x86-64 Mach-O .app with
  the same admitted semantic fixture and platform-specific SDK/minimum OS.
  Execute on actual Intel macOS, with equivalent resource, event, audio,
  filesystem, lifecycle and relocation checks; Rosetta/ARM64 is not enough.
- [ ] **NA-05b.3, optional distribution:** universal .app only after
  independent ARM64 and x86-64 execution; Developer ID signatures, nested
  code, notarization/stapling and downloaded quarantine verification are
  separately reported outcomes, not a local ad-hoc app prerequisite.
- [ ] **NA-05c.1, Windows x64:** select/pin the Clang/Windows SDK/CRT and
  SDL/runtime ABI, build an actual x86-64 GUI-subsystem PE executable with
  manifest/icons and complete non-system DLLs. Verify machine/subsystem,
  imports, UTF-16 paths, DPI, keyboard/IME, mouse, audio, resize, file
  storage and clean shutdown. Deliver a portable ZIP first, extract to a
  new directory with spaces/non-ASCII, remove Node/Brickwright/compiler
  access, run offline on native Windows x64 and verify source/assets/hashes.
- [ ] **NA-05c.2, Windows ARM64:** independently qualify actual ARM64 PE,
  CRT/DLL closure and native Windows ARM64 execution with the same fixture;
  an x64 executable under emulation is not a native ARM64 receipt.
- [ ] **NA-05c.3, optional distribution:** installer upgrade/uninstall,
  shortcuts/permissions, Authenticode and downloaded signed-package tests
  are separate from an unsigned but verified portable x64 app ZIP.

**Done per advertised cell:** start with a real Blocks, pseudocode or BASIC
source revision admitted for *that exact* frontend/backend; download the
actual package returned by NA-10, relocate it and execute native compiled
user logic outside Brickwright and the build tree. Record graphics, controls,
audio, required assets, save/reopen, cancellation and clean exit with
independent behavior checks and source/artifact identities. Unsupported
operations refuse before packaging. Cross-linking, a generated project ZIP,
an interpreter-backed fallback or CPU emulation alone never closes AOT
execution. NA-11 holds the release receipts. The overall NA-05 parent
requires the stated CPU cells; a passing subset can ship with an explicit
target/profile claim.

### NA-06 — Deliver Android native applications

**P1 · Android host/build integration · depends on NA-01/03/04.**

- [ ] Pin SDK/NDK/Gradle and API floor; compile generated program/runtime C/C++
  with NDK Clang and package native libraries, SDL Activity integration,
  resources and app metadata into an APK.
- [ ] Implement touch/controller/IME, orientation, safe display bounds,
  background/foreground, surface recreation, audio interruptions and sandbox
  storage/import/export. Do not require an on-device compiler.
- [ ] Qualify physical arm64-v8a separately from the x86-64 emulator; add
  signing and AAB distribution as their own delivered build modes.

**Done when:** an export from NA-10 installs on an actual ARM64 device, plays
with visible graphics and sound, survives lifecycle events, preserves saved
state and uninstalls cleanly. Record OS/API, ABI and artifact hashes.

### NA-07 — Deliver iOS native applications

**P1 · iOS host/build integration · depends on NA-01/03/04.**

- [ ] Pin Xcode/SDK and deployment floor; link generated program/runtime code
  ahead of time into an app bundle with SDL and declared platform frameworks.
  Do not depend on JIT, desktop subprocesses or loading downloaded game code.
- [ ] Implement touch/IME, safe areas, orientation, audio session handling,
  suspend/resume, sandbox resources/documents and supported file exchange.
- [ ] Produce device ARM64 and simulator artifacts separately; define
  provisioning, signing and archive/export steps for the selected distribution.

**Done when:** the exported fixture installs and runs on a physical iOS
device, survives interruptions and restores saved data. Simulator execution
and credentialed distribution are distinct receipts. A generated Xcode project
alone does not satisfy the requested installable binary result.

### NA-08 — Deliver graphical Wasm applications

**P1 · web host/build integration; optional CrispLLVM supplier · depends on NA-01/03/04.**

- [ ] Qualify Emscripten C/C++ plus the selected SDL/browser host, including
  actual required libc/math/runtime libraries and imports. Export Wasm,
  resources and HTML/JS bootstrap without the editor or compiler service.
- [ ] Define browser event-loop yielding, audio activation, touch/input,
  persistent storage, offline cache upgrades and stop/restart. Declare
  worker/threads and COOP/COEP needs per profile; do not require threading
  merely because one supplier uses it, or remove a supplier's required headers.
- [ ] Scope a separate CrispLLVM graphical profile under LLVM-12 only after
  SDK/sysroot, link and host evidence exists. Preserve the existing compiled
  BASIC worker/SDL-stream route as an independently versioned provider.

**Done when:** an exported app runs from a declared static/local origin with
the editor/build service unavailable, and offline after installation as
advertised. Chromium, Firefox and Safari/WebKit each pass graphics, input,
sound and saved-state replay. Mobile-browser claims need device evidence;
WASI stdout or a blank canvas does not qualify this target.

### NA-09 — Adopt the compiled CrispBASIC application SDK

**P1 · CrispBASIC supplier + Brickwright BASIC integration · depends on NA-00/01 and relevant CBAPP tasks.**

- [ ] Adopt CrispBASIC's [CBAPP-00 through CBAPP-03](https://github.com/CrispStrobe/CrispBASIC/blob/main/COMPILED-APP-ROADMAP.md)
  descriptor, reusable C graphics host, compiled entry/lifecycle and packaging
  contracts by immutable pin. Reuse its in-process IDE bridge while replacing
  the interpreted dispatcher and scripting launcher on the selected AOT path.
- [ ] Qualify authored BASIC and an explicit Blocks/pseudocode-to-BASIC subset
  with composed source maps, numeric/string behavior and required graphics
  semantics. Route unsupported dynamic BASIC, raw native calls or game APIs
  to a positioned refusal or an explicitly requested compatibility profile.
- [ ] Consume the supplier's independently qualified desktop/mobile/web
  packages (CBAPP-04 through CBAPP-09), source diagnostics (CBAPP-10) and
  release/adoption receipts (CBAPP-11); share the low-level host where useful.

**Done per platform:** the actual exported BASIC application runs without
Brickwright or development runtimes, with graphics/input/sound/files and
diagnostics mapped to its authored source. An interpreter bundle remains
correctly labeled and cannot satisfy an AOT acceptance check.

### NA-10 — Connect editor and CLI exports to actual build providers

**P1 · Brickwright editor/CLI/build integration · depends on NA-00/01 and one working platform backend.**

**Bounded CLI delivery:** `app build` now offers
`arcade-linux-x86_64-experimental` for an explicitly authored JavaScript
document targeting Arcade. Its Linux x86-64 directory contains the actual ELF,
relocatable archive, immutable source/descriptor, statement map and common
receipt. The [provider guide](NATIVE-APP-LINUX-PROVIDER.md) defines strict
admission, observed build locks, progress/cancellation and qualification.
This closes the initial shared-contract-to-native-provider connection only;
the three parent tasks below remain open for the full requested source and
editor coverage.

The CLI input/descriptor/receipt boundary is implemented as `brickwright app`.
The Linux provider returns the requested artifact before reporting build
success. Saved authored Arcade documents now retain their reviewed editor
preferences through that same CLI path, with actual editor persistence and
native replay coverage. Archive/resource adapters and editor provider
controls, progress and cancellation remain
part of this task; the existing standalone export actions keep their own scope.

- [ ] Expose target/profile, actual capability, required build provider and
  package result through the existing export UI/CLI. Preserve authored source
  and asset ownership while compiling; do not silently promote generated C
  to another authored source.
- [ ] Define jobs binding source/asset digests, runtime/toolchain/SDK locks and
  target to returned artifact hashes, diagnostics and source maps. Support an
  installed native builder or platform CI worker first; browser SDK packs are
  optional additional providers. Treat generated build-project ZIPs as an
  intermediate export, not a completed native application.
- [ ] Provide progress/cancellation, deterministic resource packaging, clear
  missing-SDK/signing errors and clean handling of a source revision edited
  during a build. Return only artifacts for the requested immutable snapshot.

**Done when:** a user starts from Blocks and from authored pseudocode, exports
an installable/runnable graphical app, and runs it outside Brickwright. Repeat
with authored BASIC through NA-09. The UI distinguishes built, executed and
signed/distributed states without promoting an unqualified platform.

### NA-11 — Qualify releases and maintain a cross-platform corpus

**P1 · compiler/runtime suppliers + Brickwright release owners · grows with each prior task.**

- [ ] Keep small replayable fixtures for arithmetic/coercion, strings/lists,
  procedures, events/waits/clones, sprite/tilemap/collision behavior, assets,
  input, sound, saved bytes and teardown, plus unsupported-feature negatives.
  Use independent expected results and pinned source-runtime comparisons.
- [ ] Record build/link/execution/package/download evidence by source profile,
  OS/CPU, SDK, runtime and browser. Performance/startup/size measurements are
  comparisons with stated inputs, not assumed advantages of native code.
- [ ] Publish source maps, runtime API limits, licenses/notices and dependency
  inventories with versioned release artifacts. Qualify relevant LGPL linking
  and distribution arrangements with the actual delivered package.

**Done per advertised cell:** the released artifact, not only a local build,
passes clean-environment replay and the runtime/asset/source receipts match.
Missing physical-device, architecture, browser or distribution evidence stays
visible. No global green badge replaces the platform matrix.

Reuse the [Arcade differential harness](../scripts/arcade-differential.mjs)
and [its tests](../test/arcade-differential.test.mjs),
[authored document tests](../test/code-source-document.test.mjs),
[document records](../test/code-source-document-record.test.mjs),
[document bundles](../test/code-source-document-bundle.test.mjs),
[project snapshots](../test/makecode-project-json-snapshot.test.mjs),
[PXT runtime](../test/makecode-pxt-runtime.test.mjs),
[runtime bases](../test/makecode-arcade-bases.test.mjs),
[Arcade constructs](../test/makecode-export-arcade-constructs.test.mjs),
[fiber timing](../test/arcade-fiber-yield-timing.test.mjs) and
[frame clock](../test/arcade-frame-clock.test.mjs) where they express the new
contract. Some PXT tests skip without synchronized runtime assets; receipts
must report those skips, not count suite completion as native build evidence.

## Coordination with CrispBASIC CBAPP and NCOMP

| Track | Owns | Handoff |
| --- | --- | --- |
| [CBAPP](https://github.com/CrispStrobe/crispbasic/blob/main/COMPILED-APP-ROADMAP.md) | Compile admitted BASIC into a distributable graphical application. CBAPP-00 owns source admission and descriptor, CBAPP-01/02 the C provider and run lifecycle, CBAPP-03 resources and packaging. | NA-09 pins and consumes the supplier contract. NA-01/10 record the app and source identity, map diagnostics and expose qualified exports. |
| NA | Brickwright authored-source export, profile-specific Scratch and Arcade lowering, shared host, package orchestration and product qualification. | NA-04 owns the shared platform-services interface. A BASIC adapter can bridge typed services once the CBAPP SDL provider and renderer teardown are qualified. BBCSDL keeps BASIC VDU decoding and readback semantics. |
| [NCOMP](https://github.com/CrispStrobe/crispbasic/blob/main/NATIVE-COMPILER-ROADMAP.md) | Deliver the BASIC **compiler** as a native or embeddable tool. NCOMP-00–06 cover the existing compiler with a QuickJS-first native delivery path. NCOMP-07–11 cover the later JavaScript-free implementation behind the compiler ABI. | NCOMP-04 can supply an optional build provider after artifact parity. NCOMP-05/06 concern where the **compiler** runs. CBAPP and NA retain their own execution and distribution checks for what the compiler produces. |

CBAPP-00a, CBAPP-01a, CBAPP-02a and CBAPP-02b.1 already provide checked C
emission, the `direct-c-v1` callbacks, the callable entry and cooperative
cancellation. CBAPP-01b and CBAPP-02b.2 still cover the pinned SDL provider and
renderer teardown. Use the existing compiler route to qualify the first BASIC
app. Once the native build provider is proposed, require an exact supplier pin
and evidence of matching admitted input, descriptor, source map, diagnostics,
toolchain identity and artifact receipt before making it selectable.

CBAPP-04–09 qualify BASIC app packages per OS/CPU and web target. NA-05–08
qualify the corresponding Brickwright package cells, with runnable evidence
for each supported source profile. CBAPP-10 maps supplier diagnostics.
CBAPP-11 and NA-09/10/11 verify adoption from authored export through execution.
A host library, a compiler installer and a runnable game each have their own
release evidence.

## Delivery order and maintenance

Start NA-00/01 and NA-02 together, then prove one Linux x86-64 graphical
AOT slice through NA-03/04/05a/10 (or the admitted CBAPP/NA-09 BASIC path).
Once the host contract is stable, progress NA-05b.1 **macOS ARM64** and
NA-05c.1 **Windows x64** independently and in parallel. Qualify Intel macOS
and Windows ARM64 as distinct later CPU cells; unassigned runners do not
block implementation but cannot close the native execution DoD. Start mobile
and web lifecycle probes early, then close their packages independently. In parallel, start NA-03d with the Scratch model and one headless
replay. Attach its C output to NA-04 once the headless behavior matches the
admitted Scratch contract. CrispBASIC's supplier work progresses in parallel
and converges through NA-09. Keep native compiler delivery on the independent
NCOMP schedule.

Follow the [development workflow](DEVELOPMENT.md) and
[CI selection policy](CI-ON-DEMAND.md). Implementation claims own bounded
slices and tests for actual semantic or platform risks. This planning change
alters no compiler behavior, runtime pins, workflows or supported-platform claims.
