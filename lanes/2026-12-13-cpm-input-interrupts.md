# Handle CP/M console input interruptions and session changes

- Owner: Codex
- Status: Done
- Base: 077da1251241f341bff8e05c3c983ecbbae66522
- Scope: CP/M VDP's paced ACIA input and runner lifecycle, interactive serial screen feedback, tracked mirrors, and focused regression tests in an isolated worktree.
- Qualification: Replay a real BBC BASIC listing, verify cancellation and ACIA pacing in Node, and exercise serial screen input handlers.
- Evidence: Twelve checks fail on the original code. The amended tests cover MC6850 pacing, the real BBC BASIC VDP guest, Stop and resume, and rejected Controller keystrokes.
