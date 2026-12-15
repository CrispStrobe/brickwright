# Code IDE: one editor, shared execution owners

This document defines the first Code IDE slice and the remaining language and
target work. The [implementation claim](../lanes/2026-12-01-code-ide.md) records
its revisions and qualification. The existing
[language execution plan](../notes/languages.md#language-execution-across-simulator-and-silicon--2026-11-28)
and [runtime plan](CODE-RUNTIME-AND-GAME-EXPORT.md) retain their acceptance gates.
An editor language, a compiler target and a debug capability are separate facts.

## Using the first slice

Select the language, machine and existing Run profile above the editor. After
that route starts a supported machine, Code shows the same session's state and
enables only its supported commands. Use **Open debugger** for memory, history
and the existing advanced views. A machine started separately is offered as
**Control this machine** so that attaching is explicit.

Find, Replace and Go to line use the editor's actual document and selection.
Keyboard execution commands apply while focus is in the visible source editor:

| Key | Action |
| --- | --- |
| F5 | Continue a paused session, or use the selected safe Run action when idle. It does not recompile a running machine or implicitly deploy hardware. |
| Shift+F5 | Stop the active owned runtime when it provides cancellation. |
| F10 | Source step over (`line-over`) when the session has a source map; otherwise instruction step over; otherwise the selected step size. |
| F11 / Shift+F11 | Selected step (Line, Statement, Block, Instruction, Cycle) / source step out, falling back to instruction step out. Only commands advertised by the paused session run. |
| F9 | Toggle a breakpoint on the cursor's line (C editor). Clicking the breakpoint gutter does the same. |

**Run to cursor** resumes until the cursor's line is reached (or an earlier
breakpoint). The status line names each stop: `Ln 12 · breakpoint`,
`Ln 13 (inside line) · returned to caller`, `step limit reached`. The
instruction-level CALL step over and step out remain available as **Over CALL** and
**Out of routine** when a source map is present.

**Inspect** captures bounded register/variable values while paused. With
an 8051 image this includes the port latches and timer SFRs, the simulated
time and the stop id they were read at. Continue,
stepping, source revision changes and owner replacement invalidate the displayed
capture; Inspect again to refresh. Machine instruction steps do not highlight
an authored source line without a map. Generated micro:bit Python (trace
mode) stops are located in the exact flashed program, identified by its own
digest. Code shows that program's lines around the stop, the stop reason and
the originating block, and states that this is not the authored Code text. Host workers retain their Stop
owner, and a legacy main-thread route without interruption does not gain a
working Stop button merely from the new UI.

**Targets** shows existing Run routes and a separate compiler target catalog.
Catalog-only and source-export rows remain explicit. Opening it does not fetch
a toolchain or start a program.

## Language tools: first IDE-03 provider

Select **JavaScript**, the **in-app** target and either the classic or owned
console profile, or **Python**, the **in-app** target and **Skulpt** profile.
The source editor adds completion, symbol information, parameter help, an
outline and local definition navigation. Providers follow the actual selected
runtime; a board or guest interpreter with the same language label does not
inherit console APIs. JavaScript simulator prompt replay remains separate.

| Action | Control |
| --- | --- |
| Complete a local name or a supported API member | Type a prefix, or press Ctrl+Space / choose Complete. Accepting a suggestion is one undoable edit. |
| Read a declaration or API description | Hover over the name, or choose Symbol info with the cursor on it. |
| Show the current call's parameters | Ctrl+Shift+Space / Parameters. Nested calls and commas inside literals do not advance the outer argument. |
| Go to a local definition | F12 / Definition. The selected name is revealed without moving the debugger's execution marker. |
| Open the document outline | Ctrl/Cmd+Shift+O / Outline. Activate a symbol with the mouse or keyboard. |

### JavaScript console

The JavaScript provider uses the already packaged parser and a local API
catalogue. It offers supported lexical declarations, functions and parameters;
`console.log/error/warn/info/debug`, asynchronous `input`, replayed `prompt`
and selected `Math` members. The owned console profile also offers
`codeRun.version`, `spawn`, `input` and `sleep`. Local bindings shadow catalogue
names. The descriptions preserve the runner's ownership rules: await input
and sleep, and use the callback's task API inside spawned work.

This is single-document lexical navigation. It does not infer arbitrary object
types, track later assignments to declarations or catalogue APIs, resolve imports,
or provide a general JavaScript type checker. Signatures describe declarations.
Unsupported binding or scope forms withhold navigation instead of guessing an
outer definition. Class constructs remain opaque; static import/export, direct
`eval` and `with` withhold analysis of the document. Analysis is bounded to
262,144 UTF-16 code units, 65,536 parsed
nodes, depth 160 and 4,096 bindings; exceeding a limit withholds the analysis.
Exceptionally large or deep documents retain ordinary editing.

### Python / Skulpt console

The [Python provider](../overlay/scratch-gui/src/lib/code-language-services/python.js)
uses the packaged Python parser for module and function bindings, parameters,
assignments, loop/with/exception targets and local import names. Function
bindings shadow enclosing names and built-ins throughout their scope;
defaults and annotations use the enclosing scope. Imported aliases navigate
to the local import binding, without resolving the imported module or its
members. Repeated assignments retain the first lexical location and withhold
an earlier callable signature.

A small catalogue describes built-ins verified against the packaged Skulpt
worker, including `print`, asynchronous console `input`, `len`, `range`,
numeric and collection functions. Parameter help accounts for nested calls,
keyword arguments and the one-argument versus multi-argument `range` forms.
Displayed local signatures retain keyword-only separators. An earlier unknown
`*args` expansion withholds positional help when the active formal parameter
cannot be established; explicit keyword arguments can still map by name. The existing
parser recognizes legacy Python 2 `print` syntax; a length-preserving parser
input adaptation makes Python 3 `print` calls and bindings ordinary names.
The authored source, displayed text and navigation offsets are unchanged.

This provider does not infer object types, imported module members or runtime
values. Class bodies, comprehensions, lambdas and redirected scopes remain
opaque; dynamic namespace operations and unsupported binding forms can
withhold analysis. Its resource limits match the JavaScript provider above.
Lexical assistance does not validate the full Skulpt language subset, certify
execution or provide MicroPython/board APIs. These limits and the current
qualification are recorded in the [Python lane](../lanes/2026-12-09-code-ide-python.md).

