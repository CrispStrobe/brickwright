# Report the complete browser-free DOS guest audit

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 8e5ea784bff3ee064567fe0168ee46439d5cf71d
- Scope: CLI inventory, explicit skip reasons and machine-readable per-route results for verify-dos-guests. Includes focused tests and usage documentation. Excludes media, emulators and existing guest assertions.

- Evidence: Ten unit tests pass. The preceding CLI rejected the inventory flags. The replacement listed all 38 routes and identified Berkeley Logo 5.3 as requiring the original archive. On the exact board pin, MS-DOS 4 XT, FreeDOS XT, PDOS XT, TinyASM and SQLite each met their existing live guest assertions. Selecting Logo 5.3 without media and TinyASM together returned exit 1, preserved the missing-media reason, and still ran TinyASM successfully.
