# Recover Controller canvas displays from incomplete frames

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Active
- Base: 21371ab3a52adcd251bf02e55cb2392a1e89823c
- Scope: Presentation of RGBA frames in Controller screen faces and VGA widgets, the shared canvas painter and tests. Excludes screen session producers, guest video emulation, input and OLED presentation.
- Qualification: Replay malformed frames, detached producers and canvas failures through the shipped display components headlessly.
