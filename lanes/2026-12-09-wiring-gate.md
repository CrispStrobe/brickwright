# Declared-terminal gate, preview rebuild and example qualification

- Owner: Claude (bw-wiring-gate session)
- Status: Active
- Base: 19d930367e (tip of #2609), plus origin/main 101eb90bbe and fix/green-merge-gate-dec9
- Branch: integrate/dec9-wiring-gate (stacked on #2609; merge to main after #2609 lands)
- Worktree: /Users/christianstrobele/code/local/bw-wiring-gate
- Scope: docs/CODE-ROUTE-REGRESSION-PLAN.md items 1-2 (circuit generation fails on undeclared
  terminals; rebuild the browser preview and verify the repaired examples in the UI), the
  sb3-creator upstreaming of the Mega/STC/ultrasonic bench repairs, bw-circuit-ui#216 (reseat keeps
  header terminals), and the Codex lanes handed over today (trainer-browser-mode,
  crispbasic-main-intake, green-merge-gate).
- Excludes: pushes to integrate/main-green-20261209 (push freeze, lanes/2026-12-09-main-green-build.md).
  Fixes for #2609's jobs in this lane's scope are offered to that lane's owner, not pushed there.
