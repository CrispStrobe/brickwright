# Repair Robot Lab Bluetooth Classic session boundaries

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 529b296c6fbc324cb2b066ad1efdc203892c6d54.
- Status: Done.
- Scope: Virtual EV3 and NXT Scratch Link Classic registry, session lifetime and reply delivery, and virtual SPIKE Classic framing and connection ownership. Excludes real radios, native Bluetooth carriers, and guest command semantics.
- Qualification: Replay stale connection and framing failures, then run headless EV3, NXT and SPIKE transport and program checks.
- Evidence: 203 headless tests passed, including bundled EV3, NXT and SPIKE programs against the Robot Lab. All 22 regression checks in the isolated baseline replay failed against the previous implementation.
