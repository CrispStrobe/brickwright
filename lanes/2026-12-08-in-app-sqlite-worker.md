# In-app SQLite worker and Code ownership

- Owner: Codex
- Status: Done
- Base: 7a53d295aac1f9abf8783f145072fe4b77af77aa
- Worktree: /tmp/bw-sql-worker.iVn5TI/app
- Scope: in-app SQLite worker/client and SQL-specific editor handlers, tracked mirrors, focused tests and roadmap receipt.

- Integration: latest Brickwright main at start was `7a53d295a`. The existing DOS SQLite branch includes the current heads of PRs #2584, #2574, and #2561. Media Lab and bw-board default heads were reviewed.
- Negative proof: all 16 added regression cases failed with the earlier SQLite client, worker, and Code handler.
- Proof: 83 headless checks passed, including every in-app worksheet using the pinned Wasm. The full DOS gallery was covered by the preceding integration branch. The current headless round trip booted an in-app database on the publisher-pinned FreeDOS guest, updated it, and reopened the DOS export with SQLite integrity checking.
