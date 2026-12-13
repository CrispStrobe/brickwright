# Code IDE roadmap

Updated 2026-12-12. The first IDE-01, IDE-02 and IDE-03 slices are implemented.

Improve the existing CodeMirror 6 editor and shared Code/Debugger session.
This document owns the next eight tasks. The [Code IDE contract](CODE-IDE.md)
retains architecture, source identity and qualified-runtime evidence.

## Starting point

Code already has navigation, breakpoints, source highlighting and shared
execution controls. Source debugging, locals and frames exist on selected
routes. The advanced Debugger already provides memory/disassembly, conditional
block breakpoints, watchpoints, history and supported reverse execution.
Reuse these implementations through their existing execution owners.

The first IDE-01 slice removes the old pseudocode fallback for unrecognized
languages. The common debug interface has line breakpoints and a bounded
Inspect result, but no general frame/scopes/variable-tree contract.

## Implementation choices

Keep CodeMirror 6. Reuse parser/compiler metadata for small language services;
qualify the official CodeMirror LSP client and worker/native transports where
they improve a selected profile. Use DAP concepts for shared inspection while
retaining the existing runtime owners. Extract workspace, language and build
controllers incrementally as their features leave the large Code component.
New shipped dependencies must meet the existing permissive-license policy.

## IDE-01 — Language correctness

**In progress; first slice implemented.** Give each registered editor language an explicit grammar family
or plain-text fallback. Keep indentation and comments specific to that mode.
Preserve lazy loading and the existing CodeMirror editor.

**Done when:** unsupported languages never silently receive pseudocode syntax;
representative comments, literals and structural forms use the intended mode;
Enter/comment behavior matches it. Delayed grammar loading cannot replace a
newer selection. Editing, undo, breakpoints and source identity survive mode
changes. Tests exercise real CodeMirror state and transactions.

**Implemented:** explicit mode selection and plain-text fallback; a common
Pascal lexical mode; BASIC colouring for ACK BASIC; pseudocode-only Enter
indentation through the normal CodeMirror command. Newline and indentation
undo together, pasted text stays unchanged, and string/comment colons do not
open a block. Existing deferred C/Python/JavaScript modes remain lazy.

**Remaining:** qualify additional grammar families for the profiles still
using plain text; expand dialect-specific syntax/comment-command coverage.
The existing ASM/CARDIAC label tag warning also needs a bounded correction.
This lexical slice does not provide completion, semantic diagnostics or a
Pascal dialect validator.

## IDE-02 — Problems

**In progress; first slice implemented and locally qualified.** Normalize compiler/parser diagnostics into document, revision,
profile, severity, range and message. Add a Problems list, editor markers and
navigation while retaining raw build output.

**Done when:** a real failing build yields a clickable diagnostic on the correct
source range; edits, profile changes and late replies cannot publish stale
results. Generated locations are mapped only with producer evidence; otherwise
the diagnostic names generated output without inventing an authored location.

**Implemented:** Python → Blocks, pseudocode → Blocks and CrispBASIC compiler
failures feed a keyboard-accessible Problems list and CodeMirror's native lint
markers and range navigation. Results belong to the exact document, buffer
revision and language/profile; edits, replacement, cancellation and late replies
cannot revive stale markers or navigation. Build logs remain available and
diagnostic markers stay separate from execution-line highlighting. Numbered
BASIC uses physical line markers when compiler columns refer to prepared text;
generated C and other unmapped output have no authored-source link.

