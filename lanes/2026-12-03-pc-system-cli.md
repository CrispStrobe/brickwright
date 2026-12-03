# PC operating system and XT firmware CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-pc-system-cli.B5oqVK
- Base: 540ae6d03fbd19e83b231b53fb65012df4199443
- Status: DONE — candidate
- Scope: Extend browser-free boot coverage for MS-DOS 4 XT and AT, external GLaBIOS XT, FreeDOS XT, MINIX 1.7 XT and PDOS/86 AT. Documentation and qualification.
- Verification: the six system routes plus Berkeley Logo on XT and EDR-DOS on AT passed together on board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. 49 focused tests passed. GLaBIOS rejects missing, corrupt and short ROMs, and MINIX rejects damaged stock images. The first FreeDOS run exposed an incorrect root directory expectation in the test. The final check uses the actual `FDAUTO.BAT` entry and verifies a guest-written file after reboot.
- The candidate includes [the previous suite](https://github.com/CrispStrobe/brickwright/pull/2146), the OpenGEM repair and current main through [PR #2149](https://github.com/CrispStrobe/brickwright/pull/2149). No browser launched locally.
