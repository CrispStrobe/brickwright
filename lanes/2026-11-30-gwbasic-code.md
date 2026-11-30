# GW-BASIC in the BAS editor

Owner: Codex. Status: DONE in this candidate. Branch: `feat/gwbasic-code`.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `d46bf399c`.

Scope: GW-BASIC Machines-to-BAS handoff, named Code profile and guest launch, focused tests, and the Media Lab roadmap.

Machines opens the listing from the pinned 720 KiB floppy. BAS can run edited
source through the named profile or the Machines session. The real PC/XT
emulator ran the rebuilt image to the GW-BASIC Ok prompt with the edited
result 140 and wrote the same value to RESULT.TXT. The focused units cover
the pin, the FAT12 replacement, rejecting invalid source, and rejecting a
stale download. The optional `gwbasic-machine` qualification drives both
editor launch routes in the built application.
