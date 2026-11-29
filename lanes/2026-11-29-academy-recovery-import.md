# Academy recovery import — 2026-11-29

- Owner: Codex, continuing the owner's merged Academy work.
- Status: CLAIMED.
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
