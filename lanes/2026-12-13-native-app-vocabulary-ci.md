# Refresh Arcade vocabulary provenance for native-app qualification

- Owner: Codex native application contracts integration task.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: `5988ab452dd6a4c10c871cf9ed1361f482ff9bcb`.
- Status: DONE; included in PR #2759 for final hosted qualification.
- Scope: regenerate only `docs/generated/ARCADE-AUTHORING-VOCABULARY.md` with the existing official generator. The selected vendor-freshness job on PR #2759 finds its stale supplier-pin header.
- Cause: `281de51253b239223d751d8dec01460dd03b6b40` advanced sb3-creator to `204cfc87e4f160f7c22103ee7c1c1665297bbf39` without regenerating the document. All 451 vocabulary rows and the 446 canonical-form count are unchanged.
- Boundaries: no supplier source, pin, vocabulary table, generator, test or CI changes.
- Qualification: the existing complete-output `--check` passes. Independent comparison confirms a one-line-only generated delta, with all 451 vocabulary rows unchanged. The selected vendor-freshness gate remains unchanged for final hosted qualification.
