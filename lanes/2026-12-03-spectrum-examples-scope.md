# Code example routing for Spectrum and compact catalogs

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: ce4436005d9a8c4a8c39e6dc24c45a2d68276a00
- Status: DONE — candidate
- Scope: Code Examples picker context, BASIC compatibility, Spectrum identity, compact variant presentation and regression tests.

## Qualification

The 20 profile tests passed, including execution of the 12 packaged ACK
examples. All 69 picker, loading, toolbar and launch checks passed after
refreshing a stale Calliope fixture. The catalog checks reject the former
Scratch-stage fallback and a lost machine or language filter. The checked-in
Code and route mirrors agree. The hosted probe exercises separate 48K and
128K handoffs through the rendered Code picker. No browser was started locally.

## CrispBASIC EM44 integration

Merged main through #2165. The quick picker uses the normal machine scope
and the EM44 run profile's exact example match. All 56 catalog, handoff and
EM44 tests passed, including compiling and executing the five shipped EM44
lessons. The Code and route mirrors agree.

## Hosted harness follow-up

Updated the browser shell to extract the same BASIC Run guard as Code.
The DeSmet C test now includes the real EM44 declaration required by the
profile filter. After merging main through #2172, all 122 focused tests
passed without skips, including the Spectrum picker, BASIC shell, ACK Code
runs and the DeSmet C guest retarget. The generated matrix is current.

## EM22 and EM44 reconciliation

Merged main through #2177 with the exact machine filter retained and the
compact BASIC run-profile handoff preserved. The hosted BASIC harness now
imports both compact-action dependencies. All 130 focused checks passed,
including a mutation that removes the availability binding.

The combined tree keeps the new CrispBASIC DOS and PC/XT run profiles and
the strict machine scope for the quick picker. The actual picker and
Machine launch fixtures, the 12 packaged ACK CP/M examples, and the
CrispBASIC EM22, EM44, DOS and PC/XT checks passed together. All 152 focused
tests passed. The Code JSX parses and the affected tracked mirrors match.
