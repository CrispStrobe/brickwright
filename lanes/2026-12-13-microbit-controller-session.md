# Keep micro:bit and Calliope Controller state with the selected simulator

- Owner: Codex
- Status: Done
- Base: 5a1e22fc89cbf4e78f21a9908cf06bde6a87e8b3
- Scope: Controller sensor detection and simulator frame ownership, serial display and console tests. Also reconcile the standalone GUI lock to the current pinned packages to repair the failing source controls. Excludes firmware and device transport changes.
- Qualification: Reproduce sensor and session failures in the React harness, exercise both shipped simulator pages, and run source controls and the reviewed FreeDOS candidate without launching a browser.
- Evidence: All 19 new or restored controls fail on the prior checkout. Tests use the shipped simulator message handler to verify touch and UTF-8 bytes in the actual board state and receive FIFO. The standalone lock passed the same live pin declaration assertion that failed in the FreeDOS PR.
