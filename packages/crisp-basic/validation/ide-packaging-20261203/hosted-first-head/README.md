# Original #79 hosted failure: first frozen head

This evidence belongs only to head `7ace358348b51e581432e0f559774b2c6d7e1ad0`, tree `1cc6b861cb3c9f60985855ae2fca53d44e467270`, and test merge `56a004b7cdb1c829a3dbfc378771a43f002ddb1c` against actual main `8f705a6630ce8d3eb77e12cefaecfeae9452aefa`. It does not qualify a repaired head.

## Observed failure

Linux x64 SDL job `144431122071` successfully built the host, then failed the installed-package subtest during cleanup of its first mutable-path-isolation probe. The exact error was `Invalid owned process identity`, from `identity` → `readIdentity` → `processTable` → `stopOwnedProcess` in `scripts/ide-process-lifecycle.mjs`. The subsequent packaged-interaction workflow step was skipped. The TAP aggregate was **39 tests, 38 passed, one failed, zero skipped**; 28 top-level subtests must not be presented as the aggregate test count.

The original job log is retained unchanged, including BOM and CRLF. The unchanged trusted-main parser verifies its first checkout as `56a004b7`. `linux-x64-failure-analysis.json` records its exact hash and stack.

## Diagnostic reproduction and its limit

`reproduce-kernel-stat.mjs` reads the exact parser from Git head `7ace3583` and verifies that source hash before feeding it an inert synthetic kthreadd record with process-group/session IDs 0. It reproduces `Invalid owned process identity` without process signaling or process-table mutation. Run it with the repository path as its argument.

The scanner's rejection of valid unrelated zero-group/session records is the supported diagnosis. The original hosted log did not print the offending PID/stat record, so this synthetic diagnostic is kept distinct from the original hosted observation. Fresh execution after the narrow repair remains necessary; this evidence does not assume that execution has passed.

## Successful first-head observations retained

The compact job `144431116711` passed all 139 selected tests without skips, including actual fifteen-target execution. Windows WASM job `144431116916` also succeeded. Their complete original logs and immutable initial checkout proofs identify the same first-head test merge. These two passes cannot qualify the repaired head or replace the complete 27-job current-head/current-main gate.

`original-failure-evidence.tar.xz` includes original logs, initial scheduling snapshots, exact trusted parser and diagnostic source. `evidence-manifest.json` hashes the archive, decompressed tar and every archived entry; all 15 entries were read back and verified. No remote write, retry, merge or frozen-repository edit was performed by this qualification task.
