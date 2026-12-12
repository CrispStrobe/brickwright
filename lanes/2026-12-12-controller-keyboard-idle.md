# Idle Controller keyboard scheduling

- Owner: Codex
- Status: Done
- Base: 5ef137d5c5bf8421ea3730510657567c5188edb6
- Worktree: /Users/christianstrobele/code/local/bw-keyboard-idle.Pg6g6T/app
- Scope: PC keyboard steerer and mirror, Machine Manager keyboard tests, and B8 receipt.

- Verification: `node --test test/bw-machines.test.mjs` passed 83 tests with no skips on the VPS with the pinned bw-board. The real XT keyboard ROM echoed Controller input into CGA memory and the scheduler went idle afterward.
- Negative proof: all five focused scheduling checks failed with the original steerer.
