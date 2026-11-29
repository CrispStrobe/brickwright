# Academy browser budget registration repair — 2026-11-29

- Owner: Codex, completing the owner's approved Academy implementation and landing.
- Status: DONE — bounded registration and mutation-target repair; final-head
  automatic qualification remains required before landing in PR #1875.
- Base: `82b5afda0b31b43a225aa823c303f30ed01b549b`.
- Isolation: the existing dedicated Academy checkout and implementation branch.

## Observed failure and exact scope

PR #1875 head `3ba5d74bba00b453d54c5e82bd57f1560ddd2c0f` passed its
production Academy browser journey (22/22 scenarios, 32 real workers,
zero page errors). Unit shard 6 of Build run `46249388126`, job
`141304754303`, then reported two budget-policy test failures:

1. The conditional `Browser gate — Academy Python trial` has no entry in
   `docs/generated/browser-gate-readings.json`. Run the existing unchanged
   `scripts/gen-gate-budgets.mjs --register` producer. Own only the Academy
   entry; it starts with zero readings and an explicitly provisional budget.
2. `test/browser-gate-budgets.test.mjs` mutates the first workflow-wide
   `BW_STEP_BUDGET_MIN`, which is now the earlier ordinary-build Academy step.
   Select an actual parsed managed browser-gate handoff for this mutation.
   Preserve the assertion that exactly one named correction is detected.

This addendum owns that generated Academy registration, the narrow mutation
anchor repair, focused verification, Academy evidence/status documentation
and this claim. It does not change the generator, derivation, timeouts,
allowances, existing measurements, workflow conditions or browser assertions.
The ordinary-build passing duration is not a measured reading for the
separate conditional browser-shard step.

## Completion

Reproduce both failures; generate the single honest registration; repair
the mutation target; pass the unchanged budget assertions and related CI
controls. Preserve the successful production-browser evidence. Release this
claim in the corrected implementation checkpoint and require its normal
automatic final-head qualification before landing. No unchanged failed run
is rerun and no duplicate workflow is manually dispatched.

Both failures reproduced (six controls: four passed, two failed). The
unchanged producer added exactly the Academy zero-reading entry; removing
that generated block restores every prior readings byte. All 263 earlier
entries, workflow bytes, generator, budgets and browser assertions remain
unchanged. The managed-gate mutation still requires exactly one correction
and now names its selected gate. Six budget controls, 31 related controls
and the expanded 416-test focused group pass with zero failures or skips.
See [the CI repair receipt](../docs/academy-trial/2026-11-29/ci-budget-repair.json)
and [the actual production-browser evidence](../docs/academy-trial/2026-11-29/hosted-production-qualification.json).
