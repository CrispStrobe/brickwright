# Compiler output audit

Baseline: `15693cec5c790ee1b60370c19a817ddebc324536`.
Compiler corrections: `ce983952a531ecff411447ddde987e2d237330cb`.

## Confirmed independent mismatches

The baseline generated and executed C differed from actual BBCSDL WASM in
these accepted output forms:

- `WIDTH 5` was ignored; `"12345678"` printed without BBCSDL's wrap.
- Raw VDU/graphics bytes incorrectly advanced or reset the column used by
  subsequent PRINT comma alignment.
- GCOL emitted its command prefix before argument functions printed output.
- MODE, GCOL and PLOT emitted partial command bytes before a type error in
  an argument; BBCSDL emitted no command bytes on these failures.
- GCOL silently discarded a third argument, and empty VDU became a no-op,
  although BBCSDL reported syntax errors.
- A trailing PRINT comma suppressed the final newline.
- PRINT hexadecimal mode applied only to one value and rejected string
  items; BBCSDL retains the mode across adjacent expressions and apostrophe
  newlines, permits strings, and permits a lone hexadecimal marker.
- PRINT comma padding did not stop when WIDTH caused a line wrap.

COUNT and WIDTH queries are now supported so their state can be compared
directly as well as through byte output.

## Syntax retained after probing

BBCSDL accepts VDU expressions without commas and accepts trailing commas.
The audit initially identified these as requiring investigation; the real
reference accepted both. They remain accepted. A semicolon emits a word
in low-byte-first order, and a vertical bar appends nine zero bytes.

PRINT control bytes below 32 (other than carriage return) do not advance the
pinned BBCSDL implementation's count. This implementation-specific behavior
is retained even though older BBC BASIC manuals describe a broader count.

## Validation and boundaries

The first 23-case local WASM probe batch exposed the WIDTH/VDU/GCOL issues.
A rerun after the first correction matched the 20 accepted/runtime-error
cases; its other three cases were intentional compile-time refusals of
source that the interpreter rejects at runtime. Six additional PRINT/width
probes then exposed the remaining problems and supplied the exact expected
byte strings used in the regression fixtures.

The final dedicated test entrypoints are:

- `tests/compiler-output.test.mjs`: native BBCSDL versus independently generated C.
- `tests/compiler-output-wasm.test.mjs`: actual binary64 BBCSDL WASM versus independently generated C.

Each registers 21 successful byte comparisons, six runtime-failure output
prefix/source-line checks, and three invalid-source refusal checks on all
three compiler targets. Test logs and hosted workflow results, when recorded,
determine final qualification; adding tests alone is not a passing result.

No file-I/O or continuation implementation from the unmerged remediation
branch has been imported. Existing DATA, formatting-control, storage and
numeric-profile corrections remain. Native file operations and unsupported
graphics-dependent WIDTH(string$) still receive explicit compiler diagnostics.
Raw VDU support does not provide a graphical renderer or physical board proof.

## Disposition of the unmerged compiler remediation branch

The compiler changes at `89695da25f0cf565ac0ea039772c708641dbcf11` were reviewed
against the already merged correction series and the independent probes.

| Area | Disposition |
| --- | --- |
| WIDTH, COUNT, raw VDU, empty-VDU refusal and GCOL argument/output order | Retained selectively, with independent native/WASM tests; additional PRINT bugs were fixed during this audit. |
| Optional LEFT$/RIGHT$ assignment counts | Retained, using the current checked slice conversions and unsafe-negative-count guard. |
| Whole-array SWAP | Retained for global operands with native/WASM comparisons; operands declared LOCAL anywhere in source are explicitly refused because the orphan descriptor exchange changes lifetime behavior. |
| Keyword boundaries, checked byte storage, same-type scalar SWAP and source diagnostics | Qualified equivalents already arrived through merged PR #2; those versions remain. |
| DATA parsing and absolute RESTORE | The current generated cursor-state implementation remains. It preserves typed READ positions, raw spaces and expression timing that a flat list of DATA items does not. |
| LOCAL DATA, RESTORE DATA and relative RESTORE | Remain explicitly unsupported. The orphan proposals depend on the replaced DATA representation and have not been independently qualified against the current cursor model. Their source remains in the original branch history. |
| Native file I/O and its binary record helpers | Superseded by the qualified explicit refusal after observed BBCSDL file-cache/fatal-error incompatibilities. The separate WIP and its evidence remain preserved. |
| Backslash continuation | Superseded by the current explicit refusal; interpreter and bundle support are unaffected. |
| Numeric formatting and AVR output | The merged, independently qualified @% implementation, precision modes and exact AVR formatter remain; the orphan version would remove these routines or restrict @% on Uno. |
| Omission of unused DATA C declarations | A source-size optimization, not a semantic fix. The current generated declarations are unused and removed by the optimizing C toolchains when DATA is unused; this optimization was not imported with the incompatible DATA rewrite. |
| Formatting and C-warning cleanup | No wholesale formatting/runtime replacement: it would obscure the semantic review and reintroduce the superseded implementations above. |

