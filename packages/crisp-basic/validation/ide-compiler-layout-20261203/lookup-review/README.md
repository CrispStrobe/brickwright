# Independent numeric-member review

This review uses unchanged original reduced BASIC programs with the pinned
native and WASM BBCSDL references. The initial candidate was PR #80 head
`d67e44c20acefe207f63968ec18d8a3ff2ef38f4`.

## Error identity and member lookup shape

`probe.mjs` ran 32 programs through both references and attempted both generated
C99 numeric profiles: 64 reference runs, 62 generated executions, and two
explicit compiler syntax refusals. `results.json` and `run.log` preserve the
original sources and before-repair results. `provenance.json` records both
reference artifacts and verifies the compiler input hashes against the exact
candidate commit.

Missing numeric and ordinary named members must report `26:90:No such variable`
with CRLF. Reads, writes, READ destinations, nested lookup, missing arrays and
missing whole structures all exposed candidate error-code/message mismatches.
An absent field must fail before an array-index function's side effects.

`shapes.mjs` ran 14 more programs on both references. Scalars, arrays and nested
structures with the same base name are distinct members, in either declaration
order. Numeric and ordinary named variants agree. Successful anchors include
`5:0:9`, `5:9`, and `v::w`, each ending CRLF. Lookup must select both name and
member kind; changing only the discriminator's failure text is insufficient.

## Adjacency

`dots.mjs` ran 13 programs on both references. Physical adjacency matters:
`a=2:PRINT ;a .5` and parenthesized `(a).5` print `20.5` plus CRLF, whereas
`a.5` denotes member lookup. Adjacent `a{}.0%` and `a.0{}.1%` work. A spaced
`a{} .0%` follows the reference's raw-address expression path and fails with
error 28; its printed address is host-dependent and is not an output anchor.
Bare `FNv.5` and `FNv().5` report reference errors 29 and 16 in the retained
sources; excluding FN tokens from numeric member handling does not establish
these separate function-name syntax contracts.

## Retained reference split

The two `missing-*-after-local` cases declare `LOCAL a{}` and access a member
without dimensioning the structure. Native BBCSDL terminates with SIGSEGV;
WASM BBCSDL reports error 56, `Bad use of structure`. These are retained
failures, not passing parity examples. An ordinary null pointer cannot express
the distinction between an absent global structure and an undimensioned local
binding. This work does not claim that reference split is qualified.

## Candidate replay

`replay.mjs` reuses the saved reference results without changing the BASIC
sources. It builds and executes both generated profiles for the error cases,
shape cases and six successful adjacency cases. `replay-results.json` records
the actual source-input hashes at its start and each emitted C digest. Its
summary remains separate from the original observations and preserves explicit
refusals and the local-binding residual instead of counting them as passes.

This replay completed 104 profile attempts over 52 sources: 102 C programs
executed, 96 matching their saved references, two numeric typed-nesting syntax
refusals and six retained mismatches. Four mismatches are the two local-binding
sources in both profiles. Two are the existing named typed-nesting expression
`PRINT a.x%.x%`: the references print two zero values before error 26, whereas
the candidate reports error 26 without those values. The equivalent numeric
member source is explicitly refused. A subsequent parser correction and replay
must be recorded separately from these immutable results.

These are Linux native generated-C executions. They do not qualify Windows,
macOS, a real browser, an MCU, raw memory layout, SYS/ABI calls or either full IDE.
