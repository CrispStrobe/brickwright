# Brickwright Academy — programming curriculum and learning infrastructure

Status: **planned, unclaimed implementation**. Owner-requested scope recorded
2026-11-29. "Academy" is a working product name, not a branding decision.
This is the extension of [PLAN milestone 2](../PLAN.md#milestone-2--examples-become-guided-lessons),
not a replacement for existing lessons, examples, the editor, or the runtime
and simulator tracks. No runtime, content pack, license clearance, or deployed
feature is claimed by this document.

Companion documents:
- [Python curriculum: lesson map, competency graph, scale and pedagogy](PYTHON-CURRICULUM.md)
- [Curriculum licensing, attribution and source inventory](CURRICULUM-LICENSING.md)
- [Existing Code runtime plan](CODE-RUNTIME-AND-GAME-EXPORT.md), [runtime evaluation](CODE-RUNTIME-EVALUATION-2026-11-27.md),
  [authored-document integration](CODE-DOCUMENT-INTEGRATION-2026-11-27.md),
  [language/device matrix](LANGUAGE-DEVICE-MATRIX-PLAN.md), [example surfaces](EXAMPLE-SURFACES.md),
  [vendoring regime](VENDORING-REGIME.md), [lane protocol](../lanes/PROTOCOL.md).

## 1. Product and acceptance boundary

Build a complete beginner-to-intermediate Python 3 course, with no requirement
for external hardware, accounts, AI or server-side grading. It should be
usable as an independent course, searchable reference, practice environment
and library of runnable, editable examples. After the foundation, offer
optional applied game, electronics, robot and MicroPython paths that use
Brickwright's real simulation/device capabilities. Preserve the existing
engineering lessons and offer cross-representation transitions when fidelity
is established. Later JavaScript, C, BASIC, Pascal, Forth, Tcl, Lisp,
assembly, hardware and computer-architecture courses must be able to reuse
the same schema, presentation, progress, provenance and assessment interfaces.

Production target: 100–120 distinct lessons, 350–450 distinct runnable examples,
450–650 distinct exercises and 12–18 projects across 18 modules. The concrete
planning budget is 114 lessons / 400 examples / 550 tasks / 16 projects
(see syllabus). First vertical slice: 12 lessons, 40 examples, 60 exercises,
bilingual, representative of modules 1–5; all are included in, not added
to, the eventual totals. A lesson is not a chapter heading, a localized
duplicate or a generated language projection; an example is a meaningful
separately runnable program or contrast; a task requires a learner response.
Count unique stable IDs, report core vs elective and reviewed vs candidate
separately. Counts are targets, not evidence of correctness or effectiveness.

Non-goals for the first release: a new standalone IDE, new general-purpose
interpreter, full Python-to-blocks conversion, a hosted high-stakes exam
system, automatic certificates, mandatory teacher accounts, cloud sync,
AI-required tutoring, a universal simulator/hardware API, or a full second
language course. Do not start a parallel course repository until the authoring
and packaging contract is proven; package boundaries may be revisited then.

## 2. Source audit and constraints

Inspection of main at/around the indexed baseline
[5890b43a](https://github.com/CrispStrobe/brickwright/tree/5890b43a1f6be35bc40bc07ff65c8279bed70db2)
on 2026-11-29. Source reads, not a fresh local build, complete inventory or
hosted app qualification. Recheck actual main, pins, active lanes and tests
before implementation.

| Existing surface | Observed shape | Extend without losing |
| --- | --- | --- |
| [guided-lessons.jsx](../overlay/scratch-gui/src/components/gui/guided-lessons.jsx) | Static imports of core JSON and waves, search/depth filters, local EN/DE copy, prerequisite IDs, one lesson's example, hints, manual or DOM-event checkpoint completion | Existing drawer, keyboard/touch use, direct lesson links, exact legacy IDs, localized text, honest manual vs observed evidence |
| [language wave](../overlay/scratch-gui/src/components/gui/lesson-waves/languages-3.json) | Concept lenses on a shared example with runtime-specific cautions | Language-neutral concept IDs plus dialect-specific objectives; no forced conversion |
| [gui.jsx](../overlay/scratch-gui/src/components/gui/gui.jsx) | Existing lesson project-open event and result; shared Code/Circuit routes | Open exact exercise/example via existing project admission, with failure/retry, dirty-work confirmation and target ownership |
| [lessons.test.mjs](../test/lessons.test.mjs) | Validates schema v1, example IDs, prerequisites, localized guidance, event vocabulary; enumerates only a subset of production imports | One generated index/loader used by UI and tests; legacy tests retained, graph/behavior/provenance coverage expanded |
| Existing examples and Codex curriculum | Example manifests, trail/chapter/station hierarchy; supplier-owned gallery synced by scripts | Reference exact existing assets, do not duplicate or silently alter upstream gallery; use ordinary project entry points, separate authored console examples from circuit placeholders |
| Existing lesson technical reviews | Detect whether named benches can produce claimed observations; readiness arms rather than completes measurement | Execute and verify actual Python examples, task solutions and incorrect controls; preserve distinction between availability, actions and evidence |
| Existing progress | Local storage keyed by lesson ID and version; method and time per checkpoint | Import lazily/idempotently without declaring assessment success; keep original stored data until migration is verified |
| [code-execution-session.js](../overlay/scratch-gui/src/lib/code-execution-session.js) and [workers](../overlay/scratch-gui/src/lib/code-execution-workers.js) | Owned worker session, run IDs, bounded output, timeout, input protocol, cancellation; explicitly not a security sandbox | Reuse execution/session ownership; extend via scoped adapters, no duplicate editor or worker lifecycle |
| Authored-source integration candidate | Exact authored language/text, revision, runtime, target, projections and diagnostics; existing landing dependencies | Coordinate R1/R2/J1 and LP2 owners; do not assume candidate is shipped; preserve exact visible source and refused conversions |
| [LICENSE](../LICENSE), [third-party notices](../THIRD-PARTY-NOTICES.md), [model intake classifier](../scripts/lib/model-license.mjs) | Own code BSD-3-Clause; component-specific notices; model classifier admits some CC BY-SA | Separate stricter education intake allowlist; do not accidentally inherit SA policy or relicense supplier works |

Milestone 2's historical count and lesson wave review remain intact. The
existing example gallery and legacy guided lessons have different purposes
from the new course corpus; count them separately. Follow
[VENDORING-REGIME.md](VENDORING-REGIME.md): sb3-creator converters and supplier
gallery fixes upstream first, reviewed pin, generated mirrors; no private
compiler fork. Follow current overlay/integration conventions and do not edit
generated packages independently.

## 3. Architecture and data model

One educational engine, many declarative course packs. Keep content,
curriculum ordering, activity presentation, assessment, execution, persistence,
and license/provenance separate. The learning UI must be able to reference
an ordinary Brickwright project, a console program, a simulator experiment
or an external manual observation. A language-specific adapter is only
responsible for execution, diagnostics and capability-specific grading, not
navigation, Markdown, licensing or storage.

```text
course manifests / shared concepts / legacy adapters
                      |
            validated content catalogue
   source registry ---+--- search / locale / asset resolver
                      |
           learning workspace + drawer
             |                    |
        attempt store         assessment service
                                  |
                   owned execution session + adapters
                 Python / JS / compiler / VM / simulator
```

Author in UTF-8 Markdown and structured JSON manifests (YAML optional at
authoring boundary only if justified; do not introduce a dependency just for
illustrative YAML). Use separate executable files, datasets and illustrations.
The following is a proposed logical layout; EDU-1 determines exact root and
integration/sync ownership and documents it before publishing generated files.

```text
curriculum/
  schemas/{course,module,lesson,activity,example,project,concept,source,pack}.schema.json
  concepts/{programming,python,...}.json
  sources/{registry.json,evidence/,licenses/}
  courses/python-intro/
    course.json
    modules/01-first-programs/{module.json,lessons/...}
    examples/<stable-id>/{example.json,main.py,...}
    exercises/<stable-id>/{task.json,prompt.en.md,prompt.de.md,starter.py,solution.py,...}
    projects/<stable-id>/{project.json,...}
    assets/
  legacy/...
  generated/  (actual output path chosen by build owner)
```

Stable globally namespaced IDs, not file paths or translated titles.
Separate schemaVersion, contentVersion, activity/assessmentVersion,
translationVersion, packVersion and source revision; specify which can
invalidate previous evidence. Language of prose (locale) is distinct from
programming language, dialect, execution profile and target. Locale fallback
is explicit and visible, not quietly counted as a completed translation.
Required public core locales: EN and DE, including hints, feedback, accessible
labels and source/modified notices. Code identifiers should stay coherent
across locales; do not translate source comments in a way that removes notices.

| Entity | Minimum contract |
| --- | --- |
| Course/pack | ID, version, localized title/summary, audience/depth, modules, learning paths, license policy version, minimum compatible app/schema, pack digest, offline assets |
| Module | Ordered units/lessons, objectives, prerequisites, optional extension paths, progress weighting |
| Lesson | Stable ID/version, concept IDs, prerequisites, objectives, estimated time, domains/depth, age guidance (advisory), locale content, ordered activity refs, optional bench/project link, provenance refs |
| Concept | Stable shared ID, precise outcome, prerequisite IDs, language-specific refinement IDs, associated misconceptions and evidence |
| Activity | ID/version, discriminated kind, localized text/hints/feedback, asset refs, assessment spec or manual observation, completion policy, provenance per component |
| Example | ID/version, exact language/dialect, runtime profile, required capabilities, source/files/entrypoint, expected behavior, optional deliberately broken flag, origin and licensing per file |
| Task | Prompt, starter files, requirements, assessment version/type/cases, hints, multiple possible solutions, reference implementation, failure explanation, resource budget, source refs for each |
| Project | Workspace/asset refs, milestones, rubric and test evidence, export expectations, simulator/device capability declarations |
| Source / provenance | Immutable source+revision, rights and evidence, asset locator, origin relationship, notices and modification/translation history; see licensing plan |

A proposed lesson (not an implemented schema):

```json
{
  "id": "python.intro.variables.assignment",
  "schemaVersion": 2,
  "contentVersion": 1,
  "teaches": ["programming.assignment", "python.name-binding"],
  "requires": ["python.intro.values"],
  "minutes": 12,
  "execution": {"language":"python","profile":"python3-console"},
  "content": {"en":"assignment.en.md","de":"assignment.de.md"},
  "activities": [
    "python.predict.assignment-01",
    "python.example.assignment-01",
    "python.modify.assignment-01",
    "python.task.swap-values"
  ],
  "provenance": ["original:brickwright:assignment-text"]
}
```

No arbitrary JS or trusted HTML in lessons. Use a sanitized Markdown renderer
and explicit allowed activity types, validate file/URL paths (no traversal,
remote active content or arbitrary executable extensions), safe math/code
blocks, accessible diagram assets and deterministic ordering. Imported notebooks
are transformed to this format: retain original cell locators and attribution,
strip untrusted outputs, executable HTML, notebook metadata secrets and
unapproved embeds; never execute on ingestion. A candidate pack may not
publish unresolved references or arbitrary host callbacks.

Generate manifest/index, search terms, asset and dependency map, offline
manifest, coverage report and notices from the same authoritative data.
The UI and CI use the same generated index, not separate lists of imports.
Check schema, duplicate/dangling IDs, graph cycles, incompatible runtimes,
missing localized content/assets, source evidence, pack limits and stable
serialization. Generate deterministically and test reproducibility. Use
immutable versioned URLs and atomic cache activation with previous pack
fallback. Lazy load content, examples, media, runtime and indexes by module;
no hundreds of eager imports or new runtime on initial app load. Measure
cold/warm startup, storage, network payload and mobile memory on actual
supported targets before ratcheting budgets.

## 4. Lesson experience and activity types

A lesson is an ordered sequence of teaching and learner activity, not merely
a manual checklist. Use the existing predict/build/run/observe/explain/change/
diagnose/extend philosophy; favor worked examples and fading scaffolds, with
Predict–Run–Investigate–Modify–Make (PRIMM)-style sequences where appropriate.
Explain a concept with concise prose and visible behavior, require prediction
before running when pedagogically useful, contrast common mistakes, then
modify and independently solve. Always give feedback and optional escalating
hints; make solutions accessible after an attempt, not a substitute for one.

| Activity | Evidence / implementation |
| --- | --- |
| Explanation / worked example | Read, run, inspect; no mastery claim from opening |
| Prediction / multiple choice / short numeric or text answer | Local declarative check, then explanation; distinguish predicted vs observed |
| Trace / state table / object diagram | Step or fill intermediate values; a real qualified trace or explicitly labeled diagram |
| Parsons / fill blanks | Reorder code or complete fragments; accept equivalent orderings where valid, preserve indentation/accessibility |
| Modify / debug / implement | Exact authored source; run behavior checks, valid alternate solutions, staged hints |
| Experiment | Real simulator or runtime observation; tolerance, declared units and context; readiness does not complete it |
| Project | Multiple files, milestones, behavioral checks plus rubric/manual review |
| Reflection / manual checkpoint | Self-report, teacher or manual review distinct from passed assessment |

Example lesson: assignment and binding. Predict the output of a=10, b=a,
a=20, print(b); investigate names referring to integer objects (prints 10);
modify b to refer to 30; make a swap-values program with several starting
values. Later contrast mutable list aliasing and copying. Do not teach the
false model that names always contain independent copies. A program click
is not evidence that the prediction, explanation or test happened.

Retain the contextual guided drawer. Adapt legacy v1 lesson/checkpoint data
into typed activities using its original IDs, versions, copy, progress and
observables. Preserve project-open event/results and manual fallback. In
particular, a ready bench arms a step; a run event is only evidence of a
run, not of comprehension or output correctness. For a programming graded
activity, no manual checkbox can mark its tests passed. Legacy lessons
remain independently selectable, not forcibly migrated into Python.

## 5. UI and experience

Use the existing Lessons entry and offer a course workspace: course/module
navigation and progress, lesson text, actual Code editor and Run/Stop/Reset,
output and assessment feedback. Reuse the app's editor/console components
and accessible focus and docking conventions; don't mount a second incompatible
editor or replace the workbench with static textbook pages. Desktop:
navigation + lesson + editor/output; phone/tablet: switchable panes with
persistent state and usable touch targets. Keyboard navigation, screen
reader announcements, high contrast, no color-only status, readable code,
localized accessible labels and retry/cancel/error messages.

- Learn (guided syllabus), Practice (skills/difficulty), Explore (runnable
  examples), Reference (concept/syntax), Projects, Review (optional spaced
  retrieval), Teach (later assignment/solution materials). One index/asset
  reference, not duplicate code for each view.
- Course list, module counts, resume last step, bookmarks, global and
  scoped search (title/objective/concept/tags and localized text), filters
  by depth/language/runtime/capability. Recommend prerequisites without
  unnecessarily locking already-experienced learners out.
- Open example/task through real project/editor admission with clear prompt
  before replacing unsaved work. Save drafts separately from canonical
  starter assets; Reset explicitly restores the task's starter and retains
  appropriate prior attempt history. Route errors and unsupported runtime
  as explicit refusals with actionable explanation.
- Sources/licenses are present on every relevant lesson/asset/task,
  with required notice text in copies, exports and offline content (see
  licensing document). Attribution must be reachable without network access.
- Core course is usable offline after pack/runtime installation; clear
  availability and download/cache/remove controls. Don't promise a hosted
  compiler, package, live device or remote dataset offline.

## 6. Execution and assessment contracts

Align with R1/R2/R3/R4, J1/J2 and LP2 instead of claiming their work.
Generic Python on current main is Skulpt; the canonical full Python course
should ultimately target a pinned, qualified CPython 3 runtime (proposed
Pyodide). In the 2026-11-27 probe, selected local gzip runtime assets were
Skulpt 233,587 B, MicroPython 231,352 B, Pyodide 6,390,645 B; browser engine
initialization medians 42.6 ms, 31.4 ms, 2,418.3 ms respectively. These are
specific headless local-asset probes, not network or device startup
measurements. Pyodide is an explicit lazy/optional runtime package subject to
LP1/runtime licensing and admission, not a universal dependency or silently
installed replacement. Skulpt is a migration baseline and possible explicit
lightweight mode; MicroPython is a distinct embedded dialect. Do not infer
compatibility from these few fixtures.

Profiles (proposed IDs, resolved against actual qualified capability data):
python3-console (canonical CPython), python3-light (explicit qualified
subset), micropython-console, micropython-pico, micropython-microbit,
spike-python, python-graphics. Later JS/C/BASIC/etc. profiles use the same
descriptor. A profile identifies language/dialect/version, engine, target,
capabilities (input, stdlib subset, files, trace, graphics, device API),
limits, admission and offline status. No silent fallback when incompatible.
All released examples are verified on the stated engine/version; alternate
engines admitted per example or tested capability, not by naming alone.

CPython prerequisites: qualified worker ownership and authored-document
source revision; actual app and web/native WebView qualification; input
(including non-isolated browser limitations — the probe did not implement
transparent live synchronous Pyodide input there), files/stdlib imports,
Stop/reset/cancellation, pinned runtime/package admission and offline
packaging. In the pilot, only publish explicitly supported fixtures; block
an activity with unmet capabilities instead of substituting an async host
API for standard input without explanation. Coordinate rather than reopen
existing PR #1855 and supplier conversion lanes. Run must execute exact
visible authored source or refuse. Valid Python need not convert to blocks;
do not silently lower loops, floor division or unsupported semantics.
Generated views never erase attribution or authored bytes.

Assessment request (conceptual interface, not production API): activity ID,
assessment version, attempt ID, exact source revision/files/digest, execution
profile, case inputs, seeded environment and resource budget. Return case ID,
status (pass/fail/error/timeout/cancelled/unsupported), expected/observed typed
value or output, normalized diagnostic with source spans where available,
runtime/artifact identity and bounded feedback. Reject stale results from
another attempt, changed source, selected exercise/target or revoked session.
Use distinct run and assessment requests; a Run action never counts as a
passed Check. Keep results and feedback local by default.

Initial declarative check kinds: stdout with explicit newline/whitespace
policy; callable arguments/return, typed JSON values with numeric tolerance
only when justified; expected exception kind; files/dataset transformation;
choice/trace/Parsons; later simulator state/measurements/events, structural
AST constraint when an explicit learning objective needs one. Prefer behavior
over matching canonical code, support multiple valid solutions. Examples of
testable tasks: absolute_value(-7), absolute_value(0), absolute_value(12);
include negative/wrong-branch mutation, hardcoded answer and boundary cases.
Do not label finite test success as a proof for arbitrary inputs.

Use fresh or qualified isolated attempt state, controlled virtual FS, reset
random/clock fixtures when required, deterministic test inputs, limits on
CPU/wall time, output, memory, imports and file size/count, interrupt/cancel
and cleanup. Assessments cannot run arbitrary host JS supplied by a pack.
The current worker is a lifecycle boundary, not a security sandbox: review
capabilities, JS/FFI escape paths, network/origin, CSP, storage, worker
messages and native/WebView bridges; no real hardware permissions or secrets
in the generic grading context. If a browser cannot enforce a required
restriction, refuse that profile/activity or use a properly isolated origin
without privileged bridge. Test timeout, infinite loop, floods, stale
messages, attempted host/network/file escape and cancellation. Offline
bundled test cases are discoverable; do not advertise secure hidden tests
or high-stakes examination integrity. AI hints are optional future work,
not required for assessment and never a route around source licensing.

## 7. Progress, review and privacy

Separate visited, completed (required activity), passed (assessment evidence),
assisted (hint/solution use), reviewed, skipped, and manual/observed methods.
Track user choices and attempt revisions independently of canonical content.
A conceptual progress record has pack/course/lesson/activity stable IDs,
content and assessment versions, attempted source revision, status, completion
method, timestamps, case summary, optional learner artifact and concept
evidence. Completion is not mastery; use evidence from independent tasks,
and show what is and is not assessed. Shared concepts can suggest a faster
second-language path without claiming language-specific mastery.

Local-first structured storage (IndexedDB candidate, native compatibility
to qualify); migrate old localStorage keys idempotently; keep previous
records until verified, preserve manual versus observed. Migrate typo-only
edits without destroying valid progress; explicit invalidation on substantive
assessment changes, preserve old attempts and show reassessment needed.
Offer explicit export/import/delete/reset with format version, size bounds,
duplicate/unknown version handling and no silent overwrite. No account,
telemetry, grading service or learner-source upload needed for core usage;
any future school/teacher sync requires separate privacy and access design.
Keep all course assets and credits available offline; user-authored code and
third-party obligations remain distinct in exported projects.

## 8. Production pipeline and quality gates

Intake and pin each source, verify the exact asset's terms and exceptions,
record evidence and transformation, map to concept/objective, adapt selected
material (don't copy entire competing textbooks indiscriminately), test
examples and solutions, review didactics and localization, publish generated
pack and notices. Author original material when no cleared source is a good
fit. AI-assisted conversion is subject to the same provenance/review gates;
paraphrasing is not license laundering. Source inventory is a queue, not
clearance. See companion licensing plan for specifics.

| Gate | Required positive and negative evidence |
| --- | --- |
| Schema/index | One production index; all references/IDs/locale assets resolve; reject duplicate, cycle, missing/corrupt pack and unsupported schema |
| Licensing | Approved immutable source and component rights; reject missing/NC/ND/SA/GPL/ambiguous notices and unapproved assets; all distribution surfaces retain exact obligations |
| Execution | Run every admitted runnable example with declared input/engine; assert actual stdout/return/errors/side effects; intentional error examples tested as such |
| Assessment | All reference and alternate solutions pass; plausible incorrect, hardcoded, boundary, stale and timeout cases fail or refuse; no trivially always-pass grader |
| Technical teaching claims | Independently verify semantic claims against pinned CPython and documented runtime; test illustrative trace/state claims; never assert simulator functionality absent from actual entry point |
| Didactic review | Objective, prerequisites, explanation, misconception, meaningful practice, transfer and feedback; no unexplained future concepts; readability and challenge progression; sample learner testing, not only automated review |
| Locale/accessibility | Human-reviewed EN/DE content/feedback/notices; keyboard, focus, screen reader, mobile pane behavior |
| Real UI | Course browser → lesson → open starter → edit → run/input/stop → check → hint/solution → save/reopen → next; run via actual app route, not only fake test harness |
| Persistence | Legacy and new versions; draft/attempt isolation, migration, reset/import/export and interruption/recovery; no false pass |
| Distribution | Web/native/offline pack, copied/downloaded code, print and project exports retain notices and behave correctly; missing evidence fails packaging |
| Performance | Compare to main, lazy-load initial shell, bounded manifest/search/runtime startup, low-memory/mobile and offline install/eviction/recovery; no unsupported platform claim |

Proposed tests/scripts (names to be reconciled with existing conventions):
curriculum schema/index/graph, license-admission and export mutations,
example-execution, assessment-negative-controls, legacy migration, source/
attempt ownership, pack/offline and Playwright course journey. Reuse existing
lesson achievability, worker, source ownership, CI and package inventory
gates. A passing schema check is not execution evidence. Record exact head,
runtime version, command, denominators, skips/failures and platform; actual
browser/WebView and native package qualification remain distinct. Do not
repeat already-qualified runs or relax gates.

## 9. Delivery sequence and lane ownership

These are proposed unclaimed implementation lanes. Before changing code,
check overlapping claims; merge a claim-only file per lane according to
[LANES.md](../LANES.md) and [protocol](../lanes/PROTOCOL.md). Do not edit the
lane index, duplicate existing runtime/board/supplier scopes, or count this
planning commit as implementation. One owner carries each bounded slice
through reviewed pins, tests, exact-head qualification and landing.

| Lane | Dependencies / boundary | Deliverable and acceptance |
| --- | --- | --- |
| EDU-0 | Owner decision; documentation only | Agree schema direction, target counts, source policy, integration boundary and unresolved decisions. |
| EDU-1 | EDU-0; curriculum data/build, not runtime | Schemas, shared concepts, source registry, pack compiler, single generated index; determinism and reject fixtures. |
| EDU-2 | EDU-1; legacy renderer/loader | Adapter preserves legacy IDs, routes, hints, events, EN/DE and existing progress; old lesson tests plus migration/real UI. |
| EDU-3 | EDU-1/2; workspace shell | Course/module browser, contextual drawer, search and mobile/accessibility; route to actual editor, no eager runtime load. |
| EDU-4 | R1/R2/LP1/LP2 coordination; use existing runtime ownership | Course-owned exact source and runtime profile, input, Stop, Reset, output, save/reopen; platform/capability refusals; canonical CPython gate. |
| EDU-5 | EDU-1/3/4; assessment | Prediction/choice/trace/Parsons then modify/debug/implementation/callable/stdout; independent positive, alternative, incorrect, timeout and ownership controls. |
| EDU-6 | EDU-2/3/5; persistence | Versioned local attempts/evidence, resume, import/export/reset, legacy migration, review recommendations; no false passes. |
| EDU-7 | EDU-1/3; provenance/exports | Attribution visible in context, per-file notices, code copy/save/export, pack and app notices; removal/mixed-license mutation fails. Required before external content publication. |
| EDU-8 | EDU-1/7; import tools only | Reproducible pinned notebook/Markdown/exercise adapters, manifest mapping, quarantine/untrusted content validation; no blind mass copying. |
| EDU-9 | EDU-2–8 + admitted runtime/pack | 12 lessons / 40 examples / 60 tasks pilot EN/DE, representative of modules 1–5; real browser, native/offline and provenance acceptance; fix first-slice gaps. |
| EDU-10 | EDU-9; independent content lanes by module | Core modules 1–14, all objectives and tests, bilingual reviews, project milestones, coverage and published count receipts. |
| EDU-11 | EDU-10 | Intermediate modules 15–16 and aggregate 100–120/350–450/450–650/12–18 target including elective modules; full pack regression and coverage. |
| EDU-12 | EDU-9, relevant runtime/game/device/simulator gates | Optional game/graphics and physical computing modules 17–18; real target/API evidence, simulated vs physical explicitly separated; no unqualified claims. |
| EDU-13 | EDU-9 core contracts stable; coordinate J/LP/ACK tracks | A second-language pilot (propose JS, or C/BASIC if justified) using the same concepts, schema, UI, grading and provenance; demonstrate no Python-only engine assumptions. |

EDU-1/7 can establish intake infrastructure while runtime qualification
proceeds; original pilot materials can be authored against draft schemas.
No external asset is admitted until source-specific clearance and all
relevant distribution paths work. EDU-12 is not a blocker for shipping the
hardware-independent core; report core complete and elective pending rather
than inflate reach. Larger corpus publication can be by independently
reviewed content pack/module, but maintain a coherent tested prerequisite
graph and one shared syllabus.

## 10. Open decisions and risks

- Confirm name, exact content path/pack placement and whether separately
  versioned content repository is useful after the pilot; initially stay in
  existing repo and respect upstream ownership.
- Proposed licenses for **new original content**: CC BY 4.0 for prose/tasks/
  illustrations (CC0 alternative), BSD-3-Clause for original program files;
  decide before original material is published. Third-party terms never
  change with this choice.
- CPython input and native/WebView/offline packaging, package/component
  license qualification and secure host isolation are real blockers to
  promising a universal full Python runtime. Track explicit unsupported
  profiles; no silent substitution.
- Large source intake may contain incompatible editions, mixed code/text
  rights, third-party illustrations/data or AI-use conditions. Preserve
  evidence, quarantine, and substitute original independently authored
  material when unclear.
- Content volume can overwhelm pedagogy, translation and review; measure
  unique objectives and evidence rather than raw counts, use bounded modules,
  and pilot with actual learners. No measured effectiveness claimed here.
- Cross-language concept sharing must preserve language-specific semantics
  (e.g. Python binding vs C storage, Python iterable for vs C counter loop).
- No deadline, runtime landing, source admission or application release is
  implied by publishing this plan.
