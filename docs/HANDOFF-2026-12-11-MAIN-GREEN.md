# Handoff 2026-12-11 — main green and production deploy

Read this first. It is the single source for where the "main green / production
deploys again" programme stands and what is left, scoped as executable tasks
with a definition of done (DoD). Lane history: [main-green lane](../lanes/2026-12-09-main-green-build.md).

## Where we stand (2026-12-11, morning UTC)

- **Production** (`https://brickwright.vercel.app/brickwright-version.json`) still
  serves `6e8f065c6` from 2026-11-15. The deploy job (`deploy` in
  `.github/workflows/build.yml`) needs every Build job green on a push to main.
- **Landed on main**
  - #2609 (integration, `578cfcb07`): every known Build failure fixed. The P21
    Code-tab activation 228 ms relative limit is **advisory** by the owner's decision
    (dated `relativeLimitAdvisory` in `scripts/verify-pseudocode-importer-activation.mjs`;
    the absolute limit, long tasks and all scenarios stay blocking).
  - #2664 (`8b22a982e`): CrispBASIC `production` job expectations
    (Connect Circuit on board profiles, 13-lesson pickers, wired SDCC Z80 keeps the
    Circuit pane). Test-only.
  - bw-board #866 (`8ddb4c72`): precision op-amps (LM741, OP07, LT100x, AD711 …)
    gained a `reset` hook. Before it, `board.reset()` left their `_lastUpdateNs`
    stale and the LM741 follower froze at exactly 0.9477146 V whenever the reset
    came before the live clock's first tick, which is why `browser (light2)` failed
    on some runs. bw-board CI on `8ddb4c72` is green.
  - #2663 (code-c2, CAD SDK 3d2cc5f) merged 06:24 UTC. Its author is watching main
    for CAD failures (a unit 4/8 fix is in `aee791f8a`).
- **Only blocker for the deploy:** main's `browser (light2)` LM741 gate. The fix is
  the pin move in **#2665** (`pin/bw-board-8ddb4c72`), which also gives the `heavy`
  browser shard a 40-minute job ceiling (owner-approved; other shards stay at 30).
- **CI environment facts that cost hours this week**
  - The account runs about 10 jobs at once, shared with other repos. A full Build
    (55 jobs) takes 2–6 h of queue.
  - Every push to a PR, and every re-run of an *older* run, cancels the newest run
    in the same concurrency group. Never re-run a superseded run.
  - Slow runners exist: one ran 1.5–2× slower (editor build 216 s vs ~100 s) and
    tripped the heavy job ceiling and Robot Lab's 10 s speed wait. Re-run the
    *failed jobs only* (`gh run rerun <id> --failed`) after the run completes.
  - **There are no required status checks on main**, so `gh pr merge --auto`
    merges immediately and does not wait for CI (see T11).

## Tasks

Take them in order; T1–T3 finish the programme, the rest are follow-ups.

### T1 — Land #2665 and let production deploy
- Do: wait for the Build (permissive base) run on #2665's head. Only failed jobs on
  slow runners (heavy time ceiling, robotlab speed wait): `gh run rerun --failed`.
  A real failure: fix on `pin/bw-board-8ddb4c72`, push, wait again. Merge with
  `gh pr merge 2665 --merge --match-head-commit <sha>` only when green.
