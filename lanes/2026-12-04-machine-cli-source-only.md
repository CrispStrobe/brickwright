# Machine CLI source checkout

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 3923f0c59
- Status: DONE — candidate
- Scope: Decouple the Machine Manager terminal command and DOS/CP/M COM runner from generated GUI files. Verify the public CLI with checksum-pinned Media Lab samples and locally compiled BASIC examples.

The original checkout failed before dispatch because the GUI mirror lacked
`gray-framebuffer.js`. With the checked-in machine source imports, all 17
Machine CLI tests and all six CrispBASIC CLI tests passed in the same checkout
with that mirror file still absent. The media tests verified the Machines hashes
and ran the C, Pascal and Modula-2 samples through the public runner. Fresh
BASIC builds ran on DOS and CP/M, with EM22, EM44 and PC/XT also passing. No
local browser was launched.

After merging the guest-file CLI from #2213, all 74 Machine CLI and CP/M
checks and all six CrispBASIC CLI checks passed. The combined run exercised
binary file mounting and extraction through programs built with ACK for DOS
and CP/M. The GUI mirror was still unprepared.

Merged main through `1acc417f2`, including the guest argument and multi-file
ACK changes. All 84 Machine, CP/M and CrispBASIC checks passed. All 13 ACK
source CLI checks passed after materializing the tracked 8052 bench in the
sparse checkout. Guest tests covered DOS and CP/M command tails and file
round trips, the pinned ACK DOS programs, and builds for EM22, EM24, EM44,
PC/XT and 8052. No GUI integration or local browser was used.

The WASM jobs for #2204 and #2229 each failed two CrispBASIC CLI cases
because the partially prepared GUI tree could not resolve
`bw-machines/gray-framebuffer.js`. The #2204/#2231 combined executable
tree passed all six `crispbasic-offline-cli` cases from checked-in
sources, including CP/M and DOS. This replay used the pinned board engine
and no prepared GUI tree. The hosted failures still need validation on
updated PR heads.
