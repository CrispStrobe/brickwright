# Repair the rendered CrispBASIC test output boundary

Owner: Codex Media Lab continuation. Status: DONE candidate.
Base: 8d21cf3069a13ad89ae0e6f70c4fd7aff724e0ac. Isolated worktree: /tmp/bw-crispbasic-output-boundary.vZkKlr.
Implementation branch: fix/crispbasic-output-boundary.

Scope: the BASIC-only editor qualification harness and focused regression
tests. Preserve actual BASIC output, input and diagnostics while excluding
the unrelated Arduboy source mismatch notice from the extracted JSX.

Claim #2043 landed first. The original boundary failed the new regression.
The harness now uses explicit BASIC terminal, diagnostic and plain output
sections, and its real unmount includes both library abort helpers. All 23
focused tests passed. A headless React render mounted the generated JSX,
exercised input, diagnostics, output and VDU, then unmounted. Hosted worker
and Chromium qualification are pending.
