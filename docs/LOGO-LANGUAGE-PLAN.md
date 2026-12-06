# Permissive Logo language plan

Status: approved scope, recorded 3 December 2026. Runtime and consumer
implementation are qualified separately. The initial CL01 Linux text CLI,
CL00 minimal host package, native serial CL02 sessions and initial CL03
standalone Linux Chromium runtime are qualified in the supplier. The first
CL04 consumer slice admits the unchanged browser package; Code/Controller
integration and the remaining routes retain their own acceptance gates.

## Compact Logo on the in-app EM44 and EM22 consoles — 6 December 2026

Code now has a compiled Logo route besides the Berkeley DOS guest. On
Scratch Stage, the Logo profiles **Compact Logo · ACK EM44** and
**Compact Logo · ACK EM22** compile the source with CrispLogo's `logoc
--target c89`, build the C89 offline with the packaged ACK compiler, and
run it on the full EM interpreter. Output appears in Controller. The
route accepts CrispLogo's compact console subset: procedures, words and
checked integers from −32767 through 32767. Anything else is refused with
`logoc`'s own `FILE:LINE:COLUMN` diagnostic.
[ACK execution: Run compact Logo in Code](ACK-EXECUTION-QUALIFICATION.md#run-compact-logo-in-code)
describes the profiles and their checks.

The compiler comes from a separate CrispLogo package. The admitted
`pico-logo-browser` package contains only the interpreter, so
[CrispLogo #86](https://github.com/CrispStrobe/CrispLogo/pull/86) packages
the WebAssembly `logoc` and its worker as `logoc-browser.tar.gz`.
CrispLogo's browser workflow builds that package with Emscripten 4.0.23 and
compares the unpacked compiler with native `logoc`. Brickwright pins the
archive in `crisplogo-compiler.lock.json`. `scripts/package-crisplogo-compiler.mjs`
stages it unchanged in `static/crisplogo-compiler/`, and the
production build leaves those files unminified. The interactive
permissive-Logo engine (CL04) is still open, as described below.

## CL03 browser qualification and CL04 package admission — 4 December 2026

Supplier [PR #5](https://github.com/CrispStrobe/pico-logo/pull/5) merged at
`d6e62de4f5109a927fb688609970e2d33e9766ff`. Its [permanent qualification record](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md)
preserves **13/13 real Chromium scenarios**, rendered square pixels, Stop of
caught and empty infinite loops after native execution began, immediate restart,
retired-message refusal, disposal, navigation and independent resource bounds.
All five supplier CI jobs passed; their synthetic merge has the exact tree of
the tested source and actual merge. These are Linux Chromium results; other
browsers and consumer UI routes retain separate gates.

The archive admitted by the [CL04 package slice](LOGO-WASM.md) is the exact
176,423-byte hosted artifact, built and packaged from clean
`7b9519e3cd0ae07a7d1cd9ec80775d30af6254b4`, tree
`40ee93db21af91a1acc292d357a1e559cd2986a6`, SHA-256
`68c1ae9ddc0e45c6e785875cccff58ca0fa07e36eae874a218b4b04e3c1bde37`.
The earlier `4b0c613` candidate is a different archive; its source receipts
must not be substituted for the browser-tested package.

The consumer lock and local importer preserve all 21 supplier files and eight
notices unchanged. Package validation is independent of the package's own
manifest. The exact static path is protected from production minimization.
The generated GUI copy follows existing integration; it is not a second tracked
runtime. No language menu, registry, editor, guest launcher or Controller
ownership changes in this package-only slice.

CL04 remains open for engine-aware authored-source persistence, selection,
import/export, real Code/Controller rendering and owned Run/Stop/reset/navigation.
The live shared Code lanes and PRs #2126, #2164 and #2131 must be reconciled before
those surfaces change. A staged package does not make the permissive Logo
profile available in the Code menu. The existing Berkeley DOS guest remains
separate.

## Compact Logo for retro machines — 4 December 2026

The Pico Logo compiler worker candidate compiles authored Logo to compact C89.
Brickwright's ACK package then links it for CP/M-80, DOS 8086, PC86, EM22 or EM44.
The supplier tests ran the same program under both the 8080 and Z80 CP/M cores,
DOS 8086, a BIOS-booted PC86 floppy, and the EM22 and EM44 interpreters. A DOS
negative control reports the Logo source line and exits with status 1. The Linux
386 route also ran the generated ELF under Debian Linux in QEMU and reproduced
the same output and zero status. [Pico Logo PR #32](https://github.com/CrispStrobe/pico-logo/pull/32)

Next in CL04, admit a checksum-pinned compiler worker release with its notices
and qualify the production browser asset paths and CSP. Then give each verified
machine an authored Logo profile in Code and route its input and output through
Controller, with the same Run, Stop and reset behavior as the native guest
profiles. Keep interpreter-based Logo and compiled Logo selectable where both
are available.

## Supplier checkpoint — 3 December 2026

Supplier [PR #2](https://github.com/CrispStrobe/pico-logo/pull/2) is merged at
`568ef32a4381db487248fb53e86aaf9c9a2d1c0b`. Its immutable
[host guide](https://github.com/CrispStrobe/pico-logo/blob/568ef32a4381db487248fb53e86aaf9c9a2d1c0b/docs/HOST-CLI.md) and
[qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/568ef32a4381db487248fb53e86aaf9c9a2d1c0b/docs/qualification/2026-12-03-portable-host.md)
record the initial CL01 Linux x86-64 text CLI and CL00 core-only host package.
The clean tested source is `c59560beb00702cb26574dc40ac7580220bb41ff`;
the later merged revision includes the receipt and its JSON/log evidence.
Local checks passed: 39 CLI cases, 11 package cases, 88 native CTest targets
and four REPL golden cases. Zero hosted Actions runs were observed when the
receipt was captured; these results are local qualification evidence.

The six-file package contains the executable, Pico Logo MIT and littlefs
BSD-3-Clause notices, one original MIT example, README and manifest. The
binary is 653,336 bytes and the archive 264,043 bytes. The actual archive was
verified, extracted, relocated and executed; payload hashes and failure
controls are recorded in the supplier receipt. Host loader, libc and libm
remain external dependencies, so this slice does not establish a complete
toolchain/system-library license closure or minimum-glibc compatibility.

At that initial checkpoint, CL02's session lifecycle and cancellation were next,
followed by CL03 worker/browser qualification and CL04 consumer integration. That handoff
imports no package and changes no consumer pin. Browser, SDL, firmware,
compiler and Brickwright execution remain unqualified by this host receipt.

## CL02 serial session supplier checkpoint — 3 December 2026

Supplier [PR #4](https://github.com/CrispStrobe/pico-logo/pull/4) is merged at
`7d003e4c94a6b28f3afb0c526c623d51e3ba6b91`. It preserves the locally qualified
Linux x86-64 serial host-session implementation
`85c19ea8342c0f9b31285ab151e50d611fc4b50a`, tree
`e6bd5fdb71d090b4009d1fcabcaf14e1471d6350`. The immutable
[API declaration](https://github.com/CrispStrobe/pico-logo/blob/85c19ea8342c0f9b31285ab151e50d611fc4b50a/devices/host/host_session.h) and
[implementation](https://github.com/CrispStrobe/pico-logo/blob/85c19ea8342c0f9b31285ab151e50d611fc4b50a/devices/host/host_session.c)
define the boundary. The [session guide](https://github.com/CrispStrobe/pico-logo/blob/fc6e8dd4334b1566dfaefd77afb87ba67511590a/docs/HOST-SESSIONS.md)
and [qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/fc6e8dd4334b1566dfaefd77afb87ba67511590a/docs/qualification/2026-12-03-host-sessions.md)
at evidence commit `fc6e8dd4334b1566dfaefd77afb87ba67511590a` preserve the
executed checks, failure controls, package identities and remaining limits.
The evidence checkpoint changes no qualified implementation input.

Each run starts with fresh interpreter globals. The API borrows console,
hardware and optional storage devices; input, time, randomness and optional
turtle operations use their existing interfaces. Explicit begin/end callbacks
let the host reset and retire its own device work. Output and errors carry a
run ID, and stale or retired Stop requests are refused. Asynchronous consumers
must pair that run ID with its session identity. Explicit CLI file/eval/batch
modes use this session path; the existing interactive REPL
retains its own behavior.

Stop is cooperative and latched through Logo `CATCH "error`. The limits count
cooperative polls, elapsed milliseconds and accepted console bytes; a poll is
not an instruction. These budgets do not cap total heap use or file output.
All session calls belong to the owning thread, and a running session refuses
nested execution or destruction. External hosts may
expose an atomic stop flag through the polling callback. Blocking source or
input/device callbacks must themselves be interruptible; this API does not
implement asynchronous input suspension or concurrent/reentrant interpretation.
Fresh language state does not imply full heap teardown: core arenas and caches
retain process lifetime. Storage must be supplied explicitly, with no implicit
host filesystem.
The existing C11/32-bit-float and board-memory boundaries remain.

