# Use a selected CP/M-65 disk when running ASM from Code

Done locally. Codex Code and Media Lab session.
Worktree /tmp/bw-cpm65-saved-asm.NZDngG/app. Main base 6b1cf45f7928f664551dea63fb775c03d1fc69ff.

KIM-03. Own the KIM-1 CP/M-65 saved disk handoff to ASM in Machines and collision-free ASM and COM filenames in the Code runner. Keep pinned media and the upstream source staging module intact.

The Machines regression reproduced the dropped disk and the Corsham guest reproduced the filename collision before the change. All 78 focused tests and the hosted CLI check for SPI SD, Corsham and K-1013 passed afterward.
