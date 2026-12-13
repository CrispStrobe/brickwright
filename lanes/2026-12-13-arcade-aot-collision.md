# Qualify sprite image changes and overlap in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: b9a36055.
- Status: Done.
- Scope: NA-03c literal sprite image changes and Boolean `overlapsWith` for the existing named sprite subset. Owns probe source, docs and focused tests. Excludes product wiring, general sprite event registration, tile physics and transformed images.
- Qualification: Replay image and collision changes against pinned PXT, including transparent pixels, destroyed sprites and screen-edge behavior. Verify unsupported operations fail at their authored location.
- Evidence: All 39 focused tests passed. Nine collision frames matched pinned PXT, including transparent, half-pixel, offscreen and destroyed-sprite cases. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#sprite-image-changes-and-overlap).
