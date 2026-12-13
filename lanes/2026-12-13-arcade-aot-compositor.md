# Qualify backdrop and sprite composition in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 454fc4c3.
- Status: Done.
- Scope: NA-03c literal screen-sized backgrounds, sprite z order, and separate visibility and sprite-overlap flags. Owns probe lowering, SDL rendering, focused tests and probe documentation. Excludes product wiring, package tooling, camera, scrolling backgrounds and tilemaps.
- Qualification: Replay transitions in the same authored scene on the SDL ELF and pinned PXT. Check transparent palette pixels, signed layer changes, equal-layer ordering, hidden contact and visible ghost behavior.
- Evidence: All 59 focused tests passed. Seven composition frames matched pinned PXT, including equal layer ties, both sprite flags and transparent backdrop changes. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#backdrops-layers-and-sprite-flags).
