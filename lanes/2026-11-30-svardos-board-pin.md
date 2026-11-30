# SvarDOS ATA board pin

Owner: Codex Media Lab continuation requested by CrispStrobe. Status: DONE locally.
Base: `cba934854b9217584e2831eaf9ceccecc4466fa9`.
Isolated worktree: `$(basename "$PWD")`. Implementation branch: `pin/svardos-ata-board`.

Advance only the Brickwright bw-board supplier revision and the dependent
package locks, generated records, current-pin tests and workflow inputs.
Verify the named 386 HDD attachment and ATA write path on the new package.
The fix is bw-board #816, already merged upstream. The bundled BIOS bytes
remain identical. CrispBASIC #22 updates the shared catalog identity
upstream. The concurrent bw-circuit-ui pin on Brickwright main is retained.

The Node 22 run passed 105 focused tests, including the pin history checks
with all four supplier histories. The GUI's 386 media route passed a
multi-sector write. Using the previous board implementation caused the
same test to see ATA busy (80h) instead of write readiness (58h).
The [exact bw-board CI run](https://github.com/CrispStrobe/bw-board/actions/runs/46470522911)
must qualify before landing.
