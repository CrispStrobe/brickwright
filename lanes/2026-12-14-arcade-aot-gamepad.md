# Qualify SDL gamepad input in Linux Arcade AOT

- Owner: Codex.
- Branch: feat/arcade-aot-gamepad.
- Base: 8f9e8108.
- Status: DONE.
- Scope: Linux probe SDL game-controller input and keyboard coexistence.
  Map the six Arcade buttons and handle connection and removal. Owns the
  probe SDL host, headless verifier and probe guide. Package and editor
  contracts remain in PR #2759.
- Qualification: run the existing controller fixture via a virtual SDL
  gamepad, compare its frames with pinned PXT, and check mixed keyboard
  input and held-button cleanup on removal.
- Evidence: All 99 focused tests passed. Eleven controller frames matched
  pinned PXT and a real SDL virtual gamepad replay. Mixed input verified
  shared holds, release on removal, reconnection and keyboard preservation.
  Thirty-three regression frames matched recorded pinned PXT pixel hashes.
  Xvfb verified that the ordinary SDL window still accepts the keyboard
  chord and releases. See the [replay guide](../docs/ARCADE-LINUX-AOT-PROBE.md#controller-edges-and-held-state).
