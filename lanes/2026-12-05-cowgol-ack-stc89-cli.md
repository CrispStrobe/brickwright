# Cowgol and ACK STC89C52RC native CLI path

- Owner: Codex Media Lab continuation, under the Cowgol platform expansion lane.
- Worktree: /private/tmp/bw-stc89-routes.qnkXXY/brickwright
- Base: 17fe18964930bc1a2e70e6a589e1dd993fb5fe15
- Status: DONE — candidate, hosted qualification pending
- Scope: expose and exercise the real STC89C52RC compiler route through the Brickwright CLI. Touch the Cowgol/ACK scripts, direct CLI tests and their documentation. Keep Code and Controller surface changes with their existing owners.

The standard CLI command compiled Cowgol `186bede3` with native ACK
`6a41c183` on macOS ARM64. The Intel HEX matched the supplier digest
`5b3150130526df194125d7a1e70a05999973bc76ea7ae999e0d9387db570eff5`.
The STC89C52RC model printed the banner, `1`, `42`, and exit byte zero.
An invalid source left the previously written HEX and EM bytes intact.
Three local CLI tests cover dispatch, provider/model validation and failure.
