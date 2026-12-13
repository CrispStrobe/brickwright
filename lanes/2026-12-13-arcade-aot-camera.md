# Qualify camera and parallax in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 1b5d2802.
- Status: Done.
- Scope: NA-03c camera centering and following, camera-relative sprites, and a bounded set of literal parallax backgrounds. Owns probe lowering, SDL rendering, fixtures and probe documentation. Excludes product wiring, package tooling, tilemaps, camera shake, and arbitrary dynamic image assets.
- Qualification: Replay camera offsets, parallax composition and HUD stability in an authored program on SDL and pinned PXT. Check manual detachment, odd sprite dimensions, negative offsets and followed sprite lifetime.
- Evidence: All 67 focused tests passed. Eight camera frames and four alignment and detachment frames matched pinned PXT. See [the reproduction steps](../docs/ARCADE-LINUX-AOT-PROBE.md#camera-and-parallax).
