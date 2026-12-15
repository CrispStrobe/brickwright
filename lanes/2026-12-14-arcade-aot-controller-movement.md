# Qualify Arcade controller-driven movement on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-controller-movement.
- Base: c8f2828d.
- Status: DONE.
- Scope: Linux Arcade controller.moveSprite using the existing SDL
  keyboard and gamepad state, digital diagonal scaling, and Fx8 velocity
  through the qualified tile physics. Owns probe code, tests and guide.
  Packaged export and editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare held directions, diagonals,
  opposing buttons, release, velocity projection and a wall with pinned PXT.
- Evidence: All 104 focused tests passed. Twenty-one keyboard and virtual
  SDL gamepad frames matched a fresh pinned PXT replay, including physics
  at a wall, fixed-point diagonal speeds and disabling and restoring control.
  Fifty-two regression frames matched recorded PXT pixels and sprite poses.
  Xvfb verified held-key movement along the wall and a stable stop on release.
  See [the reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#held-button-sprite-movement).
