# Repair Robot Lab API ownership across model changes

- Owner: Codex.
- Worktree: isolated checkout.
- Base: dc978657e688081d25425c85e7640d4be3b96ffc.
- Status: Done.
- Scope: Robot Lab API motor waits, lifecycle results, and contact subscriptions across model replacement, Reset, Stop, and Close. Excludes extension bundles, firmware, physical devices, and app packaging.
- Qualification: Replay stale API handles and contact dispatch headlessly, then run real-worker and pane lifecycle suites.
- Evidence: All 351 Node 22 headless tests passed, including live physics and Scratch VM programs, brick inputs, and pane admission. All 18 new regressions failed on the baseline and passed with this change. A successful Reset model handoff passed on both versions.
