# CrispBASIC development history

This history covers the compiler, runtime and delivery work recorded through 14 December 2026. The [last full pre-rewrite plan](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md) preserves the original task descriptions, interim failures, individual source revisions, qualification runs and links to evidence branches. [PLAN.md](PLAN.md) tracks outstanding work.

## Compiled SDL line input on 14 December 2026

The [Linux development host](docs/compiled-app-sdl.md#line-input) now services
INPUT and INPUT LINE through an owned, bounded editor on the display thread.
It commits at most 255 bytes and preserves pinned editing/redraw behavior.
The generated program retains prompts, field parsing and final CR/LF output.
The [form example](examples/compiler/compiled-app-line-input.bas) combines
edited text, numeric input and generated graphical output.

The optional `crispbasic_app_input` table and
`crispbasic_app_run_with_input` entry distinguish byte success, EOF, Escape
and failure while retaining the original host and control ABI 1 layouts and
behavior. Cancellation takes precedence over input status; pending reads
release their borrowed buffers before worker join and renderer destruction.
The provider receipt identifies `sdl2-renderer-input-v3` and the input ABI.

The [qualification record](validation/compiled-app-sdl-line-input-20261214/README.md)
links independent pinned editor comparisons and real compiled/interpreted
SDL executions. History, screen copy, clipboard commands, physical IME and
device behavior, audio and distributable packages remain open.

## Compiled SDL mouse input on 14 December 2026

[The Linux x64 host](docs/compiled-app-sdl.md#mouse-coordinates-and-cursor-control)
now handles MOUSE reads, movement and system cursor changes on the display
thread. It maps window points through the displayed rectangle into BBC graphics
units, shares held buttons with INKEY and restores cursor state on shutdown.
The provider receipt identifies `sdl2-renderer-input-v2`. The host and
control ABIs remain at version 1.

The [paint example](examples/compiler/compiled-app-mouse.bas) demonstrates the
compiled path with keyboard polling, drawing and a movable pointer.
[Independent mapping tests](tests/compiled-app-sdl-mouse-map.test.mjs)
use the locked BBCSDL sources. Physical mouse devices, line editing, sound
and distributable packages remain open.

## Compiled SDL keyboard input and waits on 13 December 2026

The direct SDL application host now owns keyboard bytes and held-key state,
implements GET/INKEY and WAIT, and continues pumping display events while its
compiled worker waits. It preserves the pinned BBCSDL keyboard mappings,
255-byte queue boundary and timeout arithmetic. Escape reaches BASIC error
handling at a typed request; window close cancels pending input or waits and
joins the worker before cleanup. The builder records these operations under
`sdl2-renderer-input-v1`, with source hashes and the input adapter's notices.

The [keyboard example](examples/compiler/compiled-app-input.bas) builds to a
native Linux x64 executable. [Headless input evidence](validation/compiled-app-sdl-input-20261213/README.md)
covers independent reference input/timing, queue bounds, event ownership and
sanitized shutdown. Physical keyboard/layout/IME behavior, line INPUT, full
mouse services, audio, reusable instances and packages remain roadmap work.

## Compiled SDL renderer on 13 December 2026

The [development host](docs/compiled-app-sdl.md) links a Linux x64 graphical
ELF from generated BASIC and the pinned BBCSDL renderer, without interpreter
code, an interpreted request dispatcher or a scripting runner. It extracts
only the required bitmap font tables, owns renderer state and uses the
existing software-renderer patches. Build receipts preserve source and font
digests, notices, link maps, symbols and resolved library identities.

The compiled worker and main-thread display share a bounded synchronous
mailbox. Window close cancels compute loops or pending readback, wakes the
callback, and joins the worker before renderer destruction. Qualification
compares complete RGB frames, exact VDU bytes and readback with the pinned
interpreter and checks lifetime under AddressSanitizer. These are Linux
dummy/software results; actual desktop interaction, input/audio, reusable
instances and package delivery remain separate acceptance tasks.

[Execution record](validation/compiled-app-sdl-20261213/README.md)

## Inline assembly on 10 December 2026

The [offline 6502 lab](examples/assembler/README.md#offline-6502-lab)
runs editable NMOS 6502 and W65C02 programs. The CMOS bit-branch example
writes 42 to `&203F` after 22 cycles. Clearing the bit changes both output
lines to zero. The [qualification record](docs/assembler-roadmap.md#execution-results-10-december-2026)
covers both processors in compiled WASM, the editable source profiles and the
[Brickwright Code integration](https://github.com/CrispStrobe/brickwright/pull/2651).

Both WASM targets now compile four-character bit instructions and both
operands of BBR and BBS. ABI 2 uses a distinct W65C02 import module so
an existing NMOS application keeps its original ABI. The terminal debugger
selects the processor from the compiled imports. The corpus audit now
checks the exact refusal of the W65C02 lesson on ordinary compiler targets.

The [portable Z80 profile](examples/assembler/Z80.md) adds a third CPU
to the source lab. All four environments assembled 696 encodings to
identical bytes. Separate execution checks compared two inputs for both
numbered lessons, a forward branch, both HL pairs and a CALL with aliased
arguments. The offline browser trace stops at EXX after 170 T-states
and returns 42 to BASIC after 190.

The [BBC MOS profile](examples/assembler/MOS.md) connects both portable
6502 CPUs to the console, text screen, keyboard and deterministic clocks.
Nine Model B programs matched on each CPU in the source interpreter and
on both WASM targets. The [reference record](qualification/assembler-mos/README.md)
lists checked registers and byte counts. The comparison distinguished a
software-inserted character 27 from the Escape condition.

The compiler now emits Z80 ABI 3. The source interpreter supports five-byte
reals, user functions and array parameters. The [BBCZ80 comparisons](examples/assembler/EXISTING.md)
include whole arrays and the [Model B comparison](qualification/assembler-6502/README.md)
retains the known low-bit differences for the power expression.

## Electron-inspired starter collection

### 10 December 2026 — decision labs, practice plans and shared lessons

[The follow-up report](validation/electron-starter-followup-20261210/README.md)
adds 88 cassette trials and 619 display checks. The driving trials reached
board 6. The landing and contact experiments separate gross fuel from net
changes and show why single-contact rewards cannot predict a long run.
The new BASIC labs let learners compare rival turns, test a touchdown and
retry a six-leg timing challenge.

KEYBOARD saves review intervals and lesson targets. The browser compares
practice across periods of up to a year and prints progress. It can exchange
GREETER rules and RIVERGAME puzzles independently of learner records.
[Brickwright #2646](https://github.com/CrispStrobe/brickwright/pull/2646)
ran the full bilingual catalogue and persistent profiles in the packaged
IDE. Two small BASIC II experiments ran on an emulated 32 KiB Electron.

### 10 December 2026 — bilingual launcher and controlled trials

PR #156 added English and German editions of all 19 activities and both
tours. Selection, visits, clock and tour progress survive a language change.
The launcher supports `--lang de`, including direct launches, help and cards.
The catalogue feeds both the German CLI and INTRO. The package contains
74 inspectable source/token pairs.

The [expanded replay](validation/electron-starter-workflows-20261210/README.md)
now checks 123 frames across 33 runs, including motion in ISLAND and PLANETS.
New play options include a three-ring course, double-threat detection,
explained moves, sustained thrust, impact reports, an aim guide and drop
bonuses. The book programs support diagonal movement, paint and chained
commands. SOLVER keeps scored walks separate from free exploration in seven
mazes.

### 10 December 2026 — cassette and book tours

The third pass on PR #156 used actual [cassette workflows](examples/electron-starter/WORKFLOWS.md)
observed in Electron emulation. Repeated the 19 starting positions and checked
57 frame hashes. The package now has 19 independently written programs,
including BYE, plus 18 generated return companions. In a running session INTRO
remembers visits and time. The main tour leads through the side change to
a closing recap. The book tour teaches a greeting, previews crossings, draws
on a grid and compares a manual maze walk with the shortest path.

The six keyboard lessons include timed search and layout-specific practice.
SKETCH gained seven inks and shape previews, PIANO two layouts and mixed
durations, and PATTERNS two-digit designs. The date and clock activities now
have staged entry and interactive displays. PLANETS demonstrates occlusion,
ISLAND changes light and weather, and all four games gained controls or
challenges. [Validation](validation/electron-starter-workflows-20261210/README.md)
includes the optional emulator protocol, new screenshots and both packaged
journeys. Hardware, physical release identification and browser execution
remain separate questions.

### 10 December: discovery, composing and guided experimentation

PR #156 gained a second substantial pass across eight activities. INTRO now
supports arrows, complete names, remembered selection, activity cards and a
first-tour guide; the package launcher provides help, listing and activity
information without starting a runtime. TURTLE adds readable commands,
sequences, bounded repeats, coloured recipes and whole-command undo. Its real
input control scrolls long commands and refuses overflow before execution.
SKETCH adds redo while preserving each stroke's original ink.

PIANO adds eighth-note rests, score deletion, adjustable tempo and playback
highlighting with fractional timing. RIVERGAME gains original character art,
crossing undo and optional next-move hints from its actual state graph. SOLVER
adds three teaching layouts and responsive run/pause/step/stop controls, with
separate frontier, explored and path displays. MARSLANDER gains flight
instruments, specific crash feedback and help; BUGZAP gains speed options,
bounded streak bonuses, hit effects and help. Help restores the prior pause
state in both games.

The new behavior is independently authored. Historical observations, original
hardware compatibility, compiled execution and consumer adoption remain
separate. Native state regressions, actual SDL input/render/audio checks and
relocated package journeys are recorded in the
[second qualification](validation/electron-starter-polish-20261210/README.md),
along with source/runtime hashes and reproducible screenshots. The earlier
qualification below remains an identifiable record of its own source revision.

### 10 December: activity and collection improvements

Eleven activities gained substantial improvements: three keyboard lessons with
a drawn guide; piano octave selection, accurate pitches, retained score and
playback; sketch undo and step control; a 19-by-19 Gomoku board and starter
selection; speed/pause controls and documented dot scoring in Dodgems;
continuous lander flights and fuel rewards; a swept-collision Bugzap beam;
palm-island animation and rotating wire spheres; and a returning launcher with
shared elapsed clock time.

Generated `menu/` companions return to the original menu page while canonical
standalone source/token pairs stay unchanged by packaging. A real relocated
launch test exposed that BBCSDL retains the initial `@dir$` across CHAIN; the
adapter now uses that root directly. Tests cover multiple activities in one
session, missing files, cancelled time entry and clock fractions. All seventeen
standalone activity sources still emit for `wasm32-brickwright`; actual compiled
browser execution is not claimed. Source/SDL captures, bounded state tests and
the updated corpus boundaries are recorded in the
[10 December qualification](validation/electron-starter-20261210/README.md).
Historical gaps and BYE remain in [PLAN.md](PLAN.md).

### 9 December: initial collection and original-screen review

On 9 December the collection added new BSD-3-Clause implementations of all
eighteen activities identified in descriptive sources for the Electron
Introductory Cassette. The implementation contributors received behavioural
briefs, and wrote new source, instructions, geometry and sound choices. The
[provenance record](examples/electron-starter/PROVENANCE.md) identifies the
materials consulted and the limits of the process.

Linux x64 qualification exercises the actual BASIC procedures, all eighteen
interactive entry points in full SDL, graphics readback, piano audio samples,
and the generated launcher package. The package builder uses the native
tokenizer and requires exact decoded-source equality; repeated builds preserve
source bytes, hashes, modes and timestamps. Source, logic and SDL tests are
wired into the existing CI routes. [Run and validation commands](examples/electron-starter/README.md)
· [Qualification record](validation/electron-starter-20261209/README.md)
· [Implementation PR](https://github.com/CrispStrobe/crispbasic/pull/142)

The first implementation left the advertised nineteen-program count unresolved.
A subsequent [review of original screenshots and video stills](examples/electron-starter/VISUAL-REVIEW.md)
identified BYE in the fifteen-entry English INTRO index. Together with the four
book activities, this reconciles nineteen names; eighteen prototypes are
implemented. The review recorded substantial presentation and behaviour gaps,
corrected the inventory and separated modern execution tests from historical
fidelity. No BASIC implementation changed in that review. Original Electron
execution, cassette-image generation, browser qualification and Brickwright
adoption remain separate tasks; this modern SDL implementation does not
establish those claims. [Coverage manifest](examples/electron-starter/manifest.json)

## Compiler semantics and corpus

| Period | Work integrated and verified |
| --- | --- |
| 28 November–2 December 2026 · P2–P8 | The independent compiler gained BBC BASIC print tabulation, static-local `PRIVATE` variables, single-line function definitions, line-number control flow, structures and structure arrays, whole-array arithmetic and `RETURN` parameters, and scoped error trapping. The native and Wasm reference suites exercise evaluation order, source records, string ownership, and array binding and copyback. Compact targets retain their individual language boundaries. [Language contract](COMPILER.md) · [Original P2–P8 definitions and results](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#L1190-L1545) |
| 2 December · P1/P10 | The external BBC BASIC corpus qualified supplier `944b88cc` across 1,620 files. The four primary profiles each accepted 342 originals. The run covered 684 host builds, 182 exact comparisons and 68 artifact builds across the 34 targets registered at the time. Brickwright adopted that supplier through #2073 and qualified its editor/browser integration. [Corpus receipts and accepted set](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#L1113-L1186) · [Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073) |
| 2–3 December · P12/P14 | The native opt-in file runtime gained interoperable five-byte numeric records and CR-terminated byte-string records for `PRINT#`/`INPUT#`. The #63–#74 series corrected error line identity, scope unwinding, absent versus present-but-undimensioned arrays, scalar-structure argument ownership, ordinary calls, `RETURN` copyback and expression temporaries. Saved counterexamples exercise both successful returns and repeated caught failures. [Record regressions](tests/compiler-file-record-core.test.mjs) · [Original semantic findings](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#L1828-L2035) |
| 5 December · P14 | #87 and its integration addressed retained strings after a failed `COLOUR` conversion, profile-dependent `VAL` overflow, and Uno/Nano flash growth. #91 qualified a bare decimal point in numeric `DATA`; the combined compiler also preserves the low-32-bit behavior of wide hexadecimal literals. The AVR run booted all ten Uno fixtures twice. The standalone Wasm run identified 42 applications and exercised Chromium, Firefox and WebKit. [AVR receipt](validation/priority14-runtime-20261205/avr-qualification.json) · [Wasm receipt](validation/priority14-runtime-20261205/wasm-qualification.json) · [Combined integration](validation/compiler-integration-20261205/README.md) |
| 5 December · P14 | Both pinned BBCSDL interpreters and the rich C99 profiles reproduce the original unclosed numeric `DATA` probes. Array lookup, index evaluation, bounds and rank determine the first error at the DATA line. A string `READ` preserves the literal for a later numeric replay through `RESTORE`. [Fixed outputs and parity tests](tests/compiler-data-cases.mjs) · [Original probes and target checks](tests/compiler-data-syntax-core.test.mjs) · [#124](https://github.com/CrispStrobe/crispbasic/pull/124) |

## Graphics and board targets

P9 shipped the compiled Wasm graphics queries `POS`, `VPOS`, `GET(x,y)`, `GET$(x,y)` and `WIDTH(string$)`. #49 integrated the browser transport and the opt-in native C99 graphics pipe with a pinned SDL renderer. Its 26-job qualification included Linux ARM64 and Intel and Apple silicon macOS. Native Windows SDL application execution has its own qualification. [Graphics contract](GRAPHICS.md) · [#49 qualification](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#L1577-L1604)

In December the fork added Calliope mini simulator source support (#86), KIM-1 expanded-memory monitor execution (#88), and the standalone Spectrum ROM and micro:bit V2 integration (#90/#94). Two independent Spectrum boots compared the full 6,144-byte bitmap and 768 attributes. The micro:bit evidence covers linked ARM images, floating-point printing and checked flash/RAM use. At #94 the catalog contained 38 compiler targets, including 17 compact targets. [KIM-1 record](validation/kim1-compact-20261205/README.md) · [Spectrum and micro:bit record](validation/board-integration-20261205/README.md)

## ACK EM and desktop delivery

On 5 December the Linux x86-64 development SDK passed two isolated installations on Debian 13.7. Both GCC 14 and Clang 19 compiled the edited BASIC program. The installed SDL pack bundled the edit, and the prebuilt sample executed with the host SDL library masked. [Archive, runtime and execution receipts](validation/linux-x64-install-20261205/README.md)

For P11, the source-package verifier checked npm's file inventory, exports, executable entry points, notices and requested changelog version. P10 shipped the native Windows ARM64 SDL build and execution route, macOS bundle signing hooks, and the distinction between BBC BASIC and ACK BASIC in Brickwright. The evidence identifies the packages, hosts and signing modes actually exercised. [Package staging](validation/release-staging-20261129/README.md) · [Windows ARM64 and macOS signing](validation/desktop-arm64-signing-20261201/README.md) · [Dialect boundaries](ACK-INTEGRATION.md)

The P15/EM03 pilot in #73 exported readable EM44 `.e` and linked that module with ACK into a runnable `.em`. #74 tightened image validation and preserved the previous output on failed builds. #77 added a separate EM22 target for ACK's 16-bit word/pointer model. The P16–P19 design established separate ownership and acceptance contracts for direct rich EM lowering (EM04), browser toolchain delivery, mixed-language interoperability, exact 64-bit values and six desktop release cells. These distinctions identify what the recorded compact executions establish. [EM44 integration](https://github.com/CrispStrobe/crispbasic/pull/74) · [EM22 integration](https://github.com/CrispStrobe/crispbasic/pull/77) · [ACK EM and desktop contracts](docs/ack-em-roadmap.md)

On 5 December the default EM44 profile admitted 8 of 109 repository fixtures. Those eight and 14 arithmetic, byte-output and control-flow cases matched fixed stdout, stderr and exit status on host C89, ACK `em_int` and ACK Linux i386 under QEMU. Relinking each published `.e` reproduced its `.em` byte for byte. The census retained all 101 positioned refusals. The compact frontend now reports unsupported numeric `INPUT` at its authored statement. [Execution receipt](validation/em44-corpus-20261205/em44.json) · [CLI and output regressions](tests/compiler-em44-output.test.mjs)

The Linux x86-64 EM44 package now verifies its 21 files before building. After relocation, all 22 linked images matched the preceding corpus run byte for byte. The CLI and API also produced identical readable EM for the same BASIC program in different build directories. Substituting a helper or removing the runtime preserved the previous output pair. [Package receipt](validation/em44-package-20261205/em44.json) · [Failure controls](tests/compiler-em44-package.test.mjs)

On 5 December the pinned ACK 16-bit interpreter and host C89 agreed with the fixed output bytes and exit status for all 8 admitted repository fixtures and 14 boundary programs. All 22 exported EM22 modules relinked to byte-identical images. The other 101 fixtures retained positioned diagnostics. A separate program filled the 32,768-byte BASIC static-data budget and ran with a 1,024-byte VM stack. A real unresolved-symbol rebuild preserved both working files. [EM22 execution receipt](validation/em22-corpus-20261205/em22.json) · [Capacity, stack and rebuild tests](tests/compiler-em22.test.mjs)

## IDE compilation and packaging

On 3 December the P20 work pinned the unchanged upstream SDLIDE and TouchIDE sources, inventoried their compiler refusals, and packaged the original tokenized SDLIDE. A relocated Linux x64 executable successfully edited and saved a document, ran its child, returned to the editor and reopened the saved program. The package retained its resources until the child exited. [Packaging and interaction receipts](validation/ide-packaging-20261203/README.md)

The 3–5 December compiler series added physical-record control flow, events, memory and structure access, linked libraries, and host functions needed by the original editors. #84 and #89 brought the two compiled editors together with the runtime fixes. On Linux x64 both optimized editors saved the expected 233 bytes and reproduced the reference child bitmap. TouchIDE also produced the 107-byte starter file. #94 integrated the associated board and CrispLib changes. [Compiler milestones](docs/ide-compiler-roadmap.md) · [Exact-save and child-execution evidence](validation/ide-runtime-qualification-20261205/README.md)

The Apple silicon in-process previews gained a Foundation launcher, private workspaces, checked runtime receipts, cancellation cleanup and ad-hoc signed app bundles. The packaged interaction verifier at `ccaeacb` uses a copy of the supplied app and a disposable workspace for injected input. Its scenarios include edit/save/run, TouchIDE file operations and SDLIDE debugger controls. The edit scenario now compares every saved tokenized byte and records the file hash. [Preview builds, measurements and replay commands](validation/ide-e2e-20261204/README.md) · [Packaged verifier](https://github.com/CrispStrobe/crispbasic/commit/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e) · [Exact-save check](https://github.com/CrispStrobe/crispbasic/commit/7713875a11fb5adb19c020af9f1cde22c5671cbe)

## Source debugger

P13 established a read-only source debugger for opted-in native POSIX programs. #63 brought the controller and CLI together, #64 added BASIC-line breakpoints alongside physical lines, and #101 added cooperative pause at a running statement hook. The protocol preserves full-width integers, byte strings, call depth and the program's own exit status. [Debugger protocol and CLI](docs/debug-protocol.md)

On 5 December #108 added ordinary array element inspection and watches. #110 exposed inclusive dimension bounds, and #111 added bounded cell pages with resumable indices. #113 added array discovery across dynamic bindings through `session.listArrays()` and the `arrays` command. #114 kept the outgoing command-size check ahead of name scanning. The scope and transport regressions cover both native numeric profiles, local and private bindings, cancellation, malformed replies and event byte limits. [#113](https://github.com/CrispStrobe/crispbasic/pull/113) · [#114](https://github.com/CrispStrobe/crispbasic/pull/114) · [Generated-program tests](tests/compiler-debug-session.test.mjs) · [Host tests](tests/compiler-debug-host.test.mjs)

The native debugger can now print and watch a direct scalar structure field
such as `rec.count%%`. Tests cover local shadowing and restoration, procedure
parameters, digit-leading members, exact 64-bit integers and byte strings.
[Session tests](tests/compiler-debug-session.test.mjs) · [CLI tests](tests/compiler-debug-cli.test.mjs) · [API contract](docs/debug-protocol.md#session-api-and-state)

On 6 December the compiled WASI worker stepped through a procedure call,
inspected the exact local integer `9007199254740995`, and restored the
caller’s integer `9007199254740993` on return. Cancelling a paused callback
aborted its signal. The next run started with an empty scalar snapshot and
printed the same six bytes. Node 24.22.3, Chromium 151.0.7922.34, Firefox
153.0 and WebKit 26.5 ran the fixture built with Emscripten 4.0.23.
[Reproducible qualification](tests/compiler-wasm-debug.test.mjs) · [WASI debugger](docs/debug-protocol.md#compiled-wasi-debugger)

## CrispLib providers

The 5 December integrations connected opt-in providers to the rich and compact compilers and the documented interpreter routes. Early integrations covered CRC-16, signed search and sort, explicit-state PRNG, hex decoding, JSON tokenization and INI lookup. Subsequent PRs added signed Q8.8 multiplication (#102), Base64 decode/encode (#103/#104), CRC-8/SMBUS (#105), Gregorian month length (#106), GCD (#107), lowercase hexadecimal encoding (#109) and two-octet population count (#112). The compiler reference records each provider's entry points, bounds, error results and packaging flags. [Provider contracts](COMPILER.md#optional-crisplib-crc-16-library) · [Consumer replays](validation/crisplib-consumer-20261205/README.md) · [Combined sort replay](validation/crisplib-sort-20261205/README.md)
