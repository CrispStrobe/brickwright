# bw-board pin · precision op-amp reset (bw-board #866)

- Owner: Claude agent, fresh scratch clone on `pin/bw-board-8ddb4c72`.
- Status: DONE (2026-12-11, in the pin-move commit on `pin/bw-board-8ddb4c72`)
- Base: `8b22a982e` (main).
- Scope: move the bw-board pin a4e8d567 -> 8ddb4c722d81f38c31b5464ad8f82cd4e11d5bc2
  (bw-board master merge of #866: precision op-amp `reset` hook). Text move in
  every current-pin position, census / bw8051 firmware / i8086 capability
  report / language-device matrix / BIOS and ROM provenance re-derived.
- Why: main's `browser (light2)` "circuit rendering and placement" gate fails on
  the LM741 follower (stale `_lastUpdateNs` across `board.reset()`, frozen at
  0.9477146 V); the deploy job depends on it.
- Boundaries: bw-circuit-ui (afc665ee) and sb3-creator stay; sealed x86 F10
  scripts and their pins untouched.
