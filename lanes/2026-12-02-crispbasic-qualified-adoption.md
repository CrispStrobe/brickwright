# Adopt the qualified combined CrispBASIC supplier

- Owner: ChatGPT, CrispBASIC supplier-adoption continuation.
- Status: DONE (implementation complete; final consumer qualification and landing pending).
- Branch: `work/crispbasic-qualified-adoption-20261202`.
- Isolated checkout: `brickwright-adoption`.
- Base: `ca883d8387b59987feea87904fede9710afdca25`.

## Scope

Advance the matching CrispBASIC vendor pin and compiler lock from
`7385f4664c41188f6f75a7dbfca40a691c21ccfc` to the qualified upstream merge
`944b88cc20b0e32944dd66f010fce2d395cec4c1`, tree
`ce9400d9578710b80895956d70e28199deff3509`, merged in
[CrispBASIC #53](https://github.com/CrispStrobe/crispbasic/pull/53) after all
26 selected hosted jobs passed. The original #49 adoption at `8353c95b`
was held when the external corpus exposed an incorrect rejection of a
one-element matrix destination for a vector dot product. The corrected pin
retains that combined compiler work and the subsequently qualified fix.
Synchronize the exact `packages/crisp-basic/` export, refresh compiler file
digests, rebuild and verify staged interpreter/compiler assets, and exercise
focused compiler, editor, circuit, CAD and browser integration tests. Retain
exact source identities and existing output, resource and ownership checks.

This lane changes only that supplier-adoption boundary and focused regression
coverage. It preserves all other supplier pins, authored BBC/ACK drafts, the
explicit dialect/toolchain boundary, and the distinction between interpreted
Controller SDL and upstream native compiled SDL. No new consumer runtime
route or deployment is implied by a supplier update.

Existing browser-server repair [#2058](https://github.com/CrispStrobe/brickwright/pull/2058)
and its accepted claim #2060 are preserved as merge history. The bounded editor
state fixes and their accepted claim #2075 are preserved from
[#2078](https://github.com/CrispStrobe/brickwright/pull/2078) at `b3913574`.
Current main's ACK, Cowgol and Logo changes are retained without rewriting them. Browser
probe CI lane #2068 and the historical #1974/#2042 stacks are not this lane.

## Qualification

Require exact exported file/mode identity, agreement of both source pins,
compiler and restricted-runtime package checks, and applicable generated-code,
editor, circuit, CAD and actual-browser gates. Keep failed, missing and
unexecuted hosted checks distinct from passing results; the implementation
does not land before its selected qualification passes. The claim-only commit
preserves the complete base tree and adds only this lane record.

## Corrected adoption evidence

The immutable upstream export matches all **853** files and modes, excluding
only upstream `.github/` and `tools/`. Both consumer pins name the actual
`944b88cc` merge commit, and all **11** compiler lock entries are rehashed from
that commit's Git objects. Other vendor pins and the current main ACK/Cowgol
package inputs are preserved. The fresh PR #53 interpreter artifact passes
the strict source/build-input, module/WASM digest and licence checks; **40**
runtime assets and **11** independent compiler assets package and verify.
No new local Emscripten build is claimed.

The focused real packaged compiler and packager suite passes **17/17**, with
no skips. It includes a real GCC-executed vector dot product into `out%(0,0)`
that prints exact `18\r\n`, the continued DIM/structure-array/shared INPUT
composition and authored-source refusal control, in-place matrix products,
and mandatory missing/nonzero GCC controls. The same dot-destination fixture
failed at the previous `8353c95b` pin with the physical line 3 type mismatch.
The complete CrispBASIC integration suite passes **474**, fails **0**, and
skips **6** optional PicoBB firmware controls out of **480** tests; exact
supplier identity executes and passes.

Focused results and the old-pin negative control are retained under
[`docs/qualification/crispbasic-corrected-adoption-20261202/`](../docs/qualification/crispbasic-corrected-adoption-20261202/).
The independently qualified editor/current-main combination is documented in
[#2078](https://github.com/CrispStrobe/brickwright/pull/2078). This supplier
candidate still requires its own final actual browser, production, emitted
asset and hosted gates; earlier editor-only or old-supplier results are not
extended to this different compiler pin. Track that final qualification in
[#2073](https://github.com/CrispStrobe/brickwright/pull/2073).
