# Keep Robot Lab gallery scrolling and keyboard navigation working

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 043c1d344a9f899072ca4443f937bfb6f36c3174
- Scope: Robot Lab gallery observer fallbacks, incremental rendering and keyboard focus. Excludes model and program loading, catalogue data, simulator physics and media.
- Qualification: Exercise batch appending and focus with the production React gallery and simulated WebView observer failures.
- Evidence: All 12 new regressions fail with the prior gallery. All 320 headless checks pass, including the shipped catalogue and model/program preparation, real DOM scroll and focus checks, and observer failure simulations.
