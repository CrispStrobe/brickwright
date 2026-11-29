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

The local executor became unavailable during the initial implementation. Before the outage,
the unchanged editor harness ran 29 baseline cases successfully and two cases
failed only because their source files had not yet been materialized; those
files were recovered, but no successful rerun was available at that checkpoint. Implementation was
preserved and completed through immutable Git objects in the same isolated
branch, with base-tree and mirror identity checks. Supplemental pure V8 checks
are development checks, not Node/browser qualification.

The final candidate includes focused recovery/progress/composed-editor tests
and extends the existing actual production browser journey. Its automatic
GitHub Actions outcomes are the qualification authority and must be inspected
before landing. No local webpack build, alternate runtime, missing test result,
novice observation or human language review is claimed.

## Integration and Node qualification continuation — 2026-11-29

Local execution recovered. All six Academy suites passed on the original
recovery candidate `c18705743419662987566b7f6d04a214d1e382a7` with Node
`22.23.5`: **146 tests passed, zero failures or skips**, including all 55
composed editor cases and all 12 recovery-helper cases. The five non-editor
suites also passed 91 tests on Node `24.22.3`. These are actual Node test runs,
using the unchanged repository loader and fixtures. The editor fixture used
JSZip `3.10.1`, with its direct dependency versions matching the root lockfile;
this does not claim a complete GUI dependency install or a production build.

Remote `main` then advanced from `ffa80851a2a8b8e329dce8447b9c9490df16118d`
to `e50734a73ef7c21df91cdcb3d98a01bf427e62bb`, adding the Pico aborted-preparation
takeover fix and its ownership regression. This continuation merges that
executable update normally. The Academy implementation remains byte-identical
to the reviewed recovery candidate; the incoming Pico source and test remain
byte-identical to `main`.

The combined tree passed **157 tests with zero failures or skips** on Node
`22.23.5`: the 146 Academy tests plus all 11 Pico ownership cases, through:

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs \
  test/academy-*.test.mjs test/pico-sim-run-ownership.test.mjs
```

The Pico fixture controls emulator boundaries; this is not firmware or GPIO
qualification. The existing automatic GitHub Actions set must qualify this
combined head, including webpack and the real Academy browser journey, before
landing. The earlier recovery run is not substituted for combined-head proof.
No workflow, supplier pin, timeout, budget or qualification gate was changed.
