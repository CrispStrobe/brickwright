# Carry the Circuit UI timer test registration into the wired app candidate

- Owner: Codex.
- Worktree: isolated app and supplier checkouts.
- Base: Brickwright main `84861b166` and wired candidate `b7d4e9536`.
- Status: DONE on `integrate/wired-386dx-lessons`.
- Scope: advance only the Circuit UI pin on `integrate/wired-386dx-lessons` to the metadata-only IRQ test registration fix. Verify the package, locked manifests and notices against the exact upstream sources. Keep the Board pin being qualified and PR #2759 unchanged.

Circuit UI `7968fba71503186b2e1692bf6bfd14b1cd420e30` registers the timer
test in its existing source-precision command. Its runtime source and exact
Board pin are unchanged. The prior locked npm integrity was reproduced from
the previous commit before packing the replacement. The replacement's 1,551
installed files, single-engine resolution, both package locks and both
notice copies were verified locally.

All 32 focused Circuit UI checks and 46 focused Brickwright checks passed
on Node 22. The app tests ran the pinned pair through the memory, COM1 and
timer IRQ lessons. The [exact Board qualification](https://github.com/CrispStrobe/bw-board/actions/runs/49276610424)
is required for packaged browser execution.
