# Qualify Arcade controller-driven movement on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-controller-movement.
- Base: c8f2828d.
- Status: CLAIMED.
- Scope: Linux Arcade controller.moveSprite using the existing SDL
  keyboard and gamepad state, digital diagonal scaling, and Fx8 velocity
  through the qualified tile physics. Owns probe code, tests and guide.
  Packaged export and editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare held directions, diagonals,
  opposing buttons, release, velocity projection and a wall with pinned PXT.
