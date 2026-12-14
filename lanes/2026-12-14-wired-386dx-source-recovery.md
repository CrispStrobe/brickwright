# Carry existing source gate repairs into wired 386DX acceptance

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: main `e91e9df4a` and wired app `549e0c446`.
- Status: DONE on `integrate/wired-386dx-lessons`.
- Scope: on `integrate/wired-386dx-lessons`, adopt only the four exact repaired files from the native candidate `e9496d360` that address all six failures in [wired app run 49281624661](https://github.com/CrispStrobe/brickwright/actions/runs/49281624661). Keep supplier pins, shared workflow, native PR #2759 and its claims intact. Require the complete source suite and one corrected packaged run.

The game exporter now imports the compiler through its artwork registration
module. The debugger and device-label mirrors agree with their overlays.
The trainer fixture synchronizes the Code route after replacing the runtime.
The four files match `e9496d3605b70b92b3415e5ef56e97b722a5eef5` byte for byte.

All 1,117 source checks passed on Node 22.23.5 with both pinned supplier
sources, including all 91 checks in the three affected files. The [exact
Board qualification](https://github.com/CrispStrobe/bw-board/actions/runs/49276610424)
also passed.
