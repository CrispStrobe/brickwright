# Qualify the PDOS/86 VER failure on a second emulator

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 88dc681f2e3a307e2d3bae3c738e1b607118b2e4
- Scope: Update the existing PDOS/86 machine-route qualification with the outcome of a headless QEMU check against the same publisher floppy. No changes to DOS media, firmware, or runtime.

- Evidence: QEMU booted the verified original floppy, accepted DIR and listed the 728-byte README, then lost the prompt after VER. Read VGA text through QMP and checked that the CPU was still executing. The publisher and pinned images had the same digest.
