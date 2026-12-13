# Bind standalone game exports to the authored project snapshot

- Owner: Codex.
- Branch: feat/standalone-game-source-receipt.
- Base: 59ebaa72003a707cebf7ad868dec2445325cff35.
- Status: DONE for the current Blocks compatibility export slice of NA-00.
- Scope: NA-00 Brickwright source ownership and standalone game export adapter. Covers the Code action, the project snapshot passed to the existing JavaScript/Python writer, provenance and diagnostics. Excludes PXT lowering, the vendored game runtime, supplier pins and native packaging.
- Qualification: edit, save and reopen representative source and assets; verify source/project identity, stale projection refusal and both current application formats through the existing export entry points.

The web and Python exports identify their source as the saved Blocks project
and record the same input receipt for the same project. Browser checks verified
a Code draft left the Blocks export unchanged, an asset edit changed its
receipt, and reopening the saved project preserved the new receipt. A headless
Python trace executed the generated script. Fifty focused source, cancellation,
and SDL input checks passed. Direct authored-source and native AOT admission
remain open under NA-00.