- DoD: #2665 merged; main's Build run on the merge commit is green including
  `browser (light2)` "circuit rendering and placement" (LM741 reads ~1.001 V);
  the `deploy` job succeeded; `brickwright-version.json` reports the merge commit.
  Then delete branch `ci/heavy-timeout-40` (folded into #2665).

### T2 — Record the landing
- Do: in `lanes/2026-12-09-main-green-build.md` set Status: DONE with the deploying
  commit and run id; push to main with `[skip ci]`.
- DoD: lane says DONE, production commit named, no CI run triggered.

### T3 — Confirm CrispBASIC on main
- Do: check the `CrispBASIC native and WASM runtimes` run for the latest main push.
  It was red on main 2026-12-05 → 2026-12-11 and #2664 fixed the known causes.
  Steps after `verify-code-board-example-profiles.mjs` had not run on main since
  2026-12-05, so new failures there are possible; fix forward in a PR from main.
- DoD: that workflow green on a main push.

### T4 — Make P21 blocking again
- Context: CI medians 217/239/274/290 ms vs the derived 228 ms after the importer
  grew 364 KB → 1.06 MB. A font warm-up / lazy ASM-table attempt made Linux worse
  (302.8 ms, reverted). Draft #2643 (`perf/code-importer-split`, now based on main)
  splits importer actions into a lazy chunk.
- Do: real render-path work on Code-tab activation (start from #2643; measure on CI,
  not locally). When the CI median is < 228 ms on three consecutive runs, set
  `relativeLimitAdvisory = null`.
- DoD: `relativeLimitAdvisory` is null, P21 green and blocking on main;
  `test/pseudocode-importer-activation.test.mjs` passes.

### T5 — bw-circuit-ui: a new circuit must not inherit the previous bench's clock
- Context: loading a circuit runs `_syncNetlist`, which restores a snapshot of the
  previous board, clock included, onto an unrelated circuit. That is what made the
  stale op-amp timestamp large enough to matter.
- Do: PR in CrispStrobe/bw-circuit-ui so a fixture swap starts at time 0 (or only
  restores state for the same netlist), with a node test (LM324 fixture → advance
  1 ms → load LM741 fixture → board time 0). Then a brickwright pin move
  (recipe: memory note "lite-pin-move-gotchas" / commit `c1a19f3a0`).
- DoD: bw-circuit-ui PR merged with its test; brickwright pinned to it with Build green.

### T6 — bw-board: audit devices for the same stale-timestamp bug
- Do: list devices keeping `_lastUpdateNs` (or similar) without a `reset` hook;
  `neopixel` in `src/devices/display.js` is one. Add reset hooks plus a test per
  device like `test/precision-opamp-reset.test.mjs`.
- DoD: bw-board PR merged; every device with a time-stamped state has a reset test.

### T7 — Census drift on the VPS
- Context: the census for the `8ddb4c72` move, run as `claudeuser` on the VPS, flipped
  about 40 `present`/`via` values. The move kept the committed observations and moved
  only `sha`/`read`.
- Do: find which fixtures or vectors changed on the VPS (or in bw-board) and
  regenerate the census honestly.
- DoD: `docs/generated/bw-board-census.json` regenerated from a clean read whose
  diff is explained; census tests green.

### T8 — Robot Lab speed wait on slow runners
- Context: `scripts/lib/sim-lab-simulate-ux-gate.mjs:287` waits 10 s wall-clock for
  the chassis speed output and `replayFrames >= 2`; one runner ran the simulation at
  0.81× real time and missed it.
- Do: wait on simulated time or frame count rather than a wall-clock 10 s (no fixed
  sleeps, `test/wait-census.test.mjs`); keep the assertion.
- DoD: gate passes on the robotlab shard; wait census green.

### T9 — Watch the CAD SDK landing
- Do: confirm main's Build after #2663 shows no CAD unit (4/8) or `browser (light3)`
  failure (GIF costume decode was red on #2663's PR; unknown whether main has it).
  Coordinate with the code-c2 session if it is still active.
- DoD: those jobs green on main, or a fix PR merged.

### T10 — Clean-up
- Do: delete branch `ci/heavy-timeout-40` after T1. Old local worktree
  `~/code/local/bw-int` (HEAD 3998125ae) is disposable after T1, as is its
  `packages/scratch-gui/build-profile` (318 MB).
- DoD: branch gone; worktree removed (`git worktree remove`).

### T11 — Owner decision: required status checks on main

On 2026-12-15 the owner approved requiring the Build check after verifying that
it reports on both code and docs-only PRs. The `Build (permissive base)` workflow
reports its combined PR verdict under the check name `full CI requested`. That
job verifies change scope, the default source checks for code, and every
additional tier selected by the PR's labels.

The code path passed on [Robot Lab #2798](https://github.com/CrispStrobe/brickwright/pull/2798).
The docs-only path reported a passing check with the source and build tiers skipped
in [runs 48723986732](https://github.com/CrispStrobe/brickwright/actions/runs/48723986732)
and [48730891912](https://github.com/CrispStrobe/brickwright/actions/runs/48730891912).
The current workflow's admission and tier selection tests also passed.

Main now requires `full CI requested` from GitHub Actions. Existing administrator
bypass and merge freshness settings were preserved.
