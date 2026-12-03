# DOS language Machines launch checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-dos-language-cli.xUKn1d
- Base: f870bfd1588b75a2be49e98c2772248554f3192f
- Status: DONE — candidate
- Scope: Verify the browser-free production Machines launch and DOS console for fe Lisp, zForth, partcl Tcl, uBASIC, F83 and VolksForth. Documentation and qualification.
- Verification: all six real-media launches passed through the production Machines handoff and DOS Console on board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. 66 focused tests passed. A changed uBASIC input printed 48 in the actual DOS guest and the check rejected it against the expected 54. The new source-override test also rejects undeclared files before dispatch and confirms the default source remains available.
- Includes the preceding [PC system and XT firmware batch](https://github.com/CrispStrobe/brickwright/pull/2151). No browser launched locally.
