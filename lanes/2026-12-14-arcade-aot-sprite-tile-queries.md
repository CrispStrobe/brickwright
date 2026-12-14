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

The sprite and tile query fixture matched the pinned Arcade v4.2.1 simulator
in all 13 full RGB frames and sprite poses. The verifier also compiled the
source to SAMD51 UF2. Linux replay of 14 previous fixtures matched their
recorded states and all 143 reference frame hashes. The 113 focused tests
passed. Undefined-behavior sanitizer runs matched the new fixture in all
frames and detected the two deliberate regressions through frame comparison.

The Linux executable and qualification receipt are in
`/tmp/bw-arcade-sprite-tile-queries-qualified` on the VPS.
