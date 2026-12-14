# Repair Robot Lab API ownership across model changes

- Owner: Codex.
- Worktree: isolated checkout.
- Base: dc978657e688081d25425c85e7640d4be3b96ffc.
- Status: Active.
- Scope: Robot Lab API motor waits, lifecycle results, and contact subscriptions across model replacement, Reset, Stop, and Close. Excludes extension bundles, firmware, physical devices, and app packaging.
- Qualification: Replay stale API handles and contact dispatch headlessly, then run real-worker and pane lifecycle suites.
