# Code IDE cleanup fixture repair

The complete original file at application `e9496d3605b70b92b3415e5ef56e97b722a5eef5` registered 17 tests: two passed and fifteen failed during actual cleanup because the fixture omitted the existing `releaseCodeStopRuntime` method. Adding its exact production extraction span makes the complete file pass 17/17 with zero skips, TODOs or raw stdout. Every test body and behavior assertion remains byte-identical.

The tracked repaired test has Git blob `05558776a33615d437e6ae63613bf008c50bb0e9` and SHA-256 `3537f07d8094a8b1b9e654aca7d69397fb16ef9d35c48db583974c4e5f7efc26`. The [validation archive](../followup-evidence.zip) preserves its full patch, before/after TAP and census, commands, input seals, dependency inventory and four setup prerequisite refusals under `code-ide-fixture/`. Its manifest binds all original bytes and SHA-256 values; archive SHA-256 is `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

Qualification used Node 24.24.0, the exact candidate GUI lock's 52 packages and all 1,872 reverified extracted dependency files. Of 2,073 materialized tracked source inputs, only the one test file changed. Exact Board B source supplied read-only helper imports. This is a focused complete-file observation; the repaired combined head requires the ordinary Build and production gates.

The four setup-only sparse-checkout refusals are retained separately and are excluded from the complete-file before/after result. The original hosted unit6 [artifact 16752140129](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/artifacts/16752140129) is 10,669,064 bytes with SHA-256 `2db5b18d9a2f99e13372b42cc4eb2ccc5b26f0854af511aea82dd3a7d4b27d45`. Its full ZIP and 1,515,143-byte TAP are referenced rather than duplicated inside the validation archive. The archive retains the exact 17-case hosted log excerpt, complete unit6 census and their original digest metadata.

## Previous Build audit

The archived `old-build-audit.json` describes [run 49276276666](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666) at PR head e949 and merge context `5590fd37525aae971b065c1c756bef68cef1a3a4`. This is a failed historical run, not the verdict for the repaired head. It selected fast=true, thorough=false and docs_only=false.

| Shard | Tests | Passed | Failed | Declared skips | TODOs |
| --- | ---: | ---: | ---: | ---: | ---: |
| [1/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765768) | 3028 | 2990 | 1 | 35 | 2 |
| [2/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765830) | 3741 | 3701 | 0 | 40 | 0 |
| [3/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765736) | 2968 | 2947 | 3 | 17 | 1 |
| [4/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765740) | 3763 | 3657 | 2 | 104 | 0 |
| [5/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765841) | 3831 | 3804 | 0 | 25 | 2 |
| [6/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765787) | 2785 | 2747 | 15 | 18 | 5 |
| [7/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765827) | 3782 | 3756 | 0 | 23 | 3 |
| [8/8](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765840) | 3054 | 3037 | 1 | 15 | 1 |
| Total | 26,952 | 26,639 | 22 | 277 | 14 |

All selected files were accounted for, with zero raw stdout. Seven available checkout logs name merge5590; unit3 was reviewed using its original digest-verified artifact and unchanged census checker, with that narrower checkout-evidence limit retained explicitly. The ordinary failures are the historical fetch-URL role, the six fixture/extraction families and the lane path rule. Shards 2, 5 and 7 completed their unit/census commands without ordinary failures; every unit job still failed the separate fetch-pinning prover's red baseline.

Source checks passed 1,217/1,217 and corpus passed 17/17. The unchanged installed-package verifier passed for Board B (13,949 files per root) and Circuit UI ac8 (1,538 per root) in both roots. Its `dependenciesVerified:false` qualification remains explicit. Source and built notices matched six and nine files respectively. The old overall Build remained red; downstream Arcade numeric authoring, deployment and deployed-GUI verification did not execute, and browser/FPGA were outside the selected tier.

## Capture entries

- `code-ide-fixture/qualification.json`
- `code-ide-fixture/after-process.log`
- `code-ide-fixture/after-run.json`
- `code-ide-fixture/after.census.json`
- `code-ide-fixture/after.tap`
- `code-ide-fixture/before-process.log`
- `code-ide-fixture/before-run.json`
- `code-ide-fixture/before.census.json`
- `code-ide-fixture/before.tap`
- `code-ide-fixture/board-source-binding.json`
- `code-ide-fixture/code-ide-editor-integration.patch`
- `code-ide-fixture/dependency-inventory.json`
- `code-ide-fixture/dependency-plan.json`
- `code-ide-fixture/helper-import-check.log`
- `code-ide-fixture/hosted-unit6-code-ide-excerpt.log`
- `code-ide-fixture/hosted-unit6-evidence.json`
- `code-ide-fixture/hosted-unit6.census.json`
- `code-ide-fixture/inputs-after.json`
- `code-ide-fixture/inputs-before.json`
- `code-ide-fixture/old-build-audit.json`
- `code-ide-fixture/prerequisite-import-check.log`
- `code-ide-fixture/setup-missing-ack-runtime-before-process.log`
- `code-ide-fixture/setup-missing-ack-runtime-before-run.json`
- `code-ide-fixture/setup-missing-ack-runtime-before.census.json`
- `code-ide-fixture/setup-missing-ack-runtime-before.tap`
- `code-ide-fixture/setup-missing-ack-runtime-inputs-before.json`
- `code-ide-fixture/setup-missing-compact-platforms-before-process.log`
- `code-ide-fixture/setup-missing-compact-platforms-before-run.json`
- `code-ide-fixture/setup-missing-compact-platforms-before.census.json`
- `code-ide-fixture/setup-missing-compact-platforms-before.tap`
- `code-ide-fixture/setup-missing-compact-platforms-inputs-before.json`
- `code-ide-fixture/setup-missing-editor-helper-before-process.log`
- `code-ide-fixture/setup-missing-editor-helper-before-run.json`
- `code-ide-fixture/setup-missing-editor-helper-before.census.json`
- `code-ide-fixture/setup-missing-editor-helper-before.tap`
- `code-ide-fixture/setup-missing-editor-helper-inputs-before.json`
- `code-ide-fixture/setup-missing-emvm-runtime-before-process.log`
- `code-ide-fixture/setup-missing-emvm-runtime-before-run.json`
- `code-ide-fixture/setup-missing-emvm-runtime-before.census.json`
- `code-ide-fixture/setup-missing-emvm-runtime-before.tap`
- `code-ide-fixture/setup-missing-emvm-runtime-inputs-before.json`
