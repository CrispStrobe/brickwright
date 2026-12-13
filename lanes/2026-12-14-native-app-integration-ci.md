# Qualify native app CI coverage, route contracts and supplier evidence

- Owner: Codex native application integration, PR #2759; branch `feat/native-app-contracts`.
- Base: `4be2f9a4482b75f5712b2cb8493e6de9c6d70a12`.
- Status: CLAIMED
- Scope: refresh generated CI workflow census records for the new Arcade Linux workflow using its actual hosted run. Repair compiler, gallery, platform and machine profile assertion fixtures exposed by the integration run (including the affected machine-manager UI fixture, device-only branch guard, Calliope and 6502 compiler example route tests); qualify the static board provenance from the existing vendor integration and tracked mirrors. Reconcile integration test fixtures with shipped routes; no weakening gates, broadening thresholds, changing physical wiring or overlapping the separate DOS supplier integration.
- Evidence: [integration run](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030). Exercise the affected assertions and their negative controls, confirm every provenance origin, require fresh selected integration CI before merge. Separate implementation regressions remain with their feature owners.
