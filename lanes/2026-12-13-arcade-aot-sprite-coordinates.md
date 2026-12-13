# Qualify authored sprite coordinates in the Linux Arcade compiler

- Owner: Codex.
- Branch: feat/arcade-aot-sprite-coordinates.
- Base: 34d41b04.
- Status: CLAIMED.
- Scope: NA-03c Linux probe computed setPosition, absolute axis assignment,
  subtractive motion, sprite dimensions and explicit integer projection of
  half-pixel centers. Owns probe lowering, SDL host, fixture, focused tests
  and probe documentation. Package, editor and supplier lanes remain
  separate.
- Qualification: execute Linux ELF and compare negative coordinates, image
  resize, axis preservation and camera placement against pinned PXT. Verify
  positioned rejection of implicit fractional arithmetic and runtime guards
  on out-of-range absolute positions. Replay existing wall and update cases.
