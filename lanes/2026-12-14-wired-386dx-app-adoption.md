# Adopt the qualified 386DX suppliers and Machines route

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `e89923f1074c6d3114f7632793518d012611c44f`.
- Status: Done candidate.
- Scope: Continue `feat/wired-386dx-machines` with the exact qualified bw-board `417569fcb` and bw-circuit-ui `3d6bbe4` package pins, both lockfiles and their current derived app records. Keep PR #2759 and its existing supplier contracts independent. Preserve historical receipts.

- Evidence: [Board CI](https://github.com/CrispStrobe/bw-board/actions/runs/49164469396) and [Circuit Editor CI](https://github.com/CrispStrobe/bw-circuit-ui/actions/runs/49176916868) passed at the exact pinned revisions. Both suppliers are on their default branches. npm generated the two lockfile updates. The app verifier matched all 13,946 Board files and 1,543 Circuit Editor files to the source packages and verified a single Board resolution. BIOS, DOS, CP/M and 386 media and the seven 8086 demos retain their bytes. The local run passed 108 focused host checks plus the generated record verifiers. Full app qualification remains pending.
