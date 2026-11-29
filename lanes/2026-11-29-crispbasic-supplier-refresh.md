# Adopt the qualified CrispBASIC compiler and standalone source update

- Owner: ChatGPT GPT-6 Astra Pro, CrispBASIC continuation.
- Branch: `checkpoint/crispbasic-policy-20261129`; original adoption `integration/crispbasic-refresh-20261129` remains frozen for attribution.
- Base: Brickwright `82424b62fd4be42b95d32f29ee49cfbb1c3ca1e5`.
- Status: DONE — supplier adoption and current-main integration implemented and locally verified at `31492069725c476d16584038683bb0810fba8fdd`; fresh hosted qualification of the combined candidate is pending before landing.

## Scope

Advance only the `crispbasic` supplier pin from `550f8396fdb652a1a14e3635681244d2d21e59dc` to the reviewed immutable supplier main revision. Regenerate `packages/crisp-basic/**` with `scripts/sync-crispbasic.mjs`, and update the five source/license byte lengths and SHA-256 values in `crispbasic-compiler.lock.json` to that same revision. Preserve complete upstream file and mode identity. Any focused regression or receipt added here belongs to this adoption boundary.

The board catalog retains the existing `bw-board` pin `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`. This claim does not include board, CAD, circuit ownership, Academy, Cowgol, PicoBB, or release publication changes.

## Qualification

Require supplier identity with a real checkout, matching board catalog provenance, compiler package integrity and editor lifecycle checks, the CrispBASIC integration suite, and the existing hosted native/WASM, webpack and full production-browser gates. Retain original test assertions and compare any broad Build failures with the known main baseline. Build heavy toolchains and webpack in GitHub Actions.

The current supplier changes correct C99 string and function-result semantics and standalone release validation; consumer source remains unmodified upstream code. Qualification must identify the actual supplier and consumer SHAs. Source/unit observations and hosted browser execution remain separately attributed.

## Implementation result

Adopted qualified supplier main [`06aa0eb313c1556697eb7ffd865b02bd7be870e8`](https://github.com/CrispStrobe/crispbasic/commit/06aa0eb313c1556697eb7ffd865b02bd7be870e8), merged through [supplier PR #10](https://github.com/CrispStrobe/crispbasic/pull/10), after preserving Academy main `a3cd231a4584e37334d73a0432a03cde49ab2453` with a normal merge. Whole supplier identity passed for 393 files; the old-pin baseline passed 31/31 after that merge, and the adopted package/core/identity suite passed 38/38 without skips. Three added controls use the real staged compiler, production adapter and native GCC, including staged source commit equality with the vendor pin. Compiler packaging and packaged-asset verification passed. The actual vendored package's `npm test` passed 212/212 inside the consumer repository. Board catalog bytes and every other vendor pin are unchanged.

See [`docs/receipts/crispbasic-refresh-20261129/README.md`](../docs/receipts/crispbasic-refresh-20261129/README.md) for source identities, local transcripts and qualification limits. Hosted consumer native/WASM, webpack and full production-browser results remain pending; DONE releases the implementation claim and does not claim those gates passed.

### Runtime payload closure correction

The first hosted adoption head exposed a real consumer export omission. Within this same adoption boundary, `scripts/package-crispbasic.mjs` and `test/crispbasic-assets.test.mjs` now include the supplier's unchanged `detokenize.mjs` and `file-source.mjs`. The existing relocated import, exact manifest and byte-integrity assertions are retained; the strict runtime asset count is 25. The unchanged source first reproduced 16/17 passes and the missing-module error; the correction passes 17/17 without skips. All 393 supplier files still match the immutable pin. The failure and before/after receipts are retained. Academy's disjoint recovery-import claim at `ffa80851` is included through normal ancestry. Corrected hosted native/WASM, integration, webpack and production qualification remains pending on this final implementation head.


### Historical receipt roles and latest main composition

The adoption's hosted pin-reference failure is corrected with exact immutable receipt seals and two exact temporary supplier-source fields. The separately installed baseline still refuses when absent from accepted pin history. Canonical CI retirement replay retains all historical readings and changes only the reason to reference the original receipt. Full census/pin-chain qualification passes **70/70**, with four real supplier histories and zero skipped or unreadable files; the before/after report preserves the original failure. Current main `6998ae232b40697c927b327254763e26c5c03db6` is included by normal merge, retaining other owners' changes. DONE continues to mean the scoped implementation is complete; its fresh automatic hosted qualification remains pending before landing.

### Subsequent main-policy composition

The later main CI-selection policy is composed on a separate remote checkpoint while the corrected adoption head completes its original automatic qualification. Reusable compiler calls now have distinct concurrency groups; original historical seals remain binding through exact reverse projections. The canonical wrapper census declaration retains all 402 observed runs and records zero new wrapper runs. Scoped browser and full-selection controls are both exercised. The combined local policy/history/control suite passes 176/176 with zero failures, cancellations, skips or TODOs. Complete evidence: `docs/receipts/crispbasic-refresh-20261129/policy-composition-correction.md`. Supplier/application/production inputs remain unchanged; pending hosted jobs are not represented as passes.

### Full-Build compatibility closure

The original candidate's dedicated eight-job runtime/production set completed successfully. Full Build separately identified an unregistered real XZ archive format and an inherited stale CAD fixture SDK qualification stamp. Both bounded fixes are preserved through normal merge ancestry; complete local guards pass 9/9 and 4/4, and all supplier/product/fixture/license bytes remain unchanged. Original failures and the successful full 393-file identity/history shard are retained in the receipt directory, including complete lossless hosted logs. Fresh composed-head integrated qualification uses the repository's ci:build selector; no failed old SHA is rerun.

### Host compiler binding review

The literal host-GCC call in the adoption proof now has two retained actual-path missing/nonzero controls, followed by one reviewed-site annotation. All original positive controls, scanner source and threshold remain intact. Complete adoption plus gate-shape suites pass 17/17; the unchanged 3,487-file scope returns the original ten findings. Complete official failure artifact and local proof are in the receipt directory. The host compiler version is recorded for the local observation and remains unpinned.

### Current-main integration and final local qualification

Normal merge ancestry now includes main `6a7d792f8a2399ea522ad0f1e4e2ac8ad53fdfb9` and `85c33a4f59f8aec643137732bd1ca440ef339c0f`. Their application, gallery, supplier, compiler and desktop work is preserved. Bounded integration corrections align the actual menu fixture, source checks and notice metadata, restore exact SB3 Creator supplier bytes by moving the unchanged console helper into application-owned modules, and retain three dated receipts through exact immutable seals. No shipping behavior, current supplier assertion, historical receipt bytes or source-scanner threshold is relaxed by these corrections.

At final source `31492069725c476d16584038683bb0810fba8fdd`, tree `1c9f9ec894bc615a2c013ce0e087a17521c8bd87`, complete local suites pass: source 237/237; focused integration 313/313; pin history and actual vendor identity 67/67; changed package-adoption tests 36/36. Every run has zero failures, cancellations, skips and TODOs; counts overlap. Circuit UI and board installed payloads match their current pins. The full retro suite passes 17/17 with the current Circuit UI payload, including the seated 8086 LED sequence.

The original adoption's complete Build result is retained as 11 successful and three failed jobs out of 14 selected jobs, alongside its successful eight-job dedicated CrispBASIC qualification. All three original failures are corrected and locally reproduced before/after. The final composition requires a fresh selected hosted run; historical green results are not transferred across the intervening application changes. Complete reports and transcripts are indexed in the receipt README. No physical PicoBB, signed desktop/release, macOS menu, or new desktop release-path execution is claimed.
