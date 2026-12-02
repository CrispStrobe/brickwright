# CP/M-65 assembly in Code

Owner: Codex, branch feat/kim65-code-asm. Status: DONE in this candidate.

Scope: CP/M-65 Machines-to-Code handoff, the CP/M-65-specific ASM
label and Run routing, the native runner bridge and focused tests.
Existing media pin and Controller prompt changes remain in their branches.

Worktree: bw-kim65-code.fIte1L.
Base: 34c9c1ba1ca898f0dc5c2325bb6159fda8ad4c4f.

The Code action stages text with byte-identical Media Lab modules from
revision 1dad816b60f0938352cbec2e2c2f117a2ea5d92e (Media Lab PR #87).
Thirteen focused tests and mirror checks passed. The headless terminal
proof ran edited multi-block source on SPI SD, Corsham and K-1013 and
verified that an assembler error stopped execution while preserving DIR.
The Machines and Code JSX were parsed locally. Hosted qualification and
the rendered UI check are pending.

The refreshed branch uses the shared Code run ownership and cancellation.
Regression coverage exercises the starter and edited buffers, disposal after
a draft change, and Stop during the media load.
