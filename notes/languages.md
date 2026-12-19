# Languages across Simulator and silicon, ACK, ELKS — notes

Detail for the `languages` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- ACK: add explicit language and DOS/CP/M ABI selection for C, Pascal and BASIC in the existing Pascal service and record real compile/run receipts (docs/ACK-LANGUAGE-PLAN.md).
  *Done when:* each offered ACK language/ABI pair has a real compile/run receipt in docs/ACK-LANGUAGE-PLAN.md. Selection done; receipts open (see the verification below).
- LP0: reconcile the language/device matrix with actual callers, pins and firmware/transport paths and generate the visible matrix from capability data.
  *Done when:* matrix is generated from the capability registry, separating host, language simulation, firmware simulation, compile and silicon capabilities with declared vs measured support.
- LP1 follow-up: complete compiler-component, linked-runtime and generated-output license evidence and hosted browser update/mutation qualification for optional toolchain packages.
  *Done when:* license evidence recorded per component and hosted browser qualification of SDCC managed install passes; prohibited payloads verified absent from bundles and pre-cache.
- LP2: qualify explicit MicroPython and CPython/Pyodide modes through R3/R4 for Pico and micro:bit first, plus physical Pico deploy source selection.
  *Done when:* Pico Python passes the acceptance program (changing input, PWM/motor, output, save/reopen, Stop/restart) with independent Simulator and physical results.
- LP3: finish one Pico C route compile → firmware simulation → physical deploy with flash-resident startup/boot2, then micro:bit and selected SAMD.
  *Done when:* Pico C passes the acceptance program plus power-cycle boot from flash on hardware, with artifact identities recorded.
- LP4/LP5: evaluate Kaluma JavaScript on the Pico simulator (RAM/flash, subset, device API); evaluate portable WASM only when a workload justifies it.
  *Done when:* Kaluma measurement report and Pico acceptance program results recorded separately for Simulator and silicon; LP5 decision recorded when a workload exists.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## ACK: ANSI C, Pascal and BASIC — 2026-11-29

