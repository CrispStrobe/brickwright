# PDOS/86 version command qualification

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 3054f64a2
- Status: DONE
- Scope: Record the browser-free PDOS/86 VER check and the independent PC disk route checks in the machine route and Media Lab documents.

The pinned PDOS image printed its version but did not return to the prompt
on XT or AT after 31.1 guest seconds. In the corresponding upstream PCOMM
source the memory-management statistics request follows the last message.
Both emulators continued executing in guest code. The underlying fault remains
unresolved. Independent browser-free checks passed for PDOS AT file copying,
MS-DOS 4 XT and AT, MINIX 1.7 XT and SvarDOS AT. The storage checks reread
files after opening a captured floppy again. Board pin was `b63701e5`.
