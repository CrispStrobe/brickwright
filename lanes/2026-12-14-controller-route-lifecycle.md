# Retire Controller sessions on workspace route changes

- Owner: Codex.
- Worktree: isolated Controller lifecycle checkout.
- Base: bb90729bf80cedfe4f05451efbff89e4ebc1fd9b.
- Status: DONE.
- Scope: general Controller runtime bindings, session retirement, and handoff of video, serial and trainer faces. Own the relevant existing GUI/Controller hunks and focused headless tests. Excludes ongoing wired 386DX COM1 delivery, native app qualification and compiler changes.

Code machine changes, trainer handoffs and accepted project loads retire the previous Controller surfaces. Late video, keyboard, serial and frame registrations cannot attach to a replacement runtime. The micro:bit and Calliope serial widget is now owned by the mounted simulator. The Controller view rejects input and reset callbacks from retired terminal sessions and redraws monitor routes when their runtime or widget changes.

All 426 headless tests passed, including 20 new regression cases. Four targeted tests failed with their ownership guards temporarily removed.
