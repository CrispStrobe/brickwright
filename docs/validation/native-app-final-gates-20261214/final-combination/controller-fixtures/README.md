# Controller effect fixture repair

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `controller-fixtures/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The ordinary Build run [49276276666](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666) tested merge `5590fd37525aae971b065c1c756bef68cef1a3a4` for PR head `e9496d3605b70b92b3415e5ef56e97b722a5eef5`. Its ACK focus fixture extracted a callback without the real Controller effect's `current()` ownership closure.

The repair moves the existing whole-effect fixture from the Controller lifecycle file to a shared helper. All seventeen lifecycle test bodies remain unchanged. The ACK fixture retains focus/dock/stale-release assertions, checks both `.session` and `.runtime`, and observes refusal after actual effect cleanup. Optional video-mirror, placement and Code-focus adapters make those existing observations available to related fixtures; callers cannot replace the production lifetime or runtime guards. Production files are unchanged.

The complete original ACK file reproduced 14 passes and one failure; the complete original lifecycle file passed 17/17. The complete pair passed 32/32 with the initial helper and again 32/32 with the final helper `bdc1254ac9f872739a9d5c37f5b779c91d92118d`, with zero skips. Earlier prerequisite failure and initial-helper observations are retained with their own identities. The exact immutable Board source is a focused source prerequisite, not a full installed-package provenance claim.

Every payload listed below is preserved in full with original byte count and SHA-256. The evidence and input ledgers bind 1,658 application files and 415 Board files. These focused observations do not replace the ordinary Build or complete CrispBASIC production job on the next combined candidate.

- `controller-fixtures/native-app-controller-fixture.patch`
- `controller-fixtures/native-app-controller-fixture-evidence.json`
- `controller-fixtures/native-app-controller-fixture-source-inputs.json`
- `controller-fixtures/native-app-controller-fixture-prerequisite-attempt1.tap`
- `controller-fixtures/native-app-controller-fixture-baseline-attempt2.tap`
- `controller-fixtures/native-app-controller-lifecycle-baseline.tap`
- `controller-fixtures/native-app-controller-fixture-qualified.tap`
- `controller-fixtures/native-app-controller-fixture-qualified-adapters.tap`
- `controller-fixtures/native-app-controller-fixture-initial.patch`
- `controller-fixtures/native-app-controller-fixture-initial-evidence.json`
- `controller-fixtures/native-app-controller-fixture-initial-source-inputs.json`
