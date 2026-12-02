# CrispBASIC architecture and development boundaries

## Decision: preserve a common language, separate the hosts

CrispBASIC uses BBC BASIC-compatible source across app, embedded and
small-device targets. The pinned BBCSDL core implements the native and
restricted WASM interpreter routes; an independent BASIC-to-C99 compiler
implements a qualified subset; full SDL bundles package the interpreter and
program; and the PicoBB route runs the separate pinned interpreter on RP2040
with the portable BASIC library. These routes have different capabilities and
qualification boundaries.

| Component | Architecture | Reference |
| --- | --- | --- |
| Native / restricted WASM | Upstream tokenizer and evaluator with original host adapters | The process and worker protocols below |
| SDL and headless bundling | Embed authored source plus a verified runtime pack; not compilation | [SDL-BUNDLING.md](SDL-BUNDLING.md), [SDL-WEB.md](SDL-WEB.md), [BUNDLING.md](BUNDLING.md) |
| Independent compiler | Original source parser, C generation, runtime and target toolchains | [COMPILER.md](COMPILER.md), [COMPILING-BOARDS.md](COMPILING-BOARDS.md) |
| PicoBB | Unmodified pinned interpreter firmware plus ordinary BASIC library | [PicoBB guide](docs/picobb.md) |

The [documentation index](docs/README.md) links the authoritative contracts.

The native process was the first executable vertical slice. It proves
source preparation, genuine upstream execution, byte-oriented output,
runtime diagnostics and controlled lifetime without coupling the project to
Brickwright's React/Scratch UI. A second implementation now compiles the same
core into a restricted C/WASM host and runs it in browser or Node workers.

## Why a separate native process first

The pinned `basic()` entry point is blocking and uses process-global state.
`xeq()` recurses during procedure/function execution, while the error path
uses `setjmp`/`longjmp`. Treating it as a reentrant library, or returning out of
it to pause and then pretending it can resume, would lose interpreter state.
One child process per native run supplies a lifetime boundary. The WASM backend
uses a fresh worker/module per run and Asyncify to preserve the entire C stack
through asynchronous input, waits and simulation replies; it does not pretend
that unwinding the recursive executor is a resumable pause.

The upstream WASM makefile builds the complete SDL application, including SDL
libraries, threads, assets and platform-specific headers. A headless library
requires host-layer work. The native adapter identifies those seams. The new
WASM host replaces the SDL/console OS layer and removes its exposed host tables.
Both integrations keep source modifications explicit and exact-match checked.

