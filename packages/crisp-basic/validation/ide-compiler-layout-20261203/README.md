# Independent IDE compiler continuation — 3 December 2026

## Result and current boundary

[PR #80](https://github.com/CrispStrobe/crispbasic/pull/80) adds independent
numeric/digit-leading structure member value semantics. The original
`DIM pal{0%(15)}` declaration now emits independent C99 and its reduced value
program executes with the fixed native and WASM reference output. No interpreter
tokenizer, parser, evaluator or detokenizer was imported into the compiler.

Whole-IDE compilation remains unsupported. The
[candidate audit](ide-audit-candidate.json) verifies both unchanged locked blobs
and all 36 catalog targets plus native binary64: **74 attempts, 74 explicit
refusals, zero emitted C**. All 16 audit/compiler source fingerprints matched
before and after the audit.

| Original IDE | Baseline first refusal | Candidate first refusal |
| --- | --- | --- |
| SDLIDE | Numeric-member lexer, physical 4882:52 | Continued IF, physical 1866:67 |
| TouchIDE | Continued ON CLOSE, physical 397:64 | Continued ON, physical 397:64 |

The scanner checks the whole file before statement parsing. The earlier
physical location exposed by this change is expected; it does not mean that
preceding SYS, memory or host-service operations now compile. The
[seven compiler milestones](../../docs/ide-compiler-roadmap.md) define those
remaining acceptance boundaries separately from interpreter-backed packaging.

## Intake and baseline

Base: `7d4e5a5e2db456eb9a9e294c439541b0afc4c173`, tree
`8cd671dbfaceea604693a071b2de7c431dd8702b` (the actual #79 merge).
GitHub returned zero open PRs and 164 branch heads. Local ancestry analysis
classified 128 heads as ancestors of main, and 36 outside main: 34 evidence,
qualification or validation heads plus historical
`diagnostic/crisp-win-record` at `f1a0ca7411bdfe7e2e6e1a3a6fb0835a94c66668`
and superseded `fix/matrix-dot-dest-shapes-20261202` at
`7f17d77ed3ca408f5659eaaa794edfdb292cbe47`. Existing structure/continuation
implementation is already included; no component was merged again.

The baseline `scripts/audit-ide.mjs` executed against the pinned BBCSDL tree,
verifying both original blobs. Its summary remains 74 attempts, 74 refusals,
zero C outputs across 36 targets plus native binary64. SDLIDE first reports
physical 4882:52, the percent sign in `DIM pal{0%(15)}`; TouchIDE first reports
397:64, its continued `ON CLOSE` handler. The full baseline is already retained
in [the prior merged audit](../ide-packaging-20261203/validation/ide-audit-current-main.json).
These first diagnostics arise from the scanner pass. They are not a complete
inventory or the first source-order execution dependency.

## Independently observed numeric member behavior

The pinned native BBCSDL oracle completed the following original reduced source:

```basic
DIM pal{0%(15)}
pal.0%(5)=17
PRINT ;pal.0%(0);":";pal.0%(5);":";pal.0%(15)
```

Exact output: `0:17:0\r\n`, successful completion. Thus these are addressable
members, not inherently anonymous raw padding. Additional completed probes
cover distinct `0%`/`00%`/`01%`/`1%` spellings, digit-leading text/string
names, nested numeric members, copies, prototypes and scope. Fixed regression
fixtures will preserve their complete sources and output anchors.

Initial reference: BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, native runtime
receipt SHA-256 `06af268aa11db7ddaabbee9b0b13d29204c2e2c1c303ef47f79c0c90dc6f4394`.
The existing interpreter is only a behavioral oracle; compiler implementation
remains original BSD-3-Clause and imports no interpreter tokenizer/evaluator.

## Implementation and retained counterexamples

The member lexer preserves original spellings (`0%`, `00%`, `1E2`, `1e2`)
and follows the existing keyword boundaries. Member array dimensions and
subscripts still parse ordinary decimal/exponent expressions. Numeric members
compose with strings, arrays, nested structures, copies, prototypes, parameters
and dimensioned scopes. This is a managed value model, not a contiguous byte
layout or pointer ABI. Binary64 explicitly refuses newly admitted numeric
`%%` members; all 15 compact profiles retain their structure refusal.

Independent review retained and corrected these concrete failures:

| Original failure | Repair or explicit boundary |
| --- | --- |
| Missing member returned 255; wrong member category returned a different error | Match both name and scalar/array/substructure kind; preserve error 26, ERL and REPORT$ |
| Scalar and array/nested members sharing a name selected the wrong category | Resolve the requested member category, in either declaration order |
| `x%.5` and typed-member equivalents became structure accesses | Preserve the scalar/member value followed by a decimal literal |
| Whitespace admitted native-invalid numeric declarations or mixed member paths | Validate adjacent declaration prefixes and complete numeric reference paths |
| A scalar type suffix was traversed as a nested structure | Explicit source-mapped syntax refusal; scalar decimal forms still work |
| Numeric DATA expressions such as `a.0%` silently used scalar lookup | Explicit `forbidden-feature` refusal for numeric READ programs; string-only literal DATA still works |
| Null structure actual returned 255 | Preserve ordinary missing-variable error 26 before entering the callee |
| Active undimensioned LOCAL had a native crash and different WASM error | Track LOCAL-null state and terminate with `unsupported-structure-binding` before use |
| A helper's LOCAL allocation remained falsely usable after return | Capture the active null binding in the allocating frame; restore it on return |

The LOCAL-null refusal is deliberately not claimed as reference parity.
PRIVATE-null and restored ordinary null bindings retain stable error 26.
Direct use of LOCAL-null as a DIM prototype retains stable Bad DIM (10);
traversing a nested member of that prototype still refuses. Scope capture,
normal return, parameter restoration, PRIVATE restoration and error unwind
preserve the complete pointer/state pair and ownership.

Numeric DATA refusal is conservative at source scope: if a program contains a
numeric READ, an unquoted structure-looking DATA field is refused even when a
string READ would consume that particular field. Quote those literal strings.
The original unquoted source and both reference outputs remain retained.

Evidence is preserved without replacing failed witnesses:

- [Initial core failure](before/numeric-core.tap) and
  [initial parity failure](before/numeric-parity.tap).
- [Typed-value decimal regression](review/crispbasic-ide-review-dot-regression.json),
  [DATA mismatch](review/crispbasic-ide-review-data.json),
  [path adjacency](review/crispbasic-ide-review-path-adjacency.json), and
  [declaration prefixes](review/crispbasic-ide-review-declaration-prefixes.json).
- [Missing/shape lookup originals](lookup-review/results.json),
  [same-name shape originals](lookup-review/shape-results.json), and
  [oracle/build provenance](lookup-review/provenance.json).
- [Null-binding distinctions](review/crispbasic-ide-review-null-bindings.json),
  [original argument/lifetime integration failures](review/crispbasic-ide-review-binding-integration.json),
  and [final independent binding review](review/crispbasic-ide-review-binding-final.json).

The fixtures live in the normal core and native/WASM parity suites. The
actual compiled-WASM builder and browser checker additionally require the
palette and nested numeric/string sources on both application targets, plus
the missing-member source in error-trapping mode. C generation and binary64
host execution of these sources are not substituted for actual WASM execution.

## Environment recovery and qualification

The local executor became unavailable after the initial baseline/oracle work.
The original complete temporary probe files from that phase were lost on
recovery. Checkpoints `d025216` and `d67e44c` preserved the recoverable evidence
and initial implementation through GitHub. Later independent probes, original
failures and repairs are retained in checkpoint `f554a4e` and the files above.
The later records do not pretend to recover the lost complete initial log.

A fresh native reference was rebuilt from the unchanged pin; its SHA-256 is
`42edf3198490574ae14604ae511397f869cf48fb003249175398588b8807a4c7`.
The reused WASM reference's ten local inputs were checked against the current
source: module SHA-256
`66bc29cf09a830d0b2731243d3345c4ee10a4030a6c0167ae0581b27cace5f92`, binary SHA-256
`0a6a56cde38da0287d677aaa2f0beddc7c6cd938a5a56b34683b88f6e7e81031`.
The historical reused native probe receipt remains in its own provenance file.

The first simultaneous local full-suite attempt killed some workers and was
not qualification. Its [status record](before/concurrent-suite-status.json)
and raw logs remain under `before/`. Reruns limit file workers to two. A first
source rerun put temporary test fixtures inside the repository, invalidating
the test that deliberately checks an outside-repository directory; that
[failure](before/source-bounded-inrepo-tmp.tap) is retained. Moving only the
temporary test directory outside the repository restores the original test's
precondition. No test expectation was weakened.

Initial audit subprocesses were killed before producing JSON. Running the
unmodified audit in one process with a 64 MiB V8 heap completed successfully;
the source hashes and exact originals were checked before and after.

Local execution and the trusted hosted gate are recorded separately. The
source suite passes 465 tests with one macOS-only skip; workflow policy passes
114 tests. The corpus audit passes 97 programs with zero failures (340
emissions, 48 expected refusals, 156 interpreter executions, 170 compiled
executions and 154 exact comparisons). Its 38 unavailable native pin references
remain explicit. Native parity passes 1,525 checks and WASM-reference parity
passes 1,415 checks; late binding fixtures receive their own focused checks.
The late fixtures pass 22 focused native/WASM parity checks. The binding core
passes 34 executions: 20 successful executions and 14 expected terminal
refusals; eight positive executions use ASan/UBSan with leak checking disabled.
Those eight executions do not establish leak qualification.

| Local gate | Result | Receipt |
| --- | --- | --- |
| Source suite | 465 pass, one platform skip | [TAP](qualification/source-bounded.tap) |
| Workflow policy | 114 pass | [TAP](qualification/workflow-tests.tap) |
| Compiler suite | 2,282 pass, 39 skip, one retained failure | [TAP](qualification/compiler-bounded.tap) |
| Native reference parity | 1,525 pass | [TAP](qualification/native-parity-bounded.tap) |
| WASM-reference parity | 1,415 pass | [TAP](qualification/wasm-parity-bounded.tap) |
| Late binding/argument parity | 20 plus two pass | [20 checks](qualification/binding-parity-final.tap), [two unwind checks](qualification/binding-unwind-parity-final.tap) |
| Binding lifetime/refusal core | 34 pass | [TAP](qualification/binding-core-final.tap), [provenance](qualification/binding-verification.json) |
| Corpus audit | 97 programs, zero failures | [JSON](qualification/corpus-audit.json) |

The compiler failure is the unchanged debugger test: LeakSanitizer reports
that it cannot operate under ptrace. The same test and original compiler source
from base `7d4e5a5` reproduce that failure in this executor; the
[base replay](qualification/base-debug-sanitizer.tap) remains beside the
candidate log. The test was not changed or bypassed. Local platform/toolchain
skips also remain explicit in the full log.

The compiler source is frozen at `f554a4e`; late binding fixture additions are
identified by the [final source manifest](qualification/candidate-source-inputs.json)
and their focused receipts. The final package scripts select all of them for
the hosted head. No pinned local Emscripten/WASI installation survived recovery,
so actual generated WASM/browser execution remains a required hosted result.

No provider pins, native runtime, resource package or release was changed.
Raw addresses/layout, SYS/native ABI, dynamic library/program operations and
asynchronous events remain outside the compiler contract. The seven desktop
SDL runtime routes and their packaging evidence retain their separate scope.

The trusted policy remains `.github/scripts/auto-merge.mjs`, blob
`27236640b62acc76441520f783006794b71037f9` from the base. Code changes require
all selected current-head/current-main jobs and immutable checkout identities.
`ci:compiler` plus `ci:compact` selects 27 jobs. A skipped draft workflow does
not count as qualification. No merge, release or downstream repin is authorized
by baseline, partial local evidence, or a previous head's successful jobs.
