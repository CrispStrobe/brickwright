# Main green: Build workflow unit shards and browser groups

- Owner: Claude
- Status: Active
- Base: 1757168cf
- Branch / PR: integrate/main-green-20261209 (#2609)
- Scope: Build (permissive base) unit shards 1-8 (gallery counts, i18n, 8086 report and BIOS ROM, skip pointers, GUI-scope, gate coverage), the Robot Lab, heavy, light and lightcad browser groups, the Arcade job timeout, and the examples that #2610 reseated without an sb3-creator change (vendor-freshness), so production can deploy again (it serves 6e8f065c6 from 2026-11-15).
- Excludes: CP1 and CARDIAC browser harnesses (lanes/2026-12-09-trainer-browser-mode.md), the CrispBASIC native/WASM workflow and merge gate (lanes/2026-12-09-green-merge-gate.md), CrispBASIC source intake, trainer and Pico supplier pins.
- Folded: #2608, #2590, fix/code-machine-handoffs-dec8, feat/pdp11-v7-command-console (+13 stacked branches).
