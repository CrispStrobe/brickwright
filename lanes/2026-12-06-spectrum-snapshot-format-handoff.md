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
