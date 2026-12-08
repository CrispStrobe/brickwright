# Pico BASIC listing and filesystem intake

- Owner: Codex
- Status: Done
- Base: 87d1ca1c4d52caa51f84af364887da8c65580c96
- Worktree: /tmp/bw-pico-intake.iYo9pY/app
- Scope: Pico BASIC source validation and project flash partition ownership, tracked mirrors, focused tests and roadmap receipt.

- Integration: latest Brickwright main at `87d1ca1c4`, PR #2574 at `b59a21e92` including #2561, and the previous Controller serial branch. Media Lab and bw-board default heads were reviewed.
- Emulator: all 11 Pico hardware-protocol tests passed using the reviewed UF2s, including a PicoBB program saved to LittleFS and run after restoring the project in a fresh emulator.
- Local proof: 18 new regression cases failed with the original helpers. All 80 focused checks passed with the reviewed PicoBB UF2. Wired coverage passed all six cases after the output-pad test was checked against the shared reference expectation. The current bw-board pin reads driven SIO pads, so the obsolete Brickwright-specific exception has been removed.
