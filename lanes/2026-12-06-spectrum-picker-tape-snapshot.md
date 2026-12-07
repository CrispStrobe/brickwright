# Spectrum tape and snapshot file pickers

Owner: Codex Media Lab continuation, branch feat/opense-basic-picker-tzx-snapshot-dec6.
Checkout: /private/tmp/bw-spectrum-picker.zITZW5/app.
Base: 741c0725fad7a5f9e1825cadd5307980f07f7dc1. Status: draft tested locally, awaiting upstream qualification and pin.

Scope: extend the OpenSE BASIC Machines row in PR #2433 with standard-speed
TZX and Spectrum snapshot intake. Own its file labels, launch adapter, tests,
tracked Machine Manager mirror and roadmap row. Board and dependency pins are
separate. This same-owner continuation stacks on the existing OpenSE BASIC
Machines lane and awaits Board PRs #846 and #847.

Candidate proof uses the exact Spectrum tape and snapshot source changes
from bw-board #846 and #847 on their shared runtime base. The committed
production pin is unchanged. Before landing this draft, adopt and qualify
the merged Board revision through the normal pin update.

109 focused machine and Spectrum checks passed. Three optional compiler
checks were skipped. The shipping runner resumed a synthetic SNA and
rendered its red border. Restoring the old media slot made this test fail.
An OpenSE BASIC probe selected a TZX through the app launch adapter, entered
commands, and reopened both SNA and Z80 snapshots on fresh guests. Both
guests listed, edited and ran the restored program. The Machine Manager
mirror matched. The installed app was not launched.

Reconciled the picker with the validated TAP intake from Brickwright #2433.
TZX files now use Board's strict standard-speed parser before reaching the
runner. Header-only, turbo, truncated, wrong-signature and bad-checksum
files are rejected. A valid tape remains detectable by its content after
renaming. The former picker accepted a header-only TZX.

All 19 focused checks passed against Board's merged revision 96035c547,
including the hosted assembler and SDCC cases. Media Lab #181 also ran the
TZX lesson and cold-restored both SNA and Z80 on that revision. Board #846
and #847 have landed. The application still awaits a Board pin that includes
them, so this picker remains a draft.

Current Brickwright main already pins Board 3fd7c9a9 with both upstream fixes.
The reconciled picker uses that exact pin and no dependency changes. Both
48K snapshot formats now have runner-to-Controller video tests. An opt-in
headless test with the real OpenSE BASIC ROM selects a standard-speed TZX
through Machines, types LOAD "", and observes TAPE READY and the live video
frame. Set BW_TEST_OPENSE_ROM to the verified ROM path to run it. All 48 focused
checks passed, including hosted assembler and SDCC cases and the CARDIAC
routing fixture that failed on the earlier branch. Landing remains stacked
on #2433 and subject to hosted checks.
