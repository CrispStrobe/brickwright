# CP/M-65 native editor in Controller

Owner: Codex, branch fix/kim65-controller-editor. Status: DONE in this candidate.
Scope: CP/M-65 Controller terminal prompt handling in kim1-cpm65.js
and kim1-tty.js, the CP/M terminal help in kim1-l10n.js, and focused
KIM-1 terminal tests and headless proof.

Worktree: bw-kim65-controller.Om7mdf.
Base: 535650766f3adbf2e12f1d2acb02c32cb4399a4d.

The 12 focused Node tests passed. The headless Controller proof ran against
the app's bw-board pin 7ae919fdd9c88901617d0379bb537152154868de. It booted
the pinned Corsham ZIP, sent source through BEDIT, saved BWDEMO.ASM,
assembled it, confirmed the COM directory entry and ran it to Y.
Restoring the original CP/M prompt rule made that proof fail at the first
source line. The proof did not launch a browser.
