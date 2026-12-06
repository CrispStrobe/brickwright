# Independent offline compiler review

## Scope and immutable inputs

This review ran after the executor became unavailable. It loaded exact UTF-8
modules through the GitHub connector into a fresh `functions.exec` V8 isolate.
The preserved loader changes only ESM import/export declarations to inject
their dependencies. The repository source files were not edited by this review.
Git blob identities and independently computed SHA-256 values are retained in
[source-identities.json](source-identities.json).

The source under review is `786ecdd64e207fcca05934bddecafc683cbf6c73`, with
fixtures at `b68396a880741700b1f520ed9d7b8f9ce564d837` (fixture blob
`a58e5c73e4ea985b419a3722495abcfadf64952b`). The source/test composition
`a073c9f0cafae292c4497e043d8f0426262aa6c3` preserves those inputs. Its core
test blob `ada238eea0f7ce30726012b2e08587f11a6b6677` supplies the exact
synchronous callbacks. Baseline compiler source is PR #80 head
`55b6397a76f99a0d06bb41e69746262f73d4a99c`.

**This is parsing, source-map, C-emission, refusal and generated-text evidence
only. No generated C was compiled or executed here. No actual generated-WASM,
browser, sanitizer or hosted integration result is claimed.** Fixture output
strings remain prior independent interpreter observations, not outputs observed
by this V8 review. The later jump guard still needs actual execution qualification.

## Results

| Check | Observed result |
| --- | --- |
| 38 positive fixtures × 37 routes | 1,091 C emissions, 315 expected compact refusals, zero unexpected exceptions |
| Same 38 fixtures on baseline native compiler | 38 `unsupported-continuation` refusals |
| 4 physical-record boundary fixtures × 37 routes | 148 exact `unsupported-continuation` refusals |
| 5 literal jump forms × 2 continued-header records × 37 routes | 370 `unsupported-jump` refusals at the original jump record |
| First-header/body jump controls × 37 routes | 148 C emissions |
| 5 dynamic jump forms × 22 C99 routes | 110 C emissions with both required terminal guards, valid ordinary labels, and correctly escaped C newline |
| 14 corrected malformed forms × 37 routes | 518 expected continuation refusals with filenames and physical locations preserved |
| 10 ordinary baseline/candidate programs × 37 routes | 370 byte-identical emitted-C or refusal outcomes |
| Exact synchronous core callbacks | 27 passed; 105 async execution callbacks explicitly not executed |
| Unchanged IDE source audit | 74 attempts, 74 explicit refusals, zero emitted C |

The compact matrix consists of 17 admitted integer fixtures over 15 compact
targets. All 38 fixtures emit C over the 21 catalog C99 targets plus native
`binary64`. The five jump forms are GOTO, GOSUB, ON GOTO, ON GOSUB and targeted
RETURN. The guarded header IDs include a marker-only intermediate record.
Dynamic cases have explicit `exit(1)` diagnostics rather than a catchable
fabricated missing-line error. The generated-text checks verify both guard IDs
and the literal escaped newline; they do not prove executable behavior.

The core callback adapter supplies strict equality, exact source-map comparison
and refusal predicates; all execution helpers throw if called. It performs
475 equality, one source-map and 879 refusal assertions. `process.platform`
is set to `linux` only to register both rich profiles; that is not an OS
execution claim. Every async callback is listed as unexecuted in
[core-pure-callbacks.json](core-pure-callbacks.json), not converted to a pass.
Counts overlap and must not be added.

An initial unpaired-line probe began its second unnumbered physical record
with `0 THEN`. Source preparation correctly interpreted that prefix as an
invalid BASIC line number and refused before continuation parsing. The
original 37 outcomes are retained separately; the corrected variable-leading
probe then exercises the intended continuation boundary. This was an input
design correction, not a compiler fix.

## Unchanged IDE audit and next boundary

[ide-audit-offline.json](ide-audit-offline.json) retains the ordinary audit's
program, preparation, route and summary fields, with explicit offline transport
provenance and source identities. It is not a claim that the filesystem/Node
`scripts/audit-ide.mjs` command executed after the outage.

Both tokenized originals were fetched from BBCSDL commit
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. Independently computed lengths and
SHA-256 values exactly match the lock: SDLIDE 137,727 bytes and
`9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc`;
TouchIDE 62,738 bytes and
`f9b65fb3e93d5fb468de7a7ac5d872de9a1d39ffbce1dbdfd3fba1f74c065fa3`.
The bufferless SHA-256 helper passed three fixed known-answer inputs before
the locked-original check. External detokenization remains outside the compiler.
Both originals pass source preparation with unchanged numbered-source hashes.

SDLIDE moves from physical/BASIC **1866:67** to **1880:67**. The first is now
an admitted continued block-IF condition. The next is a continued inline IF:
its final physical record follows `FNsearch(...)` with an inline update and
does not end with THEN. TouchIDE remains at continued ON **397:64**. Whole-IDE
independent compilation remains unsupported. A future inline-IF slice needs
its own physical-line skipping and ELSE semantics; this review does not broaden
the current implementation.

## Replay materials

`compiler-module-loader.mjs` accepts a mapping from repository paths to
`{content, sha}` records and returns compiler, catalog, source and external
detokenizer exports. The full module path inventory is in
`source-identities.json`; fixture/core-test entries are inputs to their own
review adapters, not dependencies of the compiler. `byte-helpers.mjs` contains
the exact base64 and SHA-256 helpers used in this audit.

`fixture-emission.json` retains each target/profile outcome, source map and
computed generated-C hash. `jump-and-malformed-review.json` retains original
probe sources, exact diagnostics and dynamic guard text. `unchanged-controls.json`
retains all control sources and both outcome hashes. The standard committed
Node regression suites remain the execution route once an executor is available;
these offline receipts do not substitute for any hosted requirement.
