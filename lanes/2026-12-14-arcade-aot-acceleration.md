# Qualify Arcade sprite acceleration and friction on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-acceleration.
- Base: 219a3dd2.
- Status: CLAIMED.
- Scope: Linux Arcade probe acceleration and friction on both axes,
  including velocity limits, controller and tile wall interactions.
  Owns probe lowering, SDL host, fixtures, tests and guide. Packaged
  export remains in PR #2759.
- Qualification: execute Linux ELF and compare sprite poses and visible
  state with pinned PXT for acceleration, friction, stopping and reversal.
