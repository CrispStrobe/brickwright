# Qualify authored Arcade project tilemaps on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-project-tilemaps.
- Base: 1b67626e.
- Status: CLAIMED.
- Scope: resolve project-local JRES tilemaps and tile images in the
  Linux Arcade probe, including preserved and fresh map instances.
- Qualification: execute Linux ELF and compare named terrain, walls,
  edits and re-entry with pinned PXT using the original project files.
- Landing: stack on the project images branch and keep executable
  changes off main during the PR #2759 landing hold.
- Result: 115 focused tests passed. Nine new frames and poses matched
  pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Nine prior receipts
  reproduced 79 frames and poses. UBSan passed, and deliberately
  omitting the same-map reload reset left stale edits in the final frame.
