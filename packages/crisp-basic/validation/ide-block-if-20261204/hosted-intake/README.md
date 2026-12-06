# Hosted qualification intake: PRs #80 and #81

Observed current main: `7d4e5a5e2db456eb9a9e294c439541b0afc4c173`.
PR #81 head: `d719fac81baf1fae9a06ed9562463e2ab8518062`.
PR #81 test merge: `b793b9e6cede94df328bdfaceb8fef70487c914d`; its
parents are exactly current main followed by the candidate, and its tree is
`544514f9a59f3b6ac4b21e1a4eef675388af972d`.

## Selected jobs

The unchanged auto-merge policy selects 27 jobs for `ci:compiler` plus
`ci:compact`. PR #81 has 24 successful jobs and three non-successful jobs.
PR #80 has 26 successful jobs and one cancelled Windows x64 compiler job.
These counts identify reported job outcomes; this intake does not replace the
policy's required successful initial-checkout-log validation for every job.

| PR | Job | Job ID | Reported conclusion | Observed log evidence |
| --- | --- | --- | --- | --- |
| #81 | Native compiled C on Windows ARM64 | 144680007731 | failure | 977 tests; 959 pass, 17 fail, 1 skip. All failures are exact compact-output comparisons: CRCRLF versus required CRLF. |
| #81 | Native compiled C on Windows x64 | 144680007699 | cancelled | Same 17 compact-output failures already recorded; execution reaches the 15-minute job budget before the whole suite completes. |
| #81 | Native compiled C on macOS x64 | 144680007716 | cancelled | Suite completed with 2488 tests; 2445 pass, 1 fail, 42 skip. The failure is a 5-second spawnSync ETIMEDOUT in the ASan/UBSan native-bbcsdl dim-string fixture; the job also reaches its 20-minute overall budget. |
| #80 | Native compiled C on Windows x64 | 144634574657 | cancelled | Compiler suite completes with 889 tests, 888 pass, 0 fail, 1 skip, followed by 18 additional passes; overall job budget prevents successful completion. |

All four original logs returned by the GitHub connector are preserved as UTF-8
files compressed as `.log.gz`, including their original BOM and CRLF bytes.
Decompression recovers the exact hashed original bytes. Their lengths and SHA-256
digests are recorded in `log-manifest.json`. `intake.json` preserves PR,
commit, run, check and job identity metadata. Some account/repository fields are
deliberately omitted from the compact check/run summaries.

## Compact output defect

`compileSource(source, {numericProfile: 'portable-integer'})` retains the
default `native` target. That selects the compact `host` adapter, whose
`cb_init` is empty and whose `cb_putchar` calls C stdio `putchar`.
The BASIC runtime already writes CRLF; Windows text-mode stdout adds the
second CR. The native C99 adapter already selects binary stdin/stdout/stderr.

Repair the actual compact host adapter in
`compiler-platforms/retro/host.c` and its embedded copy in
`src/compiler/compact-platforms.mjs`, preserving C89 compilation.
A conditional Windows initializer should select binary standard streams and
fail on inability to do so. Preserve the existing fixture bytes. The existing
`tests/compiler-windows.test.mjs` native 0..255 byte round-trip test supplies
a suitable independent pattern for compact-host coverage.

## Remaining qualification

A source repair needs new current-head/current-main qualification. Old green
jobs do not qualify the repaired composition. Windows x64 and macOS x64 need
enough overall job time for their observed suite durations and artifact steps.
The macOS array-errors timeout needs a fresh run or independently grounded
diagnosis; this record does not infer a runtime defect or justify weakening
sanitizer coverage.

The trusted policy requires current clean merge identity, all selected executed
jobs successful, immutable initial pinned-checkout logs equal to the current
test merge, no additional failed statuses/checks or blocking reviews, and
repeated live snapshots before merge. No mutation, retry, dispatch or merge was
performed during this review.
