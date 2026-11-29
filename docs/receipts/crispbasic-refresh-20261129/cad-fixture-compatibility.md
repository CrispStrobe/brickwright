# CAD fixture SDK compatibility correction — 2026-11-29

## Original inherited failure

[Original Build unit 4/8](https://github.com/CrispStrobe/brickwright/actions/runs/46264945701/job/141355471958) failed on consumer head `006f8a3d`, actual PR checkout b54ac205. Its full census was 2,778 tests: 2,774 passes, one failure, three existing skips, zero cancellations and zero TODOs. The sole failure was the equality between the shipping SDK commit `1c216663` and fixture qualification stamp `0b577f63`. The canonical DWG reproduction and both altered-fixture command refusal tests passed. This original run remains a failure.

The mismatch already exists at main `6998ae23`, current main `bc012542` and composed `1e130cf5`. The test, fixture provenance, loader, generator, DWG worker, both fixtures, retained factory and both licenses are object-identical across these revisions. Main PR #1877 adopted SDK `1c216663` through commit `34172ba5593fe7e6f2140b7941068d60bc5a69d2`, without refreshing the fixture qualification stamp.

## Independent compatibility evidence

The [exact upstream comparison](https://github.com/CrispStrobe/CrispCAD/compare/0b577f63d60424ead19e1aaa9cf602f81fee60ff...1c216663a28a7bc8adea8999a01be0555be8ec28) proves that `1c216663` is the direct child of `0b577f63`, with only simulation-controller telemetry and its test changed. Both complete 3,768-entry upstream trees retain the exact DWG factory, STEP copy and provenance, license and DWG worker source blobs. The 846-entry SDK maps differ only in entry/carrier chunks and sdk.js; SDK LICENSE and NOTICE bytes are unchanged.

The shipping worker remains 1,860,163 bytes, SHA256 ed3a1c7f4579a62e43bf3436e4b9cc04118fed9a2565aa4786146b507d3526bd. The DWG remains 6,448 bytes, SHA2568f84ee202b78ae048d584a35adf00c46c8df933e995fb35718940dca79464b5a. The STEP remains 112,694 bytes, SHA25612e0fa54576085011cc9f5221ad95aca62d565e051d995523d192d0a65797ce3. Every retained factory/source/license field and hash remains unchanged.

## Bounded correction and actual execution

Commit `81b20ed4236a21c6b4a13af50596f00603da566d`, tree `e74ef3756eac29279164c43819c210bf2e337369`, parent XZ correction `a80f2ab986e07a9398ca05fada59b2209f14d9f4`, changes only two fields in test/fixtures/cad/browser/provenance.json: cadSdk.commit advances `0b577f63` to `1c216663`, and cadSdk.previousCommit advances `02287df5` to `0b577f63`. The historical previous-worker record stays `02287df5`; original canonical source `7b736aa0` and Adafruit source `9f2a89f3` remain intact. No test, loader, generator, product, supplier, SDK pin, fixture payload, license, hash, assertion or refusal is edited.

The unchanged command `node --test test/cad-browser-fixtures.test.mjs` reproduced **3/4 passing** before the metadata refresh, with the sole commit-equality failure. After the two-field correction it passed **4/4**, zero failures/cancellations/skips: the real codec generated the canonical DWG in two fresh contexts, altered worker/factory inputs were refused, and both DWG/STEP commands refused same-size and truncated altered fixtures before launching a browser.

Local execution used Node v24.22.3. Its exact 16-package lockfile dependency closure contained 4,562,062 downloaded bytes; every SHA512 integrity value was verified. No install scripts, browser downloads or replacement source fixtures were used. Independent source review accepted the exact two-field delta. Fresh composed-head hosted Build qualification remains a separate required scope.

## Complete original hosted transcript

The unmodified original log is saved in [hosted-unit4-original.log.gz](hosted-unit4-original.log.gz), using deterministic lossless gzip. Decompression was verified byte for byte. The original raw Git blob is `7054abcd5a491c8a4ba67f0d6dfd21cd9f19c60a`.

Original UTF-8: 3,029,620 bytes, SHA256 `8dbcd968e8317be66ad62c08293c4220477505299cb83062c9914e22baf2fd9f`. Gzip: 430,734 bytes, SHA256 `543987483c9ecbf6267a5133636466ce95473c209ebf203879d2f7cd10968e15`.

## Complete local before/after transcripts

Join each JSON line array with an empty string and encode as UTF-8 to recover the exact original bytes. These are historical narrative records under the existing documentation role.

### Original complete fixture suite

Original bytes: 1539. SHA256: `739df9451bda9284c9b99c9769c19659a0f6e0d02ca9fad03c8311b213f5b021`.

```json
[
  "✖ CAD browser inputs retain their canonical source and license bytes (7.157656ms)\n",
  "(node:13) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time\n",
  "(Use `node --trace-warnings ...` to show where the warning was created)\n",
  "✔ the canonical DWG reproduces from fresh codec contexts and refuses altered generator inputs (1144.322537ms)\n",
  "✔ dwg browser command refuses a same-size altered fixture before launching (748.326177ms)\n",
  "✔ step browser command refuses a same-size altered fixture before launching (541.331155ms)\n",
  "ℹ tests 4\n",
  "ℹ suites 0\n",
  "ℹ pass 3\n",
  "ℹ fail 1\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 2635.971737\n",
  "\n",
  "✖ failing tests:\n",
  "\n",
  "test at test/cad-browser-fixtures.test.mjs:19:1\n",
  "✖ CAD browser inputs retain their canonical source and license bytes (7.157656ms)\n",
  "  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:\n",
  "  + actual - expected\n",
  "  \n",
  "  + '1c216663a28a7bc8adea8999a01be0555be8ec28'\n",
  "  - '0b577f63d60424ead19e1aaa9cf602f81fee60ff'\n",
  "  \n",
  "      at TestContext.<anonymous> (file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/test/cad-browser-fixtures.test.mjs:21:12)\n",
  "      at async Test.run (node:internal/test_runner/test:1409:7)\n",
  "      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {\n",
  "    generatedMessage: true,\n",
  "    code: 'ERR_ASSERTION',\n",
  "    actual: '1c216663a28a7bc8adea8999a01be0555be8ec28',\n",
  "    expected: '0b577f63d60424ead19e1aaa9cf602f81fee60ff',\n",
  "    operator: 'strictEqual',\n",
  "    diff: 'simple'\n",
  "  }\n"
]
```

### Requalified unchanged fixture suite

Original bytes: 675. SHA256: `9714dd95815ce49b38fe212c08e1887f29e763d940af472c95f7fcc994ec6998`.

```json
[
  "✔ CAD browser inputs retain their canonical source and license bytes (10.287683ms)\n",
  "(node:55) ExperimentalWarning: stripTypeScriptTypes is an experimental feature and might change at any time\n",
  "(Use `node --trace-warnings ...` to show where the warning was created)\n",
  "✔ the canonical DWG reproduces from fresh codec contexts and refuses altered generator inputs (898.104005ms)\n",
  "✔ dwg browser command refuses a same-size altered fixture before launching (656.320468ms)\n",
  "✔ step browser command refuses a same-size altered fixture before launching (490.8228ms)\n",
  "ℹ tests 4\n",
  "ℹ suites 0\n",
  "ℹ pass 4\n",
  "ℹ fail 0\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 2211.130279\n"
]
```
