# Tape and snapshot pickers for local Spectrum ROMs

Owner: Codex Media Lab continuation. Worktree: /tmp/bw-local-spectrum-media.siTAgU/app.
Base: b1070e531ec10996a293b4de3fc13e854a06d50b. Branch: feat/local-spectrum-media-dec7. Status: DONE candidate.

Allow standard-speed TZX and SNA or Z80 snapshots alongside local 48K and
128K ROMs in Machines. Share media validation with the hosted OpenSE BASIC
row. Scope includes local and OpenSE intake, the Machine Manager labels and
targeted tests. Use the existing Board integration revision without moving
the pin in this lane.

Both local Spectrum rows expose the shared TAP/TZX and snapshot fields.
The 48K Z80 and 128K SNA cases resume saved code, read their selected TZX,
and publish the expected Controller video. Removing the filename handoff
failed both tests. The local rows remain available with downloads disabled.

All 35 focused checks passed on Board 324cb67d, including hosted assembler
and SDCC and the live OpenSE BASIC tape. The standalone all-lessons native
SDCC sweep was excluded from the final focused run. The JSX mirror matches.
This branch stacks on Brickwright #2250.

Reconciled the candidate with the updated integration head 4c73b771.
The rendered Machines control now opens the local 128K row with remote
images disabled, verifies both optional file controls and the help text,
rejects a bad tape, and selects a TZX and SNA together. The resulting
launch restores PC at $8100 and renders the expected Controller border.
English and German help now describe both optional media inputs.

Machines now validates selected snapshots with Board's boot decoder on a
temporary 48K or 128K machine before dispatch. The previous loader accepted
a three-byte SNA. Both intake paths now reject malformed snapshots, and the
local 48K path rejects a 128K SNA. The rendered test confirms the bad
selection does not dispatch a new boot and a replacement file still runs.
All 27 focused checks passed with the Media Lab ROM enabled.

Snapshot validation now runs in shared functional activation. This keeps
the picker recovery behavior and covers imported Spectrum machine
manifests, without repeating preflight in the two picker readers.
An imported malformed Z80 was previously dispatched as a boot. Now it and
a mismatched filename are refused before dispatch, while named and unnamed
valid snapshots still reach the runner. All 33 focused checks passed,
including the rendered restricted picker.

Tape validation now runs alongside snapshot validation during functional
activation, so imported manifests receive the same checks as both pickers.
The picker retains the tape suffix for explicit TZX validation. A bad TAP
checksum, a header-only TZX, mislabeled bytes, and empty tape data all stop
before boot dispatch. Valid TAP and standard-speed TZX, including TZX found
by signature, still launch. All 40 focused checks passed, including the
restricted rendered picker and the live OpenSE BASIC Code worker.
