# CrispBASIC repository workflow

This guide covers builds, qualification, integration and releases. Start with
the [package README](../README.md) for running, compiling and distributing
BASIC, and the [documentation index](README.md) for detailed contracts.
CrispBASIC owns its interpreter adapters, independent C99/compact-C89 compiler,
bundlers and host interfaces; Brickwright adopts a pinned package revision.

This repository is the source of truth. Brickwright vendors it unmodified at the
`crispbasic` commit in its `vendor-pins.json` (`scripts/sync-crispbasic.mjs`,
held byte-identical by `test/crispbasic-vendor-identity.test.mjs`). The extracted
Brickwright history and the prepared switchover history remain reachable; CI
checks the imported baseline ancestry. New work is authored here and adopted
in Brickwright by an immutable commit pin.

## Routes

Use the owning guides for current platforms, toolchain prerequisites and
qualification scope. Logical boards, generated artifacts and executed targets
are separate capabilities; this workflow guide does not duplicate their inventories.

| Route | Owning contract |
| --- | --- |
| Native BBCSDL and restricted WASM sessions/CLI | [Portability](../PORTABILITY.md), [CLI](../CLI.md), [CPU emulation](../CPU-EMULATION.md) |
| Independent C99 compilation: native, MCU/SDK, freestanding, Linux and WASM | [Compiler language](../COMPILER.md), [target catalog](../COMPILATION-TARGETS.md), [MCU execution](../COMPILING-BOARDS.md) |
| Compact C89 compilation for historical-machine targets | [Target catalog and toolchains](../COMPILATION-TARGETS.md), [ACK integration](../ACK-INTEGRATION.md) |
| Full SDL native/offline web and headless bundles | [Native SDL](../SDL-BUNDLING.md), [offline HTML](../SDL-WEB.md), [headless](../BUNDLING.md), [platform matrix](../PLATFORM-SUPPORT.md) |
| Compiled WASM application host and shared SDL graphics | [Compiled WASM](../COMPILED-WASM.md), [graphics](../GRAPHICS.md) |
| Simulation and Brickwright integration | [Simulation](../SIMULATION.md), [logical boards](../BOARD-TARGETS.md), [Brickwright](../BRICKWRIGHT.md) |
| PicoBB interpreter on RP2040 | [PicoBB firmware/library route](picobb.md) |

The [active plan](../PLAN.md) and [shared roadmap](ack-em-roadmap.md)
scope future EM and 64-bit work. Those planned routes do not change the
qualification and integration policy below.

Native execution keeps host access. The restricted session WASM backend has no
filesystem, process, network, native-call or arbitrary JavaScript interface.
The full SDL browser bundle has its separate upstream virtual filesystem and
supported SYS-wrapper contract, recorded in the bundle manifest.

## Build and test

Run these from the repository root. The build scripts fetch the exact BBCSDL
commit recorded in `upstream.lock.json` and verify the SHA-256 of every input.

```sh
npm test                    # source, CLI options, simulation contract; no build needed
node --test .github/tests/*.test.mjs # upstream repository CI contracts
node .github/scripts/check-vendor-export.mjs # exact tracked consumer export at HEAD
npm run build:native        # .build/crispbasic-native
npm run test:native
node bin/crispbasic.mjs examples/structured.bas --json

EMCC=/path/to/emcc npm run build:wasm   # Emscripten 3.1.64, the validated version
npm run test:wasm
npm run test:parity         # both backends against fixed expected bytes
npm ci --ignore-scripts && npx playwright install chromium
npm run test:browser        # real browser workers
```

To repeat a single SDL interaction group against an existing SDL web pack
with matching sources, select part of its case name.

```sh
CRISP_BASIC_SDL_INTERACTION_CASE='OS commands and host values' npm run test:sdl-interaction:browser
```

The focused run compiles or reuses only the WASM fixtures requested by the
selected cases. It writes their build identities and test results to
`sdl-interaction-<engine>-focused.json` in `.build`. The hosted qualification
requires the full case list.

The opt-in interpreter debugger check exercises `TRACE STEP`, single-step,
continue, Stop, and disposal while paused in the full SDL browser runtime.

