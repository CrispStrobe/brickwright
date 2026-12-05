# Admit Corsham and K-1013 Pascal-M in Brickwright

Owner: Media Lab integration, branch `feat/kim-pascal-floppy-consumer-dec5`.
Worktree: `/private/tmp/bw-pascal-consumer.4d6czR/app`.
Base: `1ee44b34b` (Brickwright #2355). Status: DONE.

Own the Pascal-M floppy media admission, drive-specific source staging,
and route labels in KIM-1 CP/M-65. Scope includes the KIM loader, localization,
Machines' existing Pascal actions, shared ASM disk selection, and their focused tests. Reuses the existing
Code worksheet and pins the assets from Media Lab #145.


Local qualification used the app's pinned bw-board. Both floppy routes
ran the sample, compiled 42 and 48 from Code, refused exports on
compilation and runtime failure, and reran 48 from a saved 512,512-byte
disk. Cross-drive reopen was refused. The three media and member hashes
match their Media Lab manifests. Thirty-six focused tests passed.
Hosted qualification remains pending on the stacked series.
