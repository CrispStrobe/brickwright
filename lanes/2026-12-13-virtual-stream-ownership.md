# Repair ownership of Robot Lab serial and bridge streams

- Owner: Codex.
- Worktree: isolated checkout.
- Base: b00cdccbcc8c2846f2376451bada3241bc665154.
- Status: Done.
- Scope: Virtual Web Serial, Robot Lab WebSocket bridge sessions and the SPIKE Classic byte-stream adapter. Excludes real USB adapters, native Bluetooth carriers, and LEGO guest command semantics.
- Qualification: Replay stale device and endpoint selections, framing and cleanup failures, then run simulated LEGO transport and program checks.
- Evidence: 224 headless tests passed, including the bundled EV3, NXT and SPIKE programs and Robot Lab route tests. The isolated baseline failed all 18 selected regression checks.
