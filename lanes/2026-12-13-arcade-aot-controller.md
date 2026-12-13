# Qualify Arcade controller input in Linux AOT

- Owner: Codex.
- Branch: feat/arcade-aot-controller.
- Base: 3df4cb0c.
- Status: DONE.
- Scope: NA-03c Linux probe input lowering, SDL keyboard dispatch, controller
  fixture, and differential replay. Covers six Arcade buttons and testing
  edge and held-state behavior. Native package and editor wiring remain in
  PR #2759.
- Qualification: execute Linux ELF headlessly and compare an authored
  controller fixture against pinned PXT. Cover duplicate edges, idle and
  unmapped inputs and retain earlier input and graphics replays.
- Evidence: All 89 probe tests passed. Eleven controller frames and 24
  movement, timing, wall and overlap regression frames matched pinned PXT.
  The Linux executable also accepted real X11 keyboard edges under Xvfb.
  Captured frames confirmed the starting position, Up movement, the Up+B
  chord and both releases. See the [reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#controller-edges-and-held-state).
