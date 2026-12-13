# Record wired 386DX supplier qualification progress

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `3a541c1b0af6121f1c86ba9fe1011f7deaabaac1`.
- Status: Done.
- Scope: Update the existing wired 386DX roadmap in `docs/TARGET-EMULATOR-PERFORMANCE.md` with the landed board and standalone editor evidence and the remaining Machines dialog acceptance. Excludes product code and package pins.

- Evidence: The landed board has green source CI at `417569fcb`. Circuit Editor PR #232 builds with the exact packaged engine and passes 112 focused checks. The browser-free DOM probe reached POST and showed the expected fault after a wire cut. The required complete board pin run is queued.
