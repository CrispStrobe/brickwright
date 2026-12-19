# Code runtimes and game export — notes

Detail for the `game-export` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Complete hosted qualification of the first R1/R2/J1 console candidate and the owned-JS-console/watchdog continuation (docs/CODE-RUNTIME-AND-GAME-EXPORT.md §8.1–8.2), including whole-app/deployed CSP policy and native qualification.
  *Done when:* hosted CI green on the exact candidate head (112 source controls, 19+39 Chromium worker cases, 16 CSP cases) and the lane record notes landing on main (verified 2026-12-19, see below).
- Finish R1 source/target integrity: persist authored source/projections and explicit runtime/target; repair or refuse wrong Python conversions upstream in sb3-creator.
  *Done when:* save/tab/reopen tests pass, and floor division, augmented assignment and loop-control witnesses convert correctly or refuse by name. No diagnostics are lost silently.
- Add Code-tab runtime mode selection and qualified lazily loaded runtimes (R3: Pyodide/CPython and lightweight MicroPython), and adopt the console supplier normally.
  *Done when:* there is a compatibility/budget report and a supported browser/WebView matrix, each mode is selectable explicitly, and there is no silent dialect switch.
- Build the shared stage/circuit/device bridge (R4/J2) with a versioned clock and state for Python and JS execution.
  *Done when:* admitted blocks/Python/JS scenarios agree on device state and cancellation lifecycle in tests.
- Qualify Brickwright game export semantics: add the Arcade source profile and expand G2 coverage (scheduler, clones, collisions, tilemaps, audio, events) behind the 13 Dec Code-tab "Playable web game"/"Python + pygame game" actions.
  *Done when:* a differential state/event/frame corpus passes with visible approximations/refusals and there is one original-runtime comparison per source profile, including Arcade.
- Qualify standalone packages: G3 per-OS desktop pygame bundles, G4 browser/mobile game packages, J4 offline web/PWA, J5 Tauri desktop, J6 Android/iOS.
  *Done when:* each target has its own build plus clean-machine/device execution evidence and an asset/license inventory. No target is inferred from another.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Code execution and game export (Python and JavaScript) — 2026-11-27

The owner-requested [Code runtime and game export plan](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md)
extends milestones 4, 5 and 9 below. Record the plan first, then evaluate the
existing Skulpt runner against direct MicroPython/WASM and Pyodide with identical
fixtures. pwasm is a reference for host capabilities and resource limits; its
Python-hosted WASM engine is not a direct browser Python loader.

Order: source/conversion integrity → owned worker execution with input/Stop →
measured runtime selection → shared simulator bridge. Preserve lazy loading and
measure editor/conversion/startup costs before claiming performance gains.
Supported host platforms and convertible language subsets are separate axes.

The same plan scopes MakeCode Arcade / Scratch / pseudocode → validated semantic
model → Python + pygame source/assets → separately qualified standalone packages.
This requires a game runtime preserving events, scheduling, sprites, collisions
and assets; it is not supplied by installing a Python interpreter. Begin with a
declared playable subset, then per-OS desktop builds. Browser and native mobile
exports, dependency licensing, and original-runtime parity have distinct gates.

