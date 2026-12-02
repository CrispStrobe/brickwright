# Restore current CrispBASIC browser qualification imports

Owner: Codex CrispBASIC downstream continuation. Status: PROPOSED claim; reviewable branch preparation.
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
