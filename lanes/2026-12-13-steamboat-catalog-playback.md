# Qualify the two Steamboat catalog launches from the CLI

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Scope: Extend the browser-free eight-bit machine CLI to launch both existing Steamboat catalog rows from their pinned Media Lab manifests. Verify the Controller display payload and changing emulated frames. Excludes media publishing, the production Controller and board pins.
- Base: a9a51fa28747205b341a3761428c4b8cfdf9058f

- Evidence: Both published rows launched from the real catalog and passed on
  the VPS with bw-board 95d102ff. The Controller received the 100 × 64 video
  widget and each emulated guest drew three distinct non-uniform frames
  using the digest-verified ROM and SD image.
