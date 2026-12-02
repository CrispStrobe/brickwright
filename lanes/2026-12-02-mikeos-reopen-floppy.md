# Reopen MikeOS floppies

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-mikeos-reopen.yQ1N4U.
Base: 7d9790b9455c7e32791e77bc4359cfecd4fdc2d8.

Scope: MikeOS catalog, saved floppy verification, BASIC source restore, focused launch tests and Media Lab roadmap.

Both admitted MikeOS 4.7 base floppies share the same boot-sector SHA-256.
The saved-disk path validates that sector on user-selected raw images.
BASIC restores the root AUTORUN.BAS from the disk and checks it against the
same source rules as Run in Code.

Local proof: 56 catalog and FAT tests passed. The rendered Machines component
and pinned 386 runner booted both hosted lessons and reopened their exports
with downloads disabled. The desktop guest reopened a copied 179-byte file.
BASIC restored the edited listing and returned 54 after reopening. The hosted
browser probe now also reloads the app and reopens the export.
