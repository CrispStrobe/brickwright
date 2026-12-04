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

BIOS disk driver control. On fresh QEMU copies only, the partition's MINIX
boot parameter sector was set to `c0=bios` and `hd=bios`. Both runs reported
`bios-d0` and created the source. One printed `built-0` but gave no next
shell prompt within 50 seconds. The other returned from a clean-disk flush
but did not reach `built-0` in the compile-and-flush chain within 65 seconds.

The same two parameters were applied to a temporary copy of the verified
prepared disk in the Brickwright CLI at board pin `b63701e5`. It booted
with `bios-d0: 131040 sectors`, accepted typed source, compiled it, ran it
with exit status 42, and timed out at the 120-second `sync` observation.
The catalog image and default boot parameters remain at their reviewed pins.