**Remaining:** qualify additional compiler/parser providers and migrate legacy
runtime error highlighting into Problems. Hosted qualification is pending in
[integration PR #2609](https://github.com/CrispStrobe/brickwright/pull/2609).
The [lane record](../lanes/2026-12-09-code-ide-problems.md) contains the bounded
slice's Node, browser and dependency evidence.

## IDE-03 — Completion and navigation

**Two providers implemented.** A shared language-service
**JavaScript and Python providers implemented; expansion remains.** A shared language-service
interface supplies completion, hover/signatures, outline and go-to-definition.
The first providers are the in-app JavaScript and Python/Skulpt consoles, with
local declarations from their packaged parsers and explicit runtime API information.

**Done when:** suggestions reflect the selected language/runtime and available
APIs; outline and navigation use the current revision; stale replies are
ignored. The first provider works offline with packaged assets. Further
providers load on demand and declare the operations they actually implement.

**Implemented:** independent lazy, capability-declared providers; source/revision/profile
and per-operation ownership; guarded completion acceptance and current-symbol
navigation; compact English/German controls and keyboard commands. Local
bindings shadow the API catalogue; owned task helpers appear only for the
owned console profile. Board, simulator and guest routes do not inherit
console suggestions. Editing/undo, cursor movement, profile changes and
replacement invalidate stale results. Navigation preserves source, Problems
and debug markers; completion is an ordinary undoable source edit with the
existing invalidation rules. Loaded packaged assets work offline.

The [BBC BASIC assembler provider](BBC-BASIC-6502.md) adds CPU-specific
completion, opcode and timing information, a label outline and local
definitions for the in-app `bbc6502`, `bbcw65c02` and `bbcz80asm` profiles. In the built GUI,
the [browser check](../scripts/verify-code-basic-6502.mjs) tests completion,
undo and navigation, then steps from BASIC to the guest processor. It runs
fifteen NMOS, nineteen W65C02 and five portable Z80 examples, then reopens an edited project
for each CPU offline after warming the editor. A browser with an empty cache still needs the editor assets.

The optional CrispLLVM v0.4.0 pack supports completion, signature help and
syntax checks for the C and C++ profiles described in the [Code guide](CODE-IDE.md#c-with-crispllvm).
It provides statement breakpoints on STM32F103 and RV32. The editor also
supports [hover and definition lookup](CODE-IDE.md#clang-symbol-navigation-on-development-builds)
with a compatible development build. These controls stay hidden with the
released adapter 0.7.0.

Python adds module/function bindings, parameters, local import aliases,
declaration-based signatures and a catalogue checked against the real Skulpt
worker. Its function scopes, enclosing defaults and local shadowing follow
Python rules. Imported members, class bodies, comprehensions, lambdas and
dynamic/redirected scopes do not acquire guessed definitions. The
[Python lane](../lanes/2026-12-09-code-ide-python.md) records its separate PR and
qualification; it respects #2609's integration push freeze.

**Remaining:** qualify additional language/runtime providers; expand supported
language-specific binding and type information where producer evidence supports it.
The JavaScript and Python providers perform single-document lexical analysis, with no external
import resolution, general object/type inference or assignment dataflow.
Fresh-launch offline packaging and assembled-app qualification remain separate
from the reproducible component check. See the [usage and contract](CODE-IDE.md#language-tools-first-ide-03-provider)
and [lane record](../lanes/2026-12-09-code-ide-language-services.md) for the
delivered subset and evidence carried into integration PR #2609.

## IDE-04 — Debug workspace

**Planned.** Keep source, inspection and the current machine visible together
in resizable panels. Reuse Code, Debugger, Controller and history components.

**Done when:** docking, collapsing and switching panels preserve editor state
and the same execution owner. A breakpoint journey proves unchanged session,
PC and output across Code/Debugger/Controller transitions. Keyboard access and
a compact layout work; advanced tools remain available without opening all
panels. Historical inspection stays distinct from restoring a machine.

## IDE-05 — Inspection

**Planned.** Extend the common adapter with stop-scoped frames, scopes, paged
children and read-only watches. Reuse existing 8051 locals/callers and
interpreter values.

**Done when:** frame selection shows supported values; aggregates load in
bounded pages; handles from earlier stops or replaced runs are rejected.
Changed values are visible. Optimized-away, unavailable and approximate data
remain explicit, and wide integers retain precision. Each provider advertises
only implemented inspection operations.

## IDE-06 — Source breakpoints

**Planned.** Replace bare line lists with stable source-breakpoint records:
enabled state, binding information and independently advertised hit counts,
conditions and logpoints. Reuse existing machinery where semantics match.

**Done when:** a real loop proves hit-count and logpoint behavior on the first
supported adapter. Conditions inspect the intended scope and report unsupported
expressions. Edits preserve requested markers without binding them to a
different compiled revision. Unsupported options explain their limitation;
existing block and machine breakpoints continue working.

## IDE-07 — Project workspace

**Planned.** Add project documents, tabs, file search and build/run configurations
while preserving authored/generated source identity and project persistence.

**Done when:** a two-file project survives save/reopen and export/import with
its names, text and entry point intact. Open documents retain independent undo
history. Diagnostics/debug locations select the correct file and revision.
Old projects migrate without source loss. Multi-file builds appear only on
routes whose compiler/runtime supports them.

## IDE-08 — Runtime expansion

### Electron execution and replay, 11 December 2026

The [Electron panel](BBC-BASIC-6502.md#choose-how-to-run-electron) now
shares one gallery and one editable draft across the offline interpreter
and two optional compiled workers. ASM-11c covers 6502 watchpoints,
instruction stepping, immediate edits, rewind and explicit checkpoint
restore on both targets. Opening a project runs no program and initiates
no build. A compiled restore requires choosing its matching target.

ASM-11e now separates [completed Starter work](BBC-BASIC-6502.md#save-completed-starter-work)
from the live input journal. The editor prepares line-preserving transfer
hooks and supplies each expanded listing with its own local record.
The [worker tests](../test/basic-electron-compiled-matrix.test.mjs)
ran all 76 listings on both compiled targets with debugging on and off.
For the 38 Expanded listings on each target the debugger stopped at USR,
inspected the caller, watched the write to &72, restored the guest, stepped
one instruction and returned through RTS to BASIC. That covered 76 clean
runs and 64 more with records saved in the other language. The final
instruction counts, &72, &73 and activity state matched the source worker.

Both compiled backends now share [BASIC and 6502 controls](BBC-BASIC-6502.md#trace-a-piano-note-in-compiled-basic).
On Chromium 141 with a local compiler the editor stopped at BASIC line
120, showed the indexed score, entered CLC, watched &73, restored the
store and returned to BASIC at line 130 with pitch%=101. A separate
19-activity run alternated compiled targets, reopened the project in
a fresh offline context, reset and imported JSON and continued PIANO in
German without changing SOLVER. Failed imports and a full storage quota
are covered by the editor tests.

Repeat on a deployed isolated origin with the matching compiler. Include
cancellation during a build, audio after replay and a fresh run on another
backend. Original 32 KiB workspace, cassette and timing comparisons remain
separate from the host-backed teaching environment.

**Other profiles** still need JavaScript source debugging and wider adoption
of the [compiled CrispBASIC debug protocol](../packages/crisp-basic/docs/debug-protocol.md).
Prioritize other runtimes by verified supplier hooks.

**Done when, per slice:** the real runtime proves its advertised breakpoint,
step, Stop/rerun and inspection behavior. JavaScript declares its language/async
subset and prevents duplicated external effects during any replay. Compiled
BASIC distinguishes native POSIX, compiled WASI and the BBCSDL interpreter;
host requirements and capability gaps remain explicit. Stale replies cannot
affect a replacement run. A language label never implies universal debugging.

### CrispBASIC graphics on simulated boards

The isolated Scratch-stage route runs full BBCSDL in a Controller widget.
Choose **Run SDL in app with Arcade controls** and load **Move a pixel with the
Arcade controls** for a 160 × 120 screen with D-pad and A/B input.
Twelve lessons use this action. Both matrices show the isolation requirement,
and the Code Run menu and Examples list offer the Arcade route when the
preview supports it. The regular SDL profile still offers the VDU canvas on
a preview without isolation.
Use `scripts/verify-code-crispbasic-sdl-arcade.mjs` with isolated and
ordinary preview URLs to check selection, fallback and controls. Use
`scripts/verify-code-crispbasic-sdl-arcade-examples.mjs` with the isolated
preview URL to run the new lessons through the gallery.

With a configured CrispBASIC compiler and toolchain access, the same Stage
profile offers **Build Wasm and run** and two Wasm download formats. The compiled
WASI program draws in Controller through BBCSDL on an isolated preview and
through the VDU canvas on an ordinary preview. **Build Wasm and run on Arduino
Uno circuit** requires isolation and a drawing with one Arduino Uno. It drives
the simulated circuit through the Brickwright I/O ABI. Use
`scripts/verify-code-crispbasic-wasm-builder.mjs ISOLATED_URL ORDINARY_URL COMPILE_URL`
to check actual pixels, artifact reuse, both downloads, the missing-circuit
message and a wired LED transition.

On the isolated preview, **Build Wasm and run with Arcade controls** compiles
the same editor listing to WASI and opens the D-pad and A/B widget in Controller.
The buttons feed the BBCSDL key queue used by compiled `GET` and `INKEY`.
The toolbar can reuse a WASI artifact built from the same listing. Select the
Arcade action after loading a gallery lesson to run its compiled version. The
ordinary preview offers the WASI canvas without Arcade controls. Use the same
two Arcade verification scripts with `--compiled` to check the compiled route,
including keyboard input, normal exit, retained pixels, rerun and Stop during
a blocking input read.

PyBadge and micro:bit V2 run compiled BASIC firmware in their board simulators.
The serial widget can show the same firmware output as a VDU display. The
isolated preview offers BBCSDL and a canvas preview. If BBCSDL fails to prepare,
Controller replays the captured bytes in the canvas. Switch between renderers
or retry SDL while the firmware and its text console keep running. The ordinary
preview uses the partial VDU canvas.
The physical display models are independent of this serial display. **Draw a
line and rectangle on the PyBadge TFT** selects **PyBadge · TFT and serial**
and sends SPI display commands from the firmware. **PyBadge · Serial** keeps
the board console and GPIO without attaching the display controller.
The Code Run menu and both matrices expose these two PyBadge actions from
the same language routes. Availability depends on a configured PyBadge
compiler, bundled LabWired assets and toolchain access. **Scan the 5 × 5 LED matrix** uses the simulated micro:bit GPIO
multiplexer. A reverses the scan and B reduces the brightness.

Each simulated graphics route has twelve BASIC lessons. For PyBadge, choose
**PyBadge · TFT and serial** to draw frames, crosshairs, bars, pixels and
animations with the simulated ST7735R. For micro:bit V2, the matrix lessons
cover brightness, moving patterns, buttons and serial input. The catalog
keeps both sets on their board-specific SDK profiles and Run actions.

Native simulator probes verified PyBadge TFT colour and edge coverage, plus
the micro:bit matrix scan, brightness, clear, buttons and two-way serial.
The pinned LabWired engine wakes the Arduino legacy UART driver when input
arrives. **Choose an LED from the serial console** prompts while the matrix
is visible, shows the chosen position and prints its index. The engine
qualification sends `7\r` and expects `8` from a separate BASIC calculation,
then checks all 25 matrix positions and both buttons.
Physical-board execution remains unqualified.
[LabWired WASM build and release](https://github.com/CrispStrobe/bw-board/releases/tag/labwired-wasm-71be0f25).

1. **Render firmware VDU in Controller.** Add a byte-preserving subscription at
   the LabWired serial boundary in
   [debug-runner.js](../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js).
   Route it to the shared BBCSDL stream from the pinned CrispBASIC supplier,
   using the existing Controller screen face. Make VDU interpretation an
   explicit choice on firmware runs so textual serial remains available.
   Keep the guest board and the host renderer named in the run UI. Done when
   both firmware targets visibly draw a two-colour fixture, a fragmented VDU
   command containing zero and high bytes renders identically to replay, and
   Stop and machine switching detach the producer without leaving a stale
   widget or dropping serial from the next run.
2. **Drive the PyBadge display from its firmware.** Extend the CrispBASIC SDK
   host and Brickwright's
   [SAMD profile](../overlay/scratch-gui/src/lib/bw-debug/samd-software-profile.js).
   Start with clear, pixel, line and filled rectangle primitives backed by
   display-controller writes. Verify the PyBadge wiring and crop against the
   actual target before adopting the existing ST7735R simulator model. Publish
   the emulator's image in the PyBadge Controller widget. Done when an ELF
   compiled from edited BASIC produces expected coloured pixels at the screen
   edges, updates during execution, and leaves UART, GPIO and input working.
   Record physical-board results separately when hardware is available.
3. **Expose the micro:bit V2 matrix to BASIC.** Add target-specific plot, clear
   and brightness operations in the SDK host. Show the frame from the
   LabWired 5×5 device in the micro:bit Controller widget. Done when a compiled
   HEX produces a directional animation across all 25 cells and keeps button
   and UART events responsive. A colour display requires a separately named
   external module and a matching board model.
4. **Reuse the Controller screen for MakeCode Arcade-sized programs.** Fit the
   host SDL canvas to a 160×120 viewport with pixel-preserving scaling and
   route the widget buttons into BBCSDL input. Publish this as an in-app
   CrispBASIC action. Done when a BASIC sprite crosses all four edges within
   the logical viewport, D-pad and A/B input reach the active program, and
   Stop clears the input handlers. Reuse the native PyBadge driver for
   firmware on that board once the display work above qualifies.

### External colour TFT for micro:bit V2

Add an optional **micro:bit V2 + ST7735R TFT** simulator route for
CrispBASIC. Use the existing nRF52 SPI master and ST7735R display models.
Start with the micro:bit YAML in `bw-board/src/labwired-catalog.js` and the
SPI header in `bw-circuit-ui/src/parts-data/microbit_breakout.json`. The
breakout labels P13 as SCK, P14 as MISO and P15 as MOSI. Define and document
the CS, D/C and reset connections in the same board contract consumed by
the firmware build and the example circuit.

The prototype uses the nRF52833 SPIM2 peripheral. Its simulated 128×160
ST7735R is write-only. The firmware and board model share the three control
pins in
[microbit-tft-board.js](../overlay/scratch-gui/src/lib/bw-debug/microbit-tft-board.js).

| ST7735R signal | micro:bit V2 edge pad | nRF52833 GPIO |
| --- | --- | --- |
| SCK | P13 | P0.17 |
| MOSI | P15 | P0.13 |
| CS | P12 | P0.12 |
| D/C | P16 | P1.02 |
| RESET | P2 | P0.04 |

The compile service enables `/compile/microbit-v2-tft` with
`BW_ENABLE_MICROBIT_BASIC_TFT=1`. Build the editor with
`BW_CRISPBASIC_MICROBIT_TFT_ENDPOINT` after pinning a LabWired release
that samples GPIO chip select before scheduled SPIM EasyDMA transfers.
The Code action is **micro:bit V2 · External TFT and serial**. The starter
**Draw two colours on the external micro:bit TFT** draws a line and
rectangle, lights the onboard matrix, accepts a number over serial and
lights separate matrix LEDs in response to A and B. Use
`scripts/verify-code-microbit-tft.mjs` to qualify the assembled web build
and compiler endpoint headlessly.

The Circuit Editor uses the **ST7735R TFT 128×160** part and the
**Draw two colours on a wired micro:bit TFT** example. The example uses
the same edge pads listed above. Its firmware emits SPI on GPIO so the
circuit solver receives the actual wire transitions. The compile service
enables this transport at `/compile/microbit-v2-tft-wired` with
`BW_ENABLE_MICROBIT_BASIC_TFT_WIRED=1`. Build the editor with
`BW_CRISPBASIC_MICROBIT_TFT_WIRED_ENDPOINT` to offer **Run wired TFT circuit**.

The wired SDK replay confirmed 128 magenta and 357 green pixels.
Removing the clock wire or display power left the module black while
the program still printed its serial marker. Repeat this check with
`scripts/verify-crispbasic-microbit-wired-tft.mjs`, and exercise Code,
firmware compilation and the installed Circuit Editor with
`scripts/verify-code-microbit-wired-tft.mjs`. Physical hardware
qualification remains open.

- Couple the selected SPI instance to the ST7735R and expose its framebuffer
  through a named Controller widget. The onboard LED matrix retains its own
  display route.
- Build the display driver into the micro:bit BASIC SDK firmware. Start with
  clear, pixel, line and filled rectangle. Require SPI writes from the
  firmware to update Controller pixels.
- Register the profile and examples in the Code matrix when the matching
  compiler and simulator are available. Add a starter that draws two coloured
  regions, echoes a byte from Controller serial and reads both onboard buttons.
- Record an automated run from Code through compilation and firmware boot.
  Compare pixels at the edges and centre, prove that Stop and machine switching
  release the TFT widget, and verify that the onboard matrix and serial still
  work after switching back. Track physical hardware validation separately.

## First slice and shared acceptance

The [IDE-01 claim](../lanes/2026-12-09-code-ide-language-correctness.md) records
explicit mode selection, Pascal syntax and language-specific indentation in
the editor, with both tracked GUI copies and focused tests. Local qualification
passed 36 tests and 12 rendered Chromium component checks, including actual
Enter/undo, delayed grammar loading, selection/breakpoint/history preservation
and editing cached modes offline without further requests. This is component
evidence; full-app CI, deployment and first-load offline readiness remain
separate gates. The implementation is carried into integration PR #2609.

Each task needs focused behavior tests and the rendered checks its UI requires.
Verify mirror parity, source/artifact identity, cancellation and clean rerun.
Record browser/build evidence, keyboard access, offline behavior and responsive
layout as relevant. Packaged hosts and physical boards need separate evidence.
Keep optional assets lazy and respect the existing distribution policy.

Extend the first IDE-01–03 slices by qualified language and producer. Deliver IDE-04–06
incrementally; IDE-07 builds on document identities and diagnostics. IDE-08
uses separately qualified supplier/consumer slices. Follow the [lane protocol](../LANES.md)
and [CI policy](CI-ON-DEMAND.md); implementation details remain in the contract
and owning claim rather than duplicated across root plans.
