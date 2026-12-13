# Record the functional 386 performance work and reference boundary

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Scope: Update the app performance roadmap with the benchmark timing boundaries, QEMU's external reference role and the sequence for improving Brickwright's runner and functional CPU. Excludes product code, supplier pins, benchmark assets and the separate scheduler implementation.

- Evidence: The roadmap records verified output and timing for all three
  functional 386 benchmark guests, the five-run Sieve medians on Brickwright
  and external QEMU, and the controlled Node scheduling probe. Verified the
  numeric bounds against the captured diagnostic and checked the Markdown diff.
- Base: 81d8cba3a1084628791d09f7ce4ed385e6dfa94a
