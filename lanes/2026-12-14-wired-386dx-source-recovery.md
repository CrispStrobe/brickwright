# Carry existing source gate repairs into wired 386DX acceptance

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: main `e91e9df4a` and wired app `549e0c446`.
- Status: Claimed.
- Scope: on `integrate/wired-386dx-lessons`, adopt only the four exact repaired files from the native candidate `e9496d360` that address all six failures in [wired app run 49281624661](https://github.com/CrispStrobe/brickwright/actions/runs/49281624661). Keep supplier pins, shared workflow, native PR #2759 and its claims intact. Require the complete source suite and one corrected packaged run.
