# Repair the rendered CrispBASIC test output boundary

Owner: Codex Media Lab continuation. Status: CLAIMED.
Base: 8d21cf3069a13ad89ae0e6f70c4fd7aff724e0ac. Isolated worktree: /tmp/bw-crispbasic-output-boundary.vZkKlr.
Implementation branch: fix/crispbasic-output-boundary.

Scope: the BASIC-only editor qualification harness and focused regression
tests. Preserve actual BASIC output, input and diagnostics while excluding
the unrelated Arduboy source mismatch notice from the extracted JSX.
