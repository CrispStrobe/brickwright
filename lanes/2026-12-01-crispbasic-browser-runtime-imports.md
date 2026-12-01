# Restore current CrispBASIC browser qualification imports

Owner: Codex CrispBASIC downstream continuation. Status: PREPARED on review branch; main claim remains unmerged.
Base: e529507670cd9614d7a725aadf72d068d0c0481c.
Implementation branch: work/crispbasic-downstream-reconcile-20261201.

Scope: `scripts/verify-crispbasic-browser.mjs`, its focused test helper if
needed, and `test/crispbasic-browser-harness.test.mjs`. Serve the exact current
ACK EM and EMVM validator modules needed by the actual BASIC editor imports
in the focused browser qualification server. Preserve production runtime,
compiler, supplier pins, editor routes and all existing qualification checks.

The BBC/ACK boundary is already merged as #2039. Main also integrated the
compiler/runtime adoption and SDL Controller work through #2051, #2052 and
#2054. Old stacked #2042 remains separate; its whole integration branch is
not this change's base.

Qualification: demonstrate that the current production ACK imports resolve to
missing HTTP assets before the repair, then verify the exact delivered source
bytes and MIME type with the actual browser-server handler, including missing
and unrelated paths. Re-run the BASIC browser-shell source/method tests. Record
actual browser execution separately from HTTP/module qualification.

## Prepared result

The existing server returned HTTP 404 for both imports resolved from the
production ACK module. The shared server handler now serves those two exact
validator files with their unchanged bytes and JavaScript MIME type. Other ACK
assets remain outside this focused gate. Existing source-module and prefixed
compiler/interpreter routes retain their traversal and method checks.

All 25 browser-shell and actual HTTP regression checks passed without skips.
They cover the two production imports, exact response bytes, HEAD, unrelated
assets, POST refusal, path traversal, authored documents and compiler/Run
ownership. JavaScript syntax and diff checks passed. This is HTTP and source
qualification, not execution of the full browser GUI.


Firefox 153.0 also loaded the actual ACK route module, both runtime validators
and the pinned source-to-C compiler through this shared HTTP handler: 18
successful HTTP responses, no page errors, native C output with no embedded
interpreter and no diagnostics. This small module probe does not mount React,
the production GUI, SDL, or a compiled guest. The exact source fingerprints and
scope are saved in
`docs/qualification/crispbasic-browser-runtime-imports-20261201/firefox.json`.
