# MINIX CLI console page

- Owner: Codex, MINIX route verification session
- Worktree: /private/tmp/bw-minix-cli-console.Xd1A6S/tree
- Base: 54000c3f092669733f70c7cc3caef7da38cdcdcc
- Scope: `scripts/verify-minix-native-cc.mjs`, `scripts/minix-console-page.mjs` and `test/minix-native-cc.test.mjs`.
- Status: DONE in candidate

The command-line proof observes all 51 complete 80-column rows in the first
8 KiB text page. The regression places the result and prompt below row 25
and verifies the next console is excluded. All seven MINIX source checks
passed. Restoring the 25-row limit makes the new regression fail.

The [guest diagnosis](https://github.com/CrispStrobe/brickwright/pull/2259)
records the full original-media rebuild and exit status 48 with the same
console-page bounds.
