# Open the wired 386DX memory lesson from Machines

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `b00cdccbcc8c2846f2376451bada3241bc665154`.
- Status: Done candidate.
- Scope: Add the 80386 wired route to the Machines dialog and pass the authored lesson through the existing Circuit bench handoff. Wire the exact Board factory into CircuitDesigner. Own the focused host tests and overlay mirrors. This candidate depends on the exact supplier revisions under qualification. Keep package pins, unrelated machine routes, and adoption evidence outside this claim.

- Evidence: 102 focused host tests and four rendered Machines tests passed, including functional AT BIOS launch regressions. A browser-free probe drove the actual authored bench handler and the exact candidate suppliers, opened 324 wires, received POST 0x5A, and surfaced the H12 fault after a wire cut. Both source mirrors match.
- Landing dependency: bw-board `417569fcb` [full pin qualification](https://github.com/CrispStrobe/bw-board/actions/runs/49164469396) and bw-circuit-ui `9d1e8d7` [PR #232](https://github.com/CrispStrobe/bw-circuit-ui/pull/232). Build and qualify the application after the pins adopt supplier versions with the new interfaces.
