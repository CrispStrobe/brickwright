# BASIC editor harness cleanup dependency - 14 December 2026

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `basic-harness/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The [ordinary CrispBASIC WASM run](https://github.com/CrispStrobe/brickwright/actions/runs/49276276704/job/151607150746) exposed a missing dependency in the shared test harness. The real editor's `componentWillUnmount` calls `releaseCodeStopRuntime`; the harness extracted the unmount method but omitted that existing production method.

The repair adds one exact source span to `extractCrispBasicEditorMethods` in `scripts/lib/crispbasic-editor-harness.mjs`:

```js
['    releaseCodeStopRuntime () {', '    bindCodeStopRuntime () {'],
```

This copies the real listener-release implementation. It changes no production runtime, test assertion, dependency manifest, supplier pin, test selection or refusal control.

## Reproduction and its limits

Both complete-file observations used the same command:

```sh
node --test --test-reporter=tap test/crispbasic-browser-harness.test.mjs
```

| Observation | Tests | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Unmodified source, locked dependencies present | 36 | 35 | 1 | 0 |
| Same source with the single extraction addition | 36 | 36 | 0 | 0 |

The baseline failure is `this.releaseCodeStopRuntime is not a function`, in the test that requires unmount to abort both source-owned library operations. An earlier invocation without the parser dependency is retained separately and is not counted as that 36-test baseline.

The isolated source reconstruction used application commit `e9496d3605b70b92b3415e5ef56e97b722a5eef5`, tree `2719826cf3c19bf41705a2f23c897a198c0089cd`, Node 24.24.0 and npm 11.21.3. All 1,494 materialized tracked files were checked against that Git index; only the intended harness line differed. Four untouched lock entries supplied the parser dependency closure in a separate directory. This is a complete Node harness-file qualification, not a full root installation or assembled production-browser qualification.

| Source identity | Git blob |
| --- | --- |
| Original harness | `340078d868854136284e61a1d154c6a08c437234` |
| Repaired harness | `6fe4d1d2e4e5a054e934b02c31dc0cb116612221` |
| Unchanged test file | `8f05bb52e01f2ee8418be013bcbd0b797f95aa90` |
| Unchanged production importer | `b12c30b8163a3819d499bb4f475862321b49498f` |

## Hosted firmware evidence and remaining gate

The original PR run was associated with head e949 and actually checked out merge `5590fd37525aae971b065c1c756bef68cef1a3a4`. Its complete integration command registered 1,063 tests: 1,046 passed, one harness test failed, and 16 explicit opt-in tests skipped.

All six cases in `test/crispbasic-integration/circuit-firmware-export.test.mjs` passed, with zero skips, at TAP ordinals 472-477. This includes the complete Z80 CP/M RAM and CrispLib I/O map and the originating-project ownership of the firmware picker and pending read. Its source blob `bc42e86c09c7a0c135ed36a8ca6082cdc2d6dd67` is identical at e949 and that merge. This is a complete hosted result at those recorded inputs, resolving the earlier local whole-file interruptions.

The encompassing WASM job remained failed, and its dependent production job did not execute. Publication of this repair still requires current-candidate CI, including the complete ordinary WASM and production jobs with the ASM gallery, profile picker and matrix UI commands.

## Original captures

Every archived capture preserves its complete original payload and payload SHA-256. Machine paths, timestamps and the initial failure remain unchanged.

| Capture | Role |
| --- | --- |
| `basic-harness/native-app-harness-repair-evidence.json` | The complete dated reproduction record and locked dependency identities. |
| `basic-harness/native-app-harness-repair-source-inputs.json` | All 1,494 materialized tracked source identities, including the sole intentional harness change. |
| `basic-harness/native-app-harness-repair-baseline-attempt1.tap` | The initial invocation without its locked parser dependency; a prerequisite failure, not the complete source baseline. |
| `basic-harness/native-app-harness-repair-baseline.tap` | The complete unmodified-source baseline: 36 tests, 35 passed and the reproduced missing-method failure. |
| `basic-harness/native-app-harness-repair-qualified.tap` | The identical complete-file command after the one-line extraction: 36 passed, zero failures or skips. |
| `basic-harness/native-app-harness-repair.patch` | The exact one-line real-method extraction, without a runtime or assertion change. |
