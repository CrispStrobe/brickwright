# Repair Robot Lab physics scene admission

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 493cc497b912a84a536eb31a31258fcdf8b41330.
- Status: Done.
- Scope: Model-load cancellation, transactional worker scene replacement, runner startup and cleanup, and Robot Lab pane handoff. Excludes firmware execution, physical devices, physics math, and app packaging.
- Qualification: Replay rapid scene replacement and faulty startup headlessly, then run real-worker and model admission suites.
- Evidence: All 313 Node 22 headless tests passed, including real physics worker, model admission, and Scratch VM clock coverage. All 20 newly reproduced regressions failed on the baseline and passed with this change. A separate terminal-worker retirement test passed on both versions.
