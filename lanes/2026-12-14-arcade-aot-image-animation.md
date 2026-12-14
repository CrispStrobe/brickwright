# Qualify Arcade sprite image animation on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-image-animation.
- Base: aec082c75.
- Status: CLAIMED.
- Scope: Linux probe lowering for animation.runImageAnimation and image
  stop operations, authored literal or named frames, lifecycle and frame
  ordering. Includes the SDL host, probe tests and guide. Package and
  editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare looping, one-shot, manual
  image overrides, restart and sprite geometry with pinned PXT. Replay
  existing timing, collision and tile fixtures.
