# Preserve distinct official Ubuntu mirror fallbacks — 2026-11-29

- Owner: Codex, completing the owner's approved Academy work and proper main landing.
- Status: CLAIMED; implementation begins only after this claim merges.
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
