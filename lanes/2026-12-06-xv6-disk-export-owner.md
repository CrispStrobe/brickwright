# Chunk and cancel Controller disk exports

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-xv6-disk-owner.tYPyjI/app.
Base: 1f35d25143573f73ffe95ef02830e2c6f8af094f. Branch: fix/xv6-disk-export-owner-dec6. Status: active.

Scope: xv6 Controller filesystem export in debug-panel.jsx and tracked
mirror, shared saveDiskImage browser handoff, focused tests. Reuse the
chunked disk bridge and the download callback from Brickwright #2465.
