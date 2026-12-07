# SDLIDE's continued guard chain and procedure return

The unchanged SDLIDE source contains four IF guards at physical line 4270 and
three at 4271. The last statement is ENDPROC. The [audit](ide-audit.json)
verifies both upstream byte hashes. Every one of the 37 SDLIDE routes reaches
the first OS command, `*ESC OFF` at 14:1. Every one of the 37 TouchIDE routes
refuses its continued ON at 397:64. The two programs emit zero C.

## Execution evidence

| Check | Inputs and result |
| --- | --- |
| Seven guards | [Source and trace digests](guard-splits.json) cover all 128 truth combinations and six split positions. Both pinned interpreters and both generated C profiles produced the expected trace at each split. The clean replay at `e2d54046` records the commit and compiler hash. |
| Guard effects and ownership | [Fifteen independent programs](reference-observations.json) with byte output from native and WASM BBCSDL cover short-circuiting, outer block skips, LOCAL restoration, RETURN copyback and first-record jumps. |
| Guard error locations | [148 observations](error-locations.json) cover 37 expressions in four positions. The [numbered BASIC](error-locations.bas.gz) produces the [3,797 expected bytes](error-output.bin.gz) in both pinned interpreters and both UBSan-generated profiles. |
| Subroutine return | [Independent observations](subroutine-oracles.json) of 22 fixtures cover wrong-frame ENDPROC and FN results, error locations, handler selection and binding restoration. |
| Windows checkout on #82 | All [27 original jobs](pr82-original-jobs.json) identify test-merge `2de4b6aa`. Both Windows native C runs failed at source-file equality. The remaining 25 jobs succeeded. Commit `111c2feb` sets LF checkout for 14 compact C adapters. Clean Linux checkouts with autocrlf enabled [reproduced the failure](windows-autocrlf-before.log.gz) and [exercised the 256-byte stream test](windows-autocrlf-after.log.gz) after the repair. |

The guard and error-location matrices were replayed on the corrected source at
`e2d54046`. Further subroutine probes exposed an earlier defect shared with
ordinary inline IF. Both interpreters report error 13 at the actual ENDPROC
when a GOSUB in that invocation is still active. The implementation also
preserves error 7 for a completed FN result in the wrong frame, and the
original expression error when evaluation fails first. The generated-WASM
matrix includes an application that handles the error locally, then
successfully copies a RETURN parameter back to its caller.

The [catalog run](catalog.json) at `e2d54046` checked the 37 accepted fixture
programs across 37 routes. Full C99 profiles produced 814 C outputs. All 555
compact attempts refused the unsupported procedure/function profile. The same
run compared 101 earlier block/inline cases with the #82 repair. All 3,737
emission or refusal outcomes matched, including diagnostic locations and text.

The [targeted RETURN experiment](targeted-return-contexts.json) ran 48 contexts
on each pinned interpreter. [24 contexts diverged](targeted-return-summary.json)
after reaching the target. The compiler records the native/extended profile
boundary in its diagnostic. The [allocation replay](ownership.json) caught
one abandoned dynamic string per active CASE on the wrong return path. The
repaired generated C kept identical live allocation counts after one and
25 invocations in all 18 comparisons across the two numeric profiles.

## Compiler and repository checks

The [results](qualification.json) and [full test logs](suite-results.tar.gz)
are from Linux x64 on `e2d54046`. The native/WASM parity and executing corpus
runs verified unchanged tracked files, HEAD and interpreter binaries before
and after execution.

| Check | Result |
| --- | --- |
| Full native reference suite | 1,693 passed, zero skipped |
| Full WASM reference suite | 1,582 passed, zero skipped |
| Complete compiler suite | 2,807 passed, 39 skipped, one debugger LeakSanitizer host failure |
| Executing corpus | 97 programs, 340 C emissions, 48 expected refusals, 170 generated executions and 154 exact comparisons, zero failures. 38 unavailable interpreter/host combinations remain unexecuted. |
| Source / workflow contracts / external-corpus parity tests | 465 source passes and one skip, 114 workflow passes, 15 external-corpus test passes |
| Consumer export at the tested source | 1,515 tracked files checked, 465 source tests passed and one platform skip |
| End-user compiler CLI | Linux x64 executed the seven-guard trace and the local GOSUB recovery case in native-bbcsdl, extended and binary64 profiles. All six ELF executables returned the exact expected bytes. |

The unmodified debugger test fails on this host when LeakSanitizer attempts
process inspection under ptrace. A fresh run on the #82 repair tree reproduced
the same fatal error. The full compiler run retains that failure.
ASan/UBSan and explicit allocation counts were used for the CASE ownership
regressions. Some checks above exercise the same programs.

## Generated WebAssembly

Both selections were built from scratch at `e2d54046`. Each browser engine
ran both matrices, with separate page and worker executions. The 44 applications
common to the two selections produced byte-identical WASM.

| Selection | Applications | Node direct/worker | Independent Node-WASI | Tests / application executions per browser |
| --- | ---: | ---: | ---: | ---: |
| [With trapping](wasm-trapping.json) | 64 | 256 | 46 | 66 / 256 |
| [Standard](wasm-standard.json) | 44 | 176 | 26 | 46 / 176 |

Both include 18 logical-board profiles. Chromium 151.0.7922.34, Firefox 153.0
and WebKit 26.5 completed their respective tests with zero failures or skips.
The [trapping](wasm-receipts-trapping.tar.gz) and
[standard](wasm-receipts-standard.tar.gz) archives contain manifests, execution
receipts and the new application assets. The [focused suite](focused-receipt.json)
passed all 587 registered checks on the same compiler tree.

The candidate includes #80, #81 and #82. Integration requires all 27
selected jobs on the current head and current main under the repository's
trusted policy.
