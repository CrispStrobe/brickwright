# Isolate Robot Lab local transport routes

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 93c2ec9bb8c2a8634dd2acd14e0ff83401d6bd18.
- Status: Done.
- Scope: Robot Lab WebSocket and HTTP endpoint ownership across hosts and concurrent controllers, and retirement behavior in the virtual transport controller. Excludes real radios, native builds, and guest code.
- Qualification: Replay concurrent simulated routes and retirement in Node, then run related transport and routing suites.
- Evidence: All 265 Node 22 transport and routing tests passed, including bundled guest programs. All 13 new regression cases failed on the baseline and passed with this change.
