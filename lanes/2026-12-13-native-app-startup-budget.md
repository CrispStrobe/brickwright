# Keep the production editor within its startup budget

- Owner: Codex native application integration continuation, PR #2759.
- Branch: `feat/native-app-contracts`, isolated checkout.
- Base: `84af4a3621b952f3c0fac4ed63326592795cc746`.
- Status: DONE — scoped repairs prepared; full integrated qualification still required.
- Evidence: [integrated build](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030/job/151270556166) measured 1,310 KiB gzip against the 1,300 KiB initial-script ceiling.
- Scope: defer the hidden Costumes/Backdrops editor using the GUI tab boundary; own its lazy wrapper, GUI imports/render and corresponding tracked mirrors, focused activation/retry tests and emitted payload marker in the existing boot checker. Preserve editor behavior, offline support, all existing boot checks and the ceiling. Other tabs, native compiler and artwork edits are separate.
- Qualification: actual production size and chunk marker, focused activation/retry and negative checks, mirror integrity and full selected PR checks.

The real Costumes and Backdrops editor loads on tab activation with optional
focus/hover prefetch. A rejected speculative import is not retained, and the
existing editor boundary remounts a fresh lazy type on Retry. Both tracked
GUI files have identical bytes. All 12 boot, request group and sound checks
passed without skips, including new early, preloaded and absent marker
mutations. A React 16.14 renderer probe exercised failed prefetch and
activation, successful retry, VM identity and stable updates. The emitted
production artifact must still pass the unchanged 1,300 KiB ceiling.
