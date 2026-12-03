# Machines Code handoff test fixtures

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: f04863a5347906080c2a9e416bfbd7d34651bd41
- Status: DONE — candidate
- Scope: Extract the two Code handoff test repairs from this session’s CHIP-8 candidate (#2179) for standalone qualification on main. Limit changes to those fixtures and add measured regression coverage to those tests. The CHIP-8 production surface stays with #2179.
- Verification: the original fixtures reproduced the missing mount hook and missing C-profile binding; both now pass against current production Code. The DeSmet test also checks that generated EM22 and EM44 C each expose only their matching ACK route. All 80 focused tests passed with no skips. Five direct CLI guest routes also passed on board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`: fe Lisp, partcl Tcl, uBASIC with edited source, F83, and volksFORTH.
