# Reopen saved SvarDOS installer floppies

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-svardos-reopen.iziz0A.
Base: efeda4754da83d69100d84ce0a6b707c1d259d24.

Scope: SvarDOS installer raw floppy admission, help strings and focused tests. No changes to the common floppy loader or DeSmet catalog paths.

Saved raw disks use the unchanged 20250427 boot sector as the compatibility
check. The publisher ZIP and its extracted original image keep their full
checksum checks. Both focused tests passed. The rendered Machines dialog
booted the publisher ZIP on the exact AT board, wrote BWPROBE.TXT in the
guest and recovered its contents after opening the export through the same
entry with downloads disabled. A boot-sector mutation was rejected.
