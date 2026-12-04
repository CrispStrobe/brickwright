# GrafX2 guest readiness

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-grafx2-waits.sR3bZT
- Base: d290ab872e79b6075348d07d45f14e52a535d25e
- Status: DONE in candidate
- Scope: Replace fixed wall-clock sleeps in the GrafX2 Controller verifier with guest progress and observable pixel and export checks. Preserve the existing wait census ceilings.

The candidate removes seven wall-clock sleeps from the interactive verifier.
Mouse gestures are paced by the emulated clock. The verifier waits for changed
canvas pixels and retains its overwrite, export equivalence, and reboot checks.
The wait census and route contract suite passed all 14 local checks. The
optional hosted GrafX2 route covers the changed interactive behavior.
