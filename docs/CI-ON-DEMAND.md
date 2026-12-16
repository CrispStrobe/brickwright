# CI policy: critical by default, everything else on demand

The account shares one GitHub Actions runner pool across every CrispStrobe
repository. Each queued job delays every lane, so the rules are:

## 1. What runs automatically on a pull request

| Workflow | Runs on every PR (that touches its paths) |
| --- | --- |
| Build (permissive base) | `scope`, `basic` source checks, `guard` |
| CrispBASIC native and WASM runtimes | `wasm` (CAD physics owner) and `production` (compiler optimizer owner): required by `test/crispbasic-cad-ci.test.mjs` and `test/crispbasic-compiler-webpack-ci.test.mjs` |
| debugger-focused, cycle-core-qualification | `contracts` (dependency-free, under a minute) |
| Static checks | vendor-freshness, Rust notices, 386 GUI `controls`, reference-qualified `controls` |

Everything else waits for a label.

## 2. On demand: labels

| Label | Runs |
| --- | --- |
| `ci:full` | every tier and every area below |
| `ci:build` | Build fast tier (unit shards, build, corpus) |
| `ci:browser` | Build thorough tier (browser shards, FPGA surface) |
| `ci:compiler` | Optional compiler qualification (CrispBASIC compiler/native/portable CLI on macOS and Windows, ACK CP/M, BASIC oracle) |
| `ci:crispbasic` | CrispBASIC `compiler`, `native`, `portable-cli` |
| `ci:cardiac` | CARDIAC browser qualification |
| `ci:cp1` | CP1 browser qualification |
| `ci:cowgol` | Cowgol EM integration |
| `ci:debugger` | debugger-focused `focused` |
| `ci:cycle-core` | cycle-core `qualify` |
| `ci:arcade` | PXT Arcade controls and Linux Arcade AOT package qualification |
| `ci:service-worker` | service-worker browser scenarios |
| `ci:tauri` | tauri `test` and `e2e` |
| `ci:robot-model` | Robot model WebKit comparison |
| `ci:spike` | SPIKE Linux package exercise; SPIKE runtime release build (no publish) |

Adding a label starts its workflow for the current head; a label that is
already present also applies to later pushes. Only the label just added runs,
so adding `ci:tauri` does not restart CARDIAC. Label runs use their own
concurrency group and never cancel a code run. Workflows whose concurrency is
sealed (`crispbasic`, `debugger`, `cycle-core-qualification`) have no label
trigger: add the label, then push, or use `workflow_dispatch`, or (for
CrispBASIC) add `ci:compiler`.

Request a label when your change needs that evidence before merge. A merge to
`main` still runs every workflow, so nothing is lost; it is only found later.

## 3. Batch merges to main

Every push to `main` runs the full suite and deploys. Within each workflow one
`main` run is active and only the newest push waits; older pending runs are
replaced. To keep that queue short:

- Merge related PRs together, not one at a time. Prefer one integration PR
  per area (Machines, Code IDE, Cowgol, ACK, CrispBASIC) that collects the
  small PRs of that area.
- Do not push to `main` directly for follow-up fixes; add them to the open
  integration PR of the area.
- Docs-only and ledger commits carry `[skip ci]`.

## 4. Fold PRs into each other

Before opening a PR, look for an open PR in the same area
(`gh pr list --search "<area>"`). If one exists, push your branch onto it (or
merge your branch into its head) instead of opening another PR. When folding:

- merge current `main` into the integration branch first;
- resolve conflicts once, in the integration branch;
- close the folded PRs with a comment naming the integration PR and the
  commit that contains them, and cancel their queued runs.

Push in batches as well: commit locally while iterating and push when the
change is ready for evidence. Every push to a PR branch cancels the previous
run of each workflow, but the cancelled run has already used runner time.

## 5. Before you push: cheap local checks that save a CI cycle

A failed hosted run costs hours when the runners are busy (2026-12-09: about
52 jobs per integration run, most of them queued). Check these locally first:

- **First-load weight.** A change to imports in `overlay/scratch-gui/src`
  can drag a module into the eager bundle. Build
  (`cd packages/scratch-gui && nice -n 19 env NODE_ENV=production BW_ENABLE_CAD=1 npm run build`,
  about two minutes), then run `node scripts/verify-boot-payload.mjs`. CI's
  toolchain measures about 7 KiB gz more than macOS, so stay that far under
  `EAGER_GZ_BUDGET_KIB`. Never raise it; load at the point of use instead.
- **Mergeability.** GitHub runs no `pull_request` workflow while a PR
  conflicts with `main`, and nothing says so on the PR's checks. After a push,
  run `gh pr view <n> --json mergeable`. If it is `CONFLICTING`, merge `main`
  first; otherwise the run you are waiting for never starts.
- **Labels last.** Iterate with the default critical jobs. Add `ci:full` or
  other `ci:*` labels once, when the change is ready for its final evidence.
- **Hold main while an integration PR lands.** Every merge to `main` can
  make the open integration PR conflict and restart its run. When a lane file
  announces a landing (for example a push freeze), keep merges on your
  branches until it says the PR has landed.

A pending `main` run is already replaced by the newest push (section 3). A
*running* `main` build is deliberately never cancelled: with `main` moving
every hour, cancelling it would mean no `main` build ever finishes and
nothing deploys.
