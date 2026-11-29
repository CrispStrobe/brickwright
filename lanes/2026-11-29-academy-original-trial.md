# Academy original Python trial — 2026-11-29

- Owner: Codex, implementing the owner's approved Academy audit and next steps.
- Status: DONE — bounded technical implementation and local qualification in
  [PR #1875](https://github.com/CrispStrobe/brickwright/pull/1875); the full
  learner/content gate remains open and landing requires the final-head CI gate.
- Base: `8643ce9c0e26f047210b29b6108e410a6e2e8111`.
- Isolation: one dedicated checkout and implementation branch with incremental remote checkpoints.

## Scope and product boundary

Deliver EDU-9a's three canonical original EN/DE lessons (output, expressions,
assignment) in the actual Code workspace. Preserve the existing editor and
owned Python console; use a small course panel, exact-source assessment
snapshots, explicit behavior/prediction evidence, assistance records and
durable drafts. Keep the 12-lesson pilot and later corpus behind the plan's
learner/review gates.

Select the audited plan's original licenses: CC BY 4.0 for new prose and
BSD-3-Clause for original program files. Prove component provenance and
self-contained source export; one precisely pinned Python documentation
code excerpt may use its evidenced 0BSD option. No textbook prose or bulk
source intake is authorized by license detection.

## Owned paths

- `curriculum/**`: bounded trial manifests, original code fixtures, source
  registry, license texts and exact evidence for any admitted excerpt.
- `scripts/gen-academy-pack.mjs` and `scripts/lib/academy-pack.mjs`.
- New `overlay/scratch-gui/src/lib/academy/**` generated data and
  `academy-*.js` or `academy-*.mjs` admission/assessment/progress adapters.
- New `overlay/scratch-gui/src/components/tw-pseudocode/academy-panel.jsx`
  and `academy-panel.css`.
- Narrow Academy entry/ownership glue in `guided-lessons.jsx`, `gui.jsx`,
  `containers/lazy-pseudocode-importer.jsx` and
  `components/tw-pseudocode/pseudocode-importer.jsx`.
- Matching tracked `packages/scratch-gui/**` mirrors through the normal
  overlay mechanism.
- New `test/academy-*.test.mjs`, focused fixtures/helpers and
  `scripts/verify-academy-browser.mjs`; existing browser test wiring only
  if necessary to ensure the new behavior is exercised.
- Browser-proof wiring in `.github/workflows/build.yml`, scoped selector
  `scripts/ci-browser-scope.mjs` and `test/browser-proof-ci-wiring.test.mjs`
  when required; preserve existing workflow controls.
- `THIRD-PARTY-NOTICES.md` for the exact admitted code excerpt, Academy
  status/acceptance documentation and this claim.

Existing catalogue validation is owned separately by
`2026-11-29-lesson-catalog-validation.md`. PR #1865's Cowgol methods,
menus and compiler helpers are outside this scope and must be preserved.
Merged #1855 supplies the generic document/runtime contracts; this lane
does not change shared worker/session internals, suppliers, converter
sources, runtime packages, board/device routes or pins.

## Acceptance and honest release status

- Deterministic pack generation and rejection of unsafe paths, duplicate
  or unresolved IDs, unsupported schemas, missing locale/provenance,
  candidate-only sources and stripped notices.
- Actual Code entry works in either pane layout and through lazy mounting;
  replacement is confirmed, exact authored Python is loaded and drafts
  remain separate from canonical starters.
- Prediction and stdout behavior checks retain separate evidence.
  Completed execution is not automatically a pass. Truncated output,
  unavailable runtime, cancellation and stale ownership cannot pass.
- Assistance, semantic/translation revision, source revision and runtime/
  grader identity remain with attempts; source changes invalidate a pending
  check even if the user later restores the same bytes.
- Save/reopen, reset, export and storage failure have explicit outcomes;
  preserve legacy lesson progress and unrelated Code drafts.
- Exercise correct, alternate and plausible incorrect code plus timeout,
  stale-result, ownership, source-intake and persistence negative controls.
- Qualify the real UI/browser route and exact worker fixtures; keep native,
  offline, full CPython compatibility, proficient human localization review
  and novice learner observation explicitly open until evidenced.
- Follow normal exact-head qualification and reviewed non-force landing.
  Publish incremental commits before expanding the slice; release the claim
  with implementation receipts and remaining gates, not claims of mastery.

## Implementation and acceptance receipt

PR #1874 merged this claim before implementation. The trial now has three
canonical EN/DE lessons and 12 activities, including six code tasks, with
23 original Python assets and one separately admitted optional 0BSD code
reference. The deterministic generator enforces component provenance, exact
evidence/notices, the bounded Skulpt 1.2.0 runtime and supported schemas.

