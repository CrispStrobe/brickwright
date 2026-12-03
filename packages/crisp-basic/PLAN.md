# CrispBASIC Open Work Plan

This document specifies the remaining compiler, runtime, target-qualification,
packaging, and consumer-integration work items for CrispBASIC. Each item is
self-contained so an agent or contributor can pick it up directly from a clean
checkout of this repository without prior session context.

## Current Status — 2026-12-03

[PR #63](https://github.com/CrispStrobe/crispbasic/pull/63) merged as
`3fb9f583dd0a52ffe9f0ea53e405934f3d78f348` after its complete 26-job gate.
It preserves #60 (`59f3079e`), debugger CLI #61 (`07ef930b`), release verifier
#62 (`9d8b862b`) and their repairs. [PR #64](https://github.com/CrispStrobe/crispbasic/pull/64)
then merged as `7d7134cddf2035773da888157ab07e2a674c33be`, adding native
BASIC-line breakpoints. The exact merge tree is the previously tested #64 tree
`0ab6e786c44249daae665c6c61de29dda53ea1fd`. All ten source refs deleted by
GitHub during these integrations were restored at their original heads.

[PR #65](https://github.com/CrispStrobe/crispbasic/pull/65) has now merged as
`c4a9d6aed5454428c9f341a3911ded52628bae3c` after all **26 selected hosted jobs
passed**. Their immutable initial checkout logs all identify test merge
`bf803e876133d7b11eaa98be2b10c0d33418086b`, with base `7d7134cd` and candidate
`1f1702e0`. The tested and actual merge tree is
`7bc3549188f83706fc3c9f66cc8a7cfe48356cdc`. The selected runs are
[CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889238),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889127),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889119) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889267).
Its source branch, deleted by GitHub at merge, has been restored to the exact
original head. The similarly named `fix/error-parity-followthrough-20261202`
branch is already included in this merge; it is not additional implementation.

The #64 intake exposed a qualification-policy defect: GitHub's live Actions
`run.pull_requests[].base` changed after retargeting, but the executed checkout
remained the old stacked merge `79297af116252e7a7ffd3606ed0925b9cb2379ac`.
Its green jobs therefore do not establish fresh qualification against actual
main, despite the identical final source tree. The merged #65 includes a
reviewed correction: every selected successful job must identify the exact
current test-merge in its initial pinned checkout log. Missing, stale or
contradictory checkout evidence fails closed. Existing parent checks, holds,
review vetoes and retry rules remain in force; see
[the integration contract](.github/README.md#automatic-integration).

#65 preserves its original continued-DIV counterexample and error-cursor
implementation, plus the actual #63/#64 merge ancestry. Its first hosted
ARMv7 run found four incorrect cross-target output anchors: native ARMv7
already stores `1E100` as `-1` in `%` destinations, while x64, AArch64 and the
explicit binary64 profile raise error 20. The unchanged programs now have
explicit ARMv7 expectations, using the existing native test-target identity.
Four added companions print the scalar, DATA and array values so successful
stores are observable. The production compiler/runtime is unchanged by this
repair, and all original error anchors remain active on the other profiles.
The cancelled macOS ARM64 SDL job never acquired a runner or executed a step.

The fresh #65 qualification includes real ARMv7 execution and the original
full-strength sanitizer gate. Its preserved local qualification passes 402
source tests, 99 workflow-policy
tests, 1,061 native and 952 WASM compiler-parity tests, with no skips in those
suites. The complete compiler suite records 599 passes, 35 explicit local
tool/platform skips and the unchanged LeakSanitizer/ptrace host failure.
The separate 180-test error suite passes without skips. Counts overlap.
No release or downstream repin is included; both downstream locks still name
supplier `944b88cc` as described below.

[PR #66](https://github.com/CrispStrobe/crispbasic/pull/66) merged as
`327213a483cbf32cc7450bca300b26ceae20a1de` after all **26 selected hosted jobs
passed**. Every selected job's immutable initial checkout identifies test merge
`1bdfaff60b9a7df23c5c8c0aea7734e57fa0d2ec`, with ordered parents `c4a9d6ae`
and candidate `7a369686`. The tested and actual merge tree is
`3ae95815a12b6f384e51431b992cd7fefa95ec54`. The selected runs are
[CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46988856003),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855923),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855875) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855909).
Its source ref, deleted during integration, has been restored to the exact
original head. Runtime and DATA checkpoint branches are already included;
do not independently merge them.

#66 corrects the five Priority 14 error-identity classes preserved by #65's
independent review, retaining all nine original full `ERR`/`ERL`/`REPORT$`
probes. Native/WASM anchors, portable native executions, all-target boundaries
and repeated-error ownership checks passed within the recorded gate. The
December 3 intake found no open PR and no additional unintegrated production
work among the preserved branch heads. The next bounded continuation addresses
the residual array lookup/type and numeric DATA errors listed under Priority
14, starting from actual main `327213a`. New compiler changes require their
own complete current-head/current-base qualification. No release or downstream
repin is implied; the separately qualified downstream supplier remains
`944b88cc`.

### Preserved implementation and qualification history

Independent native/WASM review also exposed an older error-scope defect: the
compiler restored abandoned LOCAL and parameter bindings, whereas BBCSDL
retains their current values. #63 now discards the saved ownership at the
handler checkpoint and preserves PRIVATE's active-site behavior. The exact
counterexample is retained, with native/WASM differential checks and repeated
allocation/sanitizer checks. The current Windows jobs pass with the separate
MinGW jump-mode repair; the complete integration gate remains required.

The continuation of #63 repairs its first actual hosted blocker: npm 10.9.9
ran a `prepare` hook despite `npm pack --ignore-scripts`. The verifier now
keeps the real npm inventory while making any attempted lifecycle process
inert. The original mutation regression remains intact, with project-config
and temporary-path coverage; the existing five-host portable CLI matrix now
executes these checks on Windows, macOS and Linux. The exact hosted Node
22.23.5/npm 10.9.9 combination passes all 20 release-verifier tests locally.

The two recorded Priority 14 compiler discrepancies below are also repaired
in this candidate: repeated structure `DIM` retains compatible objects and
aliases, and duplicate PRIVATE strings preserve reverse entry staging and
error 31. Both original counterexamples and their earlier evidence remain
preserved. These corrections extend #63; its earlier-head successes do not
qualify the new tree. Complete current-head/current-base hosted execution,
including the unchanged full-strength sanitizer gate, remains required.

