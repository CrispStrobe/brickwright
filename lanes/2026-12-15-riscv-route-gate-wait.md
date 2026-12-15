# Wait for the RISC-V compiler route in the board example profiles gate

- Owner: Claude, repairing "CrispBASIC native and WASM runtimes" (job production) in run 49448611039.
- Base: 428d5ef187
- Status: DONE
- Scope: one wait before and one after choosing the "server" route in `scripts/verify-code-board-example-profiles.mjs`. No app change; the app keeps the route locked while a run starts, as a learner sees it.
- Cause: the gate chose the route while the previous RISC-V run was still starting, and the choice did not reach the editor. The Examples picker then listed the browser lessons and the gate waited in vain for "Average decimal readings".
- Qualification: against the official build of 1607aa6f0 the gate failed 9 of 17 runs before (with and without #2796). With the waits it passed 23 of 24; the one failure was the new wait for "server" (line 200). With extra logging it passed 35 of 35, so that remaining case is not explained.
