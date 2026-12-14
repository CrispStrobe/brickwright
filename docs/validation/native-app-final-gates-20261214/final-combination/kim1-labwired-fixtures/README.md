# Kim-1 and LabWired effect fixture repair

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `kim1-labwired-fixtures/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The complete two-file baseline at merge `5590fd37525aae971b065c1c756bef68cef1a3a4` (PR head `e9496d3605b70b92b3415e5ef56e97b722a5eef5`) reproduced the ordinary Build unit3 failures: 19 tests, 17 passes and the two missing Controller closure bindings. The repaired complete files pass 19/19 with zero skips, including the actual React terminal reuse test. All other test bodies in the two files are byte-identical.

The fixtures use the shared whole production Controller effect, helper blob `bdc1254ac9f872739a9d5c37f5b779c91d92118d`. Kim-1 exercises actual owned-session and Stop handling, captured runtime identity, verified listing adoption, replacement ownership and pending-import disposal during cleanup. LabWired retains video frame, placement, default/background focus, captureDisk and stale-detach observations, and observes refusal after runtime replacement and unmount. Production ownership guards are unchanged.

The complete captures below retain the original failure, successful result, exact source identities, all selected GUI-lock prerequisite versions and integrity records. They are focused source observations rather than full installed-package provenance or repaired-head production qualification. Original test bodies remain addressable by the Git blobs in metadata and the patch; modified bodies are the tracked test files.

- `kim1-labwired-fixtures/after.tap`
- `kim1-labwired-fixtures/before.tap`
- `kim1-labwired-fixtures/controller-fixture-tests.patch`
- `kim1-labwired-fixtures/dependency-install.log`
- `kim1-labwired-fixtures/dependency-selection.json`
- `kim1-labwired-fixtures/kim1-corrected.tap`
- `kim1-labwired-fixtures/metadata.json`
- `kim1-labwired-fixtures/source-inputs.json`
- `kim1-labwired-fixtures/unchanged-test-bodies.json`
