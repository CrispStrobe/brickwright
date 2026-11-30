# ELKS BASIC in Code and Controller

Owner: Codex. Status: DONE in this candidate. Branch: `feat/elks-basic-editor`.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `d1dfd0284`.

Scope: ELKS BASIC floppy and Code handoff, an ELKS-specific reopen action, and focused machine, browser, and Media Lab evidence.

The pinned ELKS release executes the editable BAS listing on a guest floppy.
The PC/XT proof ran the original, ran the edit, saved a guest-side change,
and booted the exported image. Those runs returned 42, 48 and 56. Focused
tests cover the media identity, invalid images, source limits, reopening
without a download, and preservation of guest files. The optional
`elks-basic` browser route drives the same entry points in the built GUI.
