# Repair keyboard and joystick actions in Controller screen faces

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: e924eb4446235c3d0434183ff9f30add14cd3656
- Scope: CPC, C64 and Code Controller screen actions, on-screen joystick input, full-screen and help focus, and headless interactions. Excludes firmware, keyboard protocols, frame producers, and ARC native compilation.
- Qualification: Replay key aliases, guest and mode changes, native focus loss, and pointer capture failures through the shipped React components.
- Evidence: Eighteen regressions fail with the prior components. The final head runs the Controller and adjacent machine tests, including live Cowgol on CPC and live OpenSE BASIC input.
