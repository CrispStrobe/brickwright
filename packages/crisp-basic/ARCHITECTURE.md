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

The compact EM44 pilot already passes generated C89 through ACK into a linked
EM load image for its full interpreter. The
[ACK EM and shared toolchain roadmap](docs/ack-em-roadmap.md) scopes completion
of that route, richer direct EM output, ACK 64-bit adoption and shared
infrastructure. Its [desktop delivery milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone)
also qualifies and distributes existing C99/SDL routes independently of future
ACK native 64-bit backends.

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
graphics queries and mouse also have rejecting host implementations. SOUND
and ENVELOPE cross as scalars to the worker's BBC queue model; see
[wasm/README.md](wasm/README.md#sound).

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

The independent C99 compiler emits source hooks for POSIX native and WASI
console programs with `debug: true`. The native controller can report physical and BASIC source lines,
stop on selected physical or BASIC lines, and implement step, next and step-out
using PROC/FN depth. The depth is restored after scoped error unwinding.
Scalar snapshots and single array-element reads preserve BASIC byte strings,
exact integers and the active real profile's precision. The debugger resolves
the current array binding and checks every subscript before reading its cell.
An editor can discover dimensioned ordinary array names with `listArrays()`,
request the current inclusive upper bounds with `inspectArray(name)`,
and select a cell with `inspectElement(name, indices)`. The session also offers
`inspectArrayPage(name, startIndices, limit)`. It holds the same stop across a
shape query and a bounded sequence of single-cell reads, advancing the last
subscript first. The page cursor contains BASIC subscripts, so traversal never
needs to compute the total element count.
Physical lines remain the default. The session's `lineKind` selector replaces
one bounded breakpoint set in either coordinate system; it does not change
statement hooks or the source map. The CLI exposes the same choice through
`--line-kind physical|basic`.

While the compiled program runs, an editor can call `session.pause()`.
The next eligible statement hook reports its physical line, BASIC line and
call depth. An already pending step receives that stop. A breakpoint or step
at the same hook keeps its reason, and resuming consumes no stale request.
Blocking calls and loops without statement hooks retain the session deadline
and the existing termination path.

The host owns its POSIX process group and uses bounded command/event pipes,
input and output. It reaps processes on ordinary completion, protocol errors,
timeouts and cancellation. Cooperative termination flushes managed native file
buffers; forced cancellation of blocked execution cannot promise a flush.
Debugging is opt-in: omitted or false `debug` leaves generated C unchanged.
The public entry points are `@crispstrobe/crispbasic/compiled-native/debug` and
`@crispstrobe/crispbasic/debug/protocol`; see the exact
[protocol and capability boundary](docs/debug-protocol.md).

Both compiled WebAssembly transports deliver source stops and scalar
snapshots through two typed imports. The NMOS debug profile also checks
a physical line through a [statement probe](docs/debug-protocol.md#mixed-electron-statements-and-6502-calls)
so the Electron panel can change BASIC controls during a guest call. A worker waits for each debugger reply while the UI thread
stays available. The host can terminate the worker during a stop or a running
loop and start a fresh instance. [WASI transport and callback API](docs/debug-protocol.md#compiled-wasi-debugger)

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

The implemented profiles are `native-bbcsdl`, `binary64`, `extended` and the
bounded `portable-integer` C89 profile. The shared parser and original
generators are in `src/compiler/`; target adapters invoke real C toolchains.
The [35-route catalog](COMPILATION-TARGETS.md) includes native applications,
Pico/AVR firmware, PlatformIO micro:bit/ESP8266/STM32/PyBadge/ESP32-family
firmware packages, freestanding and Linux cross targets, WASM and thirteen
compact historical-machine routes plus the EM44 pilot. These are compiler-route contracts, not
identical language/peripheral support on every machine.

SDK packaging checks actual image layout and resource budgets. Selected
AVR/RP2040 machine adapters execute real firmware and check UART, pins,
timing and diagnostics. Other artifact-build results do not imply physical
boot or peripheral execution. Broader embedded profiles require measured
runtime, stack/heap and device capabilities before being advertised.

Generated host C is compared with matching native or WASM BBCSDL semantic
profiles. Those comparisons and actual emitted WASM/CPU execution are separate
qualification axes. Fixed expected anchors remain necessary; native and WASM
builds of the same upstream interpreter are not independent language
implementations. See [COMPILER.md](COMPILER.md),
[COMPILING-BOARDS.md](COMPILING-BOARDS.md) and [AUDITING.md](AUDITING.md).

### 5. Compact ACK EM44 and planned richer runtime

[EM03](docs/ack-em-roadmap.md#em03) now has a compact EM44 pilot using the
existing C89 lowering, ACK C, a neutral console adapter and actual
assembly/link/execution gates. Its broader qualification remains explicit;
EM22 follows separately. Exporting an EM object does not establish a complete
VM distribution or support on every native ACK target. The current compact
ACK machine routes continue with their existing startup and packaging
contracts.

[EM04](docs/ack-em-roadmap.md#em04) adds common semantic lowering and a direct
EM emitter. The shared layer must preserve evaluation order, dynamic
binding capture, owned temporaries, normal/error cleanup and physical/BASIC
source coordinates across both C and EM backends. The existing parser is
reused; BBC strings, arrays, structures, LOCAL/PRIVATE, PROC/FN/RETURN and
error semantics remain CrispBASIC's runtime responsibility.

The rich binary64 profile also needs exact tagged signed64 integers. ACK's
W64-1 helper/toolchain work supplies that capability before it is assumed by
the new runtime. W64-2 word/pointer/address models and W64-3 native 64-bit
backends are separate deliverables; [W64-4](docs/ack-em-roadmap.md#w64-4)
qualifies their adoption here. No path silently substitutes 32-bit integers
or binary64 storage for exact wide values. Extended precision has a separate
profile and acceptance gate.

### 6. Shared infrastructure without shared language semantics

The [SC01–SC08 tasks](docs/ack-em-roadmap.md#sc01) define capability metadata,
host/lifecycle and graphics contracts, independent semantic regression vectors
and benchmarks, provider/output/package integrity, dependency policy,
source-level stepping, artifact/consumer qualification and generated status
documentation. ACK and Cowgol retain their own language/runtime decisions.
Each integration uses explicit versions and adapters, with negative controls
for incompatible profiles and missing host capabilities.

EM05 packages the complete browser pipeline and validates the shipped
worker/editor assets; EM06 qualifies native and mixed-language ABI routes.
EM and interpreter stepping each need their own transport and execution
evidence. The POSIX and WASI controllers share the C99 source hooks.

## Repository and dependency boundaries

This standalone repository is the source of truth for the package originally
extracted from Brickwright's `packages/crisp-basic/`. Runtime, compiler, bundler,
build inputs, tests, examples and license notices live here. The standalone
workflows set up tools and invoke package commands; the consumer vendors an
immutable revision and qualifies its integrations separately. See
[CI and release guide](docs/ci.md). The portable generator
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
