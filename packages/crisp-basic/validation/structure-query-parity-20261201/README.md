# Structure-array DIM query repair qualification

This record qualifies the repair of PR #42 from base
[`f0754af21cfffb276ce8c04f9d9efca3629ec463`](https://github.com/CrispStrobe/crispbasic/commit/f0754af21cfffb276ce8c04f9d9efca3629ec463)
to published implementation
[`7f917a0ba90a70523bd09ccf979bcce1d80a161e`](https://github.com/CrispStrobe/crispbasic/commit/7f917a0ba90a70523bd09ccf979bcce1d80a161e).
The implementation has tree `795eecf2ba874964719fd38a5d379a8fc2548cd1`,
identical to locally tested commit `fdd1aba7a1171eac3397742bc50a0c44432510fd`.

The evidence commit also corrects one sanitizer test display title from
“verifies zero leaks” to “checks memory access.” The retained focused log was
refreshed with that title; its implementation, fixture and assertion bodies
are unchanged. Both versions of that test file are fingerprinted.

## Observed defects and repair

- A separated comma in `PRINT DIM a{()} ,1` was incorrectly consumed as the
  query axis. With `DIM a{(3) x%}`, BBCSDL prints the rank `1` and the separate
  value `1`; the original compiler printed the bound `3`. Axis commas now
  require the same adjacency as ordinary array queries. The parenthesized
  separated-comma form retains a mapped syntax refusal.
- Missing structure-array operands must fail before axis-function effects.
  The repair preserves `ERR=26` for a name never created and `ERR=14` for a
  declared null binding, including LOCAL/formal exits and failed DIM. Invalid
  numeric axes report `ERR=15`; string axes report `ERR=6`. Caller `ERL` is
  restored after an axis function, and `REPORT$` comparisons remain exact.
- A retained query array could survive error unwinding. Query evaluation now
  snapshots only rank and bounds before evaluating the axis, preserving the
  original shape across LOCAL rebinding without retaining heap ownership.
- The initial repair used a variable-length C array, which made accepted
  GOTO/GOSUB and ON ERROR jumps fail C99 compilation. The final implementation
  uses a fixed-size automatic bounds buffer sized from the program's maximum
  declared structure-array rank. Tests cover forward/backward/computed jumps,
  entry into IF/WHILE bodies and error-handler recovery.

Minimal reproductions, expected outputs and refusal locations are retained in
[`compiler-struct-cases.mjs`](../../tests/compiler-struct-cases.mjs).

## Executed local checks

| Suite | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Structures: core, native reference and WASM reference | 75 | 0 | 0 |
| Adjacent ordinary array queries and ON ERROR | 124 | 0 | 0 |

Both suites qualify the final compiler/runtime implementation. The adjacent
suite was repeated on that implementation after the fixed-rank/binding repair;
this record supersedes its earlier intermediate-checkpoint result. Tests
include all 21 C99 target emissions and 13 compact-target refusals, exact
reference output/error comparisons, and generated C execution on Linux x64.
Emitting for a target does not qualify execution on its architecture.

Reproduce with Node `v24.22.3`, GCC `14.2.0`, and the pinned references available
at the normal build locations:

```sh
export CRISP_BASIC_TEST_NATIVE_EXECUTABLE="$PWD/.build/crispbasic-native"
node --test tests/compiler-struct-core.test.mjs tests/compiler-struct.test.mjs tests/compiler-struct-wasm.test.mjs
node --test tests/compiler-array-query-core.test.mjs tests/compiler-array-query.test.mjs tests/compiler-array-query-wasm.test.mjs tests/compiler-on-error-core.test.mjs tests/compiler-on-error.test.mjs tests/compiler-on-error-wasm.test.mjs
```

## Reference identities and limits

The native and WASM interpreters were reused from existing builds at locked
BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. Their actual executable,
module and WASM hashes were rechecked against build receipts. The WASM files
were previously restored from artifact `15532201372` of
[qualification run 46718354272](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354272).
This repair did not rebuild the interpreters or download that archive. All
ten recorded local WASM source inputs match this implementation after explicit
LF-to-CRLF conversion; the record distinguishes normalization from byte identity.

LeakSanitizer could not run in this executor: its trial reported that it does
not work under ptrace. Passing ASan/UBSan runs use `detect_leaks=0` and check
memory access and undefined behavior. A separate malloc/realloc/free counter
checks that live allocations remain equal after 1 and 25 caught query errors
in both `native-bbcsdl` and `binary64`. This supports the tested error-path
ownership bound; it is not a LeakSanitizer pass or a general zero-leak proof.

`qualification.json` records commands, counts and exact revisions;
`source-fingerprints.json` identifies source/test bytes;
`runtime-references.json` records runtime hashes, receipt identities and
per-file normalization. Complete logs are `focused.log` and `adjacent.log`.
`SHA256SUMS` covers every evidence file. Hosted validation must qualify the
final PR head; these local results make no hosted or additional-platform claim.
