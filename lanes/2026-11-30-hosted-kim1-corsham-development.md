# Hosted CP/M-65 Corsham development archive

Owner: Codex, branch feat/kim65-hosted-development. Status: DONE in this candidate.

Scope: the Corsham hosted asset record in kim1-cpm65.js, the Machines
download description and its localized copy, and corresponding pin and
media tests. The CP/M native editor prompt lane owns the terminal code
and its separate help copy. Media Lab PR #84 owns the archive and recipe.

Worktree: bw-kim65-hosted-dev.TzEV6P.
Base: 1664a426debc460d226de47c2544884d32ae165b.

The asset is pinned to Media Lab revision a497e3b36938e9e273fe95ad3ce61df5d0534522
with archive SHA-256 08439c405fe022dd4d5ff3540bb1072425650be07b16289531687c8cbe9a98b0.
The 12 focused Node tests passed. The headless Machines loader fetched and
verified the pin, booted the disk with the application bw-board pin, listed
ASM.COM and BEDIT.COM, and read HELLO.ASM. The exact downloaded ZIP also
assembled and ran the edited fixture to Y using the Media Lab CLI.
