# Qualify literal tilemaps in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: isolated checkout.
- Base: af089ee0.
- Status: Done.
- Scope: NA-03c bounded literal tilemaps, swapping maps, tile placement, rendering at Arcade layer depth, and camera clamping. Owns probe lowering, SDL rendering, fixtures and probe documentation. Excludes product wiring, package tooling, asset-bundle lookup, wall physics and tile events.
- Qualification: Replay tilemap rendering and replacement, camera boundaries, sprite placement and transparent tiles on the SDL ELF and pinned PXT. Reject malformed tile data and unsupported wall masks at the authored location.
- Evidence: All 81 focused tests passed. Six authored tilemap frames and four boundary frames matched pinned PXT. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#literal-tilemaps).
