# Repair Getting Started project launches and keyboard focus

- Owner: Codex
- Worktree: isolated sparse checkout
- Base: 842ca53352eba84904e35f30616e5e3da54595f6
- Status: Done
- Scope: Getting Started modal and GUI launch ownership, shared CAD project cancellation at the file-load boundary, and focused app tests. Excludes example content, CAD geometry, and Robot Lab physics.
- Qualification: Replay foreign, stale, refused and cancelled project opens and exercise the real modal and CAD loader with headless fixtures.
- Evidence: Twenty-two focused failures reproduced on the prior code. Local coverage exercises the starter modal, Code catalog, CAD loaders, and real Scratch/sidecar load coordination.
