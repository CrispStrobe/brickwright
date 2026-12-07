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

The Controller now passes session ownership into the native snapshot download
helper from Brickwright #2465. A rendered regression replaces the machine
while native staging is pending. Before the fix it invoked both share and
Save As for the retired machine. The combined tree passed all 22 focused
Controller and download tests and both headless Spectrum runner tests with
the pinned bw-board. Hosted qualification is pending.

The combined candidate includes the CARDIAC routing fixture repair from #2459
and the 386 drawer fixture repair from #2477. A checked-in headless test uses the
exact Media Lab OpenSE BASIC ROM to type PRINT 42, snapshot the active Controller
session, load the snapshot into a fresh emulator through the pinned Board
loader, and type PRINT 87. Set BW_TEST_OPENSE_ROM to the downloaded ROM path to
run it with test/spectrum-controller-snapshot.test.mjs. The ROM stays external
and the test verifies its SHA-256. All 35 focused controls and integration tests
passed with the current Board pin.

Current main pins Board 3fd7c9a9, which includes the 48K reset-vector writer and
the shared Spectrum snapshot loader. Controller capture now uses the writer at
PC zero. The regression initially failed with the old guard and now restores
the exact 48K reset snapshot through the boot media slot. The live OpenSE test
also uses that slot on reopen. All 33 focused tests passed. The history and
snapshot-throttle source assertions also fail on current main, as do the
existing package mirror checks.
