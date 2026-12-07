# ACK Pascal on compact STC boards

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-stc89-routes.qnkXXY/brickwright
- Base: dd275fa1b05ed54c45803d209742387aa37dcf88
- Status: DONE — candidate, hosted qualification pending
- Scope: qualify the shipped ACK Pascal compiler on the STC89C52RC and STC15W408AS emulators. Admit passing targets through the existing ACK route registry and generated gallery. Update ACK tests and documentation only where needed.

The same 12 Pascal lessons ran on both board models at optimization levels
0 and 1, for 48 checked UART transcripts and zero exit status in the native
emulator. The production CLI compiled an independent example for each target.
Both HEX outputs printed `42` and emitted exit byte zero. The generated
language matrix matches the shipped route registry.

The production WASM emulator finished both STC89 coordinates images at
36.0 ms of guest time. The 30 ms gallery limit stopped after the fifth
coordinate. Compact Pascal has a separate 50 ms budget and still must
produce the full ordered transcript and terminal status byte.
