# Repair ownership of desktop project opens and saves

- Owner: Codex
- Worktree: isolated sparse checkout
- Base: 657aa835a4386a03850612d0c29e760096248795
- Status: Done
- Scope: Desktop project document commands and frontend bridge, native-save snapshot ownership, and atomic replacement of desktop project files. Excludes artifact exports, permissions expansion, installers and project file format.
- Qualification: Replay concurrent opens, cancels and saves, stale VM changes, and file replacement failures using headless bridge and focused Rust tests.
- Evidence: 169 focused Node tests and 9 focused Rust tests passed. The original implementation failed all 18 cases in the first baseline replay.
