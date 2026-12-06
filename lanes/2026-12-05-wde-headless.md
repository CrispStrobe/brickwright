# Verify WDe's FAT12 edit and reopen with the production runner

Owner: Codex Media Lab continuation, branch test/wde-headless-dec5.
Worktree: /private/tmp/bw-wde-headless.Noj3PM/app.
Base: 339ef6d88. Status: DONE.

Own the opt-in headless WDe test. Use the existing Machines media, 386
runner, keyboard and floppy export paths. Exclude production behavior, the
browser probe and Board pin changes.

The opt-in test passed locally on Board pin
b63701e58f47b949503a0779eb8453bab3262c91. It downloaded the reviewed media,
verified visible pixels in the bottom menu of the 720 × 400 framebuffer,
edited the nested sample through guest keyboard input and verified the save
in the exported 1.2 MiB image. A fresh FreeDOS launch reopened the edit.
The test skips by default and leaves the rendered browser probe separate.

```sh
BW_WDE_LIVE=1 node --test test/wde-headless.test.mjs
```
