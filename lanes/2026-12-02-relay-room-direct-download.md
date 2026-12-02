# Direct download for Relay Room on DOS

- Status: DONE in this candidate
- Owner: Codex Media Lab session.
- Base: 79216e35372dafcca107ddd298c423ea6dfdb5f9.
- Worktree: /tmp/bw-relay-direct.H8ruTt.
- Scope: Relay Room DOS and XT boot registry entries, exact IF Archive ZIP pin, Relay Room package readers and tests, Media Lab roadmap and fetch-pinning census. Existing Media Lab story remains unchanged.

All 34 focused tests passed, including fetch-pinning. A rendered Machines check
downloaded all three inputs without local files. The restricted route produced
the same disk from local inputs, and both corrupted ZIPs were refused. On the
pinned XT, the guest solved the puzzle, wrote a Quetzal save and restored the
closed relay after booting the exported floppy.
