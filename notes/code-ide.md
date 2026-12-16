# Shared Code IDE, profiles and qualification — notes

Detail for the `code-ide` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Work through docs/ROADMAP-2026-12-12-TESTING-FEEDBACK.md: ship integration (A1–A4), fix defects B1–B8, optional AVR binary64 route C1–C3, corpus differential D1–D3, sibling repos E, housekeeping F.
  *Done when:* every task in that roadmap meets its definition of done.
- Land Python/Skulpt provider PR #2636 and continue IDE-04–IDE-08 (debug workspace, inspection, source breakpoints, project files, runtime expansion) per docs/CODE-IDE-ROADMAP.md.
  *Done when:* #2636 merged (verify whether done) and each IDE stage meets its gate in docs/CODE-IDE-ROADMAP.md.
- Close source-debug gaps: configure hosted AVR/micro:bit/Calliope/RV32 compile endpoints; Cowgol native backends line info; KIM-1 BASIC debugger surface; ESP8266/ESP32 Xtensa line tables.
  *Done when:* each route is reachable by users in the hosted app with source stepping, per lanes/2026-12-06-source-debug-gaps.md.
- Add line-event debugging for JavaScript, Logo, the CrispBASIC WASM interpreter and Pascal-P5; integrate the compiled CrispBASIC debugger into other Code profiles (IDE-08).
  *Done when:* each listed runtime supports source pause/step/breakpoints in Code with a passing check.
- Qualify every advertised Code profile route (Run, green flag, Stop, output, second run, machine/language switch) per docs/LANGUAGE-DEVICE-MATRIX-PLAN.md, including rendered web/native WebView SQLite-in-app and the 386 FreeDOS SQLite worksheet.
  *Done when:* each profile's qualification record lists passing evidence or a named pending supplier/media item.
- Blocks conversion: BASIC GPIO/LCD read/generate, Circuit operation block mapping (GPIO, display, motor, then I²C/SPI), and per-direction conversion for ACK BASIC/Pascal, CrispLogo, Cowgol, JS, MicroPython, ASM, NQC.
  *Done when:* each enabled direction has an executable round-trip test and unsupported operations give preserving diagnostics; others stay hidden.
- ELKS DeSmet C: identify and reproduce exact source revision of publisher compiler tools; qualify standard library and persistence of guest-created outputs.
  *Done when:* binaries reproduced from identified source and a prepared image passes library and persistence checks.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Open work — [testing feedback and profile matrix, 2026-12-12](../docs/ROADMAP-2026-12-12-TESTING-FEEDBACK.md)

That roadmap carries the open tasks with definitions of done: the nine Controller
and Code defects from a testing session (A1–A4 ship the integration, B1–B8 the
defects, C1–C3 the optional AVR binary64 compiler route, D1–D3 the corpus
differential, E the sibling repositories, F housekeeping).

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Optional Clang compiler in Code

