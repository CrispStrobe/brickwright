# Ship the landed XT and xv6 board supplier

Owner: Codex Media Lab continuation. Status: IN PROGRESS.
Base: 33da75af39555c556cd4ba6f85bd9e71e4dc9d20. Isolated worktree: /tmp/bw-app-xt-board-pin.0izOpv.
Implementation branch: pin/xt-firmware-board.

Scope: advance the Brickwright bw-board package pin to the landed
17e4db8b3bfe3171a1571e184f84c8033642ce71. Refresh both package locks,
generated board metadata, exact source notices, firmware provenance
and pin-bound regression fixtures. This is the common supplier for
the GLaBIOS Machines and xv6 work. Their existing draft branches
will take this supplier as a prerequisite.