| Local supplier check | Observed result |
| --- | --- |
| Complete native CTest suite | 89/89 targets passed in 173.52 seconds |
| Same-process session suite | 18/18 cases passed, included in the native target total |
| Actual-process CLI suite | 39/39 cases passed |
| Package suite and REPL golden cases | 11/11 package cases and 4/4 golden cases passed |
| AddressSanitizer and UndefinedBehaviorSanitizer | Four targets, 158 cases passed |
| Supplier reference links and API-guide example | Links resolve across 455 headings; the example passes C11 syntax checks with `-Wall -Wextra -Werror` |
| Empty-loop cancellation regression controls | Two new tests fail on the baseline; all 31 debug-control cases pass with the fix |
| READCHARS error-path control | Baseline AddressSanitizer heap underrun reproduced; patched path passes |
| Session review regression controls | Clock-before-begin and rejected-output byte-count assertions fail before their fixes and pass in the final suite |

LeakSanitizer could not run under the environment's ptrace constraint; these
results make no leak-safety claim. GitHub reported zero supplier Actions runs
when the receipt was captured; these are local results, with no hosted CI or
rendered consumer qualification. The verified six-file host package now contains
a 662,392-byte executable; its archive is 267,745 bytes. The fixed package
inventory and MIT/BSD notices are unchanged. The loader, libc and libm remain
external dependencies, with the previous system-library and portability limits.

