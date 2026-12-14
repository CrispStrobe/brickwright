# Repair Robot Lab connection provider handoffs

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 97e724eca1dd5074dbe47fdf1424963575330aa1.
- Status: Done.
- Scope: Robot Lab extension provider ownership within one Scratch runtime and connection admission when the VM or selected brick changes. Excludes extension bundles, firmware, native builds, and physical devices.
- Qualification: Replay delayed provider handoffs and connection invalidation in Node, then run related routing and extension suites.
- Evidence: All 283 Node 22 transport and routing tests passed, including bundled guest programs. All 18 new regression cases failed on the baseline and passed with this change.
