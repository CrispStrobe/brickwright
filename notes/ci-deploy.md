# Main green, CI and deploy — notes

Detail for the `ci-deploy` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- T1: move the bw-board pin (#2665) to fix the LM741 gate in `browser (light2)`, the only deploy blocker.
  *Done when:* #2665 merged and `browser (light2)` plus deploy are green on main (verify whether done).
- T4: make the P21 gate blocking again.
  *Done when:* P21 runs as a required/blocking step in CI and is green.
- T5: in bw-circuit-ui, a new circuit must not inherit the previous bench's clock.
  *Done when:* an upstream bw-circuit-ui fix with a test is merged and adopted via pin.
- T6/T7/T8: device reset audit, census drift fix, Robot Lab speed wait (docs/HANDOFF-2026-12-11-MAIN-GREEN.md).
  *Done when:* each of T6, T7, T8 meets its definition of done in the handoff doc.
- T11: owner decides whether to add required status checks to main's branch protection (needed before auto-merge on green).
  *Done when:* decision recorded in notes.
- Owner decides whether to fan the remaining browser gates into a wider matrix beyond the two heavy/light shards (runner-minutes vs ~4 min critical path).
  *Done when:* decision recorded in notes (verify whether superseded by the 2026-09-06 two-shard browser job).
- Close the deploy-guard residual: a failed newest `deploy-pages` step after an older run stood down leaves the site one commit behind until next push/`deploy-daily`.
  *Done when:* guard checks deployment success status, not mere record existence, with a test in `test/pages-deploy-ordering.test.mjs`, or owner records acceptance of the residual.
- Detect gates deleted from the `browser` job body, which `workflow-gates.mjs`, `browser-gate-shards.test.mjs` and `audit-job-steps.mjs --shard` cannot see today.
  *Done when:* a declared gate list or census fails by name when a browser gate step disappears from `build.yml`, mutation-proven.
- Audit remaining cross-repo gates for the skip-reads-as-pass shape (ROADMAP §5.1a general fix) and record per gate whether it checks out siblings, vendors a snapshot, or fails.
  *Done when:* each cross-repo gate listed in notes with its chosen option (a/b/c) and none silently skips in CI.

<!-- moved verbatim from PLAN.md on 2026-12-15 -->
## Main green and production deploy — handoff 2026-12-11

Start with [the handoff](../docs/HANDOFF-2026-12-11-MAIN-GREEN.md): it says where
the programme stands and scopes the remaining work as tasks T1–T11 with a
definition of done. In short: #2609, #2664 and bw-board #866 are landed. The
only deploy blocker is the LM741 gate in `browser (light2)`, fixed by the
bw-board pin move in #2665 (T1). Follow-ups: make P21 blocking again (T4), a
new circuit must not inherit the previous bench's clock in bw-circuit-ui (T5),
device reset audit (T6), census drift (T7), Robot Lab speed wait (T8), and an
owner decision on required status checks (T11).

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## Main green and production deploy — handoff 2026-12-11

Start with [the handoff](../docs/HANDOFF-2026-12-11-MAIN-GREEN.md): it says where
the programme stands and scopes the remaining work as tasks T1–T11 with a
definition of done. In short: #2609, #2664 and bw-board #866 are landed. The
only deploy blocker is the LM741 gate in `browser (light2)`, fixed by the
bw-board pin move in #2665 (T1). Follow-ups: make P21 blocking again (T4), a
new circuit must not inherit the previous bench's clock in bw-circuit-ui (T5),
device reset audit (T6), census drift (T7), Robot Lab speed wait (T8), and an
owner decision on required status checks (T11).

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 2. Deploy and CI

### 2.0 Vercel deploys manually and nightly — LANDED 2026-08-28, know the rule

Vercel's Git integration is disabled for this repository
(`vercel.json`: `git.deploymentEnabled: false`). A push, pull request, tag, or
commit-message marker therefore does **not** create a Vercel deployment.

`.github/workflows/deploy-daily.yml` is the only deployment path. It runs:

- manually through `workflow_dispatch`; and
- nightly at **02:00 Europe/Berlin**, always checking out the current `main`.

The workflow performs `vercel pull`, `vercel build --prod`, and a prebuilt
production deploy. It is serialized so a manual run and the nightly run cannot
publish over one another. The obsolete `scripts/vercel-ignore.sh` checkpoint
filter was deleted when this policy landed.

**CI still runs on every push.** Vercel does not. A PR badge therefore reports
the build and vendor gates without consuming the account-wide deployment quota.
If the public Vercel site is stale, inspect the scheduled/manual deployment
workflow rather than looking for a missing per-push deployment.

### 2.1 Deploy starvation with two agents pushing — FIXED 2026-08-30, proven elsewhere first

**The measurement, so nobody re-derives it.** 200 most recent `build.yml` runs on `main`
(2026-08-24T23:17Z .. 2026-08-30T05:47Z): 101 success, 26 failure, **72 cancelled (36 %)**. Each
cancelled run asked for its jobs:

```
62   ZERO JOBS      cancelled while queued. No runner, no verdict, no minutes.
 4   build:success  a green tree whose deploy was cancelled.
 6   build:cancelled after starting.
```

**62 verdicts thrown away in six days.** `concurrency: pages-${{ github.ref }}` is one group for
all of `main`, and GitHub holds exactly one pending entry per group: a third push cancels the
second while it is still queued. Serializing PUBLICATION was always required. Serializing
VALIDATION never was, and that is the whole of this bug.

**The fix, three changes.** Pushes are grouped per **commit** (`github.sha`) and PRs per PR number,
so no push is cancelled while queued. The **deploy job** carries the one shared group that is left
(`pages-deploy`, `cancel-in-progress: false`). And the deploy **refuses to publish a tree older
than the published one** — ordering by queue release is not ordering by commit, which is what
"arriving out of order" was.

**Known cost, so it is not rediscovered as a bug.** A deploy superseded while pending is cancelled,
which marks its RUN `cancelled` even though its build passed. That is the intended outcome and it
is mechanically distinguishable from starvation: starvation has **zero jobs**, this has
`build: success`. `verify-gui` is now gated on whether the run actually published — it smoke-tests
the LIVE site, and a run that stood down would otherwise report somebody else's tree as its own
verdict.

**The mismatched-tree hazard, and the mechanism that excludes it.** The previous attempt was a
per-**job** split. Artifact names are unique within a RUN, not across runs: two jobs of one run
writing `github-pages`, or a deploy job resolving that name while a sibling was still uploading,
publishes an index.html from one tree beside chunks from another. Separate RUNS cannot do this to
each other — each run's artifact is scoped to its own `GITHUB_RUN_ID` and `deploy-pages` resolves
it there. So the invariant is **build and upload stay in one job, and the deploy takes the artifact
from its own run and never fetches one by name**; running builds in parallel does not touch it.
That invariant is now a test (`test/pages-deploy-ordering.test.mjs`, nine mutations proven to
redden it) rather than a comment, per the working rule about beliefs that decay.

**Proven in `CrispStrobe/bw-pages-concurrency-proof` first**, per this item's own instruction, and
the proof earned its keep twice. Full transcript in that repo's `RESULTS.md`.

- Baseline burst of 5 pushes: **2 verdicts**, three runs with zero jobs (33295713813, 33295717265,
  33295720367). The item reproduced in isolation.
- Candidate burst of 5: **5 build verdicts, 0 starved** (33295873557, 33295875547, 33295877641,
  33295881123, 33295882892).
- **The first guard was wrong and moved the live site BACKWARDS.** Run 33295873557 attempt 2
  printed `published=654edac ours=654edac` and republished a superseded tree with a green check.
  Cause: declaring `environment: github-pages` makes GitHub create that environment's deployment
  record when the JOB STARTS, before any step runs — so a guard reading the newest deployment reads
  *itself*. Fixed by filtering every occurrence of our own sha out of the list.
- Second defect (run 33296240426): `gh api --jq` takes one argument and no `--arg` ("accepts 1
  arg(s), received 4"). The step failed and the deploy was skipped rather than run unguarded — the
  guard is **fail-closed**, which is the right direction.
- Fixed candidate, burst of 5 (33296399703, 33296406582, 33296408593, 33296413340, 33296416120):
  **5/5 build verdicts**; deployment records strictly increasing by commit; the site transcript
  moved forward only and the chunk `index.html` named was 200 at every sample.
- The guard proven **positively**: re-running 33296399703 (the burst's oldest commit) while a newer
  one was live logged `compare ours...published = ahead`, skipped `deploy-pages`, concluded
  **success**, and left the site where it was.

Both guard defects would have been live-site incidents here. Neither cost anything there.

**Sample size on lite itself, so the claim is not overstated.** Run 33296829625 (`4643c623e`) is
the only post-change build at the time of writing: `build: success`, `deploy: success`, guard
logged `published=03d20c74 ours=4643c623 / compare = behind` and published, `verify-gui: success`.
Every push since has been a `LANES.md` row, which `paths-ignore` skips by design. The behavioural
evidence is the scratch repo's controlled bursts; lite's own is one green end-to-end pass.

**Fixed 2026-08-30, after measuring rather than assuming: `vendor-freshness.yml` had the same group shape**
(`vendor-${{ github.event_name }}-${{ github.ref }}`) and `build.yml`'s own comment names it as
collateral of this queue. Measured 2026-08-30 over its 100 most recent `main` runs: 83 success,
3 failure, **13 cancelled** — but only **1 of the 13 had zero jobs**. The other twelve had a job
created before being cancelled. The classification used the jobs API rather than treating job
presence as execution: all twelve had `runner_name: ""`, an empty `steps` array, and start times
equal to job creation. They were job records that never acquired a runner; zero jobs actually
started and were then cancelled. Eleven predate the concurrency block introduced at `eb2c821b`,
so the API evidence does NOT attribute their cancellation cause. The one later zero-job case is
conclusive for the current group: `33277887086` queued behind running `33277776474`, successor
`33277959378` arrived at 22:11:31, and the pending run was cancelled at 22:11:32. GitHub permits at
most one pending member of a concurrency group even when `cancel-in-progress` is false. The fix
therefore groups only superseded PR commits together and keys push, scheduled, and manual runs by
unique `github.run_id`; the latter can no longer replace one another while waiting.
`test/vendor-freshness-concurrency.test.mjs` pins all three event classes and the PR-only
cancellation rule.

**Residual, stated rather than discovered later.** The guard treats a deployment RECORD as
published, and a record exists for a deploy job that started and was then cancelled. The site can
therefore sit one commit behind if the newest deploy job's `deploy-pages` step itself FAILS after
an older run has already stood down for it. It cannot happen through cancellation — a job is only
cancelled when a newer one enters the group, and the newest always deploys — and the next push or
`deploy-daily` corrects it.

### 2.2 Service-worker failure-mode tests — BUILT 2026-08-30 (`scripts/verify-service-worker.mjs`)
Four scenarios in a real Chromium, against `overlay/scratch-gui/sw.js` read off disk and served
verbatim, wired into `build.yml` after the Playwright install. **17.4 s** for the four scenarios,
**47.4 s** including the mutation half. It serves its own four-line origin rather than the built
app: no scenario here is about scratch-gui, and the fixture can do what the real build cannot be
made to do on demand — delete a chunk mid-session, hang a socket, seed a poisoned cache. It needs
no webpack build, so it runs whether or not the app builds.

| scenario | what it does | the mutation that must redden it |
|---|---|---|
| `chunk-404-after-deploy` | warm the cache, change the hash index.html names, 404 the old chunk, reload | documents served cache-first → boots the deleted build |
| `document-timeout` | the server stops answering the document — no response, no failure | drop the bound → `page.reload` never returns |
| `stale-caches-vs-fresh-chunks` | seed a `brickwright-v1` cache **and** a poisoned entry in the current one | `activate` keeps old caches; documents cache-first |
| `cached-failure-is-not-served` | put a 404 into the current cache for a hashed URL the server answers 200 | the SWR branch tests `cached` instead of `cached.ok` |

Two of those five mutations are not hypothetical — **they are the code as it shipped**, and both
were live instances of the class:

- **Network-first documents had no bound.** `try/catch` around `fetch` handles a network that
  FAILS. A captive portal, a dropped route or a half-open socket neither answers nor rejects, so
  the catch never runs and the document request hangs — on a page the browser is holding a good
  copy of, in an app whose whole reason for shipping a worker is the offline case. Fixed with
  `raceWithCache` (3 s, network left running so the cache still refreshes; a false trip costs one
  stale first paint, never a missed deploy). Reverting it makes `document-timeout` hit its 20 s
  navigation bound.
- **The `.ok` guard was on one of the two paths out of the cache.** The cache-first branch refused
  to serve a non-ok hashed hit and then fell through to stale-while-revalidate, which returned the
  same entry because a 404 is still a hit. Measured 2026-08-30: a 404 seeded into `brickwright-v4`
  for a hashed chunk was served with the server answering that URL 200. One word (`cached` →
  `cached.ok`); the mutation restores it and the scenario reports `status 404`.

No cache rename was needed for either — both fixes route around a bad entry rather than trusting
it, so an already-poisoned browser recovers on its next load. `CACHE` stays `brickwright-v4`.

The original note still holds and is now asserted rather than remembered: `respondWith` rejects if
its promise resolves to `undefined` (the white screen, 9886889), and renaming the cache is the
only recovery for a worker that trusts something it should not — which is why the `activate` purge
has its own mutation.

**The gate proves itself on every run.** A mutation whose edit matches nothing is a failure, not a
skip: a pattern that silently misses is exactly how a vacuous test looks verified.

### 2.3 playwright must not reach package-lock.json — RESOLVED (c1692f0), but standing hazard
`package-lock.json` is tracked now. `npm i -D playwright --no-save` spares `package.json` and
rewrites the lock anyway, and a concurrent `git add -A` committed playwright as a root dependency
the root `package.json` does not declare. Run `git checkout package-lock.json` after installing;
`scripts/probe-layout.mjs` says so in its header.

---

### 2.4 First-load payload — LANDED 2026-09-05, and it has a ratchet

The two scripts `index.html` loads before anything renders were **4,238 KB gzipped**
(live site, 2026-09-05: `2923.<hash>.js` 3,472 KB + `gui.<hash>.js` 766 KB). Attributed
module by module, over half of the vendor chunk was three things no first paint uses:

| in the boot chunk | compressed | why it was there |
|---|---|---|
| music extension: 61 sound samples, base64 in JS | 1,455 KB | `builtinExtensions.music` was a synchronous `require` |
| scratch-render-fonts: seven faces, base64 | 644 KB | `scratch-svg-renderer/src/font-inliner.js` requires it at module load |
| `text-encoding` polyfill (encoding-indexes) | 201 KB | three guarded `require('text-encoding')`s, all behind `typeof TextDecoder === 'undefined'` |
| LEGO / EV3 / SPIKE / NXT hub drivers, 15 modules | ~400 KB | same synchronous registry |
| in `gui.js`: sprite/costume/backdrop/sound manifests | 146 KB | `lib/offline-assets.js` imported them, and the menu bar imports that module for `isNativeApp` |
| in `gui.js`: seven lesson-wave catalogs + the panel | 74 KB | `guided-lessons.jsx` was a static import, rendered only when open |
| in `gui.js`: pseudocode example sources | 51 KB | the Code tab's picker |

**What moved, and where the seam is:**

- `overlay/scratch-vm/src/extension-support/extension-manager.js`: the registry is now
  two maps. `builtinExtensions` (synchronous: pen, makeymakey, and every Brickwright hardware
  extension the lessons reach for first) and `lazyBuiltinExtensions` (one `import()` per
  extension, each its own chunk). `loadExtensionURL` — the promise the extension library and
  the project loader already await — resolves lazy ids through `_loadLazyBuiltinExtension`,
  which dedups concurrent loads. `loadExtensionIdSync` on a lazy id warns and loads async;
  nothing calls it that way (`CORE_EXTENSIONS` is empty).
  `deserializeProject`'s pre-load of the sb3's declared extensions (the `deserPatch` in
  `scripts/apply-vm-overlay.mjs`) is now AWAITED before the `extensionURLs` strip runs: with
  fire-and-forget, a lazy builtin declared with its gallery URL was still "not loaded" when the
  strip looked, and `installTargets` fetched it a second time from the URL into a sandboxed
  worker. bw-ci flagged the same hazard independently while scoping D-FIRSTLOAD1.
  The same split made the vanilla VM's two other extension loads rejectable — `installTargets`
  (every `addTarget` sits inside a bare `Promise.all` over them) and `shareBlocksToTarget` — and
  bw-ci's `scripts/verify-lazy-extension-degradation.mjs` measured the consequence against
  e0bebbf43: abort the music chunk and the project opens EMPTY, silently (targets 0, no page
  error). Both sites now tolerate a failed load per extension (`apply-vm-overlay.mjs`), so a
  missing chunk costs its own blocks, and that gate holds the contract. The gate itself had to be
  taught two things to see anything: extension chunks are hashed by splitChunks (match by name,
  not by `chunkFilename`), and the service worker claims the page before the lazy chunk is
  requested, so Playwright must block it or the route never fires.
- The local webpack cache learned the hard way that `snapshot.managedPaths` treats node_modules
  as immutable: two cached rebuilds after `apply-vm-overlay` shipped the previous
  `virtual-machine.js` in 40 s and looked like success. `managedPaths: []` now; a cold build is
  the yardstick for anything that changes scratch-vm or scratch-paint under node_modules.
- `verify-lego-spike-roundtrip.mjs` is a mutation-provable gate on the pre-load ordering, not a
  smoke test: its fixture is generated from a `DEVICE SPIKE` program, so it carries
  `extensions: ["spikeprime"]` — a lazy id — without anyone having arranged for it to.
- `overlay/scratch-gui/src/lib/lazy-render-fonts.js` + a webpack alias: `scratch-render-fonts`
  resolves to a same-shaped shim; the real module is reachable only as
  `scratch-render-fonts-base64` and arrives as `chunks/render-fonts.<hash>.js`. First version
  (2026-09-05 morning): `font-loader-hoc` fetched the chunk at boot and `fontsLoaded` waited for
  it, so the bytes left the entry script but not the first load — 1.34 MB on every visit for
  faces that only an SVG WITH TEXT uses. Second version (same day): nothing fetches them at boot.
  The three consumers wait for them themselves, and only when the SVG in hand has a font-family:
  scratch-render's `SVGSkin.setSVG` (patched by `scripts/apply-render-overlay.mjs`, the third
  post-install overlay beside vm and paint) defers a text costume until the faces exist so its
  @font-face is inlined as before; `lib/get-costume-url.js` (thumbnails) returns the plain SVG
  uncached until then; `containers/costume-tab.jsx` loads them when the costumes tab opens for the
  paint editor's text tool. `fontsLoaded` flips on document ready and `vm-manager-hoc` is
  unchanged. A chunk that never arrives degrades to fallback faces, not to no costume.
  `scripts/verify-text-costume-fonts.mjs` asserts both halves (no fetch on a fresh load; a text
  costume rasterised with its @font-face once one is loaded), and `verify-boot-payload` asserts
  the SVGSkin patch is actually in the bundle, since a build that skipped the apply step would
  draw text in fallback faces and pass every other gate.
- `text-encoding` is aliased to `fastestsmallesttextencoderdecoder` (5 KB, already shipped by
  scratch-storage, hands back the native classes). Every browser in `.browserslistrc` has
  `TextDecoder`.
- The four library manifests are `import()`ed by the six containers that read them (now owned
  in `overlay/`) and by `offline-assets.js`, all into one chunk, `asset-library-index`.
  `libraryTotal()` became async; the offline modal shows 0 until it lands.
- `GuidedLessons` is `React.lazy`; the pseudocode importer fetches its example sources AND its
  CodeMirror chunk when the Code tab is first shown, not when it mounts — gui.jsx force-renders
  every TabPanel, so "on mount" was every first paint and the first version of this change
  moved 870 KB out of the entry script only to have the hidden tab fetch it a moment later.
  Game controls for a restored autosave are published once the sources exist.

**After** (this branch's production build, same gzip yardstick): **1,309 KB** for all four eager
scripts, a 69% cut. `scripts/verify-first-load-weight.mjs` — the browser-side ratchet — read
**9.75 MB uncompressed over 24 requests** against its previous 14.90 MB, so its budget came down
with it.

**The gate:** `scripts/verify-boot-payload.mjs` (`npm run verify:boot-payload`, wired into
`build.yml` after the labwired guard). For each thing that moved it asserts a string literal
that survives minification is absent from every eager script, present in the named chunk (so
the marker still discriminates), and not preloaded by `index.html`; for `text-encoding` it
asserts the tables are in no script at all. Sizes are printed, not asserted — a byte budget
tuned to a production build fails a development one for being a development one.

**Also in this tranche, same motive (time to a verdict, time to a first paint):**

- `vercel.json` now sends `Cache-Control: public, max-age=31536000, immutable` for every
  content-hashed file (the `/(.*)\.([a-f0-9]{8,32})\.js` shape `sw.js` already recognises, plus
  `static/assets/`). The live site was revalidating the 3.4 MB boot chunk on every visit under
  `max-age=0, must-revalidate`. Unhashed lazy chunks, `index.html`, `sw.js` and `examples/`
  keep revalidating, and `test/vercel-deployment-policy.test.mjs` checks both halves of that.
- The two lesson-corpus walks (`lesson-numeric-contract`, `lesson-defect-detector`: 483 s and
  350 s on this box, ~278 s of CI's "Run unit tests") run in their own `corpus` job, off the
  build job's critical path; the deploy needs both. They import from `overlay/` directly and
  were run from a copy holding only `overlay/`, `scripts/` and `test/` to prove the job needs
  no vendor/install. `npm test` is unchanged; `test:fast` and `test:corpus` are the halves.
- `webpack.config.js` turns on webpack's filesystem cache for LOCAL builds only (CI's cache
  directory does not survive the run, so there it would only cost the write).

- (2026-09-05, afternoon) `verify-boot-payload` also holds the circuit-designer boundary from
  971bf4207 in BYTES — bw-board / bw-circuit-ui markers absent from the eager scripts, present in
  `chunks/bw-board.js` and `chunks/bw-circuit-ui.js` — beside the text assertions in
  `test/circuit-designer-load-policy.test.mjs`, whose line-51 co-presence check became containment.
  Measured on main 115b4da18: first load 5.86 MB over 14 requests; ratchet 9 → 7 MB.
- `scripts/check-test-run.mjs` + `scripts/lib/test-census-reporter.mjs`: both CI test steps now
  verify that the run REPORTED ON WHAT IT WAS HANDED — any `not ok` is counted by `# fail`, and
  every file `scripts/list-tests.mjs` puts in the set appears in a per-file census with ≥1 test.
  node's own reporters (TAP and junit alike) flatten a multi-file run and lose the file, so a
  suite that vanished from the glob or threw before defining a test was a smaller green number;
  the census reporter keys `test:pass`/`test:fail` on `event.data.file`. The npm scripts read
  the fast/corpus split from `list-tests.mjs` too, so runner and auditor cannot disagree.

**Not done, on purpose:** fanning the ~30 browser gates into a matrix job. It would take ~4 min
off the critical path and cost 3-4× the runner minutes on an account whose queue starvation is
documented in BLOCKED.md and §2.1; the restructure cannot be verified without pushing, and
every gate carries hand-tuned `if:` conditions. Left as a decision, not a default.

---

### 2.5 A verdict per step, and boundaries that are declared — LANDED 2026-09-06

Five CI changes from the same day, one motive: a run should say WHICH step went wrong, and every
implicit rule the runner was living by should be written down where a test can hold it.

- **Per-gate timeouts.** The day's "cancelled" runs were the build job's own 30-minute
  `timeout-minutes` firing on a hanging SVG-sanitizer gate — the job vanished with no step
  named. Every browser gate now carries its own `timeout-minutes` (3/4/8, each with the measured
  max over five main runs beside it), `test/browser-gate-timeouts.test.mjs` holds the shape
  job-agnostically (lego-be split the gates into a `browser` job the same afternoon), and
  `scripts/audit-job-steps.mjs` runs last in that job with `if: always()` and reads the job's own
  steps back through the API: skipped-in-green, skipped-after-red, or no gates at all are each a
  different sentence, and "could not audit this run" is worded as absence, not as a finding.
- **The test steps print their readings on red too.** `npm run test:fast | tee` swallowed the
  runner's status behind `tee`'s; the steps now capture `PIPESTATUS[0]`, print the census and the
  redirect summary whatever the verdict, and `exit "$rc"` last.
- **Source-test boundary, measured then declared.** A root test that imports an overlay module
  imports GUI code from outside the GUI's resolution scope; `avr8js` resolved on this VPS only
  through a stray `wt/node_modules` two directories up, and failed on a clean runner.
  `scripts/lib/gui-scope-hooks.mjs` (a `module.register` resolve hook every `node --test` script
  installs) retries a failed BARE specifier from `packages/scratch-gui/package.json` and nothing
  else; every redirect is logged with its importer and its test file. Then
  `scripts/lib/gui-scope-allowed.json` declares the exact set — today `avr8js` for
  `test/z80-cycle-provider-integration.test.mjs`, two redirects, measured both in CI and on this box
  with the stray tree blocked — and `scripts/check-gui-scope.mjs` fails the unit step by name on a
  specifier or a test not in it. The mutation proof imports `jszip` from a tmpdir through the real
  hook: it PASSES (which is why the list must exist) and the checker fails it. Two things the
  measuring taught: node merges a hook's `nextResolve` override INTO the context object it handed
  you (read the importer before retrying, or the log names the wrong file), and the hooks thread
  has no argv (the test file travels as `register()` data). Landed by lego-ac.
- **Node floor preflight.** This box runs Node 20; the repo needs 22 (`fs.globSync`,
  `import.meta.dirname`, the runner's per-file reporters). `scripts/check-node.mjs` runs first in
  `npm test`, `test:fast` and `test:corpus`: below `engines.node` (now `>=22`) it prints one
  sentence naming both versions and the install hint and exits 2 before any test; at or above it
  prints nothing. Single-file `node --test test/x.test.mjs` is deliberately not gated — the fleet
  uses those here. Landed by lego-ac.
- **docs/ pushes skip the build unless code reads the doc.** `paths-ignore` cannot say
  "except", so the push trigger became `paths`: everything, minus the nine root prose files, minus
  `docs/*.md`, plus every doc some non-comment line of test/, scripts/, .github/ or overlay/
  mentions (17 of 48 today; the four a name-grep also finds are comment-only). The re-include list
  is computed by `scripts/lib/doc-triggers.mjs` and held by `test/build-trigger-paths.test.mjs`,
  which fails by name in both directions. bw-ci measured the gap and, rightly, refused to
  enumerate 41 skips by hand.

- **The browser job runs as two shards of one body.** In series the 41 gates took 13–15 min while
  build took 5.5 and corpus 2.2, so the verdict waited ~8 min on them. One `browser` body under
  `strategy.matrix.shard: [heavy, light]` (`fail-fast: false`, explicit `name: browser (shard)`);
  each gate and each companion step carries one `matrix.shard == '…'` clause in its own `if:`, and
  that clause is the only list. `scripts/lib/workflow-gates.mjs` parses it for both
  `test/browser-gate-shards.test.mjs` (a partition: every gate exactly one existing shard, none
  empty, companions on their gate's shard, the pre-serve native-broker gate in place, every
  "Browser…" step inside the gate pattern) and `scripts/audit-job-steps.mjs --shard`, which
  re-checks the partition from the checked-out workflow inside the job and then judges the leg: a
  gate assigned elsewhere must show skipped here, one that ran is a double run. The leg is found by
  its display name (`BW_JOB_NAME`), because `GITHUB_JOB` stays `browser` for every leg. Open and
  stated: a gate deleted from the body is invisible to all of it, as before. lego-be reviewed the
  partition half specifically.

**Rule that came out of it:** a redirect, a skip, a timeout, a re-include — anything the runner
does implicitly — gets a log line first and a declared list second, and the list is compared to
the measurement on every build. A count that only grows is not a gate.
