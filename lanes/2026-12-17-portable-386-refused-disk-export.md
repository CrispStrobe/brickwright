## Standalone 386 keeps the guest state after a refused disk export — DONE

Owner: Codex. Base: b639199d5.
Scope: adopt bw-board@c783832239f7eb59d446f4eb2e601e3aedcb448d (PC emulator 0.36.6).
A busy floppy or ATA disk export restores the prior run or pause state.
A successful save still pauses the PC.

The full windowless WebKit probe passed on 0.36.5, completing verification
of the pending floppy write guard. The new busy ATA export assertion
reproduced the unwanted pause on that same package. The full probe passed
again on 0.36.6, including refused floppy and ATA exports and the paused
ATA case. Thirteen installed package tests and five Brickwright tests passed.
All 97 player assets matched the installed package and were reused offline.
