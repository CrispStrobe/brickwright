# Current-main Code profile draft intake

Owner: Codex. Status: DONE in this review draft.
Base: a4f0ea553b7afcddd50f152335cfc8212c4a260d.
Worktree: /tmp/bw-code-profiles-intake.qpxwPF.
Scope: qualify #2085 in an independent draft, preserving current media, terminals and SQLite. Keep the existing draft head intact.

This draft preserves both #2085 heads and the newer main Controller, Gallery,
ACK and CrispBASIC commits. The merge retains SQLite and PDP-11 cancellation,
the explicit Tali terminal on the wired route, and the Tiny BASIC Code and
standalone terminal handoffs.

On the combined tree, 162 focused tests passed for the BASIC examples, Code
profiles, terminal and Gallery controls, and the Tali, Tiny BASIC and SQLite
routes. Thirteen 8052 console tests passed against the updated ACK package.
The full ten-case original UNIX V7 RL02 suite passed prior to the latest
main refresh. The refreshed tree also passed ACK C, BASIC arithmetic and
worker cancellation against that disk. Visual/browser checks remain hosted.
