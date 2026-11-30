# GW-BASIC on the FreeDOS PC/XT

Owner: Codex, branch `feat/gwbasic-dos`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `81cf4981230a468f639251b72fd4d9ecb08cdd0b`.

Scope: the Machines catalog and its targeted tests, plus the Media Lab
roadmap. The Media Lab owns the reviewed floppy and its reproducible recipe.

The app uses the immutable manifest at Media Lab revision
`c5175dad632c609d22c03b7031f52bb5d8b41e1d`.
The exact publisher EXE rebuilt byte-for-byte, the hosted XT proof passed,
and the Brickwright launcher resolved and dispatched the verified image.
All 34 machine-library launch tests passed.
Chromium also imported the manifest in the full application, edited and ran
the sample in Controller, and exported the disk containing the result 140.
The checked-in browser probe supports both manifest import and the named row.
