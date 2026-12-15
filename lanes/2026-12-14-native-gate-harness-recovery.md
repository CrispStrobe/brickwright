# Repair the native candidate's source and editor lifecycle gates

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: native PR #2759 at `e9496d360` and current main.
- Status: DONE on `integrate/native-app-gate-recovery`. Hosted qualification of the repaired commit is pending.
- Scope: reproduce the fetch-census and four Node fixture failures in runs 49276276666 and 49276276704. Record the historical compiler URL in the existing source-link census and make the Code/CrispBASIC and Controller fixtures execute the current production lifecycle and ownership checks. Keep the production app, both supplier pins, runner triggers, and published native and wired acceptance heads intact.

The WASI SDK URL is historical evidence with its recorded archive digest.
The fetch census now classifies that exact URL as a source link. The
Controller fixtures bind the captured runtime and exercise stale callbacks.
The Code IDE and generated CrispBASIC shells include the production
`releaseCodeStopRuntime()` method for unmount.

The five targeted files reproduced 19 failing outcomes as counted by the
Node test runner. All 92 targeted tests and all 1,217 source tests then
passed on Node 22.23.5. The fetch guard caught all 19 existing mutations
and restored all nine modified files byte for byte. The original reports
are in the [Build run](https://github.com/CrispStrobe/brickwright/actions/runs/49276276666)
and [CrispBASIC run](https://github.com/CrispStrobe/brickwright/actions/runs/49276276704).
