# Qualify Arcade sprite and tile query APIs on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-sprite-tile-queries.
- Base: 5ec17676.
- Status: CLAIMED.
- Scope: screen dimensions, sprite bounds, Z and lifespan reads, sprite
  kind census and cleanup, randint, calculated background color, and tile
  census and random location selection in the Linux Arcade probe.
- Qualification: headless Linux ELF against pinned PXT with focused tests
  and regression replays. Stack behind the production integration hold.
