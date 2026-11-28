# Brickwright final-head landing gates

Read-only inventory, 2026-11-28. This is a checklist, not a declaration that the
final composed branches have passed. The parent agent owns feature/main updates
and final dependency-ordered merges.

## Audited refs and authority

| PR | Audited head | Audited base | Actual PR workflows |
| --- | --- | --- | --- |
| [#1866](https://github.com/CrispStrobe/brickwright/pull/1866) | `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331` | main `561957ce675b42f89276bb136a32b58be3dd2911` | 12 |
| [#1867](https://github.com/CrispStrobe/brickwright/pull/1867) | `a8073ac67107d3ffcc15c479fb524c92832f94c9` | board `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331` | 10 |

Both PRs were ready (not drafts), had no labels, and were mergeable but unstable.
The final composed refs must be re-read before applying this checklist. The
actual changed paths, labels, PR base and workflow definitions can enable more
jobs on a later revision.

The [Build workflow](https://github.com/CrispStrobe/brickwright/blob/3f1f9a41d6d986027b41bcec9eb29e55ac1d8331/.github/workflows/build.yml)
states that every enabled selected job must succeed before merge. Its
`full CI requested` admission step accepts the fast tier without a `ci:full`
label; its name alone does not imply the thorough tier executed. Fast code-change
PRs enable all eight unit shards, build, corpus and official Arcade authoring.

GitHub reported main as protected, but exposed required-status-check contexts and
checks were empty, enforcement level was `off`, and repository rulesets were
empty. The root agent separately confirmed repository auto-merge is disabled.
These API settings do not replace the workflow requirement or the agreed
final-head hosted build/unit/production qualification.

## Enabled jobs to require on each final PR head

| Workflow | Exact enabled job names | Board #1866 | Compiler #1867 |
| --- | --- | --- | --- |
| Build (permissive base) | `change scope`; `full CI requested`; `superseded check`; `build`; `unit (1/8)` through `unit (8/8)`; `corpus`; `Arcade numeric authoring (official build)` | 14 | 14 |
| CrispBASIC native and WASM runtimes | `Native x64`; `Native arm64`; `wasm`; `Portable CLI ubuntu-24.04-arm`; `Portable CLI macos-15`; `Portable CLI windows-2025`; `production` | 7 | 7 |
| CrispBASIC native and WASM runtimes | `Locked C99 compiler assets and editor action` | absent on board | 1 |
| CrispBASIC ARM CPU emulation | `linux-armv7 on cortex-a7`; `linux-arm64 on cortex-a53` | 2 | workflow removed by extraction; standalone repository owns this qualification |
| PXT Arcade controls | `controls` | 1 | 1 |
| CP1 browser qualification | `browser` | 1 | 1 |
| CARDIAC browser qualification | `browser` | 1 | 1 |
| debugger-focused | `contracts`; `focused` | 2 | 2 |
| 386 GUI HDD and forward-debug acceptance | `controls` | 1 | 1 |
| Rust notices | `check` | 1 | 1 |
| service-worker-browser | `service worker browser scenarios and mutations` | 1 | 1 |
| tauri | `test`; `e2e` | 2 | not triggered by current stacked diff |
| vendor-freshness | `check` | 1 | 1 |
| **Total enabled jobs at audited heads** |  | **34** | **31** |

The [board runtime workflow](https://github.com/CrispStrobe/brickwright/blob/3f1f9a41d6d986027b41bcec9eb29e55ac1d8331/.github/workflows/crispbasic.yml)
and [compiler runtime workflow](https://github.com/CrispStrobe/brickwright/blob/a8073ac67107d3ffcc15c479fb524c92832f94c9/.github/workflows/crispbasic.yml)
make `production` and all portable CLI jobs depend on `wasm`. A failure in WASM
that skips these dependent jobs leaves them unqualified. The production job must
actually build the complete editor, verify emitted interpreter/compiler/CAD
assets, and execute `scripts/verify-crispbasic-production.mjs` in Chromium.

The composition additionally moves the four real CAD physics cases into the
mandatory WASM job through accepted repair `7731525f8af163ac5d4f818d9db47f6a4f1dda77`.
Final source must preserve that explicit step and the unchanged real assertions.

## Intentional conditional skips

With no `ci:full` label, the Build workflow's broad `browser` matrix and
`fpga surface (flag-on)` are intentionally unselected. The dedicated CrispBASIC,
CP1, CARDIAC and service-worker browser jobs above remain enabled independently.
If a full-tier label is added, require every actually selected browser/FPGA
job too. Do not add labels or dispatch unrelated historical protocols merely to
fill a census.

`deploy` and `verify-gui` in Build are main-push/deploy consumers, not PR jobs.
Their PR skips are intentional. Main-push deployment evidence, if reported
after merging, must be identified separately from PR qualification.

The x86 HDD workflow's specialized inventory/font/actual jobs require explicit
owned labels or dispatch, and several are deliberately disabled. Only its
ordinary `controls` job is enabled for these unlabeled synchronize events.
The tauri SPIKE/EV3 Renode jobs likewise require dispatch inputs; their PR skips
are intentional. Nightly, release, manual-only and unmatched path workflows are
not silently promoted to PR gates.

## Existing observations establish the inventory, not final success

| Audited head | Build run | CrispBASIC runtime run | Observed unresolved failures on this old head |
| --- | --- | --- | --- |
| board `3f1f9a41` | [46185229797](https://github.com/CrispStrobe/brickwright/actions/runs/46185229797) | [46185229752](https://github.com/CrispStrobe/brickwright/actions/runs/46185229752) | Unit shards 1–7, official Arcade authoring, production |
| compiler `a8073ac6` | [46185877744](https://github.com/CrispStrobe/brickwright/actions/runs/46185877744) | [46185877636](https://github.com/CrispStrobe/brickwright/actions/runs/46185877636) | Unit shards 1–7, official Arcade authoring, WASM; production/portable jobs consequently skipped |

All other enabled workflows at those heads completed successfully. Separate
repair branches have new validation, but earlier-head, repair-branch, queued,
cancelled and skipped outcomes must not be credited to the final composed head.

## Final landing procedure

1. Re-read PR head SHA, base SHA, labels, mergeability and actual enabled workflow
   runs. Record the source head and, for a pull-request event, the checkout/merge
   commit used by the hosted jobs. Do not confuse a merge-ref SHA with a newer
   source head.
2. Require completed-successful results for every enabled selected job at that
   exact revision. Inspect each failure's actual job/step/log; do not rerun blindly.
3. Land the board prerequisite #1866 first, with ordinary reviewed ancestry. Its
   accepted board repair also preserves PR #1868 as a normal merge parent.
4. Reconcile #1867's base with the newly landed board state, retaining the exact
   185-file CrispBASIC snapshot and five-file compiler lock. If the qualified
   source/tree or effective base changes, collect the applicable new hosted
   qualification before landing #1867.
5. Read final remote main and both PR merge results. Keep main-push checks and
   physical-hardware limits separate from the PR evidence.

No feature refs, main refs, labels, workflow dispatches or PR states were changed
to produce this inventory.
