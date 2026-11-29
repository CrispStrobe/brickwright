# KIM-1 CP/M-65 SPI media

Owner: Codex, branch `feat/hosted-kim1-cpm65`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `13f90b6ce394eb7e35cadf625bbb1ff151e90f48`.

Scope: the CP/M-65 Machines entry in `machine-manager.jsx` and its mirror,
`kim1-cpm65.js`, `kim1-l10n.js`, focused browser and unit proofs, fetch
pinning, and the Media Lab roadmap. The upstream package and its hosted checks are in
[Media Lab #56](https://github.com/CrispStrobe/brickwright-media-lab/pull/56).

The archive pin is `7f326bb657f197dd05fc2b2494bafc8905521583` with SHA-256
`fbc279a0898d48e7832227092519efaee66249467cb40733fdbf046ae45ff450`.
The production Chromium probe downloaded it, booted to A>, ran DIR and
TYPE HELLO.ASM, entered and exited full screen, and stopped. All three
original local archives booted and returned to A> after DIR in the same
build, with zero page errors. The 25 focused tests and mirror check passed.
