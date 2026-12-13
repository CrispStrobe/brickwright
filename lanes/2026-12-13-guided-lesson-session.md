# Repair Guided Lessons progress, project opens and drawer controls

- Owner: Codex
- Worktree: isolated sparse checkout
- Base: f58aa519c56e51caf8f1d5d35be5c2b49b0c4583
- Status: Done
- Scope: Guided Lessons UI, running lesson request ownership, progress and keyboard/pointer interactions. Excludes lesson circuit assets, gallery loaders, Academy, and simulator behavior.
- Qualification: Replay saved and corrupted progress, delayed project results, small viewports and pointer interruptions against the shipped React drawer.
- Evidence: Twenty new regressions fail with the prior code. Local coverage includes the full lesson catalogue, actual Python Academy exercises, simulator-backed Logikus examples and the rendered lesson drawer.
