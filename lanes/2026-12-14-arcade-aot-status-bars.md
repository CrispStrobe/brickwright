# Linux Arcade status bars

This lane adds the pinned MakeCode status-bar package to the native Linux
Arcade executable route. It builds on the particle and music work and keeps
offline PXT resolution for both qualified package releases.

## Acceptance

- Admit the exact v0.4.1 and v0.4.2 package tags and commits. Retain the
  package licence and reject projects requesting other revisions or packages.
- Compile named and callback-local bars, attached lookup, appearance and
  placement, value and maximum writes, and zero and threshold callbacks.
- Compare complete RGB frames and sprite positions with pinned MakeCode.
  Exercise both releases, a vertical labeled bar, orientation and padding,
  attachment and destruction, transitions and callback-created bars.
- Re-run the archived 1,199 Cycle 112 sources and retain every previous smoke
  pass. Compile newly admitted smoke passes with pinned MakeCode. Preserve the
  run evidence and publish the feature branch with GitHub CI deferred.

## Evidence

- Six focused fixtures matched 84 full RGB frames and sprite positions in
  pinned MakeCode. Both package releases have a rendering replay with the
  same authored source.
- Clang AddressSanitizer and UndefinedBehaviorSanitizer reproduced all 84
  frames. All 186 focused native and MakeCode tests passed.
- Twenty-one earlier gameplay fixtures retained 203 RGB and state samples.
  Twenty-two earlier particle fixtures retained their 336 RGB samples.
- Cycle 112 yielded 131 smoke passes. The previous 130 retained every
  sampled RGB hash. Sixteen entries moved past project admission. One
  passed smoke and pinned MakeCode compilation, one lowered to an empty
  program, and fourteen encountered source-lowering gaps.
- The newly passing archived project, Cat Simulator, declares the package
  but never calls it. It matched 11 RGB frames and sprite positions in an
  additional replay. The focused fixtures independently exercise status
  bar execution. Several archived titles still require `forever` fibers,
  suspension, or general TypeScript features.
- The native application integration PR remains open. This branch is ready
  for inclusion without starting a separate hosted qualification run.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
The corpus reports are `2026-12-14-cycle112-arcade-status-bars-final.json`,
`2026-12-14-cycle112-arcade-status-bars-final-new-pxt.json` and
`2026-12-14-cycle112-arcade-status-bars-delta.json`. The rendering proof is
`2026-12-14-arcade-status-bars-qualified/receipt.json`. The archived replay is
`2026-12-14-arcade-status-bars-archive-qualified/receipt.json`. The other checks
are `2026-12-14-arcade-status-bars-regression.json`,
`2026-12-14-arcade-status-bars-particle-regression.json` and
`2026-12-14-arcade-status-bars-sanitizers.json`.
