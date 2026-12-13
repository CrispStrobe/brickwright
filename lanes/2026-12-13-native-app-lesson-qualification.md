# Qualify BASIC program families on the native application integration

- Owner: Codex native app integration continuation.
- Branch: `feat/native-app-contracts`, Brickwright PR #2759.
- Base: `43fc3d6c141a03e13ddf742d1fe782b77995b57f`; PR head `308a01b112b521ee4cfbd6490fbedf3a83b78c01`.
- Status: CLAIMED
- Scope: repair stale assertions about the compiled BASIC examples in `test/basic-example-execution.test.mjs` and any directly related obsolete lesson/route assertions in the production and integration test suites identified by this run. Include targeted controls that verify each admitted family, its distinct programs and its actual compiler output. This excludes the browser smoke harness, product examples, target selection, supplier pins and workflow selection.
- Evidence: [production job](https://github.com/CrispStrobe/brickwright/actions/runs/49172188481/job/151270120098) observed 24 rather than 12 lessons for each of PyBadge and SDL. Check each subfamily without dropping or bypassing any existing program. Require focused fixture and regression checks plus fresh PR qualification.