An independent native probe demonstrated the LOCAL-array distinction: after a
local string array is swapped with a global array, BBCSDL clears the moved
local element at return. A simple descriptor exchange retains it and frees
different storage. That case therefore receives `unsupported-array-swap`,
including when the LOCAL declaration is in an otherwise unused definition.

## Fresh focused execution

At output-source commit `8d04885d8874aa0abceab09043d8d9a3e4ddaa3b`, the dedicated
native and WASM test entrypoints completed **60/60** checks with zero failures,
skips or cancellations. `output-tests.log` preserves the complete output.
The later storage-addition run completed **56/56** checks and is recorded
separately in `storage-tests.log`.

The complete local compiler run at source commit
`ea632a58cc76d4271fdf275f82e4e349012ddef5` then passed **403/403** unique checks:
55 compiler/CLI/target/decimal/refusal checks and 348 native/WASM differential
and regression checks, all with zero failures, skips or cancellations.
`receipt.json` binds that commit/tree, compiler/test inputs, GCC/Node versions,
native/WASM executable hashes, commands and the two complete logs. The earlier
60/60 and 56/56 focused runs repeat subsets and are not added to 403.

## Independent review correction: slice evaluation order

Review of the new optional slice forms also exposed a defect in the existing
explicit-count forms. BBCSDL validates the target before evaluating counts,
then captures its string descriptor before evaluating the RHS. The generated
runtime validated and loaded the target only after evaluating the RHS.

`slice-review-baseline.jsonl` preserves the reviewer's actual before-fix native
probes. An undefined target incorrectly allowed COUNT/RHS function output
before the failure. A reallocating RHS or a RHS SWAP could modify a different
string from the BBCSDL result; a same-length reassignment happened to agree,
demonstrating why an unconditional snapshot or post-RHS reload is insufficient.

The correction validates the target early and retains count-side mutation.
RHS function call graphs that can bind or write string storage are explicitly
refused with `reentrant-slice`; pure built-ins and user functions without such
writes remain supported. The analysis includes nested subscript/builtin
expressions, transitive PROC calls, string parameter binding and every
supported string-storage write form. The conservative scope is documented in
COMPILER.md. `slice-evaluation-tests.log` records the native/WASM comparisons
and refusal regressions; the subsequent complete matrix supersedes the
earlier 403-check source qualification.

The reviewer independently reran all ten original probes against correction
commit `6bec1d123c82f6ae4856dff84806155d2fa9bed4`: both early-target errors now
precede function output, count-side mutation remains byte-identical, and all
seven allocation-sensitive RHS forms receive the explicit diagnostic. Those
observations are preserved in `slice-review-corrected.jsonl`.

### Final compiler matrix: 433/433

The final complete compiler run on that corrected source passed **433/433**
checks: 55 compiler/CLI/target/decimal/refusal tests and 378 native/WASM
differential and regression tests. There were zero failures, skips or
cancellations. `receipt-final.json` records the exact source commit/tree,
commands, inputs and tool/runtime hashes; `compiler-core-final.log` and
`compiler-parity-final.log` contain the complete outputs.

This run used the freshly built WASM from hosted PR run 46196782662, including
the sibling parser's C-loader corrections. Native and WASM artifact hashes
were checked before and after the complete run and were identical. Earlier
focused runs and the earlier 403-check matrix remain historical evidence;
their overlapping counts are not added to this final total.
