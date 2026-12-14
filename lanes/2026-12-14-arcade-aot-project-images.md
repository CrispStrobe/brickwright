# Qualify authored Arcade project images on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-project-images.
- Base: e8501ccf7.
- Status: CLAIMED.
- Scope: resolve project-local JRES artwork used by assets.image templates
  and build single-source Arcade projects through the Linux probe CLI.
- Qualification: execute Linux ELF and compare named sprite, animation and
  background images against pinned PXT using the original project files.
- Landing: stack on the camera shake branch and keep executable changes
  off main during the PR #2759 landing hold.
- Result: 114 focused tests passed. Six new frames and poses matched
  pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Ten prior receipts reproduced
  86 frames and poses. A gallery-only pixel edit changed generated C
  and the first SDL frame while the authored TypeScript hash stayed fixed.
