# Linux Arcade dialog dismissal and scene timing

## Acceptance

- Return to the parent scene on the dismissal frame. Render it with a
  zero scene-time delta and run callbacks already registered in that
  scene. Keep the waiting script suspended until its next poll.
- Continue the script at the next 50 ms poll. Consecutive dialogs use the
  still-running poll schedule. Controller handlers stay disabled until
  the dialog's continuation is ready. Held directions still reach the
  restored scene, and later releases can fire their registered handlers.
- Apply pagination actions after rendering the current text page, in
  the SDK's forward-then-back order.
- Use active scene time for gameplay and update intervals. Keep the
  modal's display and the scheduler on elapsed time. Move lifecycle and
  controller registrations into their authored startup continuation.
- Clear particle sprites on dialog entry. On return, let the same
  sources emit using the pinned engine's elapsed-time update.
- Compare archived gameplay through dismissal with the pinned MakeCode
  simulator. Run the existing dialog and particle regression fixtures
  headlessly and audit the unchanged Cycle 112 manifest.

## Evidence

- Maddie Girl Run now matches ten sampled RGB frames and sprite-position
  snapshots, including dismissal and the first gameplay frames.
- Hungry Dino now matches ten sampled RGB frames and sprite-position
  snapshots. Restoring MakeCode's particle timing also fixes its
  four-pixel discrepancy immediately after dismissal.
- The A Game and Clicker Hero replays retain all twenty exact samples.
- The 1,199-entry Cycle 112 audit retained all 170 smoke passes with
  unchanged frame hashes. The corpus uses button taps; deterministic
  replays with held inputs cover the dismissal transitions.
- The native and MakeCode extension suites passed 193 tests. The
  particle verifier matched 336 frames across 22 fixtures. The dialog
  verifier and final targeted rerun cover pagination, poll boundaries,
  redraws, held directions, releases and countdowns.
- The packaged Linux fixture restored the parent scene twice, resumed
  the script on schedule and accepted a fresh controller press. It ran
  with SDL's dummy drivers.

The receipt root is `/mnt/storage/brickwright-corpora/native-linux-audit`.
The two archive receipts are `2026-12-15-arcade-dialog-maddie-girl-run-resume/receipt.json`
and `2026-12-15-arcade-dialog-hungry-dino-final-redraw/receipt.json`.
The other replays are in `2026-12-15-arcade-dialog-a-game-resume` and
`2026-12-15-arcade-dialog-clicker-hero-resume`. The tested executable
archive and its trace are in `2026-12-15-arcade-dialog-resume-package`.
The regression receipts are in `2026-12-15-arcade-dialog-resume-qualification`.
The Cycle 112 report and comparison are
`2026-12-15-cycle112-arcade-dialog-resume-particles.json` and
`2026-12-15-cycle112-arcade-dialog-resume-delta.json`.

## Next dialog coverage

- Match sustained particle effects after a dialog opened during gameplay.
  The starfield fixture matches on dismissal and the next active frame.
  At 320 ms its next star has a different horizontal position, and no
  nearby PXT sample matches. Check emitted-particle timing and random
  consumption against `2026-12-15-arcade-dialog-resume-starfield-samples.json`.

- Qualify UTF-16 literal dialogs using the pinned font12 JRES asset. Hash
  the font input, establish its license and retain notices in the Linux
  package. Match dialog wrapping, 12-pixel glyphs and full RGB for the
  existing Japanese, Chinese and Korean corpus cases.
- Qualify runtime dialogue arguments with the Simple Interest archive.
  Verify numeric formatting, including fractional results, before
  widening the existing integer expression subset.
