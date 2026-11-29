# BBCSDL compatibility audit and complete branch reconciliation

The recent changes contained real syntax-handling and execution regressions.
This audit corrects the qualified cases, adds durable differential gates, and
preserves every one of the 14 initial remote branch tips in Git ancestry.
The independent C99 compiler remains a documented subset of BBCSDL.

## Final composed local qualification

Frozen source: `42202fa97be0f92b5f3bfb6d837b954c9fed9cdc`, tree
`02324c76a1ad4aa1b050e9c56d31903ca4fb534b`.

`TMPDIR=<writable-directory> npm run test:all` completed **904/904** tests,
with zero failures, skips, cancellations or todos, and then completed the
whole-repository corpus audit with zero unexpected outcomes.

| Suite | Passed |
| --- | ---: |
| Source/API, corpus gate and SDL packaging | 179 |
| Native interpreter, CLI, bundles and parser | 81 |
| WASM interpreter, restricted host and parser | 198 |
| Shared native/WASM runtime parity | 11 |
| Compiler, CLI, target, decimal and refusal tests | 57 |
| Native compiler differential/regression | 210 |
| Binary64 compiler versus actual WASM | 168 |
| **Total** | **904** |

The separate CPU-launcher process tests passed **4/4** with real host GCC.
They test the launcher contract; actual ARM instruction execution is required
by the hosted ARM jobs. The five-fixture MCU assertion replay also preserved
all **18/18** original expectations, including its negative controls; replay
is distinct from a new simulator execution.

`final-local-results.json` binds the source commit/tree, all non-documentation
source inputs, runtime binary hashes, tool versions and the full test log.
`final-repository-corpus.json` preserves every individual route/result.
The final hosted checks and merge state are recorded in
[PR #4](https://github.com/CrispStrobe/crispbasic/pull/4).

## Entire repository corpus

Every tracked BASIC file is discovered automatically: **22 shipped programs**,
plus **50 named shared compiler/interpreter/formatting fixtures**. Across four
compiler profiles, the 72 programs produce **280 C translations** and
**8 explicitly reviewed refusals**. There are **130 actual interpreter runs**,
**140 compiled host executions**, and **126 exact differential comparisons**.

The eight refusals are GET and ON ERROR fixture programs across four profiles.
Fourteen native interpreter reference entries explicitly lack the pin bridge;
those programs still execute as compiled native programs and receive complete
binary64 comparisons against the actual WASM interpreter, including GPIO traces.
The CAD example's unconnected encoder produces its expected floating-input
diagnostic. Pico/Uno corpus rows mean C generation; real firmware execution is
a separate hosted simulator gate. Other embedded regression programs are
exercised by the full test suites above.

## Corrections and retained BBCSDL behavior

- Both native and WASM source loaders now use the pinned tokenizer's own
  literal modes. Latin-1 DATA and compact REM work, literal DATA tabs survive,
  and raw token bytes outside literal contexts remain rejected.
- Detokenization preserves crunched keyword boundaries, raw DATA/REM/star
  content and original line identity. A direct BBCSDL CHAIN of the original
  binary bytes independently agrees with the corrected decoded program.
- No-space numbered statements such as `10E1=7` work. Tokenized programs reach
  interpreter and bundle entrypoints correctly; compiler input remains text.
- WIDTH, COUNT, PRINT alignment and persistent hexadecimal mode match the
  reference. Raw VDU/graphics bytes no longer change text-column accounting.
  Graphics argument side effects and conversion errors precede command output.
- BBCSDL's accepted VDU separator forms remain accepted. Invalid empty VDU and
  excess GCOL arguments receive diagnostics instead of being silently ignored.
- Optional LEFT$/RIGHT$ assignment counts and qualified global whole-array
  SWAP are retained. Missing slice targets are validated before count/RHS effects.
- Independent review found allocation-sensitive RHS string mutation. Pure
  functions and count-side mutation remain supported; RHS function graphs that
  can alter string storage receive the documented `reentrant-slice` diagnostic.

## Branch reconciliation and explicit exclusions

`initial-state.json` records every original PR and branch tip;
`branch-reconciliation.json` gives each branch's disposition.
PRs #1 and #2 were already merged. PR #3 was incorporated and its concurrent
merge to main reconciled. The separate MCU evidence archive is now retained.

Useful changes from `fix/thorough-audit-remediation` were selected and
independently qualified. Its older DATA, formatting, native file-I/O and
continuation implementations do not replace the newer qualified versions.
An explicit history-preserving merge resolution retains all original code in
Git ancestry. The same applies to `wip/native-file-records-20261128`: its known
incompatible file-cache implementation remains excluded, and its raw negative
evidence is committed under `validation/native-file-io-wip-20261128*`.

Native file I/O, compiler continuations, relative RESTORE, LOCAL DATA,
RESTORE DATA, graphics-dependent WIDTH(string$), whole-array swaps involving
LOCAL arrays, and the documented reentrant slice cases remain explicit compiler
boundaries. Full interpreter facilities retain their respective native,
restricted-WASM and SDL host contracts. See `COMPILER.md` and `AUDITING.md`.

Native standard BASIC libraries now have SHA-256 checks and an exact census
against the immutable upstream tree. Fonts, databases and documentation remain
available from that same commit; the lock does not remove existing assets.

## Evidence boundaries

The initial local suites passed 769/769; those baseline results and the
intermediate scoped runs remain historical and are not added to the final 904.
The candidate WASM binary was freshly built in hosted PR run 46196782662; its
ZIP, binaries and all nine local build inputs were verified before final local
execution. `candidate-wasm-artifact.json` records the exact identities.

Fresh hosted CI covers both native CPUs, native/WASM parity, browser workers,
offline SDL pages, native SDL bundles, portable CLIs, actual ARMv7/AArch64
compiler execution under QEMU, and Uno/Pico firmware simulation. Hosted results
must be read at the PR's final head; earlier queued or cancelled runs are not
passes. CPU emulation and MCU simulation do not claim physical hardware testing.
