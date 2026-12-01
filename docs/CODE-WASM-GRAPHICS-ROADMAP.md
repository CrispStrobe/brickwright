# Code execution, Wasm, graphics and standalone export

This roadmap covers Brickwright Code, its example gallery and downstream
integration of CrispBASIC, ACK and Cowgol. The [coverage audit](code-profile-coverage-20261201.md)
records the starting gaps. The [execution qualification](brickwright-execution-qualification-20261201.md)
records the older app execution receipts. Keep Code IDE UI and Debugger work
coordinated with [the Code IDE lane](../lanes/2026-12-01-code-ide.md).

## Current implementation checkpoint

- **BWX-2 Controller:** Code → BASIC → CrispBASIC · SDL opens Controller
  Widgets for the display. Start inside the widget enables SDL keyboard
  input and audio on isolated web hosts. Other hosts use the CrispBASIC
  VDU preview in the same Controller location. Code Stop cancels the run
  and ordinary completion retains its final image until replacement.
  The web entry document and SDL assets supply the isolation headers.
  Native full SDL still needs its own delivery and execution checks.
- **BWX-3 artifact execution:** Choose Open compiled Wasm from the SDL
  profile's Run options. The viewer executes selected CrispBASIC Wasm bytes
  in a disposable worker and uses the supplier's ordered SDL transport.
  Fresh files from both supplier compiler targets rendered the expected RGB
  values. The test drawing emits identical bytes for both targets because it
  uses no GPIO imports. The application's source-to-Wasm link step and GPIO-bound Wasm
  needs a Circuit/board adapter and a separate target test.
- **BWX-4 first slice:** BASIC downloads standalone SDL HTML. Pseudocode
  downloads an SDL pen drawing for one green-flag sprite with supported
  pen, motion, constant repeats and waits. The export reads the current
  editor and preserves it. Offline execution of both outputs was tested.
  The broader game exporter still needs keyboard, sprite assets, runtime
  semantics and trace comparisons.
- **BWX-5b console:** From Cowgol on Scratch stage, Open Cowgol Wasm console
  loads a user-selected binary through the pinned Cowgol main application
  host. File size, memory, output and worker duration are bounded. The
  offline WASI and Brickwright print-only binaries were rebuilt from Cowgol
  main and tested in Code, along with invalid input. Cowgol already defines
  canvas and turtle callbacks in its Brickwright ABI. The next display
  increment should implement those existing callbacks and qualify a real
  Cowgol graphics producer. The console host supplies only print callbacks.
