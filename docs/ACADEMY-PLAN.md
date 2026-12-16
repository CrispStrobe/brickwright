# Brickwright Academy — programming curriculum and learning infrastructure

For learner steps and progress recovery, see the [Academy Python walkthrough](LESSON-WORKFLOWS.md#start-the-academy-python-trial).

Status: **full curriculum planned; bounded six-lesson trial authored with
local execution evidence and a required hosted journey**. Owner-requested scope recorded 2026-11-29. "Academy" is a working
product name, not a branding decision.
This is the extension of [PLAN milestone 2](../notes/academy.md#milestone-2--examples-become-guided-lessons),
not a replacement for existing lessons, examples, the editor, or the runtime
and simulator tracks. [Implementation PR #1875](https://github.com/CrispStrobe/brickwright/pull/1875)
adds the bounded trial and complete legacy catalogue validation. The
[initial qualification receipt](academy-trial/2026-11-29/qualification.json),
[composed qualification record](academy-trial/2026-11-29/composed-qualification.json)
and [content/usage notes](../curriculum/README.md) define exactly what was checked:
the original production build and 22 desktop browser scenarios, followed by
416 focused checks of that composition. The ordinary PR build repeats the
actual Academy journey on its own assembled application through its dedicated
Academy browser step. The broader browser matrix also retains this journey.
Its first composed run exposed a locale-remount failure: CAD teardown calls
ordinary VM Stop, which rebuilds the target array. The corrected ownership
guard binds the original Stage object instead, preserving legitimate Stop
and locale changes while rejecting a replacement project. The
[failure and regression receipt](academy-trial/2026-11-29/ci-locale-failure.json)
preserves that diagnosis; the final hosted journey remains a landing gate.
The corrected Stage identity passed the [actual production-browser journey](academy-trial/2026-11-29/hosted-production-qualification.json):
22/22 scenarios, 21 distinct fixtures, 32 real workers and zero page errors.
That run found two separate CI budget-policy failures; their narrow generated
registration and mutation-target [repair](academy-trial/2026-11-29/ci-budget-repair.json)
preserves the browser-qualified application bytes and existing budget rules.
Source admission covers original material and one exact 0BSD code excerpt.
The bounded EDU-6 continuation adds exact-current-pack recovery-file import:
explicit EN/DE preview and replacement, unverified imported history,
conservative assistance, transient-draft recovery and ownership/revision
checks at the durable write boundary. It uses the existing production browser
journey and does not expand the curriculum or qualify another runtime.
See [recovery behavior and limits](../curriculum/README.md#drafts-and-recovery).

On 2026-11-29, the owner explicitly requested more examples and lessons.
The [bounded foundations continuation](../lanes/2026-11-29-academy-foundations-expansion.md)
appends values/types, arithmetic precedence and string operations while
preserving all three original lesson records and their source assets. The
expanded pack contains six lessons and 27 activities: six predictions, nine
worked-example activities and twelve code tasks. Its 54 Python assets include
starters, solutions, controls and the separate optional reference, so this is
not a claim of 54 exercises. The new material has six distinct demonstration
programs and six code tasks with alternate solutions and incorrect controls.
English/German review states remain draft.

The local Node 22.23.5 and Node 24.22.3 Academy/Pico runs each pass 220 checks,
including actual Skulpt 1.2.0 worker execution of all 54 files; CPython 3.12.14 independently
matches the declared output of all 30 new files. The expanded production
journey defines 43 scenarios and 45 distinct fixtures, retaining the recovery
journey's original 25 scenarios and 21 fixtures; its hosted execution is still
required. A sealed predecessor-pack snapshot preserves existing browser
attempt history in current-format exports without treating historical checks
as current passes. Older downloaded backup envelopes are not migrated.
This owner-authorized authoring continuation does not stand in for novice
observation or proficient human language review, and does not complete EDU-9b.

Novice learner review, proficient human localization review, native/offline
qualification and broader CPython compatibility remain open; EDU-9a's complete
learning gate and the full course are not declared complete. This document
does not assert deployment or substitute for the final PR's hosted CI gate.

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
(see syllabus). First validate a three-lesson original-content browser slice
(EDU-9a), then a 12-lesson / 40-example / 60-exercise bilingual pilot
(EDU-9b), representative of modules 1–5. Both reuse canonical course IDs and
are included in, not added to, the eventual totals. A lesson is not a chapter heading, a localized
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

Initial inspection used the indexed baseline 5890b43a. The follow-up source
audit on 2026-11-29 checked main at
[af27aee9](https://github.com/CrispStrobe/brickwright/tree/af27aee947ff7fd292c03e5e7d5dcd7ed951b30e).
[PR #1855](https://github.com/CrispStrobe/brickwright/pull/1855) had already
merged as 8606edf9, including authored Code documents and owned console
execution. Reuse that landed infrastructure; Academy integration, canonical
CPython and platform qualification remain separate work. This is a source
audit, not a fresh full build or hosted app qualification. Recheck main,
pins, active claims and tests before implementation.

| Existing surface | Observed shape | Extend without losing |
| --- | --- | --- |
| [guided-lessons.jsx](../overlay/scratch-gui/src/components/gui/guided-lessons.jsx) | Static imports of core JSON and waves, search/depth filters, local EN/DE copy, prerequisite IDs, one lesson's example, hints, manual or DOM-event checkpoint completion | Existing drawer, keyboard/touch use, direct lesson links, exact legacy IDs, localized text, honest manual vs observed evidence |
| [language wave](../overlay/scratch-gui/src/components/gui/lesson-waves/languages-3.json) | Concept lenses on a shared example with runtime-specific cautions | Language-neutral concept IDs plus dialect-specific objectives; no forced conversion |
| [gui.jsx](../overlay/scratch-gui/src/components/gui/gui.jsx) | Existing lesson project-open event and result; shared Code/Circuit routes | Open exact exercise/example via existing project admission, with failure/retry, dirty-work confirmation and target ownership |
| [lessons.test.mjs](../test/lessons.test.mjs) | Global checks read core plus seven waves; the UI also loads CP1, Logikus and CARDIAC (23 more lessons). Dedicated wave tests exist, but these lessons miss the global catalogue checks | First validate exactly the production catalogue, including Logikus preset routing and CP1 observables; then move UI and CI to one index/loader in EDU-1/2. Preserve dedicated behavior tests |
| Existing examples and Codex curriculum | Example manifests, trail/chapter/station hierarchy; supplier-owned gallery synced by scripts | Reference exact existing assets, do not duplicate or silently alter upstream gallery; use ordinary project entry points, separate authored console examples from circuit placeholders |
| Existing lesson technical reviews | Detect whether named benches can produce claimed observations; readiness arms rather than completes measurement | Execute and verify actual Python examples, task solutions and incorrect controls; preserve distinction between availability, actions and evidence |
| Existing progress | Local storage keyed by lesson ID and version; method and time per checkpoint | Import lazily/idempotently without declaring assessment success; keep original stored data until migration is verified |
| [code-execution-session.js](../overlay/scratch-gui/src/lib/code-execution-session.js) and [workers](../overlay/scratch-gui/src/lib/code-execution-workers.js) | Owned worker session, run IDs, bounded output, timeout, input protocol, cancellation; explicitly not a security sandbox | Reuse execution/session ownership; extend via scoped adapters, no duplicate editor or worker lifecycle |
| Authored-source integration on main via [#1855](https://github.com/CrispStrobe/brickwright/pull/1855) | Authored language/text, revision, runtime, target, projections and diagnostics; owned console execution | Extend the landed contract with Academy attempt ownership; coordinate remaining R/LP owners, preserve exact visible source and refused conversions, qualify each course route |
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
invalidate previous evidence. Each translation records the semantic source
revision it was reviewed against. A changed prompt, hint, answer or rubric
can invalidate evidence in one locale even when the program is unchanged.
Language of prose (locale) is distinct from
programming language, dialect, execution profile and target. Locale fallback
is explicit and visible, not quietly counted as a completed translation.
Required public core locales: EN and DE, including hints, feedback, accessible
labels and source/modified notices. Code identifiers should stay coherent
across locales; do not translate source comments in a way that removes notices.

| Entity | Minimum contract |
| --- | --- |
| Course/pack | ID, version, localized title/summary, audience/depth, modules, learning paths, license policy version, minimum compatible app/schema, pack digest, offline assets |
| Module | Ordered units/lessons, objectives, prerequisites, optional extension paths, progress weighting |
| Lesson | Stable ID/version, typed concept and lesson references, objectives, estimated time, domains/depth, age guidance (advisory), locale content, ordered activity refs, optional bench/project link, provenance refs |
| Concept | Stable shared ID, precise outcome, prerequisite IDs, language-specific refinement IDs, associated misconceptions and evidence |
| Activity | ID/version, discriminated kind, localized text/hints/feedback, assumed/taught/assessed concepts and supplied scaffolds, asset refs, assessment spec or manual observation, completion policy, provenance per component |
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
  "requiresConcepts": ["programming.values"],
  "recommendedLessons": ["python.intro.values.types"],
  "minutes": 12,
  "execution": {"language":"python","profile":"python3-console"},
  "content": {"en":"assignment.en.md","de":"assignment.de.md"},
  "activities": [
    "python.intro.variables.assignment.predict",
    "python.intro.variables.assignment.example",
    "python.intro.variables.assignment.modify",
    "python.intro.variables.assignment.independent"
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
Record qualification per (pack revision, execution profile, runtime artifact,
host/platform, online/offline mode). A passing browser slice does not admit a
native WebView or offline package. Profile limits distinguish enforced,
best-effort and unavailable controls: a watchdog is not a guaranteed memory
ceiling. Require only enforceable controls for the declared trust model,
and refuse a route when a necessary restriction is unavailable.

CPython prerequisites: qualified worker ownership and authored-document
source revision; actual app and web/native WebView qualification; input
(including non-isolated browser limitations — the probe did not implement
transparent live synchronous Pyodide input there), files/stdlib imports,
Stop/reset/cancellation, pinned runtime/package admission and offline
packaging. In the pilot, only publish explicitly supported fixtures; block
an activity with unmet capabilities instead of substituting an async host
API for standard input without explanation. Build on merged PR #1855 and
coordinate remaining runtime and supplier conversion lanes. Run must execute exact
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

The assessment adapter explicitly maps the current session outcomes
`completed`, `error`, `output-limit`, `timeout`, `stopped` and `unavailable`.
Cancellation, truncated output and infrastructure failures never pass a
behavior check. An expected-exception task passes only for the declared
learner-code exception, not any error from runtime startup, import policy
or the grader. The request also identifies the immutable grader, fixture
and dependency revisions; evidence is bound to that complete environment,
not merely a task name and source string.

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
CPU/wall time, output, supported memory/import controls and file size/count, interrupt/cancel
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
Assistance is an independent field (hint stage and solution revealed), not
a mutually exclusive pass/fail state. Keep assisted success visible without
equating it to an unassisted transfer task. Track user choices and attempt
revisions independently of canonical content.
A conceptual progress record has pack/course/lesson/activity stable IDs,
content and assessment versions, locale and reviewed translation revision,
grader/runtime/fixture identities, attempted source revision, status, completion
method, assistance, timestamps, case summary, optional learner artifact and concept
evidence. Completion is not mastery; use evidence from independent tasks,
and show what is and is not assessed. Shared concepts can suggest a faster
second-language path without claiming language-specific mastery.

Local-first structured storage (IndexedDB candidate, native compatibility
to qualify); migrate old localStorage keys idempotently; keep previous
records until verified, preserve manual versus observed. Migrate typo-only
edits without destroying valid progress; explicit invalidation on substantive
assessment or localized task-meaning changes, preserve old attempts and show
reassessment needed. Record success separately from storage durability:
quota exhaustion, private browsing, interrupted transactions, conflicting
tabs and pack removal must not silently discard drafts or certify a save.
Provide recovery/export when durable storage cannot be established.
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

Apply the gates below to the declared release, platform and features.
An unsupported native/offline route or unproved mixed-source export remains
explicitly unqualified; it does not prevent a scoped original-content
browser trial, and the trial cannot claim that missing qualification.

| Gate | Required positive and negative evidence |
| --- | --- |
| Schema/index | One production index; all references/IDs/locale assets resolve; reject duplicate, cycle, missing/corrupt pack and unsupported schema |
| Licensing | Approved immutable source, component rights and evidenced permitted license choice; every selected AND term passes, an allowed OR branch is explicit; reject unapproved/ambiguous assets and missing notices; all distribution surfaces retain exact obligations |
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
| EDU-1 | EDU-0; curriculum data/build, not runtime | Minimum schemas, shared concepts, source records and deterministic index exercised by real pilot activities; reject fixtures. Expand pack tooling as the slice needs it. Include one non-Python contract fixture, not another course. |
| EDU-2 | EDU-1; legacy renderer/loader | Adapter preserves legacy IDs, routes, hints, events, EN/DE and existing progress; old lesson tests plus migration/real UI. |
| EDU-3 | Minimum EDU-1; legacy non-regression, full EDU-2 adapter before unified catalogue migration | First lesson/editor route, then course/module navigation, search and mobile/accessibility; no eager runtime load. |
| EDU-4 | R1/R2/LP1/LP2 coordination; use existing runtime ownership | Course-owned exact source and runtime profile, input, Stop, Reset, output, save/reopen; platform/capability refusals; canonical CPython gate. |
| EDU-5 | EDU-1/3/4; assessment | First prediction plus stdout/behavior check with positive, alternative, incorrect, timeout and ownership controls; add trace/Parsons/callable and other formats after the first learner slice. |
| EDU-6 | EDU-3/5; EDU-2 for legacy migration | First durable drafts, versioned attempts and reopen/export/recovery; then fuller migration, import/reset and review recommendations. No false pass or silent overwrite. |
| EDU-7 | EDU-1/3; provenance/exports | Attribution visible in context, per-file notices, code copy/save/export, pack and app notices; removal/mixed-license mutation fails. Required before external content publication. |
| EDU-8 | EDU-1/7; import tools only | Reproducible pinned notebook/Markdown/exercise adapters, manifest mapping, quarantine/untrusted content validation; no blind mass copying. |
| EDU-9a | Scoped EDU-1/3/4/5/6/7 contracts, legacy non-regression, one admitted browser/profile | Three original canonical lessons: output, expressions and assignment; EN/DE, exact source, prediction/check, Stop, wrong/stale-result rejection, save/reopen and local notices. No input, importer or full activity catalogue dependency. Observe novice use before expanding. |
| EDU-9b | EDU-9a feedback addressed; required EDU-2–7 scope; EDU-8 only for assets actually imported | 12 canonical lessons / 40 examples / 60 tasks, EN/DE, representative of modules 1–5. Named prerequisite scaffolds, honest evidence, input and learner transfer checks; publish browser/native/offline and mixed-source distribution results separately. |
| EDU-10 | EDU-9b learner/evidence gates; independent content lanes by module | Core modules 1–14: 89 lessons / 313 examples / 440 tasks / 12 projects budget; objectives, bilingual reviews, assessment and release-profile receipts. |
| EDU-11 | EDU-10 | Intermediate modules 15–16; core plus intermediate budget 102 lessons / 360 examples / 500 tasks / 14 projects. Full pack regression and coverage; elective counts remain separate. |
| EDU-12 | EDU-9b, relevant runtime/game/device/simulator gates | Optional modules 17–18 add 12 lessons / 40 examples / 50 tasks / 2 projects; only combined accepted EDU-10/11/12 achieves 114/400/550/16. Real target/API evidence, simulated vs physical separated. |
| EDU-13 | EDU-9b core contracts stable; coordinate J/LP/ACK tracks | A second-language pilot (propose JS, or C/BASIC if justified) using the same concepts, schema, UI, grading and provenance; demonstrate no Python-only engine assumptions. |

EDU-9a/9b refine EDU-9; they do not add corpus quotas or another full phase.
The owner-requested six-lesson continuation above is an intermediate authoring
slice using reserved syllabus IDs. It does not change either lane's completed
learner-review criteria or declare the twelve-lesson beta accepted.
Deliver the minimum contracts together in a small vertical change rather
than completing every service before meeting a learner. The canonical IDs
and pilot mapping are in [the syllabus](PYTHON-CURRICULUM.md#7-staged-pilot-edu-9a-and-edu-9b).
EDU-1/7 can establish intake infrastructure while runtime qualification
proceeds; original pilot materials can be authored against draft schemas
after their publication license is decided. No external asset is admitted
until source-specific clearance and its actual distribution paths work.
EDU-8 is not a dependency of original authoring. Native/offline and
mixed-source gates remain open until qualified, but do not prevent a
properly labeled original-content browser trial. EDU-12 is not a blocker
for shipping the hardware-independent core. Publish modules independently
with a coherent tested prerequisite graph and one shared syllabus.

### First bounded implementation opportunity

Before introducing the new schema, close the legacy catalogue coverage gap
identified in section 2. A test-only slice can resolve the static JSON
imports actually spread into `guided-lessons.jsx`, fail closed on an
unrecognized source shape, and validate all 102 currently loaded lessons.
Do not infer publication from every file present in `lesson-waves/`.
Preserve Logikus's legitimate preset route and CP1's explicit observation
vocabulary. Add cross-wave duplicate/dangling/cycle negative controls and
retain dedicated wave tests. This gives EDU-2 a reliable regression baseline
without changing the UI, runtime, supplier pins or legacy progress.
The separate defect detector has another catalogue list and specialized
bench assumptions; consolidate it only after reviewing those assumptions.
This proposed implementation still requires the protocol's merged claim.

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
