# Stage the Linux deployment audit on the coherent native app base

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: native app `e9496d360` (PR #2759), audit `62efdf1b3` (PR #2784).
- Status: Claimed.
- Scope: stage the existing audit artifacts on an integration branch with the exact native source, controls and supplier metadata. The independent audit job already passed. Verify the combined checkout without changing the auditor, either PR, the wired package candidate or the supplier pins. Publish with no additional workflow dispatch.
