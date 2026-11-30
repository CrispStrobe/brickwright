# CP/M-65 disk image save and reopen

Owner: Codex, branch `feat/kim1-cpm65-save-image`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `12625d823d8b67de4d2abbb2f3c43a85102dc42a`.

Scope: the KIM-1 CP/M-65 Machines row and shared KIM TTY session, disk
image import and export, localized labels, focused proofs, and roadmap.
The matching Media Lab project documents the three disk formats.

Chromium exercised the production TTY loader and browser image export for all
three interfaces. The guest renamed HELLO.ASM, exported a raw image, then
read the renamed file in a fresh session. The 31 KIM-1 unit tests passed.
The full Machines browser script now covers Save image and reopen.
