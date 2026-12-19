# Linux Arcade cooperative scripts

This lane continues the Linux Arcade executable work after the native app
provider landed. It covers cooperative waits in startup, controller and
background scripts and includes the runtime source needed to rebuild a package.

## Acceptance

- Keep the render, input and physics loops available while an authored script
  waits. Support startup pauses, queued controller events,
  `control.runInParallel` and the Arcade `forever` aliases.
- Preserve sprite references and local state across yields. Verify nested
  conditions, loops, early return and repeated or overlapping invocations.
- Verify scheduler timing against pinned MakeCode with complete RGB frames.
  Include independent status-bar and movement updates running together.
- Re-run the archived 1,199 Cycle 112 sources and retain every previous smoke
  pass. Compile newly admitted smoke passes with pinned MakeCode.
- Deliver complete runtime sources and licences in the Linux archive and
  verify the archive through the native-app provider. Rebuild and replay an
  executable using only the extracted source tree and system tools.

## Evidence

- Six focused fixtures matched 86 full RGB frames and sprite positions in
  pinned MakeCode. They exercise startup registration timing, repeat cadence,
  independent background work, queued button handlers, pause inside nested
  loops and branches, and cooperating status-bar and movement callbacks.
- The native and MakeCode extension suites passed 188 tests. Twenty-one
  earlier gameplay fixtures retained 203 RGB and state samples.
- Six package and provider checks passed, including a rebuild from the
  extracted runtime source, a relocated execution through the native-app
  provider, archive transport verification, and deterministic packaging.
- The archived corpus grew from 131 to 136 Linux smoke passes. Every earlier
  pass retained its RGB hashes. All five additions compiled with pinned
  MakeCode, and three changed pixels during the smoke schedule.
- An extended archived replay matched eight RGB and pose samples for
  Assets Ed Steve. Lempar Bola matched all 18 RGB frames and 17 of 18 pose
  samples. In the remaining sample MakeCode had already created the second
  queued projectile and the native executable created it on its next tick.
  The replay records this timing difference.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
Use `2026-12-14-cycle112-arcade-fibers-final.json` for the audit,
`2026-12-14-cycle112-arcade-fibers-final-new-pxt.json` for the compiler check,
`2026-12-14-cycle112-arcade-fibers-delta.json` for transitions and grouped
blockers, and `2026-12-14-arcade-fibers-qualified/receipt.json` for the focused
replays. Package archives and checksums are in
`2026-12-14-arcade-fibers-package-qualified`. The two archived replays are in
`2026-12-14-arcade-fibers-archive/receipt.json`.
