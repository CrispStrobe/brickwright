# Qualify Arcade controller input in Linux AOT

- Owner: Codex.
- Branch: feat/arcade-aot-controller.
- Base: 3df4cb0c.
- Status: CLAIMED.
- Scope: NA-03c Linux probe input lowering, SDL keyboard dispatch, controller
  fixture, and differential replay. Covers six Arcade buttons and testing
  edge and held-state behavior. Native package and editor wiring remain in
  PR #2759.
- Qualification: execute Linux ELF headlessly and compare an authored
  controller fixture against pinned PXT. Cover duplicate edges, idle and
  unmapped inputs and retain earlier input and graphics replays.
