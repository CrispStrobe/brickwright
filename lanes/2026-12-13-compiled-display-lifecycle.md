# Stop compiled Controller displays cleanly

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 3ec1a8dd78864520b6b8a0cf9d9106a4a80ebae6
- Scope: Compiled WASI and Cowgol Controller display host, compiled SDL viewer, SDL host channel and focused headless tests. Excludes compiler routing, firmware VDU and supplier pins.
- Qualification: Replay worker and SDL startup, output and disposal cases through the shipped hosts.
- Evidence: All 17 new regressions fail against the previous production hosts. All 78 focused checks pass using the local Emscripten compiler, including HTTP compilation and execution on both Wasm targets and the real Electron worker's debug and checkpoint sequence.
