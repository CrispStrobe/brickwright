# Academy original Python trial — 2026-11-29

- Owner: Codex, implementing the owner's approved Academy audit and next steps.
- Status: CLAIM; implementation begins only once this claim is merged into main.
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
