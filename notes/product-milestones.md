# Product milestones 1 and 3 to 11, release sequence — notes

Detail for the `product-milestones` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Replace the generated `flasher.js` copy with a dedicated SHA-pinned flasher ESM package (DOM-free protocol/transport, per-protocol entry points); migrate stc-compiler's browser first, then Lite (ROADMAP §3.6).
  *Done when:* both consumers import the package with unchanged flash sequences, offline, and Lite has deleted `sync-flasher.mjs`, both generated mirrors, the `stc-compiler-flasher` pin and its copy-provenance checks.
- Take the 68000 serial SBC (bw-board #818, `66ca0fd8a217`) from bench to the PLAN acceptance bar: MC6850 byte-lane machine, neutral debug target, then a Moira WASM runtime spike measured in CI.
  *Done when:* every listed 68000 acceptance bullet (vector-tested core with mutations, 24-bit byte-lane ROM boot, neutral D0–D7/A0–A7/SR debug target, instruction-level scheduler, local reproducible ROM path) passes.
- Owner decides whether to seek licence/maintainer permission for `SingleStepTests/680x0` vectors (no repository licence; hard provenance stop on vendoring/caching/downloading).
  *Done when:* decision and any obtained permission recorded in notes; until then only a loader against synthetic fixtures exists.
- Reconcile the three historical-priority tracks (bwcx circuit package refresh, FPGA unknown-state/RAM canvas consolidation, Tang Nano read-only USB identification) against `LANES.md`.
  *Done when:* each track is recorded in HISTORY.md as done or has a live LANES.md owner and next step. Done.
- Finish Milestone 3 (product identity): first-screen one-sentence story showing all three outcomes, website/README/About copy, App Store screenshots with captions for circuits, code/blocks, debugging and LEGO.
  *Done when:* every Milestone 3 acceptance criterion is checked off, including no active fork claim and equal EN/DE review of core strings.
- Finish Milestone 4 (representation switching): selection/cursor correspondence for the common subset and a Blocks/Code/Python/JS round-trip corpus (see docs/CODE-RUNTIME-AND-GAME-EXPORT.md §2).
  *Done when:* all four Milestone 4 acceptance criteria pass in CI, including the round-trip corpus over starters, devices, control flow, procedures, events, pins and part bindings.
- Scope Milestone 5 (one run and debug model) into tasks, as the next item in the 0.2.x release band after Milestone 4.
  *Done when:* Milestone 5 has a task list in notes/product-milestones.md with checkable acceptance per task.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Historical priorities — reconciled 2026-09-19

This historical shortlist started from `main` at `1a48f9212`; it is not the
current execution order or ownership table. Completed and rejected work is
recorded in `HISTORY.md`; `LANES.md` is the live ownership authority. In
particular, the former 14-file `bw-board` convergence priority is complete by a
change of architecture: `bw-board` and `bw-circuit-ui` are direct npm
dependencies pinned to exact Git SHAs. They have no tracked Lite source trees to
converge. `sb3-creator` is the sole remaining vendored tree, with its mapped
rewrite and dual-tracked mirrors still judged at its exact pin. The measured
copy-era fork counts remain historical evidence in `HISTORY.md` and
`docs/VENDORING-REGIME.md`, not current work.

Adopt upstream changes in purposeful batches. A pin is a frozen candidate that
Lite has reviewed, not a subscription to every upstream commit. The lane owner
reads the full range, advances the existing authority to one full SHA, regenerates
every pin-derived artefact, and qualifies that exact identity. Do not open a
second package-adoption lane or chase a moving upstream head while a candidate is
under review; see `docs/UPSTREAM-WIP.md`.

| Order | Bounded track | Ownership and acceptance boundary |
|---|---|---|
| 1 | Complete the consolidated circuit package refresh | **Owned by bwcx in `LANES.md`.** It carries the already-selected `bw-circuit-ui` and `bw-board` ranges through package pins/specs/locks, derived evidence, the 80286 capability/census and lesson/corpus consequences, and one hosted Build on a frozen final head. Other lanes must not duplicate that adoption or edit either package boundary. |
| 2 | Consolidate the active FPGA development without widening its delivery claim | **Unknown-state correctness and RAM canvas integration are separately owned in `LANES.md`.** Preserve the compiled HDL surface, tested hosted/local synthesis paths, hierarchy ports, localization, and the current schematic renderer while that lane reconciles the open work and the package refresh crosses beneath it. The deployable build now includes the lazily loaded FPGA code, with the tab default-off until a user enables **Settings ▸ Workspace ▸ FPGA lab**; an off build can still omit the surface. Re-test the integrated surface on the eventual package candidate rather than replacing its implementation or starting another pin move. |
| 3 | Advance the next real-hardware FPGA boundary only from measured facts | The Tang Nano board part and `gate-level` semantics are already present through Lite's shipped package pins; the package refresh adopts later work without establishing that foundation. The read-only USB-identification step is separately owned in `LANES.md`: it can classify descriptors from a granted device, but descriptors alone cannot establish which bridge or board revision is physically present. A flashing lane requires descriptor capture from the real board, independent board-revision evidence, and hardware transport proof. Keep service availability, feature-default policy, and a release claim separate from a successful synthesis/download demonstration. |

The package architecture does not weaken upstream-first ownership. Reusable
engine, renderer, importer, and generator changes land in their owning upstream
first and arrive in Lite through the exact package SHA. Application preferences,
feature gating, and packaging adaptations remain Lite-owned. The flasher is a
separate path-scoped generated artifact: its exact `stc-compiler-flasher` pin
governs only `docs/flash.js` and the two derived mirrors, not the compiler
repository as a whole.

The active-low eligibility decision is closed upstream at `c593574`.
`06-active-low-high`, `32-source-vs-sink`, and `46-port-overcurrent` now stay on
their STC12 architecture instead of advertising targets without the sinking
asymmetry they teach. The separate `56-logical-on-pin-level` lesson carries the
portable cross-family comparison with eleven device benches.

Do not revive P18–P20 without new attribution evidence. Their fixed 76,800-byte
stop gate and rejected measurements remain in `HISTORY.md`. Keep full Technic
simulation, wholesale cycle-core replacement, broad language expansion, and
framework migration in their longer-term plans.

### Flasher delivery simplification (planned, unclaimed)

Replace the generated `flasher.js` copy with a proper build-time ESM dependency.
The current exact-SHA sync and provenance gates are safe, but they compensate for
the fact that `stc-compiler` exposes its reusable browser flasher only as
`docs/flash.js`, not through an installable package API. Do not replace that with
a runtime GitHub/CDN import: flashing must remain available offline and builds
must remain reproducible.

The preferred end state is a small dedicated flasher package rather than making
consumers install the compiler/service repository. Extract the DOM-independent
protocol and transport code, expose protocol-specific entry points so the GUI
bundles only what it uses, and pin the package by full Git SHA through the normal
package/lockfile authority. Migrate and test the upstream browser first, then
Lite. Only after both consumers use the package and preserve the existing flash
sequences may Lite delete `sync-flasher.mjs`, the two generated mirrors, the
path-scoped `stc-compiler-flasher` pin, and their copy-provenance checks. The
detailed phases and acceptance gates are in `ROADMAP.md` §3.6.

### Future machine breadth — Motorola 68000 SBC (planned, unclaimed)

The next retro CPU family, when Milestone 0 and the current vendor-convergence
sequence release capacity, should be a **plain MC68000 serial SBC**. The first
product boundary is deliberately smaller than an Amiga, Macintosh, or Mega
Drive: a 68000 CPU, ROM, RAM, a memory-mapped MC6850 console, and optionally the
existing latch/buffer parts for LEDs and switches. That is enough to teach the
architecture and exercise the machine/debugger contracts without pretending
that a famous computer's custom chipset has been emulated.

[bw-board #818](https://github.com/CrispStrobe/bw-board/pull/818) adds a
minimal Musashi 68000 machine at `66ca0fd8a217c2499059b3cc9de525199f8c5f01`.
It has 64 KiB of ROM at address zero, 1 MiB of RAM at `0x100000`, and
serial status and data registers at `0xf00000` and `0xf00002`. A ROM probe
using Brickwright's packaged Musashi Wasm verified reset vectors and UART
output across two resets. Brickwright's 68000 serial bench is available
from the machine picker and Manage machines. The bundled serial echo demo
and user-provided raw ROMs run in a worker. Controller supplies the UART
terminal, reset, and return to the existing Code draft. The live browser
gate checks both ROM sources, input, reset, invalid media and Stop.
MC6850 wiring and the generic debugger remain further milestones.

The outcome is accepted only when all of these are true:

- the 68000 core is independently vector-tested across every implemented opcode
  family, exception entry/return, interrupt level, privilege transition,
  big-endian byte/word/long access, and odd-address fault; mutations prove the
  gates can fail;
- a composable 24-bit-address machine preserves byte-lane selection for 8-bit
  peripherals and boots a reviewable ROM through the real reset vectors;
- the neutral debug target exposes D0–D7, A0–A7, PC, SR, USP/SSP, memory,
  breakpoints, run/step, capabilities, and checkpoint refusal/support without a
  68000 special case in the shared UI;
- the default scheduler remains instruction-level and wall-budgeted. Exact
  bus-cycle execution is a later opt-in machine mode, never a relabelled
  instruction step;
- the first assembly/ROM path is local and reproducible. A C compiler may later
  be a separately downloaded, content-pinned and cached WASM toolchain—like the
  SDCC delivery shape—so it adds nothing to initial payload and never silently
  falls back after a local failure.

Commercial-system targets are separate future projects with their own complete
producer/consumer boundaries: video, audio, DMA, storage, controllers and ROM
provenance. The CPU/SBC milestone must not claim any of them.

Four concrete upstreams now narrow that plan. The MIT-licensed
[`dirkwhoffmann/Moira`](https://github.com/dirkwhoffmann/Moira) core is the
preferred **runtime spike**, because it already separates the CPU from its host,
supports WebAssembly, exposes precise 68000 memory-access timing, address errors
and disassembly, and does not require importing an Amiga machine. It is not yet
the selected production core: GitHub CI must first build only the core as a
full-SHA/content-hash-pinned downloadable WASM, measure compressed bytes, cold
load, memory, throughput and callback overhead, and prove the neutral target and
checkpoint ABI. The large tester/application tree is outside that licence and
delivery decision.

[`SingleStepTests/680x0`](https://github.com/SingleStepTests/680x0), the split
successor to the archived ProcessorTests monorepo, is the preferred independent
instruction-state and bus-activity oracle. It currently has no repository
licence file, however, so its absence is a hard provenance stop: do not vendor,
cache, redistribute or silently download the vectors until an explicit licence
or maintainer permission covers that use. A pinned loader may be developed
against synthetic fixtures meanwhile. The BSD-3-Clause
[`74hc595/68k-nano`](https://github.com/74hc595/68k-nano) schematic, memory map,
ROM, serial programs and debugger are a strong real-machine reference after the
minimal MC6850 machine boots; first prove only reset and NS16C550 serial output,
then treat CompactFlash, RTC, FAT16 and its intentional decode aliases as named
follow-ons. [`AmiBlitz3`](https://github.com/AmiBlitz/AmiBlitz3) is not an SBC
compiler candidate: its IDE requires AmigaOS and a 68020, its output and runtime
are Amiga-oriented, and bundled components carry separate licences. Reconsider
it only inside a later, dependency-complete Amiga compatibility project.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## How this plan is executed

Work proceeds in the numbered order below. A milestone is complete only when its
acceptance criteria and proportional automated checks pass. Every milestone should
leave the app releasable; large features use an internal flag until their complete
path is usable. Existing user work and local settings must remain readable.

The primary success measure is time to a meaningful result, not feature count:

- A new user can run or interact with something useful in under three minutes.
- Switching representation never silently changes the meaning of a project.
- Simulation and connected hardware explain their current state and failures.
- A project can be saved, reopened, shared, and recovered with no missing pieces.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 1 — First useful result

Status: **complete (2026-08-21)**

Create a first-run chooser with three outcome-oriented starter journeys:

1. **Build a circuit** opens a safe circuit-only battery and LED example.
2. **Program a board** opens the Blink program and its matching simulated board.
3. **Control LEGO** opens a LEGO hub project and explains that real hardware is
   optional until the connect step.

Scope:

- Show the chooser once on first use, after the editor is ready.
- Make it dismissible without blocking normal editing.
- Add “Getting started…” to Settings so it is never a one-shot surface.
- Reuse the canonical examples index and existing example loading pipeline.
- Localize the experience in English and German.
- Preserve the existing confirmation before a starter replaces project content.
- Record only local, anonymous journey events unless telemetry is explicitly on.

Acceptance criteria:

- Each card names the outcome, required hardware, and expected time.
- Choosing a journey selects the Circuit tab and loads the matching shipped entry.
- Missing index entries or files produce an actionable visible error.
- Dismissal survives reload; reopening from Settings always works.
- Keyboard focus is trapped sensibly in the dialog, Escape closes it, and all
  controls have accessible names.
- The starter IDs are validated against `examples/index.json` in CI/tests.

Non-goals: a multi-page tutorial engine, accounts, cloud progress, or mandatory
hardware pairing.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 3 — Clear product identity and language

Status: **in progress — product copy and bilingual store metadata complete**

Apply one accurate product story everywhere: in-app welcome and About surfaces,
README, App Store/TestFlight metadata, website copy, screenshots, empty states, and
release notes. Explain the relationship to Scratch components precisely without
describing Brickwright Lite as a TurboWarp fork.

Acceptance criteria:

- The first screen explains the app in one sentence and demonstrates all three core
  outcomes visually.
- No active user-facing copy contains the incorrect fork claim.
- App Store screenshots and captions show circuits, code/blocks, debugging, and LEGO.
- English and German core product strings receive the same review.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 4 — Trustworthy representation switching

Status: **in progress — representation capability contract visible**

Follow-on: [source/projection ownership and concrete Python reader defects](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#2-what-exists-and-what-the-review-found),
with exact-or-refused conversion and source-mapped diagnostics. The new game
export backend must preserve admitted source semantics through a validated model.

Make the relationship among Blocks, Brickwright Code, Python, and JavaScript visible
and honest. Show the corresponding construct when switching, distinguish editable
source from generated previews, and surface unsupported or lossy constructs before
conversion.

Acceptance criteria:

- Selection/cursor correspondence works for the supported common subset.
- Conversion reports unsupported, changed, and preserved constructs.
- No tab implies round-trip editing if it cannot preserve semantics.
- A round-trip corpus covers starter projects, devices, control flow, variables,
  procedures, events, pins, and supported part bindings.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 5 — One run and debug model

Status: planned

Follow-on: [one execution service and runtime evaluation](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#4-code-tab-architecture-and-user-experience),
including explicit source/runtime/target requests, worker-owned input, streaming
output, reliable Stop/Reset and a shared simulation clock.

Unify run, stop, pause, step, speed, breakpoints, watches, pin activity, circuit time,
and hardware state into one coherent model. Complete the compact debugger strip
already tracked in `ROADMAP.md`, then use it consistently across workspaces.

Acceptance criteria:

- One obvious run/stop control governs the active simulated or connected target.
- Source, variables, pins, signals, and circuit time agree at every paused step.
- The UI states why stepping is unavailable or why execution stopped.
- A deterministic integration suite covers pause/resume, x10 stepping, reset,
  device changes, and movement of the debugger between docks.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 6 — Faster circuit construction

Status: planned

Reduce friction in the circuit editor: searchable parts, recently used parts,
keyboard placement, alignment/distribution, clearer wire routing, net highlighting,
pin compatibility hints, and fixes for the outstanding layout issues in `ROADMAP.md`.

Acceptance criteria:

- A keyboard-and-mouse user can assemble and run a basic LED circuit in two minutes.
- Invalid power, shorts, open nets, and incompatible pins are explained at the
  component and net involved, with a suggested correction.
- Undo/redo covers every construction action and survives switching panels.
- Representative small, dense, and retro-computer circuits pass visual regression.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 7 — Hardware that explains itself

Status: planned

Replace the generic Bluetooth journey with explicit device state: not supported,
permission needed, scanning, found, connecting, connected, incompatible firmware,
busy, disconnected, and simulation fallback. Include capability discovery and a
non-destructive diagnostic export.

Acceptance criteria:

- Supported LEGO families and limitations are visible before scanning.
- Every failure state has a next action and preserves the project.
- Reconnect is predictable after sleep, range loss, and app restart.
- A hardware test matrix covers current supported hubs on current macOS releases.
- Simulation remains usable when hardware is absent or disconnects.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 8 — Task-oriented workspaces

Status: planned

Turn the existing flexible pane system into named presets—Learn, Blocks, Code,
Circuit, Debug, and Controller—while keeping custom layouts. Each preset prioritizes
the active task and reduces chrome without hiding state.

Acceptance criteria:

- Presets switch without remounting or losing editor/runtime state.
- Window sizes from compact laptop to large desktop remain usable.
- Pane choices persist per project where appropriate and have a global default.
- Full-screen modes always expose one consistent exit and restore the prior layout.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 9 — Project integrity and recovery

Status: planned

Follow-on: [versioned authored source and projections](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#41-authored-source-and-projections),
including runtime/dialect, dependencies, target, revisions and conversion reports.
Generated exports also retain source/asset provenance and backend versions.

Define and enforce a versioned Brickwright project contract containing all authored
representations, circuit/controller data, device choice, assets, and migration
metadata. Add autosave, crash recovery, recent projects, and a readable compatibility
report for old or newer files.

Acceptance criteria:

- Save/reopen round trips every part of each starter and regression project.
- Forced termination loses at most the documented autosave interval.
- Import never silently drops unknown data; export is atomic.
- Migrations are fixture-tested and preserve the original until success.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 10 — Release-quality feedback and polish

Status: planned

Add an in-app feedback path that can attach an explicitly reviewed diagnostic bundle,
then close accessibility, localization, performance, packaging, privacy, and store
presentation gaps. Use staged TestFlight cohorts before each production submission.

Acceptance criteria:

- Feedback never includes project source, identifiers, or hardware details without
  a preview and explicit consent.
- Core workflows pass keyboard, screen-reader, contrast, and reduced-motion checks.
- Cold launch, example load, tab switch, and simulation targets have regression
  budgets measured on a baseline Mac.
- Release automation validates version/build numbers, signing, notarization,
  metadata, screenshots, privacy text, and rollback notes.
- External TestFlight feedback is triaged against the milestone success measures.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 11 — Measurement depth and interchange

Status: scoped (2026-08-23) — the work items live upstream and land here by vendoring.

Deepen the circuit engine to measurement-grade and open the format surface both ways.
Fully-scoped items: `../../bw-board/ROADMAP.md` (E0–E4: correctness fixes, sparse
solver with factorization reuse, adaptive transient, exponential junctions, true
small-signal AC, model depth, scheduled digital events — mna.js items gated on the
spec-updates filed there) and `../../bw-circuit-ui/ROADMAP.md` (X0–X2: export-path
defect fixes, document export, SPICE-netlist import, breadboard-format and
applet-text interchange, LaTeX schematic export, FFT / tolerance / parameter-stepping
instruments in workers). Lite-side integration items: `ROADMAP.md` §3.5.

Acceptance criteria:

- An exported SPICE deck from any starter circuit runs unmodified in the CI oracle
  simulator and matches the in-app operating point within stated model tolerance.
- The frequency-response view is computed by small-signal analysis and agrees with
  the time-domain measurement on linear fixtures — shown side by side as a lesson.
- A student can save a schematic as SVG/PNG and a scope trace as CSV for a lab
  report without leaving the app.
- A published breadboard-format or applet-text file imports with zero silent drops
  (every unmapped part is named), and our own exports round-trip through our own
  importers with identical net partitions.
- No copyleft code enters the shipped dependency graph; the licence tripwire fails
  the build if it does. Solver upgrades keep the full oracle suite green.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Release sequence

- **Continuous — Milestone 0.** Not a release band. It gates every other band: a release does not
  ship while a Milestone 0 acceptance criterion is failing, and no content wave starts while its
  predecessor's review debt is open.
- **0.1.x — Find the product:** Milestones 1–3.
- **0.2.x — Trust the model:** Milestones 4–5.
- **0.3.x — Build fluently:** Milestones 6–8.
- **0.4.x — Keep and share work:** Milestones 9–10.
- **0.5.x — Measure and exchange:** Milestone 11 (upstream engine/format campaign;
  individual items may ship earlier when their vendored landings are green).

Version numbers are targets, not promises; readiness gates control shipping. Critical
data-loss, conversion, hardware-safety, accessibility-blocking, or signing defects
stop a release. Cosmetic work does not displace a broken starter journey.

Large local builds also have an operational readiness gate: `npm run build:gui`
checks one-minute load normalized by logical CPU count and exits before webpack when
the system is already saturated. `BW_MAX_LOAD_PER_CPU` can tune the threshold;
`build:gui:force` is reserved for an intentional operator override.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- All three lane files read DONE on 2026-09-19: the consolidated package refresh (main's cw-board
  `41f70fff` and cw-circuit-ui `ea31cdde` pins are ahead of its `9058d51`/`a1f7dc8`), FPGA
  unknown-state and RAM canvas (#196, `b1767ea53`, on main), and read-only USB identification
  (`overlay/scratch-gui/src/lib/bw-fpga/usb-identification.js` on main). Recorded in HISTORY.md.
