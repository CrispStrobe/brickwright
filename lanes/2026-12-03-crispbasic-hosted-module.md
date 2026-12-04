# CrispBASIC hosted shell module resolution

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: adee70a633e81963ee4a33ab11582e1492394ef3
- Status: DONE
- Scope: Fix the hosted CrispBASIC browser qualification server and shell around the compact profile imports. Add browser-free coverage of production module URLs and bindings.
- Evidence: The new HTTP and browser-shell checks first failed with HTTP 404 and a missing compact profile binding. With the repair, all 68 focused checks passed. A browser-free VM linked 38 HTTP-served modules and resolved both compact profiles without a Node process global. The five CLI routes for CP/M Workbench, BBC BASIC serial, BBC BASIC with VDP, CP/M zForth and 6502 Microsoft BASIC also passed.
- Combined-tree check: the PC/XT compiler work moved the BASIC buttons to the shared console selector. The harness now loads the current selector and label bindings for EM22, EM44 and PC/XT. Removing either function from the shell reproduces a ReferenceError. All 102 focused tests passed on the updated base.
- After the DOS 8086 profile landed, the hosted shell test followed the production route inventory and checked the four visible labels explicitly. All 123 focused tests passed on the updated base, including all six DOS and six PC/XT gallery executions and the cancellation handoffs.
