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

On the stock publisher disk, QEMU with write-through IDE caching exposed
the actual MINIX V2 directory entries and data after the build. In one run
the guest printed `result-42` and never reached the next prompt within 65
seconds. After QEMU stopped, both new files were on disk. A second run
chained compile, run and sync on the same command line and printed
`disk-ready`. The two files were on that disk as well. After both runs,
new QEMU boots entered recovery and failed to reach login. Offline
inspection confirmed the stock `root=unknown` and `usr=unknown` entries
and the startup script's unconditional separate-`/usr` recovery commands.

On a temporary copy with `root=/dev/c0d0p0` and the recovery branch reduced
to a root-filesystem check, the compile-and-sync chain again reached
`disk-ready`. The reboot reached the zone map, inode map and inode list
checks. It had yet to reach login at the 65-second deadline, so that
startup-script change remains experimental.

Brickwright's headless runner at the pinned board revision completed the same
compile, run and sync chain and accepted an ATA snapshot. A fresh boot from
that snapshot printed the same unclean-shutdown recovery errors as QEMU and
missed login at the 120-second deadline.

The orderly QEMU control used the original checksum-verified publisher disk
with write-through IDE caching. The guest returned 42 and `shutdown -h now`
returned control to the MINIX boot monitor. A new QEMU process booted the
same disk and printed `reopened-42` after reading the saved source and
executing the saved program.

The Brickwright CLI also passed the orderly shutdown and recovery stages.
The guest returned 42, reached the boot monitor and yielded an ATA
snapshot whose digest was verified. The fresh runner read `demo.c` and
the restored executable returned `saved-42`. The first follow-up attempt
wrote edited source but stalled before the next compiler command appeared.
The verifier exposes the reopen and edited rebuild checks separately.

The second run reproduced the successful reopen and exit 42. It echoed the
complete chained write/build/run command for the edit but did not produce
`result-48` within 120 seconds. That separately selectable case remains
a reproducer.

A fresh Brickwright replay again recovered the original source and exit
42. A build to a new source and output filename timed out before the
source-write marker appeared. In QEMU, the corresponding fresh-disk
replay produced that marker, then timed out before linking the new
output file. A staged QEMU run made the edit immediately after login,
before running the restored executable. `cc -E edit.c` printed the
expected source and missed the shell-return marker. No linker or
overwrite step had run.

A repeat produced the same preprocessor output and missed the shell-return
marker within 55 seconds. F1 and F2 sent through QEMU did not produce a
guest dump, so the specific process or interrupt wait remains unknown.
