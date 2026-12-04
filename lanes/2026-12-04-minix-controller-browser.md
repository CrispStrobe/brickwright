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

The separate CLI `persisted` case keeps the edited rebuild in scope for the
MINIX guest. The known build stall on a reopened disk also reproduces in
QEMU and is recorded in the machine route qualification guide.

The 11 optional-route contract checks passed, and the real preflight
fetched the 5,845,622-byte publisher gzip and verified its SHA-256. The
batch revision passed all 299 source checks. The browser run is hosted.
