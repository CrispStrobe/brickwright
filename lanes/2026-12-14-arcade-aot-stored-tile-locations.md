# Qualify stored Arcade tile locations on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-stored-tile-locations.
- Base: 4112607c3.
- Status: CLAIMED.
- Scope: typed local and persistent tile location values, callback
  capture, map switches and null handling in the authored Linux SDL
  probe. Owns probe lowering, SDL host, fixtures, tests and guide.
- Qualification: execute Linux ELF and compare stored locations,
  edits and subsequent sprite placement with pinned PXT.
- Landing: stack on the qualified wall registration branch and
  keep executable changes off main during the PR #2759 landing hold.
- Result: 111 focused tests passed. All five new frames and poses
  matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Eleven prior
  receipts reproduced 110 frames and poses. UBSan passed, the null
  presence mutation disrupted the map switch, and an invalid field
  read reported its authored source line.
