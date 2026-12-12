# Release held Controller screen inputs

Owner: Codex.
Scope: Match physical keyboard presses to their original release target
on the shared Controller screen face. Release held input on mode and
session changes. Covers keyboard and joystick routing in the face.
Worktree: isolated sparse checkout.
Status: DONE. Hosted qualification pending.

Four new tests reproduced held or misrouted releases on the original code.
All 22 focused tests passed on the VPS. A live Chromium check of the actual
React screen face passed Shift release, live joystick toggling, edit mode,
and a change of input owner. The Code screen regression also checks held
keys when the line-input form appears. The packaged app remains a separate
verification surface.
