# MINIX 1.7.5 XT Machines entry

Owner: Codex Media Lab continuation. Status: DONE candidate.
Canonical base: dbd0494e1d96b02540be7281dd79284b1c4d028e. Branch: feat/minix17-machines.
Worktree: /tmp/bw-app-minix17-catalog.Ify6Fk.

Scope: the MINIX 1.7.5 XT functional Machines entry, pinned to the original
floppy and notice published by Media Lab. Reuse the verified floppy loader
and the existing Controller video, keyboard and floppy export. Supply the
boot-monitor commands in the entry help and test actual boot and disk reopen.
Keep the separate MINIX 2.0.4 AT and other local floppy paths intact.

Media Lab #96 published the original floppy and BSD notice at
56b3db06ba4a9019297268ba3863aa12d8f1fed7. Its hosted run 46618234382 compared
the image with the publisher archive and passed the MINIX XT guest proof.
The rendered catalog downloaded that exact image, booted to the root shell,
saved a filesystem change and read it back after a fresh local boot.
The rendered local-only path booted the original image with no download.
All 44 focused app tests passed on Board 7ae919fdd9c88901617d0379bb537152154868de.
Released desktop qualification remains open.
