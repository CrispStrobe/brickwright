# Academy, Python course and guided lessons — notes

Detail for the `academy` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Close the whole-catalogue lesson validation gap: the UI loads 102 lessons but the global test covers 79.
  *Done when:* one global test validates all lessons the UI loads (102 or current count), with wave tests retained or folded in.
- Owner decides the Academy authoring format/location and the original educational-content license (EDU-0 architecture, license policy, corpus and ownership boundaries).
  *Done when:* decisions recorded in notes/docs/ACADEMY-PLAN.md before any course asset is published.
- Build the minimum EDU-1/3/4/5/6/7 contracts and ship EDU-9a: three original canonical Python lessons (output, expressions, assignment), preserving legacy lessons via the EDU-2 adapter.
  *Done when:* three EN/DE lessons run exact source with run/check/Stop, saved work, wrong/stale controls; legacy IDs, progress and project opening unchanged; schema rejects invalid/unlicensed records.
- EDU-9b pilot: expand to 12 lessons, 40 examples, 60 tasks EN/DE with prerequisite scaffolds, input and persisted evidence; validate learner/evidence gates before scale authoring.
  *Done when:* pilot counts reached with separate browser, native, offline and mixed-source receipts.
- EDU-8 intake tooling then EDU-10/11/12 full Python course: modules 1–18 to 114 lessons / 400 examples / 550 tasks / 16 projects, imported assets only after EDU-7 rights gates.
  *Done when:* accepted counts reached per stage (EDU-10 89/313/440/12; EDU-11 102/360/500/14) with bilingual reviews, provenance and negative license gates passing.
- EDU-13: prove the generic engine with a second-language pilot (JavaScript proposed) without a Python-specific fork.
  *Done when:* a pilot course in the second language reuses shared concepts, schema, assessment and provenance with no forked engine code.
- Complete English/German translation review for all seven lesson waves (79 lessons), revising content versions where wording changes.
  *Done when:* the verification-debt ledger's Translation column reads done for waves 1–7, each with a recorded lite SHA.
- Run learner field testing for waves 1–7 and revise lessons from observed use (incl. Wave 4 hardware/accessibility review).
  *Done when:* the ledger's Field test column reads done for all seven waves, with findings and resulting content-version bumps recorded.
- Confirm the Milestone 2 acceptance criteria hold on current main: a lesson per starter journey, circuit/runtime/connection observation, per-version local progress with reset, manual fallback, examples-gate validation.
  *Done when:* each criterion is linked to a passing test or marked open in notes. Linked below.
- Scope the planned EDU/Academy track (docs/ACADEMY-PLAN.md, docs/PYTHON-CURRICULUM.md, docs/CURRICULUM-LICENSING.md) into concrete tasks.
  *Done when:* course/module manifests, typed activities, assessment and per-asset provenance each have a task with acceptance in notes/academy.md (verify whether partly done).

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Full Python course and reusable Academy infrastructure — 2026-11-29

Owner-requested extension of milestone 2: a full beginner-to-intermediate
Python 3 course, integrated with existing lessons, editable examples, the
Code tab and the workbench, followed by courses for other languages.

The detailed specification is split into three coordinated documents:
[Academy architecture and delivery plan](../docs/ACADEMY-PLAN.md),
[Python syllabus, competency graph and corpus budget](../docs/PYTHON-CURRICULUM.md),
and [curriculum licensing, attribution and source inventory](../docs/CURRICULUM-LICENSING.md).
The latter carries 28 candidate source entries, qualitative breadth and
didactic assessments, scope/rights evidence links, excluded works and
version-specific cautions. None is automatically admitted.

- Target 100–120 distinct lessons, 350–450 runnable examples, 450–650
  exercises, 12–18 projects across 18 modules (planning budget
  114/400/550/16). Core modules 1–14 need no physical hardware; 15–16
  intermediate; 17–18 optional graphics/game and physical computing tracks
  depend on separately qualified adapters. Bilingual EN/DE throughout.
