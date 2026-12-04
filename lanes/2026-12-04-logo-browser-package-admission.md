# Logo browser package admission — 2026-12-04

Status: DONE.
Owner: portable Logo integration lane, branch `feat/logo-browser-package-admission-20261204`.
Isolated checkout: dedicated Brickwright clone for this package-admission task.
Base: `6015dd3b6cb4ecf6f4c5a838153813830903a3ce`.

## Scope

Admit the immutable standalone Pico Logo browser package qualified by supplier
PR #5, merged at `d6e62de4f5109a927fb688609970e2d33e9766ff`.
Compilation and packaging source is clean
`7b9519e3cd0ae07a7d1cd9ec80775d30af6254b4`; the hosted archive SHA-256 is
`68c1ae9ddc0e45c6e785875cccff58ca0fa07e36eae874a218b4b04e3c1bde37`.
Supplier browser run 47214493965 executed all 13 scenarios successfully; its
runtime and CI provenance are preserved in the supplier qualification record.

Owned paths:

- `pico-logo-browser.lock.json`, `scripts/package-pico-logo.mjs`,
  `test/pico-logo-package.test.mjs`, its entry in `test/source-suite.json`,
  and focused original fixtures if needed.
- The unchanged 21-file package in
  `overlay/scratch-gui/static/pico-logo/` and its generated, untracked
  `packages/scratch-gui/static/pico-logo/` output, following the ACK pattern.
- The exact `static/pico-logo/` byte-preservation clause in both tracked
  `overlay/scratch-gui/webpack.config.js` and
  `packages/scratch-gui/webpack.config.js`; other build behavior is unchanged.
- `docs/LOGO-WASM.md`, the Logo sections of `PLAN.md` and `ROADMAP.md`,
  `docs/LOGO-LANGUAGE-PLAN.md`, package admission receipts under
  `docs/receipts/logo-wasm-admission-20261204/`, and this claim.

The importer takes a local authenticated archive, preserves supplier bytes and
notices, and verifies package trees against externally pinned identities.
Its staged output is ready for subsequent Code integration.

## Intake and ownership boundary

Supplier PR #5 is merged and Brickwright documentation PR #2198 is merged.
The non-ancestral supplier checkpoint branches are already integrated by
content. Active Code IDE claims and open PRs #2126, #2164 and #2131 overlap
the shared editor/profile/run surfaces. This lane does not edit their files,
register or enable a Logo profile, change authored-source persistence,
reimplement the supplier runtime, or alter existing vendor pins and gates.
Existing Berkeley Logo guest routes retain their own ownership.

CL04 Code/Controller integration remains open until exact-source editing,
engine-aware save/reopen, import/export, Stop/reset/navigation ownership,
turtle rendering and existing language regressions pass in the consumer UI.

The completed CL02 handoff claim contains one local machine path that the
unchanged lane validator rejects. This continuation also owns replacing only
that checkout description in `lanes/2026-12-03-logo-session-receipt.md` with a
public task description; all ownership, scope and evidence remain intact.

## Qualification

Verify the trusted archive digest and bounded regular-file inventory before
extraction. Check source/tree/build identities, every file's bytes/mode/hash,
all notices, deterministic staged contents and exact mirror equivalence.
Exercise rejection of altered archives, rewritten self-consistent manifests,
missing/extra/unsafe/symlink entries and a failed replacement preserving the
previous package. Execute the staged WASM through its unchanged loader with
independently expected output and failure recovery. Register the dependency-light package tests in the existing default source
suite as well as the unchanged full test glob, so ordinary PR qualification
executes them. Preserve every existing gate and suite entry.

## Implementation result

Claim merged through [PR #2206](https://github.com/CrispStrobe/brickwright/pull/2206)
at `69049e6997e5e8c4b8e05bcccfb5551f6e5170fa`. The coherent implementation is
saved at `334568564c11182db704c3e7f69aaf2bd0e2b266`; this final candidate adds
the available qualification receipts and closes only the package-admission lane.

- Default source suite: 275/275 passed, zero skips, on the clean implementation
  checkpoint, compared with the pre-change baseline of 259/259.
- Focused admission suite: 16/16 passed, including the unchanged compiled WASM,
  externally pinned identity, altered/self-consistent input refusal and
  publication/rollback recovery. Two destination-preservation regressions first
  failed, then passed with the guard; unrelated or modified contents are retained.
- Existing integration script succeeded. Tracked and generated packages each
  match all 21 original files. Both tracked webpack configurations are identical.
- Actual production webpack copy/optimization preserved all 21 files. Removing
  only the Pico Logo clause changed six JavaScript members, including the loader;
  neighboring ordinary JavaScript remained optimized in both cases.
- The completed inherited claim's checkout description was corrected within the
  declared scope. The unchanged lane validator passed 6/6 afterward.

The [receipt](../docs/receipts/logo-wasm-admission-20261204/README.md) retains
the original archive, raw positive/failing TAP, replay script and file hashes.
The implementation PR provides the one hosted qualification of this final
candidate. Full CL04 Code/Controller acceptance remains open under the shared
Code owners; this lane enables no new profile or browser/UI capability claim.
