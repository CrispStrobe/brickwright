# Pico BASIC hardware console and native serial ownership

- Owner: Codex
- Status: Done
- Base: 2a1d1e0c12a419df5d1136dff45b019e091881e3
- Worktree: /tmp/bw-pico-serial.11msXC/app
- Scope: Pico BASIC hardware console upload and interaction, native Pico serial waiting and ownership, mirrors, focused tests and roadmap receipt.

- Integration: Brickwright main at `2a1d1e0c1`, PR #2574 at `2cae9c039` including PR #2561, and the previous Pico BASIC integration branch. Media Lab and bw-board default heads were reviewed.
- Negative proof: all 14 added regressions failed with the previous Pico console and Tauri transport.
- Proof: 23 hardware-protocol tests passed, including three reviewed interpreter UF2s and the LittleFS save/reopen exercise in RP2040 emulation. The 119 other headless checks passed, and the opt-in PicoBB boot test passed separately with the pinned UF2. Native serial command ordering was tested with an IPC mock.
