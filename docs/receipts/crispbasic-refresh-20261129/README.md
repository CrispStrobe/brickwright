# CrispBASIC supplier refresh — baseline

The unchanged consumer at `a1260d632c7d76680f3112b51db6f0553ffd709d` pins CrispBASIC `550f8396fdb652a1a14e3635681244d2d21e59dc`. Its focused compiler, package, editor, production-driver, routing and language suite passed **31/31**, with zero failures or skips. The accompanying JSON records source identities and the complete transcript digest. These controlled checks are not production-browser execution.

The read-only repository audit records the handoff state and the unrelated aggregate history in older PicoBB WIP branches. Those branch tips remain preserved upstream.

`prepare-compiler-lock.mjs` derives the five existing compiler-lock entries from immutable supplier Git bytes, requires the selected SHA to be contained in supplier `origin/main`, and writes only with `--write`. A partial empty output left by the initial disk-exhausted attempt is not retained as evidence.

This checkpoint contains only receipts and a replay helper. It does not change the supplier pin, vendored source or compiler lock. The implementation and its qualification will follow once the corrected supplier revision is on main.

## Pre-adoption semantic comparison

The real consumer packager and editor adapter were exercised with the unchanged old lock and a temporary candidate lock for `16351f740afdac21516bb06352169a7aafff1213`. GCC 14.2.0 compiled the emitted C and the probes executed it. The old compiler errors on negative STRING$ repetition after printing the opening bracket; the candidate emits the exact empty bracket result. Numeric FN-dollar minus one prints 4 in both versions, making it a preservation control. The candidate refuses the mixed-result boundary before execution with the correct physical and BASIC line; the old compiler reaches a later runtime type error.

`semantic-probe.json` retains source text, exact compiler asset manifests, output bytes, diagnostics and C/source hashes. The replay script generates its own three BASIC fixtures and removes its temporary staged assets and executables. This is a temporary candidate comparison, not a completed vendor adoption or browser execution. The checked-in supplier pin and compiler lock remain unchanged.
