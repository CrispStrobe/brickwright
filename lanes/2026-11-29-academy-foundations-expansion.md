# Academy foundations expansion — 2026-11-29

- Owner: Codex, continuing the owner's Academy work.
- Status: DONE — implementation and local qualification complete; hosted qualification is required before landing.
- Base: `d90aa6ae33350f681e12d1d304c4ead99c0b4747`.
- Isolation: dedicated checkout and `lane/academy-foundations-expansion-20261129`.
- Scope: three additional original EN/DE lessons using the existing stdout Python trial.

## Change and boundaries

Add the reserved values/types, arithmetic precedence and string-operations
lessons, with predictions, worked contrasts, modification and independent
tasks, graduated hints, reference/alternate solutions and incorrect controls.
Preserve every existing lesson/activity identity and its content; publish
the expanded six-lesson pack as a bounded continuation, not the full
12-lesson beta or a claim of completed novice or human localization review.

Own `curriculum/python-intro/trial.json`, original code assets and a sealed
predecessor-pack snapshot under `curriculum/python-intro/`, necessary
`curriculum/source-registry.json` / `curriculum/README.md` updates,
`scripts/gen-academy-pack.mjs`, `scripts/lib/academy-pack.mjs`, generated
`overlay/scratch-gui/src/lib/academy/pack.json` and its tracked package twin.
Own the narrowly necessary recovery-history compatibility in
`overlay/scratch-gui/src/lib/academy-recovery.mjs` and its twin, Academy
UI count copy and its twin, focused `test/academy-*.test.mjs`, the existing
`scripts/verify-academy-browser.mjs` journey, and bounded
`docs/ACADEMY-PLAN.md` / `docs/PYTHON-CURRICULUM.md` status updates.

An additive pack must not make existing saved attempts produce an unusable
recovery export. Admit only explicitly sealed predecessor history for
unchanged canonical lessons; preserve its original identity and unverified
import status, current ownership/revision guards, strict current backup
provenance, and unknown-pack refusal. Do not weaken grading or convert
historical checks into current results.

Shared editor/worker lifecycles, input support, new runtimes, supplier assets
and pins, legacy lesson progress, other owners' work, workflow definitions,
timeouts and qualification budgets are outside this lane. New text retains
draft EN/DE review states; user authorization to author more content is not
a fabricated learner observation or human translation receipt.

## Qualification

- Deterministic generation, complete source notices, graph/locale/asset
  validation, byte-identical mirrors and unchanged original lesson records.
- Actual Python execution of new prediction/example/reference/alternate
  fixtures and rejection of plausible incorrect controls; exact output and
  supported-runtime limits remain explicit.
- Focused Academy Node suites, including predecessor history export/import
  closure and negative controls for unsealed identities or changed lessons.
- Extend the existing assembled-app journey to every new worked example and
  task, preserving all original recovery, ownership, EN/DE and worker checks.
- One ordinary final-candidate qualification set, including the dedicated
  Academy browser step in the fast build job; no duplicate dispatch or
  unchanged-failure rerun. That step already covers the focused journey, so
  the claim's initial `ci:full` assumption is unnecessary. Heavy builds remain
  in automatic GitHub Actions.
- Record actual outcomes and remaining browser/native/offline/learner gates
  separately. Preserve the complete Git tree and land through a normal
  guarded PR merge under the owner's authorization.

## Implemented result

- Claim merged as [PR #1889](https://github.com/CrispStrobe/brickwright/pull/1889),
  merge `6998ae232b40697c927b327254763e26c5c03db6`; implementation started from
  that full tree after the claim landed.
- Added canonical values/types, precedence and string-operations lessons in
  EN/DE: 15 activities, six distinct demonstration programs and six code tasks.
  Each task includes a starter, reference, alternate and incorrect control.
  The complete pack has six lessons, 27 activities and 54 Python assets,
  including the original optional reference. All locale review states remain
  draft; no novice observation or proficient human language review is claimed.
- Original lesson records and referenced assets remain identical. Version 2
  seals the version-1 pack snapshot (file SHA-256
  `133ee4c3cbbb1662fb23ea6dfeaef01fe6cba66579a10062c7a339976f90f8c7`,
  predecessor pack digest
  `4ba23bd2c1122b2c7b2a6d6e4fb2f0c448be7c97c5affb3cc52d069838aacbaf`).
  Current exports can retain old local attempts and restore them as unverified
  history; original identity is preserved. Previously downloaded version-1
  recovery envelopes are still refused. Unknown packs, altered original
  lessons/assets and unsealed transitive history are not admitted.
- Expanded the existing browser proof to 43 defined scenarios and 45 distinct
  execution fixtures, preserving all original 25 scenarios and 21 fixtures.
  Every new worked-example activity runs through the read-only UI path without
  recording assessment credit. Recovery, German and Stop checks still target
  their original assignment activities explicitly.

## Execution evidence and remaining gate

On both Node **22.23.5** and **24.22.3**, the unchanged GUI scope loader plus
`--test --import ./scripts/lib/register-gui-scope.mjs test/academy-*.test.mjs
test/pico-sim-run-ownership.test.mjs` passed **220 tests, 0 failed, 0 skipped**
per runtime. Node 24 matches the ordinary hosted build's selected major.
The new content suite accounts for one interpreter-version check and 54
actual **Skulpt 1.2.0** executions of every packaged Python file using the
production worker program with Node's worker-message transport. Exact stdout,
all reference/alternate passes and wrong-control refusals are checked; no
Python execution is mocked. The other suites retain their existing controlled
editor/storage/emulator boundaries. Selected exact test dependencies were
installed outside the checkout; this is not a complete GUI dependency install.

The unchanged `browser-proof-ci-wiring.test.mjs`,
`browser-gate-budgets.test.mjs` and `browser-gate-timeouts.test.mjs` also pass
on Node 22: **21 tests, 0 failed, 0 skipped**. Temporary-directory fixtures use
the writable workspace through `TMPDIR`; the environment has no `/tmp`.
The proof's actual shell retains its failing-child verdict and evidence, both
eight-minute caller budgets are unchanged, and the new content suite is
automatically included in the ordinary fast test selection (shard 5/8).

All **30 new files** also executed under **CPython 3.12.14** with exact declared
stdout and no stderr or skips. Six reference and six alternate solutions
match the task outputs; six wrong controls differ, and every prediction
distractor differs from the observed output. These programs do not qualify
the entire application as CPython-compatible.

The eight predecessor-compatibility tests include changed snapshot/digest,
lesson, asset, runtime/locale and transitive-history controls, as well as
current export/restore closure and unchanged old identity. The positive
history case fails under the original recovery helper, establishing that
the regression test detects the repaired incompatibility. An independent
manifest-injection check confirms that authored `compatibleHistory` is rejected.

Generator reproducibility, source notices and the recovery/UI/pack mirrors
are checked alongside this candidate. Source review and inventory checks are
not browser receipts. The automatic final PR Build must complete its hosted
tests, production build and dedicated `academy_browser` step, retaining the
43-scenario/45-fixture evidence before landing. Native/offline behavior,
novice learner observation, proficient human EN/DE review and the complete
twelve-lesson beta remain outside this qualification.
