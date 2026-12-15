# Linux Arcade particle timing across scenes

## Acceptance

- Trace the discrepancy in the starfield replay with the pinned MakeCode
  clock and particle source state. Compare native and PXT frames at the
  same scene phase throughout the dialog, including later emissions.
- Restore the SDK lifecycle for particle sources. Clear and suspend them
  on modal entry. Re-enable surviving sources at scene restoration
  without reviving sources that have ended.
- Initialize the particle update clock when the first source is
  created. A program that starts its first effect in a controller
  callback uses elapsed time from that creation.
- Verify the original particle cases, the timing-sensitive cases and the
  archives that use particle effects or controls. Keep the tests
  headless and run them serially on the VPS.

## Trace

The original starfield replay opened the dialog on different frame
phases. On the pinned simulator, B was delivered at 110 ms and the
restored scene first rendered at 270 ms. Its last particle update
before the dialog was at 100 ms. Its next star emitted at 310 ms from
the resulting 170 ms first update. The earlier native replay opened at
120 ms and restored at 260 ms, resulting in a 160 ms first update and
a different random sequence after the next emission.

The phase-aligned replay preserves the real 110 ms button delivery
and 270 ms restoration on both sides. The native runtime keeps its
existing elapsed-time semantics. The shared harness compares each
explicit native frame to the PXT observation ten milliseconds later,
after the scheduled frame is presented.

## Verification

The particle verifier matched 399 RGB frames across 25 fixtures.
The phase-aligned starfield and the previously disabled starfield
each matched 24 frames, and the late-start effect matched 15. The
native and MakeCode extension suites passed 193 tests.

All 35 previously passing Cycle 112 projects with references to
`effects` or `particles` passed again with identical smoke hashes.
The cohort manifest and the comparison are in the receipt directory.

Receipts are in
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-15-arcade-particle-scene-clock`.
The original timing trace records the emitter clock, the next spawn
deadline and the random state before and after the dialog.
