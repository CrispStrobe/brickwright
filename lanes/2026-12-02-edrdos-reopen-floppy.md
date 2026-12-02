# Reopen an EDR-DOS work floppy

- Status: DONE in this candidate
- Owner: Codex Media Lab session.
- Base: 4ee84f8050a4ebbd8d41c64a78f71b679170af2c.
- Worktree: /tmp/bw-edrdos-reopen.P2vbur.
- Scope: EDR-DOS-only saved floppy verification, Machines help and focused tests, with the Media Lab roadmap entry. Reuse the landed local floppy override.

All 18 focused tests passed. The rendered Machines component booted the hosted
image on XT and AT at the exact Board pin. Each guest wrote a file, exported
its floppy, and read the file back after the local image was selected through
Machines with downloads disabled. Selection triggered no remote requests.