The existing Code document and owned worker execute the trial. Exact-source
attempts, separate prediction evidence, assistance records, scoped reset,
revision-checked local persistence and attributed source/recovery downloads
are implemented. Prior Code work and its separate drafts survive admission
and closing; source/project ownership changes prevent stale restoration.
The actual browser uncovered the locale provider's full GUI remount. A
same-VM/project/source handoff now waits for pending saves and retains the
active Academy workspace, while clearing old feedback and worker ownership.

Local acceptance at source commit
[`fea4c981`](https://github.com/CrispStrobe/brickwright/commit/fea4c9813aeb1dd801bd71dbce5a8d73f9a9b9a6):

- 190 focused tests pass, with no failures or skips; this includes the
  Academy, complete catalogue, existing document/worker and CI-wiring checks.
- Production webpack build succeeds. Its two warnings concern the existing
  asset and entrypoint size recommendations, not compilation failures.
- The real desktop Chromium journey passes 22/22 scenarios: all 21 distinct
  prediction/reference/alternate/wrong fixtures, EN/DE UI, actual locale
  remount, stale-result refusal, assistance, save/reopen/reload, downloads,
  Stop/rerun and continued access to all 102 legacy lessons. It observes
  32 real workers and zero page errors. The optional source yields `900`
  through ordinary Code without awarding Academy credit.
- Generator `--check`, dependency-store verification and mirrored-source
  checks pass. The browser proof is called by the existing lightartwork CI
  shard, retaining verdicts, logs and artifacts.

[Qualification metadata](../docs/academy-trial/2026-11-29/qualification.json),
[raw browser receipt](../docs/academy-trial/2026-11-29/result.json) and
[focused-test log](../docs/academy-trial/2026-11-29/focused-tests.log) preserve
the source tree, hashes, browser/flags, results and limits. The initial receipt
commit adds documentation only to that qualified product source. Hosted CI
then found a missing production ownership helper in the generated BASIC
browser shell. The narrow helper repair and its 87 passing consumer checks
are recorded in [the CI repair receipt](../docs/academy-trial/2026-11-29/ci-harness-repair.json);
at that checkpoint all 66 previously qualified product file hashes remained unchanged. Normal
automatic final-head GitHub qualification remains the landing gate; no
duplicate workflow is manually dispatched.

Main subsequently advanced through #1876 and #1878. The composed source retains
those changes and now fences active/pending Academy ownership by project-target
identity, including accepted-project final-commit failure. The actual loader
regression failed before the fix; current Academy and project-state controls
pass without restoring retired Code or losing the recoverable draft. The
ordinary PR build runs the full Academy browser journey against its own build,
with the child failure verdict and evidence retained. The final local group
passes 416 checks without failures or skips; separate sealed-x86 compatibility
controls pass 35/35. See the [composed receipt](../docs/academy-trial/2026-11-29/composed-qualification.json).
The separately merged #1880 claim owns only the ordinary-Build mirror fallback
repair; sealed bootstrap helpers and their authorization hashes are unchanged.

The first ordinary-build Academy journey passed 15 scenarios, then exposed
the flag-on CAD cleanup calling VM Stop during a locale remount. Stop rebuilds
the target array while retaining the original Stage. Ownership now binds the
non-null original Stage object and VM, preserving ordinary Stop and rejecting
a replacement Stage even when its saved ID is reused. A reproduction against
the failed head using the actual Runtime.stopAll method fails before repair;
the strengthened controls pass. The browser journey is unchanged and must
pass on the corrected head. See the [failure and repair evidence](../docs/academy-trial/2026-11-29/ci-locale-failure.json).

The Stage repair then passed all 22 actual production-browser scenarios,
with 21 distinct fixtures, 32 real workers and zero page errors. All other
selected hosted checks passed except two budget-policy controls. Merged
claim #1882 covers their bounded repair: producer-generated Academy
registration with zero readings, and a mutation anchored to a managed
browser step. The expanded local group passes 416 checks; application and
browser-proof source remain identical to the hosted success. The
[hosted receipt](../docs/academy-trial/2026-11-29/hosted-production-qualification.json)
and [budget repair record](../docs/academy-trial/2026-11-29/ci-budget-repair.json)
preserve both outcomes. The corrected head still requires normal final CI.

This releases the technical slice, not the full EDU-9a acceptance gate.
Novice observation, proficient human English/German review, native/offline
behavior and broader CPython compatibility remain open. Saved-draft recovery
and an unload warning are implemented; instant crash-proof persistence,
recovery-file import and high-stakes assessment are not claimed.
