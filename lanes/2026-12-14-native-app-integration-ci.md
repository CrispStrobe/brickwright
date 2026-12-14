# Qualify native app CI coverage, route contracts and supplier evidence

- Owner: Codex native application integration, PR #2759; branch `feat/native-app-contracts`.
- Base: `4be2f9a4482b75f5712b2cb8493e6de9c6d70a12`.
- Status: DONE — scoped repairs prepared; full integrated qualification still required.
- Scope: refresh generated CI workflow census records for the new Arcade Linux workflow using its actual hosted run. Repair compiler, gallery, platform and machine profile assertion fixtures exposed by the integration run (including the affected machine-manager UI fixture, device-only branch guard, Calliope and 6502 compiler example route tests); qualify the static board provenance from the existing vendor integration and tracked mirrors. Reconcile integration test fixtures with shipped routes; no weakening gates, broadening thresholds, changing physical wiring or overlapping the separate DOS supplier integration.
- Evidence: [integration run](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030). Exercise the affected assertions and their negative controls, confirm every provenance origin, require fresh selected integration CI before merge. Separate implementation regressions remain with their feature owners.

The unmodified CI census generator used five eligible GitHub observations
on this PR branch (three successful Linux jobs, two skips); the 54 prior
workflow records and 516 runs were preserved. Its check and all 12 census
tests pass. The workflow reader misses the numeric job ID in stepsInFile;
the four named steps independently matched the three successful jobs.
The archive contains the new workflow as observed, not edited samples.

The offline static admission verified matching source blobs and modes at
both supplier revisions. The three DOS build inputs and retained image are
unchanged. All 11 provenance tests pass; only bwBoardPin changes in five
tracked files. This does not waive the separate repository-wide pin history
gate, which reports historical manifest, CUI, SB3 and 386 receipt conflicts.

The Eater board supports direct C and LLVM-MOS, the generic W65C02 target
direct C only. All three route, catalogue and circuit tests pass, preserving
the twelve cc65-specific program checks. Calliope and device-only fixtures
exercise the actual sensor and missing-circuit decision. Machine manager
fixtures use correct media slots, declared sizes and canonical ID order.
All 99 tests (25 Calliope, 6 device-only and 68 Machines) passed without
skips, and four deliberate duplicate-decision mutations were rejected.