- **BWX-5a/BWX-6:** Cowgol's existing transitional CP/M payload remains
  pinned. The A02 archive's own manifest still marks its payload attribution
  policy unresolved. ACK #68's broad candidate and the larger target matrix
  remain separate source and execution qualification work. At this checkpoint
  [ACK #68](https://github.com/CrispStrobe/ack/pull/68) had advanced to
  `8d1a20dc2e487d71fd5d9c4bb9aa2731ded4eaa4` with its exact-head jobs pending.

Browser probes are `scripts/verify-code-crispbasic-sdl.mjs` (built directory
and optional supplier SDL live-applications directory) and
`scripts/verify-code-cowgol-application.mjs` (served URL and supplier WASI
`program.wasm`). The SDL asset integrity receipt comes from
[CrispBASIC full SDL CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46556604355).

## Use the correct display for the execution route

| Route | Display and implementation |
| --- | --- |
| Scratch or MakeCode Arcade | Continue using the existing stage or Arcade renderer. Scratch → MakeCode and authored MakeCode remain independent entry points. |
| CPCBasic, in app | The existing CPC worker owns its CPC framebuffer. Keep the CPC palette and pixel semantics when presenting it inside the shared Code UI. |
| CrispBASIC | Full BBCSDL is the first SDL path. CrispBASIC already supplies an interpreted SDL Wasm runtime and a shared SDL renderer for both compiled Wasm targets. Reuse its VDU decoder, typed request API and input/sound behavior. |
| Cowgol | Its current Wasm application API provides console and explicit host callbacks. Start with console execution. Qualify a typed graphics ABI and a display adapter as a separate task. Do not infer native VGA or SDL from the Wasm output format. |
| ACK and other machine code | Use the selected guest's real display contract, such as PC/XT video or Z80 video if the selected bench has one. ACK can host its compiler in Wasm and emit machine binaries or EM bytecode. Native Wasm application output is a separate upstream compiler project. |

Use the same terminology in Code, Help, the matrix, the catalog and exports.
Record compiler host, output format and execution host separately. A preview
of generated C, a successful link, a running CPU, and working display/input
are distinct capabilities.

## BWX-0 · Immutable supplier intake

**Inputs.** Record these observed canonical heads in source and artifact receipts.
Build from a SHA instead of resolving a moving ref during packaging.

| Supplier | Reference to use for intake | Current consumer constraint |
| --- | --- | --- |
| CrispBASIC | [main at f4307b7a44b7e0ec54f5dd2de6c245ded030c56c](https://github.com/CrispStrobe/crispbasic/commit/f4307b7a44b7e0ec54f5dd2de6c245ded030c56c) | The previous compiler files are byte-identical. Full SDL and compiled application payloads have separate packaging and runtime gates. |
| ACK | [main at 76faf5a006bdeb24b4308bea538cf0b788abdfd3](https://github.com/CrispStrobe/ack/commit/76faf5a006bdeb24b4308bea538cf0b788abdfd3) | Keep the working #63-derived multi-target consumer bundle until a reconciled successor passes the same routes. Use [#68 at 4d9cb494d1d25df07d953166878eba021f4c4895](https://github.com/CrispStrobe/ack/pull/68/commits/4d9cb494d1d25df07d953166878eba021f4c4895) for the broad candidate catalog. |
| Cowgol | [main at bb18e62388b65c4dbbc91f655d10e1e7d4197615](https://github.com/CrispStrobe/cowgol/commit/bb18e62388b65c4dbbc91f655d10e1e7d4197615) | Use main for the latest qualification. Default master is `f765aee981d6387f9e6e79b0149f9354ba87bd84`. Pull the production sources and exact A02 package through BWX-5. |
| bw-board | [master at 85a8a1a0f9041c47e5e8bdc99f825377bd34696c](https://github.com/CrispStrobe/bw-board/commit/85a8a1a0f9041c47e5e8bdc99f825377bd34696c) | Preserve the qualified Musashi integration at #818 until upstream master or a descendant contains it and passes the app gate. |
| bw-circuit-ui | [master at a1f737d362e90371f43415544d0c44de6038e01c](https://github.com/CrispStrobe/bw-circuit-ui/commit/a1f737d362e90371f43415544d0c44de6038e01c) | Verify it resolves the exact same bw-board install as the Code adapters. |

**Work.** Use `scripts/sync-crispbasic.mjs --dir <checkout> --ref <SHA> --pin`,
`scripts/package-crispbasic-compiler.mjs`, `scripts/package-ack-wasm.mjs` and
`scripts/package-cowgol-wasm.mjs` where their schemas fit. For a new asset
schema, adapt its own packager and manifest verification. Inspect source,
SDK, component and media notices independently. Update the actual runtime
pin only in the change that packages and tests those bytes.

**Done.** For each supplier, preserve the observed SHA, chosen source SHA,
output manifest/hash and applicable notices. Offline rebuild uses the packaged
payload. A tampered artifact fails verification. Re-run the preceding qualified
routes before replacing any shipped bundle. Record open PR candidates as such.

## BWX-1 · Example coverage and route identity

**Work.** Use `overlay/scratch-gui/src/lib/code-example-library.js`, the catalog
source modules and `bw-matrix/code-languages.js`. For each runnable profile,
give the catalog an authored EN/DE lesson with one stable concept ID and
explicit compatible variants. Bind a variant to the real action/profile
and asset conditions. A hardware alias gets the same listing only when its
pin, startup, ABI and input/output contract match. Where the compiler service
or guest media is optional, the app must distinguish an unavailable variant
from an empty catalog. Add the remaining C/ASM boards, ACK Pascal/Modula-2/BASIC,
compiled CrispBASIC, Cowgol, fe/Forth/Tcl and SPIKE Python rows tracked by the
coverage audit. Add one lesson for each new route as it qualifies.

**Done per route.** The current machine/filter finds the lesson. One title
appears once with clear target labels in its variants. Selecting a variant
shows the exact source, preserves or explicitly confirms machine/profile
changes, and participates in the existing machine history. Test loading and
the real Code Run, then assert expected console bytes, debugger state, pins,
pixels or guest files. Repeat offline when the route is advertised as offline.
Use a failing result or incompatible target as a control. Save a per-route
list of covered and remaining IDs.

### Initial gallery increment

The starter set adds two lessons per enabled ACK Pascal, Modula-2 and ACK
BASIC runtime pair, plus explicit ACK C profiles, direct C, Arduino, SDCC,
shecc, Smaller C, and selected AVR and 8051 ASM. It also adds compiled
CrispBASIC CP/M and conditional AVR examples, Cowgol DOS/6502/RISC-V,
in-app fe/Forth/Tcl, and SPIKE Python. The ACK coverage applies to the
current app payload. Add other languages and targets as BWX-6 qualifies them.

Use these tests with the built app URL and the shared Chromium executable:

- `node scripts/verify-code-ack-examples.mjs <url>`
- `node scripts/verify-code-c-gallery-routes.mjs <url>`
- `node scripts/verify-code-runtime-gaps.mjs <url>`
- `node scripts/verify-code-cpcbasic.mjs <url>`

Open cases include ZX Spectrum ASM machine-image loading, compiled CrispBASIC
AVR execution on the binary64 path where that service is unavailable for
testing, and newly enabled guest or Wasm targets. Keep the corresponding
qualifiers in the inventory until their execution proof exists.

## BWX-2 · First SDL screen in Code

**Standalone reference verified.** Reuse the web artifact from the successful
[supplier SDL job](https://github.com/CrispStrobe/crispbasic/actions/runs/46556604355).
The interpreted bundle reconstructed from its embedded runtime and retained
notices matched all 19 files in the build receipt before bundling a new
original numbered BASIC drawing. Chromium loaded it on loopback with
isolation, ran with subsequent network requests blocked, exited 0, and showed
three expected palette colours. This proves the standalone renderer path.
The Code profile, embedded lifecycle and Tauri surfaces are still BWX-2 work.

**Work.** Add a BASIC profile `CrispBASIC · SDL (in app)` on None / In-app.
Start with editable numbered or unnumbered source accepted by BBCSDL. Build
and pin the full BBCSDL web assets with the supplier's `npm run build:sdl:web`.
Read the vendored `SDL-WEB.md` before wiring. Mount a dedicated canvas in
Code's preview or Controller and adapt to the existing Code session/Stop
lifecycle. If serving inside an isolated child, make it own its canvas,
runtime, workers, focus and origin-checked message channel. Apply isolation to the web entry document and SDL assets. Recheck
ordinary Code and Controller routes in that document.
Use the isolated same-origin web host for full SDL and the VDU preview on
other hosts. Qualify full SDL on each packaged Tauri/WebView separately. Explain
unavailability if shared memory, isolation, workers or audio activation
are absent.

**Done.** From Code, run an original listing that changes pixels before
completion, reads a key or updates after user input, and leaves its last
frame visible. Assert canvas bytes and order, not a screenshot. Verify Stop
during startup and a live loop, reset and rerun, tab unmount, unrelated
canvas, and bounded heap/listener/worker use. Run once with network blocked
after the app's local assets are served. The help panel names the runtime,
supported platforms and limitations. Keep the existing interpreter/VDU view
and CPCBasic smoke tests green.

## BWX-3 · CrispBASIC compiled Wasm and SDL

**Implemented first source build route.** The opt-in
[CrispBASIC Wasm compiler service](../services/crispbasic-wasm/README.md)
builds edited source to WASI or Brickwright I/O. The SDL profile can run the
WASI result in Controller Widgets and download the same bytes. Work still
open includes a bundled compiler and full live SDL in the target WebViews.
The macOS custom-scheme WebView has a separate completed-output VDU preview
for WASI applications. It runs the same built Wasm in a worker and shows its
captured bytes in Controller Widgets.
The first GPIO binding uses the existing Circuit clock lease and requires an
Arduino Uno circuit. The run menu qualifies button input on D2 and LED
output on D13 in the production Chromium bundle. Stop and target changes
release pins and terminate the application worker. Keep the existing compiled file import in the test
coverage, including when a compiler service is unavailable.
The Brickwright Chromium test exercises edited source against the real linker,
checks the RGB palette inside the Controller widget and compares the WASI
download byte-for-byte. It also checks the typed GPIO imports in the other
ABI. The HTTP contract test covers origin, target, limits and hash failures.

**Requires BWX-0 and the display/lifecycle contract from BWX-2.** Stage the
supplier's compiled worker and runtime asset graph. Start with an owned,
prebuilt graphics fixture to validate the host; then connect author source
to the pinned compiler and a reproducible Wasm link toolchain. Inspect
`packages/crisp-basic/COMPILED-WASM.md`, `GRAPHICS.md`, and the CLI/build
scripts for exact target options and imports. The current Code C generator
alone cannot turn edited BASIC into a Wasm binary. Expose Build, Run and
Download according to where compilation actually happens and qualify an
in-app worker compiler separately from a native/hosted build service.

Use `createCompiledWasmSession` with `createSDLStream`. Route byte-exact
stdout into `display.write` and typed requests into `display.request`.
Keep stdout/stderr, terminal and VDU ownership explicit so programs do
not emit duplicate text. On completion drain and close the stream, retain
the canvas, and dispose it on replacement. Begin with `wasm32-wasi`; then
qualify `wasm32-brickwright` against its extra GPIO/timing imports. Grant
callbacks only for the selected logical board or Circuit binding.

**Done per ABI.** Edited source builds into a validated executable Wasm
module and the same downloaded bytes run in the advertised host. Test live
palette/pixel change before exit, ordered readback/input, clean completion,
cancellation during producer backpressure and no surviving workers. Include
WASI console, SDL and GPIO positive fixtures where applicable, plus unsupported
imports, wrong ABI and partial-payload failures. Check Chromium and at least
one independently supported engine or record which remains pending.

## BWX-4 · Standalone BASIC and Pseudocode → BASIC

**4a, authored BASIC export.** Add an export alongside Web and Python/Pygame,
using the supplier's `src/bundle-sdl-web.mjs` for the first SDL ZIP. Preserve
editable BASIC, runtime/license manifest, launch instructions, explicit
entry point and an optional downloaded `.wasm` artifact once BWX-3 is ready.
Use a supplied static server/launcher where HTTP isolation is required.
Consider native macOS/Windows/Linux packaging separately from the web ZIP.

**4b, Pseudocode game export.** Extend the existing game export entry
`sb3-creator-game-export.js` and shared model `sb3-creator-game-model.js` with
a BASIC emitter and BBCSDL runtime for a bounded first slice. Start with
single sprite/pen, clear, move, turn, wait, keyboard and deterministic frame
order. Map stage coordinates, timing and colours explicitly and reuse
model diagnostics. Treat costumes, clone/layer effects, audio, collisions
and unsupported blocks as independent increments. Use the same authored
project for Python, JS and BASIC comparison. Also retain a direct route for
authored BASIC which can use BASIC features beyond this projection.

**Done.** Expand the ZIP and run it outside Brickwright, offline. Verify exact
source and license retention, pixels, timing and input for a portable game.
Compare deterministic event and output traces with existing JS/Python exports.
An unsupported effect must identify the source operation before generating an
export promised as faithful. Save/reopen the source project without losing
its current profile or editable text.

## BWX-5 · Cowgol adoption and direct Wasm applications

**5a, refresh CP/M.** Start with the A02 archive and receipts pinned in BWX-0.
Update `cowgol-wasm/{pins,client,pipeline,worker}.js` and the packager to use
the reviewed supplier API or an equivalent thin adapter. Keep both targets.
The 8080 path uses the owned assembler, the Z80 path retains its current
assembler, and the optional GPL reference emulator is separate from the
existing bw-board runtime.

**5b, direct application Wasm.** Brickwright can build edited source and
run both `wasm32-wasi` and `wasm32-brickwright` console applications via the
[configured compiler service](../services/cowgol-wasm/README.md).
The source pin is Cowgol main `f140190f84062ab074ce036d55dd4f0ba8db9996`.
The two console routes reuse the existing application worker and offer the
same artifact bytes through Download. GPIO, canvas and turtle remain
separate host bindings.

Read Cowgol's `doc/brickwright-wasm.md`.
Integrate a reproducible direct application build for `wasm32-wasi` and then
`wasm32-brickwright`, using the actual `compile-wasm.py` output and
`application-host.mjs`. Its Wasm-hosted frontend/backend/linker for C output
is a separate package. Qualify a native/hosted build first if a vendorable
browser link toolchain is unavailable; label it accurately. Run emitted Wasm
in a disposable worker with explicit imports. Add a shared display adapter for the supplier's existing typed canvas and
turtle ABI, with tests for a real graphics producer, input and frame ordering.

**5c, 23-target reach.** Import the supplier's `doc/brickwright-targets.json`
as a candidate inventory with exact target IDs. Close the existing DOS,
Eater and AVR paths first. Then qualify RISC-V and RP2040 SRAM separately,
then micro:bit, ESP, STM32, PyBadge and STC89C52RC using their documented SDK
outputs. Include native C host and embedded-console where supported and
keep the compiler-tools entry as authoring only.

**Done per target.** Build a positive listing with the canonical target
driver, record format and manifest, run it on the correct machine/runtime,
observe expected console, display or board I/O, and run negative ABI and
missing-media controls. Test Code Run/Stop/Download and offline claims with
the actual payload. Count software simulation and physical execution separately.

## BWX-6 · ACK 148-pair intake and Wasm feasibility

**First expanded Download batch.** The current packaged compiler now exposes
42 additional language/target pairs across 11 targets under Download while
Scratch stage is selected. Their output formats were checked at -O0 and
-O1. The production Chromium test downloaded all 42 with no remote requests.
The [next-batch inventory](code-target-qualification-20261201.md) maps all
148 ACK candidates and 23 Cowgol build targets to current status.

**6a, consume #68 after reconciliation.** Keep its exact catalog at
`wasm/targets.json` as the candidate inventory. Tie every candidate to compiler
host and guest ABI. Compile and execute one positive and one independent
negative fixture per language/target pair before offering Run. Preserve
`-O0` and `-O1` receipts. Work in order: current CP/M, DOS, PC/XT, Z80 and
i51 coverage on the new bundle, then Fortran/Occam/Algol cases on qualified
hosts, then PDP-11 V7, EM22/24/44/EMVM, Linux i386/MIPS/PPC, Minix 68K, legacy
Mac and VideoCore IV. Use Musashi for the existing verified Linux 68K
contract. Treat guest media availability, 8051 RAM/serial and Algol data
models as explicit per-pair constraints. PDP-11 C, Pascal, Modula-2 and ACK
BASIC run through the local RL02 disk and packaged Open SIMH worker.
The compiler now uses merged ACK #68. Its V7 archive contains the merged
signal fix from ACK #97 directly. See
[the V7 qualification](ACK-EXECUTION-QUALIFICATION.md#pdp-11-unix-v7).

The compact `emvm` target has four qualified Scratch stage profiles. Code
runs integer EM bytecode in a worker and streams output to Controller.
The `em22`, `em24`, and `em44` profiles share the full EM console interpreter
for C, Pascal, Modula-2, and ACK BASIC. Each verifies its own image widths,
finite arithmetic, console output, and worker lifecycle. See
[the EM console qualification](ACK-EXECUTION-QUALIFICATION.md#em22-em24-and-em44-consoles).

Fortran, Occam, and Algol 68S are available through the floating-point
EM console profiles listed below. For other targets, qualify their
examples and artifact formats, and add Run after an exact output or
hardware-state check in the matching Brickwright runtime. Use the same
compiler pin for both Run and Download.

The packaged compiler and EM interpreter now pass both optimization
levels for the pinned ACK greeting and channel fixtures in Occam on
EM22, EM24, and EM44. The Algol 68S greeting and 18-check runtime fixture
pass on EM24 and EM44. The standard-stream seek fix in the EM interpreter
allows the Fortran greeting and multi-file integer fixture to pass on
all three models. The runtime tests check formatted output, seek errors
for standard and out-of-range descriptors, and denial of file opens.
Code offers source import and export and one runnable gallery example
per model, with the same profile for Run and .out download. Keep
other machine runs gated by their own execution evidence. Fortran and
Occam have CP/M and DOS 8086 profiles with exact greeting and algorithm
output checks. Both languages and Algol 68S also run on the Linux 68K
console through the pinned Musashi package. The Algol fixtures require
the scoped SoftFloat-backed decoder. The Linux i386, MIPS, and PowerPC
profiles provide ELF downloads for Fortran, Occam, and Algol 68S. The
artifact gate compiles at both optimization levels and checks the ELF
machine, byte order, segment bounds, and entry point. The live Code gate
compares each download with the packaged compiler while blocking remote
requests. Add a Run profile for a new ABI after a Brickwright runner
executes both a greeting and an arithmetic fixture and shows the exact
output in Controller. Verify Stop, machine-change cleanup, and a fresh run
after cancellation in the same Code gate.

**6b, Wasm application research.** Scope feasibility upstream in ACK first.
Compare translating EM bytecode into validating Wasm against a WebAssembly
backend with explicit runtime/startup/link contracts. Use C console
arithmetic and I/O as the first positive fixture, then independently qualify
Pascal/Modula-2/ACK BASIC and other feasible frontends. Record limitations
such as memory widths, traps, files, foreign calls and stack behavior.
Running EM on a Wasm-hosted interpreter can be a separate useful profile.

**Done per pair.** Regenerate the candidate/verified inventory from the pinned
manifest and mapping. Each available Code route links to an executable receipt
with actual program evidence and a lesson. Each remaining pair has a reason
and dependency such as missing guest, media, ABI adapter or compiler support.
A Wasm application row requires an emitted interoperable Wasm module executed
in a separate host, including inspection of its imports and a download test.

## BWX-7 · Close graphics and execution coverage across suppliers

**Work.** Reuse the display/session surface for target-specific framebuffer,
terminal, pixels and input. For CrispBASIC separately qualify each feasible
runtime among the 34 targets in its supplier catalog, including Linux ELF,
AVR, RP2040, SDK boards and compact legacy targets. Keep source generation
available for targets with an export contract. For Cowgol and ACK reuse the
inventories above. Use existing machine renderers for native display output,
and explicit typed adapters for portable runtimes. Update the Code matrix
from these same capability records.

**Done.** Report all CrispBASIC targets, all 23 Cowgol targets and all 148 ACK
candidate pairs with evidence/status and environment. The build, output,
execution and display claims independently match observed behavior. Tests
cover machine switches, Stop, input focus, stale payloads, and reset across
MakeCode, CPCBasic, SDL, console and native machine views.

## First implementation

After pin and example work, take BWX-2 first. An authored BASIC listing
exercises the existing, working Wasm SDL runtime without depending on a new
compiler linker or game emitter. Use that result to qualify the compiled
CrispBASIC path in BWX-3, then the standalone web export in BWX-4a. Cowgol
CP/M intake can run in parallel. Direct Cowgol Wasm and wider ACK execution
then have a proven session/display contract to integrate against.
