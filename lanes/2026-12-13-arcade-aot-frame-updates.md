# Qualify authored Linux Arcade frame updates

- Owner: Codex.
- Branch: feat/arcade-aot-frame-updates.
- Base: bfc8977d.
- Status: CLAIMED.
- Scope: NA-03c Linux probe lowering for synchronous game.onUpdate callbacks
  and game.runtime, with pinned PXT ordering, SDL frame pacing, authored
  fixture, and differential replay. Owns probe files, focused tests and
  probe documentation. Package, editor, supplier CI and shared runtime
  synchronization remain in PR #2759 and its existing lanes.
- Qualification: execute generated ELF and compare timed frames with pinned
  Arcade. Test startup, intervals before updates, registration order, clock
  reads, delayed frames, and positioned refusals. Replay older controller,
  timed and overlap fixtures.
