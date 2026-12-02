# Ship the landed XT and xv6 board supplier

Owner: Codex Media Lab continuation. Status: DONE CANDIDATE.
Base: 33da75af39555c556cd4ba6f85bd9e71e4dc9d20. Isolated worktree: /tmp/bw-app-xt-board-pin.0izOpv.
Implementation branch: pin/xt-firmware-board.

Scope: advance the Brickwright bw-board package pin to the landed
17e4db8b3bfe3171a1571e184f84c8033642ce71. Refresh both package locks,
generated board metadata, exact source notices, firmware provenance
and pin-bound regression fixtures. This is the common supplier for
the GLaBIOS Machines and xv6 work. Their existing draft branches
will take this supplier as a prerequisite.

The package specs and both lock resolutions agree. Every file in the
packed bw-board payload matched a blob at the exact landed revision.
The regenerated census, capability and language reports, licence notices,
BIOS provenance and all seven vendored 8086 demo ROM checks passed.
The xv6 Machines proof used the same supplier to boot the hosted pair,
write a file, export the filesystem and reopen it in a fresh COM1 session.
The GLaBIOS Machines proof already qualified clean POST and DOS input
with this revision. Hosted app qualification is pending.
