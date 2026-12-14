# Qualify multiple Arcade tile overlap registrations on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-tile-registrations.
- Base: 7f789d635.
- Status: DONE.
- Scope: multiple tile overlap registrations and sprites per registered
  kind in the authored Linux SDL probe. Owns probe lowering, SDL host,
  fixtures, tests and guide. Packaged export remains in PR #2759.
- Qualification: execute Linux ELF and compare tile edits, callback
  order, actual callback sprite and ghost filtering with pinned PXT.
- Result: 109 focused tests passed. Seven new frames and poses matched
  MakeCode Arcade 4.2.1 / PXT 13.2.1. Ten prior receipts reproduced 99
  frames and poses. UBSan passed. A mutation that looked up the tile
  after each handler suppressed the second callback and changed the frame.
