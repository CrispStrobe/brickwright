# Qualify overlapping moving Arcade sprites on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-moving-overlaps.
- Base: fff50142.
- Status: CLAIMED.
- Scope: preserve contact during physics substeps for the authored Linux
  probe narrow sprite overlap registration. Owns probe lowering, SDL
  host, fixtures, tests and guide. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare transient moving contact,
  deferred callback effects and ghost filtering with pinned PXT. Replay
  stationary overlap, replacement and movement regression fixtures.
