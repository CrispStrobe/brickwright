# Reuse replay after preserving the original continued-IF fixture

Source checkpoint: `8ac3d253bec758acbea317a55887e397bb0b6fc5`.
Original artifact-producing checkpoint: `a14ee6880e332ab426ef3a2a0141031d4fd13a35`.

The original inherited source `IF 1+\\` followed by `\\0 PRINT "yes"` and
`END` moved from a now-stale compilation-refusal assertion into the independently
anchored positive fixture inventory. The exact test-data diff is retained in
`test-data-diff.patch`. Compiler/host sources and both generated-WASM matrix
scripts are byte-unchanged from the artifact-producing checkpoint.

All 56 existing compiled applications were copied to a separate replay
directory; none was rebuilt. The unchanged `verify-compiled-wasm.mjs --reuse
--error-trapping` route re-emitted C for every selected source, checked all
source/C/WASM hashes and contracts, then repeated the complete execution matrix.
Its refreshed fingerprint inventory differs in exactly one path:
`tests/compiler-inline-if-continuation-cases.mjs`. The selected three inline
WASM fixture sources, outputs and generated C remain unchanged.

| Route | Result |
| --- | --- |
| Direct and owned worker hosts | 56 applications; 224 successful executions |
| Independent Node WASI | 38 successful executions |
| Logical-board fixed traces | 18 profiles passed |
| Chromium 151.0.7922.34 | 58 tests passed; 224 page/worker executions |
| Firefox 153.0 | 58 tests passed; 224 page/worker executions |
| WebKit 26.5 | 58 tests passed; 224 page/worker executions |

Every browser receipt verifies that source inputs, manifest and fixture files
were unchanged throughout its run. All commands completed successfully without
skips. These counts repeat the original application matrix; they are not new
distinct fixture programs. The original manifest continues to identify the
actual artifact-producing checkpoint, while the new receipts record the
current execution-source fingerprints.

`../inline-generated-wasm-replay-8ac3d253-results.json` records exact commands,
statuses, log hashes, source differences and receipt summaries. The original
a14ee688 receipts and complete application archive remain untouched. This is
Linux x64 local execution evidence and does not replace the hosted integration
policy or imply unchanged whole-IDE execution.
