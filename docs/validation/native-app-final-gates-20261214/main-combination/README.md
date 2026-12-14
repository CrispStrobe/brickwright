# Combined main source qualification — 14 December 2026

The complete Robot and Pico 2 catalog source run passed **376/376 tests** after
integrating main through `df76e896e4bda4259b6415da0cbbb113f048e8f4`. It reported
zero failures, skips, TODOs, cancellations, and raw stdout bytes. This is local
execution on the uncommitted merge from observed local head
`0c59566f9d92b2df5cae9cf29469b61d6fa026fd`; those local observation IDs need not
occur in the final published ancestry.

## Measured scope

This observation still used Board `c584734bbe72fc962e8a089b7de97614262afad9` and
Circuit UI `e14d901fe8058b01e33a25c832c673b2516abcbc`. It precedes the combined
supplier adoption. It qualifies the seven complete files below, including the
merged Robot Start/Stop ownership and Pico 2 catalog routes. It does not record
Pico 2 firmware execution, physical-board qualification, final installed-package
provenance, or a hosted landing verdict.

| Complete test file | Passed |
| --- | ---: |
| `test/robot-editor-menu.test.mjs` | 4 |
| `test/robot-lab-connection-pane.test.mjs` | 64 |
| `test/robot-lab-runtime-handoff.test.mjs` | 18 |
| `test/robot-lab-example-preparation.test.mjs` | 169 |
| `test/bw-sim-manual-jog-pane.test.mjs` | 44 |
| `test/robot-lab-run-connection.test.mjs` | 65 |
| `test/crisplib-circuit-example-catalog.test.mjs` | 12 |
| **Total** | **376** |

[Successful TAP](qualified.tap) · [Per-file census](qualified.census.json) ·
[Command, tools, supplier pins, and source identities](../../../receipts/2026-12-14-native-main-robot-pico2-qualified-inputs.json)

## Initial prerequisite failure

The [initial invocation](initial.tap) passed 332 cases from six files. The
manual-jog file failed during initialization because `@babel/core` was absent,
before its tests were defined. Its [census](initial.census.json) therefore has
332 passing cases and one file-level failure. The
[initial input record](../../../receipts/2026-12-14-native-main-robot-pico2-initial-inputs.json)
is retained.

The complete rerun used existing `@babel/core` 7.26.0 and `@babel/preset-react`
7.25.9 packages, matching the exact GUI lock versions, through a temporary
`NODE_PATH` directory. No product or test source changed. Node was v24.24.0;
all 18 recorded local source hashes remained stable during the run. The input
receipt records prerequisite package and entrypoint hashes, and the original
command and environment with public path placeholders.

The command ran serially, with no test-name filter:

```sh
node --test --test-concurrency=1 \
  --test-reporter=tap --test-reporter-destination=stdout \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination=docs/validation/native-app-final-gates-20261214/main-combination/qualified.census.json \
  test/robot-editor-menu.test.mjs \
  test/robot-lab-connection-pane.test.mjs \
  test/robot-lab-runtime-handoff.test.mjs \
  test/robot-lab-example-preparation.test.mjs \
  test/bw-sim-manual-jog-pane.test.mjs \
  test/robot-lab-run-connection.test.mjs \
  test/crisplib-circuit-example-catalog.test.mjs
```

## Previously measured input identity

The [path-by-path comparison](unchanged-inputs.json) found **182/182** recorded
ROM paths unchanged: 163 source/harness inputs and 19 qualified test files.
All three recorded matrix/HTTP sources also match: the compiled-matrix test,
Wasm HTTP test, and Wasm service. No ROM or compiled-matrix execution was repeated.

Of the 12 compiler-recorded inputs, seven match. Only the expected native Arcade
`host.c`, `host.h`, `lower.mjs`, `verify.mjs`, and probe test differ; those changes
receive separate native execution. There are no unexpected compiler-input
mismatches. Repeat the relevant byte comparison after final supplier installation
before carrying these observations forward.

## Artifact integrity and historical identity

Public logs and census files normalize host paths. Original observed hashes are
preserved separately from the normalized publication hashes below. The two input
records live in flat dated `docs/receipts/*.json`, the existing historical receipt
role; their measured supplier identities must not be rewritten on adoption.
The original temporary records and logs remain unchanged.

| Artifact | Original observed SHA-256 | Published SHA-256 |
| --- | --- | --- |
| `initial.tap` | `af301da11687dd7395ba9b6030e0a69744efcfa28bdd968e1d945e69a839e95f` | `edeabb7aa3db6dd955b9003c81cbc7bd5cd82326157e4845b53f723a46ab2687` |
| `initial.census.json` | `90b366faf40ff912197cbe7964ba0800f52d91b993f34e61438e223f1e7e3525` | `2d1fb797f842175f562b247419102d90e51c2d81fea140cbdbc46f841de4002a` |
| `qualified.tap` | `9bcca9d21a7bc91f77e6660b867e370b9285ef585181c039252c933a3f82b18e` | `9d7527079c62ee2597b1cc51bba84d026bdddb0578c216b40063cf5ace565c2f` |
| `qualified.census.json` | `6e3945e3845ccede88a608d0b55ca28398bcdea7a72050f5ae68a08e9e0f7fb5` | `6225a2576307fbb53fa5504de2ad3ca5f7f6ca4ca7bf925dd2e82ee5f0759f2c` |
| `unchanged-inputs.json` | `878bfe352fa034a1ffa0ecf68df5ae4074ce60a20c046d6f82f6b9f91df617e0` | `878bfe352fa034a1ffa0ecf68df5ae4074ce60a20c046d6f82f6b9f91df617e0` |
