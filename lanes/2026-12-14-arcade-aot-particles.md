# Linux Arcade particle effects

The Linux SDL executable runs screen and sprite particle effects using the
pinned Arcade factory definitions. This lane builds on the native music work
and uses the same Cycle 112 source manifest and headless toolchain.

## Acceptance

- Compare full RGB frames and sprite positions with pinned MakeCode Arcade for
  each admitted factory, including effects that set or replace the sprite image.
- Compare sprite destruction timing and callbacks for member, namespace and
  kind-wide destruction. Verify screen effects time out or end explicitly and
  that existing particles finish independently of their emitter.
- Re-run the 1,199 archived sources and compare the smoke set with the music
  baseline. Run pinned PXT compilation for newly passing titles and record
  remaining first blockers. Keep both receipts on the VPS.
- Re-run existing native compositor and gameplay frame comparisons. Publish
  the feature branch with hosted workflow execution deferred.

## Evidence

- Twenty-two particle and lifecycle fixtures matched 336 full RGB frames and
  sprite positions with pinned MakeCode. In a separate Clang 18 build, 20
  fixtures reproduced all 303 frames from the GCC build.
- All 148 lowering tests passed. Twenty-one earlier Linux fixtures retained
  their 203 expected RGB frames and state snapshots.
- The corpus grew from 107 to 130 Linux smoke passes. All 107 prior passes
  retained every sampled RGB hash. All 23 additions compiled with pinned
  MakeCode and 21 showed more than one frame during the smoke schedule.
- Two archived projects matched 40 full RGB frames and sprite positions in
  pinned MakeCode replays.
- Reports are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
  Use `2026-12-14-cycle112-arcade-particles-final.json` for the full audit,
  `2026-12-14-cycle112-arcade-particles-delta.json` for grouped first blockers,
  `2026-12-14-cycle112-arcade-particles-final-new-pxt.json` for compilation,
  `2026-12-14-arcade-particles-archive/receipt.json` for the archived replays
  and `2026-12-14-arcade-particles-regression.json` for prior fixtures.
  `2026-12-14-arcade-particles-qualified/receipt.json` holds the focused
  MakeCode comparisons and `2026-12-14-arcade-particles-clang.json` holds the
  second compiler check.
- Pinned SDK dependencies and Python project files still account for 415
  first refusals. The source subset still excludes game-over particles,
  custom particle factories and direct image effects.

Of 278 dependency refusals, 37 include `pxt-status-bar` and 23 list it as
their only extra dependency. `multiplayer` is the only extra dependency in
17 projects, `arcade-text` in 11 and `tilemaps` in 10. These are first
blockers. Removing them can expose additional missing operations.
