# Unchanged SDLIDE: native package continuation

Status at this source checkpoint: implementation and repaired local Linux
qualification complete. The first #79 hosted attempt exposed a process-table
validation defect; its original failure and narrow repair are retained below.
The repaired head requires its own current-head/current-main hosted gate. This
directory preserves successful runs, original failures, independent review and
the exact boundary of each result.

## Repository reconciliation and qualification

The continuation began at frozen PR #78 head
`9d802f3497dc347d0bfa4a6e320c2103281eda3b`, with main at the #76 merge
`b02dd75685aba91f65fcfc053bca9053a0338a0e`. PLAN, the shared roadmap, recent PRs
and all 166 remote heads were read before implementation. The
[intake inventory](intake/remote-heads.json) preserves that snapshot. New work
was saved separately in PR #79, initially stacked on #78, at remote checkpoints
`6fff688ce47f6513697e9b31e2beb6da6a48ff86` and
`7a5253bcb192b676c6eb82485d340443f0411312`.

All 26 selected #78 jobs subsequently passed, and their original immutable logs
identify test merge `27a745e623ad7e52375c08ea711e4d0e04261d60`, tree
`e6c3e9c7d1535955ba2f2c01ea5751ffe8d24d9c`, against historical main `b02dd756`.
During that qualification, #77 merged independently as actual main
`8f705a6630ce8d3eb77e12cefaecfeae9452aefa`, with ordered parents `b02dd756`
and `2eab983e1f014bcc2098c0978de67ee7b41eac72`. GitHub's #78 base fields remained
stale. The unmodified trusted policy read live main and correctly refused
integration. The [complete historical proof and rejection](pr78-qualification/README.md)
retain every selected checkout, the original NASM DNS failure and successful
retry, and the actual main advance. No old-base success is promoted to current
eligibility.

The package continuation incorporates actual #77 main and exact #78 ancestry.
Its selected gate is `ci:compiler` plus `ci:compact`: 27 jobs including the new
EM22 route. Qualification uses the byte-for-byte policy from trusted main;
the candidate retains #78's separately tested GitHub CLI log-read adapter
repair without changing qualification predicates. Provider pins, independent
compiler implementation and the EM target contract are not modified by the
packaging work.

