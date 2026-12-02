# Continued structure-delimiter qualification

This record qualifies the repair of PR #46 from base
[`90cf1b85777102cfa0ede8bfe3cb923380ff7266`](https://github.com/CrispStrobe/crispbasic/commit/90cf1b85777102cfa0ede8bfe3cb923380ff7266)
to published implementation
[`3250459df6e2547807e611268db1b53a386a5d49`](https://github.com/CrispStrobe/crispbasic/commit/3250459df6e2547807e611268db1b53a386a5d49).
The implementation has tree `81d7f51208b612dd8347476180680bc353cdae8c`,
identical to locally tested commit `3521787bf79a29431b3291cdca85966742ade7ef`.
The retained log matches this complete source/test tree; the evidence files
do not change implementation or tests.

## Observed defect and repair

The original continuation parser accepted a structure name whose opening
brace was separated onto the next physical line:

```basic
DIM a\
\{x%}
a.x%=7
PRINT a.x%
END
```

Both pinned native and WASM BBCSDL references report syntax error 16 at the
continuation line. The original compiled program incorrectly completed and
printed `7`.

The existing continuation boundary check for a name followed by `(` now also
checks `{`. Top-level structures, nested structures, structure arrays and
prototype DIM targets fail with `unsupported-continuation` at the join
marker when their opening brace is separated. A legal continuation immediately
after the opening brace remains accepted. Refusal tests preserve filename,
physical line, BASIC line and column mapping, including numbered references
whose error is attributed to BASIC line 90.

Minimal fixtures and exact reference checks are retained in
[`compiler-continuation-cases.mjs`](../../tests/compiler-continuation-cases.mjs)
and [`compiler-continuation-core.test.mjs`](../../tests/compiler-continuation-core.test.mjs).

## Executed local checks

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Continuations: core, native reference and WASM reference | 95 | 0 | 0 |

The suite includes refusal checks on all 34 declared compiler targets and
adjacent accepted/refused continuation cases. Generated C was executed on
Linux x64 with GCC `14.2.0`; the test driver was Node `v24.22.3`.

Reproduce with the pinned references at the normal build locations:

```sh
export CRISP_BASIC_TEST_NATIVE_EXECUTABLE="$PWD/.build/crispbasic-native"
node --test tests/compiler-continuation-core.test.mjs tests/compiler-continuation.test.mjs tests/compiler-continuation-wasm.test.mjs
```

## Reference identities and limits

Existing native and WASM interpreters at locked BBCSDL commit
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` were reused. Actual executable,
module and WASM hashes were rechecked against their build receipts. The WASM
files were previously restored from artifact `15532201372` of
[qualification run 46718354272](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354272).
This repair did not rebuild the references or download that archive. All ten
recorded local WASM source-input hashes match the qualified tree after
LF-to-CRLF conversion; normalization is recorded separately from byte identity.

`qualification.json` records the command, results and exact revisions;
`source-fingerprints.json` identifies source/test bytes;
`runtime-references.json` records runtime hashes, receipt identities and
per-file normalization. `continuation.log` retains the complete test output,
and `SHA256SUMS` covers every evidence file.

This record qualifies the specific delimiter boundary and its adjacent
regressions. Target-wide refusal checks do not qualify execution on every
architecture. Hosted validation must qualify the final PR head; no hosted
pass or wider language-subset expansion is claimed.