```sh
CRISP_BASIC_SDL_INTERACTION_CASE='SDL interpreter portable debugger' npm run test:sdl-interaction:browser
```

For a compiled browser SDLIDE and a revision-3 interpreter debugger pack,
add `--debug` to the [SDLIDE replay](ide-compiler-roadmap.md#full-browser-builds)
to drive its debugger through the editor controls and inspect paused variables.
Use `--profile` with an SDL web pack supporting `interpreterProfile.version` 1
to check elapsed time and statement counts through the Profile Program menu.

The integration tests that import Brickwright's generator, GUI adapter and
packaging code live in Brickwright (`npm run test:crispbasic-integration` there).
The portable `npm test` suite includes release-asset integrity checks. The
release-event and hardware-selection policy checks live under `.github/tests/` with the workflow they
inspect; native and CPU-emulation CI run them explicitly. Brickwright's unchanged
vendor policy excludes `.github/`, so its package tests remain self-contained.
Both CI routes also export the committed package under the consumer's exact
`.github/` and `tools/` exclusions, verify every exported Git blob and mode,
create a local index for the tracked BASIC census, and run its real `npm test`.

## CI

Ordinary branch pushes and unlabelled PRs run the baseline source/contract,
imported-history and board-catalog checks. Expanded jobs are selected explicitly:

| Request | Expanded scope |
| --- | --- |
| PR `ci:compiler` | Native, WASM, portable CLI, actual macOS/Windows C compilation, CPU-emulation and SDL bundle jobs |
| PR `ci:hardware` | WASM prerequisite and compiled MCU board jobs |
| PR `ci:full` | Every host/runtime, MCU, SDL, direct target and compact CPU job |
| PR `ci:targets` | Direct SDK, Linux, WASM and RISC-V targets plus all compact CPUs |
| PR `ci:sdk`, `ci:linux`, `ci:wasm`, `ci:riscv32`, `ci:compact` | Only the named direct or compact target family |
| Manual dispatch | Selected workflow's expanded jobs; `release_dry_run` only stages assets |
| Version tag push | Main `ci.yml` qualification and release publication gates; CPU/SDL workflows have separate selectors |

Add `ci:full` once to a ready PR to request the complete platform qualification.
Existing labels also select their tiers on new commits, reopening and marking
ready for review. Expanded PR jobs wait while a PR is a draft; ordinary source,
history and board-catalog checks still run. An explicit workflow dispatch can
qualify a draft revision. Direct workflow dispatch retains its `suite` selector.

Label events select only the incoming label's tier. Each label has its own
concurrency group, separate from source-update and manual-dispatch groups, so
adding documentation or another tier cannot cancel active qualification. A
newer run can replace an older run in the same group. An older label-triggered
run may finish after a new commit; integration must require the actual current
candidate's executed jobs. The label is a scheduling request, never evidence.
The [workflow policy regressions](../.github/tests/release-workflow.test.mjs) exercise these
selection, dependency and cancellation contracts. A source-only run or skipped
job is not target-execution evidence.

- [`ci.yml`](../.github/workflows/ci.yml): native x64 and ARM64 builds and tests, the
  Emscripten WASM build with WASM, parity and Chromium tests, and portable CLI
  qualification of the built WASM on Linux ARM64, macOS ARM64/x64 and Windows
  x64/ARM64. Separate native compiler jobs build and execute real Mach-O
  applications on both macOS CPUs and PE applications on Windows x64. It also
  verifies the extracted baseline remains in history, and checks the generated
  board-target catalog against bw-board at the `pins.json` commit. On a `v*` tag push
  it publishes the qualified WASM runtime, a separate CrispLib-enabled WASM
  archive, the IDE packages for macOS, Linux and Windows on x64 and ARM64,
  and both Linux desktop SDKs with their install receipts.
  `SHA256SUMS` covers the complete release. The `release_dry_run` dispatch
  stages the same assets as an Actions artifact without publishing.
  The independent compiler runs against native and binary64 interpreter
  references. Board jobs require ten firmware fixtures, each run from two
  cold boots in the real Brickwright AVR/RP2040 adapters, with GPIO/UART checks.
- [`cpu-emulation.yml`](../.github/workflows/cpu-emulation.yml): ARMv7 and AArch64
  cross-builds whose real native test suite runs under QEMU.
- [`direct-targets.yml`](../.github/workflows/direct-targets.yml): complete SDK firmware
  packaging, Linux and WASM execution, and the generic RV32IMAC loader image
  with two executions in the pinned 4 MiB console machine.
- [`compact-targets.yml`](../.github/workflows/compact-targets.yml): actual direct C89
  builds and independent CPU execution for the compact targets, including the
  expanded KIM-1 monitor and the standalone ZX Spectrum ROM.
- [`sdl-bundles.yml`](../.github/workflows/sdl-bundles.yml): full SDL native x64/ARM64 and
  ARMv7-under-QEMU execution, plus complete offline HTML builds and actual
  isolated Chromium graphics/audio/input/file/byte comparisons. It uploads
  matching runtime packs and single-file sample applications.
- [`linux-desktop-sdk.yml`](../.github/workflows/linux-desktop-sdk.yml): manual
  verification of one Linux desktop SDK target. The selected native job
  builds reproducible archives, runs the integrity checks and installs the
  archive offline. It uploads the archive and install receipt together.

The integration checks that stay in Brickwright cover the GUI packaging, the
generator round trips, the controller profiles, CAD physics and the production
editor build.

### Automatic integration

[`auto-merge.yml`](../.github/workflows/auto-merge.yml) reacts to completion of the six
automatic qualification workflows. It runs the
[merge policy](../.github/scripts/auto-merge.mjs) from the trusted default-branch revision,
with no candidate checkout or artifact execution. GitHub does not trigger a
workflow from an Actions-created `check_suite` completion, so this uses
[`workflow_run`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run).

A same-repository, non-draft PR to `main` can merge only when its current head
and current base have complete, successful PR qualification. The policy requires
the three baseline jobs and every expanded matrix job selected by its existing
`ci:*` labels. Changes outside Markdown require `ci:compiler` or `ci:full`;
Markdown-only changes may use baseline qualification. Labels select work but
never stand in for executed checks. Missing, skipped, neutral, failed and pending
required jobs cannot satisfy a gate. Manual release and macOS distribution
signing workflows are not automatic integration requirements.

The policy reads every page of PRs, changed files, runs, jobs, additional checks,
commit statuses and reviews. It keeps workflow identities separate when job
names overlap and status publishers separate when context names overlap. It
reads all captured attempts so a failed-job-only retry retains successful
siblings, and preserves earlier execution when an unrelated label merely skips
a job. One explicit exception excludes a cancelled `ci.yml` `release`
placeholder on a PR when it has no assigned runner, an empty step list and
valid identical start/end timestamps. That job is selected only by tag pushes
or manual release dry runs; GitHub can cancel its unscheduled placeholder when
replacing a PR run. This exclusion supplies no qualification and cannot clear
an earlier executed failure. Actual release failures, cancellations with any
execution or incomplete metadata, all selected jobs, unknown jobs, workflow
failures and independent checks retain their existing vetoes.
An active reviewer request for changes vetoes integration until that
reviewer's later approval or dismissal; comments and pending reviews do not
clear it. The policy validates the test-merge parents and binds every selected
successful job to that exact merge commit using its immutable checkout log.
GitHub can update an older run's PR/base association when a stacked PR is
retargeted, so that association alone is not evidence of the tested base. The
first pinned checkout must identify this repository, fetch and check out the
correct PR merge ref, and report the current test-merge SHA. Later SDK checkouts
and candidate output cannot supply this identity. Missing, expired, malformed
or over-32-MiB logs leave the gate unqualified; the policy reads inert text and
never executes downloaded content. Both GitHub CLI output streams are captured.
If a newer CLI refuses terminal escapes in a job log, the policy retries only
that exact read refusal once with `--allow-escape-sequences`; older clients do
not receive the new option. The captured bytes still pass the same checkout
proof parser, without escape removal or log printing. Successful siblings from a
failed-job-only retry must each satisfy the same check. Parsed completed-job identities are
cached only within one invocation, while run/job states and all other gates
are read again in the second preflight.

The policy repeats qualification and checks head, base, labels, draft and hold state again
immediately before submitting a head-SHA-leased merge. `hold` and `do-not-merge`
prevent integration. A missing gate produces a waiting reason and no mutation.
Completion of an external check or status, review resolution, or removal of a
hold after the last watched Actions run does not trigger this workflow. Use its
manual dispatch to evaluate those changes against the same qualification policy.

Only one PR merges per invocation; a base advance requires fresh qualification
against that base. GitHub's REST merge endpoint offers a head-SHA lease, not an
atomic base-SHA lease. The final base check reduces the race with a concurrent
external merge but cannot eliminate it. Repository merge queues or enforced
branch protections would be needed for that additional guarantee. This workflow
does not change repository protections, dispatch qualification, or publish a
release. Its behavior and workflow-matrix inventory are covered by
[mock API tests](../.github/tests/auto-merge.test.mjs).

## Verify the source package before a release

```sh
npm run verify:release -- --json --require-clean-git
npm run verify:release -- --version 0.2.0 --require-changelog --require-clean-git
```

The verifier checks package metadata, legal documents, every advertised
entry point, and the shared runtime version module against npm's dry-run file
inventory. It refuses omitted exports or documents, empty required files,
invalid SemVer, and leaked build, cache, or environment files. An explicit
`--version` requires a matching heading when the changelog exists.
`--require-changelog` also requires the document.
`Unreleased` does not satisfy a requested version heading.

The inventory runs with lifecycle scripts disabled and a temporary npm cache.
It is a source-package check, not a build or a signed-artifact qualification.
The ordinary `npm test` gate includes its regression tests, including fixtures
whose `.npmignore` excludes advertised files. Successful inventory validation
does not publish a version, tag, package or release. The hosted gates and asset
staging below remain required for a release cut.

## Cutting a release

1. Prepare the version and matching changelog on `main`, then run the
   [source-package inventory check](#verify-the-source-package-before-a-release).
   Replay the [native file-record tests](../tests/compiler-file-record-native.test.mjs)
   with the pinned headless BBCSDL build. They exchange files in both directions
   and check exact bytes after mixed byte and record writes.
2. Dry run: `gh workflow run ci.yml --ref main -f release_dry_run=true`. Check
   that the `release` job is green and that the `crispbasic-release-<sha>`
   artifact holds the IDE packages for all six targets, the flat WASM
   files, `crispbasic-wasm-crisplib.tar.gz` and `SHA256SUMS`. It also
   holds `crispbasic-linux-x64.tar.gz`, `crispbasic-linux-arm64.tar.gz`,
   both SDK install receipts and `verify-linux-sdk.mjs`. The two Linux
   IDE jobs build and verify these SDKs from their existing SDL builds.
   The rehearsal also checks the source package and changelog. It retains the
   Linux native, WASM and portable CLI gates and all six IDE builds. The
   standalone macOS and Windows compiler jobs and the compiled board jobs
   run on tag pushes and ordinary full qualification dispatches. A dry run
   dispatched against an existing tag stages assets without publishing.
3. Tag that same commit and push the tag:
   `git tag -a v0.1.0 -m "CrispBASIC 0.1.0" <sha> && git push origin v0.1.0`.
   The tag run rebuilds, qualifies and publishes the release. It refuses a tag
   that differs from `v` + `package.json` `version`. Versions with a SemVer
   prerelease suffix are published as GitHub prereleases.
4. Consumers pin each asset by its `SHA256SUMS` line.


## Licence

CrispBASIC's own code is under the BSD 3-Clause licence ([LICENSE](../LICENSE)).
The interpreter is BBCSDL, under the zlib licence. Its unmodified notice is
[native/BBCSDL-LICENSE.txt](../native/BBCSDL-LICENSE.txt). The build patches
generated copies of the upstream source; these are marked as modified and
recorded in `native/patch-upstream.mjs` and `wasm/patch-upstream.mjs`. The
compiled WASM also contains Emscripten runtime and library code, whose notices
are kept in [wasm/licenses/](../wasm/licenses/). The full account is in
[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).

References to BBC BASIC describe language compatibility. No endorsement by the
BBC or by the upstream author is claimed.