### Shared source ownership and loading

The [language-service session](../overlay/scratch-gui/src/lib/code-language-service.js)
binds each operation to source identity, a monotonic edit revision, runtime,
profile, environment and visibility. Results use validated UTF-16 offsets.
Each operation owns its request sequence and cancellation signal. The
[CodeMirror adapter](../overlay/scratch-gui/src/lib/codemirror-language-services.js)
also checks the cursor and revalidates completion acceptance and navigation.
Editing and undo, changing a profile, replacing a document or hiding the
editor retire old results; identical text cannot resurrect a previous reply.
Navigation preserves source, undo, Problems and execution markers. Completion
is one ordinary undoable edit and follows the existing revision invalidation
rules; neither action replaces the execution owner.

Providers declare their supported operations and load independently on demand.
Both use packaged assets and need no external language server. Their
loaded assets work offline; availability on a fresh offline launch still
depends on the application's packaging and cache. The reproducible component
check is `node scripts/verify-code-language-service-browser.mjs`. It tests the
shipping editor, parser and provider; assembled-app, deployment and device
qualification remain separate.

## Inline 6502 and Z80 in BBC BASIC

Under **Scratch stage → BAS**, choose **BBC BASIC + NMOS 6502**,
**BBC BASIC + W65C02** or **BBC BASIC + Z80 (portable)**. The [walkthroughs](BBC-BASIC-6502.md) show how
to trace a multiplication, bit branch or register exchange, inspect a RAM write and resume
the same BASIC caller. Each profile adds a BASIC breakpoint gutter, label navigation, mnemonic
completion and an instruction listing. **F9** selects physical BASIC lines,
**F11** can enter `USR` or `CALL`, and **F10** advances to the next BASIC
operation. **F5** runs or continues and **Shift+F5** stops the worker.

