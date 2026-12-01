# zForth on CP/M from Code

Owner: Codex Media Lab continuation. Status: DONE.
Worktree: isolated checkout on branch `feat/code-forth-cpm`.
Base: `894034f41`.

Scope: the Forth-only Z80 CP/M route, a source override for the declared
CP/M worksheet, the pinned zForth Machines entry, and focused dispatch and
guest tests. Keep the existing Forth DOS and RISC-V behavior, SQL and Logo
profiles, and shared IDE controls intact. Update both tracked GUI mirrors.

Code can run the open worksheet as PROG.FTH on the Z80 CP/M profile.
The default Machines worksheet and interpreter are pinned by revision and
SHA-256. Focused matrix and CP/M tests passed locally (31 checks). A headless
run through the app launcher downloaded the verified interpreter, ran an
edited worksheet with the shipped ROMs and pinned Board engine, printed 42,
and returned to the CP/M prompt. Media Lab verified the upstream media in
https://github.com/CrispStrobe/brickwright-media-lab/pull/110.
