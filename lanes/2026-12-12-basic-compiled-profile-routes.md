# Compiled BASIC profile availability

Owner: Codex.
Scope: B4. Report the C99 and C89 board BASIC profiles as runnable only
when their firmware route is configured and allowed. Keep C source
download available and expose it in the Code toolbar.
Worktree: isolated sparse checkout.
Status: DONE. Hosted qualification pending.

The focused suite passed 31 matrix and profile checks on the VPS. The same
regression passed with an AVR endpoint configured and with toolchains
disabled by policy despite that endpoint. Before the fix, the regression
classified a source-only profile as a firmware build. The generated matrix
and the Code editor JSX checks passed.
