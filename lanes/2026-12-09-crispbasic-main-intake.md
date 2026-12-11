# Current CrispBASIC source intake

- Owner: Claude (bw-wiring-gate session; handed over from Codex by the owner, 2026-12-09 19:00)
- Status: Active
- Base: 84e00c5872cfa07a64dbd410f3879dba9a871007
- Worktree: brickwright-machine-history (local)
- Scope: packages/crisp-basic exact upstream source intake, version pin, and existing browser compiler and runtime qualification.
- Verification: Exact supplier identity, 28 package and compiler checks, Emscripten 3.1.64 build, and all 16 shared-Chromium BASIC editor checks passed. Browser packaging includes the new workspace transport and version exports.

## Handover 2026-12-09 19:00

`fix/crispbasic-current-main-dec9` (#2615) is wholly contained in #2609, so #2615 is closed as folded.
The vendored pin on `integrate/dec9-wiring-gate` is crispbasic 3b0acfe (11 commits past #2609's
32095be; packages/crisp-basic matches it). #2609's Native x64 red is an ETXTBSY race in
`tests/bundle-native.test.mjs`, fixed upstream in CrispStrobe/crispbasic#147; take it with the next intake.
