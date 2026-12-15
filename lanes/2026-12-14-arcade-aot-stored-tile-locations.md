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
