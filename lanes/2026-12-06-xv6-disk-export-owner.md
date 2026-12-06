# Chunk and cancel Controller disk exports

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-xv6-disk-owner.tYPyjI/app.
Base: 1f35d25143573f73ffe95ef02830e2c6f8af094f. Branch: fix/xv6-disk-export-owner-dec6. Status: DONE candidate. Hosted qualification pending.

Scope: xv6 Controller filesystem export in debug-panel.jsx and tracked
mirror, shared saveDiskImage browser handoff, focused tests. Reuse the
chunked disk bridge and the download callback from Brickwright #2465.

All 22 focused checks passed on Node 22. Both new regressions failed before
the change. A headless run of the published xv6 machine reached its shell,
captured the guest filesystem, and staged all 512,000 bytes through the
Controller action in three bounded native messages. The test used a mocked
native bridge. The debugger JSX parsed and its tracked mirror matches.
