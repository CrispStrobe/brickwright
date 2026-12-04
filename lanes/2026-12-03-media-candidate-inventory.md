# Media Lab candidate inventory refresh

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 960bfe4694f33c89db0737362d44d74461bf3e36
- Status: DONE
- Scope: Update the Media Lab inventory and candidate links to the current reviewed revision. Recheck five DOS workloads against their current Machines download routes.
- Evidence: The upstream tree at `322937a64254e96117ff02f6a0fc2aabc345d30e` contains 55 project manifests. CLI checks passed for Floppy Bird, ImgEdit, SQLite and EDR-DOS on XT and AT. The production PDP-11 downloader verified the archive and extracted disk. All 12 PDP-11 tests passed with the original disk, including all four ACK languages, without skips.

The upstream tree at `206e77de1b29cdb0be362775e3c06dc4367b8d6b` still has 55
manifests and adds the C-Octo WebAssembly runtime to its CHIP-8 manifest.
Against Brickwright main at `6015dd3b6`, all five DOS workloads passed again.
Floppy Bird entered gameplay, ImgEdit saved the painted pixel, SQLite retained
the updated row, and both EDR-DOS variants reopened the file they saved. These
checks ran without a browser at board pin `b63701e58f47b949503a0779eb8453bab3262c91`.
