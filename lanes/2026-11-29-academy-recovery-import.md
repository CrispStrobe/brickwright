# Academy recovery import — 2026-11-29

- Owner: Codex, continuing the owner's merged Academy work.
- Status: DONE — bounded implementation prepared on this branch; final hosted
  qualification and reviewed landing remain required.
- Base: `a3cd231a4584e37334d73a0432a03cde49ab2453`.
- Isolation: one dedicated checkout and `lane/academy-recovery-import-20261129` branch.
- Scope: bounded EDU-6 recovery for the existing three-lesson trial.

## Change and boundaries

Make downloaded Academy recovery JSON usable through an explicit, localized
preview and confirmation. Admit only the supported schema, canonical activities
and exact current pack/provenance. Restore learner drafts without executing
them or treating imported history as a current passing result. Preserve
assistance and attribution, live storage revision checks, existing Code work,
and recovery on refusal. Validate asynchronous ownership at file reading,
confirmation and the durable write boundary.

Own a new Academy recovery helper, directly necessary changes to
`overlay/scratch-gui/src/lib/academy-{progress,export,ui-text}.mjs`,
`components/tw-pseudocode/academy-panel.{jsx,css}`, and only Academy imports,
handlers and props in `components/tw-pseudocode/pseudocode-importer.jsx`.
Keep matching tracked `packages/scratch-gui/src/**` twins identical.
Own focused `test/academy-*.test.mjs`, necessary matching test helpers,
the existing `scripts/verify-academy-browser.mjs` journey, and bounded
`curriculum/README.md` / Academy status documentation.

Cowgol PR #1865's methods, menus, compilers and workflow work are excluded.
Shared execution internals, supplier pins, generated curriculum content,
legacy progress, unrelated CI gates and the lesson count stay outside this
lane. No source admission or new runtime/platform claim is added.
Novice observation and proficient human EN/DE review remain open before
corpus expansion.

## Qualification

- Strict size/schema/pack/provenance and canonical-ID rejection; malformed,
  future, incompatible, forged, oversized and unexpected input controls.
- Explicit conflict preview; cancellation preserves current work. Imported
  history remains visibly unverified; assistance cannot silently disappear.
- Live revision CAS, pending-save ordering, edit/close/locale/project changes,
  competing-tab writes and storage denial/quota controls. No false saved state.
- Actual download/import/reopen/fresh-check journey through the existing
  production browser proof in English and German; preserve prior Code and
  all existing trial scenarios.
- Focused Node controls locally; webpack and heavy builds only in existing
  automatic GitHub Actions. Finalize the candidate and this claim together;
  no duplicate dispatch, unchanged-failure retry or weakened gate.
- Preserve the full Git tree and every unrelated path; incremental remote
  checkpoints and normal guarded PR landing.

## Implemented continuation and evidence boundary

The implementation adds strict same-pack recovery admission, a bilingual
preview with explicit draft conflicts, optional current-work download and
restoration through the existing Code workspace. Imported check claims remain
unverified history; current feedback requires a fresh owned assessment.
Local assistance is preserved, incoming history is deduplicated within the
existing retention bound, and oversized drafts retain the session-only warning
and full recovery export.

The durable write checks the live owner under the existing Web Lock. Successful
readback and publication occur in the same synchronous turn; ordinary pending
draft saves and locale handoffs share the serialized save task. Cancellation,
invalid UTF-8/JSON, incompatible records, another tab, newer edits, replacement
projects and failed storage have dedicated controls.

The local executor became unavailable during this lane. Before the outage,
the unchanged editor harness ran 29 baseline cases successfully and two cases
failed only because their source files had not yet been materialized; those
files were recovered, but no successful rerun is claimed. Implementation was
preserved and completed through immutable Git objects in the same isolated
branch, with base-tree and mirror identity checks. Supplemental pure V8 checks
are development checks, not Node/browser qualification.

The final candidate includes focused recovery/progress/composed-editor tests
and extends the existing actual production browser journey. Its automatic
GitHub Actions outcomes are the qualification authority and must be inspected
before landing. No local webpack build, alternate runtime, missing test result,
novice observation or human language review is claimed.
