# Keep firmware graphics with the current run

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Active
- Base: 12b6aff2ab8540a62bd8089e0e824788d16b2767
- Scope: Firmware VDU Controller viewer, its iframe page and stream bridge, and headless lifecycle tests. Excludes the shared BBC decoder, the general SDL runtime, firmware and supplier pins.
- Qualification: Replay VDU bytes through the stream and both renderer paths, including resets, reloads, timeouts and detached ports.
