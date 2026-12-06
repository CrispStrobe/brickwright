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

Added an opt-in round trip in test/xv6-machine.test.mjs. It boots the
published disk pair, writes a file through Controller's serial input,
captures the changed filesystem through Controller's Save action, and
reopens that image through Machines on a fresh guest. The second shell
reads back the exact marker. The native bridge is mocked and all guest,
media loader, debugger, and export code paths are production code.

With Node 22 and Board pin a334bedbeb42a84002e79b01ae1ed0087f1bb1fb:

    BW_TEST_XV6_ROUND_TRIP=1 node --test test/xv6-machine.test.mjs test/disk-image-download.test.mjs test/download-blob-ownership.test.mjs

All 23 checks passed. The two-boot round trip took 35 seconds in the
passing run.
