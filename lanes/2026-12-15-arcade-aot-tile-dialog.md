# Linux Arcade tile-overlap dialogs

A top-level `game.splash` or `game.showLongText` in
`scene.onOverlapTile` suspends the native callback until the dialog is
dismissed and its continuation is due. The continuation retains the
sprite generation and tile coordinates. Other handlers already selected
for the same location run in dispatch order after the continuation.
The parent physics and frame callbacks stop while the tile dialog owns
the display.

## Verification

- The tile-dialog replay compares complete RGB frames and sprite poses
  with the pinned PXT simulator. The fixture dismisses consecutive
  dialogs, reads the saved sprite position, edits the original tile and
  executes a second handler that had already matched that location.
- The unmodified Cycle 112 archive `chujiamo/maze1` ran through its
  original Japanese startup dialog and the lava collision. Five sampled
  RGB frames matched PXT, including four while the lava splash was
  active. The native trace separately asserts that the game-over state
  starts after the second dismissal. Terminal game-over pixels were
  outside the comparison.
- The 17-project dialog cohort has 15 native smoke passes, including
  the maze. All 14 previous smoke results stayed identical.
- The native probe suite passed 159 tests.

Replay with `node scripts/probes/arcade-linux-aot/verify-tile-dialogs.mjs
<new-output-directory>`. Receipts live in
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-15-arcade-tile-dialog/`.

## Remaining work

- The current implementation opens a new physics frame after the
  continuation. Preserve the interrupted substep and remaining contacts
  at other locations for moving multi-contact scenes. Test a sprite
  crossing multiple tiles and a second moving sprite during dismissal.
- Support local variables across yields and nested dialogs only when the
  lowerer can represent their whole suspended frame.
- The remaining archive blockers are scoped in this audit's
  `corpus-delta.json`. In particular, qualify the countdown callback
  containing game-over configuration in `minango/mirukutyannkawaii`.
