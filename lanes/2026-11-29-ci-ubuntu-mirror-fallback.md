# Preserve distinct official Ubuntu mirror fallbacks — 2026-11-29

- Owner: Codex, completing the owner's approved Academy work and proper main landing.
- Status: DONE — bounded implementation and local controls in PR #1875;
  final-head hosted qualification remains required before landing.
- Base: `ef4383dc651009d028d8899cfc1e53f1667c045c`.
- Isolation: dedicated Academy checkout; carry this bounded prerequisite repair in `work/academy-foundations-2026-11-29` / PR #1875.

## Observed blocker

On head `3d908c81292fd525aa2f4321c9573842e65ca10b`, [Build run 46241913048](https://github.com/CrispStrobe/brickwright/actions/runs/46241913048) failed during required Chromium setup. [Build job 141280798719](https://github.com/CrispStrobe/brickwright/actions/runs/46241913048/job/141280798719) and [unit shard 5](https://github.com/CrispStrobe/brickwright/actions/runs/46241913048/job/141280798873) recorded APT TLS/download stalls on archive.ubuntu.com and security.ubuntu.com before the Chromium download. The ten-minute installation deadline fired; later Logikus failure is the missing browser, not an observed application behavior failure. One complete unit shard and all independent workflows passed.

The current helper turns the runner's distinct Azure/archive/security mirror list into archive/archive/security. Restore the original trusted Azure endpoint as a fallback while retaining the preferred official HTTPS archive. This corrects lost mirror diversity; it does not establish Azure availability or a cause for the server errors. Real hosted installation and the complete selected final-head checks must still pass.

## Exact owned paths

- New `scripts/prepare-ubuntu-mirror-fallback.mjs`: preserve distinct endpoints in the known Ubuntu runner mirror list with an idempotent transformation; reuse the unchanged helper's direct-source normalization.
- New `test/ci-ubuntu-mirror-fallback.test.mjs`: complete authentic-layout, repeat-call, workflow-wiring and negative controls.
- `.github/workflows/build.yml`: switch only its five existing mirror-preparation commands to the new entry point; keep names, conditions, installers and deadlines.
- `docs/academy-trial/2026-11-29/ci-mirror-repair.json`: bounded failure/correction evidence.
- This claim file, released with the implementation and focused results.

Preserve suites, components, architecture restrictions, signing keys and signature verification, unrelated repositories and comments. Keep the existing direct-source rewrite contract. No dependency/runner pin, package set, installer command, timeout, retry bound, test filter, skip, application behavior or supplier identity change. Run existing helper-consumer controls, including x86 browser-bootstrap controls, and qualify the final amended Academy head through its normal automatic CI. Do not dispatch a duplicate or waive a failing gate.

The existing `scripts/prepare-playwright-apt.mjs` is independently hard-pinned by sealed x86 bootstrap proofs. Keep that helper, its existing tests, the x86/Tauri workflows, controllers/readers and all of their authorization hashes byte-identical. The new entry point applies only to ordinary Build jobs. Do not auto-refresh the old proof's pins or reopen its authorization.

Main advanced through #1876 and #1878 during diagnosis. Preserve those project-state and documentation changes, integrate their exact main ancestry, and exercise the project-state ownership controls alongside the Academy checks before the next hosted qualification.

## Implementation receipt

Claim #1880 merged as `c63c783996d187019590c6280c1a085ee92878a8` before implementation.
The new entry point exchanges only existing URI tokens for an unambiguous pair
with distinct explicit priorities and equal selection metadata. It retains the
archive preference and Azure fallback; ambiguous layouts stay unchanged.
Only the five ordinary Build preparation calls change. The Academy-owned
ordinary-build browser gate is a separate acceptance addition in the same PR.

The original transform fails six of the 13 complete mirror/setup controls;
the repaired transform passes 13/13. Existing x86 setup/consumer controls pass
35/35, and existing browser resource controls pass 9/9, without skips. The
sealed helper retains blob `56b92f9c138ef028209a00591968e1e4dae0567b` and SHA-256
`96a9eca89dda196a4b2013919eee1b7240cc83810b3ec120326676ac4ad59857`.
The final combined local group passes 408/408. The [failure and repair receipt](../docs/academy-trial/2026-11-29/ci-mirror-repair.json)
retains evidence and the exact remaining hosted gate. No mirror-availability,
package-installation or CI success is inferred from these local controls.
