# Qualify sprite overlap events in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: 842ca533.
- Status: Done.
- Scope: NA-03c one bounded `sprites.onOverlap` registration for distinct built-in kinds and synchronous handlers in the Linux Arcade AOT probe. Owns probe source, docs and focused tests. Excludes product wiring, general fiber scheduling, arbitrary sprite graphs and tile physics.
- Qualification: Replay repeated contact, ordered handler arguments, destruction and same-kind recreation against pinned PXT. Reject unsupported scheduling and ambiguous sprite bindings at the authored location.
- Evidence: All 52 focused tests passed. Nine overlap frames and three queued-replacement frames matched pinned PXT. Removing the generation check made the stale callback run against the replacement in the first frame. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#sprite-overlap-events).