- One generic curriculum engine with shared concept IDs, language/dialect
  refinements, typed interactive activities, an indexed example library,
  local versioned attempts and real behavioral assessment. Preserve the
  existing contextual drawer, lesson IDs, progress, project routing and
  manual/observed distinction through a legacy adapter. The learning
  workspace uses the actual editor, not a second IDE.
- Permit only non-NC, non-ND, non-copyleft educational assets. Pin and
  review each exact edition/file/cell; record component-level provenance
  for prose, tasks, code, tests, solutions, figures, datasets and translations.
  Preserve required notices in the editor, lesson/task UI, source/copy,
  print, project export, offline packs and app distribution; gate releases
  on missing/prohibited licenses or stripped attribution. Do not equate
  repository code and textbook rights. Original OpenStax 2024 CC BY
  edition is a conditional candidate; current online NC-SA is excluded.
- Reuse the authored-source/owned-console infrastructure merged in PR #1855
  and coordinate remaining R/LP work; canonical general Python is proposed
  qualified CPython/Pyodide (lazy, pinned), Skulpt remains explicit
  lightweight baseline, MicroPython remains distinct. Execute exact
  authored source or refuse; conversion to blocks is not required.
  Non-isolated input, native/WebView/offline and runtime package admission
  remain explicit gates. Worker lifecycle is not a security sandbox.
- Deliver EDU-0 through EDU-13 in bounded, claimed slices (see roadmap
  and detailed plan). Start EDU-9a with three original canonical lessons
  (output, expressions, assignment) using minimum schema/run/check/save
  contracts. Expand to EDU-9b: 12 lessons, 40 examples, 60 tasks, EN/DE,
  with explicit prerequisite scaffolds and separately recorded platform,
  offline and mixed-source acceptance. Both stages count toward the same
  final budget; original authoring does not depend on import tooling.
  No external import before provenance/attribution gates; expand by
  reviewed module after learner/evidence validation. EDU-11's core plus
  intermediate budget is 102/360/500/14; electives complete 114/400/550/16.
  Second-language pilot proves the generic engine before another full course.

Status: **planned, implementation unclaimed**. This documentation does not
close existing runtime, supplier, hosted or device gates, declare imported
assets approved, or imply shipping. Decide exact authoring format/location
and original educational-content license before publishing course assets.
Follow the existing lane and upstream ownership protocol.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Milestone 2 — Examples become guided lessons

Status: **79-lesson engineering draft complete; reviewed curriculum active**

2026-11-29 extension: the [full programming curriculum and Academy plan](../docs/ACADEMY-PLAN.md)
builds on this schema and review history with course/module manifests, typed
activities, exact runtime execution, assessment and per-asset provenance.
See the [Python curriculum](../docs/PYTHON-CURRICULUM.md) and
[licensing/source inventory](../docs/CURRICULUM-LICENSING.md). The historical
engineering-lesson scope and status below remain intact; the new EDU track
is planned, not complete.

Extend selected examples with a small, versioned lesson schema: objective,
prerequisites, ordered checkpoints, hints, success conditions, and optional hardware
steps. Render one instruction at a time alongside the live editor; never replace the
editor with documentation.

### Legacy Scratch tutorial decision

Retain the useful interaction idea from Scratch's legacy Cards—small guidance beside
the live workspace, previous/next navigation, and a Tutorials library—but do not use
its deck schema as Brickwright's curriculum format. Legacy decks are JSX containing
static image or hosted-video steps. They have no stable content format, prerequisites,
learner model, language variants, live success checks, progress versioning, circuit or
instrument state, hardware state, or offline guarantee. Brickwright lessons use
versioned JSON and can be adapted into a legacy Card renderer later; Scratch decks can
likewise be imported as `presentation`-only lessons through an adapter.

