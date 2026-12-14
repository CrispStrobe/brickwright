# Qualify overlapping moving Arcade sprites on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-moving-overlaps.
- Base: fff50142.
- Status: DONE.
- Scope: preserve contact during physics substeps for the authored Linux
  probe narrow sprite overlap registration. Owns probe lowering, SDL
  host, fixtures, tests and guide. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare transient moving contact,
  deferred callback effects and ghost filtering with pinned PXT. Replay
  stationary overlap, replacement and movement regression fixtures.
- Result: 107 focused tests passed. Eight new moving-contact frames
  and nine stationary-contact regression frames matched pinned MakeCode
  Arcade 4.2.1 / PXT 13.2.1. Seven prior receipts reproduced another
  76 frames and poses. Removing substep detection made the moving
  fixture miss its crossing and retain the original velocity.
