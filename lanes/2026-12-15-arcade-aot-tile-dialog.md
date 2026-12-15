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

## Resuming the interrupted frame

The native host now keeps the remaining tile contacts, sprite cursor and
substep when a dialog interrupts the physics frame. It finishes the old
frame before starting the restored scene's next zero-delta frame. A
configured screen-edge move can also suspend between its horizontal and
vertical corrections.

The moving-contact replay covers one sprite touching two different tiles
and a second moving sprite waiting for its turn in the same substep. It
compares complete RGB frames and sprite poses across the dialog, the
completion of the interrupted frame and the restarted scene.

## Remaining work

- Dialogs reached by an explicit sprite move from another source callback
  still need full caller suspension. Verify that statements after that
  move wait for dismissal.
- Support local variables across yields and nested dialogs when the
  lowerer can represent their whole suspended frame.
- The remaining archive blockers are scoped in this audit's
  `corpus-delta.json`. In particular, qualify the countdown callback
  containing game-over configuration in `minango/mirukutyannkawaii`.
