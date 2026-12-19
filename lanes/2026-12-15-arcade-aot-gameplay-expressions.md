# Linux Arcade gameplay expressions

This batch adds fractional coordinates and velocities to gameplay operations
that consume them, along with several common predicates and numeric conversions.
Checked integer variables remain the native subset for ordinary authored values.

## Acceptance

- Compare named sprite centers, edges and speeds without discarding fractional
  bits. Preserve Arcade Fx8 conversions for sprite assignments and camera
  placement. Admit absolute and relative velocity writes.
- Compile single-statement branches and chained conditionals. Preserve the
  program random stream through percent checks and lazy Boolean expressions.
- Support explicit numerical rounding and signed `| 0` conversion for integer
  values. Qualify the integer clamp and directional wall-contact query.
- Compare complete RGB frames and sprite positions with pinned MakeCode.
  Re-run the archived 1,199 Cycle 112 entries, recompile newly passing titles
  with MakeCode and retain regression evidence.

## Evidence

- The Linux SDL audit passed 148 of 1,199 archived Cycle 112 projects, up
  from 136. All 136 previous passes retained all six smoke frame hashes.
  All 12 additions also compiled with pinned MakeCode. The manifest and
  all input hashes matched the previous audit.
- Two projects reached a new blocker. The archived tilemap companions for
  `lgmaciel/space-invaders` and `SimonVanherweghe/bijen-kapot-maken` differ
  from current pinned MakeCode generation and fail the companion check.
- Archived replays matched 22 RGB and sprite-position samples across
  `seeward/github-lesson-1` and `Yinxian02/LESSON-6-platform-game`. The
  latter exercises a repeated jump while a prior handler is playing a
  blocking melody. The queued jump preserves the original flight path.
- Five focused replays matched 71 complete RGB and sprite-position
  samples. Existing music and dialog replays matched 36 visual samples
  and five game-over traces. The music check exercised native SDL PCM.
- The focused unit suites passed 189 tests. The earlier reference corpus
  retained 203 RGB and state samples across 21 fixtures.
- A synthetic repeated-input replay still observed a one-sample timing gap
  as a blocking audio handler resumed. This batch qualifies queued and
  settled states separately from the audio transition.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
Use `2026-12-15-cycle112-arcade-gameplay-expressions-final.json` for the
full audit, `2026-12-15-cycle112-arcade-gameplay-expressions-final-new-pxt.json`
for the compiler check, and `2026-12-15-cycle112-arcade-gameplay-expressions-delta.json`
for the transitions and grouped first blockers. Focused and archived
replays are in `2026-12-15-arcade-gameplay-expressions-qualified/receipt.json`
and `2026-12-15-arcade-gameplay-expressions-archive/receipt.json`.
