# Restore assembly source from a saved CP/M-65 disk

Done locally. Codex Code and Media Lab session.
Worktree /tmp/bw-cpm65-reopen-asm.Ro2etA/app. Main base 67f2ae1aa24f1ea9a8d2b41f822b25b4f69d77e0.

KIM-03. Own ASM worksheet source recovery from a selected saved CP/M-65 disk, the Machines-to-Code handoff, the shared source decoder, tracked mirrors, and guest and local checks.

The source recovery and Machines preflight regressions reproduced before the change. Unit cases cover all three drive geometries and a changed-length read. The pinned Corsham guest exported the first ASM build, recovered its source, ran edited source, exported again, and recovered the edited worksheet.
