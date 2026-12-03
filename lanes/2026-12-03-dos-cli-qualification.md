# Browser-free DOS guest qualification

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-dos-cli-qualification.lGvYiU
- Base: beb3d7bd41d14d7bde62c466598134823d67f887
- Status: DONE
- Scope: Production Machines download and boot via the pinned 386 emulator, with a single CLI entry covering editable TPASM, live SQLite, lDebug keyboard input, WDe disk edits and DOjS VGA plus BMP export.

Ran all five in one CLI call on the app's exact bw-board pin
17e4db8b3bfe3171a1571e184f84c8033642ce71. TPASM assembled an edited
immediate value to the expected Intel HEX. SQLite kept its update across
two submissions. lDebug reached the original breakpoint, WDe persisted
the edited byte in the nested FAT12 file, and DOjS rendered the edited
sketch and wrote the 320×240 BMP after Space. Unknown guest selection
returned exit 2 with usage. The run did not launch a browser.
