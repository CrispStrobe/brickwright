# CARDIAC routing fixture uses debugger retirement

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-cardiac-ownership-gate.dayB9L/app.
Base: 131dcbb612da9c4ff25e3ee474f4f624a9bfe81c. Branch: fix/cardiac-routing-ownership-gate-dec6.
Status: DONE candidate.

Scope: repair test/cardiac-integration-routing.test.mjs to exercise the
production retirement helper used by Circuit example replacement and
assert the night-light launch ordering. Production paths have separate owners.

Reproduced the hosted routing failure on current main. The fixture now
runs the real retirement helper and verifies cancellation, removal of stale
pending media, and retirement before CARDIAC activation. All 40 headless
tests from the hosted CARDIAC job passed with the pinned Board.