### Curriculum model

Lessons are organized on independent axes rather than equating age with difficulty:

- **Domain:** computing concepts, circuits, electronic components, instruments,
  control/widgets, extensions and hardware, representation/languages, debugging,
  embedded systems, and computer architecture.
- **Depth:** discover, foundation, practitioner, advanced, research. “Discover” uses
  concrete language and pictures suitable for roughly age 9+, while “research” may
  expect calculus, signal theory, data sheets, and experimental uncertainty.
- **Representation:** Blocks, Brickwright Code, Python, JavaScript, C, BASIC, and ASM.
  A lesson names a canonical semantic task and supplies only the variants it can teach
  honestly. Generated previews are not described as independently editable source.
- **Environment:** simulation, optional hardware, or hardware required. A simulation
  fallback and manual checkpoint are explicit where physical observation cannot be
  detected reliably.
- **Pedagogy:** predict, build, run, observe, explain, change, diagnose, and extend.
  Lessons should ask learners to make and test a claim rather than merely click Next.

The initial curriculum map is:

| Strand | Discover / foundation | Practitioner | Advanced / research |
| --- | --- | --- | --- |
| Circuits | closed paths, polarity, LED + resistor, series/parallel | dividers, RC time constant, transistor/motor drive | impedance, filters, loading, stability, uncertainty |
| Instruments | continuity and voltage | current, sweep, oscilloscope triggering | Bode plots, phase, FFT/noise, probe loading |
| Code | events, sequence, loops, variables | functions, state machines, concurrency, protocols | memory, timing, interrupts, optimization |
| Representations | Blocks ↔ Code correspondence | Python/JS/C variants and conversion limits | ABI, generated C, BASIC and ASM correspondence |
| Debugging | pause, step, watch one value | breakpoints, conditions, call stack, pin trace | instruction trace, buses, races, timing faults |
| Control | buttons, sliders, gauges | two-way widget binding and dashboards | HMI design, sampling, calibration, safety |
| Hardware/extensions | simulated sensors, extension blocks | connect/deploy/reconnect and capabilities | transport protocols, latency, firmware boundaries |
| Machines | MCU pins and peripherals | 6502/Z80 buses and memory maps | contention, decode logic, timing and architecture |

### Lesson schema and runtime

Each lesson has a stable id, schema version, content version, localized title and
objective, domains, depth, age guidance (advisory only), prerequisites, estimated
time, required/optional hardware, an example id, supported language variants, and
ordered checkpoints. A checkpoint includes an action, explanation, hint, observable
condition, and an always-available manual completion label. Conditions use a small
declarative vocabulary (`starter-loaded`, `project-run`, `project-stop`,
`circuit-ready`, `circuit-changed`, `debug-phase`, `hardware-state`)—never arbitrary
code from lesson data.

Progress is stored locally under lesson id plus content version. Updating content can
migrate deliberately or starts a clean attempt; it never mislabels obsolete progress
as complete. The runner shows one checkpoint beside the editor, records automatic or
manual completion distinctly, allows previous/next, reveals hints on demand, can be
closed and resumed, and can reset progress. Automatic observation is assistance, not
assessment: every step remains manually confirmable.

### Exemplary vertical slice

The first implementation proves the architecture with curated lessons spanning:

- a battery–resistor–LED closed-path lesson for discover/foundation learners;
- Blink represented in Blocks, Brickwright Code, Python, JavaScript, and C;
- voltage-divider and RC oscilloscope instrument lessons;
- a controller-widget binding lesson;
- a breakpoint/step/watch debugger lesson;
- an impedance/filter investigation for advanced learners; and
- a 6502 bus-contention diagnosis that can extend toward ASM instruction tracing.

Only the three onboarding lessons are initially launched automatically. The remaining
catalog entries establish validated curriculum breadth and are selectable from the
Lessons library in File or Settings. Content depth then grows strand by
strand; breadth must not be faked with duplicate prose under different level labels.

