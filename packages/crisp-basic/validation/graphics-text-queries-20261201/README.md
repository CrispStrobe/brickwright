# Graphics text-query host checkpoint — 1 December 2026

Implementation starts from `main` at
`f4307b7a44b7e0ec54f5dd2de6c245ded030c56c`. The first remote implementation
checkpoint is `d8a32a9c8ccad6b95b112a6ceb03680d555941eb`, with verified Git tree
`c792eee813d7c0cebe41726fed2df50697b0c4b4`, in
[PR #32](https://github.com/CrispStrobe/crispbasic/pull/32).

## Implemented boundary

The five-i32 graphics import remains ABI version 1. Operation revision 2 adds
POS, VPOS, packed screen-character GET and byte-preserving WIDTH. Direct and
worker hosts validate guest memory and snapshot payloads; the SDL dispatcher
uses the original cursor, character and width services after preceding VDU
commands. WIDTH is limited to 65,536 raw bytes, with pending text charged to
the bounded output queue. Old or unknown SDL operation revisions fail before
mailbox access, leaving earlier byte-only work usable.

No compiler source, package.json, PLAN.md or COMPILER.md is changed. The new
BBC source emit hook remains coordinated with the active compiler work. The
new host operations are available to custom producers; this checkpoint does
not claim compiled BBC-language acceptance of the new syntax.

## Executed local checks

| Check | Result |
| --- | --- |
| Focused host/worker/SDL stream and production C cancellation tests | 37 passed; zero skips |
| `npm test` | 369 passed; zero skips |
| `npm run test:compiler` | 263 passed; 36 unavailable-toolchain skips; zero failures |
| Complete full SDL web-host rebuild | Succeeded with pinned Emscripten 3.1.64 (`a1fe3902bf73a3802eae0357d273d0e37ea79898`) |
| Actual browser launch | Blocked before any test by local socket restriction; no browser success claimed |

The local rebuilt runtime retains verified `build.json` inputs and SHA-256
digests. The JavaScript module digest is
`72735dbbee7ba601a842b1eaa5bf73509cee2f5b1d31416dd1b02877a572de3b`; the WASM
digest is `d01994322960d902867e3fb27b01c913cc2d4eef936a179936610dd849b3a5b1`.
Its source commit is the existing locked BBCSDL
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. These identify a build, not a
completed browser execution. No interpreter source or toolchain lock changed.

## Browser qualification required

The existing three-engine SDL workflow runs
`scripts/test-sdl-interaction-browser.mjs`. Each WASM target's readback case
now records 44 additional host text queries across five independent groups:
cursor and TAB ordering; text-window coordinates; Latin-1 character bytes;
packed UTF-8 and GET$ byte lengths; width/control-byte filtering, empty and
65,536-byte strings; and changed screen/font-cell metrics. Query values are
compared with separately run full SDL BASIC and fixed expected anchors.
The receipt identifies these as host-only checks, without compiler emitters.

The local Chromium executable could report its version, but startup failed
with `socket() failed: Operation not permitted`. Its failed receipt contains
zero executed tests. The hosted Chromium, Firefox and WebKit jobs are the
required execution gate. Their actual results must be recorded before this
checkpoint is described as browser-qualified.

## Continuation: actual browser transport — 1 December 2026

The host branch remains based on `main` at `f4307b7a`; compiler PR #30 is
still draft. This continuation does not change `src/compiler/`, `package.json`,
`PLAN.md`, `COMPILER.md`, the SDL C host or its build input hashes.
Implementation checkpoint
[`7f07a296454058f2e25fb4d80da45a516951a6f2`](https://github.com/CrispStrobe/crispbasic/commit/7f07a296454058f2e25fb4d80da45a516951a6f2)
adds an independent real-browser ABI gate and three-engine CI invocation.
The retained receipt identifies the final harness bytes, including its
subsequent cleanup-accounting repair and three-second deadline probe.

| Executed check | Result and retained evidence |
| --- | --- |
| Actual Firefox 153 page and worker ABI suite | **6 passed; 0 skipped**, with unchanged source inputs and no cleanup failures. [Receipt](firefox-transport.json), [log](firefox-transport.log). |
| Direct and worker host, SDL stream and production C cancellation suite | **50 passed; 0 skipped**. [Log](host-focused.log). |
| Deliberately rejected browser-context cleanup | Process exits 1; all six records report `failed`; receipt reports `passed: false`. [Probe and hashes](cleanup-rejection.json). |
| Actual Firefox full SDL reference startup | Fails at native SDL renderer creation (`exit 7`), before text queries. [Failed receipt](firefox-sdl-startup-failed.json), [log](firefox-sdl-startup-failed.log). This is an environment failure, not a passed graphics comparison. |

The browser ABI suite uses hand-encoded guest modules and custom providers.
It executes operations 1–16 on both page and worker routes, preserves signed
32-bit results and preceding output, and sends empty, NUL/high-byte and
65,536-byte WIDTH payloads twice. Mutating a provider's received bytes cannot
change the next guest request. Invalid guest pointers/counts cannot invoke a
provider, request budgets fail at the exact boundary, and cancellation ignores
both late resolutions and late rejections while allowing a fresh run. Provider
errors and real worker deadlines release their workers. Direct providers work
on ordinary pages; asynchronous graphics workers diagnose missing isolation.

The harness now includes browser-context, browser and server cleanup outcomes
in its pass decision. The negative cleanup probe uses real Firefox and closes
each context normally before deliberately rejecting that cleanup promise. It
proves that successful request assertions cannot leave a green receipt after
cleanup fails.

The earlier local socket restriction no longer prevents Firefox page/worker
execution. Its installed headless renderer still cannot create WebGL, including
with the normal software-rendering preferences. No display server is installed.
The installed WebKit lacks required system libraries. The Chromium dependency
installer is unavailable through the permitted download route. These facts do
not relax the existing three-engine SDL differential gate. Hosted runs remain
necessary for actual rendering, text-query semantics, input/audio and pixel
comparison. The full SDL harness now retains initialization exit codes and
bounded runtime messages so an environment failure is diagnosable.

Reproduce the successful transport check with the installed Playwright and
Firefox versions:

```sh
CRISPBASIC_BROWSER=firefox node scripts/test-graphics-protocol-browser.mjs
node --test tests/compiled-graphics.test.mjs tests/compiled-wasm-session.test.mjs tests/sdl-stream.test.mjs tests/sdl-graphics-cancellation.test.mjs
```

The CI job runs the same transport script for Chromium, Firefox and WebKit.
This evidence establishes browser transport behavior only. The coordinated
BBC compiler emitter and the full SDL browser comparisons remain separate gates.

## Hosted completion and compiler reconciliation — 1 December 2026

The earlier pending hosted runs have completed. The
[full SDL run 46691556137](https://github.com/CrispStrobe/crispbasic/actions/runs/46691556137)
passed all seven jobs, including native Linux x64/ARM64, ARMv7 CPU execution,
macOS x64/ARM64, Windows x64, and the complete three-engine browser gate.
The tested PR head was `fe78434129cb91c5030cd8eea34dad6c889e982f`; GitHub
executed merge commit `768838a5b49b628030af6d4729006c17131b79da`.

| Hosted browser | Full SDL interaction groups | Host text queries |
| --- | --- | --- |
| Chromium 151.0.7922.34 | 14 passed; 0 skipped | 44 for each of the two targets |
| Firefox 153.0 | 14 passed; 0 skipped | 44 for each of the two targets |
| WebKit 26.5 | 14 passed; 0 skipped | 44 for each of the two targets |

These are actual renderer, input, audio, cancellation and pixel checks, not
only the custom-provider transport gate. The text-query cases at that head
still exercised direct host calls; they did not compile the new BBC syntax.
The separate runtime run also passed all six transport groups in each engine,
but failed while uploading its browser receipts. The multiline artifact
search omitted `include-hidden-files: true`, so Actions excluded `.build`
and stopped before dependent portable/native compiler jobs could run.

[Hosted receipt summary](hosted-sdl-fe784341.json) preserves the complete
source fingerprints, runtime identities, all test statuses and host text-query
results extracted from
[artifact 15516464340](https://github.com/CrispStrobe/crispbasic/actions/runs/46691556137/artifacts/15516464340).
The downloaded ZIP matches the job's SHA-256
`ada388461e3276f0914a70610b23a3371062b6797d0c0ed1b0eb7626ce33b8b6`.
Every source input in all three interaction receipts was checked against the
Git blobs at `fe784341`; each matched its recorded size and SHA-256.

Compiler PRs #30, #34 and portability repair #35 have since merged. This
branch now incorporates `main` at
`3eafeb8e20dd346d809bd4577cd35b5f0558a540`, preserving its compiler sources
unchanged. Checkpoint
[`dc736003418eca7812ab4a62cbbd8a6776e646c4`](https://github.com/CrispStrobe/crispbasic/commit/dc736003418eca7812ab4a62cbbd8a6776e646c4)
also repairs hidden browser, portable-host and direct-target receipt uploads.
No missing-artifact error was relaxed.

The reconciled browser harness now compiles the existing 44-query fixture
for both WASM targets and executes it through the production worker and SDL
host. It requires exact interpreter output bytes, all 44 operation numbers,
source/C/WASM identities and successful display disposal, alongside the
independent host-only comparison. CI requires both `compiledTextQueries`
and `hostTextQueries` records for each target, with matching source and output
hashes. The overall 14 interaction groups are unchanged; these additional
checks are inside each target's existing readback group.

| Reconciled local check | Result |
| --- | --- |
| Production host/worker/SDL stream and C cancellation suite | 50 passed; 0 skipped; [log](host-reconciliation.log) |
| Generated-WASM integration plus compiler graphics core | 23 passed; 0 skipped (7 core and 16 actual generated-WASM tests); [log](compiled-integration.log) |
| Full query source against replayed, verified hosted SDL replies | Both WASM targets on direct and worker routes: 4 executions, 44 queries each, exact interpreter output SHA-256, exit 0 and empty stderr; [receipt](sdl-answer-replay.json) |
| Workflow guards, including required browser receipt fields and hidden-file retention | 27 passed; 0 skipped; [log](workflow-reconciliation.log) |

The generated-WASM tests cover operations 13–16, signed integer replies,
ASCII/packed UTF-8/empty screen strings, keyboard NUL distinct from screen
readback, empty/binary WIDTH payloads, repeated calls after provider mutation,
the 65,536-byte accepted boundary and 65,537-byte refusal, and conversion
failures without later argument or graphics effects. They compare independent
Node WASI execution with both public direct and worker hosts.

The four replay executions are a compiler-to-host qualification using recorded
SDL answers, not a new local renderer execution. Fresh three-engine execution
of the combined compiler/host browser fixture remains required on the updated
PR head. The older hosted result above is not relabeled as evidence for that
new source-language composition. A local broad-source/browser attempt was
interrupted by resource pressure; no passing result is claimed for that
attempt. The successful replay used the already-built pinned Emscripten 3.1.64
cache with bounded compiler parallelism.

### SDL receipt cleanup correction

Independent review found the same receipt hazard in the full SDL harness:
its case was marked passed before deferred context-close/page-error checks,
and a rejected outer browser close could prevent replacing a previous receipt.
The harness now executes all per-case cleanup inside the recorded test before
assigning `passed`, records cleanup errors and aborted cases, then aggregates
browser/server cleanup before writing the final receipt. It invalidates any
previous receipt before attempting builds or browser startup. The shared
receipt helper is included in the harness's source fingerprints.

Four subprocess regressions exercise successful teardown, injected context
close failure, injected browser close failure, and an aborted case. Success
exits 0; each failed case exits 1 and replaces a deliberately stale green JSON
file with `passed: false`. Remaining case cleanup and server cleanup still run
after an earlier failure. The [SDL stream and receipt regression suite](sdl-receipt-cleanup.log)
passed 26 checks without skips (22 existing stream checks plus these four
receipt checks). These are receipt-control regressions, not additional browser
renderer executions.
