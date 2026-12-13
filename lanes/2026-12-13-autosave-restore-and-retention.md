# Repair autosave restore, folder retention and History controls

- Owner: Codex
- Worktree: isolated sparse checkout
- Base: 340e48a27b24ca16c1730c396f3626a62de36ba4
- Status: Active
- Scope: IndexedDB autosave, opt-in folder retention in browser and Tauri, saved-version History UI and focused tests. Excludes native dialog bridge, editor undo implementation, and project file format.
- Qualification: Replay intervening edits during restore, asynchronous folder changes and retention over unrelated files. Use headless GUI tests and pure Rust file-retention tests.