### Content production waves

Each wave ends with learner testing, technical review, English/German review, and an
example/lesson validation gate. Target counts describe distinct learning experiences,
not translations or language variants counted as extra lessons.

1. **Electricity you can see (12 lessons):** closed paths, polarity, resistance,
   Ohm's law, series/parallel, voltage dividers, buttons, capacitors, inductors,
   diodes, transistor switching, and safe motor/flyback circuits. Provide discover
   and foundation tracks with concrete prediction and observation.
   **Implementation status:** all twelve bilingual lesson sequences are shipped in
   the catalog and validated against real examples; technical and learner field
   review remains before the wave is considered editorially final.
2. **Measure rather than guess (10 lessons):** continuity, voltage, current and
   burden voltage, resistance, multimeter range/error, function generator, scope
   probes, vertical scale, sweep/timebase, triggering, cursors, and RC measurement.
   **Implementation status:** all ten bilingual sequences are in the catalog. The
   scope now supplies the controls they teach—manual vertical scale and position,
   edge/level trigger with explicit wait state, and sample-derived time cursors.
   Technical and learner field review remains before editorial finalization.
3. **One idea, several languages (12 semantic tasks):** sequence, events, loops,
   conditions, variables, procedures, concurrency, state machines, arrays/data,
   messages, pins/peripherals, and protocols. Blocks and Brickwright Code lead;
   Python/JavaScript/C variants explain runtime and conversion differences. BASIC
   and ASM enter where their machine model makes the concept clearer.
   **Implementation status:** all twelve bilingual engineering drafts are in the
   catalog. They compare semantic and runtime contracts rather than surface syntax,
   cover Blocks, Brickwright Code, Python, JavaScript, C, and targeted ASM, and use
   shipped projects to test boundaries, timing, state, data, hardware mapping, and
   interface waveforms. Technical, translation, and learner field review remains.
4. **Interactive systems (8 lessons):** extension discovery, sensor capability,
   LEGO connection/deployment/recovery, buttons/sliders/joysticks, displays/gauges,
   two-way binding, dashboards, calibration, sampling, and control-loop safety.
   **Implementation status:** all eight bilingual engineering drafts are in the
   catalog. They cover capability and failure-state contracts, optional LEGO hardware,
   discrete and continuous controls, honest displays, directed bindings, operational
   dashboard design, calibration, sampling delay, clamping, and fail-safe behavior.
   Hardware, accessibility, translation, and learner field review remains.
5. **Debug with evidence (10 lessons):** reproduce/minimize, pause/step, watches,
   conditional breakpoints, call stack, task scheduling, pins/signals, serial trace,
   timing bugs, and comparing simulation with hardware. Every lesson starts with a
   question the debugger can answer.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   Each starts with an explicit question and collects evidence from the smallest useful
   combination of debugger state, watches, task/call state, pin and serial traces,
   circuit instruments, timestamps, or optional hardware. Target-specific capability,
   translation, and learner field review remains.
6. **Signals and systems (10 lessons):** RC/RL response, impedance, complex models,
   cutoff and phase, Bode sweeps, resonance, loading, noise, aliasing, FFT limits,
   uncertainty, and model-versus-measurement analysis.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   They progress from time-domain RC/RL measurements through complex response, Bode
   sweeps, resonance, loading and noise to sampling/FFT limitations and a reproducible
   competing-model study. Every lesson predicts first and qualifies measurements with
   uncertainty, assumptions, residuals, error, or explicit limits. Technical,
   translation, numerical-method, and learner field review remains.
