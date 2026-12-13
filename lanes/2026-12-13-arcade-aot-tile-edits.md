# Qualify live tile and wall edits in Linux Arcade AOT

- Owner: Codex.
- Branch: feat/arcade-aot-tile-edits.
- Base: b50c2dd3.
- Status: CLAIMED.
- Scope: NA-03c Linux probe tile image and wall mutation and queries using
  inline locations. Preserve per-map state and share edited cells with
  rendering and collision. Owns probe lowering, host, fixtures, focused
  tests and probe documentation. Editor, package and supplier lanes
  retain their existing owners.
- Qualification: compare Linux ELF and pinned PXT for opening a wall,
  replacing its image, switching and returning to a map, and boundary
  queries. Replay the existing tilemap and wall fixtures.
