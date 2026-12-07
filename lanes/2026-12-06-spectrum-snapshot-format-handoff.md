# Spectrum snapshot filename format handoff

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-spectrum-snapshot-name.GXUopK/app.
Base: 8f8ef50f5b35b5a6bf270dd3a4b10ddce820dea1. Branch: fix/spectrum-snapshot-format-handoff-dec6.
Status: DONE candidate, awaiting both upstream dependencies.

Scope: preserve the selected Spectrum snapshot extension at the OpenSE file
picker, pass the format through machine activation and the Spectrum media
fallback, and verify colliding snapshots. Stack on Brickwright #2438 and
Board #850. Keep the Board pin, Controller download and other media separate.

Board candidate 975673ae corrects ambiguous snapshot reads when the caller
knows the extension. The selected file's extension now survives the local
URL and reaches the Spectrum runtime. All 19 app tests passed against that
candidate. The collision fixture restored PC to zero before the app change
and to $8000 afterward. A live OpenSE BASIC file handoff reopened both
uppercase .SNA and .Z80 and ran a new command in each restored machine.

Reconciled with the validated tape picker and current Brickwright main.
The ambiguous uppercase .Z80 fixture now mounts a standard-speed TZX
at the same time. The shipping runner restores PC, SP and RAM, then the
restored program calls LD-BYTES, reads the tape byte and sets the red border.
Removing the format handoff restarted at PC zero. Removing the tape
preserved the old RAM byte instead of reading the new one.

All 20 focused app checks passed with the hosted assembler and SDCC cases
enabled. On Board candidate 975673ae, 54 Board checks passed and nine
external-ROM cases were skipped. The tracked mirrors match. The
application pin is still pending.

Board #850 has landed as 324cb67d. Reconciled the app branch with the
latest #2438 picker and current main, retaining the live OpenSE BASIC TZX
test. A new named 128K SNA fixture boots through the manifest and shipping
runner, reads its aliased bank and publishes a red Controller border. The
same fixture fails on Brickwright's current pin with an invalid Z80
header. All 28 focused app tests and 52 Board media tests passed with the
merged Board revision and the verified OpenSE BASIC ROM. The application
pin is still on 3fd7c9a9.
