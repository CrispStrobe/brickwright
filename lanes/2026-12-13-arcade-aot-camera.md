# Qualify camera and parallax in the Linux Arcade AOT probe

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 1b5d2802.
- Status: Active.
- Scope: NA-03c camera centering and following, camera-relative sprites, and a bounded set of literal parallax backgrounds. Owns probe lowering, SDL rendering, fixtures and probe documentation. Excludes product wiring, package tooling, tilemaps, camera shake, and arbitrary dynamic image assets.
- Qualification: Replay camera offsets, parallax composition and HUD stability in an authored program on SDL and pinned PXT. Check manual detachment, odd sprite dimensions, negative offsets and followed sprite lifetime.
