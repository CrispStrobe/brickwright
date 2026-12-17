# Functional 386 frame budget

- Owner: Codex.
- Worktree: isolated Brickwright checkout on PortableSSD.
- Base: 2afd26a8a20e7a9f45aa2813829e70f63c5f9cd4.
- Status: DONE.
- Scope: cooperative pump options for functional 386 targets in wireMachineBench, its tracked mirror, focused tests and roadmap. Excludes vendor pins, wired 386DX, media loaders and Controller mount ownership.

The 386 bench uses the existing 8 ms cooperative wall budget and 1 ms simulated quanta. Twenty debugger user-path checks passed, and the 35-check bw-board run covered wall-budget debt, halt/reset behavior, AT devices, and the worker. The tracked runner mirrors matched.
