# Repair standalone BASIC browser qualification after the route additions

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: ef956edc14cc5c760416bf451ca6d588314375c0
- Scope: Standalone CrispBASIC browser qualification's Code smoke harness and tests. Excludes product Controller hosts, compiler routes and supplier pins.

- Evidence: All 33 browser-harness controls passed on the VPS. The regression
  removes the live PyBadge route declaration and requires the standalone
  render to fail explicitly. The harness resolves the real Wasm module and
  uses the production example target resolver. The default PicoBB browser
  journey timed out during INTRO transfer. A diagnostic with a longer wait
  reached the welcome screen, opened PIANO and played C4 through the guest.
  The Web Audio amplitude assertion remained open.