The [JavaScript track](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#9-javascript-execution-and-game-export-across-platforms)
uses the engines already present in browsers and Tauri WebViews. First correct
async completion, input and Stop through the shared execution service; then
qualify a playable JS web export against the same source-aware graph, assets,
renderer and simulator contracts. Keep a VM/project web player distinct from an
editable generated-JS project. Follow with complete offline web/PWA artifacts
and per-target Tauri desktop/mobile packages. Module/renderer/device capabilities
and the oldest supported WebViews have separate gates; Electron remains an
optional desktop alternative for a demonstrated need. This chapter is design
and source review, not new platform or packaging acceptance.

The [initial evaluation report](../docs/CODE-RUNTIME-EVALUATION-2026-11-27.md)
records the same-engine Node/Chromium probes, a pwasm host check, silent reader
translation changes and a Linux pygame bundle with matching source/package state
and frame hashes. It supports explicit Pyodide/CPython and lightweight MicroPython
modes as follow-on candidates; production integration and device gates remain open.

The [first execution candidate](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#81-first-implementation-candidate-editor-ownership-and-console-sessions)
adds delayed-conversion ownership fences and owned Python/JS console workers
with input, Stop and bounded output. Its 112 focused source controls and 19
Chromium worker cases pass; hosted qualification remains pending, including the
existing separately owned Microtronic gallery drift. This is a bounded R1/R2/J1
slice; generated game lifetimes, target/source persistence and export remain open.

The [owned-console continuation](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#82-owned-javascript-console-tasks-and-input-watchdog-continuation)
adds scoped JavaScript tasks and an input-responsiveness watchdog. Its current
consumer controls pass 139/139; the canonical opt-in generator passes 201/201
after a Boolean-value correction. Real Chromium probes pass 39/39 session/task
cases and 16/16 default-worker CSP cases, including two enforced denial profiles.
These published drafts retain the inherited gallery/HDD and supplier RF landing
blockers. Whole-application/deployed-policy and native qualification, normal
supplier adoption and Code-tab mode selection remain open.

Status: **bounded evaluation recorded; first console candidate awaits qualification;
new runtimes and game export remain planned**.
The [evaluation lane](../lanes/2026-11-27-code-runtime-game-export-evaluation.md)
owns documentation/probes only; the [worker ownership lane](../lanes/2026-11-27-code-worker-ownership-and-javascript-plan.md)
owns the first consumer implementation. Shared-compiler repairs remain upstream
work under the existing adoption rules.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Code runtimes and game export (Python and JavaScript) — 2026-11-27

See the [full plan and acceptance criteria](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md)
and [evaluation claim](../lanes/2026-11-27-code-runtime-game-export-evaluation.md).
This adds a documented execution/export track; it does not declare an interpreter
replacement or a game exporter implemented.

The [initial evaluation](../docs/CODE-RUNTIME-EVALUATION-2026-11-27.md) is recorded:
Node and headless Chromium runtime probes, a separate pwasm host probe, eight
reader semantic witnesses, and a Linux authored pygame fixture packaged with
matching state/frame hashes. R0 has bounded evidence; actual app/device
qualification remains open. The [first R1/R2/J1 candidate](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#81-first-implementation-candidate-editor-ownership-and-console-sessions)
adds conversion ownership fences and console worker/input/Stop handling, with
112 focused source controls and 19 Chromium worker cases passing. Hosted
qualification is pending; the existing Microtronic gallery failure has its own
active owner. Full source/target integrity, generated game lifetimes, runtime
adoption and the G0/G1 game runtime remain follow-on work.

| Order | Work | Required evidence |
| --- | --- | --- |
| R0 | Compare existing Skulpt, direct MicroPython/WASM and Pyodide; assess pwasm's role | Pinned versions, identical fixtures, cold/warm measurements, explicit platform gaps; plan lands before probes |
| R1 | Preserve authored source/projections; explicit runtime/target; repair or refuse wrong Python conversions upstream | Save/tab/reopen tests; floor division, augmented assignment and loop-control semantics; no silent diagnostic loss |
| R2 | Worker execution service with streamed output, input, Stop/Reset and async completion | Infinite-loop interruption, input cancellation, clean restart and no stale effects |
| R3 | Add only qualified, lazily loaded runtime modes | Compatibility/budget report and actual supported browser/WebView matrix; no silent dialect switch |
| R4 | Share stage/circuit/device state and clock through a versioned bridge | Admitted blocks/Python scenarios agree, including device and cancellation lifecycle |
| G0–G1 | Validate semantic model and export a playable Scratch/Arcade subset as Python + pygame source/assets | Capability report, source/asset manifest, one original-runtime comparison per source profile |
| G2 | Expand scheduler, sprites/clones, collisions, tilemaps, audio and event coverage | Differential state/event/frame corpus; approximations or refusals remain visible |
| G3 | Bundle standalone desktop applications | Per-OS/architecture builds; clean-machine execution without installed Python; assets and license inventory |
| G4 | Evaluate browser and native mobile game packages separately | Target-specific async/lifecycle/build/distribution evidence; no desktop-to-mobile inference |

Keep pwasm as a design reference/optional host experiment unless a concrete need
justifies its Python-hosted WASM layer. pygame requires a separate game runtime
and package qualification; the owner's 13 December 2026 LGPL acceptance
resolves the former license-policy question. Neither MicroPython nor Pyodide automatically
provides a complete pygame/SDL export stack. Shared converter changes belong
upstream in `sb3-creator`; this documentation/evaluation lane changes no vendor pin.

The planned [JavaScript execution/export track](../docs/CODE-RUNTIME-AND-GAME-EXPORT.md#9-javascript-execution-and-game-export-across-platforms)
shares source integrity, the owned execution service and the existing simulation
world with R1/R2/R4. J0 records JS program/export contracts; J1 qualifies awaited
worker completion, input and Stop; J2 qualifies the shared simulator/device
bridge; J3 produces an explicitly supported editable JS web game from the
validated graph/assets. J4 adds offline web/PWA qualification, J5 target-specific
desktop packages, and J6 separately qualified Android/iOS packages. Prefer the
existing Tauri tooling; an Electron desktop package needs its own reason and
dependency/update review. None of these JS gates is closed by the Python runtime
or authored pygame packaging probes.

### Game export status — 2026-11-27 (evening)

First G0/J3/G1 slices are implemented upstream in sb3-creator
([#249](https://github.com/CrispStrobe/sb3-creator/pull/249),
`docs/GAME-EXPORT.md`): a source-aware game model with a capability report
(exact / approximate / unsupported; unsupported refuses), an editable
generator-based JS game on the `bwgame-v1` runtime (module `index.html` and a
self-contained `play.html`), and the same game as Python + pygame
(`python main.py`). `bw export-game <file.bw|.py|.js|.c|.bas|.sb3> --to web|pygame`.

Evidence: 17 gallery programs run frame-identical in scratch-vm and as exported
JS (one tick per frame, frame clock, shared seeded random); 18 games, including
the collision games, give byte-identical JS and Python state traces; pseudocode,
generated Python and generated JavaScript export one identical game. Documented
differences: one tick per frame, box collision around drawn content, simplified
bubbles/monitors, ghost/brightness-only effects.

At that checkpoint, Brickwright adoption, the Arcade source profile and
desktop/mobile packaging (G3/G4, J4–J6) remained open. **13 December source
update:** current Code-tab actions now export the saved project as a
"Playable web game" or "Python + pygame game". This establishes consumer
wiring, not completion of all semantic or package qualification. The new
[native app tasks](../docs/NATIVE-APP-COMPILATION-ROADMAP.md) add actual AOT
delivery without closing those existing package gates by implication.

## Verification of 19 December 2026

Checked on main `cd11d893e` for the PLAN.md "(verify whether done)" audit.

- The candidate landed: #1855 merged on 2026-11-29 (`8606edf9`), and the supplier side landed as
  sb3-creator #250 (#246 closed as superseded). `code-execution-session.js` and its test are on
  main. #1855's own head was not green (20 failed checks), so the exact-head condition was never
  met. Main now runs "Browser gate — owned console Code tab journey" in the `lightartwork` shard,
  and it passed in run 50442731076. The deployed-site CSP and native WebView qualification have no
  receipt, so PLAN.md keeps only that part.
