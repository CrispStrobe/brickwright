# SDLIDE directory and direct-byte continuation — 3 December 2026

This evidence accompanies [PR #78](https://github.com/CrispStrobe/crispbasic/pull/78),
continuing #76's frozen `ec49f4bf516b163bdd87176fa7dba2d7b02853db`.
It preserves successful observations, original failures and rejected experiments.
An artifact build, a GUI observation and complete hosted qualification are
separate results.

## Intake and integration boundary

`intake.json` records main `a46472e`, the complete 166-branch inventory, #75/#76/#77,
and #76's original 25/26 selected successes. `intake-all-26-success.json` records
the later 26/26 success state and clean current test merge; the trusted automatic
integration job was still queued in that snapshot. Neither snapshot substitutes
for that workflow's immutable checkout and final current-base checks.

The completed trusted gate later revealed a concrete acquisition failure:
[`pr76-automatic-gate-blocked.log`](pr76-automatic-gate-blocked.log), run
`47137231666`, job `144362570723`, records the newer `gh` refusal to return
logs containing terminal escape sequences. It therefore reports all 26
checkout identities unavailable even though their jobs succeeded. This is a
log-transport compatibility defect, not permission to omit checkout evidence.
The successful test matrix and unsuccessful integration gate remain distinct.

That blocker was then resolved for #76 by supplying inert connector reads to
the **unmodified trusted policy** from `a46472e`. It made 58 fresh GET requests,
checked all 26 original job logs, repeated the mutable evidence snapshot and
reached its final head-leased merge request without an exception to the policy.
The transport intercepted that request as a proposal. After a further final
head/base/eligibility check, the same leased merge was submitted through the
GitHub connector: #76 merged as `b02dd75685aba91f65fcfc053bca9053a0338a0e`,
with the exact tested tree `22fb7cd70b9c4acd673e60600a9b1891123195ac`.
#75 is now closed and recorded merged through the included exact history.

[`trusted-pr76-qualification/summary.json`](trusted-pr76-qualification/summary.json)
and the complete evidence archive preserve the untouched policy, transport,
58 responses and 26 full logs. The proposal correctly remains `merged: false`;
[`integration.json`](trusted-pr76-qualification/integration.json) separately
attests the subsequent actual operation. No candidate policy code was executed
with merge authority. The new candidate's qualification is still separate.

The continuation also repairs the CLI adapter: both streams are captured and
only the exact known refusal on an immutable text job-log GET is retried once
with `--allow-escape-sequences`. Older clients never receive the flag. All
bytes, parser checks, current-base/head gates and status/review vetoes remain
intact. Seven new regressions include real subprocess proof of zero terminal
output. All 114 workflow tests pass; the primary-source findings and limits
are in `job-log-transport-repair.json`.

#76 contains #75's exact `1b193be` documentation history. The EM22 implementation
in #77 remains separate: no target/provider pin is changed here. A fresh audit
after its catalog addition would have 74 attempts; the present 72-attempt
receipt belongs to the existing 35-target catalog and native binary64 route.

## Direct native tokenized input

[`chooser/report.json`](chooser/report.json) identifies the unchanged `bbcsdl.bbc` bytes, original
`source-control-byte` failure at physical 59:32 and repaired display. The direct
runner now uses the original native binary loader after framing validation.
The strict text source and independent compiler policies are unchanged.

The original chooser screenshot is [`chooser/chooser.png`](chooser/chooser.png). Its observation was
intentionally stopped at four seconds after rendering; it does not prove a
selection or clean chooser exit. Isolated chooser preferences prevented its
once-daily upstream update query without modifying the source. Its separate
font dependency is not included in the SDLIDE development stage.

The fixed byte/error-record tests preserve raw UTF-8/C1/Latin-1 strings, original
records 0 and 400, caller-directory writes, resource paths, status 7 and caught
error lifetime. `chooser-independent-review.json` records independent replay.

## Verified resource staging

The new manifest pins 27 unchanged upstream files and two complete font notices.
The copied runtime receipt and manifest remain in the stage, and all added files
have explicit digests. The stage writes a new directory and preserves the
original runtime and upstream source files.

Independent review parsed both font files' actual name tables and verified the
retained permission notices. It also exposed the case-folded `runtime.json`
publication bug. The original failures and corrected 28-test stage suite are
in `stage-receipt-alias-before.tap`, `stage-receipt-alias-after.tap` and
`stage-independent-review.json`. The final implementation reserves the generated
receipt's normalized name and directory prefix on each target filesystem.

The native Linux resource gate separately stages, relocates, verifies, probes
isolated `@usr$`/`@tmp$`, starts unchanged SDLIDE with its original `-a` option,
requires a normal zero exit, and re-verifies the resources. It is selected by
the Linux x64/ARM64/ARMv7 SDL jobs. macOS/Windows profile isolation and installed
IDE execution remain separate work; a skipped host is not IDE evidence.

## Real editing lifecycle on Linux x64

[`interaction-fresh-build/report.json`](interaction-fresh-build/report.json)
records all 13 successful checks using the fresh runtime with SHA-256
`5432a4888e8272b8e66f8e3915b01a6f04c080c80a81729a329017baadc1a6f8`.
The staged receipt hash is
`416fb3e483fb97645d3619d755d90c412fed62ceac23ae48ef845aeb291e35c8`.
The source verifier and C event-helper hashes are included in the report and
match remote code checkpoint `51a3655e7f5a90ecd7a6b66965e536f6c5573c2d`.
The original SDLIDE is unchanged: 137,727 bytes, SHA-256
`9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc`.

The verifier opens a document with spaces in its path, selects and replaces its
contents using SDL keyboard/text events, and requires Ctrl+S to write the exact
independently specified 120 bytes. F9 must write byte `81` to a marker file,
print `IDE_CHILD_OK`, and produce a separately observed child exit code zero.
The original parent then renders again, processes SDL_QUIT, exits zero without
a signal, and writes its preference file. A second invocation without any
preload helper reopens the saved file, runs it through original `-r -a`, writes
the marker and exits zero. Original editor bytes and saved bytes are unchanged.

The helper injects events only in the process with the exact original SDLIDE
argv entry. A passive GNU `on_exit` observer separately matches the exact child
program path; the child consumes no injected events. The test records the
helper source/binary identity, event journal, process streams and preferences.
An independent exact-source replay against the earlier diagnostic runtime is
in [`interaction-independent-replay/`](interaction-independent-replay/report.json).

Independent review then reproduced a verifier-only lifecycle bug: an exited
parent could leave a descendant holding stdout/stderr, causing an unbounded
wait and skipped cleanup. `interaction-lifecycle-before.json` retains the
original topology. The verifier now bounds stream completion and cleans its
owned process group even after the leader exits; two regressions also cover
a TERM-resistant descendant with closed streams. The final source replay is
[`interaction-final/report.json`](interaction-final/report.json): all 13
checks pass again on the same fresh runtime. Its source identity includes the
new process-lifecycle helper. `interaction-independent-review.json` records
the independent code/evidence review and its separate successful replay.

![Original SDLIDE after saving and running the edited program](interaction-fresh-build/captures/returned.png)

The three retained screenshots are losslessly encoded PNGs of the captured
PPM pixels. `captures/conversion.json` identifies the original and PNG hashes.
The `.bas.txt` files preserve exact input/expected/saved bytes as evidence;
they do not add executable fixtures to the tracked BASIC corpus.

Two failed harness observations are also retained. The first expected-save
fixture omitted the editor's six-column margin, CRLF endings and blank final
Return record; the original `FNformat`/`FNsave` behavior determined the corrected
exact bytes. A later fast-input run lost a queued line when the editor flushed
events after Return. The driver now waits for a new rendered frame and 500 ms
between commands; the failure remains in `interaction-fast-input-failure/`.
Neither observation is described as a product repair. This evidence does not
qualify file-picker selection, debugger/add-in menus, other operating systems,
installed app packages, signing or releases.

## Build and compiler scope

The first local native/SDL attempts lacked NASM on `PATH`; their original logs
are retained. Selecting the already installed NASM executable produced fresh
Linux x64 headless and full SDL hosts. The SDL dependency prefix is the earlier
diagnostic combination of pinned headers and authenticated CI shared libraries.
It is not a same-source release dependency qualification. The successful logs
retain the actual compiler warnings and path choices.

The restricted WASM reference was reused only after all ten local build-input
digests and both actual module/WASM digests matched; `wasm-reference-reuse.json`
records that fact. It is not labelled a newly built WASM artifact.

`ide-compiler-audit.json` verifies the unchanged SDLIDE/TouchIDE blobs and records
all 72 C-emission attempts: no emitted C and 72 explicit refusals. SDLIDE first
stops at anonymous numeric structure layout; TouchIDE first stops at continued
`ON CLOSE` handling. These are first refusals, not a complete missing-feature
inventory. Native SYS/ABI, raw memory, dynamic loading and GUI/event contracts
still need bounded compiler/runtime work.

## Local regression results

| Check | Observed result | Receipt |
| --- | --- | --- |
| Portable source suite | 452 passed, no skips | `source-tests.log` |
| Native SDL suite, including relocated IDE stage | 25 passed, no skips | `native-sdl-tests.log`, `native-ide-stage-linux-x64.json` |
| Repository workflow policy | 114 passed, no skips | `workflow-tests.log` |
| Independent compiler suite | 2,091 passed, 38 explicit skips, one local LeakSanitizer/ptrace failure | `compiler-tests.log` |
| Native compiler parity | 1,433 passed, no skips | `native-compiler-parity.log` |
| Restricted WASM compiler parity | 1,324 passed, no skips | `wasm-compiler-parity.log` |
| Static corpus audit | 97 prepared, 340 emitted, 48 expected refusals, no unexpected failures; no executions | `corpus-static.log` |
| Whole-IDE compilation audit | 72 explicit refusals, zero C outputs | `ide-compiler-audit.json` |

The single compiler failure is in unchanged `compiler-debug-session` code:
LeakSanitizer explicitly reports that it cannot operate under ptrace in this
executor. Sanitizers were not disabled, and the local suite is not called
fully passing. The selected hosted compiler job remains required.

## Rejected macOS layout experiment

The two-architecture archive regression in `macos-resources-before.log` proves
the existing missing `@lib$+"../examples/..."` layout. The exploratory mapping
in remote `b98fa56cb9b950fba6968df670e3f93e10615c89` made the archive assertions
pass (`macos-resources-exploratory.log`) by putting data under `Contents/MacOS`.
Independent review rejected that as an unqualified signing/distribution layout.
It was reverted in `b7dd28662fca6907a9641dffe74983deaee36671`; the final candidate
does not retain that packaging change. The exact patch is kept as evidence.

A future app layout must preserve both `@lib$+"../examples/..."` and
`@lib$+"../bbcsdl"`, plus strict signing/resource-seal/archive verification.
The generic launcher's `main.bas` entry identity also differs from the original
SDLIDE argument parser's expected `SDLIDE.bbc`. Neither gap is hidden by the
working development directory stage.
