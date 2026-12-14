# Combined main and final supplier qualification

This continuation includes main through
`011d926798859e7f1363932ae05c0afdcb912e1c`. It retains the newer Robot frame,
firmware, gallery, Code console and Controller lifecycle ownership changes, all
55 Pico 2 ELF images across eleven examples, and the five new Pico GPIO/motor UF2 images.

The selected suppliers are Board
`af38f0f266724f9b13e557e9f12afa7bafdeb387` and Circuit UI
`ac8a1d98774287d2abf284420059e7f02f4a38cf`. The
[final adoption receipt](../../../receipts/2026-12-14-native-app-final-supplier-adoption.json)
records their exact package identities and the limits of each local check.
Board [PR #883](https://github.com/CrispStrobe/bw-board/pull/883) combines the
unchanged GPIO fixes from the latest main intake with the previous native/Pico 2
supplier. Circuit UI [PR #239](https://github.com/CrispStrobe/bw-circuit-ui/pull/239)
combines the explicit keypad carrier with the original Pico 2 language picker.
Both owner integrations have landed. The selected downstream hosted checks remain landing requirements.

Board reconciliation is landed in [upstream PR #883](https://github.com/CrispStrobe/bw-board/pull/883), merged as `fd543317a6c01640d1dc220d23354b5a106680ab`. The consumer pin remains the qualified narrow commit `af38f0f266724f9b13e557e9f12afa7bafdeb387`, now verified as an ancestor of upstream master while retaining the existing COM1 history. The actual merged tree matches the reviewed tree exactly. All 168 focused contracts and 45 named firmware routes / 205 scenarios passed; these comprise 190 RP2350 WASM scenarios and 15 RP2040 JS scenarios. The original 15-route / 78-scenario replay and both rejecting rollback controls are retained separately in the [immutable qualification evidence](https://github.com/CrispStrobe/bw-board/tree/41686b6117f9900485cf0032d2939f6f7a442d10/docs/receipts/2026-12-14-pico2-gpio-followthrough). The local contracts and scenario replay explicitly used standalone B. Every enabled check associated with B's PR head passed in the workflows' ordinary PR-merge checkout context. That reviewed combined merge tree is identical to the landed upstream tree, preserving COM1. Hosted checks include: [full CI, all five jobs](https://github.com/CrispStrobe/bw-board/actions/runs/49254060329), [Harris native qualification](https://github.com/CrispStrobe/bw-board/actions/runs/49254060249), [CI tier gate](https://github.com/CrispStrobe/bw-board/actions/runs/49254060155), [Chip RTx](https://github.com/CrispStrobe/bw-board/actions/runs/49254060733), [bounded DOS and hosted PTY](https://github.com/CrispStrobe/bw-board/actions/runs/49254060843), [ordinary JS 386 cost capture](https://github.com/CrispStrobe/bw-board/actions/runs/49254060206), [owned LE keyboard](https://github.com/CrispStrobe/bw-board/actions/runs/49254055973), [owned LE file readback](https://github.com/CrispStrobe/bw-board/actions/runs/49254056090), and [ordinary JS HDD export/reload](https://github.com/CrispStrobe/bw-board/actions/runs/49254056024). The source job passed on an unchanged targeted retry after the runner's initial apt-index HTTP 403; no execution assertion or required gate was weakened.

## Observed app checks

| Complete observation | Result | Evidence |
| --- | ---: | --- |
| Complete source suite after final main integration | 1,217 passed, zero skipped | [Final source record](source-011/README.md), [input record](../compiler-qualification.json) |
| Controller lifecycle and handoff on the final source | 185 passed, zero skipped | [Complete six-file record](controller-011/README.md) |
| Robot lifecycle, gallery, frames, measurements, firmware export and Pico 2 catalog on the final supplier pair at main2ea | 543 passed, zero skipped | [TAP](robot-gallery.tap), [census](robot-gallery.census.json), [inputs](../../../receipts/2026-12-14-native-final-robot-gallery-inputs.json) |
| Latest affected Code/Robot/catalog source group: 24 completed files | 938 passed, 2 existing PicoBB skips | [Main2609 record](main-2609/README.md); complete firmware-export qualification remains required in CI |
| Canonical supplier-record contracts at their recorded source combination | 65 tests and 5 suites passed | [Generation and contract record](../../../receipts/2026-12-14-native-final-record-generation.json) |
| Peripheral seating, original electrical partitions, save/reopen and refusal controls on the final pair | 9 passed, zero skipped | [TAP](peripheral-seating.tap) |
| Recorded native lowering/package/provider execution inputs | 15 of 15 unchanged | [Latest input comparison](unchanged-inputs-011.json), [original 139-test execution](../native-linux-package-main-merge.tap) |
| Recorded ROM sources/harnesses and qualified test files | 182 of 182 unchanged | [Latest input comparison](unchanged-inputs-011.json) |
| Recorded compiled-matrix and HTTP inputs | 3 of 3 unchanged | [Latest input comparison](unchanged-inputs-011.json) |

The input comparisons do not represent fresh executions. They preserve the
scope of the original 139-test native observation, composed 216-test ROM
campaign, 152 compiled-matrix cases and four HTTP build/debug cases. The earlier
observations and their supplier identities remain unchanged. The final source command uses a 192 MiB Node heap limit; both earlier SIGKILL interruptions are retained. The latest 25-file affected-source run completed 24 files but its firmware-export child was killed after four cases, including in separate whole-file retries. It does not have a passing local whole-file verdict. Generated-record and public-candidate history checks are recorded separately.

The [supplier execution evidence](board-execution/README.md) also records all
45 named firmware routes and 205 scenarios: 190 Pico 2 RP2350 WASM scenarios
and 15 Pico RP2040 JS scenarios, across five languages. The original 78-case
replay is retained separately and is not double-counted. The 168 adjacent
contracts and the contract/electrical rejection controls passed. These are
simulator observations; physical hardware is outside this qualification.

## Installed content and package graphs

Both installed Board copies contain exactly 13,949 files. The temporary
preparation used npm's bundled `libnpmpack` with offline operation and disabled
lifecycle scripts. Every archive entry was compared with the immutable Git
export; the exact original package manifest was then restored. Each installed
copy passed complete file-name equality against that npm payload and an
independent Git-blob comparison for every file. Symlinks and special files were
rejected. Only the CLI's post-pack display/listing pass was omitted during
preparation to avoid its peak memory use on the shared host.

This is not reported as a successful local invocation of
`verifyInstalledPackage` for the final Board pin. Both Circuit UI copies did
pass that unmodified verifier, covering 1,538 files per copy; their contents
remain unchanged. Both final package roots pass the single-engine resolution
check. The supplier manifests and dependency graphs are unchanged, and npm
validated both existing lockfiles offline. Source notices agree with the
selected pins.

The repository's verifier and hosted gates are unchanged. Before downstream
merge, selected Build jobs must run the full `pin-packages.mjs
--verify-installed` checks for both suppliers in both installed roots. Content
verification does not claim verification of arbitrary transitive dependencies.

## Historical identity and release boundary

The public implementation checkpoint keeps the real earlier e14/c584 consumer
selection in the final first-parent history. Dated receipts retain those
measured identities. The frozen x86 bodies, admission maps and rejection
controls are unchanged; only the named current supplier bindings advance.

The deliverable remains the experimental authored Arcade profile on Linux
x86-64. Physical display/audio, deployment floors, saved data, signing, other
source profiles and other platforms keep their independent roadmap criteria.
The complete hosted CrispBASIC production job must execute ASM, profile-picker
and matrix-UI commands and its remaining steps successfully. Local checks do
not replace that production job or the selected native Linux package job.
