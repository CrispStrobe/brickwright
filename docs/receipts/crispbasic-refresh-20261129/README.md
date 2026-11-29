# CrispBASIC supplier refresh

## Current integrated candidate

The final source checkpoint is `31492069725c476d16584038683bb0810fba8fdd`, tree `1c9f9ec894bc615a2c013ce0e087a17521c8bd87`. It contains current consumer main `85c33a4f59f8aec643137732bd1ca440ef339c0f` and every reviewed adoption correction through normal merge ancestry. The separately frozen original adoption remains [PR #1884](https://github.com/CrispStrobe/brickwright/pull/1884), head `006f8a3dc6be184ae9031707d95a8c64bda73edf`. Results below retain the exact source that produced them; the final integrated candidate requires its own hosted qualification before landing.

| Complete local qualification at `314920697` | Passed | Failed / cancelled / skipped / TODO |
| --- | ---: | --- |
| Default source suite | 237 | 0 / 0 / 0 / 0 |
| 22 focused application, compiler, ownership, gallery and policy files | 313 | 0 / 0 / 0 / 0 |
| Full pin history and actual supplier identity/delta suites | 67 | 0 / 0 / 0 / 0 |
| Eight package-adoption files changed by intervening main | 36 | 0 / 0 / 0 / 0 |

These runs overlap and are not added together as independent coverage. Current pins are CrispBASIC `06aa0eb313c1556697eb7ffd865b02bd7be870e8`, board `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`, Circuit UI `023b7d0fa9a9771ba4548280f221f067e1fc9e3c`, and SB3 Creator `3153b31de2775680cfe00e65316485d15b53d926`. Newer supplier main `3cf0ec841028534ba0a7aafc3cb7bd2719879eb8` is qualified upstream and is not silently substituted for the consumer's reviewed pin.

Three reports close the evidence trail:

- [Original full Build terminal result](original-build-006f-terminal.md): all 14 selected jobs completed, with 11 successes and three retained failures. The eight dedicated CrispBASIC jobs succeeded, including all 15 complete-editor/Circuit Chromium scenarios. The original failed Build is never represented as green.
- [First intervening-main integration](main-integration-correction.md): the language-menu source boundary, compiler menu fixture, and application-owned console helper were corrected without weakening supplier identity. Complete 256/256 focused and 233/233 source results belong to checkpoint `12358fe8`, before the later supplier/gallery update.
- [Current-main qualification](current-main-qualification.md): the later compiler-method and exact webpack-order guards, three immutable historical receipt roles, live Circuit UI notice metadata, actual installed-package verification, and all four final suites above. It preserves every before/after failure and limits local observations to the actual environment.

No physical PicoBB execution, macOS native menu interaction, signed desktop build, or `BW_RELEASE_CRISPBASIC=1` release-path execution is claimed. Hosted qualification for the final composition is reported on its own PR against its actual checkout and tree.

## Qualified supplier adoption

The consumer now pins [CrispBASIC main `06aa0eb313c1556697eb7ffd865b02bd7be870e8`](https://github.com/CrispStrobe/crispbasic/commit/06aa0eb313c1556697eb7ffd865b02bd7be870e8), merged through [supplier PR #10](https://github.com/CrispStrobe/crispbasic/pull/10). The vendored tree was regenerated with `scripts/sync-crispbasic.mjs --dir <supplier-checkout> --ref 06aa0eb313c1556697eb7ffd865b02bd7be870e8 --pin`; the compiler lock was derived from that revision's Git bytes. The producer's `--check` and four supplier identity tests verify all 393 included upstream files and modes. The compiler's staged manifest, compiler lock and whole-package vendor pin name the same immutable revision.

Academy main `a3cd231a4584e37334d73a0432a03cde49ab2453` was preserved through normal merge `2f636c50f0f365a89c957fc563a0ad2039146d2e` before the supplier update. The old-pin compiler suite was rerun on that composition and passed **31/31**. The adoption suite then passed **38/38**, with zero failures, cancellations or skips: the same 31 cases, three actual-adoption controls, and four whole-supplier identity cases. These are separate runs; their counts are not additive coverage.

The new controls stage the real locked compiler from the vendored package, load it through the production `prepareCompiledBasic` adapter, and compile emitted C with GCC. They prove that negative `STRING$` repetition produces the empty string, numeric `FNvalue$-1` still evaluates to 4, and an ambiguous mixed-result function boundary is refused with `ambiguous-function-boundary` at physical line 2 / BASIC line 20. Every fixture asserts that the real staged manifest's source commit equals `vendor-pins.json`.

Explicit package staging followed by `npm run package:crispbasic:compiler` and `npm run package:crispbasic:compiler:check` passed. The board catalog bytes are unchanged; its provenance, the supplier's standalone board pin and the consumer's `bw-board` pin all remain `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`. All other consumer vendor pins are unchanged.

The supplier's actual `npm test` command was also run from `packages/crisp-basic` with a workspace temporary directory: **212/212 passed**, with no failures, cancellations or skips. This specifically exercises the source suite inside the consumer Git repository, including corpus discovery and the exported package's absence of upstream-only `.github` and `tools` files. Its transcript is `adoption-vendored-npm-test.log`; it is distinct from the 38-case consumer suite above.

`adoption-local.json` records exact source identities, commands, assertions, transcript hashes and the five-asset manifest. The accompanying TAP transcripts and package log are the observed local results. Hosted consumer native/WASM, webpack and production-browser qualification is still pending on the implementation head. Local tests do not establish installed board-package identity or production-browser behavior; the existing hosted gates retain that work.

## Initial unchanged baseline

The unchanged consumer at `a1260d632c7d76680f3112b51db6f0553ffd709d` pins CrispBASIC `550f8396fdb652a1a14e3635681244d2d21e59dc`. Its focused compiler, package, editor, production-driver, routing and language suite passed **31/31**, with zero failures or skips. The accompanying JSON records source identities and the complete transcript digest. These controlled checks are not production-browser execution.

The read-only repository audit records the handoff state and the unrelated aggregate history in older PicoBB WIP branches. Those branch tips remain preserved upstream.

`prepare-compiler-lock.mjs` derives the five existing compiler-lock entries from immutable supplier Git bytes, requires the selected SHA to be contained in supplier `origin/main`, and writes only with `--write`. A partial empty output left by the initial disk-exhausted attempt is not retained as evidence.

The earlier baseline checkpoint contained only receipts and a replay helper. It did not change the supplier pin, vendored source or compiler lock.

## Pre-adoption semantic comparison

The real consumer packager and editor adapter were exercised with the unchanged old lock and a temporary candidate lock for `16351f740afdac21516bb06352169a7aafff1213`. GCC 14.2.0 compiled the emitted C and the probes executed it. The old compiler errors on negative STRING$ repetition after printing the opening bracket; the candidate emits the exact empty bracket result. Numeric FN-dollar minus one prints 4 in both versions, making it a preservation control. The candidate refuses the mixed-result boundary before execution with the correct physical and BASIC line; the old compiler reaches a later runtime type error.

`semantic-probe.json` retains source text, exact compiler asset manifests, output bytes, diagnostics and C/source hashes. The replay script generates its own three BASIC fixtures and removes its temporary staged assets and executables. This earlier evidence is a temporary candidate comparison, not a vendor-adoption or browser result. The checked-in supplier pin and compiler lock were unchanged at that checkpoint; the completed local adoption is recorded separately above.

## Runtime payload correction after hosted qualification

The first adoption head, `d2ba799fd76c592c766e85fec1a9fe562048dd44`, failed the actual WASM integration gate on its original PR attempt. The consumer runtime export list omitted `src/detokenize.mjs`, imported by `wasm-session.mjs`, and its transitive dependency `src/file-source.mjs`. Both files already existed in the exact supplier export. The separate five-file compiler package was complete.

The correction adds those two unchanged supplier modules to `scripts/package-crispbasic.mjs` and the synthetic source fixture in `test/crispbasic-assets.test.mjs`. It retains the actual relocated browser import and every existing integrity/refusal assertion, checks both new files against their original bytes, and changes the strict expected asset count from 23 to 25.

The recovered original source reproduced **16 passes and one relocated-import failure out of 17**. The corrected focused suite passes **17/17**, with zero failures, cancellations or skips. The producer's exact supplier comparison still passes for all **393 files** at `06aa0eb`. These focused fixtures use synthetic WASM artifact bytes; they do not establish real interpreter or full browser execution.

The current Academy claim-only main move `ffa80851` is preserved through normal merge ancestry. It adds one independent claim file and no executable change. The supplier tree, board pin and five-file compiler lock remain unchanged.

See [runtime-payload-correction.json](runtime-payload-correction.json), [original local failure](runtime-payload-before.log), and [corrected focused execution](runtime-payload-after.log) for exact source inputs, transcript hashes, all six observed hosted failure names, and the original 437-case integration census. That failed run is retained as a failure. The corrected head requires a fresh automatic selected qualification set; no unchanged job was manually rerun or cancelled.


## Pin-history correction and final composition

The original full Build exposed historical compiler receipts incorrectly classified as active code. The exact sealed-history and source-field correction preserves every original receipt byte and keeps the installed-baseline refusal live. The canonical CI retirement replay changes only its explanation to cite the original receipt; all observations remain unchanged. The reproduced tracked-file failure is followed by **70/70** passing census and pin-chain tests with all four supplier histories and zero unreadable tracked files. See [pin-history-correction.md](pin-history-correction.md) for the complete before/after transcripts, immutable source identities and the retained hosted failure.

Current main `6998ae232b40697c927b327254763e26c5c03db6`, including Pico ownership, Academy recovery, ACK service, CAD SDK and current claims, is preserved through a normal merge. Independent Git computations and GitHub publication agree on the complete pre-correction tree. The supplier remains the separately qualified `06aa0eb` pin; newer upstream PicoBB work is not silently substituted into this adoption. Final automatic consumer native/WASM, Build, webpack and production-browser qualification is pending on the corrected implementation head.

## Composition with the subsequent CI-selection policy

Main PR #1892 is preserved through normal ancestry. The follow-up correction isolates sibling reusable compiler workflows, keeps the historical byte/digest controls binding, exercises scoped and full browser selection correctly, and adds the zero-run optional wrapper declaration while retaining all 402 observed runs. The complete combined guard suite passes **176/176**, with zero failures, cancellations, skips or TODOs. The corrected supplier/runtime/production inputs are unchanged. See [policy-composition-correction.md](policy-composition-correction.md) for exact checkpoints, the retained failures, the local missing-fixture explanation, projection boundaries and complete transcripts. Hosted qualification remains recorded against its actual source in PR #1884.

## Full-Build archive and CAD corrections

The original corrected runtime/production qualification passed all eight dedicated jobs, including 15 complete-editor/Circuit Chromium scenarios. Broader Build exposed two additional guard failures: a valid supplier XZ evidence archive was treated as text, and a prior main CAD SDK update left the active fixture qualification stamp stale. The reviewed corrections preserve all supplier/application bytes, original fixture/license hashes, text-source refusals and existing fixture tests. Local complete suites move 7/8→9/9 for the live-source guard and 3/4→4/4 for CAD fixture compatibility. Full supplier identity and history separately passed in the original hosted unit 5; the original whole Build remains recorded as red. See [archive correction](nul-archive-correction.md) and [CAD compatibility](cad-fixture-compatibility.md) for complete original hosted logs and local before/after evidence. The final composition uses the existing ci:build selector for fresh full integrated qualification.

## Explicit host compiler refusal proof

The third original full-Build failure was the new GCC invocation's unreviewed external-tool binding. The literal real-GCC path remains in place; two actual locked-packager/adapter controls now require missing and nonzero GCC to fail specifically. A single reviewed-site annotation follows that proof. The scanner and its threshold of 10 remain unchanged; complete adoption/audit suites pass 17/17, and the full 3,487-file census returns the same ten earlier findings. [Compiler binding evidence](compiler-adoption-binding.md) preserves the complete official failed-shard artifact, the negative controls, all before/after transcripts and the unpinned host-version limit.
