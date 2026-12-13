# Bind CrispLib firmware archives to the exported circuit

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 26554dac6064fa027681ec9f80ebf0002ee0b3bc
- Scope: CrispLib firmware archive creation, result import validation and regression tests. Excludes firmware binaries, supplier pins, editor routing and native example assets.
- Qualification: Exercise exported recipes and rebuilt firmware for all supported profiles and malformed Pico inputs.
- Evidence: All 12 new regressions fail against the previous exporter and result reader. All 35 focused checks pass. The Pico emulator booted the GPIO peripheral firmware, read the keypad and ADC, drove both shift registers, and reported the expected failure for each deliberately broken signal.
