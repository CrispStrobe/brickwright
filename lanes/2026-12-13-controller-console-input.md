# Keep Controller keyboard and mouse input usable through guest changes

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: ee8e3b37b46d4d09a91c6b4f3dc8acc33e91bbf4
- Scope: Machine Console input dispatch, pointer release and WebView focus, with focused tests. Excludes PC keyboard device emulation, serial protocol changes and file transfers.
- Qualification: Replay guest input through the real console handlers, including WebViews without pointer capture and retiring guest callbacks.
- Evidence: All 12 new regressions fail with the prior Machine Console. All 141 focused headless checks pass, including live keyboard input in OpenSE BASIC and Controller input, file and display interactions.
