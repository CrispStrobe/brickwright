# Pico BASIC and Unix guest CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: f2d1aed0aaddc53fbb75c28f1130bfa92ffc1c15
- Status: DONE — candidate
- Scope: Shared CLI runner and production qualification for three Pico BASIC firmware libraries, Linux RISC-V and xv6. Qualification documentation.

## Qualification

Six production routes passed on board pin
`cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. The seven existing Z80 and 6502
checks passed again with the shared harness. All 73 focused tests passed,
including the three live Pico UART firmware checks and download validation.
Requiring x86_64 in the RISC-V test correctly rejected the actual RV32
guest output. No browser was launched locally.
