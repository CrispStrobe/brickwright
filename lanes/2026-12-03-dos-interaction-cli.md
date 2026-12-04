# Interactive DOS guest CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-dos-interaction-cli.CSA7SW
- Base: 49e7b372e58fed8301eb9cd8139f57762a8b9eac
- Status: DONE — candidate
- Scope: Extend the boot CLI for TinyASM, uHex XT and AT, Zmiy, Sudoku86 and PDOS/86. Documentation and qualification only.
- Verification: all six routes passed with real guest media and board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. 81 focused media, machine launcher, mouse and workflow tests passed. A mutation wrote byte `$44` in the real uHex XT guest and the exact comparison correctly failed against the expected `$43`.
- This includes the [previous PC/XT and AT CLI batch](https://github.com/CrispStrobe/brickwright/pull/2143) and its OpenGEM fix. No browser launched locally.
