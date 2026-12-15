# Linux Arcade startup timing

## Acceptance

- Begin a startup packed song in either background mode after the current
  scene draw. Continue the authored startup statements in order once the
  score is ready. Register intervals and input handlers when reached.
- Keep ordinary background tones and melodies on their existing paths.
  Test adjacent packed songs and a packed song after an explicit delay.
- Support top-level `pauseUntil` with an anonymous Boolean predicate and
  optional integer timeout. Keep rendering and earlier listeners active.
  Check the 50 ms poll cadence and the immediate path when already true.
- Compare archived and authored fixtures with pinned MakeCode. Audit
  Cycle 112 on the same manifest and inspect every changed smoke result.

## Evidence

- The archived Flappy Bird program now matches all 20 sampled RGB frames
  and sprite positions, including startup and two jumps. The pinned
  emulator registers the first obstacle interval after the background
  sequencer initializes. Linux now reaches the interval at the same
  point in the scene frame.
- Six focused fixtures matched 50 RGB and sprite-position samples.
  The three packed-song fixtures cover both background modes, consecutive
  songs and a song after a pause. The conditional-wait fixtures cover a
  held button, timeout and a predicate that is already true.
- The previous fiber replay matched 86 samples. Music checks passed 20
  visual comparisons, native SDL PCM and pinned score instructions.
- The native and MakeCode extension suites passed 192 tests.
- Cycle 112 retained all 170 smoke passes. The only changed smoke frame
  is the corrected opening frame of the Flappy Bird archive.
- Three other song archives matched all ten sampled frames each.
  A fourth archive retained its smoke hashes and still differs during
  three samples of its opening splash dialog. All seven samples after
  dismissal matched.
- The Vaisseau archive now lowers its conditional startup wait. Its next
  blocker is the call to a string-parameter procedure during startup.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
The corpus and delta reports use the prefix
`2026-12-15-cycle112-arcade-startup-timing`. The replay receipts use
`2026-12-15-arcade-startup-timing-*/receipt.json`.
