# Reopen saved DeSmet C floppies from Machines

- Owner: Codex root
- Worktree: /tmp/bw-elks-desmet-reopen.av1kSg
- Base: 9475484c2aef2fe5bd0a7060c3c5c9f820a82a94
- Status: DONE, candidate awaiting hosted qualification
- Scope: local floppy verification, DeSmet ELKS lesson adapter and catalog row, focused tests and roadmap status.
- Verification: 23 focused tests passed. The production library and PC/XT runner used the exact Board pin and app BIOS. They compiled edited C to 48, captured and reopened the floppy, ran the restored source again, and compiled a subsequent edit to 54. Reopening disks with a changed compiler or build script failed. Checks also cover cancellation and keeping release ZIP verification strict.
