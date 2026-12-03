# CP/M-65 hosted assembler and disk persistence checks

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: c914bcdedd905ae0c5db8e407fbd99b00f17dc34
- Status: DONE — candidate
- Scope: CLI verification of original hosted media, assembly and execution, export and reopen for all three CP/M-65 devices. Qualification docs.

## Qualification

The three hosted assembler routes and three export/reopen routes passed on
board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`. An invalid opcode on
Corsham stopped before execution and the terminal then accepted DIR. All
13 focused CP/M-65 tests and both regenerated matrix tests passed. The
matrix fix is independently available in #2167. No browser was started.