7. **Computers from wires upward (10 lessons):** logic levels, gates/registers,
   clocks, buses, memory maps, address decoding, 6502/Z80 execution, ASM/source
   correspondence, contention, interrupts, and performance/timing tradeoffs.
   **Implementation status:** all ten bilingual engineering drafts are in the catalog.
   They connect logical meaning to measured voltages, clocked storage and transactions,
   derive memory/decode behavior, cross-check instruction and bus traces, label lossy
   source/ASM boundaries honestly, and finish with safe contention diagnosis and
   measured interrupt tradeoffs. Architecture, electrical, translation, and learner
   field review remains.

Lesson quality rubric:

- The objective names an observable capability, not “understand” or “learn about.”
- Every lesson contains prediction, action, observation, and explanation; advanced
  lessons also require uncertainty, assumptions, or competing models.
- Safety-relevant physical steps state limits and a simulation alternative.
- Every code variant is executed or round-trip tested where supported, and labels
  generated/read-only representations honestly.
- Automatic checks cannot reward an unrelated state; uncertain checks remain manual.
- Hints reveal strategy progressively without giving away the conclusion immediately.
- A nine-year-old track avoids unexplained notation; a research track does not dilute
  rigor merely to share the same example asset.

Acceptance criteria:

- At least one lesson exists for each starter journey.
- Checkpoints can observe circuit state, program/runtime state, and connection state.
- Progress persists locally per lesson version and can be reset.
- Every checkpoint has a manual fallback when automatic detection is unavailable.
- Lesson content and referenced files are validated as part of the examples gate.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Full Python course / Academy — 2026-11-29

