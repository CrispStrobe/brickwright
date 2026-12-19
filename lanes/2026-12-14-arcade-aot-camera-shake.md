# Qualify Arcade camera shake on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-camera-shake.
- Base: 30cb5f252.
- Status: CLAIMED.
- Scope: authored camera shake timing, render offsets, viewport
  physics and screen-relative sprites in the Linux SDL probe.
- Qualification: execute Linux ELF and compare the seeded shake,
  expiry, restart and cancellation against pinned PXT pixels.
- Landing: stack on the stored tile locations branch and keep
  executable changes off main during the PR #2759 landing hold.
- Result: 112 focused tests passed. Fourteen new SDL frames and poses
  matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1. Fourteen prior
  receipts reproduced 129 frames and poses. UBSan passed, and removing
  late damping changed the offsets and pixels at 80 ms.
