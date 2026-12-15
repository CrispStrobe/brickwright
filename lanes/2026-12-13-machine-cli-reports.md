# Make browser-free machine qualification reports scriptable

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Scope: Share the DOS audit inventory and JSON format with callers of machine-cli-harness, including the eight-bit, Pico, 8086 ROM, firmware and MINIX CLI checks. Includes the existing audit reporter, focused tests and usage documentation. Excludes media, emulator and guest assertion changes.

- Evidence: All 11 report tests passed. The old eight-bit CLI rejected the
  inventory flags with exit 2. All six current CLIs emitted clean JSON for
  72 route IDs. Live JSON runs passed three eight-bit routes and all ten
  8086 ROM presets. MINIX listed its four routes without opening a disk and
  reported both selected case failures from a missing disk with exit 1.
- Base: a1bc816b0b90d56a286aa0c86591e731d02558d2
