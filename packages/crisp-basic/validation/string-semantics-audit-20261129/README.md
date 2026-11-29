# Follow-up audit: string semantics and integration state

This audit starts from CrispBASIC `02a561e5c26f3373fab7560938b9889021111676`
and Brickwright `90ce67caaa0646f9a67d6fedf1c31346f840599e`, observed on
29 November 2026. The earlier handoff's two unmerged Brickwright PRs are now
merged. A fresh differential review found additional compiler defects despite
the previously passing suites.

## Compiler corrections

| Finding | Correction and independent coverage |
| --- | --- |
| `STRING$(-1,"x")` failed instead of returning an empty string. Repeating an empty string billions of times ran an unnecessary loop. | Preserve the checked full-width integer repeat count, then return an empty string immediately for a nonpositive count or empty source. Test negative, fractional, full-width and embedded-byte inputs against real native and WASM BBCSDL. |
| Huge `STRING$` results could attempt excessive allocation or overflow the allocation size on narrow hosts. | Reject lengths beyond the BBCSDL signed-32 result limit and include the allocation header in the `size_t` bound before multiplying or allocating. Three oversized-result cases retain exact output prefixes and physical/BASIC error lines. |
| `CHR$` and substring lengths bypassed checked integer conversion and could lose exact integer low bits or accept a real value that the reference rejects. | Use the existing checked integer conversion before byte/signed-32 narrowing. Preserve the documented native AArch64 saturation behavior and WASM checked behavior. |
| Multi-argument string functions evaluated later functions before validating earlier arguments. For example, a length function ran after `LEFT$` had already received a numeric first argument. | Generated C validates each relevant argument before evaluating the next. Cover `LEFT$`, `RIGHT$`, `MID$`, `STRING$` and `INSTR`, early type/range failures, and successful side effects evaluated exactly once. |

The implementation remains an independent C99 compiler. No interpreter parser,
tokenizer or executor was embedded. Target profiles, existing assertions,
timeouts and the source/binary input policy are unchanged.

The new cases run in both existing storage-extension differential suites and
therefore also reach their existing native ARM qualification route. There are
33 added cases per backend: 16 numeric/string bounds cases and 17 argument-order
cases. The combined focused run passes **152/152**, with zero skips or failures.

## Before and after evidence

The archived old source failed all **12/12** selected numeric cases against the
actual WASM reference. Against the actual native reference it failed **11/12**;
the remaining case already passed on that numeric profile. These deliberately
failing baseline logs are retained rather than counted as candidate passes.

`argument-order-before.json` contains independently executed reference and
compiled observations for the earlier argument-order defects and successful
controls. The final shared tests assert both the reference's expected result and
the compiled result, including exact output bytes and original error locations.

The final local command was `npm run test:all`, using a writable scratch TMPDIR
for this environment. Both actual interpreter artifacts were available; none of
the selected tests was skipped.

| Final suite | Passed |
| --- | ---: |
| Source/API, bundles and corpus census | 187 |
| Native interpreter, CLI, bundles and parser | 87 |
| WASM interpreter and parser | 198 |
| Shared native/WASM parity | 11 |
| Compiler, CLI, target and refusal tests | 57 |
| Native compiler differential and regression | 243 |
| Binary64 compiler against actual WASM | 201 |
| **Total** | **984** |

The complete repository corpus also passed: **72 programs**, **280 C
translations**, **8 explicitly reviewed compiler refusals**, **130 actual
interpreter executions**, **140 compiled executions**, and **126 exact
comparisons**, with zero unexpected outcomes. These corpus counts are separate
from the 984 registered tests.

`source-inputs.json` records 130 source/input hashes, including the new shared
argument tests. They were identical before and after the final combined run.
`native-build.json` identifies the freshly built pinned BBCSDL native interpreter
and GCC/NASM toolchain. The WASM artifact came from exact-main run
[46203945931](https://github.com/CrispStrobe/crispbasic/actions/runs/46203945931),
artifact `15286477891`; its downloaded ZIP SHA-256 was
`3e7c1789508a42c4b267b18c5b7840ca899930639156e330a7a09ff8354fe3e2`.
The WASM build record retains its source/toolchain and output hashes.

`evidence-hashes.json` authenticates the retained logs, receipts and snapshots.
Hosted checks of the new revision are reported separately in the pull request;
these local results do not claim MCU, ARM guest or SDL execution for the new code.

## Current Brickwright state

[PR #1866](https://github.com/CrispStrobe/brickwright/pull/1866) merged as
`ee7fe449b3036a8cf257a6161bebc601c2ee2a69`, followed by
[PR #1867](https://github.com/CrispStrobe/brickwright/pull/1867) as
`90ce67caaa0646f9a67d6fedf1c31346f840599e`. Their actual merged trees equal the
qualified candidate and synthetic merge trees. The public-DOM Scout readiness
correction is present and its focused regression suite passed 11/11.

The integration-specific
[postmerge runtime run](https://github.com/CrispStrobe/brickwright/actions/runs/46218057838)
passed all eight jobs, including **15/15** full-editor scenarios, **3/3** real
webpack checks and the separate **31/31** compiler/editor gate.

The broader
[main-push Build](https://github.com/CrispStrobe/brickwright/actions/runs/46218057852)
selected **54 jobs: 42 successful, seven failed, two cancelled and three
skipped**. Main build, all eight unit shards, corpus and official Arcade authoring
passed. Additional CAD, Arcade and Robot Lab browser gates contain observed
assertion failures and timeouts. The full job inventory and evidence boundaries
are in `brickwright-main-audit.json`. A green 18-job premerge Build did not
execute the same coverage as this 54-job main run.

Brickwright deliberately still pins CrispBASIC
`550f8396fdb652a1a14e3635681244d2d21e59dc`. All **185** vendored blobs and modes
match that pin. This audit does not repin the consumer, and newer standalone
compiler fixes are not automatically present in its browser compiler.

This review also reproduced a retired Circuit collector overwriting an accepted
replacement during VM loading. The guard and deterministic regression coverage
are published separately in
[Brickwright PR #1869](https://github.com/CrispStrobe/brickwright/pull/1869).
Subsequent save/load consistency work and its exact qualification belong to that
consumer PR; this source audit does not restamp its results.

## Remaining observed boundary

`PRINT "a"-1` is valid in both actual BBCSDL references: it prints a string
followed by a unary numeric expression, producing `a        -1` and CRLF.
The current compiler's general expression parser instead treats it as binary
subtraction and produces a runtime type error. `known-print-boundary.json`
retains the minimal independent reproduction against the original main source.
That separate parser change is not included in this bounded string-function
correction. Interpreter execution remains available for this syntax.

Existing documented compiler subset restrictions also remain. Passing the
recorded corpus and regressions does not establish equivalence for every BASIC
program. Broad Brickwright browser failures and adoption of the later standalone
supplier revision require their own qualification.
