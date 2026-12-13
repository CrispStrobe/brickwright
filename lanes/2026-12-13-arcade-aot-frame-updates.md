# Qualify authored Linux Arcade frame updates

- Owner: Codex.
- Branch: feat/arcade-aot-frame-updates.
- Base: bfc8977d.
- Status: DONE.
- Scope: NA-03c Linux probe lowering for synchronous game.onUpdate callbacks
  and game.runtime, with pinned PXT ordering, SDL frame pacing, authored
  fixture, and differential replay. Owns probe files, focused tests and
  probe documentation. Package, editor, supplier CI and shared runtime
  synchronization remain in PR #2759 and its existing lanes.
- Qualification: execute generated ELF and compare timed frames with pinned
  Arcade. Test startup, intervals before updates, registration order, clock
  reads, delayed frames, and positioned refusals. Replay older controller,
  timed and overlap fixtures.
- Evidence: All 96 probe and lane tests passed. Eight new SDL frames and
  21 controller, timing and overlap regression frames matched pinned PXT.
  The delayed native replay processed one frame after a five-second gap.
  A separate authored SDL program alternated positions and colors under Xvfb
  with no keyboard input. See the [reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#per-frame-callbacks-and-the-scene-clock).