The [coordinated ACK plan](../docs/ACK-LANGUAGE-PLAN.md) records current C,
Pascal and BASIC routes, the existing compiler integration, and per-platform
qualification. Start with the existing Pascal service and the owner’s
[CrispStrobe/ack fork](https://github.com/CrispStrobe/ack): explicit language
and DOS/CP/M ABI selection, then real compile/run receipts. Keep CrispBASIC
and established MCU compilers; no new repositories. Hosted/UI readiness and
future WASM, DPMI and 68000 work retain separate acceptance gates.


The [workbench owner roadmap](../docs/WORKBENCH-OWNER-ROADMAP.md) tracks the machine, circuit, desktop, and editor requests and their verification.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Language execution across Simulator and silicon — 2026-11-28

The owner-requested extension covers Python, JavaScript and C across the Code
tab, Simulator and physical boards. Extend the existing
[language/device matrix](../docs/LANGUAGE-DEVICE-MATRIX-PLAN.md) and
[code runtime plan](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md); preserve the
R0–R4, G0–G4 and J0–J6 tracks and the existing capability registry.

### Current source audit

Baseline: main `b474327531ab9133f27c69fce9c6bd776bce2b50`. These are implemented
routes and their limits, not a new hardware qualification. The host application
has browser and Tauri Windows/macOS/Linux/Android/iOS targets; host packaging
does not establish which languages run on each simulated or physical machine.

| Area | Existing route | Qualification boundary / next gap |
| --- | --- | --- |
| Host Code tab | Blocks/pseudocode, Skulpt Python and browser/WebView JavaScript; owned console workers and task handling | Skulpt is not CPython. Source/target persistence and conversion repairs have an existing integration owner; console execution is not the shared circuit/device bridge |
| Pico / RP2040 | Actual MicroPython firmware in the CPU simulator; Python deployment by serial or `main.py` download; hosted C and a UF2 wrapper | Simulator install/reset already exists. Main's edited-source caller needs the already-claimed repair in PR #1855; physical deploy source selection is a separate gap. The SRAM-origin C wrapper does not prove flash-resident power-cycle boot |
| micro:bit / Calliope and MakeCode targets | MicroPython paths and offline PXT/native compilation, including supported EV3, Circuit Playground Express and Arcade profiles | PXT needs the exact matching base firmware; missing bases are explicit refusals. Qualify each target/artifact/transport combination rather than treating PXT compilation as universal hardware support |
| AVR / Arduino and STC / 8051 | Existing C/C++ and assembly toolchains, CPU simulation and target-specific deployment; optional local SDCC WASM already exists | Python/JS lowering covers declared subsets, not arbitrary interpreter semantics. Compiler location, ABI/runtime and available transport remain per-target facts |
| RISC-V, ESP8266 and retro machines | RV32 C (local shecc subset / hosted full compiler), SDK-free ESP8266 C simulation, and existing assembly/BASIC/Forth/Tcl/Lisp and other target-language routes | A working emulator/compiler does not establish a silicon transport. Preserve useful retro routes without promising full Python/JS interpreters on tiny targets |
| LEGO and specialized labs | Target-specific NQC/NXC, MicroPython/virtual-hub paths, native firmware profiles and specialized machine languages; Verilog is a separate lab | Virtual source execution, real firmware emulation and physical hub deployment have distinct limits and acceptance evidence |

The matrix and older boot notes contain historical states. Reconcile actual
callers and current pins before changing a capability: Pico reset and several
PXT/native paths are already implemented. The existing
[Code/Pico ownership claim](../lanes/2026-11-27-code-document-pico-ownership.md)
and [integration PR #1855](https://github.com/CrispStrobe/brickwright/pull/1855)
remain with their owners; their unmerged candidate is not main acceptance.

### Delivery sequence

Every route must name its language/dialect, runtime, board/CPU, artifact,
compiler location, transport and evidence. Distinguish host execution,
language-level simulation, instruction-level firmware simulation, compilation,
and physical deployment. Keep native execution and lowering separate; arbitrary
Python or JavaScript must not silently become another program through blocks/C.

Source correctness and execution ownership remain the first runtime priorities:
complete R1/R2 and J1 through their existing claims, including exact-or-refused
conversion, authored source/target persistence, input, Stop and restart.
LP0/LP1 can establish route and package data independently; runtime adapters
then use the existing R3/R4 and J2 service/bridge boundaries.

1. **LP0 — current route inventory:** reconcile the matrix with actual callers,
   pinned dependencies and firmware/transport paths. Preserve evidence levels
   and generate the visible matrix from the same capability data.
2. **LP1 — runtime and toolchain packages:** record exact artifact identities,
   component licenses, source/build recipes, runtime/output exceptions,
   distribution class and emulator eligibility. Extend the existing SDCC
   download manager and build-output policy. Start with a shared package
   inventory and known-payload exclusion checks; hash-verified installation,
   cache migration and additional compilers are subsequent acceptance slices.
3. **LP2 — Python:** qualify explicit CPython/Pyodide and MicroPython modes
   without silently changing dialect. Prioritize Pico and micro:bit, then
   selected SAMD/CircuitPython and board-specific SPIKE/other 32-bit profiles.
   Use a versioned device API and clock, and qualify Simulator and physical
   execution independently. Bytecode compilation is not native machine code.
4. **LP3 — C:** finish one compile → firmware simulation → physical deployment
   route, including target ABI, linker/startup/runtime and peripheral support.
   Pico is the reference: persistent flash-resident startup/boot2 and power-cycle
   evidence, followed by micro:bit and selected SAMD cells. Expand AVR,
   STC/8051 and RISC-V cell by cell; retain the retro toolchains. Optional GCC,
   Clang/LLVM and SDCC packages compile native MCU code even when the compiler
   itself runs as browser WASM.
5. **LP4 — JavaScript on silicon:** retain browser/WebView JavaScript for host
   execution and evaluate Kaluma on the existing Pico/RP2040 simulator first.
   Measure its language subset, device API and RAM/flash footprint before
   promising other boards. QuickJS/MQuickJS are later candidates for a concrete
   target need; a bytecode-producing tool does not imply standalone native code.
6. **LP5 — portable WASM:** evaluate WAMR or another compatible device runtime
   only for a demonstrated workload and suitable 32-bit target. Browser WASM
   needs supported imports, a memory budget and an on-device interpreter/AOT
   runtime; it is not directly flashable firmware.

For each admitted Pico Python/JS/C route, the acceptance program must read a
changing input, control PWM or a motor, print output, survive project save/reopen,
and stop/restart correctly. Record source/artifact identities and independent
Simulator/physical results; C additionally proves power-cycle startup. Use the
same admitted source and API semantics where the route promises parity.

### Distribution boundary

Code and firmware vendored into BW must remain **non-NC and non-GPL**.
Separately distributed GPL WASM tools may be downloaded explicitly by the user,
with license/source disclosure, verified artifacts, cancellable installation,
offline reuse and removal. They must not enter the shipped bundle or initial
pre-cache. This supersedes the older matrix plan's hosted-only GPL wording.
WASM, Workers and separate origins do not by themselves settle whether
components form separate works.

Check compiler executables, linked runtimes/SDKs/firmware, and user programs
separately; compiler licensing alone does not determine output licensing.
The optional-GPL allowance does not approve NC dependencies. Existing
component-specific LGPL treatment, including the two 386 BIOS images, grants
no blanket approval to new LGPL packages such as pygame-ce. Prefer permissive
new engines and review their complete dependency/firmware graphs.

Preserve exact-artifact vendor-chip and emulator eligibility checks: firmware
allowed on physical silicon can still be unsuitable for Simulator. An MIT core
does not qualify all bundled wireless libraries or a complete firmware image.

LP1a implementation: the [claimed first slice](../lanes/2026-11-28-lp1-toolchain-inventory.md)
now shares the existing SDCC origin, cache identity and nine members between the
loader and a selected-package inventory. The output guard rejects its directory
and eight distinctive JS/WASM filenames, while retaining the existing boot-media
and sparse-code checks. Forty-six focused source controls pass; this is not a
complete dependency/license audit or a new compiler/runtime adoption.

LP1b implementation: the [verified-installation/cache slice](../lanes/2026-11-28-lp1-verified-installation-cache.md)
pins all nine SDCC members to immutable supplier bytes. Managed downloads,
cached reuse, offline installed-state inspection and browser blob resolution
check SHA-256 and byte length; corrupt entries are repaired individually, and
missing members cannot bypass verification through an origin URL. Service-worker
activation retains the exact optional cache without prefetching or creating it.
Forty-nine focused controls pass, including same-length corruption for every
member and actual worker activation. A live-origin check accepted all nine
members (6,737,737 bytes) and resolved them offline through verified snapshots.
Independent review closed a final-write cancellation gap with a regression test.

LP1 follow-up: complete compiler-component, linked-runtime and generated-output
license evidence. Full browser update/mutation qualification remains hosted:
the local browser executable is unavailable. Explicit development mode and
direct Node staged-toolchain harnesses are outside this managed-installation
guarantee. Applicable hosted gates and upstream identity still control landing;
the inherited integration failures are not waived by these focused results.

Status: **plan recorded; incremental implementation and per-target qualification
follow in claimed slices**. Existing runtime candidates and unrelated blockers
retain their recorded status. LP1's SDCC-backed inventory, known-payload boundary
and verified managed installation do not add an interpreter or accept a new
compiler payload, and do not complete LP1's separate license qualification.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## ACK retro-language integration — 2026-11-29

The [coordinated ACK plan](../docs/ACK-LANGUAGE-PLAN.md) records current C,
Pascal and BASIC routes, the existing compiler integration, and per-platform
qualification. Start with the existing Pascal service and the owner’s
[CrispStrobe/ack fork](https://github.com/CrispStrobe/ack): explicit language
and DOS/CP/M ABI selection, then real compile/run receipts. Keep CrispBASIC
and established MCU compilers; no new repositories. Hosted/UI readiness and
future WASM, DPMI and 68000 work retain separate acceptance gates.


The [workbench owner roadmap](../docs/WORKBENCH-OWNER-ROADMAP.md) tracks the machine, circuit, desktop, and editor requests and their verification.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## ELKS C workbench

- DeSmet C uses the Media Lab work floppy in Machines → 8086. Edit the
  sample in Code and run it inside ELKS with output in Controller. Reopen
  a Controller export in the same Machines entry to recover its edited source.
- Identify the exact source revision for the publisher compiler tools and
  reproduce their binaries before offering a downloadable prepared image.
  Qualify the standard library and persistence of guest-created build outputs.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Languages across Simulator and silicon — 2026-11-28

See the [current audit and execution sequence](languages.md#language-execution-across-simulator-and-silicon--2026-11-28),
[existing capability matrix](../docs/LANGUAGE-DEVICE-MATRIX-PLAN.md) and
[code-runtime acceptance criteria](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md).
This track extends current routes without declaring every language available
on every machine. Existing R1/R2/J1 source and worker work, including PR #1855's
Pico simulator fix, stays with its current owners. New execution adapters depend
on its qualification.

| Phase | Work | Required evidence |
| --- | --- | --- |
| LP0 | Reconcile current language/runtime/target routes using the existing capability registry | Actual callers, pins and artifacts; separate host, language simulation, firmware simulation, compile and silicon capabilities; declared versus measured support visible |
| LP1 | Generalize optional runtime/toolchain packages and distribution checks from SDCC | Exact versions/hashes, component licenses, source/build recipes and output exceptions; explicit download/cache/remove; prohibited payload absent from web/native bundles and pre-cache |
| LP2 | Qualify explicit MicroPython and CPython modes through R3/R4 | Exact authored source or explicit refusal, shared clock/device API, Pico and micro:bit first; selected SAMD/CircuitPython and SPIKE profiles later; Simulator and board results recorded independently |
| LP3 | Complete compiled-C routes and expand board cells | Target/ABI/startup/linker/runtime profile; Pico flash-resident power-cycle boot first, then micro:bit/selected SAMD; exact artifacts run on declared emulators and reach hardware through actual transports |
| LP4 | Qualify one JavaScript-on-silicon runtime through J2 and the common bridge | Kaluma on Pico first; measured RAM/flash and language subset; input/PWM/output and Stop/reset lifecycle; separate Simulator/silicon evidence, no browser-engine compatibility inference |
| LP5 | Evaluate portable WASM when a workload justifies it | Compatible device interpreter/AOT runtime, imported API and memory budget, full license inventory and independently qualified execution; no universal MCU claim |

LP1 starts with a shared SDCC package inventory driving download membership
and the known-payload build guard. Track SDCC install verification and
cache migration separately. The optional Clang pack already verifies its
manifest and members for the ATmega328P and STM32F103 simulator routes.
AVR/ARM GCC packages remain separate work.
A compiler running as WASM may emit native AVR/ARM/8051 firmware; the chip does
not need a WASM runtime for that path.

New vendored components must be **non-NC and non-GPL**. Optional user-downloaded
GPL WASM tools are permitted with their own distribution obligations; this
supersedes the older matrix plan's hosted-only GPL sentence. Keep compiler,
linked runtime/firmware and program/asset licenses separate. Preserve explicit
LGPL exceptions and the exact-artifact gate for vendor-chip-restricted or
unaudited firmware; the optional allowance does not authorize NC payloads.

Reuse the existing MicroPython/Skulpt/Pyodide evaluation and JS host track.
MicroPython bytecode, native machine code, C compiled to WASM, firmware on an
emulated CPU and source lowered through blocks are different results and must
be labeled accordingly. Keep the advanced retro-language routes; widen board
coverage after current source semantics and modern reference routes are dependable.

LP1a implementation checkpoint: shared SDCC package metadata now drives the
existing downloader identities and the known-payload output guard; 46 focused
source controls pass. Main landing uses the applicable automatic PR checks.
[The claim](../lanes/2026-11-28-lp1-toolchain-inventory.md) preserves exact scope
and evidence.

LP1b implementation checkpoint: all nine optional SDCC members now carry
SHA-256/byte-length evidence from immutable supplier revision
`64ea6915733cf6d6563dfe9424c8cc71b4731e06`. Managed download, cached reuse,
offline inspection and browser import resolution verify the accepted bytes;
service-worker activation retains the exact optional cache without prefetch.
Forty-nine focused controls pass, independently reviewed, and a live-origin
probe verified all 6,737,737 bytes and offline blob resolution. The
[LP1b claim](../lanes/2026-11-28-lp1-verified-installation-cache.md) records the
scope and remaining hosted browser qualification. Complete compiler-component,
linked-runtime and generated-output license evidence remains open; LP1 as a
whole is not complete, and inherited hosted integration failures still block
main landing.

Status: **planned; claim and land bounded slices in LP0/LP1 → LP2/LP3 →
LP4 → LP5 order**, with R1/R2/J1 as dependencies for new execution behavior.
No pending runtime, silicon, installed-application or license qualification is
closed by this plan.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- Explicit language and platform/ABI selection landed in #1871 (`d90aa6ae`); see
  services/pascal-ack-compiler/README.md (`language`, `platform`: `msdos86`, `cpm`, `z80bench`).
- Receipts: docs/ACK-LANGUAGE-PLAN.md's only run matrix (2026-11-29) passes 6 of 8 on the
  candidate compiler. Pascal/DOS86 fails with exit 103 and ACK BASIC/CP/M with `TRAP!`. The DOS
  handle fix merged in cw-board #792 (`87a240db`), but no rerun receipt is recorded, and
  `z80bench` and Modula-2 have no service receipt. Kept open in PLAN.md as the receipt task.
