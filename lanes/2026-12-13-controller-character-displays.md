# Keep Controller character and OLED displays usable

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: dd5fb258a94de249479f5c9f9c44ea91bb5818fb
- Scope: Controller LCD, OLED and terminal display rendering with focused tests. Excludes firmware, saved project codecs, device emulation, and guest I/O.
- Qualification: Replay incomplete OLED frames and terminal line endings through the rendered widgets and verify recovery on the next valid update.
- Evidence: All 14 new regressions fail with the prior widgets. Controller, canvas and layout checks pass headlessly. The shipped STM32F030 OLED and 20×4 LCD firmware also passed their live emulation checks, including observable I²C fault paths.
