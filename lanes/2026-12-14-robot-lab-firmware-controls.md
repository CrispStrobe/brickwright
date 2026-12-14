# Robot Lab firmware command ownership

- Owner: Codex
- Worktree: isolated Robot Lab firmware integration checkout.
- Base: 00cab99b52884f1cf19a3bef8e34772f50835e01
- Status: DONE
- Scope: Robot Lab SPIKE firmware Run and Pause, lockstep mailbox submissions and snapshots, and focused Node regressions. Excludes real radios, firmware image builds, and app packaging.
- Qualification: 581 headless Node tests passed serially. Added 25 cases, 23 of which failed against the previous implementation. In-process emulator and transport tests only. Hosted CI and desktop build skipped.
