# Hosted CP/M-65 SPI SD and K-1013 development disks

Owner: Codex, branch feat/kim65-hosted-all. Status: DONE in this candidate.

Scope: SPI SD and K-1013 hosted asset records, their localized Machines
description and focused pin tests. Media Lab PR #85 owns the archives.
Brickwright PR #1959 owns the matching Corsham pin and is the stack base.
The native editor prompt is owned by Brickwright PR #1957.

Worktree: bw-kim65-hosted-all.A0JBhw.
Base: 9a8949a5069b3cd92521acdab2f209727015944c.

Media Lab PR #85 merged the exact development archive revision
ffa863cf74fc249268796fd646d61e5aba4e5c71. All 12 focused tests passed.
A headless Machines probe verified and booted all three downloaded disks.
Combined with PR #1957, it edited source in the native editor and assembled
and executed the changed program to Y on both newly hosted drives.
