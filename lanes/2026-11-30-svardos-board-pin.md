# SvarDOS ATA board pin

Owner: Codex Media Lab continuation requested by CrispStrobe. Status: CLAIMED.
Base: `cba934854b9217584e2831eaf9ceccecc4466fa9`.
Isolated worktree: `$(basename "$PWD")`. Implementation branch: `pin/svardos-ata-board`.

Advance only the Brickwright bw-board supplier revision and the dependent
package locks, generated records, current-pin tests and workflow inputs.
Verify the named 386 HDD attachment and ATA write path on the new package.
The fix is bw-board #816, already merged upstream. Preserve the bundled
BIOS bytes and leave unrelated supplier pins alone.
