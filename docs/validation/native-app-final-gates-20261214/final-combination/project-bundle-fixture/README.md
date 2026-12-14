# Project-bundle restoration fixture repair

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `project-bundle-fixture/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The complete original file at merge `5590fd37525aae971b065c1c756bef68cef1a3a4` (PR head `e9496d3605b70b92b3415e5ef56e97b722a5eef5`) reproduced the ordinary Build unit8 failure: six tests, five passes and a missing captured `controllerRuntime` binding. The repaired complete file passes 6/6 without skips. All other test bodies remain byte-identical.

The absent-section test now mounts the actual complete production GUI restoration effect through shared helper `bdc1254ac9f872739a9d5c37f5b779c91d92118d`. It seeds outgoing widgets after initial restoration and sends actual `loaded` and `legacy` bundle events. Existing Circuit live-model, widget clearing, input release and saved widget/binding/mode assertions remain. Runtime replacement is exercised through both bundle and `PROJECT_LOADED` events; the real guard prevents storage reads, panel changes and unrelated bound-input writes.

The complete execution retains the real Circuit supply/live-model test. Source seals cover 2,073 application files, 415 Board files and 888 Circuit UI files at their immutable Git blobs. This focused source reconstruction is not a full installed-package provenance claim, and the next combined head requires its ordinary CI qualification.

- `project-bundle-fixture/after.tap`
- `project-bundle-fixture/before.tap`
- `project-bundle-fixture/metadata.json`
- `project-bundle-fixture/project-bundle-fixture.patch`
- `project-bundle-fixture/source-inputs.json`
