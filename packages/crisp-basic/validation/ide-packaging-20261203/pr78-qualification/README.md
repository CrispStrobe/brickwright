# PR #78: completed historical matrix, blocked current-main gate

All **26 selected jobs** for frozen head `9d802f3497dc347d0bfa4a6e320c2103281eda3b` succeeded. Every latest selected immutable job log was freshly retrieved and parsed by the unchanged trusted-main checkout parser to test merge `27a745e623ad7e52375c08ea711e4d0e04261d60`, tree `e6c3e9c7d1535955ba2f2c01ea5751ffe8d24d9c`, whose ordered parents are historical main `b02dd75685aba91f65fcfc053bca9053a0338a0e` and the frozen head. `historical-proof.json` names all 26 jobs, run attempts, exact log hashes and checkouts.

These are **historical-base results**, not current-main qualification. While those jobs ran, #77 merged as actual main `8f705a6630ce8d3eb77e12cefaecfeae9452aefa` (parents `b02dd756` and `2eab983e`, tree `1cb11c66`). GitHub's #78 PR base/test-merge fields remained stale. The unmodified trusted `b02dd756` policy read the live main ref and correctly stopped before evaluating a merge: `main advanced beyond the trusted policy checkout; waiting for a fresh invocation.` The original rejection is preserved in `trusted-gate-rejection.json`; the actual commit and live ref are in `actual-main-advance.json`. No remote merge or other write was performed by this qualification agent. No fake base or candidate policy was used to obtain eligibility.

## Failure and retry

The original macOS x64 SDL job `144386812963` failed before compilation because `brew install nasm` could not resolve `ghcr.io`. Its subsequent artifact upload failed because the build never produced a runtime directory. The parent's first single-job retry request was refused while the containing workflow was still running. Once it completed, the parent retried only the failing job; job `144399717820` and SDL run `47143980550` attempt 2 succeeded. Both original failure and successful retry logs are retained, together with all 26 latest selected logs and earlier snapshots.

The three Linux SDL jobs (x64, ARM64 and ARMv7/QEMU) each passed the new unchanged-SDLIDE relocation/startup/automatic-clean-quit test in their 25-test suite without skips. This does not establish a complete IDE interaction workflow on ARM targets or macOS/Windows.

## Current continuation

Preserve exact #77 and #78 ancestry in #79, retarget the composition to actual current main, and require a fresh current-head/current-main gate. The new main leaves the merge policy byte-for-byte unchanged (SHA-256 `bd1f12ececb983c0ba6057072a54fdd1c1037e06fb069b2af518ac2aacb384ac`). `ci:compiler` selects 26 jobs; adding `ci:compact` selects 27 and includes the new EM22/EM44 compact executions. `new-main-policy-and-scope.json` records workflow and catalog implications. Earlier #78 passes cannot qualify the composed tree.

`complete-evidence.tar.xz` preserves original logs, raw REST metadata, observed polling/transport failures, exact policy/harness and the rejected live replay. `evidence-manifest.json` independently hashes every archived file and the archive itself. Redundant JSON-escaped copies of log bytes are omitted; the original logs, including BOM and CRLF, are retained unchanged.

The xz archive is a recompression of the original gzip archive with **identical decompressed tar bytes**. The manifest records both archive hashes and the decompressed tar hash; every entry hash was reverified after conversion.
