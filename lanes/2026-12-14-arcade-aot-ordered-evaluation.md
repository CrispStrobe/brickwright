# Qualify authored Arcade expression evaluation order on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-ordered-evaluation.
- Status: LOCALLY QUALIFIED. Waiting for the native application integration landing.
- Scope: preserve authored evaluation order for supported expressions and host
  operations. Qualify numeric, controller, projectile and tile operations and
  rerun the Cycle 112 corpus. Keep the existing native integration hold.

## Evidence

- GCC and Clang each reproduced 10 full RGB frames and sprite poses from
  pinned MakeCode. The same receipt verifies two localized dialog frames
  and preservation of the generated-gallery gate.
- 136 focused tests pass. Twenty-one earlier fixtures retain all 203 frames.
- Cycle 112 rose from 58 to 80 Linux smoke passes on the same 1,199
  inputs. All earlier smoke frames remain byte-identical. All 22 additions
  pass the pinned MakeCode compiler.
- Evidence directory: `/mnt/storage/brickwright-corpora/native-linux-audit`.
- Reports: `2026-12-14-arcade-evaluation-release-replay/receipt.json`,
  `2026-12-14-arcade-evaluation-regression.json`,
  `2026-12-14-cycle112-ordered-latin-legacy.json` and
  `2026-12-14-cycle112-ordered-latin-legacy-delta.json` and
  `2026-12-14-cycle112-ordered-latin-legacy-new-pxt.json`.
- Remaining first blockers include 278 unsupported dependency sets, 137
  Python projects and 64 image namespace bodies that contain other
  code. Use the retained diagnostics to identify pinned examples before
  widening those contracts.