The supplier currently qualified and adopted by both downstream repositories is
[`944b88cc20b0e32944dd66f010fce2d395cec4c1`](https://github.com/CrispStrobe/crispbasic/commit/944b88cc20b0e32944dd66f010fce2d395cec4c1).
[PR #53](https://github.com/CrispStrobe/crispbasic/pull/53) corrects matrix
dot-product destination storage: destination rank, shape and numeric type may
differ when its element count matches, and conversion follows each completed
sum. All **26 required hosted jobs passed** on candidate
`6c6b2921d5e7175fd5ea1d3d6cf42bb0fb9442fc` against base `8353c95b`.
The trusted repository bot merged exactly those parents with the tested tree
`ce9400d9578710b80895956d70e28199deff3509`. Two Ubuntu mirror-index failures
stopped setup before compilation; targeted retries passed without source,
workflow, assertion or limit changes. The
[complete proof and independent final replay](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
preserve the failed attempts, successful jobs and actual merge identity.

The previous combined supplier was
[`8353c95b4faad6765332f9aaf2a93e8ca8860235`](https://github.com/CrispStrobe/crispbasic/commit/8353c95b4faad6765332f9aaf2a93e8ca8860235).
[PR #49](https://github.com/CrispStrobe/crispbasic/pull/49) merged after **all
26 required current-head jobs passed** on candidate
`fbb72e4112008d6fdbc405d85a16a6e5254924c2` against base
`ae996ea436a5882d36578718f61e5b86c68e9c1c`. The candidate and final merge have
the same tree, `272b4243699799d60e744c80dd93976f13283e1c` (a tree identity,
not a supplier commit). All ten component PRs (#32, #40–#48) are merged as
part of that integration. Do not recreate or independently integrate them.

Priorities 2–9 are implemented and passed the recorded gates at this supplier
revision, including whole structure-array parameters, multi-segment `INPUT`, continued
`DIM`, the graphics emitter and host queries, native compiled SDL graphics,
matrix dot products and opt-in native byte-stream file I/O. Windows ARM64 SDL
and macOS signing/notarization hooks from #31 are also merged. At that qualified
supplier, `PRINT#` and `INPUT#` remain refused; the standard compiled WASI/Brickwright hosts expose no
filesystem ABI, so file I/O remains an explicit `native` opt-in.

[Final qualification and merge receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
record the successful current-head jobs, prior failed attempts, expected-head
merge and restored source refs. The complete gate includes native compiled
SDL execution on Linux x64/ARM64 and macOS x64/ARM64, graphics interaction in
Chromium/Firefox/WebKit, Windows WASM, ARM CPU execution and the native and
portable compiler jobs. The earlier intermittent SDL hold-process failure
remains undiagnosed; the retry passed without weakening assertions or limits.
The saved final receipts verify artifact metadata and execution/upload logs;
they do not claim independent downloads of those final artifact ZIP contents.

The external corpus now pins that same corrected supplier. The combined
[bbcbasic #10](https://github.com/CrispStrobe/bbcbasic/pull/10) and
[#11](https://github.com/CrispStrobe/bbcbasic/pull/11) integration merged as
`b67b50688c08523987fca8b11ecacc2bbcd79d0c` after all **14 required jobs passed**.
The strict comparison preserved all 1,620 source identities, all accepted
path/profile pairs and all 156 earlier outcomes, then verified 26 additional
comparisons: **91 execution originals, 86 fixed anchors and 182 exact outcomes**.
All 684 native/binary64 builds, 68 artifact builds across 34 targets, and the
Pico/Uno cold boots passed. Both contributing histories and every original
program, expected byte and budget are preserved; immutable receipts are below.

The consumer adoption [Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073)
merged as `342c7cc16af5b6f6e512388e77e27cbcfaddebbc`, with the exact qualified
tree `1a04db1464d8c1f9577d832ee5892f78f705636d` and supplier `944b88cc` in both
pins. It preserves the editor repairs in [#2078](https://github.com/CrispStrobe/brickwright/pull/2078)
and the browser-server repair in [#2058](https://github.com/CrispStrobe/brickwright/pull/2058);
both were marked merged through ancestry. Each selected eight-job hosted gate
passed, including all 15 production browser scenarios and three Code route
probes. Independent review verified the exact 853-file supplier export,
compiler locks and shipped assets, preserving current ACK/Cowgol packages and
all other supplier pins. [The hosted proof](https://github.com/CrispStrobe/brickwright/blob/3711390942807a027d67285b8ae929606b5de10c/docs/qualification/crispbasic-corrected-production-20261202/hosted/README.md)
and [consumer integration record](ACK-INTEGRATION.md#current-adoption-and-browser-qualification)
retain the complete scope and results. Neither source integration nor these
checks establish a deployed-editor release.

Both downstream locks name the qualified implementation merge `944b88cc`.
The status and README follow-through in #55 changes only Markdown and does
not require another compiler/runtime qualification or supplier repin.

The following components are preserved in merged #63/#65. The descriptions
retain their original qualification scopes; #66 is also merged and qualified.

| Integrated next-wave work | Preserved implementation / original qualification scope |
| --- | --- |
| Independent SDL launcher proposal | [#52](https://github.com/CrispStrobe/crispbasic/pull/52), reviewed follow-up head `e0bae415a26419ab31f455ba0363a81955d9cb2c`, blocks signals until both fork branches are ready. Its deterministic regression now runs in the selected Linux/macOS SDL gates with a required compiler; portable source tests skip only an absent compiler. Full current-base hosted qualification remains required. No evidence connects it to the earlier undiagnosed #49 SDL hold-process failure. |
| Default binary file records | [#57](https://github.com/CrispStrobe/crispbasic/pull/57) reconciles the concurrent proposal with the preserved original arithmetic codec and 56 independent native-oracle fixtures. Native opt-in `PRINT#`/`INPUT#` now cover default five-byte numeric records, legacy integers and CR strings, including binary64 narrowing, error order, lifetime guards and 256-byte error boundaries. Both source histories and original fixtures are retained. The final candidate requires the complete current-base gate before becoming a qualified supplier. |
| Release and next-wave roadmap | [#56](https://github.com/CrispStrobe/crispbasic/pull/56) records the completed milestone and defines release preparation, record interoperability, debugging and later corpus work. Its review separates supplier, corpus and consumer evidence and preserves compact C89 boundaries. No new release or consumer repin is claimed. |
| Native source debugger | [#58](https://github.com/CrispStrobe/crispbasic/pull/58) is preserved with reviewed cancellation, process/pipe cleanup, error-depth and exact-snapshot repairs. The initial protocol is POSIX native C99 with physical-line selection and scalar inspection. Its full-strength sanitizer test now belongs to the actual compiler gate. See [the capability contract](docs/debug-protocol.md). |
| Bare `IF` and native `TIME$` | [#59](https://github.com/CrispStrobe/crispbasic/pull/59) is preserved with native/WASM condition comparisons, string-condition ownership/error regressions, controlled native clock anchors and explicit target refusals. Compact bare conditions execute as checked-integer C89; `TIME$` remains native C99 only. |

[The combined integration #60](https://github.com/CrispStrobe/crispbasic/pull/60)
preserves these five source histories and their subsequent repairs. Its latest
clock-oracle and SDL pixel-settling follow-ups are preserved in #63 alongside
the newer #61/#62 proposals. These integrations and #66 are now on main;
continue from qualified merge `327213a` rather than reopening component proposals.
The checkpoint branches retain the reviewed source trees, and the separate
`evidence/next-wave-integration-20261202` branch retains before/after failures,
oracle provenance and qualification receipts. No release or downstream repin
is implied by creating or reviewing the candidate.

The reviewed code checkpoint
`c5bae93af5549c96c738e5f3840a8e498cd19aa4` has exact tree
`d22caea26dc292fd8f758d63b9903c69479e8947`. Complete local qualification
passed 382 source tests, 90 workflow contracts, 927 native compiler parity
tests and 818 WASM compiler parity tests, all without skips. The exact
870-file consumer export passed its own 382 source tests; the repository
execution corpus passed 170 compiled executions and 154 exact comparisons
across 97 programs with zero unexpected failures. The full compiler suite
recorded 526 passes, 35 explicit platform/toolchain skips and one local
LeakSanitizer/ptrace failure before debugger startup. The separate 16-test
address/UB debugger diagnostic disables leak detection only for that local
diagnostic and is not leak qualification. Full-strength sanitizer execution
and the complete selected platform qualification remain required.

[The immutable complete local receipts and independent final review](https://github.com/CrispStrobe/crispbasic/blob/fd6ae408f4c6c467c81cdf7070dc3138c647de2b/validation/next-wave-integration-20261202/README.md)
preserve original failures, oracle/source identities, actual commands and
publication mappings. All five original PR heads remain in ancestry and all
14 interpreter build inputs match the qualified supplier. These receipts
describe that earlier candidate and its documentation follow-through.
Component PRs #52 and #56–#62 merged through #63 after complete qualification;
their source refs remain intact.

The README refresh from [#51](https://github.com/CrispStrobe/crispbasic/pull/51)
is preserved in [the documentation follow-through #55](https://github.com/CrispStrobe/crispbasic/pull/55),
with the Linux/macOS boundary explicit for native compiled SDL graphics.
The later overlapping matrix proposal [#54](https://github.com/CrispStrobe/crispbasic/pull/54)
was closed as superseded after review against qualified #53. Its fixture passes
unchanged on both references and both generated profiles, while its narrower
runtime would restore restrictions that #53 correctly removed. The source
branch, exact diffs and useful fixture variants remain preserved in the
[immutable reconciliation record](https://github.com/CrispStrobe/crispbasic/blob/06872328a9d819c3d9eaea1cac3b5dd0a94d1f93/validation/matrix-destinations-20261202/reconciliation/pr54-and-readme51/README.md).
A future test-only extraction can retain that history without importing the
superseded runtime.

The automatic integration policy from #45 is now active on `main`. It requires
complete successful qualification for the current candidate and integration
base, including every selected matrix job, and preserves review/hold vetoes.
See [.github/README.md](.github/README.md#automatic-integration). Evidence,
qualification and validation branches preserve receipts; they are not extra
implementation branches to merge. All 86 observed refs were preserved or
restored after #49. Recheck remote heads before starting another lane.

The [immutable proof for #53](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
records 381 source passes, 441 compiler passes with 35 explicit local skips,
893 native and 798 WASM compiler-parity passes without skips, and zero
unexpected repository-corpus failures. All 21 C99 and 13 compact target
boundaries remain explicit. The final hosted gate passed all 26 jobs; the
separate evidence branch preserves logs without changing the candidate.

### Integrated contracts and remaining boundaries

The language composition preserves #42's structure-array ownership/query
repairs, #44's question-state semantics, and #46's continued-DIM adjacency
boundary. Unsupported whole structure-array scalar destinations and expressions
produce source-mapped `CompileError`s. Regressions cover all 34 targets and a
program combining continued `DIM`, a whole structure-array parameter and
multi-segment `INPUT`, compared byte-for-byte with native and WASM BBCSDL.
`COMPILER.md` documents the supported contracts.

Native graphics retains #48's bounded transport and pinned SDL provider, with
44 text/readback anchors, independent BASIC-versus-compiled output, binary
payloads, request/output ordering, cancellation, limits and process cleanup.
`maxGraphicsBytes` defaults to 16 MiB and can be configured up to 64 MiB;
request-count, output, timeout and queue limits remain independent. Both
`allowNativeGraphics` and `allowFileIO` require actual booleans. The compiled
native SDL route is a local Node runner, not a standalone bundle. Windows
native graphics pipes remain refused; injected-key completion and physical
display/input/audio devices are not qualified.

The #41 ARM64 investigation reproduced sanitizer startup failure with a
minimal C program. Ordinary and UBSan-only guest builds pass; the full
ASan/UBSan fixture executes in native host compiler tests, and all guest
behavioral comparisons continue without skips. No sanitizer failure was
suppressed. Historical local identities and receipts remain under
`validation/host-file-io-contract-20261201`,
`validation/arm64-file-io-sanitizers-20261201` and
`validation/native-sdl-compiled-20261201`; final combined hosted identities
are in the immutable record above.

Developer ID signing/notarization hooks are present, but ad-hoc CI signatures
do not establish a signed and notarized public distribution. Physical-board
execution remains separate from artifact builds and emulator qualification.

---

## Global Invariants (Apply to Every Item)

1. **Clean-room compiler boundary (`BSD-3-Clause`)**:
   - Everything under `src/compiler/` and `src/source.mjs` must remain original
     `BSD-3-Clause` code. Never import `src/detokenize.mjs` or incorporate
     parser, tokenizer, or evaluator code from third-party BASIC compilers or
     the interpreter tree.
   - Permitted BBCSDL C sources (fetched during `npm run build:native`) and live
     executions of `createNativeSession()` / `createWasmSession()` may be used
     as behavioral specifications and differential oracles.
2. **No silent no-ops or approximations**:
   - Every accepted BASIC construct must match BBCSDL observable behavior
     (evaluation order, type/range checks, byte-for-byte output, and exit/error
     codes). Any construct or target combination outside the implemented
     contract must fail closed with a source-mapped `CompileError` (or a
     source-line runtime diagnostic where dynamic values determine validity).
3. **Multi-profile & multi-target discipline**:
   - Keep `native-bbcsdl`, `binary64` (WASM, `pico`, AVR `double64`),
     `extended`, and `portable-integer` (compact C89 in `src/compiler/compact.mjs`)
     explicit. Any feature added to C99 (`src/compiler/index.mjs` and
     `src/compiler/runtime.mjs`) must either be implemented with matching
     checked-integer semantics in `src/compiler/compact.mjs` or explicitly
     refused there with a clear `CompileError`.
   - Preserve existing word-boundary rules (`delimitedKeywords` and
     `parenthesizedKeywords` in `src/compiler/index.mjs`) so valid variable
     names such as `CLSx`, `TAB`, `POINT`, and `INSTR` (when unparenthesized)
     continue to work.
4. **Build provenance & lockfiles**:
   - Do not modify `upstream.lock.json`, `wasm/toolchain.lock.json`, or
     `wasm/build-inputs.mjs` unless intentionally changing the interpreter
     build and regenerating verified WASM/SDL artifacts and `SHA256SUMS`.
5. **Baseline verification before any merge**:
   - `npm test`
   - `npm run test:compiler`
   - `npm run test:compiler:parity` (when native interpreter binary is present)
   - `npm run test:compiler:wasm-parity` (when WASM interpreter module is present)
   - `npm run audit:corpus` (or `node scripts/audit-corpus.mjs --static` when
     runtime binaries are absent): every registered repository program and
     fixture must produce 0 unexpected failures, and any intentional change to
     `compilerRefusals` in `scripts/audit-corpus.mjs` must be reviewed and
     justified.

---

## Priority 1: External Corpus Qualification Lock Refresh

### Scope
Advance the pinned CrispBASIC supplier commit in the external corpus
qualification checkout so its automated census, host C99 builds, differential
executions, 34-target emission/build gates, and MCU simulator cold-boot gates
reflect the current `main` compiler surface (which added `COLOUR`/`COLOR`,
shared SDL replay/live streaming, compiled WASM interactive graphics, and
cross-platform artifact validation).

### Relevant Files in This Repository
- `scripts/audit-external-corpus.mjs`
- `scripts/verify-compiler-boards.mjs`
- `COMPILER.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. Update the external qualification checkout's `qualification/compiler.lock.json`
   to the current `main` commit SHA of this repository.
2. Run `scripts/audit-external-corpus.mjs` with `--build-native`,
   `--native-executable`, and `--wasm-module` against the external corpus
   manifest (`qualification/corpus.json`) to verify:
   - Zero regressions across all previously accepted programs and all existing
     fixed `expectedText` execution anchors.
   - Clean GCC C99 compilation of all newly accepted text programs (such as
     programs using `COLOUR`/`COLOR`).
3. Add deterministic, terminating, self-contained newly accepted originals to
   the external manifest's `execution` list with verified `expectedText` byte
   anchors after confirming identical completion within existing budgets on
   both native and WASM references (leaving interactive, infinite-loop, or
   unseeded-`RND` originals build-only).
4. Optionally extend `scripts/audit-external-corpus.mjs` (and its unit tests in
   `tests/external-corpus-audit.test.mjs`) to report `wasm32-wasi` /
   `wasm32-brickwright` acceptance alongside `native`, `binary64`, `pico`, and
   `arduino-uno` so interactive-graphics corpus coverage is tracked explicitly.

### Definition of Done (DoD)
- [x] External `compiler.lock.json` points to the verified compiler revision
      recorded below.
- [x] All 156 comparisons in the initial 78-execution manifest pass with 0
      failures across both native and WASM references.
- [x] External target-corpus emission (34 targets), multi-route artifact builds,
      and Pico/Uno cold-boot verifications pass in CI without relaxing flash,
      SRAM, or timeout budgets.
- [x] Qualify and merge the combined #10/#11 manifest at supplier `944b88cc`,
      preserving every earlier source identity, acceptance pair and exact
      execution outcome; all 182 comparisons and 14 required jobs pass.

### Qualified Revision and Follow-up Execution Anchors

The latest qualified external checkout is
[`b67b50688c08523987fca8b11ecacc2bbcd79d0c`](https://github.com/CrispStrobe/bbcbasic/commit/b67b50688c08523987fca8b11ecacc2bbcd79d0c),
pinning actual CrispBASIC implementation merge
[`944b88cc20b0e32944dd66f010fce2d395cec4c1`](https://github.com/CrispStrobe/crispbasic/commit/944b88cc20b0e32944dd66f010fce2d395cec4c1).
[Qualification run 46829646053](https://github.com/CrispStrobe/bbcbasic/actions/runs/46829646053)
passed all **14 jobs without retries**. Candidate
`98b1d5af17d4e0f909de08233761fe37ec127c9e`, tested PR merge
`27eba947ffc0bdcd803f6b9ab2250b1ef51e5f9c` and actual main have the same tree,
`644178d622c31424a89729115cbbd75769af3851`. The guarded normal merge retains
previous main `898943fa` and candidate `98b1d5af` as its parents.

| Qualification | Final result |
| --- | --- |
| Corpus source identities and format classifications | All 1,620 unchanged, including 1,040 UTF-8 text candidates |
| Accepted originals per native/binary64/Pico/Uno profile | 342; no earlier acceptance pair lost |
| Actual native/binary64 builds | All 684 passed |
| Exact reference/execution comparisons | All 156 earlier outcomes preserved, plus 26 new comparisons: 182 passed |
| Curated manifest | 91 executions and 86 fixed output anchors |
| Artifact-build routes | 68 actual builds across all 34 canonical targets |
| MCU cold boots | Five Pico originals booted twice; four Uno originals booted twice |
| Downloaded qualification artifacts | All 14 ZIP sizes, SHA-256 digests and CRCs verified |
| Independent artifact/content review | All 2,782 ZIP members matched; 167 target binary companions and 136 target generated-C files verified |

The [immutable private final evidence and replay instructions](https://github.com/CrispStrobe/bbcbasic/blob/fbc41695b02667b09dda8e200571454da20a70c5/qualification/results/compiler-math-anchors-20261202/final-run-46829646053/README.md)
preserve exact old/new audit receipts, manifests, independent observations,
all target/MCU receipts, authenticated artifact identities and six root-review
reports. Each audit archive's 1,368 generated-C/executable members were checked
against its receipt; the strict comparison rejects lost acceptance even when
the overall count is unchanged. The durable receipt package has 48 members and
replays without executing archived binaries. Full generated binaries remain in
the identified hosted archives. Original sources and derivatives remain private.

This integration reconciles two overlapping recent PRs. The seven #10 anchors
also appear byte-for-byte in #11, which contributes five additional originals.
The final candidate preserves both exact heads, `ec676340` and `b3ba2fe3`, as
parents, retains every earlier entry, deduplicates the shared seven and adds
the corrected vector original. GitHub marked #11 merged through ancestry when
#10 landed; both implementation source branches remain intact. The result is
13 unique additions to the original 78-program execution set.

The vector original exposed the runtime defect fixed by #53: at supplier
`8353c95b`, its one-element 2D destination succeeded in both references but
failed in both generated profiles. The correction admits any numeric
destination rank or shape with the matching element count and converts only
completed sums. Two trials in each native/WASM reference and each generated
profile pass on actual supplier `944b88cc`, matching the original 80-byte
output under unchanged five-second and one-MiB limits. Source-type,
operand-rank, inner-dimension and compact C89 boundaries remain explicit.

One finite mathematical original reaches the unchanged five-second WASM
deadline; two interactive unseeded-random games and two graphics programs
remain outside the fixed text-anchor selection. No original, expected output,
flash/SRAM limit, timeout or output budget was relaxed.

The preceding [#9 refresh](https://github.com/CrispStrobe/bbcbasic/pull/9)
merged as `898943fa52c4c70a57485ee5bd71574dad90acf6`, pinned `8353c95b`, and
passed all 14 jobs in [run 46816138206](https://github.com/CrispStrobe/bbcbasic/actions/runs/46816138206).
It raised accepted originals from 329 to 342 per profile and host builds from
658 to 684, preserving the original 78 executions/73 fixed anchors and all
156 outcomes. Its [immutable initial-refresh receipts](https://github.com/CrispStrobe/bbcbasic/blob/df2ed09cc472b8f9506e08e53f4696507750c3f3/qualification/results/compiler-refresh-20261202/README.md)
remain the final comparison's authenticated baseline. The seven-anchor
[interim #10 receipts](https://github.com/CrispStrobe/bbcbasic/blob/9bfdb036d3536a5ef90b22e6e3bb02f3d51d8fd9/qualification/results/compiler-math-anchors-20261202/interim-run-46818410996/README.md)
and #11's separate qualification remain historical evidence, not substitute
runs for the final combined candidate.

The older baseline was external `81a9aa7443e10ab0d8ab162e0675c30ac8197e71`,
supplier `38117d7cfda90e2b782a88719858b7973ed9f134`, and
[run 46700477170](https://github.com/CrispStrobe/bbcbasic/actions/runs/46700477170).
Future refreshes must continue comparing exact accepted path/profile sets;
ordinary compiler refusals outside the curated list are census results rather
than automatic audit failures. Filesystem, graphics and physical-board
execution retain their separate host/device qualification requirements.

---

## Priority 2: `PRINT` Tabulation & Spacing (`SPC`, `TAB`)

### Scope
Support `SPC(n)` (and unparenthesized `SPC primary` if accepted by BBCSDL),
`TAB(x)`, and `TAB(x, y)` inside `PRINT` (and verify whether BBCSDL permits them
in `INPUT` prompts), matching BBCSDL's column tracking, wrapping, and raw VDU
cursor-positioning bytes.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler-output.test.mjs`, `tests/compiler-output-wasm.test.mjs`,
  `tests/compiler-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Lexical preservation**:
   - Keep `TAB` in `parenthesizedKeywords` (`TAB(` is the keyword; bare `TAB`
     without `(` remains a valid scalar variable name as asserted in
     `tests/compiler-corpus.mjs`!).
   - Verify BBCSDL's exact lexical rule for `SPC` (`TSPC,'S','P','C'` is
     non-delimited in BBCSDL: check how `SPC(n)` and `SPC n` parse inside
     `PRINT`, while keeping `SPC` outside `PRINT` rejected as an invalid
     expression/statement).
2. **`PRINT` item grammar & separator interaction**:
   - In BBCSDL `TPRINT`, `SPC` and `TAB(` are print-format items (handled by
     `format(al)` in `bbexec.c`), not general numeric/string expressions:
     - Check whether `SPC(...)` or `TAB(...)` at the end of a `PRINT` statement
       suppresses the trailing CRLF (`mode |= BIT0` in BBCSDL!) even without a
       trailing `;`! Verify `PRINT TAB(5)` and `PRINT SPC(3)` with no trailing
       item against `createNativeSession()` and `createWasmSession()`.
     - Check how `SPC` and `TAB` interact with active `~` hex mode and `@%`
       field width (`cb_print_width`) for subsequent numeric items!
   - `SPC`: evaluates one integer expression (`cb_as_int32`), and if `count > 0`
     emits `count` spaces (`0x20`) through `cb_put(' ')` (advancing `cb_column`
     and triggering `cb_width` wrapping identically to BBCSDL; counts `<= 0`
     emit 0 spaces).
   - `TAB(x)` (1 argument): evaluates `x` via `cb_as_int32` (verify narrowing /
     modulo / negative behavior in BBCSDL `bbexec.c`!). Compares target column
     against current horizontal position (`cb_column` / `vcount`): if current
     column is already past `x`, emits CRLF first (`cb_newline()`), then emits
     spaces until `cb_column == x`.
   - `TAB(x, y)` (2 arguments): evaluates `x` and `y` in left-to-right order
     via checked integer conversion before emitting `VDU 31, x, y`
     (`cb_raw(31); cb_raw((unsigned char)x); cb_raw((unsigned char)y)`), and
     verify how BBCSDL updates `vcount` (`cb_column`) on `TAB(x, y)`.
3. **Compact profile (`src/compiler/compact.mjs`)**:
   - Support `SPC` and 1-arg `TAB(x)` if compact runtime tracks column position,
     or explicitly refuse `SPC`/`TAB` in `compact.mjs` with a source-mapped
     `CompileError` if column state is outside the compact runtime contract.

### Definition of Done (DoD)
- [x] `PRINT SPC(...)`, `PRINT TAB(x)`, and `PRINT TAB(x, y)` match native and
      WASM BBCSDL byte-for-byte across positive, zero, negative, and
      out-of-range arguments, trailing `PRINT TAB(x)` / `PRINT SPC(n)` newline
      behavior, `WIDTH` wrapping, `COUNT` reads, and `~` hex mode.
- [x] Bare `TAB = 17 : PRINT TAB` continues to compile and pass as an ordinary
      variable.
- [x] `SPC` and `TAB(...)` outside `PRINT` fail closed with `CompileError` at
      their exact source line and column.
- [x] Shared differential tests added to both native and WASM output suites;
      `COMPILER.md` updated; all repository suites and `audit:corpus` pass.

---

## Priority 3: `PRIVATE` Static-Local Variables in `PROC` and `FN`

### Scope
Implement BBC BASIC `PRIVATE` declarations inside `DEF PROC` and `DEF FN` for
scalars and arrays in the C99 compiler.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Placement & syntax**:
   - `PRIVATE` is valid only inside a `DEF PROC` or `DEF FN` body (outside a
     definition, diagnose `CompileError` with `code: 'syntax'`, matching
     `LOCAL`).
   - Parse comma-separated scalar names and whole-array declarations `arr()`
     (and verify in BBCSDL `bbexec.c` `case TPRIVATE:` whether `PRIVATE arr(10)`
     dimensions inline or requires `PRIVATE arr()` followed by `DIM`, or both!).
2. **Exact BBCSDL dynamic-scope + persistent-slot semantics**:
   - Consult BBCSDL `case TPRIVATE:` in `bbexec.c` and probe recursive calls
     with `createNativeSession()` / `createWasmSession()`:
     - Across separate top-level calls to `PROCfoo`, a `PRIVATE` variable
       retains the value left by the previous call to `PROCfoo`, while any
       caller/global variable of the same spelling is preserved untouched and
       restored when `PROCfoo` exits.
     - Verify recursive `PROCfoo` behavior in BBCSDL (in BBCSDL, `PRIVATE`
       copies between the named variable and a per-callsite/per-`PRIVATE`-token
       hidden variable on entry and exit — verify exact recursive behavior and
       multiple `PRIVATE` statements on different branches inside the same
       `PROC`/`FN`!).
     - Ensure `SWAP` and slice-assignment lifetime safety checks (`localizedArrays`,
       `mayWriteString`) treat `PRIVATE` arrays and strings conservatively on
       par with `LOCAL` bindings so no dangling descriptor or double-free can
       occur.
3. **Compact profile**:
   - Retain existing `PROC`/`FN` refusal in `compact.mjs`.

### Definition of Done (DoD)
- [x] Scalar and array `PRIVATE` bindings match native and WASM BBCSDL across
      repeated calls, global variable shadowing, nested/recursive calls, early
      `ENDPROC` / `= expr` returns, and string/array memory ownership.
- [x] `PRIVATE` outside `DEF` and invalid `PRIVATE` operand forms produce
      source-mapped `CompileError`s.
- [x] Shared native + WASM differential tests (including ASan/UBSan or leak-safe
      string/array churn) and `COMPILER.md` documentation landed.

---

## Priority 4: Single-Line `DEF` Pass-Through & Definition Placement

### Scope
Reduce unnecessary `definition-fallthrough` refusals for programs that place
single-line `DEF FNname(...) = expr` definitions before executable statements,
or place `DEF` blocks after unconditional `ERROR` / `STOP` (where supported),
without ever silently miscompiling multiline fallthrough.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler.test.mjs`
- `COMPILER.md`

### Requirements
1. **Verify BBCSDL `case TDEF:` execution rule**:
   - In BBCSDL, executing `TDEF` skips to `0x0D` (the end of that physical
     line). Consequently:
     - A single-line function definition `DEF FNsq(x) = x * x` (with nothing
       else on subsequent lines belonging to the definition) is skipped in its
       entirety when execution reaches its line, and execution continues on the
       following line!
     - By contrast, a multiline `DEF PROCfoo` or multiline `DEF FNfoo` placed
       before top-level statements skips only the `DEF` header line and then
       falls into the body on the next physical line, hitting `ENDPROC` (`ERR 13
       Not in a procedure`) or `= expr` (`ERR 7 Not in a function`)!
2. **Safe compiler rule**:
   - Preserve the refusal (`code: 'definition-fallthrough'`) for any multiline
     `DEF` reachable by fallthrough (preserving `tests/compiler.test.mjs`
     `'PRINT "start"\nDEF PROCfoo\nENDPROC\n'` and
     `'IF FALSE THEN END\nDEF PROCfoo\nENDPROC\n'`!).
   - Verify whether single-line `DEF FNname(...) = expr` (ending at EOL on the
     same physical line) can be safely accepted anywhere at top level because
     its runtime execution is a true no-op (`noop` skipping to EOL), and verify
     forward-call resolution when `DEF FN` appears before or after callers.
   - Also check whether top-level unconditional `ERROR code, msg` terminates
     top-level execution (`this.mainTerminated = true`) just like `END` and
     `QUIT`.

### Definition of Done (DoD)
- [x] Single-line `DEF FN(...) = expr` placement and unconditional `ERROR`
      termination behavior verified against native and WASM BBCSDL with
      differential tests.
- [x] Multiline `DEF` fallthrough remains strictly refused with
      `definition-fallthrough` (existing refusal tests in `tests/compiler.test.mjs`
      remain intact and green).
- [x] `COMPILER.md` updated to state the exact rule.

---

## Priority 5: Structured Line Control Flow (`GOTO`, `GOSUB`/`RETURN`, `ON ... GOTO/GOSUB/PROC`)

### Scope
Support intra-frame numbered-line jumps (`GOTO`, `GOSUB ... RETURN`) and
computed dispatch (`ON expr GOTO ...`, `ON expr GOSUB ...`, `ON expr PROC...`)
within the C99 (and where applicable, compact C89) compiler when targets are
statically resolvable within the same execution frame.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Static vs computed targets**:
   - In BBCSDL, `GOTO` and `GOSUB` accept constant line numbers or parenthesized
     integer expressions. Support literal integer line targets (and optionally a
     generated `switch (target_line)` dispatch table for computed `GOTO`/`GOSUB`
     within the current frame, reporting runtime `"no such line"` matching `ERR
     41` when a target line does not exist — while keeping non-existent static
     targets or jumps across `DEF` boundaries diagnosed cleanly! Note: check
     `tests/compiler.test.mjs` `'GOTO 10\n'` — a missing target line `10` in a
     1-line program must still fail or diagnose as expected by existing tests!).
2. **Frame, loop, and `CASE` stack safety**:
   - Never jump from main program code into a `DEF PROC`/`DEF FN` body or vice
     versa.
   - Properly maintain `CASE` selector temporaries (`caseValues`), `FOR` active
     frames, and `GOSUB` return-address stack (bounded or heap-backed, reporting
     `"Not in a subroutine"` (`ERR 38`) if `RETURN` executes with an empty
     `GOSUB` stack).
   - Distinguish `RETURN` statement (subroutine return) from `RETURN` parameter
     modifier inside `DEF PROC/FN(...)`.
3. **`ON expr GOTO / GOSUB / PROC ... [ELSE ...]`**:
   - Match BBCSDL `case TON:` index evaluation (`expri()`): 1-based index
     `1..N` selects the `k`-th target; for `ON ... PROC`, evaluate ONLY the
     selected procedure's argument expressions while skipping unselected calls;
     when index `< 1` or `> N`, execute the `ELSE` clause if present, otherwise
     for `ON ... PROC` raise `"ON range"` (`ERR 40`) and for `ON ... GOTO/GOSUB`
     continue to the next statement (verify exact out-of-range difference
     between `ON ... GOTO` and `ON ... PROC` in `bbexec.c`!).

### Definition of Done (DoD)
- [x] Differential parity tests against native and WASM BBCSDL covering `GOTO`,
      nested `GOSUB`/`RETURN`, `ON ... GOTO`, `ON ... GOSUB`, and `ON ... PROC`
      (including argument side-effect skipping, `ELSE` fallback, and out-of-range
      errors).
- [x] Invalid cross-frame jumps and missing static target lines are diagnosed;
      existing refusal tests in `tests/compiler.test.mjs` remain consistent.
- [x] `COMPILER.md` updated with exact supported grammar and boundaries.

---

## Priority 6: User-Defined Structures (`DIM s{...}`, `s.member`, Structure Arrays)

### Scope
Implement BBC BASIC structures in the C99 compiler, closing the single largest
remaining pure-language gap across real-world BBC BASIC programs.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Declarations (`DIM`)**:
   - `DIM s{field1%, field2, field3$, sub{x%, y%}, arr%(3)}`: structure
     instance allocation with zero/empty initialization of all scalar, array,
     and nested sub-structure members.
   - Prototype structures `DIM Proto{...}` followed by `DIM inst{} = Proto{}`
     and structure arrays `DIM items{(n%) field1%, field2$}` /
     `DIM items{(n%)} = Proto{}` (verify exact BBCSDL syntax and storage layout
     for string descriptors vs inline fixed numeric fields in `bbexec.c` — do
     NOT expose raw interpreter memory addresses; refuse `s{}` address-of or
     indirection `?`/`!`/`$`!).
2. **Member access & operations**:
   - Read and write `s.field`, nested `s.sub.x%`, array-of-structures
     `items{(i%)}.field`, and array-member `s.arr%(j%)` across assignments
     (`=`, `+=`, `-=`, etc.), `READ`, `INPUT`, `SWAP`, and `LEFT$/MID$/RIGHT$`
     slice assignments.
   - Whole-structure copy `dst{} = src{}` (deep-copying owned string fields and
     verifying compatible layout) and `SWAP s1{}, s2{}`.
   - `LOCAL s{}` and structure reference parameters `DEF PROCp(s{})` with
     dynamic-scope save/restore matching BBCSDL.
3. **Compact profile**:
   - Explicitly refuse `{` / structure declarations in `compact.mjs` with a
     clear `CompileError`.

### Definition of Done (DoD)
- [x] Scalar, string, array, and nested sub-structure members, structure arrays,
      whole-structure copy/`SWAP`, and structure `PROC`/`FN` parameters match
      native and WASM BBCSDL in differential parity suites.
- [x] String members inside structures are reference-counted/freed cleanly
      across `LOCAL`, copy, and scope exit with zero leaks or double-frees.
- [x] Raw memory layout / pointer indirection on structures fails closed with
      `forbidden-feature`.
- [x] `COMPILER.md` updated with full structure specification and boundaries.

---

## Priority 7: Whole-Array Copies, Array Arithmetic & Whole-Array `RETURN` Parameters

### Scope
Extend compiled C99 array support to cover whole-array copies (`a%() = b%()`),
element-wise whole-array expressions (`a%() = b%() + c%()`, `a%() += 1`,
`MOD(a%())`), unparenthesized scalar array arithmetic (`a%() = 2.5 * 2.5`), and
`DEF PROCp(RETURN a%())` whole-array `RETURN` parameters.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `COMPILER.md`

### Requirements
1. **Whole-array expressions (`expra` in `bbexec.c` / `bbeval.c`)**:
   - Verify BBCSDL's exact staging rule (`bbexec.c` `nestedLET` allocates a
     temporary element buffer on the stack, evaluates `expra` into that staging
     buffer, and then commits all elements to the destination array so
     aliasing such as `a%() = a%() + a%()` or `a$() = a$() + "!"` never reads
     partially overwritten elements!).
   - Preserve BBCSDL's conversion distinction between `values%() = 2.5 * 2.5`
     (where `expra` converts each operand to target element type before `*`,
     yielding `2 * 2 = 4`) vs `values%() = (2.5 * 2.5)` (scalar parenthesized
     primary yielding `6`)!
   - Support `MOD(array())` (Euclidean norm `SQR(SUM(x_i^2))` in BBCSDL — verify
     exact `TMOD` prefix behavior in `bbeval.c`!) and dot-product `.` if
     scoped, or keep matrix `.` explicitly refused until matrix multiplication
     is qualified.
2. **Whole-array `RETURN` parameters**:
   - Allow `DEF PROCp(RETURN arr%())` so dimensioning or mutating `arr%()`
     inside `PROCp` transfers/updates the caller's array descriptor on return,
     preserving reference-counted ownership for `LOCAL` vs global arrays.

### Definition of Done (DoD)
- [x] Whole-array copies, aliased self-updates, compound whole-array operators,
      `values%() = 2.5 * 2.5` vs `(2.5 * 2.5)`, mismatching array lengths/types,
      and `RETURN arr%()` match native and WASM BBCSDL in differential tests.
- [x] `COMPILER.md` updated; no regressions in existing array initializer,
      reduction, or parameter tests.

---

## Priority 8: Scoped Error Trapping (`ON ERROR`, `ON ERROR LOCAL`, `ERR`, `ERL`, `REPORT$`)

### Scope
Support structured/scoped error trapping in C99 generated programs via
`setjmp`/`longjmp` frames without leaking dynamic `LOCAL` scopes or strings.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`, `AUDITING.md`

### Requirements
1. **Runtime error state & unwinding**:
   - Map runtime failures (`cb_fail` / `cb_basic_error`) to exact BBCSDL error
     numbers (`ERR`), BASIC line numbers (`ERL` via `sourceMap` / stored BASIC
     line), and standard/custom message strings (`REPORT$` and `REPORT`
     statement).
   - `ON ERROR stmt...` (global handler, unwinding active `PROC`/`FN`
     `cb_scope` chains, `CASE` values, and `GOSUB` frames back to top-level
     before executing handler statements) and `ON ERROR LOCAL stmt...` (unwinding
     `cb_scope` back to the declaring `PROC`/`FN` frame depth and restoring the
     previous error handler on `ENDPROC` / `= expr` or `RESTORE ERROR`).
     Discarded scope saves retain their current bindings; only normal returns
     restore bindings saved before the handler checkpoint. PRIVATE sites whose
     control records are discarded remain active. See the corrected
     [scope contract](COMPILER.md#scoped-error-trapping).
   - `ON ERROR OFF` clears the active trap so unhandled errors revert to exit
     code `1` with stderr diagnostic.
   - Fatal/host limit errors (`ERR 0` / code `256` / simulation limits) must
     remain untrappable where BBCSDL treats them as non-catchable.
2. **Corpus audit coordination**:
   - Note that `interpreter:handled BASIC errors` in `scripts/audit-corpus.mjs`
     is currently a reviewed `compilerRefusals` entry (`ON`). Only remove that
     refusal entry once `ON ERROR` passes byte-exact differential comparison on
     that fixture across both native and WASM profiles, and update `AUDITING.md`
     accordingly.

### Definition of Done (DoD)
- [x] `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`, `ERR`, `ERL`, `REPORT`, and
      `REPORT$` match native and WASM BBCSDL across user `ERROR`, division by
      zero, overflow, type mismatch, and nested `PROC`/`FN` unwinding.
- [x] Zero memory leaks when unwinding across `LOCAL` strings and `LOCAL`
      arrays.
- [x] `scripts/audit-corpus.mjs` and `AUDITING.md` updated and passing 100%.

---

## Priority 9: Extended Compiled Graphics Queries & Native Desktop Compiled Graphics

### Scope
Complete the compiled graphics query surface (`POS`, `VPOS`, `GET(x, y)`,
`WIDTH(string$)`) on WASM graphics targets and optionally provide a native SDL
host runner for compiled desktop applications.

### Relevant Files
- `src/graphics-protocol.mjs`, `docs/compiled-graphics-abi.md`
- `src/compiler/index.mjs`, `src/compiler/runtime.mjs`
- `src/sdl-stream.mjs`, `src/compiled-wasm-session.mjs`
- `GRAPHICS.md`, `PLATFORM-SUPPORT.md`, `COMPILER.md`

### Requirements
1. **WASM graphics ABI extensions**:
   - Add typed request opcodes in `src/graphics-protocol.mjs` and
     `docs/compiled-graphics-abi.md` for text cursor column `POS`, text cursor
     row `VPOS`, screen-character readback `GET(x, y)` / `GET$(x, y)`, and
     font-metrics pixel width `WIDTH(string$)`.
   - Ensure each request flushes preceding VDU bytes so cursor/character/font
     state reflects all prior `PRINT`, `VDU`, `MODE`, and `TAB` commands.
   - Keep non-graphics targets diagnosing `unsupported-graphics-target` (never
     returning dummy `0` values).
2. **Optional native compiled SDL host**:
   - Allow `native` compiled programs opting into graphics to run against the
     pinned local SDL host process (via a clean pipe/mailbox bridge matching
     `docs/compiled-graphics-abi.md`) without embedding interpreter parser/eval
     code in the compiled binary.

### Definition of Done (DoD)
- [x] `POS`, `VPOS`, `GET(x, y)`, `GET$(x, y)`, and `WIDTH(string$)` pass
      browser differential tests across Chromium, Firefox, and WebKit against
      full SDL BASIC at the PR #32 revision recorded below.
- [x] Non-graphics targets continue to fail closed with
      `unsupported-graphics-target`.
- [x] `docs/compiled-graphics-abi.md`, `GRAPHICS.md`, and `COMPILER.md` updated
      in the existing emitter/host changes.
- [x] Integrate PR #32 through #49 after its current-head general WASM and
      dependent platform checks pass, and verify the resulting main tree
      (`8353c95b`, tree `272b4243`).
- [x] Implement the native C99 pipe transport and pinned SDL provider; verify
      real Linux x64 rendering, readback and controlled cleanup locally in #48.
- [x] Qualify combined #49 through all 26 selected hosted jobs, including
      Linux ARM64 and both macOS native compiled-SDL executions.

### Qualified Combined Revision

PR #49 candidate `fbb72e4112008d6fdbc405d85a16a6e5254924c2` passed the complete
26-job gate and merged as `8353c95b4faad6765332f9aaf2a93e8ca8860235`, preserving
the exact tested tree `272b4243699799d60e744c80dd93976f13283e1c`. The selected
runs are [CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305522),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305489),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305599) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305537).
The [final receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
preserve the successful retries and prior failures. This establishes the
combined supplier; downstream adoption still requires its own gates.

### Historical Browser Revision

[Full SDL run 46718354853](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354853)
passed all seven jobs at PR #32 head
`b8458b77f98d3f033d7e4c0129416323c2a45b36`. Each of Chromium, Firefox and WebKit
passed 14 interaction tests. Each browser verified both `wasm32-wasi` and
`wasm32-brickwright`, with 44 host-query and 44 compiled-query assertions per
target and identical reference/generated output hashes. The run's synthetic
merge `c80ea7e9` has the same tree as the PR head (`96fa4e0d`).

Artifact `15539137800` was downloaded and verified: 2,673,927 bytes, ZIP CRC
valid, SHA-256
`4861e0e227680e916e5c0f5c30264281cfe0c3d360b4ee6a657060e210f62c05`.
Every receipt's source fingerprint matches that head. The existing ARM CPU
and Windows WASM runs also succeeded. A temporary combination with main
`ae996ea` passed 380 source/package tests and 28 workflow tests, with no
skips. The general CI run was subsequently cancelled, including its WASM
job, and its dependent compiler jobs did not execute. These historical checks
do not establish complete current-base qualification or a merged host change.

[Preserved audit, browser receipts and integration-test logs](https://github.com/CrispStrobe/crispbasic/tree/4501aaa1d15a5dd997003df7fd77dee69f2573c8/validation/graphics-query-audit-20261201)
record the original artifact hashes and historical tested base. The successful
hosted runs identify base `3eafeb8e`; they do not qualify a later integration
base automatically.

---

## Priority 10: SDK Target Corpus Gate, Desktop Distribution & Consumer Adoption

### Scope
Close the remaining platform-qualification, desktop-packaging, and downstream
consumer integration items documented in `PLATFORM-SUPPORT.md`,
`ACK-INTEGRATION.md`, and `BRICKWRIGHT.md`.

### Relevant Files
- `src/compiler-sdk-targets.mjs`, `src/compiler/sdk-boards.json`,
  `scripts/build-sdk-target.py`
- `src/sdl-native-targets.mjs`, `scripts/build-sdl-desktop.mjs`,
  `src/bundle-sdl.mjs`
- `ACK-INTEGRATION.md`, `BRICKWRIGHT.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. **SDK board target-corpus verification — completed**:
   - [External corpus PR #8](https://github.com/CrispStrobe/bbcbasic/pull/8)
     added the `pico` flash route and all 7 SDK board targets (`microbit-v2`,
     `esp8266`, `stm32`, `pybadge`, `esp32`, `esp32-c3`, `esp32-s3`) to the
     previous 26 routes. The gate now requires 68 actual builds from two
     unchanged originals across all 34 registered targets.
   - Complete firmware/ELF/project/board companions, artifact sizes and
     SHA-256 digests, exact SDK flash/RAM budgets, and Pico ELF/BIN memory
     layout are checked before a successful build is recorded. Preserve
     these checks when refreshing the compiler lock.
   - The latest qualified compiler and successful 14-job run are recorded
     under Priority 1. Artifact builds, selected host execution, MCU
     simulation and physical-board execution remain separate evidence;
     this gate does not claim physical-board qualification.
2. **Native Windows ARM64 SDL & macOS signing**:
   - Add a `windows-arm64` full SDL runtime build/bundle path (built from
     pinned SDL2/SDL2_ttf/SDL2_net sources with LLVM-MinGW `aarch64-w64-mingw32`)
     alongside a dedicated Windows ARM64 execution gate.
   - Add optional Developer ID signing and notarization configuration hooks in
     `scripts/build-sdl-desktop.mjs` / release workflows while keeping ad-hoc
     signing as the deterministic CI default.
3. **Downstream consumer adoption & ACK dialect boundary**:
   - Advance the pinned CrispBASIC supplier revision in the downstream editor
     checkout, re-stage `static/crispbasic/` with `package:crispbasic:check`,
     and verify all editor/circuit/CAD integration gates.
   - Complete the unchecked items in `ACK-INTEGRATION.md`: keep BBC BASIC and
     ACK BASIC profile choices explicit, preserve authored source across
     profile switches, diagnose BBC-only constructs (`PROC`, `FN`, VDU, portable
     pins) cleanly when ACK BASIC is selected, and never route CrispBASIC C99 /
     binary64 builds through ACK's C89 frontend unless an explicit C89/ACK
     target profile is selected and qualified.

### Definition of Done (DoD)
- [x] All 34 registered targets have automated artifact-build coverage in CI,
      with build vs emulator vs hardware evidence reported separately
      (compiler `944b88cc`, external run `46829646053`).
- [x] `windows-arm64` SDL bundle passes PE validation and native execution on
      Windows ARM64 CI; PR #31 is merged. Optional macOS signing/notarization
      configuration is implemented, without claiming a public notarized release.
- [x] Downstream consumer pins updated to `944b88cc` through merged #2073,
      with passing integration/browser suites, both selected hosted gates and
      the verified `ACK-INTEGRATION.md` boundary checklist. Actual consumer
      main `342c7cc1` retains the tested tree and preserved repair histories.

---

## Next-Wave Roadmap (v2 — Release Preparation and Follow-up)

The implementation and qualification checklists for Priorities 1–10 above
are complete within their recorded scopes: supplier `944b88cc`, external
corpus `b67b5068`, consumer integration `342c7cc1`, and Markdown-only
follow-through `7039cfc`. The distinct hosted gates and remaining platform,
distribution and hardware boundaries in Current Status still apply. The
items below define the next independent work lanes. Every Global Invariant
(clean-room `BSD-3-Clause` compiler boundary, no silent no-ops, multi-profile
discipline, lockfile immutability, and full differential qualification)
continues to apply.

### Priority 11: Qualified Release Cut (`v0.2.0`)
- **Preparation in #63**: `npm run verify:release` checks the actual npm dry-run
  inventory against package exports, binary entry points and required legal/docs
  files. It enforces valid SemVer and an explicit requested changelog version,
  rejects build/cache/environment files and runs without npm lifecycle hooks.
  The gate is registered in `npm test`; it does not establish a built, published
  or signed release. Version bump, hosted asset staging and tag publication
  remain unchecked below.
- **Scope**: Bump `package.json` from `0.1.0-dev.8` to `0.2.0` (or the chosen
  pre-release/release version), finalize `CHANGELOG.md` release date and
  qualified commit/artifact references, verify `npm pack --dry-run` and all
  baseline/hosted gates, and publish an annotated Git tag.
- **DoD**:
  - [ ] `package.json` version and `CHANGELOG.md` updated and merged on `main`.
  - [ ] Release dry run stages and verifies the intended assets and checksums
        without publishing, following [.github/README.md](.github/README.md#cutting-a-release).
  - [ ] All required hosted qualification gates green on the tagged commit.
  - [ ] Annotated tag created and verified against published package metadata.

### Priority 12: Structured BBCSDL Binary `PRINT#` / `INPUT#` File Records
- **Scope**: Extend opt-in `--allow-file-io` (`native` only, strictly refused
  by default) to support the pinned native BBCSDL default on-disk `PRINT#` and
  `INPUT#` format: untagged five-byte numeric records and forward string bytes
  terminated by CR. File encoding is separate from the compiler's arithmetic
  profile. Alternate 64-bit/80-bit numeric record modes selected through
  unsupported OS commands such as `*FLOAT64` remain outside this lane. Cross-read files
  written by native BBCSDL and generated C in both directions.
- **DoD**:
  - [ ] Differential byte-for-byte interoperability tests where BBCSDL writes
        with `PRINT#` and compiled C reads with `INPUT#`, and vice versa, under
        ASan/UBSan.
  - [ ] Numeric rounding/range, byte strings, EOF/truncation, destination
        conversion and argument-evaluation order match the native reference.
  - [ ] Preserve the current 256-byte stream cache contract across mixed
        byte/record operations, other open channels, explicit termination and
        unhandled errors. Re-run the unchanged failing cases preserved in
        [the historical record-codec checkpoint](https://github.com/CrispStrobe/crispbasic/tree/48bb900f9379241d833dd0f4a91d1dcb4f263552)
        before claiming that earlier incompatibility resolved.
  - [ ] Default builds and non-`native` targets continue to refuse `PRINT#` and
        `INPUT#` with `unsupported-file-io`.
  - [ ] `COMPILER.md` updated with exact binary record compatibility rules.

### Priority 13: Source-Level Debugging & Stepping Protocol
- **Scope**: Define an explicit, clean-room source-level debugging/stepping
  protocol (breakpoints by physical/BASIC line, step-over/step-into, read-only
  variable inspection, and clean cancellation) across the WASM/native session
  boundary without perturbing normal non-debug execution performance or
  determinism.
- **Implemented initial slice**: the POSIX native C99 protocol in #60 supports
  physical-line breakpoints, PROC/FN step/next/step-out, exact scalar snapshots
  and bounded cancellation, including scoped-error depth restoration and
  cooperative flushing of managed file records. Debugging is an explicit
  boolean option and has public package entry points. Disabled debugging
  preserves generated C byte-for-byte; the new tests run in `test:compiler`.
  The local full-strength LeakSanitizer run encounters the execution host's
  ptrace incompatibility before debugging starts. Address/UB diagnostics and
  independent ownership checks are recorded separately; they do not replace
  the unchanged required hosted sanitizer execution.
- **CLI follow-up in #63**: `crispbasic debug` adds scripted and interactive
  commands, exact scalar watches and bounded JSON transcripts. Runtime failures
  propagate their exit codes, an expired session releases the command prompt,
  and cancellation cleans up build files and owned processes. The public CLI
  path and its output-pipe cancellation share the existing session cleanup.
- **BASIC-line continuation**: `setBreakpoints(lines, {lineKind: 'basic'})`
  and CLI `--line-kind basic` select BASIC source numbers in `1..65279`.
  The existing physical-line default and wire command remain unchanged.
  Both modes replace the same 64-slot set and use the existing hook locations;
  the events retain both source coordinates. This is native compiler debugging;
  the WASM/interpreter debugger boundary remains separate.
- **DoD**:
  - [x] Document the native protocol, public API and exact capability limits in
        `ARCHITECTURE.md` and `docs/debug-protocol.md`.
  - [x] Register native host/compiled regressions for breakpoints, stepping,
        scalar snapshots, malformed transport and clean cancel/dispose.
  - [x] Implement native BASIC-line selection in #64 with shared-set replacement,
        strict source-number bounds, CLI/source-map support and independent
        execution checks. Physical commands and non-debug runtime exports
        remain byte-identical to #63; older executables reject the new command.
  - [x] Complete the combined current-head/current-base hosted gate, including
        the unchanged full-strength sanitizer test on supported native hosts.
  - [x] Qualify the BASIC-line continuation through #65's fresh 26-job gate,
        retaining physical-line compatibility and source mapping.
  - [ ] Add and qualify the separate WASM/interpreter debugger boundary;
        do not infer those capabilities from the native compiler implementation.

### Priority 14: Deferred ACK C89 Profile & Next-Wave Corpus Compatibility
- **Merged continuation error-line correction in #65**: independent review
  of #64 preserved a numbered expression split after `DIV`, including a blank
  physical record. Both pinned interpreters report `ERR=18, ERL=70`; both
  original compiler profiles report `ERR=18, ERL=20`, with debugging disabled
  or enabled. The exact source remains unchanged in the regression suite.
  The candidate synchronizes BASIC error records with the existing physical
  evaluation cursor, including lookahead, early argument failures, conversion,
  array operations and caller/callee transitions. DATA failures retain their
  DATA record; successful reads restore both cursor coordinates. Debugger
  hooks, ordinary runtime code, source preparation and compact C89 remain
  unchanged. Nontrapping continuation programs retain byte-identical C.
  The complete current-head/current-main gate passed before the #65 merge
  recorded in Current Status.
- **Merged error-identity correction in #66**: all nine original full probes
  are preserved byte-for-byte. Negative `SQR` now reports 21 / `Negative root`;
  negative array bounds report 10 / `Bad DIM statement`; excess initializers
  report 16 / `Syntax error`; invalid DIM axes report 15 / `Bad subscript`;
  numeric DATA such as `SQR(-1)` resolves an un-tokenized, never-created array
  name and reports 26 / `No such variable`. The existing cursor-only regressions
  remain alongside the full anchors. The lookup correction distinguishes
  unknown reads from present null bindings, including LOCAL restoration,
  formals, PRIVATE, RETURN and failed destinations/DIM. It preserves early
  failure before index effects and later successful READ cursor restoration.
  The candidate also releases rejected owned SQR arguments and retained
  array-expression destinations on capacity errors; independent allocation
  counts remain stable between one and 25 caught failures. All 63 fixed
  programs execute in both profiles in the portable suite, explicitly selected
  by both Windows compiler jobs. Native/WASM reference comparisons and separate
  sanitizer/ownership tests retain their existing gates. Baselines and later
  evidence are kept on `evidence/error-identity-parity-20261202`; source
  branches are checkpoints within #66, not additional integration candidates.
- **December 3 array/DATA continuation**: starting from qualified main `327213a`,
  `work/array-error-parity-20261203` composes the runtime and DATA checkpoint
  branches. String DIM bounds/query axes and ordinary/member-array subscripts
  now raise error 6 and release rejected strings; incompatible re-DIM raises
  error 10 without replacing the live shape or values. Too few/many element
  subscripts preserve their exact separator errors and evaluation order.
  Unknown arrays in SWAP, DIM queries, reductions and whole-array operands
  preserve their context-dependent error identities, name existence and early
  failure before index/axis effects. A continued undefined write advances to
  its first subscript token before error 14 without evaluating that expression.
  Failed whole-array operands release the staging buffer, staged strings and
  retained destination without committing a partial result.
  Numeric DATA defers malformed-primary/grouping failures until READ reaches
  them, preserving earlier variable/arithmetic/type failures. DATA-owned
  operands join the existing pending cleanup only when required, including
  composition with staged structure-array calls. The original failing sources
  remain byte-identical; 140 new fixed programs accompany native/WASM reference,
  portable native/Windows and sanitizer/ownership checks. The new composed
  candidate requires its own complete current-head/current-main hosted gate;
  #66's successes are its baseline, not its qualification.
- **Preserved residuals outside this continuation**: present-null whole-array
  SWAP remains rejected where the references can exchange the bindings;
  left-null dot operands still report 14 instead of 16. Some right-null-dot
  programs fault in the native reference and report 6 in WASM; they remain
  evidence, not successful parity anchors. Numeric DATA containing a bare
  decimal point, incomplete exponent suffixes (`1E`, `1E+`) or an unclosed
  array operand retains older parsing/first-error differences. Empty whole-array
  DATA and continued SWAP retain their explicit compile refusals. Original
  sources and unchanged-baseline comparisons remain in independent review.
  A failing later argument in a scalar-structure call such as
  `PROCtake(s{},FNread)` can still retain saved formals: independent allocation
  probes reproduce the same growth on `327213a` and this continuation. It does
  not select the separately qualified whole-structure-array staging path.
  No complete array/DATA error parity claim is made. The observed unstable
  reference string state after initializer overflow must not become a fixed
  garbage-byte anchor.
- **Windows qualification repair in #63**: the preceding #60 Windows x64 run
  recorded eight real access violations in caught file-error fixtures. Native
  MinGW x64 trapping programs now select the supported plain-C jump mode before
  headers, retaining CrispBASIC's explicit scope/ownership cleanup. New native
  execution regressions cover both numeric profiles at `-O0`, `-O1` and `-O2`
  and are required in both Windows compiler jobs. The existing failing anchors
  are unchanged. The isolated jump-mode change leaves nontrapping and non-native
  C byte-identical; the separate error-scope correction below changes the shared
  C99 runtime. The upstream MinGW saved-frame regression remains the recorded
  diagnosis lead; the current #63 Windows jobs now pass with this repair.
- **Error-scope compatibility correction in #63**: discarded LOCAL and parameter
  snapshots release saved ownership while retaining the current values, and
  discarded PRIVATE control records keep their declaration active. The original
  nested string/array program remains unchanged and is anchored by both
  interpreters. Same-frame, caller, formal, PRIVATE, rethrow and ordinary-return
  cases distinguish the error checkpoint from normal scope restoration.
  Invalid `RESTORE ERROR` is checked before modifying the handler chain, with
  each interpreter profile's error behavior and the exact discarded-checkpoint
  regression preserved.
- **Candidate correction: repeated structure `DIM`**: a separate reduced program
  with `PRIVATE a{}`, repeated `DIM a{text$}` and `a.text$+="x"` prints `x`,
  then `xx` in both interpreters; the former compiler printed `x`, then `x`.
  The candidate now preserves existing contents and aliases on compatible
  repeated declarations. Changed fields, ranks, bounds and incompatible
  prototype identities raise error 10 without replacing the live object.
  Construction temporaries join the existing pending-ownership cleanup before
  member expressions run. Native/WASM differential suites, all 34 target
  boundaries and independent ASan/UBSan allocation checks cover the repair. The exact
  [four-route counterexample](https://github.com/CrispStrobe/crispbasic/blob/452674c309abf0adca61b3596e07d6e3e4b7812a/validation/debug-release-followthrough-20261202/private-struct-repeat-dim.json)
  is retained. The error-scope structure fixture dimensions once to isolate
  scope behavior from this separate construction defect.
- **Structure layout call boundary**: independent review found a preexisting
  mismatch when a user-defined FN runs during member-layout construction,
  including member-array bounds and nested prototype-array indexes. Even a
  constant-returning FN can corrupt the pinned interpreter's metadata; other
  preserved probes fault in both references. The candidate refuses these calls
  with a source-mapped diagnostic. Ordinary bounds and builtins remain supported,
  as do qualified FN calls in outer structure-array dimensions and root
  prototype selection. Original unsafe programs remain in refusal tests and
  oracle evidence; no interpreter crash is treated as a successful comparison.
- **Candidate correction: duplicate PRIVATE string entry binding**: a declaration
  such as `PRIVATE s$,s$` with a nonempty caller binding can raise `Incorrect
  arguments` (31) in both references before the body, while pre-correction
  compiled profiles continue. Empty/undefined caller strings are
  accepted, so simply rejecting duplicate names would break valid behavior.
  The candidate stages caller strings in reverse declaration order before
  installing cached values, preserving partial state and active-site behavior
  when entry fails. Native and WASM PRIVATE suites each pass 51 comparisons;
  30 core checks preserve ASan/UBSan and constant live-allocation counts.
  Independent review adds 30 executions across both references and both
  compiled profiles, with and without address/UB sanitizers. The
  [six-route baseline](https://github.com/CrispStrobe/crispbasic/blob/754c38edf618bb18e51674ab2edde5167883368d/validation/debug-release-followthrough-20261202/duplicate-private-baseline.json)
  contains no error handler and proves this is an existing entry-binding issue.
  Both that source and the original caught-error observation remain verbatim
  in the regressions; neither is replaced with a reduced passing fixture.
- **Scope**:
  1. If an ACK C89 compiler target profile is adopted downstream, qualify an
     explicit C89/ACK profile in `src/compiler/` without weakening existing C99
     or compact C89 guarantees (`ACK-INTEGRATION.md`).
  2. Expand pure-language corpus acceptance where BBCSDL semantics are exact
     and portable (for example, safe continued-line `ON` / `IF` subsets or
     additional portable builtins identified by the external corpus census).
- **Initial implementation**: #59 and its #60 reconciliation cover bare `IF`
  evaluation and the native C99 wall-clock string. Shared native/WASM condition
  fixtures and independently anchored native clock tests accompany the exact
  target boundary. The portable fixed-anchor tests are selected explicitly in
  both Windows compiler jobs as well as `test:compiler`. Trapped errors after
  successful function returns restore the caller's BASIC record; failures
  inside the function retain the callee's record. The ACK C89 profile and
  downstream corpus pin remain separate.
- **DoD**:
  - [ ] Each added construct passes native + WASM differential parity suites
        and ASan/UBSan leak checks with zero regressions on existing refusal
        boundaries.
  - [ ] External corpus qualification lock refreshed cleanly with zero
        regressions across all existing anchors and all 34 target routes.
