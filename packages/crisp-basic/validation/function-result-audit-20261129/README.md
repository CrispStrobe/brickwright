# Function result type audit — 2026-11-29

The compiler now derives function result types from actual `DEF` return
expressions instead of treating a `$` function-name suffix as a string guarantee.
This corrects the PR #8 regression where `DEF FNvalue$=5` made
`PRINT FNvalue$-1` print two numbers rather than `4`, while preserving the newly
working string-returning form and static PRINT boundaries.

The candidate is based on `c71fa0885104ce8b070f34a87077a5ebf1a89ea9`; its executable
inputs match `49366dd1f8c764f2605675e00946363e57eea91d` before these five changes.
`frozen-inputs.json` binds the five qualified files to SHA-256 and Git blob IDs,
and records the actual pinned native and WASM reference identities. There is no
runtime source change. Evidence files were added after the frozen source gates.

## Qualification

| Gate | Observed result |
| --- | --- |
| `npm test` | 187 / 187 |
| `npm run test:native` | 87 / 87 |
| `npm run test:wasm` | 198 / 198 |
| `npm run test:parity` | 11 / 11 |
| `npm run test:compiler` | 57 / 57 |
| `npm run test:compiler:parity` | 281 / 281 |
| `npm run test:compiler:wasm-parity` | 239 / 239 |
| Complete `npm run test:all` | **1,060 / 1,060; zero failures, skips or cancellations** |
| Included `npm run audit:corpus` | 72 programs; 280 C translations; 8 reviewed refusals; 126 exact comparisons; zero failures |
| Focused actual native/WASM gate | 110 / 110; zero failures, skips or cancellations |
| Independent source review and eight controls on both backends | 16 / 16 verified checks: 12 executable/error-order checks and 4 conservative refusals |

The corpus receipt separately records 14 unavailable native pin references;
its 126 comparisons do not imply that every program ran under every backend.
Its full coverage limits remain in `corpus-audit.json`. The native reference is
Linux x64; the WASM reference is the actual pinned module. No new hardware or
broader external-corpus qualification is claimed by this local receipt.

The focused gate retains the existing corpus and string-argument assertions.
The new shared function-result tests run through both ordinary compiler parity
entry points, covering numeric operators, both FN-name suffix controls,
forward and recursive returns, builtin overrides, output/error ordering,
unambiguous mixed calls, and explicit refusal diagnostics.

## Conservative boundary

Inference unions possible successful result types from every return site to a
fixed point, including forward and recursive calls. The authoritative reparse
uses only proven string types, then checks that its return-type map agrees.
A function name never supplies a return-type guarantee.

A mixed result is refused with `ambiguous-function-boundary` only where its type
would change token consumption. Bare calls, explicit PRINT separators, typed
intermediates and unambiguous successful-type expressions remain available.
Analysis includes unreachable return sites and does not specialize for
constant arguments. Therefore even a call that selects a numeric branch can
require a typed intermediate or the interpreter. BBCSDL can return before unused
trailing tokens: `DEF FNouter=FNinner-2` is valid when `FNinner` returns a string.
That valid interpreter form remains outside the compiled subset and is refused
by the authoritative parse, as recorded in the independent forwarding-return
controls. This audit does not claim complete numeric or string program parity.

The unchanged 35-program replay has 22 valid reference programs per backend.
**19 accepted valid programs match exactly; three valid mixed-boundary programs
are deliberately refused; no accepted valid program has an output mismatch.**
One of those refusals replaces a previously correct numeric selected-path call.
It is an explicit subset restriction, not a claim of equivalence for that input.
The other two previously failed at runtime. The numeric FN `$` regression and
plain-name stable-string return case are corrected. All prior static PRINT
boundary improvements remain intact.

## Evidence and reproduction

- `verification.json`: baseline, frozen source identities, focused gate and
  exact before/after classifications for the 35-program replay.
- `full-test-summary.json` and `full-test.log`: complete gate results.
- `corpus-audit.json`: complete corpus receipt, source hashes and coverage limits.
- `print-boundary-results.json` and `pair-before-results.json`: full BASIC inputs,
  actual interpreter output, compiler output/refusal and the original control pair.
- `independent-review/`: independent cases, reference/result records, source
  review and the original review harness.
- `checksums.json`: SHA-256 inventory for this evidence directory.

From a repository checkout with the actual native and WASM references built,
run `npm run test:all` (which includes `audit:corpus`). Set `TMPDIR` to a writable
workspace directory when needed. `tests/compiler-function-results.mjs` contains
the portable regression cases and is registered by the normal native/WASM
compiler suites. The focused and matrix harness copies preserve their original
isolated-workspace paths as experiment records; the standard repository commands
are the supported portable reproduction route.

The archived independent review harness has only a trailing blank line removed;
`independent-review/harness-archive.json` records both hashes. The independent
assessment and result receipts are preserved byte-for-byte.
