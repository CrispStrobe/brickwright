# Qualify live tile and wall edits in Linux Arcade AOT

- Owner: Codex.
- Branch: feat/arcade-aot-tile-edits.
- Base: b50c2dd3.
- Status: DONE on topic branch.
- Scope: NA-03c Linux probe tile image and wall mutation and queries using
  inline locations. Preserve per-map state and share edited cells with
  rendering and collision. Owns probe lowering, host, fixtures, focused
  tests and probe documentation. Editor, package and supplier lanes
  retain their existing owners.
- Qualification: compare Linux ELF and pinned PXT for opening a wall,
  replacing its image, switching and returning to a map, and boundary
  queries. Replay the existing tilemap and wall fixtures.
- Evidence: All 98 focused tests passed. Nine tile-edit frames and 23
  tilemap, wall and coordinate regression frames matched pinned PXT.
  The Linux replay also reached the 256-image capacity and reused an
  existing image. A separate Xvfb run checked five real keyboard-driven
  window captures. See the [reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#live-tile-and-wall-edits).
- Landing: retain this branch for the next batch under the
  [native application landing coordination](2026-12-13-native-app-integration-landing.md).
