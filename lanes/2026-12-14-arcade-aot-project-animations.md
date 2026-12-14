# Qualify authored Arcade project animations on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-project-animations.
- Base: ca30fd1c.
- Status: CLAIMED.
- Scope: resolve project-local JRES animation frames for the authored
  Linux Arcade probe, including named constants and per-sprite playback.
- Qualification: execute Linux ELF and compare named asset resolution,
  independent playback rates and retained images against pinned PXT.
- Landing: stack on the project tilemaps branch and keep executable
  changes off main during the PR #2759 landing hold.
- Result: 116 focused tests passed. Twenty-nine new frames and poses
  matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Nine prior receipts
  reproduced 81 frames and poses. Editing a gallery frame changed its
  output, while changing only the gallery interval left generated C intact.
