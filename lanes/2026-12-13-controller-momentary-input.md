# Keep Controller inputs and matrix frames with their machine

- Owner: Codex
- Status: Done
- Base: 14fc3d51467d6cd3c4c3ab2a7b2c965f19ca46ee
- Worktree: isolated sparse checkout
- Scope: Machine Terminal serial actions, BASIC chooser and GPIO displays, the micro:bit BASIC matrix and momentary controls, tracked mirrors and focused tests.
- Qualification: headless React regressions with the pinned machine packages.
- Evidence: 11 regressions reproduced against the previous components. All 169 focused tests passed with no skips, including live OpenSE keyboard input using the verified ROM. The GUI source and package mirrors are byte-identical.
