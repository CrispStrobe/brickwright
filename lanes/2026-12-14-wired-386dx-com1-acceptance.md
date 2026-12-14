# Check wired 386DX COM1 in the built app

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `59ad2ee6fe87670a3feef1329b8b78857df0b069`, plus `feat/wired-386dx-com1-host`.
- Status: DONE on `integrate/wired-386dx-lessons`. Packaged execution awaits exact supplier qualification.
- Scope: one browser smoke test for Machines → Circuit → Controller, and its invocation after the existing hosted build and Chromium setup in the full app acceptance workflow. Keep package pins, existing KIM checks and workflow trigger policy fixed. Stage while supplier qualification is outstanding.

The `wired_386dx` input on `kim1-app.yml` runs the memory POST, Controller
COM1 echo and timer IRQ lessons against the same built app as the KIM-1 checks.
The verifier checks the served build stamp and both pinned supplier notices
before launching Chromium. It records output and failures in
`wired-386dx-browser.log` in the workflow artifact.

Local qualification used `node --test test/wired-386dx-build.test.mjs
test/workflow-trigger-coverage.test.mjs`, including stale app and supplier
records, missing evidence and disabled-by-default workflow coverage.
