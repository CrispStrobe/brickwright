# Independent continued-inline-IF static contract review

Candidate: `8ac3d253bec758acbea317a55887e397bb0b6fc5`.
Baseline: `9a610dc8b3065d5faf89e44848edb982f5c523a8`.

This review executes only the independent JavaScript compiler. It establishes
admission, C emission, refusal diagnostics and unchanged output bytes; it does
not establish C linking/execution, generated-WASM execution or browser behavior.
No tracked files or current checkout state were changed.

## New inline fixtures across the catalog

All 63 admitted fixtures were attempted across the 36 catalog routes plus
native binary64: **2,331 attempts**. The result is **1,971 C emissions** and
**360 expected compact refusals**, with zero unexpected outcomes or exceptions.
All rich routes emitted C. Exactly the 39 fixtures marked compact emitted on
each of the 15 compact routes; the other 24 each retained an explicit target
profile/precision refusal with physical/BASIC line, column, filename and full
diagnostic retained in `inline-matrix.json`.

## Ordinary/block baseline controls

Ten fixed ordinary uncontinued controls and the baseline's 38 block-continuation
fixtures were compiled with both revisions on the same 37 routes. All **1,776
comparisons** agreed: **1,409 byte-identical emitted C results** and **367
identical refusals**, with zero mismatches. The ordinary controls cover true and
false blocks, optional-THEN inline clauses, bare IF, physical trailing-THEN
space behavior, nested inline ELSE, a statement prefix, an owned string FN
condition and malformed syntax.

The baseline was exported from its immutable Git commit into a separate
read-only directory. Every exported file was compared with its original Git
blob before import. Baseline and candidate target catalogs match exactly.
Candidate compiler bytes were checked against HEAD before the review and
re-hashed afterward; all stayed frozen. No interpreter-derived implementation
was imported or used.

## Receipts

`review.mjs` contains the complete recipe and ordinary control sources.
`report.json` records commit identities, verified source hashes, route inventory
and result-file hashes. `baseline-controls.json` retains the exact controls and
all comparisons; `inline-matrix.json` retains every new admission/refusal.
`review.log` is the successful invocation output.

The initial harness assertion accepted only the `target-profile` code and
stopped on the existing, correct `target-precision` refusal for a fractional
fixture. `review-initial.mjs` and `review-initial.log` preserve that harness
classification error. The final script accepts both explicit compact boundary
codes; no compiler source or refusal was changed. The complete final review
then passed as reported above.
