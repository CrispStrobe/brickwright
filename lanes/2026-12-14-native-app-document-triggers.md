# Rebuild when compiled app inputs change

- Owner: Codex native app integration, PR #2759.
- Branch: `feat/native-app-contracts`; base `02573014a03921ae91e172489f55588e6266b4fa`.
- Status: CLAIMED
- Scope: add the two proven input documents to the push include list in `.github/workflows/build.yml`, with no other change to job selection, permissions or tests. Verify the existing doc-trigger detector against both files and both call sites.
- Evidence: [unit group 2](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030/job/151270556410) test 276, referring to ARCADE-LINUX-AOT-PROBE.md and CRISPLIB-CIRCUIT-QUALIFICATION.md.
