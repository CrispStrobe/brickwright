# Keep KIM-1 file exports with their originating terminal

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-kim-export-owner.qKv4OM/app.
Base: 328e3ed0c985fab5eb1d37f8e750204889c7df2d. Branch: fix/kim1-export-owner-dec6. Status: DONE candidate. Hosted qualification pending.

Scope: the xKIM files archive and Tiny BASIC listing exports, terminal
ownership in kim1-tty.js, the corresponding library callback and focused
tests. Uses the shared download ownership callback from Brickwright #2465.

All 54 focused checks passed on Node 22. The old xKIM route attempted to
save from a disposed terminal, during ZIP creation, and during native
staging. All three cases now stop before handing off to native sharing or
Save As. The Tiny BASIC mock confirms its ownership callback goes false
when the terminal closes. A separate headless run of the published Tiny
BASIC guest saved exact LIST output and cancelled a second save during
the mocked native staging call. No installed app or browser was launched.
