# CP/M Controller drive images

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-cpm-controller.4mQOlI/app
- Base: 10ebd42956de35732426ed179eb60ac55e963e89
- Status: DONE — candidate, dependent engine pin and hosted browser qualification pending
- Scope: expose drive A snapshots and reopen the saved image from the existing Z80 CP/M TMS9918A Controller. Restrict changes to the CP/M boot branch and the optional disk actions on its existing screen bridge. Leave other machine launch flows to their current owners. The supplier API is bw-board #836.

The Controller uses the existing disk download flow and validates a local
image before retiring the running guest. Three focused checks cover invalid
images, reopening with the same preset and stale selection. A headless replay
using the new app helper and exact engine candidate exported a BBC BASIC
program and reopened it in a second process. The two rendered VDP arithmetic
checks and the pristine-disk refusal also passed. The previous engine pin
keeps the disk controls hidden until upstream qualification and pin intake.
