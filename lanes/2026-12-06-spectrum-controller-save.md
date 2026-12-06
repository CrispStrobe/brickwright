# Spectrum Controller snapshot download

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-spectrum-controller-save.VR0czo/app.
Base: 5bd97f833e4388e46ab6c4d04b1b6158c5c4e569. Branch: feat/spectrum-controller-save-dec6.
Status: DONE candidate.

Scope: Spectrum-only snapshot capture in the Z80 debug runner and a Save
snapshot action on the existing Controller video console. Wire just the
Spectrum callback through debug-panel, GUI and Controller, mirror tracked
files, and test the rendered action and runner lifetime. The CP/M disk fields,
Spectrum keyboard, Machines picker and Board pins have separate owners.

All 28 focused tests passed with the exact current Board pin, including the
rendered Save snapshot action, native download handoff, retired exports, and
48K/128K capture in the real debug runner. In a separate headless OpenSE BASIC
boot, PRINT 42 survived a Controller capture and a cold restore, followed by
PRINT 87 on the restored machine. Four tracked mirrors match their overlays.
The 48K reset-vector guard is temporary until bw-board #848 is adopted.

Current-main reconciliation keeps the Spectrum keyboard's ownership guard
and applies the same runner ownership check at snapshot capture. A retained
screen could still save after deselection without that check. The new
regression reproduced it and all 32 focused controls now pass. The separate
CARDIAC browser fixture fix is in Brickwright #2459.
