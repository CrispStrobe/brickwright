# Qualify Arcade project and gameplay APIs on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-project-gameplay-batch.
- Base: 9522663c.
- Status: CLAIMED.
- Scope: generated asset companions, ordered TypeScript sources, direct
  project tiles and built-in images, tile coordinates and neighbor queries,
  sprite tile location, random tile placement, camera positions and lifespans.
- Qualification: headless Linux ELF against pinned PXT using original project
  files, focused tests and regression replays. Stack on project animations
  while the native application integration hold remains active.
- Result: all ten items exercise the combined project. 117 focused tests
  passed. Seven new frames and poses matched pinned MakeCode Arcade
  4.2.1 / PXT 13.2.1, and 13 prior receipts reproduced 136 frames.
  Original PXT confirmed helper initialization order. The companion check
  rejected added executable code and accepted CRLF and localized banners.
  UBSan replay passed. Disabling lifespan expiry left a sprite visible
  after its expected removal.
