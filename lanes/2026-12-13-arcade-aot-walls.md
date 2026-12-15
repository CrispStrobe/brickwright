# Qualify authored wall movement in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: isolated checkout.
- Base: f7c30192.
- Status: Done.
- Scope: NA-03c literal wall masks, Arcade collision handling for authored position changes, GhostThroughWalls and one synchronous onHitWall registration. Owns probe lowering, SDL rendering, fixtures and probe documentation. Excludes product wiring, package tooling, continuous velocity, tile-overlap events and wall bounce or auto-destruction flags.
- Qualification: Replay small steps, larger jumps, wall hit locations and ghost mode against pinned PXT. Check transparent sprite bounds, callback ordering and positioned refusal diagnostics.
- Evidence: All 88 focused tests passed. Ten wall frames and three boundary frames matched pinned PXT. The first replay caught a one-pixel difference in clipping recovery, which now uses Arcade's fixed-point rounding. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#walls-and-hit-callbacks).
