# Repair Robot Lab clock lifetimes

- Owner: Codex.
- Worktree: isolated checkout.
- Base: cd00aead8394f0447214613eddd58a1dd4a3925c.
- Status: Done.
- Scope: Robot Lab program clock and shared arena VM step hook through pause, restart, and session replacement. Excludes firmware timing, native builds, physics math, and app packaging.
- Qualification: Replay clock and timer boundaries deterministically, then run related real-VM and worker suites headlessly.
- Evidence: All 385 Node 22 tests passed across the program clock, real physics worker, SPIKE Arena and Circuit–CAD bridge. The 200 ms worker test preserved drive duration and distance. All 18 new regression cases failed on the baseline and passed with this change.