Sources: the pinned upstream [console host](https://github.com/rtrussell/BBCSDL/blob/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f/src/bbccon.c),
[main/error handler](https://github.com/rtrussell/BBCSDL/blob/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f/src/bbmain.c),
[executor](https://github.com/rtrussell/BBCSDL/blob/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f/src/bbexec.c),
and [WASM makefile](https://github.com/rtrussell/BBCSDL/blob/6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f/bin/wasm/makefile).

## Native protocol, version 1

| Channel | Meaning |
| --- | --- |
| Program argument | Path to Latin-1, line-numbered source prepared by the wrapper |
| stdin | Runtime input bytes only |
| stdout | Original VDU output bytes |
| stderr | Bounded host diagnostics |
| fd 3 | Newline-delimited JSON control records |

An input notification has `type: "input"`, `version: 1`, and `method: "line"`
or `"key"`. A terminal record has `type: "result"`, `version: 1`, `status:
"completed"` or `"error"`, and `exitCode`. An error also has `error: {code,
message, basicLine}`. The wrapper maps `basicLine` back to the original
physical source line. `QUIT n` is completed execution with its requested
process exit status modulo 256.

The wrapper imposes bounds on output, diagnostics and control-record size,
validates the control format, and requires the actual exit status to agree
with the terminal record. A missing/malformed record or a native crash is a
host error. Timeout, cancellation and output-limit outcomes are owned by the
parent and do not depend on an interpreter callback getting CPU time.

No protocol record is parsed from program output. This is both simpler and
more reliable than detecting `RUN`, `QUIT`, or error phrases in a REPL
transcript. The native host invokes error reporting only after BBCSDL has
applied its own `ON ERROR` semantics.

## Restricted C/WASM implementation

The WASM build uses the actual pinned `bin/wasm/BBC.h` and the core data layout
derived from `bbdata_wasm32.c`. It never substitutes the native extern-global
header or the x86-64 NASM layout. Compile-time checks verify 32-bit pointers,
16-byte WASM variants and 8-byte string descriptors. No console, SDL, assembler
or native OS host is linked.

`wasm/crisp-host.h` exposes byte output, line/key input events, asynchronous byte
reads, monotonic time, sleep, structured errors/exit status and an opt-in scalar
simulation-request hook. Source arrives
as bounded bytes in linear memory, never as a host path. The BASIC arena is
16 MiB plus reserved interpreter space within fixed 64 MiB WASM memory. Virtual
files are explicitly unavailable in this first restricted profile.

Restrictions are enforced in the evaluator/executor, so named and numeric SYS,
CALL/USR, indirect function calls, pointer writes/queries, raw memory operations,
host events and system variables cannot bypass a superficial source filter.
EVAL validates its untokenized text before invoking the original lexer; this
prevents constructed strings from smuggling the interpreter's fast-variable
and function tokens across the boundary. Files, OSCLI, assembly, unsupported
graphics queries, mouse and sound also have rejecting host implementations.

The JavaScript parent owns deadlines, cancellation, input/output limits and
worker termination. Asyncify handles stack-preserving input/WAIT suspension
inside the worker, including recursive FN/PROC frames and ON ERROR LOCAL.
Ordinary unsupported-operation errors remain catchable by BASIC; parent limits
are not. A fresh instance per run avoids reentrancy and global-state leaks.

The build uses Emscripten 3.1.64 with filesystem and dynamic JavaScript evaluation
disabled. It checks the resulting import list and records the complete build
inputs/settings/imports and binary hash. The imports are the explicit host
hooks and Emscripten memory, stack and longjmp support. Neither host files nor
network/process primitives are exposed to BASIC. The isolation boundary does
not prove that upstream C is free of faults inside its own linear memory.

Validation includes the same fixed-output corpus in native and WASM, runtime
restriction probes, input/error suspension and repeated/concurrent sessions.
Real Chromium tests verify responsive pages, tight-loop termination and worker
cleanup without cross-origin isolation. Capabilities describe the actual host.
The Brickwright Code tab now connects generated or edited BBC BASIC to this
engine through a GUI-owned adapter and the existing partial VDU renderer. See
[BRICKWRIGHT.md](BRICKWRIGHT.md) for packaging, lifecycle and qualification scope.
Other browser engines and native desktop/mobile shells remain unqualified.

## Bounded BASIC-to-simulation bridge

WASM sessions can explicitly enable `simulation: {}` for a fresh deterministic
reference host on each run, or provide a synchronous
`simulation.createHost({signal, runId})` factory for a custom host. The native
backend rejects simulation configuration, and default WASM sessions keep the
bridge disabled. The standalone
reference host still advertises `basicBridge: false`; the configured session
describes its separate enabled bridge capability. The complete API and error
mapping are in [SIMULATION.md](SIMULATION.md).

The ordinary `PROCpinMode`, `PROCdigitalWrite`, `PROCdigitalToggle`,
`FNdigitalRead`, `PROCdelay` and `FNmillis` definitions live in a separate bounded
`libase` buffer. They neither consume nor renumber user source lines, and normal
user `DEF` overrides remain
possible. One private FN evaluator hook parses and validates the operation's
complete argument list, then enters an `EM_ASYNC_JS` suspension. The
`crisp_simulation_abi()` export must equal `2`, preventing an old module from
enabling the current bridge.
Domain errors use the authored call site; unexpected hidden-library errors have
no editor line.

The version-1 worker channel carries run/request IDs, fixed scalar arguments,
six allowlisted operations and typed replies. Simulation ABI and contract
version `2` append operation `6` for atomic latch toggle; the record framing
remains unchanged. Both ends validate the complete record, and only one request
may be outstanding. The parent enforces a cumulative
request budget (default 4096, maximum 1000000) in addition to deadline and I/O
limits. Host trace, stimulus and time budgets also terminate the run as
`simulation-limit`; BASIC cannot catch these limits. Ordinary domain failures
map to catchable `ERR201..209`, with a stable `simulationCode` on an unhandled
bridge error. No VDU control encoding or SYS/raw-memory capability is added.

The reference and Circuit hosts own per-run output latches, initially `0` and
retained across mode changes. `PROCdigitalToggle` inverts that request in one
operation without sensing the net or advancing time. It requires output mode
and consumes one request and one trace record. The Circuit host continues to
read the solved electrical level. Legacy custom hosts may retain their original
five methods; an absent `digitalToggle` produces catchable `unavailable` only
when requested, with no read/write approximation. The session's toggle
capability advertises bridge support, not a guarantee about a custom adapter.

Each fresh host belongs to exactly one run; weak ownership tracking rejects
reuse across runs or sessions. The parent aborts the host's signal before its
synchronous disposal and discards late replies. Operation methods may return
Promises, but factories, disposal and synchronous method work must keep the
parent event loop responsive. Adapters must check the signal/disposed state
before deferred side effects: terminating the worker cannot undo arbitrary
external adapter changes. The reference host itself rejects mutations after
disposal. `TIME` and `WAIT` retain their existing monotonic-clock semantics.

The package includes protocol/lifecycle tests and real-runtime fixtures for
recursive suspension, errors, source identity and fixed pin/time traces.
[VALIDATION.md](VALIDATION.md) records which checks actually ran for the current
revision and distinguishes implementation from qualification.

## Implemented integrations and remaining milestones

### 1. Brickwright adapters: implemented slice and remaining work

The Code tab now uses the existing
`generateBASIC(..., {profile: 'bbc', lineNumbers: false})` output as source and
keeps `basicToPseudocode`'s subset warnings. A GUI-owned adapter feeds raw VDU
bytes to the existing decoder/renderer, provides input and Stop/Reset, and
preserves the Z80 runner as an explicit retro engine. Fixed output and canvas
checks cover basic MOVE/DRAW, not full graphics compatibility or queries.

The bounded BASIC-to-simulation bridge now has a GUI-owned board-solver adapter
and an explicit **Connect Circuit** option. It maps supported logical pin IDs
to the active canvas board, senses its electrical solution and advances its
existing clock only through cooperative `PROCdelay` batches. The run's elapsed
clock starts at zero without resetting circuit component state. Token-protected
GUI handoff and the solver's external-clock lease prevent competing ownership;
run invalidation releases the captured host before the designer resumes.
The captured model also revokes BASIC before saving undo history or rebuilding
the solver, so a transferred snapshot cannot inherit its temporary GPIO drive.
Pending or failed cleanup blocks those mutation boundaries and new BASIC
sessions on that model; read-only snapshots and exports retain their behavior.
Request, trace, time and cumulative solver-work ceilings remain parent-owned.
See [BOARD-SIMULATION.md](BOARD-SIMULATION.md) for the exact supported boards,
pin maps, timing semantics and qualification limits.

Production qualification builds the complete webpack GUI with its normal
vendored sources, lockfile, overlays and CAD/FPGA flags. Chromium then drives
the emitted workbench's actual editor and Circuit controls, including live
file replacement, while a separate gate authenticates the runtime asset bytes.
See [VALIDATION.md](VALIDATION.md) for the tested revision and observed results.

The owning `sb3-creator` producer now has an explicit `mode: 'crispbasic'`,
integrated through the exact pin and both generated mirrors. The Code tab's
**Portable BASIC ↔ pseudocode** choice selects it independently of the
runtime's **Connect Circuit** option. Existing default/retro output remains
unchanged. Digital writes normalize to `0` or `1`; delays convert seconds to
integer simulated milliseconds; timer reset moves a program-owned offset.
Unsupported operations refuse generation with diagnostics and no executable
partial source. The reverse **To blocks** boundary is qualified as a clear
refusal for live portable calls, before project mutation; ordinary supported
BASIC still converts. Existing hardware comments remain comments, including
colon-separated text within `REM`. See [GENERATOR.md](GENERATOR.md).

A solved electrical read is not an output latch. The generator now emits
`PROCdigitalToggle` against the explicit host latch, with producer, runtime,
solver and production-browser coverage for that distinction. The explicit
reverse reader now emits a bounded source representation carrying
`# @crispbasic-portable 1` and project metadata requiring CrispBASIC execution.
It preserves qualified polarity, latch operations, clock units, scalar
expressions and pen paths. Original and regenerated programs are compared
against exact output bytes and complete ordered pin traces in real WASM runs.
Authored runtime overrides and unsupported or ambiguous forms refuse the whole
conversion. The marker survives decompilation, saved files and editor reopening;
generic generators, CLI retargeting and **To blocks** reject it before mutation.
This source round trip does not qualify ordinary Scratch VM execution of the
same timing/electrical semantics. That remains a separate runtime integration.
Extend board and peripheral capabilities only with corresponding solver tests.
No physical-pin connection is claimed.

The GUI renderer implements absolute/relative lines, origins, points, filled
triangles/rectangles and opaque fixed-grid text with horizontal cursor wrapping
and DEL. Unsupported geometry/raster actions and text outside the 40×16 preview
produce visible, bounded diagnostics. It is not a correctness oracle for the
full graphics language. CrispBASIC's engine should not import the React component
or `bw-board`. [PORTABILITY.md](PORTABILITY.md) gives the exact support inventory.

### 2. Source debugger

The independent C99 compiler has an explicit `debug: true` native process
protocol. Generated statement hooks report physical and BASIC source lines,
stop on selected physical or BASIC lines, and implement step, next and step-out
using PROC/FN depth. The depth is restored after scoped error unwinding. Scalar
snapshots retain BASIC byte strings and represent integer/real values as
decimal strings, avoiding JavaScript number rounding during inspection.
Physical lines remain the default. The session's `lineKind` selector replaces
one bounded breakpoint set in either coordinate system; it does not change
statement hooks or the source map. The CLI exposes the same choice through
`--line-kind physical|basic`.

The host owns its POSIX process group and uses bounded command/event pipes,
input and output. It reaps processes on ordinary completion, protocol errors,
timeouts and cancellation. Cooperative termination flushes managed native file
buffers; forced cancellation of blocked execution cannot promise a flush.
Debugging is opt-in: omitted or false `debug` leaves generated C unchanged.
The public entry points are `@crispstrobe/crispbasic/compiled-native/debug` and
`@crispstrobe/crispbasic/debug/protocol`; see the exact
[protocol and capability boundary](docs/debug-protocol.md).

This first slice is POSIX native C99. Windows descriptors, combined native
graphics/debug transport, WASM or interpreter debugging, array/structure
inspection, arbitrary pause, reset and variable writes require separate
adapters and qualification. CPU-level inspection belongs to target adapters.
The existing interpreter run/input/cancel/reset API does not acquire debugger
capabilities from the independent compiler protocol.

### 3. Portable physical-computing library

The six ordinary BASIC procedures/functions and their deterministic simulation
bridge are implemented. Their pin modes, retained electrical output latches,
integer-millisecond units, range errors and unavailable features are explicit.
The board-solver adapter and the portable library for the separate PicoBB
RP2040 console are implemented. The PicoBB path prepares a numbered listing
and appends the library, then the pinned upstream interpreter executes it
against its GPIO/timer functions. The fixed reference fixtures and machine
execution leg compare observable output, pin/timing and latch behavior with
explicit emulator limitations. See [docs/picobb.md](docs/picobb.md). Do not
treat the JavaScript reference host or emulated MCU as evidence of physical
device equivalence.

Do not reserve new language keywords or silently emit placeholder hardware
operations. Default non-6502 BASIC generation keeps its commented hardware
stubs; the explicit `mode: 'crispbasic'` emits the supported library calls.

### 4. Independent compiler and additional embedded profiles

Proposed profiles are Full, Embedded and Minimal. They share syntax while
advertising validated feature/resource differences. Usable memory, SDK
overhead, strings, arrays, recursion and timing need measurement on each
target. Future ESP32/STM32/micro:bit ports remain unvalidated until firmware
and physical or sufficiently faithful emulated tests exist.

The independent compiler already implements a documented structured subset
with mapped refusals. It emits C99 plus a small runtime, not the upstream
interpreter, and its target adapters build native executables and real Pico
and Arduino Uno firmware. The original source parser and generator live in
`src/compiler/`; `src/compiler-targets.mjs` invokes the selected toolchain.
Generated output is tested against the matching native or WASM BBCSDL
numeric profile. The board verifier checks UART bytes, pin traces and
diagnostics on actual firmware in MCU adapters.

Broader embedded profiles, additional device adapters, and debugger hosts beyond
the native process protocol require their own implementation and qualification. Do not
promise that full BBC BASIC fits a tiny target. Differential testing needs
fixed anchors and independent implementations; running the same BBCSDL
core twice is not independent compiler evidence. See [COMPILER.md](COMPILER.md),
[COMPILING-BOARDS.md](COMPILING-BOARDS.md) and [AUDITING.md](AUDITING.md).

## Repository and dependency boundaries

This standalone repository is the source of truth for the package originally
extracted from Brickwright's `packages/crisp-basic/`. Runtime, compiler, bundler,
build inputs, tests, examples and license notices live here. The standalone
workflows set up tools and invoke package commands; the consumer vendors an
immutable revision and qualifies its integrations separately. See
[.github/README.md](.github/README.md). The portable generator
adoption uses an exact `sb3-creator` pin and the electrical profile expansion
uses an exact `bw-board` pin. The Circuit and interpreter pins retain their
identities. The existing external BBCSDL
reference build keeps its role. The npm development dependencies are locked Playwright and esbuild for browser
qualification and JSX transformation; runtime code has no npm dependencies.
Brickwright integration tests also use the repository's existing pinned
generator/VDU dependencies.

Any future copied or modified upstream source must retain its notice, have
an immutable source reference, and be visibly identified as modified. Keep
Matrix Brandy as an external test oracle rather than linking it into this
permissively licensed runtime. Audit additional SDK/library dependencies as
they are actually introduced.
