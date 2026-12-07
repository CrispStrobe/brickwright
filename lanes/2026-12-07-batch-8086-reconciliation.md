# Integrate the 8086 media replay fix with the machine batch

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-batch-8086.XlraiX/app. Main base 627f94a00e6bc601defa6657c6c9926d47ce6f9d. Integration batch base f4a898c6e7074cc368c3cba594cc718a422c31df.

Scope is the overlapping debugger media fixtures in test/esp32s040-host.test.mjs when merging #2528 into #2250. Preserve the running-circuit and stopped-ROM behavior from both sides.

The shared fixture records the 8086 hardware confirmation and still provides
the batch’s labwired micro:bit board binding. All 95 host, 8086 media, and
pane checks passed with the pinned bw-board source and no browser.
