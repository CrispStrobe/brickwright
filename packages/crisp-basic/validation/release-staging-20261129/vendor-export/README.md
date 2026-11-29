# Consumer export correction

This addendum follows source checkpoint `a652223d` and evidence candidate
`ae0c05a3`. Their receipts remain historical and unchanged. The release-digest
and event-policy corrections were valid upstream, but putting the workflow
test in portable `npm test` introduced a consumer regression: Brickwright
excludes `.github/` and `tools/` when it vendors the unmodified package.

An independent export using Brickwright's actual `upstreamFiles`/`readBlob`
helpers, with all exported files indexed, reproduces **212 passed, one failed,
zero skipped** at `a652223d`. The sole failure is the workflow test's import-time
`ENOENT` for `.github/workflows/ci.yml`. `before-receipt.json` and
`before-indexed-export.log` retain that execution. Earlier unindexed exports
also failed the tracked BASIC census; those setup failures are not the product
finding.

The ten event-policy checks now live beside the workflow under `.github/tests/`.
Native and CPU-emulation source gates execute them explicitly. Portable
`npm test` retains all 21 staging-integrity checks and has no dependency on
`.github/`. No assertion is skipped and the consumer's exclusion policy is
unchanged.

Both upstream gates also run `.github/scripts/check-vendor-export.mjs`. It
exports Git blobs under the exact two exclusions, indexes the resulting files,
checks every blob and mode, and runs the real portable suite. This catches
future imports of repository-only files before a supplier refresh.

| Corrected execution | Result |
| --- | ---: |
| Upstream portable source suite | 212/212 |
| Separate repository event-policy checks | 10/10 |
| Indexed export from actual consumer helpers | 212/212 |
| New upstream export regression gate | 212/212 |

These runs have zero failures, skips, or cancellations. There are **222 distinct
upstream tests**; the two exported executions repeat the 212 portable tests.
All use a writable workspace `TMPDIR`. The helper and new gate each verified
385 exported files; their source trees differ only in excluded `.github/`
files. `after-receipt.json` records the frozen source trees, changed source
blob identities and SHA-256 values, and complete log hashes. This addendum adds
evidence only to the tested executable source. Hosted qualification belongs
to the actual later commit and is not supplied by these local runs.
