# Qualify multiple Arcade tile overlap registrations on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-tile-registrations.
- Base: 7f789d635.
- Status: CLAIMED.
- Scope: multiple tile overlap registrations and sprites per registered
  kind in the authored Linux SDL probe. Owns probe lowering, SDL host,
  fixtures, tests and guide. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare tile edits, callback
  order, actual callback sprite and ghost filtering with pinned PXT.
