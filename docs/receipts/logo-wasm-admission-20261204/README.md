# Pico Logo browser package admission — 4 December 2026

## Qualification scope

This receipt covers the first CL04 consumer slice: admission of the exact
qualified supplier package and preservation of its static assets. It does not
enable a new Code profile or qualify Brickwright's editor, Controller, source
persistence, browser lifecycle or offline cache.

Supplier CL03 is complete for the initial Linux Chromium standalone profile.
[Supplier PR #5](https://github.com/CrispStrobe/pico-logo/pull/5) merged at
`d6e62de4f5109a927fb688609970e2d33e9766ff`; the permanent
[qualification receipt](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md)
contains its original report, screenshot, archive and raw CI logs.

## Exact input

| Item | Reviewed value |
| --- | --- |
| Clean supplier source | `7b9519e3cd0ae07a7d1cd9ec80775d30af6254b4` |
| Supplier source tree | `40ee93db21af91a1acc292d357a1e559cd2986a6` |
| Original archive | [`pico-logo-browser-7b9519e.tar.gz`](pico-logo-browser-7b9519e.tar.gz) |
| Archive bytes | 176,423 |
| Archive SHA-256 | `68c1ae9ddc0e45c6e785875cccff58ca0fa07e36eae874a218b4b04e3c1bde37` |
| Admitted inventory | 21 unchanged regular files, including eight notice files |
| Browser qualification | [Run 47214493965](https://github.com/CrispStrobe/pico-logo/actions/runs/47214493965), 13/13 scenarios passed |
| Supplier repository checks | [Run 47214493911](https://github.com/CrispStrobe/pico-logo/actions/runs/47214493911), all five jobs passed |

The external consumer lock pins every file independently, including the
original manifest and build receipt. The earlier `4b0c613` archive has identical
loader/WASM bytes but different source metadata and archive identity. It is not
the selected input.

## Local qualification

All runs below used Node 24.22.3. The repository's default PR source job also
selects Node 24. Raw test output preserves the actual assertion counts.

| Check | Result | Receipt |
| --- | --- | --- |
| Pre-change default source suite | 259 passed, zero failed/skipped | [`source-baseline.tap`](source-baseline.tap) |
| Expanded default source suite on the saved implementation | 275 passed, zero failed/skipped | [`source-candidate.tap`](source-candidate.tap) |
| Initial package suite | 13 passed, zero failed/skipped | [`package-initial.tap`](package-initial.tap) |
| Destination preservation negative control, before guard | 14 passed, two expected failures | [`destination-negative.tap`](destination-negative.tap) |
| Package suite with destination guard | 16 passed, zero failed/skipped | [`package-focused.tap`](package-focused.tap) |
| Lane validator before inherited path correction | One failure among six tests | [`inherited-lane-failure.tap`](inherited-lane-failure.tap) |
| Lane validator after the correction | Six passed, zero failed/skipped | [`lane-validation.tap`](lane-validation.tap) |
| Lane validator with the final DONE entry | Six passed, zero failed/skipped | [`lane-final.tap`](lane-final.tap) |
| Actual production copy/optimizer plus removed-clause control | Both cases passed; all 21 admitted files retained exact bytes | [`emitted-assets.json`](emitted-assets.json) |
| Existing integration script and generated package verification | Passed; tracked source and generated copy each match all 21 archive files | [`integration.log`](integration.log), [`integrated-package.json`](integrated-package.json) |

The expanded source suite ran on clean implementation checkpoint
[`334568564c11182db704c3e7f69aaf2bd0e2b266`](https://github.com/CrispStrobe/brickwright/commit/334568564c11182db704c3e7f69aaf2bd0e2b266),
tree `ec436cf2cf27364ad60d19164ce7afc61f3ca4dc`. The final candidate adds only
these result records, documentation status and the lane's DONE entry; its
package, importer, tests and webpack code are unchanged. The machine-readable
[`qualification.json`](qualification.json) binds the source run, package and
supplemental proof inputs. [`SHA256SUMS`](SHA256SUMS) covers the retained files.
Hosted implementation results were not yet available when this candidate was
prepared; the implementation PR's checks carry that verdict.

## Behavior and failure controls

The package tests authenticate the original archive, relocate it into a path
with spaces and Unicode, compare the complete 21-file inventory and verify the
compiled module through the unchanged loader. Independent expected outputs are
`42\n`, then an explicit error with no subsequent output, then `false\n42\n`;
native run IDs advance through `0:1`, `0:2` and `0:3`. Linear memory remains
32 MiB.

Negative cases alter or truncate archives, add bytes or inventory, remove
notices, change modes, introduce unsafe names or symbolic links, and rewrite
runtime/metadata together with self-consistent manifests. All are refused by
the independent lock. Forced publication failure restores the previous
package; forced rollback failure retains its verified backup for recovery.

Review found that a mistyped destination could replace unrelated existing
contents. Two tests first reproduced that defect. The importer now requires
an existing nonempty destination to match the reviewed package before creating
staging files. Unrelated or locally modified contents remain untouched. Empty
directories and valid reinstallation remain supported. There is no force flag.

The inherited completed Logo claim contained a local checkout path rejected by
the unchanged lane validator. Only that checkout description was replaced with
a public task description; ownership, scope and evidence were preserved.

## Production asset preservation

The package test parses both real webpack configurations and checks the actual
`static` copy pattern and byte-preservation function. Removing only the new
`static/pico-logo/` clause is its negative control. Neighboring paths must not
inherit that exemption.

[`verify-emitted.mjs`](verify-emitted.mjs) additionally runs the installed
webpack and CopyWebpackPlugin in production mode using the shipping copy
pattern and policy. It compares all emitted package files to the independently
hashed original archive, checks that neighboring ordinary JavaScript is still
optimized, and removes only the Pico Logo clause for a mutation run. This
supplemental proof is limited to the copy and optimizer path; it is not a full
GUI build or consumer browser result.

The qualified run preserved all 21 files. Removing the clause changed six
JavaScript members, including `runtime/pico-logo.mjs`; neighboring ordinary
JavaScript was optimized in both runs. The JSON report records tool versions,
candidate-input hashes and every emitted file's size and hash.

## Reproduction

From the repository root, with the repository's declared dependencies installed:

```sh
node scripts/package-pico-logo.mjs --archive \
  docs/receipts/logo-wasm-admission-20261204/pico-logo-browser-7b9519e.tar.gz
node scripts/package-pico-logo.mjs --check
node --test test/pico-logo-package.test.mjs
npm run test:source
node docs/receipts/logo-wasm-admission-20261204/verify-emitted.mjs /tmp/logo-emitted-replay.json
```

The admitted archive is local. The importer has no network download or
supplier-build path. The default source suite includes the package tests and
preserves every existing suite entry. The supplemental webpack replay needs
the GUI dependencies; ordinary package/source tests need only root dependencies
and Python 3.

The remaining CL04 Code/Controller acceptance and active shared-path ownership
are listed in [`docs/LOGO-WASM.md`](../../LOGO-WASM.md).
