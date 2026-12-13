# Keep firmware graphics with the current run

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 12b6aff2ab8540a62bd8089e0e824788d16b2767
- Scope: Firmware VDU Controller viewer, its iframe page and stream bridge, and headless lifecycle tests. Excludes the shared BBC decoder, the general SDL runtime, firmware and supplier pins.
- Qualification: Replay VDU bytes through the stream and both renderer paths, including resets, reloads, timeouts and detached ports.
- Evidence: All 16 new regressions fail with the previous viewer, page and bridge. All 167 focused checks pass, including the actual BASIC VDU decoder, the Cortex-M firmware renderer packets and the headless Controller/SDL lifecycle tests.
