# Qualify Arcade sprite image animation on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-image-animation.
- Base: aec082c75.
- Status: DONE.
- Scope: Linux probe lowering for animation.runImageAnimation and image
  stop operations, authored literal or named frames, lifecycle and frame
  ordering. Includes the SDL host, probe tests and guide. Package and
  editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare looping, one-shot, manual
  image overrides, restart and sprite geometry with pinned PXT. Replay
  existing timing, collision and tile fixtures.
- Evidence: All 101 focused tests passed. Thirteen Linux animation frames
  matched a fresh pinned PXT replay, including image dimensions and phase
  ordering. Forty-eight regression frames matched recorded PXT output.
  A delayed-frame replay exercised wall-clock frame selection, and a
  slower SDL fixture under Xvfb verified completion and sprite recreation.
  See [the reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#sprite-image-animation).
