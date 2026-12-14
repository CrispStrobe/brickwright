# Qualify Arcade sprite acceleration and friction on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-acceleration.
- Base: 219a3dd2.
- Status: DONE.
- Scope: Linux Arcade probe acceleration and friction on both axes,
  including velocity limits, controller and tile wall interactions.
  Owns probe lowering, SDL host, fixtures, tests and guide. Packaged
  export remains in PR #2759.
- Qualification: execute Linux ELF and compare sprite poses and visible
  state with pinned PXT for acceleration, friction, stopping and reversal.
- Result: 106 focused tests passed. All 11 new frames and poses matched
  MakeCode Arcade 4.2.1 / PXT 13.2.1. Seven prior fixtures reproduced 85
  recorded frames and poses. Removing acceleration made the launch
  fixture stationary. UBSan checked the accepted and rejected rate limits.
