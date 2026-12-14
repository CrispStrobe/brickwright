# Qualify multiple Arcade sprite overlap callbacks on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-overlap-registrations.
- Base: 200d45ea4.
- Status: DONE.
- Scope: multiple authored sprite overlap registrations, including
  callback order and cancellation after sprite removal. Owns the Linux
  probe lowering, SDL host, fixtures, tests and guide. Packaged export
  remains in PR #2759.
- Qualification: execute Linux ELF and compare multi-handler contact
  order, moving contacts and callback cancellation with pinned PXT.
- Result: 108 focused tests passed. All five new frames and poses
  matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Nine prior receipts
  reproduced 93 frames and poses. UBSan passed, and reversing registration
  order left the sprite alive and changed the next frame.
