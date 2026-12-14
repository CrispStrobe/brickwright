# Qualify velocity-driven Arcade wall collisions on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-velocity-walls.
- Base: a02ecd622.
- Status: CLAIMED.
- Scope: Linux Arcade velocity on literal tilemaps, wall collision response,
  substep order and synchronous contact boundaries. Owns the probe compiler,
  SDL host, fixtures, tests and guide. Package and editor work remain in #2759.
- Qualification: execute Linux ELF and compare wall hits, continued motion
  along the free axis, an opened wall and velocity readback against pinned
  PXT. Replay existing wall, tile pickup, velocity and animation behavior.
