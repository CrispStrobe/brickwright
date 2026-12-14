# Historical compiler source evidence and the fetch-pinning gate

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `fetch-pinning/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The [ordinary Build job](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666/job/151611765550) stopped its fetch-pinning prover at the baseline: 18 tests, 17 passed and one failed. The JSON compiler observation carried a WASI SDK release URL in `tools.wasiSDK.source`; the active-fetch census treated that capture as a fetch declaration.

The [active record](../../compiler-qualification.json) now uses a `sourceEvidence` pointer to the [complete original JSON payload](../../compiler-qualification-original.json.md). All 39,675 original bytes remain unchanged under SHA-256 `8ebe891067e645b058fc28ca8f21d36c899d37176c8e444c1335aeebabb1742c`, Git blob `6831a068732b7c4b38c844730aff06e66132060c`. Every other parsed JSON value is identical, including the observed archive digest, its independent-digest qualification, measured results and source hashes.

No fetch inventory, exception, gate, prover, assertion, workflow or supplier pin changes.

## Qualification

The local reconstruction used actual merge `5590fd37525aae971b065c1c756bef68cef1a3a4` for application head `e9496d3605b70b92b3415e5ef56e97b722a5eef5`, Node 24.24.0, genuine immutable supplier modules and the required tracked GUI/CrispBASIC inputs. It did not use dependency mocks or a full root installation. The detailed dependency blobs and commands remain in the original metadata.

| Observation | Result |
| --- | --- |
| Original baseline | 18 tests: 17 passed, one failed, zero skips |
| Corrected baseline | 18/18 passed, zero skips |
| Complete unchanged prover | All 19 mutations caught for their stated reasons; nine files restored byte for byte |
| Restore the original raw URL | The same 17-pass, one-failure baseline recurs |
| Restore the correction | 18/18 passed, zero skips |

The prover and every mutation target match their original Git bytes after execution. These are explicit local observations at the recorded inputs; the follow-up application candidate still requires its selected hosted checks.

## Retained captures

All local captures below preserve their complete original payloads. The hosted attachment is the complete failing step, extracted without timestamp or text normalization from byte 565260 for 5961 bytes. Its parent log contains 2028165 bytes and has SHA-256 `33a4bdcd69867aeaefffd584589e1b65c57c1940b15b35eaf6a590035c800a57`. The full hosted log is referenced by its original metadata and Actions job; only the bounded step excerpt is included here.

Original filenames inside the dated metadata map to these archive entries. The parent log's filename denotes the original full log, not the bounded excerpt.

| Capture | Role |
| --- | --- |
| `fetch-pinning/metadata.json` | Complete local qualification metadata, immutable inputs and original log hashes. |
| `fetch-pinning/original-baseline.tap` | Unmodified compiler evidence: 18 tests, 17 passed and the historical-source URL failure. |
| `fetch-pinning/corrected-baseline.tap` | Corrected evidence: all 18 tests passed, with zero skips. |
| `fetch-pinning/all-19-mutations.log` | The unchanged prover caught all 19 mutations for their stated reasons and restored nine files byte for byte. |
| `fetch-pinning/negative-restored-raw-url.tap` | Negative control: restoring the original raw URL reproduces the same 17-pass, one-failure result. |
| `fetch-pinning/positive-restored.tap` | Final restoration of the correction: 18 passed and zero failures or skips. |
| `fetch-pinning/evidence-fix.patch` | The exact two-document evidence correction, with no executable gate change. |
| `fetch-pinning/hosted-fetch-pinning-step.log` | The complete failing fetch-pinning step extracted verbatim from the original hosted Build job log. |
