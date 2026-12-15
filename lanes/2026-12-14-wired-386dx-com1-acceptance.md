# Check wired 386DX COM1 in the built app

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `59ad2ee6fe87670a3feef1329b8b78857df0b069`, plus `feat/wired-386dx-com1-host`.
- Status: Probe staged. Hosted execution awaits package adoption.
- Scope: one browser smoke test for Machines → Circuit → Controller, and its invocation after the existing hosted build and Chromium setup in the full app acceptance workflow. Keep package pins, existing KIM checks and workflow trigger policy fixed. Stage while supplier qualification is outstanding.
- Verification: All eight app COM1 contracts passed, the browser script parsed, and the gate-shape audit found no suspects in it. The workflow retains its existing triggers, jobs and steps, with one added probe after the shared server starts. No browser ran locally.
