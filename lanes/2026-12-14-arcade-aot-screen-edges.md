# Qualify Arcade screen edges and off-screen cleanup on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-screen-edges.
- Base: 13056b28.
- Status: CLAIMED.
- Scope: Linux Arcade screen constraints and screen-edge bounce in authored
  scenes, plus off-screen sprite destruction. Owns probe lowering, SDL host,
  fixtures, guide and tests. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare screen limits, bounce and
  fractional residual movement, camera offsets and off-screen cleanup with
  pinned PXT. Replay existing controller, wall, camera and animation cases.
