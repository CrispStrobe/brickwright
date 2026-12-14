# Qualify multiple Arcade wall callbacks on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-wall-registrations.
- Base: 0f8c9b706.
- Status: CLAIMED.
- Scope: multiple authored wall-hit handlers across kinds and sprites
  of the same kind. Owns probe lowering, SDL host, fixtures, tests and guide.
- Qualification: execute Linux ELF and compare wall callback order,
  pre-impact speeds and live sprite routing with pinned PXT.
- Landing: keep executable changes on this branch while the PR #2759
  integration hold covers the Arcade probe.
- Result: 110 focused tests passed. Seven new SDL frames and poses
  matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Ten prior receipts
  reproduced 103 frames and poses. UBSan passed, and cancelling pending
  wall handlers on destruction made the new fixture regress.
