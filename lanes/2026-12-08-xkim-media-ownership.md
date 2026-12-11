# xKIM media ownership and FAT round trips

- Owner: Codex
- Status: Done locally
- Base: d5c7fb9151bf72e72d346afddbb38b2cee0d7bff
- Worktree: /tmp/bw-xkim-media.HwVipH/app
- Scope: xKIM ROM and removable media reads, archive ownership, FAT helpers and their tests. Excludes Machines dialog and board engine internals.


The combined Node suite passed 181 checks with no skips. All 29 regressions
fail with the original three production modules substituted. The pinned
Corsham ROM was built locally and matched the Media Lab digest.

The new CLI check boots the monitor, reads a FAT12 file, edits memory, saves
Intel HEX, and reopens the bytes from the exported FAT image in a fresh guest.
The downloaded Media Lab proof passed the clock, directory and read checks
and all three timer wiring selections. The shared FAT code also passed the
DeSmet C saved-floppy rebuild and WDe's FreeDOS edit and cold reopen.

`node scripts/verify-kim1-xkim-media.mjs /path/to/xKIM.bin`

`BW_WDE_LIVE=1 node --test test/wde-headless.test.mjs`

`node scripts/verify-dos-guests.mjs elks-desmet`
