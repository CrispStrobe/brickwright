# ELKS, SvarDOS and native PC benchmark CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-pc-workloads-cli.feImdY
- Base: 8bb92c08eb2dd894e3cb1dd9b7fd4abc844812f9
- Status: DONE — candidate
- Scope: Verify ELKS BASIC, ELKS DeSmet C, the local SvarDOS installer, and the native i80386 Sieve, TOPBENCH and Whetstone benchmarks without a browser. Documentation and qualification.
- Verification: the three new disk routes and two existing launch regressions passed, as did all three native workloads, on bw-board `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. 80 focused tests passed. Native Sieve stopped after retiring instructions and produced the exact UART output on restart. The guest loaders verified the original ELKS and SvarDOS media before use.
- Includes the preceding [DOS language suite](https://github.com/CrispStrobe/brickwright/pull/2152) and current main through [PR #2153](https://github.com/CrispStrobe/brickwright/pull/2153). No local browser launched. The previous clean local worktree was removed after its branch and commits were verified on origin.
