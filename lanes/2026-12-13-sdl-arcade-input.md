# Preserve input order in the SDL Arcade controls

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 59ebaa72003a707cebf7ad868dec2445325cff35
- Scope: Shared SDL Arcade button queue and its interpreted and compiled runtime bindings. Excludes compiler routing, gallery assets, and the standalone browser qualification.
- Qualification: Exercise rapid button sequences, runtime replacement and teardown with the shipped headless Controller tests.
- Evidence: All 11 new regressions fail with the prior runtime bindings and controls. All 89 headless checks pass, including the shipped SDL viewer and both real HTTP Wasm compiler targets.