Both 6502 profiles share keyboard input and a text screen with BASIC.
In [Read a name with OSWORD](BBC-BASIC-6502.md#read-a-name-with-osword),
watch `&0710` to see the input bytes appear in RAM before BASIC prints
the greeting. Each CPU also has a five-byte real lesson. Compare the
exponent at `&0700` on the 6502 with `&0704` on the Z80.

## C with CrispLLVM

On the C tab, select the in-app target and a Clang profile. Install the
optional [v0.4.0 pack](https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.4.0)
in **Settings → Toolchains → C compilers**. The pack contains 286 members plus its manifest.
An older installation needs an explicit update. A saved WebAssembly document
can retain its old pack identity until you choose to adopt the new one.

**Check syntax** works on the freestanding WebAssembly, WASI and STM32F103 C
profiles. It checks the editor against the selected target's headers and
compiler flags. For example, an unresolved external function can pass this
check and fail at link time. Select an error or warning in **Problems** to go
to its source. Clang counts UTF-8 bytes, so the editor converts locations to
UTF-16 offsets before navigating. Type a prefix and press Ctrl+Space to request
completion. **Ctrl+Shift+Space** shows the function signature inside a call.
See [C++20](COMPILER-WORKFLOWS.md#run-c20-on-the-wasi-console) for the WASI
profiles and [RV32 debugging](COMPILER-WORKFLOWS.md#debug-c-on-the-rv32-console)
for local variable inspection. These commands use the installed pack. They leave the program
stopped and discard replies for an earlier source revision or profile.

To debug, select **Clang · STM32F103**, set a gutter breakpoint on the line
that calls `square`, and press Run.

```c
#include <bw_console.h>
static int square(int x) {
    return x * x;
}
int main(void) {
    int total = 0;
    for (int i = 1; i <= 4; ++i) {
        total += square(i);
    }
    bw_put_i32(total);
    return total;
}
```

This route uses `-O0 -g`. LabWired loads the ELF and reads statement
addresses for `/src/editor.c` from its DWARF information. The Code debugger
can bind a breakpoint to several addresses on one line. Continue should
visit the call four times. A line step can enter the body of `square`.
When a PC cannot be mapped to an authored statement, machine debugging
remains available without a source highlight. The Code pane does not yet
present the simulator's frame variables on this route.

[Consumer qualification](../.github/workflows/llvm-consumer.yml) exercises
the browser modules against the pinned release. The separate assembled-editor
journey runs with `node scripts/verify-llvm-route.mjs --built` after a GUI
build and needs network access for the explicit pack installation.

### Clang symbol navigation on development builds

The v0.4.0 pin uses adapter 0.7.0 and keeps these controls hidden. A build
pinned to adapter 0.8.0 or later checks the installed Worker's capabilities
before sending a request. The saved project's pack identity must match.

Hover over a name or select **Symbol info** for its type and declaration.
**F12** or **Definition** selects a unique definition. Use **Back** and
**Forward** (Alt+Left and Alt+Right) to retrace up to 32 jumps. These commands
leave source, undo history and debugger markers intact.

**Inspect files** lets you select local UTF-8 sources and headers together.
For example, if your editor includes `"calc.h"` and calls `scale(6)`, select
`calc.h` and `calc.c` to inspect the implementation. A cross-file jump focuses
the matching token in a read-only pane. Press Escape to return. These snapshots
are temporary inputs for symbol queries only. The next edit, document change
or profile switch clears them. Run, syntax checks and project saves continue
to use the single active buffer.

Choose files from a flat directory with distinct names and object stems.
The main unit reserves the stem `editor`. C++ source siblings require a C++
profile. Including the active buffer, the limits are 8 units, 64 files,
1 MiB per file and 4 MiB of input. An ambiguous or missing body, invalid
source or Clang analysis above 4 MiB yields no jump. A compiler release with
these operations will also run the [browser comparison](../scripts/lib/llvm-navigation.mjs)
against a two-unit compile and execution after installation and reload.

## Shared architecture

| Responsibility | Owner and contract |
| --- | --- |
| Authored program | [Code source document](../overlay/scratch-gui/src/lib/code-source-document.js) retains authored text, language, revision, runtime and target. Generated projections retain their source identity; switching editor languages does not authorize running a different program. |
| Editor interactions | [CodeMirror](../overlay/scratch-gui/src/lib/codemirror-editor.jsx) owns selection, search, replacement, line navigation and execution-line presentation. [Editor state helpers](../overlay/scratch-gui/src/lib/code-editor-state.js) validate positions; invalid or stale locations clear rather than moving to another line. |
| Language intelligence | The [language-service session](../overlay/scratch-gui/src/lib/code-language-service.js) owns snapshot and request validity. The [JavaScript](../overlay/scratch-gui/src/lib/code-language-services/javascript.js) and [Python/Skulpt](../overlay/scratch-gui/src/lib/code-language-services/python.js) providers supply bounded lexical symbols and packaged API metadata. They have no execution or debugger ownership. |
| IDE controls | [Code IDE toolbar](../overlay/scratch-gui/src/components/tw-pseudocode/code-ide-toolbar.jsx) presents commands, status, inspection and target details. The existing Run actions remain responsible for selecting and launching their routes. |
| Shared debug state | [IDE session](../overlay/scratch-gui/src/lib/code-ide-session.js) provides one replaceable adapter per VM. Snapshots expose live phase, controls, supported step kinds, route and source identity. Generation checks reject commands and late inspection results from replaced sessions. |
| Execution and teardown | The [DebugPanel adapter](../overlay/scratch-gui/src/lib/code-ide-debug-adapter.js) delegates to the existing runner, including its scheduled `step(kind)` and panel-owned Stop. The [micro:bit pane](../overlay/scratch-gui/src/components/tw-pseudocode/microbit-sim-pane.jsx) publishes its own runtime through the same contract. Host console workers retain their [execution-session owner](../overlay/scratch-gui/src/lib/code-execution-session.js). |
| Route discovery | [IDE route summaries](../overlay/scratch-gui/src/lib/code-ide-routes.js) derive labels from the existing [Code language registry](../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js) and compiler catalogs. They do not dispatch programs, start compiler workers or qualify hardware. |

Code and Debugger observe the same execution owner. A view may control its
captured route, or explicitly attach to a separately running machine; matching
CPU names alone is insufficient. Opening the advanced debugger must preserve
the running machine and its scheduler.

Step kinds have their own meanings: source line, block, instruction and cycle
are distinct capabilities. Step over and step out require an adapter that
advertises them. A paused source location additionally needs the exact source
identity captured by that owner. A native PC, generated C line or block ID does
not establish a location in the authored editor without a compiler map for the
loaded image (see Source-level debugging below). Editing, changing language or
target, replacement, Stop and teardown must invalidate stale highlights and
inspection results. Call stacks and editable watches need separate adapter
contracts; they are follow-on work.

The upstream [SDLIDE](https://github.com/rtrussell/BBCSDL/blob/master/examples/tools/SDLIDE.bbc)
is a useful interaction reference for nearby Run/Debug/Stop/Step actions,
search, procedure navigation and variable inspection. Its
[native debugger](https://github.com/rtrussell/BBCSDL/blob/master/lib/sdldebug.bbc)
uses BBC BASIC-specific tracing, native access and temporary-file communication.
Brickwright implements its own browser-compatible adapter boundary. The pinned
CrispBASIC [native](../packages/crisp-basic/src/capabilities.mjs) and
[WASM](../packages/crisp-basic/src/wasm-capabilities.mjs) capability records
currently report source pause, step, breakpoints, variables and call stacks as
unavailable. The toolbar cannot create those runtime capabilities.

## Source-level debugging

Source debugging has three shared parts. Each execution route supplies its
own evidence for them; none of them is a universal executable IR.

| Part | Contract |
| --- | --- |
| [Debug information](../overlay/scratch-gui/src/lib/code-debug-info.js) | Produced by the compiler or interpreter WITH the program it built, and bound to the exact source digest and image digest. It answers both directions. `resolveLine(line)` returns that line's stopping sites as `bound`, `adjusted` (a line without code binds to the next line with code) or `unbound`. `locate(address)` returns the source span, flagged as about to run (`exact`) or mid-statement. A site is one contiguous code run attributed to one line, so a `for` header owns two sites. Code outside the authored file is `other` and never placed in the editor. |
| [Source stepper](../overlay/scratch-gui/src/lib/code-source-stepper.js) | The step unit (`statement`, `line`) is chosen separately from the call policy (`into`, `over`, `out`). The IDE commands are `step:statement`, `step:line`, `step:line-over` and `step:line-out`. A line step also stops when the same line is re-entered by a backward jump or in another frame, so a one-line loop can be stepped. Unmapped callees and interrupts run natively to their return address. A breakpoint reached there ends the step as `breakpoint`. The engine advances in bounded batches; Pause ends the search and reports where execution actually is. `over`/`out` without the `line-` prefix keep their instruction-level meaning (step over or out of one CALL). |
| Execution adapter | The execution owner knows how to retire one instruction, read PC/SP, detect call/interrupt entry and run to an address. The [8051 adapter](../overlay/scratch-gui/src/lib/bw-debug/mcs51-source-machine.js) and [controller](../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js) use the existing emu8051 debug target. The runner remains the only scheduler. Each stop gets a new id with its reason (`breakpoint`, `step`, `run-to`, `return`, `pause`, `step-limit`). |

**Authored C on the STC/8051 is the first qualified route.** Run on an 8051
machine asks the compiler for the relocated SDCC listing together with the
image. The map and the editor's breakpoints travel inside the firmware
hand-off. Breakpoints are bound before reset, so a line that runs once at
startup still stops. The runner accepts a map only if its image digest matches
the HEX it loads. Code then offers:

- gutter breakpoints and F9, which follow their statement through edits and show the binding in the running image;
- the current-line arrow, with "inside line" for a stop mid-statement after a return;
- Step (line or statement), source Step over (F10) and Step out (Shift+F11);
- Run to cursor;
- the stop reason in the status line.

The location, bindings and Run to cursor appear only while the C editor
holds exactly the compiled text (same digest). After an edit, the toolbar
says that the running image no longer matches. Restoring the identical
text makes the location valid again, because the map describes that text.
The **Open debugger** view shows the same machine and PC.

The [8051 tests](../test/code-source-debug-8051.test.mjs) run the real SDCC
WASM stages and the real emu8051 target. A breakpoint stops before
`P1 ^= 0x01` with the latch bit at 0. One line step retires exactly the port
write (bit 1). Stepping into and out of a function lands mid-line in the
caller. The loop back-edge and branch stops follow the compiler's code, not
text order. [Stepper tests](../test/code-source-stepper.test.mjs) cover two
statements on one line, recursion, interrupts, the step limit and Pause.
**micro:bit MicroPython (generated from Blocks)** uses the same session
contract. In trace mode, the stop line, a stop id and reason (`breakpoint` or
`step`; a one-line loop revisit is a new stop) and the originating block are
published for the exact flashed program. The [pane tests](../test/microbit-code-ide.test.mjs)
and the [toolbar tests](../test/code-ide-toolbar.test.mjs) cover this. A
generated program offers no source breakpoints; block breakpoints remain the
right tool there.

**Compiled BASIC on the emulated STC89C52RC** reuses the 8051 route. Choose
the *BBC BASIC (compiled C89)* profile with the local SDCC enabled. Run builds
CrispBASIC's STC89 C89 output with SDCC's large memory model (xram at 8, as the
supplier's profile declares). A lowering step
([basic-source-lines.js](../overlay/scratch-gui/src/lib/basic-source-lines.js))
gives every C line of a statement a `#line` for its BASIC editor line. SDCC's
listing therefore maps machine code to the BASIC text, and the editor stays
on BASIC. Breakpoints, the arrow, line steps and Run to cursor all work on
BASIC lines. The large model needs headers and libraries the base package
does not pack. They come from a separately pinned supplement,
`runtime-large.json` (merged in CrispStrobe/sdcc-wasm#2 and served from its origin with the pinned SHA-256), which is fetched,
SHA-256-verified and cached only for large-model builds. An installation is
complete without it. The hosted compiler has no such build, so without the
local toolchain the profile stays build-only, and the machine's default BASIC
profile is unchanged. On the real emulator, a breakpoint stops before
`PRINT`, and line steps follow the FOR loop while the UART output grows 1, 1 3,
1 3 6 ([test](../test/basic-stc89-source-debug.test.mjs)). Two statements on
one BASIC line (`A = 1 : PRINT A`) are two sites. SDCC starts a new
attribution only when the line number changes, so the lowering numbers
further statements of a line as `line + k × 100000`, and the reader decodes
that back to the editor line. Statement steps stop before each statement;
Line steps stop once per line.

**MicroPython typed in Code (micro:bit simulator)**: Debug on a document
authored in MicroPython runs the editor text under the settrace line tracer
([micropython-source-trace.js](../overlay/scratch-gui/src/lib/micropython-source-trace.js)).
The text is embedded verbatim and `exec()`'d in a fresh globals dictionary,
because a tracer never sees the frame that installed it. Every reported line
is the editor's own, and stops are published on the authored source. A stop
shows plain user values and the call chain. Breakpoint changes during a run
are sent at once while paused (the halted tracer accepts `\x1eb<lines>`).
While the program runs they are held until its next stop: the tracer never
reads serial input then, because the program's own `input()` owns it. Choose **Debug in simulator** beside Run on the Python tab,
then press the board's Play button: the simulator flashes on that gesture. The
protocol is executed under CPython in the [tests](../test/micropython-source-trace.test.mjs),
and in the production browser on the bundled simulator firmware.

Production-browser journeys for all three routes pass on one build: C 20/20,
BASIC 9/9 and MicroPython 7/7 ([receipt](receipts/code-source-debug-20261204/README.md)).
A compiled-BASIC image asks for the console, as other console routes do. Run
therefore brings the Controller forward in Play mode with its serial terminal,
which shows PRINT output while Code keeps the arrow. An authored-C image
keeps the Debugger in front; its serial output is mirrored to the Controller's
terminal in Play mode.

**ACK programs on the in-app EM22/EM44 routes (C, Pascal, Modula-2, ACK
BASIC, Fortran, Occam)** use ACK's full EM interpreter instead of an
instruction stepper. With breakpoints set in the gutter, Run compiles the
program with line information (`lineNumbers`, `ack -NL`) and runs it under
em_int's line stops (CrispStrobe/ack#174). A line event is one executed
`LIN`; em_int stops at a breakpoint line or at the step's target, comparing
frames by Local Base, and reports the line, file and frame. Runs are
deterministic for their input, so the
[session](../overlay/scratch-gui/src/lib/bw-lang/em-source-session.js) keeps
no paused interpreter: Continue, the three line steps and Run to cursor run
the image again up to the next stop, and the console shows the output up to
that stop. The [adapter](../overlay/scratch-gui/src/lib/bw-lang/em-ide-adapter.js)
publishes these stops through the same IDE session as the 8051 route. em_int
cannot list the lines that carry code in advance, so a breakpoint stays
*requested* until a stop lands on it, and then shows as bound. Pause is not
offered between stops. A package without line stops runs the program
normally. The [tests](../test/em-source-session.test.mjs) drive the session
through the real IDE session contract with a runner that applies em_int's
rules to a trace measured on the native interpreter. They also run on a
staged ACK package when `ACK_EM_PACKAGE` and `ACK_EM_LINES_IMAGE` are set.
**Cowgol on its EM22/EM44 console profiles** compiles with `cowfe -g`
(CrispStrobe/cowgol#112) when breakpoints are set, and runs under the same
session. Only the main file carries lines and em_int reports no file name
for Cowgol, so every stop is on the editor's text. The vendored Cowgol Wasm
stages are built from Cowgol `db9e57d7`, which has `-g`. On the bundled
packages, end to end (offline stages, the bundled ACK linker and its
em_int), a five-statement loop steps 3, 4, 5, (4, 5)×2, 4, 7, 8 and a
breakpoint in the loop body stops once per iteration, on EM22 and EM44
([test](../test/cowgol-wasm.test.mjs)). Stages from before #112 refuse
`-g`; the compile is then refused as an unsupported option and the program
runs without stops.

**CrispBASIC on its EM22/EM44 console profiles** takes the same route. The
generated C gets the STC89 route's `#line` lowering, with two differences for
ACK: both statements of one BASIC line keep that line (ACK emits a `LIN` per
change of line number), and the generated C lines are numbered from
1,000,000, because ACK records a file name only where a function starts.
Every line below that base is a BASIC line. A line step runs on through
further events of its own line in the same frame. ACK emits one per C
statement and again after each helper call. Only a jump back (a loop) or
another frame starts the line anew, which is the instruction stepper's
rule. On a FOR loop over two lines, line steps visit 1, 2, 3, 2, 3, 2, 3, 4,
and a breakpoint on the loop body stops once per iteration, with the console
growing 1, 3, 6.

**CrispBASIC on the Calliope mini 1.x** compiles on its configured service,
which now also returns BASIC line sites when Code asks for them
(`"lines": true`). The service lowers the generated C with the same `#line`
markers (stride 0), builds with GCC `-g`, and reads the line table back from
DWARF ([basic-firmware-lines.mjs](../services/basic-firmware-lines.mjs)).
`-g` adds only debug sections: the flashed HEX is byte-identical. At `-Os`
GCC inlines runtime helpers into a statement, so consecutive ranges of one
BASIC line within a function become one site. A breakpoint then stops once
per execution instead of once per inlined fragment. On LabWired the
[Cortex-M machine](../overlay/scratch-gui/src/lib/bw-debug/cortexm-source-machine.js)
recognises `BL`/`BLX` calls by the instruction that ran (SP is unchanged),
returns (`BX LR`, `POP {…, PC}`), and exception entry (eight stacked words,
`EXC_RETURN` in LR). On a FOR loop over lines 1 to 4, a breakpoint on the
`PRINT` stops before each value is printed, and statement steps from there
visit 3, 2, 3, 4 ([test](../test/calliope-basic-source-debug.test.mjs), with
the real compiler, toolchain and engine). A service from before the option
refuses the extra key; Code then builds again without it and runs without
source stops.

**CrispBASIC on the micro:bit V2** takes the same route through its SDK
build: the service's micro:bit route accepts `"lines": true`, lowers the C,
and builds with `-g` through `PLATFORMIO_BUILD_FLAGS`, which PlatformIO
appends to the project's flags; its default build carries no line table, and
the vendored CrispBASIC builder stays as pinned. The HEX is byte-identical
with and without it. Code converts the HEX
to an ELF for LabWired and checks the map against the HEX text it came
from. The same loop stops before each `PRINT` and steps 3, 4 from the last
pass ([test](../test/microbit-basic-source-debug.test.mjs), with PlatformIO
6.1.18 and the real engine). A download asks for no lines.

**CrispBASIC on the AVR boards** (Nano, Mega 2560, ATmega168P) takes the
same route on avr8js, with an [AVR machine](../overlay/scratch-gui/src/lib/bw-debug/avr-source-machine.js):
`CALL`/`RCALL`/`ICALL`/`EICALL` push the return address (SP drops by two, or
three with the Mega's 22-bit PC), `RET`/`RETI` return, and an interrupt
pushes the PC and enters a vector. The board route accepts `"lines": true`
and builds through CrispBASIC's `debugLines` option, which needs
CrispStrobe/crispbasic#130 at the vendored pin; until the pin includes it the
option is ignored, the line table has no BASIC rows, and Code runs without
stops. With it (measured with avr-gcc 14.4.0), the Nano HEX is byte-identical;
on the Mega, `-g` reorders only the linker's trampoline stubs, and the image
Code runs is the lined one. The loop stops before each `PRINT` and steps 3, 4
on both ([test](../test/avr-basic-source-debug.test.mjs)).

**C and CrispBASIC on the RV32 console** use the hosted GCC route (the
Server choice; the in-browser shecc subset has no line table). Run asks the
service for `"lines": true`: stc-compiler's `riscv32-gcc` target
(CrispStrobe/stc-compiler#34) and the [reference service](../services/riscv-cc/README.md)
build with `-g`, which leaves the image byte-identical, and return
`objdump --dwarf=decodedline` text. Code reads the sites itself
([dwarf-line-sites.js](../overlay/scratch-gui/src/lib/dwarf-line-sites.js)),
for the C file or, for BASIC, for the file named by the `#line` markers it adds
to the generated C. It reads both objdump spellings of a sequence's end
(binutils 2.32 in stc-compiler's GCC 8.3 bundle prints no `-` rows). It also
reads where a statement is entered. GCC hoists a statement's loop-invariant
first instructions and moves rare paths out of line, so only is_stmt rows that
begin a new line are breakpoint and step stops; the other code of the line
still locates the PC. The [RISC-V machine](../overlay/scratch-gui/src/lib/bw-debug/riscv-source-machine.js)
recognises `jal`/`jalr` through `ra` or `t0` and `c.jal`/`c.jalr` as calls,
and `ret`, `jr t0` and `c.jr ra` as returns. Resume leaves a breakpoint before
running on (bw-board#851, in the pin since `e3ecbb8`). On a GCC 8.3 build of
a FOR/PRINT/NEXT program the breakpoint stops before each `PRINT` and steps 3,
4 from the last pass ([test](../test/riscv-source-debug.test.mjs), with the
build as a [fixture](../test/fixtures/riscv-basic-gcc8/README.md)).
Neither RISC-V endpoint is configured in the deployed builds yet
(`BW_RISCV_CC_ENDPOINT`).

**C on the Pico (rp2040js)**: Run C asks stc-compiler for `"lines": true`
on the `rp2040` target, which builds with `-gdwarf-2` (the SRAM image is
byte-identical) and returns the decoded line table as on RV32
(CrispStrobe/stc-compiler#34). An older service ignores the key and the run
has no source map. The [RP2040 machine](../overlay/scratch-gui/src/lib/bw-debug/rp2040-source-machine.js)
is the Cortex-M one with one difference. rp2040js takes a pending exception
before the instruction runs and stacks that instruction's own address, and
the handler's first instruction runs in the same step. A step that takes an
exception therefore runs the handler natively back to the interrupted
instruction and is retried, so a SysTick handler never ends a step. A
breakpoint inside the handler still stops there. Step out of a leaf
function without a frame (`BX LR` with SP unchanged) returns to the caller.
The stepper counts the calls it stepped into, so on Cortex-M and RISC-V,
where calls link through a register, a return it did not step into, with SP
back where the step began, leaves the frame ([test](../test/rp2040-source-debug.test.mjs),
GCC 16.1 fixtures in `test/fixtures/rp2040-c-gcc/`).

**C on the Z80 bench** asks stc-compiler for `"lines": true` on the `z80`
target (CrispStrobe/stc-compiler#34). SDCC builds with `--debug`, which
leaves the ROM byte-identical, and the response carries the `.cdb` rows that
place lines: `L:C$file$line$…:address`, plus the function entry and exit
records. Code reads the sites itself
([sdcc-cdb-sites.js](../overlay/scratch-gui/src/lib/sdcc-cdb-sites.js)).
A line's range runs to the next row and at most to its function's exit.
Where a function's header row and its first statement share an address, the
statement owns it. The [Z80 machine](../overlay/scratch-gui/src/lib/bw-debug/z80-source-machine.js)
recognises CALL, conditional CALL and RST as calls (SP drops by two and the
pushed word is the next instruction). It recognises RET, conditional RET, RETI
and RETN as returns. An IM1 or NMI entry (a push with the PC at 0x38 or 0x66)
runs natively. A call through `jp (hl)` is stepped as part of its line.
Resume and Step leave the breakpoint the target is stopped on (bw-board#852,
in the pin) ([test](../test/z80-source-debug.test.mjs), with an SDCC build as a fixture in
`test/fixtures/z80-c-sdcc/`). Spectrum 48K and 128K C use the same bench
build: Run boots its first 16 KiB as the ROM page through the Machine
Manager launch, and `runMachineConfig` carries the map (`romDebugInfo`) to
the Z80 attach, which binds it to that page. Spectrum CrispBASIC does the
same: its lowered C carries `#line` markers naming the BASIC file (stride 0,
so statements sharing a line share one stop), and the image is unchanged.
The edited CP/M library program (the sieve) builds with `z80-cpm` and
`lines`: the map binds to the `.COM` at 0100h, whether the CP/M shim or the
full CP/M system loads it ([fixture](../test/fixtures/z80-cpm-sdcc/)).
Pseudocode on the wired bench does not request lines yet.

**ACK on CP/M (Z80 machine)**: Run with breakpoints set compiles with
`lineNumbers` (`ack -NL`). Every statement then begins `LXI H,line; SHLD hol0`
and every function stores its file name's address to `hol0+4`. The image has
no symbol table, so the [reader](../overlay/scratch-gui/src/lib/ack-8080-line-sites.js)
finds `hol0` as the store whose +4 receives a pointer to `main.c` (or the
language's entry file), decodes the program with the 8080 length table and
keeps the authored file's lines (the Modula-2 runtime records its own). A
function's first line starts at its entry. The
[ACK machine](../overlay/scratch-gui/src/lib/bw-debug/ack-cpm-source-machine.js)
counts a call only when its target is an ACK function: the runtime's prologue,
RST and arithmetic helpers move SP and are stepped through as part of the line
([test](../test/ack-cpm-source-debug.test.mjs)). The in-app CP/M console runs
programs without a debugger, so breakpoints apply on the Z80 machine route.

**ACK on DOS (8086 .COM)**: the same `-NL` scheme, stored as
`MOV word [hol0],imm16` and `INC word [hol0]`; the
[8086 reader](../overlay/scratch-gui/src/lib/ack-8086-line-sites.js) matches
those stores and ends each line at the next one or the next `PUSH BP; MOV BP,SP`
prologue. The map is built at the .COM's offsets and the debug runner relocates
it to the segment the DOS bench loaded the program in (`regs().cs << 4`); the
[8086 machine](../overlay/scratch-gui/src/lib/bw-debug/i8086-source-machine.js)
recognises near and far calls by the pushed return address and steps over an
`INT 21h` service like an interrupt
([test](../test/ack-dos-source-debug.test.mjs)). Fortran (f2c's temporary C
file) runs without a map.

**C on the Eater 6502 (cc65)**: Run asks the service's `eater6502` build for
`lines`. cc65 and ca65 run with `-g` and ld65 writes its debug file; the
[reader](../overlay/scratch-gui/src/lib/cc65-dbg-sites.js) places each C line
(`line … type=1`) on its segment spans, the narrowest span owning a byte. The
[6502 machine](../overlay/scratch-gui/src/lib/bw-debug/m6502-source-machine.js)
orders frames by the hardware stack (JSR pushes two bytes; RTS and RTI return;
an interrupt's three-byte push runs natively); cc65's software stack holds only
locals. The map binds to the ROM at $8000 on the virtual board and on a
wired 65C02 circuit alike. Resume and Step leave a breakpoint the target is
stopped on (bw-board #853, in the pin) ([test](../test/m6502-source-debug.test.mjs), fixture in
`test/fixtures/eater6502-c-cc65/`).

**Python in the console (Skulpt)**: Run with breakpoints set starts the
program under source debugging. The worker compiles it with Skulpt's
`debugging` option, so every statement first asks `Sk.breakpoints`. The
[line-event core](../overlay/scratch-gui/src/lib/bw-debug/line-event-core.js)
answers in the worker, and only a wanted statement suspends (`'Sk.debug'`).
A stop holds that suspension, so this is a real pause, not a replay. Pause
works while the program runs. Depth counts the program's own frames, which
gives Step over and Step out their meaning. Inspect lists the stop's
variables: the globals at module level, the function's locals inside a call.
A breakpoint fires on every statement of its line, so a one-line loop stops
on each pass. Line steps run on within the line they started from. Stops
pause the time limit as input does
([session](../overlay/scratch-gui/src/lib/code-execution-session.js),
[adapter](../overlay/scratch-gui/src/lib/bw-debug/line-event-ide-adapter.js),
[test](../test/python-source-debug.test.mjs), which needs Skulpt: the GUI
dependency or `BW_SKULPT_DIR`).

**CP1** keeps both meanings of Step on one 8049. The session preserves the
target's `cp1` kind (one teaching command) beside `insn` (one 8049
instruction), and the toolbar offers the teaching command first. CP1's own
editor remains the place where listing and live memory are compared before a
highlight; the 8051 route applies the same rule to its compiler listing.

**Locals of the stopped C function (8051).** Inspect also lists the
locals and parameters of the function holding the PC. SDCC writes, ahead of
every function in the relocated listing, where it put each local; the
[reader](../overlay/scratch-gui/src/lib/code-debug-info.js) (`sdccLocalSymbols`,
`readSdccLocals`) takes those homes from the listing of exactly the running
image, so nothing is rebuilt with `--debug` (which changes the HEX) and no
`.cdb` is needed (c1mode records no locals there). A local with a data label
is read from memory and is valid for the whole activation, overlaid
parameters included. A local in registers is read from R0–R7 of the active
bank and is exact only where SDCC keeps it live; the panel says so. One the
compiler dropped shows as optimised away. A reentrant function's stack
local (SDCC: "Allocated to stack - _bp +1 +4") is read at that offset from
the activation's frame pointer `_bp`, only between the prologue's
`mov _bp,a` and the epilogue's `mov sp,_bp`. Signedness and width come from the declaration
in the editor's text (plain `char` is unsigned in SDCC). The real-compiler
test stops in `main` and `add` on the emulated 8051 and reads `i`, `acc`
and `big` (negative 16- and 32-bit values) and the overlaid parameter `b`
([test](../test/code-source-debug-8051.test.mjs)). The data labels of locals
no longer appear as globals with mangled names.

**Callers (Called from).** Below the locals, Inspect lists the functions
that called the stopped one, innermost first, each with the line of its
call (`walkSdccFrames`, `readSdccCallStack`). The 8051 keeps no frame
pointer, and code pushes temporaries onto the same stack, so a stack slot
counts as a return address only when the code before it is an LCALL or
ACALL to the start of one of the image's C functions. SDCC compiles a call
in tail position to LJMP, which leaves no return address: when the verified
call targets another function than the one the walk is in, the frame says
that tail calls in between left no frame. A call through a function pointer
or an interrupt entry ends the walk. A caller shows the locals it keeps in
memory. Its registers now belong to the callee, but SDCC saves the live
ones with `push arN` right before the call, directly below the return
address: when the code before the call is an unbroken run of such pushes,
a register local whose registers were all saved is read from those bytes
and shown as saved; any other register local of a caller is not read. SDCC's functions are not
reentrant, so an outer activation of a function that is also active deeper
shares that one's memory locals; they are marked shared, not shown as its
own. On the emulated 8051 a recursive chain reads leaf ← depth (line 9) ←
depth (10) ← depth (10) ← main (15), and the same program with tail calls
reads leaf ← main (15), marked. A `long` that `main` keeps in R4–R7 across
the call reads -3 from the pushed bytes. A reentrant callee pushes its
caller's `_bp` right above the return address, so each activation of a
reentrant recursive function shows its own stack locals: in `fact(4)`, the
three waiting activations read -10, -9 and -8 at the base case.

Still to do: the other CrispBASIC targets. The [production-browser journey](../scripts/verify-code-source-debug-browser.mjs)
for the 8051 lesson passes all 20 checks in Chromium on macOS
([receipt](receipts/code-source-debug-20261204/README.md)). It is not yet a CI
gate, because it needs the opt-in GPL toolchain files staged locally.

## Compiler host, output and execution

Every route must distinguish these three dimensions:

| Route | Compiler or interpreter location | Result and execution boundary |
| --- | --- | --- |
| CrispBASIC interpreter | WASM runtime in the app | Runs BASIC source on the host. This does not produce board firmware or enable source debugging. |
| CrispBASIC source generation | JavaScript compiler in the app | Emits target-specific C89/C99. The [compiled Clang profile](../overlay/scratch-gui/src/lib/llvm-wasm/llvm-basic.js) builds the generated `wasm32-wasi` C99 with the optional pack and runs it in the WASI console. The `wasm32-brickwright` exporter produces source only. |
| [CrispLLVM v0.4.0](#c-with-crispllvm) | Optional Clang and LLD in a browser Worker | Freestanding Wasm and WASI applications run in the browser. RV32, STM32F103 and ATmega328P images run on the selected simulator. |
| [LLVM-MOS 0.1.0](COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02) | Separate optional browser Worker package | Compiles freestanding C to a 32 KiB ROM for the Eater W65C02 simulator. |
| ACK | Packaged WASM compiler, or the selected configured route | Produces the native target artifact, such as a CP/M `.COM`. A compiler running as WASM does not make its output WASM. A packaged target/language pair does not establish an integrated machine. |
| Cowgol | Actual locally supported WASM pipeline or configured compiler service | Produces the selected native artifact or C source. Local CP/M, optional DOS/Eater tools and hosted targets have different availability gates. |
| Direct STC C | Selected compiler service or opted-in SDCC WASM | Produces Intel HEX for the selected STC part. Its execution owner resolves compiler choice; the route view must not promise a hosted build. |
| Future portable application WASM | A separately qualified build and host/device runtime | Requires a declared ABI, imports, memory budget, input/output, cancellation and device bridge. A browser module cannot be treated as directly flashable MCU firmware. |

The authorities are the [CrispBASIC adapter](../overlay/scratch-gui/src/lib/crispbasic-compiler.js),
its [pinned supplier target catalog](../packages/crisp-basic/src/compiler-targets.mjs),
the [ACK app routes](../overlay/scratch-gui/src/lib/bw-lang/ack.js) and
[packaged profiles](../overlay/scratch-gui/src/lib/bw-lang/ack-packaged-profiles.js),
the [Cowgol compiler selector](../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js),
and the [SDCC request router](../overlay/scratch-gui/src/lib/sdcc-wasm/intercept.js).
The [ACK execution record](ACK-EXECUTION-QUALIFICATION.md) keeps guest and
small-memory board limits separate from the packaged compiler catalog.
The IDE's `routes` preserve existing action availability. Its `buildTargets`
are global discovery records: show `integrated` and `available`, output type
and required later build, and never turn a catalog row into a Run action.
Neither field is simulator or physical-device evidence.

Compiler tools, linked runtimes/SDKs and generated programs have independent
distribution constraints. Follow [LP1](../notes/languages.md#distribution-boundary) and
the existing [package inventory](../overlay/scratch-gui/src/lib/runtime-package-inventory.mjs):
approved assets load lazily; optional tools retain explicit download, integrity,
cache and removal behavior. Opening target details must not download toolchains.

## Target coverage to preserve and qualify

These are rollout boundaries for existing and planned families, not a list of
universally executable language/board combinations. Read current registries for
available actions and the [workbench roadmap](WORKBENCH-OWNER-ROADMAP.md) for
machine-specific acceptance.

| Family | Separate contracts that the IDE must retain |
| --- | --- |
| Web, Windows, macOS, Linux, Android and iOS | Qualify each browser or packaged WebView host independently: workers, WASM, storage, offline startup, input, background/resume and interruption. Host packaging does not qualify every target runtime. |
| STC / 8051 | STC12, STC15, STC15W and STC89 retain exact memory/ABI/compiler/loader profiles. Compiling, instruction simulation, source mapping and ISP deployment have separate evidence. |
| AVR | Uno, Nano, Mega, bare ATmega328P/168P and ATtiny require their own clock, memory, startup and transport profiles. Arduboy remains a distinct console. An Uno compiler route does not establish Mega or ATtiny support. |
| Pico / RP2040 | Preserve MicroPython and the separate Pico BASIC firmware profiles. Distinguish SRAM images from persistent flash startup/boot2/UF2 and power-cycle evidence. Pico SDK-generated C cannot use the older SRAM-only C route. |
| micro:bit and Calliope | Keep nRF52833/micro:bit V2, Calliope firmware and their MicroPython/PXT modes distinct. Use exact firmware and source identity; qualify simulator and physical transports separately. |
| STM32 | The Clang STM32F103 profile runs and debugs C in LabWired. The BASIC `stm32f103` alias selects F103 source generation only. F030/G030 have separate hardware and compiler requirements. |
| ESP8266 and ESP32 | Keep ESP8266, ESP32, ESP32-C3 and ESP32-S3 board/ISA/SDK profiles separate. The logical ESP32-S040 host is not evidence for every native ESP32 firmware path. |
| SAMD / MakeCode | PyBadge/SAMD51, Circuit Playground Express/SAMD21, Arcade, PXT and CircuitPython have distinct runtime, firmware and loader contracts. A translated game console is different from MCU instruction emulation. |
| RISC-V | Preserve the RV32 console's actual image handoff and Cowgol's validated ELF output. ESP32-C3 is a separate RISC-V board profile. |
| Retro CPUs and operating systems | Keep Eater/W65C02, KIM-1/CP/M-65, BBC MOS/Tube, 8080/Z80 CP/M, DOS/8086-family and 386 DPMI distinct. Preserve declared Linux/68000/PDP-11/PowerPC and historical OS source targets without inventing matching machines; ACK's `rpi` target is VideoCore IV, not Raspberry Pi ARM or Pico. |
| LEGO and trainers | RCX/NQC, EV3, SPIKE/MicroPython, CP1/CP3, Microtronic, CARDIAC and Logikus retain their existing semantic or hardware execution models. Reuse shared editor affordances without relabeling them as generic compiler targets. |
| FPGA and planned retro boards | Tang Nano 20K/Verilog stays with its own synthesis and machine owners. Bill Shen Z80ALL/65ALL/VGA65/VGARC/ZRC512 compatibility work follows its [independent roadmap](../notes/retro-machines.md#bill-shen-retrocomputers--independent-compatibility--2026-11-29); only qualified adapters become Code routes. |

## Incremental delivery

1. **Complete the shared IDE foundation.** Qualify actual Code/Debugger
   handoffs, editor commands, route/source changes, pending commands and
   teardown. Retain all language entries through the existing registry.
   Add diagnostic navigation and language-aware outlines using the same
   revision identity before adding another parser or editor framework.
2. **Add source adapters by runtime.** Reuse the micro:bit adapter contract.
   CrispBASIC needs supplier-owned statement-boundary pause/continue/location
   hooks and bounded asynchronous browser execution before advertising source
   stepping. Python modes and JavaScript workers need their own tracing and
   interruption protocols; changing Skulpt to Pyodide/CPython or MicroPython
   remains an explicit R3 decision. Keep source breakpoints and call-depth
   stepping unavailable until their runtime semantics are tested.
3. **Map compiled code back to source.** Add validated compiler diagnostics,
   symbols/source maps and source identity through each existing image loader.
   Carry maps through BASIC-to-C or other admitted lowering stages. Keep CPU
   instruction/cycle stepping useful when source mapping is absent. Reuse the
   current ACK, Cowgol and MCU owners; do not infer debug maps from successful
   compilation.
4. **Expand native targets through LP2–LP4.** Prioritize the existing Pico
   Python/C/JavaScript reference routes, then micro:bit/selected SAMD and the
   remaining board families. Record exact source, artifact, startup, memory,
   peripheral and transport evidence independently for simulation and silicon.
   Preserve source export for targets whose complete app build/run path is open.
5. **Qualify application WASM and packaged hosts.** Complete a chosen source →
   WASM module → declared imports/runtime route before promoting a WASM source
   target to Run. Device WASM remains LP5 and needs a compatible interpreter or
   AOT runtime. Test without assuming shared memory or JSPI; qualify desktop and
   mobile lifecycle/offline behavior separately.

Focused [route tests](../test/code-ide-routes.test.mjs) enumerate current catalogs
and preserve their availability gates; [session tests](../test/code-ide-session.test.mjs)
exercise ownership and stale replies. The
[CodeMirror](../test/codemirror-ide.test.mjs) and
[micro:bit](../test/microbit-code-ide.test.mjs) suites cover their adapter/editor
boundaries. Rendered controls and end-to-end app checks must additionally prove
that the same live machine responds in Code and Debugger, current source lines
clear after edits, Stop leaves a clean next run, and unavailable capabilities
remain unavailable. Unit results alone do not qualify a browser, packaged app
or physical board.
