## Standalone 386 PS/2 polling with reporting disabled — DONE

Owner: Codex. Base: 4184ad9.
Scope: adopt bw-board@f37dc935a3d393e5e3800f0a24d7a83482a307f2 (PC emulator 0.36.3)
so a guest that disables automatic reports can still poll mouse samples.

All 97 player assets matched the installed package and were reused offline.
Both changed source assets also matched the pinned upstream bytes.
Five Brickwright tests passed, with 81 focused bw-board tests, 13 installed
package tests and two installed Worker ROM probes. The windowless WebKit
probe passed the pointer sequences and timed out later reopening an
exported ATA disk.
