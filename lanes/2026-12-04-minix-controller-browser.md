# MINIX native C browser persistence proof

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-batch-source-proof.1EWcWX
- Base: d15ae3012af02f08f6610cf46a06dfd73fd39221
- Status: DONE in candidate
- Scope: Add an optional hosted browser verifier for the MINIX native C original disk picker, Controller save and saved-disk reopen. Update the optional machine qualification workflow and its media inventory and contract tests. No production emulator, UI or media pins change.
- Dependency: Brickwright PR #2250 supplies the Controller save and reopen feature.

The optional `minix-native-cc-browser` route checks that Controller refuses
a save at the running shell, then exports the modified hard disk after an
orderly shutdown. Machines reopens the download. The guest recovers its C
source and runs the saved executable. The media stager reads the original
gzip pin from the same declaration Machines uses.

The separate CLI `persisted` case covers recompiling edited C on the reopened
disk. The guest completed that case once its CLI observer read the full text
console page, as recorded in the machine route qualification guide.

The 11 optional-route contract checks passed, and the real preflight
fetched the 5,845,622-byte publisher gzip and verified its SHA-256. The
batch revision passed all 299 source checks.

[The first hosted run](https://github.com/CrispStrobe/brickwright/actions/runs/47363050818)
reached the shell and passed the live-save refusal check. It stopped when
synthetic text typing sent the base keys instead of shifted shell punctuation.
The verifier now sends physical key chords through the focused Controller.

[The next run](https://github.com/CrispStrobe/brickwright/actions/runs/47371468743)
stopped at Chromium system dependency installation because APT could not
resolve several Ubuntu fonts. The workflow now prepares the Ubuntu archive
using the same mirror fallback as the production Build workflow before
installing the pinned Playwright Chromium.

[The mirror-prepared run](https://github.com/CrispStrobe/brickwright/actions/runs/47380622530)
passed dependency installation and reached the guest login. The top-level
verifier had started before its keyboard lookup initialized. Initialize it
before the browser starts so the login goes through Controller input.
