# Keep a Code machine switch when an example's circuit arrives meanwhile

- Owner: Claude, repairing browser (light4) "micro:bit MicroPython tab and simulator" in run 49414801888.
- Base: 7c8f61894c
- Status: DONE
- Scope: `setDevice` in `pseudocode-importer-actions.jsx` (both mirrors), two regressions in `test/code-target-profile-handoff.test.mjs`, and one wait in `scripts/verify-microbit.mjs`.
- Cause, app: `setDevice` gives up without a word when the circuit changes while it saves the project. An example's circuit is mounted shortly after the example loads, so choosing another board in that moment did nothing. The switch now starts over once and asks about the circuit it finds. The guard dates from 4761cbf29 or earlier; none of #2790 to #2795 changed it.
- Cause, gate: it treated `DEVICE MICROBIT` in the editor as the end of the example pick, but the editor already said so before. It switched the board while the modal Examples library was still loading, which a learner cannot do. It now waits for the library to close.
- Qualification: the new regression fails without the fix. Against the official build of run 49414801888 under CPU throttling, the gate failed in 15 of 17 runs (2× to 8× slower) before. With the app fix alone it failed 8 of 8; with the gate fix alone it passed 4 of 4 at 2× but failed 2 of 2 at 4×; with both it passed 7 of 7 (2× and 4×). Unthrottled it passes before and after.
