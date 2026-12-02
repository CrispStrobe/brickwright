# Adopt the qualified combined CrispBASIC supplier

- Owner: ChatGPT, CrispBASIC supplier-adoption continuation.
- Status: CLAIM.
- Branch: `work/crispbasic-qualified-adoption-20261202`.
- Isolated checkout: `brickwright-adoption`.
- Base: `ca883d8387b59987feea87904fede9710afdca25`.

## Scope

Advance the matching CrispBASIC vendor pin and compiler lock from
`7385f4664c41188f6f75a7dbfca40a691c21ccfc` to the qualified upstream main
`8353c95b4faad6765332f9aaf2a93e8ca8860235`, merged in
[CrispBASIC #49](https://github.com/CrispStrobe/crispbasic/pull/49).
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
and its proposed claim #2060 remain separate work; reconcile their preserved
implementation as a dependency if needed instead of recreating it. Browser
probe CI lane #2068 and the historical #1974/#2042 stacks are not this lane.

## Qualification

Require exact exported file/mode identity, agreement of both source pins,
compiler and restricted-runtime package checks, and applicable generated-code,
editor, circuit, CAD and actual-browser gates. Keep failed, missing and
unexecuted hosted checks distinct from passing results; the implementation
does not land before its selected qualification passes. The claim-only commit
preserves the complete base tree and adds only this lane record.
