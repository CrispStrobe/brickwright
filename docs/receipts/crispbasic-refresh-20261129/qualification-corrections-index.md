# Integration qualification: preserved original failures and corrections

The original PR1894 head `30cd6ac08cbbd7be46cc37df3e959bdd56a67fc9` failed its selected integration qualification. These receipts preserve the complete original evidence; later source corrections do not turn an older failed run into a pass. No manual rerun, dispatch, cancellation or expanded coverage label was used to obtain these records.

## Original hosted results

| Run | Observed result | Complete receipt |
|---|---|---|
| [Selected Build 46282431514](https://github.com/CrispStrobe/brickwright/actions/runs/46282431514) | 19 jobs: 5 success, 9 failure, 5 skipped; 15 selected jobs included one dependency-blocked Arcade gate. Unit totals: 18,974 tests, 18,902 pass, 38 fail, 20 skip, 14 TODO, 0 cancelled. | [Terminal report](original-build-30cd-terminal.md), [17 raw job logs](original-build-30cd-job-logs.tar.gz), [original unit-3 artifact ZIP](original-build-30cd-unit-shard-3.zip) |
| [CrispBASIC 46282415778](https://github.com/CrispStrobe/brickwright/actions/runs/46282415778) | Compiler/native/runtime checks passed. Integration: 442 tests, 430 pass, 11 portable fixture-construction failures, one expected identity skip. Production and portable dependants did not execute. | [Terminal report](pr1894-crispbasic-failed-46282415778.md), [full evidence archive](pr1894-crispbasic-failed-46282415778.tar.gz) |
| Seven supporting workflows at the original head | All selected supporting jobs passed. The archive distinguishes actual full-app behavior from authored component-shell and source checks, and records intentionally unselected jobs. | [Supporting evidence](pr1894-support-30cd6ac0.tar.gz) |
| [Portable-fixture correction push 46283611640](https://github.com/CrispStrobe/brickwright/actions/runs/46283611640) | Seven jobs passed. Full integration: 441 pass plus one expected identity skip. Production: 14/15 scenarios passed; the controller-list journey timed out because its Code-help surface was closed. | [Terminal report](push-b6e2-crispbasic-46283611640.md), [all eight full job logs and both original artifacts](push-b6e2-crispbasic-46283611640.tar.gz) |

The selected Build's successful webpack output and emitted artifact are not Arcade admission: its producer job failed, so the dependent Arcade journey never ran. The earlier source's Arcade results are not transferred to this head.

## Independently saved source corrections

- Portable fixture signatures: `b6e2fb234c50558e49430c6b66f67d7cf3aa90d0`; all original eleven assertion bodies retained.
- Same-commit reusable workflow admission: `956a540e1bc0401b5ee1ba48bb9667e7c20f56f4`; external actions still require full commit SHAs. [Complete baseline/after guard and nineteen-mutation proof](fetch-pinning-956a540e-evidence.tar.gz).
- Six current editor fixtures: `5e9aeff5d878adc4f020c62de5766aa0d0b767f5`; [127/127 after, original failures and setup limits](editor-fixture-qualification-20261129.md).
- Current operation notices: `2fbed4cf6290e431401a61cd3435b150f7de59e2`; [41/41 after, two original product failures, old-producer negative controls](current-status-notices-qualification-20261129.md).
- Node workflow contract: `99b3bdb41999a5838419f15af2030148632585d3`; [exact runtime policy and complete evidence](node-runtime-contract-correction.md). Package floor remains Node22; source/build jobs explicitly use24 and unit jobs22.
- Public Code-help interaction and localization/reference guards: `47d681a09e3417d17275ea8f5f06285f2fa959ab`; focused53/53 before incorporating the newer main branch.
- New main incorporated at `719bb0717e09c926d1ed5c682942cfaf32b43939` by `90bf5338e191d74389c0b823e4b601d0bd8fcf97`. The two resolved source conflicts passed29/29. This is an integration checkpoint, not a claim of final hosted qualification.

The final combined candidate still requires its own complete selected qualification. Counts above describe specific commands and overlap; they must not be added into a single total. No physical-board execution, signed desktop release, or release-path qualification is established by these records.