The [first #79 hosted attempt](hosted-first-head/README.md), at `7ace3583`,
successfully built the Linux SDL host but failed one of 39 native tests during
verifier cleanup. Its scanner rejected a valid unrelated kernel-process record
with group/session zero. The retained synthetic reproduction establishes that
rejection; the hosted log did not print the offending raw record. The repair
accepts those valid records and excludes them from ownership discovery, while
requiring positive owned groups and rejecting nonpositive group IDs before
signaling. All seven focused regressions and the real native-launcher cleanup
replay pass. Fresh hosted execution remains necessary; successful first-head
jobs cannot qualify the repaired head.

## Package contract

`stage:ide` retains the bounded inventory of 27 unchanged upstream resources and
two embedded font notices. New `bundle:ide` accepts only that exact checked-in
manifest and a verified current native runtime. It compares the original base
receipt, full expected staged inventory, every resource hash, executable flags
and the receipt read by the package writer. Old launchers, corrupt or missing
resources, extra inventory entries, symlinks and collisions are refused before
output replacement.

The native binary-entry contract preserves the original tokenized
`examples/tools/SDLIDE.bbc` bytes and literal filename. The descriptor lives in
its own `crispbasic/entrypoint` namespace. The unchanged editor parses arguments
relative to that filename; a generic `program/main.bas` replacement did not
honor its original automatic quit behavior. Generic text applications retain
their existing source preparation and asset namespace.

Linux IDE packages use a subreaper and an owned runtime process group, retaining
the extracted runtime until descendants finish and preserving the editor's
exit status. Windows implements the corresponding lifetime through its Job
Object active-process count. Ordinary text applications retain their previous
lifetime. The original Linux installed-package failure, in which a child could
no longer read a resource after its editor exited, is retained beside the
passing repair.

The macOS IDE layout places native code under `Contents/MacOS`, BASIC libraries
and examples directly under `Contents/Resources`, and one validated relative
link `Resources/bbcsdl -> ../MacOS/bbcsdl`. The ZIP/signing implementation accepts
only that generated link to its included executable target. Native assembly
creates the real link before sealing, then verifies it after signing and after
archive extraction. The [design and focused checks](macos-layout/README.md)
record the source and platform contracts. Generic runtime subtrees remain under
`Resources/runtime`, except libraries which require `Resources/lib`.

## Executed Linux evidence

The final package is **5,406,814 bytes**, SHA-256
`d194f0239c666838c1274753643aef2f2257d0b462b7d0e43427261ba1cae8f7`.
The fresh runtime is SHA-256
`62a4aac56ea2a2d09266bb7ea25bc166d7d25885cb9226432b6e6dbd19cd342c`.
Original SDLIDE remains **137,727 bytes**, SHA-256
`9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc`.
The [package receipt](validation/linux-package-final.json),
[stage receipt](validation/linux-stage-final.json) and
[final interaction report](linux/gui-package-kernel-fix/report.json) bind those bytes.

The final relocated package passes **16 checks**. Before input injection, the
verifier proves the actual editor's ancestry, executable, original BASIC bytes
and all 48 extracted runtime resources. It opens a filename containing spaces,
types replacements using public SDL text/key events, saves independently
specified exact bytes with Ctrl+S, runs with F9, observes file/stdout markers and
the generated child's actual exit status zero, and captures the responsive
editor afterward. Normal quit writes preferences and cleans extraction. A
second invocation uses no preload helper, reopens and runs the saved file,
then cleans extraction while preserving application bytes.

The [interaction record](linux/gui-README.md) retains the earlier direct-stage
13-check result, the earlier 16-check package, the final replay after lifecycle
repair, raw process streams, events, saved bytes and lossless screenshots with
original PPM archives. Raw diagnostic BASIC inputs are retained as `.bas.txt`,
with unchanged byte hashes and original execution paths, to distinguish them
from application fixtures in the default independent compiler corpus.

The separate installed-package test removes the input stage, relocates the
executable, poisons inherited launch overrides, uses isolated preferences and
an empty PATH, and repeats the original automatic run/quit path. Its child
delays a bundled-resource read until after editor exit. The expanded native SDL
suite passes **39 tests, zero skips or failures**; see
[the repaired-source log](validation/kernel-fix-native.tap).

## Original failures and independent review

| Observation | Repair or disposition |
| --- | --- |
| Generic bundle did not honor unchanged SDLIDE's original `-a` identity | Preserve original binary filename with the explicit entry contract. Original timeout retained. |
| Child read failed after automatic editor exit | Keep extracted resources until owned descendants finish; preserve parent status and signal behavior. Original missing-resource failure retained. |
| Staged executable flag `"yes"` passed a truthiness comparison but emitted a nonexecutable file | Require Boolean flags and the actual executable runtime flag. Fixed tests also preserve existing output on refusal. |
| Flattened generic macOS resources collided with descriptor/application paths | Preserve the generic runtime namespace, with only the required library mapping. Both architecture fixtures retained. |
| This executor lacks `/proc/PID/task/PID/children` | Inspect only executables in the verifier's own extraction prefix, then prove PPid ancestry and identity. Original discovery failure retained. |
| A TERM-resistant child in a separate runtime group survived verifier cleanup | Track PID/start-time identity and owned ancestry, rediscover during grace, and escalate nested groups before the wrapper. Four lifecycle tests and an actual-launcher replay pass. |
| Hosted Linux cleanup rejected an unrelated kernel-process record with group/session zero | Accept the valid record but exclude it from owned-group discovery; keep positive ownership and final signaling guards. The original 38-pass/one-failure job and unchanged before/after regressions are retained. |
| A longer local replay path made F9 fail with an unterminated shell quote | The pinned runtime's `RUN` command buffer copied only 259 of 269 command bytes. The identical package/verifier passes all 16 checks using a shorter output path. This remains an upstream command-length limit. |
| A trial under `/dev/shm` emitted `No room` or timed out | A bounded probe proves the pinned runtime classifies `/dev`-prefixed files as device channels. Ordinary `/tmp` execution passes unchanged tests. This remains a runtime path limitation, not a product fix. |
| Raw GUI `.bas` evidence was included in the independent compiler's default application census | Preserve the exact diagnostic inputs as `.bas.txt`; no compiler, corpus rule or assertion was changed. The original source-suite failure is retained. |
| Initial local build exhausted the workspace | Retain the original ENOSPC output and successful diagnostic rebuild. Only this task's scratch outputs were relocated. |

The [independent review](review/README.md) contains original reproductions,
before/after source hashes and unchanged focused regressions: 14 stage/namespace
checks and four lifecycle checks pass. The actual-launcher failure replay now
returns editor status 23, closes its streams and leaves no owned descendant.
The later [kernel-process repair](review/kernel-process/) adds three portable
identity fixtures: the unchanged new tests first reproduce six passes and one
failure, then pass all seven after the repair. Its repeated real-launcher probe
preserves editor status 23, closes streams and leaves no live descendant.
The [device-path probe](validation/native-shm-path-probe/README.md) preserves the
runtime identity, same-inode comparison and bounded raw streams.

## Local validation and current compiler boundary

The repaired [source suite](validation/kernel-fix-source.tap) passes **465 tests**,
with **one explicit native-macOS codesign/ditto skip** and no failures. The
[workflow contracts](validation/workflow-kernel-fix-path.tap) pass **114/114**
after shortening the hosted GUI output path and its matching artifact path.
The static corpus prepares 97 programs, emits C in 340 profile attempts and
records 48 expected refusals with zero unexpected failures; this is static
analysis, with no execution claim. Complete source, exact consumer export,
workflow and static-corpus receipts are retained under `validation/`.
The source suite includes the actual native
descriptor, Linux lifetime and portable macOS archive regressions. Native macOS
codesign/ditto is explicitly skipped on this Linux host. Raw evidence attributes
preserve original line endings and byte streams across platform checkouts.
The earlier exact consumer export verifies **1,203 files** from source tree
`5a892a0f80325d4a3496938cf9e7e6575f446f62`, then passes the same **462 tests**
with the same single native-macOS skip. It excludes only the established
`.github/` and `tools/` prefixes and verifies each exported Git blob and mode.
Its later receipt/documentation commit changed no implementation or test inputs;
the export log explicitly identifies its tested tree. The repaired exact
[consumer export](validation/kernel-fix-consumer-export.log) verifies **1,274 files**
from tree `a3cfb4874a160939717b21c05999504be0d7b6d7` (remote commit
`23ea97e1c518075f985877f1d489856d9b88bf34`), then passes **465 tests** with the
same single native-macOS skip. The [repair summary](validation/kernel-fix-summary.json)
binds the logs, current source hashes, package replay and original hosted failure.
The later receipt-only commit adds this log, summary and documentation; no
implementation or test inputs change after that export.

Actual #77 main expands the catalog to 36 targets. The refreshed unchanged-source
[IDE audit](validation/ide-audit-current-main.json) attempts both IDEs on all 36
targets plus native binary64: **74 attempts, 74 explicit refusals, zero emitted
C**. SDLIDE first refuses the numeric/anonymous structure field at
`DIM pal{0%(15)}`; TouchIDE first refuses its continued `ON CLOSE` handler.
These are first diagnostics, not a complete missing-feature inventory. No
independent whole-IDE compiler implementation is claimed.

## Hosted selections and limits

The existing Linux x64 SDL job selects the complete stage/package/16-check GUI
replay and retains the actual package and outputs. Native Linux x64 and ARM64
select installed startup/run/cleanup checks; ARMv7 keeps its QEMU stage check,
with packaged child execution explicitly separate. Desktop jobs select actual
stage integrity, Windows process/job lifetime, native macOS signing, link seal
tampering and archive relocation checks. They also retain actual IDE packages
and stage/package receipts. Candidate CI artifacts are not durable releases.

The local build uses the documented diagnostic prefix: pinned headers and
previously authenticated CI shared libraries. It does not establish a
same-source dependency release build. GUI evidence uses Linux offscreen/software
SDL rendering and command-line document opening. Native window-manager and
file-picker behavior, debugger/add-ins, concurrent instances and full IDE
interaction on macOS, Windows, ARM or browsers require separate qualification.
The pinned Linux runtime also retains its 259-byte `RUN` command-copy limit;
deep installation or temporary paths can prevent the unchanged editor from
launching a child. The retained failed replay and shorter-path success document
that boundary without changing runtime bytes or weakening checks. The hosted
checkout's original output path would produce a 261-byte command, dropping its
async suffix; `.build/ide-gui` reduces it to 229 bytes. That hosted GUI step was
skipped after the original cleanup failure, so this is a source-based bound
calculation, not an additional observed hosted failure.
Developer ID/notarization, native mobile recipes, optional resource closure and
versioned delivery remain open. The [IDE guide](../../docs/ide-build-status.md)
provides native M1 build/stage/package commands and these boundaries.
