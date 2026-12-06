# Reopen a saved Pascal-M disk in Code

Owner: Media Lab integration, branch feat/kim-pascal-reopen-dec5.
Worktree: /private/tmp/bw-pascal-reopen.kkUw7L/app.
Base: fd2e15117 (Brickwright #2366). Status: DONE.

Own the Pascal-M saved-disk Code handoff in Machines, the KIM-1 loader and
worksheet, and the saved Pascal source reader and guest rerun checks. Do
not change the shared CP/M source stager or independent Pascal routes.

Focused Code, KIM media and toolbar tests passed locally. The saved-image
reader, Machines handoff and working-copy behavior have regression tests.
The headless guest replay is scripts/verify-kim1-pascal-reopen.mjs.
