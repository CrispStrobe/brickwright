# Bind Controller file operations to the active machine

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 6c20f920683f08ff6073c74032c7c2cd42fc1564
- Scope: BASIC and CP/M Controller file pickers, shared file operation ownership, terminal reset and headless tests. Excludes media formats, machine boot and native download transport.
- Qualification: Replay delayed selection, reset, drive replacement and unmount through the production Controller actions.
- Evidence: All 12 new or strengthened regressions fail with the prior Controller code. All 129 focused checks pass, including the live OpenSE keyboard case, CP/M image handling, actual Controller file inputs and the BASIC reset path.
