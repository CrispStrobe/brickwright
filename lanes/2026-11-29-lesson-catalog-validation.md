# Production lesson catalogue validation — 2026-11-29

- Owner: Codex, preparing the first bounded step from the owner's Academy-plan audit.
- Status: DONE — implementation and focused qualification are included in
  [PR #1875](https://github.com/CrispStrobe/brickwright/pull/1875); landing is
  subject to the normal final-head GitHub checks.
- Base: `af27aee947ff7fd292c03e5e7d5dcd7ed951b30e`.
- Isolation: a dedicated checkout and branch, with guarded non-force publication.

## Problem and boundary

The current guided-lessons UI loads 102 lessons from the core catalogue and
ten waves. The generic catalogue suite reads only 79 lessons from the core
and seven waves. CP1, Logikus and CARDIAC have dedicated tests, but their
23 lessons are outside those global checks.

Add one source-aware global catalogue gate before Academy schema migration.
The gate must read exactly the JSON catalogues used by the production UI,
in production order, and reject an unsupported aggregation shape. It must
not execute JSX or infer publication from every file in the wave directory.

## Owned paths

- New `test/guided-lesson-catalog.test.mjs`.
- New `test/helpers/guided-lesson-catalog.mjs`, if a helper is needed.
- This claim file for status and verification receipts.

Existing `test/lessons.test.mjs` and dedicated wave tests remain independent
regression evidence. Production UI, lesson data, progress, runtime/worker
code, source conversion, supplier pins, package mirrors and workflows are
outside this claim. The separate lesson-defect detector's bench assumptions
and third catalogue list need their own scoped follow-up.

## Acceptance and qualification

- Resolve only supported static JSON imports and the actual catalogue spread
  expression; preserve order, reject unresolved or duplicated sources, and
  fail explicitly if production aggregation changes shape.
- Validate global IDs, references, bilingual guidance and prerequisite DAG.
  Preserve the existing schema-v1 core/wave shape rather than requiring
  new schema fields on legacy wave documents.
- Validate example-backed routes against the shipped gallery. Validate
  Logikus preset routes against its real preset registry. Recognize the
  existing CP1 observation contract without treating a run as mastery.
- Include negative controls for an omitted/unresolved or duplicated source,
  cross-wave duplicate lesson ID, dangling prerequisite, cycle, unsupported
  event, and invalid gallery/preset reference.
- Run the focused gate, existing CP1/Logikus tests, and confirm automatic
  discovery in the fast source-test set. Run dependency-requiring tests
  with their pinned dependencies when applicable; label missing execution
  evidence explicitly and retain inherited failures.
- Follow the repository's normal exact-head qualification and landing rules.
  Release the claim with the implementation commit and available receipts.

## Implementation receipt

The claim was merged in PR #1873 before implementation. The new source-aware
helper reads every production catalogue in its declared order: 102 lessons
across the core and ten waves. It checks the global ID/reference/prerequisite
graph, bilingual guidance, real gallery/preset routes and admitted observable
events. Negative controls cover catalogue omissions and unsupported shape,
duplicate IDs, cycles, dangling references, unsafe paths and invalid routes.

The catalogue, CP1 and Logikus set passes 21 tests; the existing generic
lesson suite also passes all nine tests with the pinned dependencies. The
new file is discovered by the normal fast suite. Academy changes to the
production drawer are owned by the separately merged original-trial claim.
The final [focused-test receipt](../docs/academy-trial/2026-11-29/focused-tests.log)
contains this gate in the 190-check combined run. No catalogue migration,
learner mastery or platform/runtime qualification follows from this gate.