[Compiler walkthroughs](../docs/COMPILER-WORKFLOWS.md#compile-c-in-the-browser-with-clang)
cover the pinned CrispLLVM v0.4.0 package. The [LLVM roadmap](../docs/LLVM-WASM-ROADMAP.md)
defines the separate acceptance checks for browser compilers, board simulators,
language services and debugging. The [Eater W65C02](../docs/COMPILER-WORKFLOWS.md#run-c-on-the-eater-w65c02)
uses a separate LLVM-MOS 0.1.0 pack. The v0.4.0 release includes signature
help. [Hover and definition lookup](../docs/CODE-IDE.md#clang-symbol-navigation-on-development-builds)
require the development adapter 0.8.0 or a later compatible version.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Shared Code IDE across languages and targets — 2026-12-01

Implementation: [PR #1984](https://github.com/CrispStrobe/brickwright/pull/1984),
following the [merged coordination claim](../lanes/2026-12-01-code-ide.md).
The [Code IDE contract](../docs/CODE-IDE.md) describes the shared editor, execution
owners, target discovery and remaining qualification. SDLIDE is an interaction
reference; its BASIC-specific native debugger is not the common runtime.

The first slice adds Find/Replace/Go to line, cursor status, revision-bound
highlights and capability-gated Pause/Continue/Step/Stop/Inspect beside source.
Code and Debugger observe the same runner. The micro:bit generated-program
adapter keeps block and runtime-line steps distinct. Host console execution
retains its own cancellation owner; unrelated machines require explicit
attachment. Source editing, route changes, VM replacement and late asynchronous
replies cannot silently transfer control or stale inspection into another run.

The next work is scoped in the [Code IDE roadmap](../docs/CODE-IDE-ROADMAP.md)
(IDE-01–IDE-08), updated 9 December 2026. The first language-mode, Problems and
JavaScript console language-service slices are implemented in integration PR
#2609. The [Python/Skulpt provider](../lanes/2026-12-09-code-ide-python.md) is
implemented and locally qualified in stacked [PR #2636](https://github.com/CrispStrobe/brickwright/pull/2636),
respecting #2609's push freeze. Extend qualified
language/provider coverage and reuse the current
debugger and execution owners as the workspace and inspection APIs expand.
Existing LP2–LP4 board work, application WASM and LP5 device-WASM work
retain their separate runtime, ABI, memory and host qualification gates.

Shared source debugging (debug information bound to source and image digests,
statement/line units separate from into/over/out call policies, stop identity)
covers these routes as of 6 December 2026
([contract](../docs/CODE-IDE.md#source-level-debugging)):

| Machine | Languages | Line information |
| --- | --- | --- |
| STC / 8051 | C, CrispBASIC (STC89C52RC) | SDCC listing, `#line` lowering |
| micro:bit simulator | MicroPython (typed or from Blocks) | interpreter line hooks |
| In-app EM22 / EM44 | ACK C, Pascal, Modula-2, BASIC, Fortran, Occam; Cowgol; CrispBASIC | em_int line stops (`ack -NL`, `cowfe -g`) |
| Calliope mini 1.x, micro:bit V2 | CrispBASIC | GCC DWARF, Cortex-M machine |
| AVR Nano, Mega 2560, ATmega168P | CrispBASIC | avr-gcc DWARF |
| RV32 console | C, CrispBASIC | GCC DWARF (stc-compiler `riscv32-gcc` with `lines`) |
| Pico (rp2040js) | C | GCC DWARF (stc-compiler `rp2040` with `lines`), exception-aware M0+ machine |
| Code console | Python (Skulpt) | per-statement debug hook, live pause |
| Z80 bench | C | SDCC `.cdb` line rows (stc-compiler `z80` with `lines`) |
| Eater 6502 (virtual or wired) | C | cc65 debug file (`eater6502` with `lines`): `line type=1` rows over segment spans |
| ACK CP/M on the Z80 machine, ACK DOS on the 8086 | C, Pascal, Modula-2 (and other ACK languages) | `-NL` line stores to `hol0`, read from the image itself; the DOS map relocated to the load segment |
| CP/M library program (sieve) | C | `z80-cpm` with `lines`: `.cdb` rows at absolute TPA addresses |
| ZX Spectrum 48K / 128K | C, CrispBASIC | the same rows (BASIC through `#line`), bound to the boot ROM page through `runMachineConfig` |
| CP1 | its own two-level step model | — |

Remaining gaps, in the order they will be taken
([survey](../lanes/2026-12-06-source-debug-gaps.md)):

1. **Hosted endpoints.** The bw-board pin includes #851 and #852 (Resume
   from a breakpoint on RISC-V, ESP8266 and Z80) since `df2b2d7`.
   stc-compiler #34 (line tables for RV32, ARM, Z80/CP/M and cc65) is merged
   and deployed (2026-12-07). The AVR, micro:bit, Calliope and RV32 compile
   endpoints are not configured in the hosted app, so those routes are
   qualified in CI but not yet reachable by users.
2. **6502, rest**: Eater C is built (cc65 `-g`/`ld65 --dbgfile`, stc-compiler
   #34; Resume and Step from a breakpoint via bw-board #853, in the pin). The wired Eater
   board carries the same map. Remaining: Cowgol native backends (they drop
   `LINE`; ACK's `hol0` reader is the model) and KIM-1 BASIC,
   which also needs a debugger surface instead of its standalone terminal.
3. **Other host-run languages** on the line-event core: JavaScript (statement
   instrumentation with replay), Logo (`#line` from logoc gives the EM route),
   the CrispBASIC WASM interpreter (a host line import), Pascal-P5.
4. **ESP8266 / ESP32 BASIC firmware:** the debug target exists; an Xtensa
   toolchain for line tables does not.

Current CrispBASIC BBCSDL interpreter capabilities do not supply authored-source
pause, step, breakpoints, frames or variables. The distinct
[compiled debugger](../packages/crisp-basic/docs/debug-protocol.md)
has reached the Electron profile on both Wasm targets. Integrating it into
other Code profiles remains a separate IDE-08 task. The first IDE slice does not close those supplier/consumer gates or
any unmeasured hardware/mobile qualification.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Code profile and example execution qualification

The [language and device qualification plan](../docs/LANGUAGE-DEVICE-MATRIX-PLAN.md)
tracks the remaining example and launch journeys. The Code Profile registry
supplies the matrix, picker scope, and run-profile identity. For each
advertised run path, verify an authored example on its intended engine
using both Code Run and the green flag, then verify Stop and a machine or
language switch. Check measurable output through the normal Controller,
Circuit Designer, stage, or Debugger view. Admit examples for a new
machine only after the compiler, runner, display or I/O, and source
selection have passed together. Track pending supplier pins and unavailable
media in the corresponding profile's qualification record.

### Blocks conversion

- Extend the qualified BASIC reader and generator with named GPIO and LCD operations, including text and cursor positions. Preserve the circuit's pin map, Run in Circuit runtime, timing, and error behavior through both directions before exposing either conversion in the menu.
- Define which Circuit operations have an equivalent block representation. Start with digital GPIO and the existing display and motor examples. Admit I²C and SPI after the block runner can preserve transaction boundaries, pin ownership and Stop. Verify LCD text, visible LED changes, bus frames, and idle pins on replay.
- For ACK BASIC, ACK Pascal, CrispLogo, and Cowgol, qualify source-to-blocks and blocks-to-source independently. Preserve the existing standalone conversion routes where supported. Keep actions hidden for a runtime that cannot produce an equivalent program.
- Use the same rule for owned asynchronous JavaScript, MicroPython, ASM, and NQC. Enable each direction individually after an executable conversion test. Cover unsupported operations with diagnostics that preserve the authored text and existing blocks.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Shared Code IDE — 2026-12-01

Updated 9 December 2026: the [Code IDE roadmap](../docs/CODE-IDE-ROADMAP.md) owns
eight scoped tasks: language correctness, Problems, completion/navigation, the
debug workspace, inspection, source breakpoints, project files and runtime
expansion. Start with IDE-01 over the existing CodeMirror 6 editor.

The [Code IDE contract](../docs/CODE-IDE.md) records execution ownership, current
source debugging and route-specific qualification. Preserve the existing
language/machine and compiler catalogs; editor support and debugger
capabilities remain separate from compilation and execution. Historical
foundation evidence remains in the [original claim](../lanes/2026-12-01-code-ide.md).

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Code profiles and SQL learning — 2026-12-01

- Give every editable language a discoverable Code profile. For every advertised
  route, record what Run, the green flag, Stop, output, and a second run actually
  do. Qualify the no-machine profile when an in-app runtime exists. Keep compile,
  export, emulation, and physical-device claims distinct. NQC uses the virtual
  LEGO RCX in Robot Lab and retains its separate hardware deployment.
- Keep the 386 FreeDOS SQLite worksheet and database-import lesson. Select it
  directly in the SQL profile. Repeat runs submit to the existing SQLite prompt
  so interactive changes survive. Exercise cold launch, repeated runs, and
  opening the exported database.
- Add **SQLite in app** as the default SQL profile. The pinned sql.js 1.17.0
  browser glue and WASM measure 750,424 bytes uncompressed. The worker starts
  on Run or Open database. Each completed worksheet saves a rollback-format
  database in session memory, and Stop, a timeout, or any error leaves the
  previous completed database available. Export and reopen databases up to
  512 KiB. Temporary tables and other connection-local settings last for one
  worksheet. The CLI proof runs the exported database in FreeDOS, updates it,
  and checks that in-app SQLite reopens the DOS export with integrity intact.
  Rendered web and native WebView qualification remains open.
- Revisit PGlite for PostgreSQL exercises and DuckDB-Wasm for analytics when
  those lessons require their dialects and storage. Measure their optional
  assets first. Add native engines and standalone SQL parsers only for a
  specific workload that needs them.
