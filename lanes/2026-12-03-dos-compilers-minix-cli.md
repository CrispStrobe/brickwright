# DOS compiler samples and MINIX 2 CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: d8208e49180b7a6540f632b010ccd89b0bf00fb7
- Status: DONE — candidate
- Scope: CLI qualification of ACK Pascal, C and Modula-2 DOS samples, edited and rejected Small-C sources, and the 386 MINIX 2 shell. Qualification documentation.

## Qualification

The five routes passed at board pin `cac5b9e2fec38270aff6b43b05fdfe8c171d7636`.
The original Small-C deadline expired under load. A longer CLI deadline allowed
both successful compiles and the missing-header diagnostic. The MINIX pipeline
returned to the prompt when the verifier read the full 50-row console.
The ACK C check rejected a changed factorial expectation.

The 17 DOS compiler tests passed in the full focused run. After updating the
lazy Code mount test fixture for the Calliope sensor lifecycle method, the
other 51 focused tests passed on rerun. No browser was started locally.

## Current main reconciliation

Merged main through #2169 and reran all five workloads at the same board pin.
All 68 Machines UI and library tests passed after updating the DeSmet C
fixture to use the current profile guard and the CP/M zForth fixture to
declare its mounted source and verify both pinned hashes. The generated
language matrix passed its freshness check.

Merged main through #2205 at `6015dd3b6`. All five CLI workloads passed at
`bw-board` pin `b63701e58f47b949503a0779eb8453bab3262c91`. The 95 focused tests
passed, including the current CrispBASIC shell harness, Machines dispatch and
MINIX download tests. The checks ran without launching a browser.

With main through `0f04abb8a`, all five guest checks and all 95 focused tests
passed again. The previous hosted production attempt timed out installing
Chromium before it reached the production editor build.
