# Machines launch teardown

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: ab922cff7660ef01b3fb4fc53e77b5eb22d35bad
- Status: DONE — candidate
- Scope: Fix request ownership as Machines closes or unmounts while a launch is pending. Limit changes to Machine Manager and its tracked mirror, plus focused tests. Keep the CHIP-8 launch work and catalog entries in their existing lanes.
- Verification: the new tests first reproduced React's post-unmount update warning and two duplicate dismissal callbacks. With the fix, late saved boot resolution, late circuit success, failure and cancellation, and a cancelled attempt followed by a successful retry all passed. All 100 focused Machines, download and catalog tests passed. The JSX parses and the tracked mirror matches.
