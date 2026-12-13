# Qualify sprite lifetime in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: 66b56c20.
- Status: Done.
- Scope: NA-03b bounded named sprites, destruction and deliberate recreation in the Linux Arcade AOT probe. Owns probe source, docs and focused tests. Excludes product wiring, general sprite ownership and collision APIs.
- Qualification: Replay overlapping, destroyed and recreated sprites against pinned MakeCode Arcade and verify live input, frame order and rejected unbounded recreation.
- Evidence: All 31 focused tests passed. Six lifetime frames matched pinned PXT, including the empty scene and the overlapping odd-size image. The native run replaced a slot 24 times without accumulating live sprites. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#sprite-lifetime-and-layering).
