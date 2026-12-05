# MINIX edited rebuild after reopening the disk

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-minix-guest-diag.t7ehoe
- Base: ff408ee85bafa0f35dd57ba4f09a7ca672e32b64
- Status: DONE in candidate
- Scope: Diagnose the reopened MINIX native C rebuild in a local QEMU guest using temporary copies of the original media. Record the measured controls and any verified guest workaround in this lane and the MINIX qualification guide. The catalog image, MINIX browser verifier and board pin are outside this scope.

QEMU 11.0.2, 486 CPU, 64 MiB RAM, write-through IDE, and a 1997 RTC booted
fresh copies of the checksum-verified publisher disk. A native build
returned 42 and an orderly shutdown returned the disk to the boot monitor.
A new QEMU process booted a copy, ran the restored executable, and built a
new source and output file that returned 48. A process listing with both
periodic daemons running ended in the shell, although its marker and prompt
were beyond byte 4,000 of color text memory.

The exact Brickwright batch at `b75360488` passed the headless `persisted`
case with one temporary change to its verifier. It read 8,160 bytes instead
of 4,000. The disk, compiler command and board pin `b63701e5` were the same.
Both pinned 386 color text profiles latched a CRTC start of 80 character
cells but returned an unchanged framebuffer. The supplier renderer fix has
its own lane. No guest media changed.
