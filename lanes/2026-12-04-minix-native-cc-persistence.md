# MINIX native C disk persistence

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: fe58acbbc
- Status: DONE — reproduction candidate
- Scope: Extend the browser-free native MINIX compiler check to snapshot a flushed boot disk, reopen the copy, and verify a previously compiled program. Document the CLI evidence and the remaining Controller work.

The pristine archive and prepared disk continued to compile and exit with 42
and 48. The opt-in persistence case reached `sync` and timed out twice. The
observed final ATA write completed both sectors, signalled IRQ and returned
status `0x50` with no ATA error. Headless QEMU reproduced the stall on the
full publisher disk. In fresh QEMU control boots from the same disk, `sync`
returned after login and after writing the source before compilation.
In another fresh boot, `cc bwprobe.c -o bwprog` in the root directory
returned zero and `/bin/sync` did not return within 60 seconds. The
new executable had yet to run. A separate boot missed the login deadline
of 25 seconds, and one build in `/tmp` hit the 60-second `cc` deadline.
The root cause and saved-disk reopen remain open. MINIX 1.7 and ELKS
DeSmet saved-floppy checks passed, and all 25 focused tests passed. No local
browser was launched.
