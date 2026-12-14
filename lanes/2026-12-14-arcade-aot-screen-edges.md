# Qualify Arcade screen edges and off-screen cleanup on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-screen-edges.
- Base: 13056b28.
- Status: DONE.
- Scope: Linux Arcade screen constraints and screen-edge bounce in authored
  scenes, plus off-screen sprite destruction. Owns probe lowering, SDL host,
  fixtures, guide and tests. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare screen limits, bounce and
  fractional residual movement, camera offsets and off-screen cleanup with
  pinned PXT. Replay existing controller, wall, camera and animation cases.
- Evidence: All 105 focused tests passed. Ten new SDL frames matched a
  fresh pinned PXT replay, including exact sprite poses and camera offsets.
  Seventy-six regression frames matched recorded PXT pixels and poses.
  The Xvfb window retained the bouncing sprite and cleared both off-screen
  sprites. See the [reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#screen-containment-bounce-and-cleanup).
