# EDR-DOS Machines entries

Owner: Codex Media Lab continuation. Status: DONE candidate.
Canonical base: 113d1ba0c03912c9f1a256b3dfbe28f1d27174cc. Implementation branch: feat/edrdos-machines.
Worktree: /tmp/bw-edrdos-machine-claim.GYbD6s.

Scope: the EDR-DOS functional XT and AT Machines entries, publisher ZIP
allowlist, existing verified floppy loading and related catalog and source
tests. The native downloader uses the pinned original publisher ZIP. Web and
restricted builds accept the original local ZIP or its extracted floppy.
Keep the existing Rust download policy and other floppy routes intact.

## Candidate verification

The rendered Machines dialog ran both entries against the original publisher
release, using a host IPC test substitute backed by the actual ZIP bytes.
The real debug runner booted both machine profiles on the exact shipping
Board pin 7ae919fdd9c88901617d0379bb537152154868de. Both reached the DOS
prompt, accepted commands, and read a guest-written file back after a fresh
boot of the saved floppy. Both rendered file pickers also booted the original
ZIP with native download disabled. Fifty-seven focused tests and the
machine-catalog pin check passed. Native WebView qualification remains open.
