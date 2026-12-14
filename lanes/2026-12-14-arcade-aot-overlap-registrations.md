# Qualify multiple Arcade sprite overlap callbacks on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-overlap-registrations.
- Base: 200d45ea4.
- Status: CLAIMED.
- Scope: multiple authored sprite overlap registrations, including
  callback order and cancellation after sprite removal. Owns the Linux
  probe lowering, SDL host, fixtures, tests and guide. Packaged export
  remains in PR #2759.
- Qualification: execute Linux ELF and compare multi-handler contact
  order, moving contacts and callback cancellation with pinned PXT.
