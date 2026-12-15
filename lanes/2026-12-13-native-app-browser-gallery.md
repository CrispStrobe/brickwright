# Compile the gallery flag for the standalone BASIC browser checks

- Owner: Codex native application integration, PR #2759.
- Worktree: isolated native application continuation on `feat/native-app-contracts`.
- Base: `37941e2cfc4ecfad9eb6dc5762c9447fb250d87c`.
- Status: DONE — browser-boundary fix and regression prepared; hosted Chromium qualification required.
- Scope: `scripts/verify-crispbasic-browser.mjs` and its focused browser regression for the Code gallery loaded by the standalone BASIC shell. Use the existing esbuild transformation at the browser module boundary. This claim covers only the new gallery import on PR #2759, separate from PR #2747's editor route and supplier work.
- Evidence: [run 49159117473](https://github.com/CrispStrobe/brickwright/actions/runs/49159117473) failed before the editor mounted because the imported gallery evaluated the raw CAD build flag without a browser binding.
- Qualification: show the raw module fails without a Node process global, exercise the actual transformed gallery and resolver with CAD disabled for this focused shell, retain production flags and browser assertions, and require the hosted CrispBASIC Chromium checks on the final candidate.

The focused server now compiles the gallery's CAD flag with the same disabled
setting as its surrounding BASIC shell. A shell-local variable cannot bind the
gallery's separate ES module. Production code, global bindings and all existing
browser cases are unchanged. A new browser case checks the actual served gallery,
the mounted editor's resolver, an existing PicoBB lesson and CAD exclusion.

The old Node harness passed 36 checks under Node's process global; that did
not exercise the failing browser environment. The new fragments parse in V8.
Local Chromium preparation was interrupted by the workspace going offline;
the actual browser result must come from the current-head hosted workflow.
