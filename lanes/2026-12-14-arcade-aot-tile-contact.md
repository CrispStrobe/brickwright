# Qualify Arcade tile contact events on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-tile-contact.
- Base: 05f51b81c.
- Status: CLAIMED.
- Scope: Linux probe lowering and runtime for one synchronous authored
  scene.onOverlapTile registration, location reads, tile edits from the
  callback and explicit tile ghosting. Includes fixture and probe tests.
  Package and editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare tile collection, stationary
  contact, ghost flags and callback order against pinned PXT. Replay wall
  collisions and the qualified tile-edit fixture.