The next gates are CL03 WASM/Node/real-browser worker qualification and CL04
Brickwright adoption. This receipt adds no runtime package, consumer pin or UI
route. Browser input, worker cancellation/stale replies, rendered turtle
graphics, SDL, other operating systems and hardware still need their own proof.

## Ownership and existing work

The existing [CrispStrobe/pico-logo fork](https://github.com/CrispStrobe/pico-logo)
owns the portable C interpreter, native CLI, host interfaces, ports, packages
and later compiler/bytecode work. Its plan and implementation receipts are the
authority for supplier capability: [supplier PLAN](https://github.com/CrispStrobe/pico-logo/blob/main/PLAN.md) and
[detailed CL00–CL13 scope](https://github.com/CrispStrobe/pico-logo/blob/main/docs/CRISPLOGO-PLAN.md).
Brickwright consumes immutable reviewed artifacts and owns its editor, turtle view, IDE adapter, project persistence
and Academy integration. No new repository is needed for this programme.

Pico Logo at initial fork/upstream commit
`9fc26ed547e9d5153a3cc8b415e81e6460536287` is the selected MIT-licensed
implementation candidate. Joshua Bell's
[jslogo](https://github.com/inexorabletash/jslogo) is an Apache-2.0 reference
candidate at `26dfcac41daa4477182ce7c1a00acbd913ab5fd5` and a possible
separately declared JavaScript browser engine.
The exact supplier revisions and included-file inventory must be recorded in
CL00; a repository-level license alone does not admit every bundled component.
Pico Logo's language reference defines the primary runtime profile; comparison
with another interpreter does not silently change that dialect.

Brickwright intake: `e1a57ebe7acbefc7ee6d6767c2418c36c372783b`. The existing
Berkeley Logo 3.6 Code/FreeDOS route and the
[Berkeley 5.3 AT lane](../lanes/2026-12-03-logo53-at.md) already have their own
machine/media scope. Preserve the [guest roadmap](MEDIA-LAB-LIBRARY-ROADMAP.md)
and [direct Logo Code lane](../lanes/2026-12-01-logo-code-direct.md). This
permissive runtime is an additional explicitly selected route, not a renaming
of a DOS guest or clearance to bundle its GPL payload.

The [shared Code IDE lane](../lanes/2026-12-01-code-ide.md) and its
[current-main intake](../lanes/2026-12-02-code-ide-intake.md) own common controls
and runner publication. Reconcile their live state before editing the consumer.
Reuse the [Code execution contract](CODE-RUNTIME-AND-GAME-EXPORT.md), existing
language/device capability registry and [Academy engine](ACADEMY-PLAN.md).
Do not fork the editor, runner lifecycle, simulator or curriculum schema.

Follow the [lane protocol](../lanes/PROTOCOL.md) and
[upstream ownership/pin rules](VENDORING-REGIME.md). Supplier fixes land in
pico-logo first. Reusable existing package changes belong in their owning
repositories, followed by a qualified exact-pin adoption; this plan grants
no exemption from provenance, mirror or package-identity checks.

## Product and semantic contract

Expose independent capabilities for interpreted source, compiled source,
interpreter bundles, host simulation, firmware images and physical execution.
A native executable containing Logo source and its interpreter is useful, but
is an interpreter bundle rather than proof of a Logo compiler.

The current core has global state and 32-bit float semantics. Serial lifecycle
support must not be presented as concurrent or reentrant execution; preserve
board memory limits when adding host conveniences.

The shared contract identifies engine/version, dialect, numeric/value model,
supported primitives, source revision, target, limits and host services. Cover
words/lists, variable lookup and dynamic scope, procedure definitions and
recursion, control structures, errors and turtle state with executable tests.
Different behavior between Pico Logo, jslogo and optional external references
is recorded as a bug, deliberate dialect difference or unsupported case.
Do not silently rewrite authored Logo through blocks or another language.

Treat source positions, procedure/frame inspection, input suspension and
execution budgets as runtime interfaces. A textual trace or a worker Stop
button does not establish source-level stepping. Unsupported debugger actions
must be absent or explicitly unavailable in the capability-driven Code UI.

The host boundary covers console input/output, turtle drawing, time, randomness,
files and optional graphics/audio/device services. Use explicit capabilities,
bounded output and owned execution. New runs and Stop/reset invalidate prior
messages, input replies and debugger state. A worker controls lifecycle and
responsiveness; it is not by itself a security sandbox.

## Scope and delivery gates

| ID | Priority, owner and dependencies | Scope and acceptance |
| --- | --- | --- |
| CL00 | P0; pico-logo source/package owner, Brickwright admission owner | Pin source, dependencies and reference engines; preserve original notices; define an explicit shipped-file allowlist and build/package inventory. Review linked runtimes, SDK code, fonts, examples and test fixtures independently. Prove an unapproved or altered input cannot enter the accepted package. Publish capability/dialect and corpus policies before adoption. |
| CL01 | P0; pico-logo; CL00 | Extend the native console interpreter with file/eval/source-stream modes, separate runtime input and deterministic startup. Exercise definitions, recursion, dynamic lookup, lists, arithmetic and input through the actual process. Batch usage/read/parse/evaluation failures return nonzero and stop later statements; verify missing files, EOF, incomplete/too-long source and startup isolation. Preserve interactive recovery. |
| CL02 | P1; pico-logo; CL01 | Native Linux x86-64 serial slice locally qualified at the checkpoint above: fresh globals per run, begin/end, borrowed input/time/random/turtle device interfaces, run-tagged output/errors, latched owner-thread Stop and cooperative poll/time/output limits. Repeated sessions, failures, nonterminating empty loops and retired-run Stop refusal are tested. Blocking callbacks remain host-owned; asynchronous browser input and concurrent/reentrant execution are not claimed. Preserve C11/float and board-memory limits. |
| CL03 | P1; pico-logo portable-host owner; CL00/CL02 | Initial standalone Linux Chromium profile qualified in merged supplier #5: 13/13 browser scenarios, compiled WASM, parent-owned Stop/restart, bounded queues and exact offline local-HTTP package. The checkpoint above records source, hashes and limits. Other browsers and Brickwright CSP/lifecycle remain separate. |
| CL04 | P0 consumer; Brickwright Code owner; admitted CL03 or separately qualified JS engine | Add an explicit permissive Logo route using exact authored source, console and turtle view. Preserve selection, source and engine through editing, tab changes and save/reopen. Run/Stop/reset and source changes cannot publish old output. Test the rendered journey and ordinary keyboard use; preserve existing Berkeley guest launch and other languages. |
| CL05 | P1; pico-logo plus shared IDE owner; CL02/CL04 | Implement source-map/session hooks and consume them through the current Code IDE bridge. Qualify pause/continue, source step, current line, breakpoints, frames and values according to the advertised profile. Nested calls, edits while paused, cancellation and reset must not show stale state. Record limitations in recursive/list-evaluation cases instead of claiming tracing is a full debugger. |
| CL06 | P1; pico-logo native-host owner; CL00/CL02 | Add an SDL turtle/graphics, keyboard and supported audio host. Use one host-neutral drawing contract where feasible. Test geometry, pen modes, screen clearing, coordinates, input and window close with deterministic assertions and a rendered smoke; expand OS/architecture cells independently. Inventory the exact SDL and supporting assets in distributed binaries. |
| CL07 | P1; runtime plus simulator/device owners; CL02 and selected host contract | Provide versioned GPIO, sensors, PWM/motor and clock services without embedding board policy in the language core. Reuse existing simulator/transport contracts. Exercise changing inputs, resulting outputs, bounded timing and Stop/reset. Distinguish language-level simulation, actual firmware on an emulated CPU and physical hardware. Hardware output must enter its defined stopped state after cancellation or failure. |
| CL08 | P0/P1; pico-logo qualification; CL00/CL01 | Curate corpus language and per-file license selection; pin jslogo and original or reviewed permissive fixtures; compare console results and host-neutral turtle traces with independently stated expectations. Record dialect/profile exclusions. A cross-engine match does not replace expected values or make every primitive portable. Keep optional copyleft reference tooling outside shipped paths. |
| CL09 | P1; pico-logo packaging and Brickwright export owners; CL00 and relevant CL03/CL06 | Package console/SDL applications and offline web/PWA applications with exact Logo source, runtime and assets. Include integrity data, dependency identities and notices; verify extraction, relocation and launch without the source checkout. Test wrong architecture, missing/corrupt assets, file/input behavior and cleanup. Native signing/notarization and each native shell are separate distribution qualifications. |
| CL10 | P2; pico-logo compiler owner; CL01/CL08 semantic fixtures | Specify and implement Logo-to-JavaScript compilation in a bounded profile. Define scope, argument evaluation, procedures, recursion, values and errors; explicitly implement or refuse dynamic definitions and lists-as-code. Compare generated execution against expected semantics and reference interpretation. Preserve source diagnostics, host limits and cancellation; choose a CSP-compatible loading strategy for browser use. |
| CL11 | P2; pico-logo compiler owner; CL01/CL08, profile specification | Specify Logo-to-C99 and compile it through declared host/cross toolchains. Qualify generated applications independently of the interpreter. Handle memory/value ownership, recursion, numeric behavior, errors and host calls, with compile-time rejection where the profile cannot preserve semantics. No broad native compiler claim follows from emitting C for a turtle-only sample. |
| CL12 | P3; pico-logo compact-runtime and target owners; capacity study and compiler profile | Design a compact bytecode format/VM only for a named constrained workload. Version and validate images, opcodes, stack/heap limits and host imports; reject malformed/incompatible programs predictably. Measure RAM/flash/stack and execute on each claimed emulator or board. Firmware and retro targets may use reduced profiles with explicit limitations. |
| CL13 | P1 after CL04; Academy/content owners | Deliver original EN/DE lessons through the existing curriculum engine: turtle geometry, arithmetic, repetition, procedures, recursion, lists, then qualified robotics. Preserve code/prose/example provenance and notices; test exact-source run/check/Stop, meaningful incorrect-answer controls, saved work and accessible learning journeys. A few examples are a pilot, not a completed full course. |

With the initial CL00/CL01, native serial CL02 and standalone CL03 slices
qualified, continue CL04 consumer integration after package admission; CL08
corpus and cross-engine qualification remains separate.
The source debugger, SDL host, device services and packaging can be claimed as
separate slices once their required host interfaces are stable. CL10/CL11/CL12
remain future compiler/runtime work;
they do not block delivering a useful interpreted Logo product.

## Platform tiers and admission

These are priorities and feasibility gates, not support claims. Record build,
execution, packaging and consumer adoption independently for every cell.

| Tier | Platform or family | Required work and boundary |
| --- | --- | --- |
| First host | Native Linux CLI on the actual available CPU | Reproducible C build and real console execution establish CL01 only; graphical and browser behavior remain separate. |
| Portable hosts | Browser/WASM and Node; Web/PWA and existing Tauri shells | Run the chosen engine with actual imports, CSP, input and worker lifecycle. Browser engines, mobile WebViews and offline/native packaging need their own results. |
| Desktop family | Linux x86-64/ARM64/ARMv7; macOS ARM64/x86-64; Windows x64/ARM64 | Build and execute each advertised CLI/SDL/package cell on its native host or clearly label emulated evidence. A successful cross-build does not establish launch, graphics or ABI correctness. |
| Existing upstream board | RP2350 / Pico 2-family configuration supported by the pinned fork | Preserve the upstream device boundary; inspect selected SDK, firmware and assets. Rebuild and test the exact selected configuration before declaring a Brickwright-adopted board route. |
| Candidate 32-bit boards | RP2040, ESP32/ESP32-C3/ESP32-S3, micro:bit v2, selected STM32 including F103, PyBadge/ATSAMD51; ESP8266 after a capacity study | Separate memory/stack and peripheral budgets, board/runtime/SDK licenses, startup, console/graphics/device adapters and transport. Full-interpreter fit is unproven, especially on smaller RAM targets. Flashing an image requires its own reset/power-cycle execution check. |
| Constrained MCU profiles | Uno/Nano ATmega328P; STC89C52RC/other 8051 | Investigate compiled or compact-bytecode subsets. Do not promise the full C11 interpreter, dynamic runtime or graphical environment; admit only a measured fitting image and actual execution. |
| Retro profiles | CP/M 8080/Z80; DOS 8086/80186/80286; Eater 6502 and other separately named 6502 systems | New limited compiler/VM runtime and ABI/memory/I/O work, with licenses for every linked component and guest asset. Existing DOS Berkeley Logo is a different product and supplies no evidence for these new outputs. |

GPIO and robot support follows the named board and existing Brickwright device
contract; it is not implied by turtle graphics. STM32 and ESP32 are families,
not single interchangeable devices. No platform is selected merely because
another language already runs there.

## License and corpus boundaries

The inherited supplier tree contains material whose redistribution is not
covered by its MIT root license, including historical game sources and xkcd
material. The supplier's `docs/DungeonsOfDaggorath/PROVENANCE.md` records an
explicit unresolved distribution boundary. Its existing `dist.sh` takes the
whole `logo/` tree into a filesystem image; do not adopt that image as the
permissive portable distribution. CL00 selects an audited core-only package
and preserves the applicable MIT and littlefs BSD-3-Clause notices.

The owner's requirement for the normal runtime is permissive, non-NC and
non-copyleft. Review exact included files and their dependencies against the
project's allowlist, including MIT, BSD and Apache-2.0 where all applicable
terms are met. Preserve copyright, license and required notice/change records.
An MIT top-level file does not clear unrelated fonts, sample media, optional
libraries or an entire firmware/SDK distribution.

Separate the tools used to build or compare behavior from the linked/runtime
and redistributed payload. Existing optional GPL guest/reference paths retain
their independent policy and provenance; do not copy their code or assets into
the new runtime. No NC input is admitted by making it optional. Generated
output and user-program rights need their own component analysis.

The existing private `CrispStrobe/logo-corpus` is research material, not a
product dependency. Its inspected revision
`479c40b513697aa00b368ff83677b9fe846e05fc` records only three permissive inputs,
272 copyleft inputs and 2,011 unclear inputs. The collector also admits `.l`
files from other Lisp dialects. CL08 must filter by actual source language
and preserve exclusions before using corpus counts as coverage claims.
Do not publish or vendor the private corpus wholesale.

Begin with original tests and admitted supplier fixtures. The three MIT
samples in public `rtoal/ple` at
`eb6af6b549121c3fa39f570624f156548fe2a139` are candidates for separate review:
`logo/hello.lgo`, `logo/clockhands.lgo` and `logo/triple.lgo`; retain
[Ray Toal's MIT notice](https://github.com/rtoal/ple/blob/eb6af6b549121c3fa39f570624f156548fe2a139/LICENSE).
Their presence and license do not establish compatibility or a passing run.
Each accepted fixture needs an exact source hash, dialect and independently
specified expected result, plus an explicit skip/refusal for unsupported cases.

Academy materials follow the existing stricter
[curriculum policy](CURRICULUM-LICENSING.md): no NC, ND or copyleft content;
review text, code, diagrams, exercises, solutions and translations separately.
Use the common attribution/export machinery and original examples first.

## Evidence and incremental delivery

Merge the scoped plans before implementation, then save small reviewable
commits to the owning remote throughout the work. Every completed item links
its implementation, exact source/artifact identities, commands, observed
outputs, relevant failure controls and remaining limits. Update the scoped
status when a gate passes; do not rewrite historical receipts as current proof.

Native runtime work can advance in pico-logo while Brickwright's browser
adoption waits for its own package and consumer checks. A supplier test does
not qualify the rendered Code UI; a UI route does not establish physical
hardware support. Reconcile live PRs and ownership before overlapping work.
Do not change existing ACK/Cowgol/CrispBASIC compilers, shared IDE controls,
Berkeley guest paths or dependency pins as a side effect of this plan.
