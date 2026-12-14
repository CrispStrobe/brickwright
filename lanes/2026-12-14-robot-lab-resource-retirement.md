# Repair Robot Lab resource retirement

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 73417480c15152b8e9f7a410a3636b38ef360f48.
- Status: Done.
- Scope: Robot Lab pane, physics session, hub, manual-drive, and renderer cleanup when a retirement callback fails. Excludes real radios, physics math, and app packaging.
- Qualification: Replay independent teardown failures headlessly, then run related pane, transport, and real physics-worker suites.
- Evidence: All 359 Node 22 headless tests passed, including Robot Lab model and transport admission plus real worker and Scratch VM clock coverage. All 18 new cleanup regressions failed on the baseline and passed with this change.
