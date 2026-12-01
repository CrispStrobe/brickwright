# CrispBASIC downstream restaging qualification — 2026-12-01

The existing supplier-adoption PR [#1974](https://github.com/CrispStrobe/brickwright/pull/1974)
already selects CrispBASIC `f4307b7a44b7e0ec54f5dd2de6c245ded030c56c` for both
the exported interpreter package and the separately locked compiler. This lane
verified those exact sources and prepared both static packages. It does not
change the supplier revision or copy newer unmerged compiler work into that pin.

The initial complete validation used consumer source `57e5e2400f412538588bd0de1975e5ad804d303a`, tree
`198ae8305729e780eb023dd43a75f8e15050e7b5`, on the separate
`validation/crispbasic-restage-20261201` branch. It includes the current #1974
head at that time, `640756827e45f7a1cde5d7f02c859b8d6ba6350d`, and the small qualification
repair below. Initial verification used its predecessor
`94048c99044ab3b7dcc246e617dfe38e98dbada0`; both test groups were rerun after
incorporating the newer adoption head. The existing adoption branch was not edited.

## Subsequent adoption-branch reconciliation

The adoption branch subsequently advanced to
`0f98f280ed4c047ebe459aab4d0c3404fe8ed5d3`. This lane incorporated that head
without conflicts as `1b0d118d76d57b3471f490ac0352fe84cd9415aa`, tree
`fddb913efc552bc099462cd416e3e19017bbcce6`. Its new changes cover firmware-route
ownership, ACK console data models and unrelated verification scripts; the
supplier pins and the three qualification-repair files were unchanged.

The **210 editor/host/compiler checks plus 11 firmware-route checks were rerun:
221 passed, with no failures or skips**. Both package checks passed again with
identical manifests. A comparison confirmed that the runtime supplier, package
recipes, runtime/CAD tests and fixtures, dependency locks and shipped CAD assets
were unchanged. The earlier **148 runtime/CAD results remain explicitly tied to
the initial validated snapshot above**; they were not relabelled as a new run.
The [reconciliation receipt](qualification/crispbasic-restage-20261201/reconciliation-0f98f280.json)
and [complete new test log](qualification/crispbasic-restage-20261201/editor-reconciliation-0f98f280.log)
record the current source identity and exact checks.

An adjacent [rendering-harness lane, #2043](https://github.com/CrispStrobe/brickwright/pull/2043),
owns `fix/crispbasic-output-boundary`: excluding an unrelated Arduboy source
mismatch notice from the BASIC-only extracted JSX. This lane preserves that
ownership and does not duplicate its implementation. Browser and production
qualification remain pending; Node method checks do not prove JSX rendering.

## Qualification repair

The focused editor harness still looked for `runCrispBasic(code)`. The real
method now accepts `runCrispBasic(code, display = null)`, so the harness and its
Node lifecycle tests stopped before exercising the editor. Extraction now uses
the method name and retains its full actual signature and body. A regression
executes that extracted method with the display argument, checks the exact raw
VDU bytes delivered to the display, and verifies that this display route does
not acquire Circuit even when the editor preference is enabled.

Two expectations also lagged the real controls: the Run label now recognizes an
in-app profile, and the VDU predicate consults the standalone profile so an SDL
view owns its output. The tests now evaluate those production expressions with
the actual profile methods and verify SDL's exclusion from the inline VDU.
No application methods, supplier files or compiler semantics were changed in
this lane. The original boundary failure and these stale expectations were
observed before the repair.

## Results

| Check | Result | Scope |
| --- | --- | --- |
| Exact supplier export | Passed, 680 files | `sync-crispbasic --check` against the immutable f4307b7a source |
| Restricted runtime staging | Passed, 40 payload assets plus manifest | `package:crispbasic` and `package:crispbasic:check` authenticate source/build/licence digests and WASM imports |
| Independent compiler staging | Passed, 11 source/licence assets plus manifest | Locked f4307b7a source, `package:crispbasic:compiler` and `:check` |
| Runtime, packaging, round trips, electrical and CAD | 148 tests passed; no failures or skips | Actual restricted C/WASM interpreter, generated programs, real electrical solver and shipped CAD/Jolt worker |
| Editor, harness, host, ownership and compiler | 210 tests passed; no failures or skips | Actual extracted editor methods, profile state, exact compiler routing, worker lifetime and retained AVR debugger exclusion |
| Focused Chromium page execution | Environment blocked before opening a page | Native Chromium failed at `socket()` with `Operation not permitted`; no page assertions ran |
| Full production GUI and emitted assets | Pending | No production bundle, production Chromium result or deployment is claimed |

The 148 runtime checks include exact text and binary VDU output, portable pin
traces, original/regenerated source equivalence, a saved Scout rover driven by
real BASIC through the electrical solver into the shipped CAD worker, reversed
motor polarity, reacquiring the paused physics world, and cancellation after a
submitted actuator command. The source/editor checks use controlled lifecycle
edges where declared by their fixtures; they are not rendered browser evidence.

The dependency sources match the adoption checkout's locks:
`bw-board@ebeadbb39dd1bdf518aa560e4d251a37a8fa459d`,
`bw-circuit-ui@a1f737d362e90371f43415544d0c44de6038e01c`, and
`avr8js@feea84c43e36e578841b5fce640202823b69b7f7`. The test uses the committed
CAD SDK `1c216663a28a7bc8adea8999a01be0555be8ec28`, checks its clean-source
manifest and every recorded asset digest, then runs its actual worker. Node was
v24.22.3. The supporting package versions are recorded in the receipt.

## Staged byte identities and reproduction

The static runtime was staged from an existing build of this exact supplier
using the locked Emscripten 3.1.64 toolchain. Before copying any payload, the
packager authenticated the local source-input record, upstream lock, toolchain
record, generated JavaScript and WASM hashes, imports, and licence digests.
The subsequent check compared every staged asset and the manifest. This is
reuse of an authenticated build, not a claim that this consumer lane rebuilt it.

| Artifact | SHA-256 |
| --- | --- |
| Restricted runtime module | `66bc29cf09a830d0b2731243d3345c4ee10a4030a6c0167ae0581b27cace5f92` |
| Restricted runtime WASM | `0a6a56cde38da0287d677aaa2f0beddc7c6cd938a5a56b34683b88f6e7e81031` |
| Runtime static manifest | `bcebf7cd844a6d7a954c2dfadd3fe2f97d17fab11628e64e1f015b5054c46168` |
| Compiler static manifest | `82ebb38fca637f1bc53c32cdd99219cab4faddf1727721b28799cec49bb9ba70` |

The [machine-readable receipt](qualification/crispbasic-restage-20261201/receipt.json)
records exact commands, source identities, counts and log digests. The directory
also retains both complete static manifests, the authenticated WASM build record,
and the full [runtime/CAD](qualification/crispbasic-restage-20261201/runtime-cad.log)
and [editor](qualification/crispbasic-restage-20261201/editor.log) test outputs.
Generated static payloads remain build outputs; reproduce them from the committed
supplier and toolchain using `npm run build:crispbasic`, followed by the two
package checks. Compile assets can be prepared with
`npm run package:crispbasic:compiler` directly from the immutable compiler lock.

## Remaining adoption gates

The existing `.github/workflows/crispbasic.yml` owns the focused staged-asset
Chromium gate and the full production webpack/editor/Circuit gates. Those
results must be attached to the final adoption candidate; this local record
does not substitute for them or for deployed-route evidence. The larger #1974
integration remains a separate review with its own unrelated ACK/Musashi work.

The authored BBC/ACK draft persistence and ACK dialect-admission work is in
[#2039](https://github.com/CrispStrobe/brickwright/pull/2039). It is deliberately
not part of this staging tree. Both lanes need ordinary integration before a
consumer release. Any later supplier revision requires a fresh exact export,
compiler lock, runtime build, static manifests and qualification; these results
apply only to the source revisions above.

## Continuation: reconciled adoption and composed boundary evidence

The continuation staging implementation is
`08e3c103f957f844f9e66ed78fd05f0cd35878f4`, tree
`5a2671d81df2099622aef4f6a1b61022a075c47e`. It includes main
`112388107b3cf63ed4c9938fd82b149ad2ba40a6` and the adoption branch through
`d5fea5fd875960e2c817fcc467357ceacca370f4`. The reconciliation retains both
parents and the main branch's example-selection behavior. The adjacent owner's
[output-boundary PR #2045](https://github.com/CrispStrobe/brickwright/pull/2045),
`dc3a3bc80f312aad589f85270739d4826ddb7915`, is included with its ancestry. It
repairs the rendering harness's BASIC-output extraction and unmount cleanup;
this staging work did not independently rewrite that implementation.

The exact supplier check still passes for all **680 files** at CrispBASIC
`f4307b7a44b7e0ec54f5dd2de6c245ded030c56c`. The runtime and compiler package
checks pass for **40 and 11 payload assets**, respectively. Their complete
manifests retain the SHA-256 values recorded above. The adoption's ACK package
is `919090f403c49f2df89ef40c3eafe16fbccf7ced`.

The actual runtime, electrical and CAD suite was rerun at
`dd12805e36bcf8436aac02150d4b21fe43f8af28`: **148/148** passed, with no skips.
That includes the real CAD worker and actuator/cancellation controls. Only
`docs/CODE-WASM-GRAPHICS-ROADMAP.md` differs between that tested staging tree
and `08e3c103`; the executable inputs are unchanged.

### BBC/ACK composition

A separate evidence branch composes this staging tree with corrected boundary
implementation `33fe17ec34e6d17c62dd8ddb19925e0d2667f338`. Its remotely saved
[commit](https://github.com/CrispStrobe/brickwright/commit/762f44c0f3e59c7ee32a3678fc8e3f7667b42d2b)
is `762f44c0f3e59c7ee32a3678fc8e3f7667b42d2b`, tree
`e042d60d30cc8c56d83124b1d488e26d16e31956`, on
`qualification/crispbasic-consumer-composition-20261201`. Its two parents are
the exact staging and boundary implementation commits above. The composition
retains the newer ACK EM24/44 and PDP-11 routing and adds source admission before
compiler loading. Boundary implementation remains a separate PR; this proof
does not add it to the shipping staging branch.

On that exact composition, **311/311** source, persisted-document, editor,
host, compiler and route checks pass, with no skips. Two actual packaged
compiler/CP-M test functions also pass all **six fixed output anchors**, each
with exit 0 and empty stderr: the existing ACK string and explicit compact-C89
anchors, plus `ARRAY\r\n`, `MATRIX\r\n`, `ON ARRAY NAME\r\n` and
`COMPACT ON\r\n`. These cover legal PROC-prefixed array lvalues, nested and
multidimensional assignment after `THEN`, and spaced or compact ACK `ON` dispatch.
The source controls also require BBC `ON 1 PROCfoo ELSE GOTO 40` to diagnose
the PROC call before the fallback.

Standalone boundary evidence is retained in
[PR #2039 at `0d65d1e9`](https://github.com/CrispStrobe/brickwright/blob/0d65d1e98b778a9ab283d812f9f77a83c0777d2c/docs/CRISPBASIC-ACK-BOUNDARY.md).
That standalone branch uses the older CrispBASIC `73ba4b79` and ACK `68e4084a`
suppliers. The adoption proof above uses CrispBASIC `f4307b7a` and ACK `919090f4`.
For both ACK revisions, the targeted legal numeric `DEF FNA(X)=X+1` /
`PRINT FNA(41)` probe still compiles but prints `TRAP!\r\n` with exit 0.
Both numeric-function results remain **unqualified**. Their receipts report
the trap as a limitation, never as an expected successful test result.

### Remaining gates and concurrent updates

The browser gate was retried with the available native Chromium 156 binary.
It aborted during startup with
`process_singleton_posix.cc:297: socket() failed: Operation not permitted (1)`.
No page assertion executed. The full production GUI dependency tree is not
available in this checkout, so no production bundle, production-browser result
or deployment is claimed. These remain the existing hosted workflow gates.

At the 2026-12-01 16:40 UTC snapshot, the runtime workflow for staging `08e3c103`
was [queued](https://github.com/CrispStrobe/brickwright/actions/runs/46691909678),
and the boundary `0d65d1e9` workflow was
[pending](https://github.com/CrispStrobe/brickwright/actions/runs/46693812104).
The original adoption PR remained draft and had advanced concurrently to
`23529c9c6a3475a45945d17681a2c3ae5fb9f72c`; its newer snapshot is not qualified
by these results. The original adoption branch and its draft status were left
under their existing owner's control.

A bounded final reconciliation check then observed adoption
`8a0311869ccae18b89abb43bc3c2f68fdba57ec6` and main
`f7f16ce7b2bd299d28e111e356c630d945e80467`. The delta from the qualified
snapshot changes the same ACK/editor paths: source and VM identity cancellation,
compiler progress and timeout handling, ACK release-archive staging, and an
EM22 runtime payload with Fortran qualification. Those active implementation
changes are not merged into this already qualified snapshot. Their tests and
the composed BBC/ACK persistence/admission proof need to be rerun together
after that next reconciliation; the retained evidence does not claim their
qualification.

The [continuation receipt](qualification/crispbasic-restage-20261201/continuation-20261201.json)
records exact trees, supplier identities, commands, complete log digests,
successful package verification, numeric limitations and the pre-page browser
failure. The earlier receipts remain intact as historical evidence.
