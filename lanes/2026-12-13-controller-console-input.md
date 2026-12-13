# Keep Controller keyboard and mouse input usable through guest changes

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Active
- Base: ee8e3b37b46d4d09a91c6b4f3dc8acc33e91bbf4
- Scope: Machine Console input dispatch, pointer release and WebView focus, with focused tests. Excludes PC keyboard device emulation, serial protocol changes and file transfers.
- Qualification: Replay guest input through the real console handlers, including WebViews without pointer capture and retiring guest callbacks.