Status: **planned, implementation unclaimed**. Owner-requested extension of
[PLAN milestone 2](academy.md#milestone-2--examples-become-guided-lessons).
See [architecture and acceptance gates](../docs/ACADEMY-PLAN.md),
[18-module Python syllabus and competencies](../docs/PYTHON-CURRICULUM.md),
and [28-entry source inventory, licensing and didactic assessments](../docs/CURRICULUM-LICENSING.md).
No new course, imported asset, runtime or deployment is qualified by this plan.

| Phase | Work | Required evidence |
| --- | --- | --- |
| EDU-0 | Agree architecture, license policy, corpus and ownership boundary | Decisions and open dependencies recorded; no duplicate editor/runtime track |
| EDU-1 | Minimum schemas, concept graph, source records and generated index | Deterministic catalogue exercised by the first slice; reject missing, cyclic, duplicate, incompatible or unlicensed records; one non-Python contract fixture |
| EDU-2 | Legacy lesson adapter | Existing IDs, bilingual content, checkpoints, project opening and progress preserved; readiness is not mastery |
| EDU-3 | Course browser and learning workspace | Course/module navigation, search, responsive and accessible panes, real editor entry point, lazy assets |
| EDU-4 | Course-aware source/runtime integration coordinated with R1/R2 and LP1/LP2 | Exact source, explicit engine/target, input, output, Stop/Reset, save/reopen, offline/runtime capability refusal; no required block conversion |
| EDU-5 | Typed activities and assessment engine | First prediction and behavior checks, then trace/Parsons and other formats; alternate solutions, incorrect/timeout/stale controls, explicit session-outcome mapping |
| EDU-6 | Local progress, attempts and review | First durable drafts and attempts, then fuller migration/import/review; separate completion/pass/assistance, localized task revisions, no loss or false pass |
| EDU-7 | Attribution UI, code copying and distribution exports | Keep the Academy editor and code previews focused on the program. Use © for sources and full license text. Preserve applicable per-asset credits, notices and changes in distributed source, print, offline packs and app/project exports. Verify with negative license gates. |
| EDU-8 | Reproducible content intake/authoring tooling | Pinned sources, scope/evidence and cell/file mapping, safe notebook/Markdown conversion, review queue; no bulk auto-admission |
| EDU-9a | First original-content browser slice | Three canonical lessons: output, expressions, assignment; EN/DE, exact-source run/check/Stop, saved work, wrong/stale controls and novice feedback; no input/importer dependency |
| EDU-9b | Bilingual end-to-end pilot | 12 canonical lessons / 40 examples / 60 tasks, including EDU-9a; explicit prerequisite scaffolds, input, transfer and persisted evidence; separate browser/native/offline and mixed-source receipts |
| EDU-10 | Full hardware-independent beginner course | Modules 1–14; 89 lessons / 313 examples / 440 tasks / 12 projects budget; validated objectives, alternate/incorrect tests, bilingual reviews |
| EDU-11 | Intermediate course | Modules 15–16; core plus intermediate budget 102 lessons / 360 examples / 500 tasks / 14 projects; coverage evidence, not padding |
| EDU-12 | Games/graphics and physical computing electives | Modules 17–18 add 12/40/50/2; combined accepted EDU-10/11/12 reaches 114/400/550/16. Separate qualified game/device routes and real simulation/physical evidence |
| EDU-13 | Second-language pilot | Shared concepts/schema/assessment/provenance proven on another language (JS proposed; C/BASIC alternatives), no Python-specific fork |

Concrete budget across all 18 modules: 114 lessons, 400 runnable examples,
550 exercises and 16 projects; core may ship while elective runtime gates
remain open. Distinguish unique IDs from translations and projections,
candidate from admitted, and reviewed from deployed content.

Order: first close the existing whole-catalogue validation gap (the UI loads
102 lessons; the global test currently covers 79, with separate wave tests).
Then build only the EDU-1/3/4/5/6/7 contracts needed for EDU-9a, preserving
legacy behavior; expand the legacy adapter and activity types as needed.
PR #1855 is merged: reuse its authored-source/owned-console infrastructure;
canonical CPython, input and platform work still require R/LP qualification.
EDU-7 rights/notices gate every published asset; EDU-8 imports only reviewed
components and is not required for original authoring. EDU-9a/9b are stages
of EDU-9, not extra count budgets. Address the EDU-9b learner/evidence gates
before large-scale authoring; qualify browser, native and offline releases
independently. EDU-12 depends on actual game/device capability evidence;
EDU-13 demonstrates generic reuse. Follow the lane protocol and upstream
ownership boundaries.

The educational-content policy is stricter than separate software/runtime
policies: no NC, ND or copyleft. Record exact source editions and per-asset
licenses including code, text, prompts, tests, solutions, figures, datasets,
translations and modifications. Preserve full applicable notices across
distribution. In particular only the verified original 2024 OpenStax CC BY
edition is a candidate; current online NC-SA is excluded. No source entry
is admitted just by appearing in the inventory.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Examples across the workspace

Use the [example gallery guide](../docs/EXAMPLE-SURFACES.md) to reproduce an
example's normal entry point when checking a stale pane, incomplete bench,
or undocumented setup step. Use the [repository transition plan](../docs/REPOSITORY-RENAME.md)
for the Brickwright and Brickwright Legacy cutover.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

Milestone 2 acceptance criteria:

| Criterion | Evidence | State |
| --- | --- | --- |
| A lesson per starter journey | `test/starter-journeys.test.mjs` checks the six journeys' examples, not lessons; no test maps journeys to lessons | open |
| Observe circuit, runtime, connection | `test/lessons.test.mjs` restricts `observe.event` to `circuit-ready`, `circuit-changed`, `project-run`, `project-stop`, `debug-phase`, `hardware-state` | passes locally (9/9) |
| Per-version progress with Reset | `test/guided-lesson-session.test.mjs` (key `bw-lesson-progress:<id>:v<version>`, Reset test) | test exists; not run here (needs `react`); main's unit shards are currently red, so no green hosted run to cite |
| Manual fallback on every checkpoint | `test/lessons.test.mjs` requires `copy.manual` in EN and DE | passes locally |
| Lessons validated by the examples gate | `test/lessons.test.mjs` (shipped `exampleId`), `test/guided-lesson-catalog.test.mjs` (routes, translations, coverage) | passes locally (8/8) |
