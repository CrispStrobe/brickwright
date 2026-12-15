# Rebuild Electron Starter WASM against the current compiler pin

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 24fdc49ef8046d154d2b64c962e6c7bf6aa6dd9c
- Scope: Regenerate the bilingual Electron WASM catalogue and any changed shipped programs using the pinned compiler and Emscripten. Excludes compiler sources, runtime routing and supplier pin changes.

- Evidence: Rebuilt all 38 editions with the pinned Emscripten 3.1.64 toolchain on the VPS. The BASIC and compressed Wasm payloads are byte-identical. The catalogue records the current compiler revision and generated C digests. All 39 checks passed, including execution of every shipped program.
