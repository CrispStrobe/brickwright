# Compiler-adoption host binding correction — 2026-11-29

## Original failure and exact attribution

Original Build unit 3/8, job 141355471950 in run 46264945701, failed `test/gate-shapes.test.mjs`: the newly introduced host-GCC invocation in the adoption test was an unreviewed AMBIENT-BINDING site. The original unit census was 2,040 tests: 2,036 passes, one failure, two existing skips and one existing TODO, with no cancellations. This original failure remains recorded as red.

The scanner and baseline are byte-identical at main `6998ae23`, candidate `006f8a3d` and composition `1ea19bce`. The adoption test is absent at `6998` and is identical in the failed candidate and composition. The full current scan covers exactly test/ and scripts/, 3,487 files, with 11 ambient findings: the new literal `execFileSync('gcc', ...)` plus the unchanged ten Python/Git sites. The global baseline remains 10. The external GCC oracle executes C emitted by the actual locked CrispBASIC package and production adapter.

## Measured behavior and bounded correction

Independent execution of the untouched source at `006f` passed 3/3 with real GCC. With an empty child PATH, both actual C execution cases failed specifically with GCC ENOENT while the adapter diagnostic passed. With an executable GCC fixture returning 73, both C execution cases failed with that status while the diagnostic passed. No case was skipped or cancelled.

The reviewed correction is commit `5d60f59948856d99867fbd8661077eea46b54dbd`, tree `f0b76304e3f710ecf6ece61ccbc5c1a0cd3c85b7`, parent `1ea19bceee475694973c755563557aac9122c3ed`. It changes only the existing adoption test. A private gccEnv option is passed only to the same literal GCC child invocation and defaults to the original environment. Two new controls traverse the real locked packager, production adapter and native-C helper, asserting missing-GCC ENOENT/path and nonzero 73/exact-stderr failures. Neither mutates global process.env. All three original control bodies remain byte-identical and positive execution still uses real GCC.

Only after the two refusal controls passed, one reviewed-site annotation was added beside that exact invocation. It states the intentional external oracle and names its failure controls. The scanner and baseline files remain unchanged: blobs `84f22d97a0be37026f6be7aebe7522726aa2976c` and `f179c83038a7d1f1ad83723df62d28de593b3449`. No threshold, scope, timeout, budget or fallback was changed.

The complete before pair passed 14/15 (three adoption plus twelve gate-shape tests), with only 11-versus10 failing. With the annotation withheld, all five adoption controls passed, while the scan still found 11 across the same 3,487 files. The final complete pair passes **17/17**, zero failures, cancellations, skips or TODOs. The final scan has exactly 10 findings across 3,487 files; the remaining findings are exactly identical in file, line and detail, and every other finding class stays zero. Thus the narrow admission follows a measured, regression-tested review; it does not hide an untested tool failure.

Independent review accepted the source and controls. Local Node was v24.22.3. The observed local oracle was /usr/bin/gcc, resolving to /usr/bin/x86_64-linux-gnu-gcc-14, GCC 14.2.0 (Debian 14.2.0-19), target x86_64-linux-gnu, executable SHA256 a23ecab8ff08f09ad8c80602c2c5df7f49e09c25905cb8975902e101bf72635f. This records that observation; the host GCC version remains unpinned. Fresh hosted qualification uses the repository's existing CI selection.

## Complete official original artifact

The complete original [unit-shard-3 artifact](https://github.com/CrispStrobe/brickwright/actions/runs/46264945701/artifacts/15315162026) is retained unchanged as [hosted-unit3-original.zip](hosted-unit3-original.zip). GitHub's artifact metadata binds artifact 15315162026 to run 46264945701 and head `006f8a3dc6be184ae9031707d95a8c64bda73edf`. The downloaded ZIP exactly matches GitHub's declared digest; its complete TAP member was independently streamed and rehashed. The archive also retains its test census, GUI scope and admitted Arrays input/provenance.

| Representation | Bytes | SHA256 |
| --- | ---: | --- |
| Official ZIP | 6,048,027 | `7ec4888c20428bf1e7a0c04089c95603ee23d4df42124db8d1c5f3e8ef6c5f4e` |
| Complete TAP member | 36,381,862 | `46817be11780a97f61ac3bec22552052e69c92a2f7e767b12d14a1a5833dde44` |

## Complete local before/after evidence

Join each JSON line array with an empty string and encode as UTF-8 to recover the exact original bytes. These are historical narrative records under the existing documentation role.

### Original complete adoption and audit pair

Original bytes: 3137. SHA256: `fc3b2c7b35b4ced119deb0473a798644e43dec4184ce1160c0b3d980b4fda3e8`.

```json
[
  "(node:61) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/overlay/scratch-gui/src/lib/crispbasic-compiler.js is not specified and it doesn't parse as CommonJS.\n",
  "Reparsing as ES module because module syntax was detected. This incurs a performance overhead.\n",
  "To eliminate this warning, add \"type\": \"module\" to /workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/package.json.\n",
  "(Use `node --trace-warnings ...` to show where the warning was created)\n",
  "✔ the adopted packaged compiler executes negative STRING$ repetition as an empty string (237.903163ms)\n",
  "✔ the adopted packaged compiler preserves numeric FN-dollar expression boundaries (198.400165ms)\n",
  "✔ the real compiler adapter preserves the mixed-result boundary diagnostic and source lines (10.757288ms)\n",
  "✔ a guarded skip inside a file walk with no report beside it is caught; a reported one, a name-only one and a nested line loop are not (536.733091ms)\n",
  "✔ a window whose result reaches a predicate is still caught (190.906696ms)\n",
  "✔ a window that only shortens a failure message is not a suspect (126.445869ms)\n",
  "✔ truncating a diff against an empty expectation cannot change a verdict (55.232763ms)\n",
  "✔ selecting a row of a structure is a domain, not a window (68.845415ms)\n",
  "✔ a deliberate demonstration may be marked, and the marker must be honoured (149.85592ms)\n",
  "✔ a discarded precondition failure is caught (187.023181ms)\n",
  "✔ an appearance used to synchronise is not an appearance assertion (388.899023ms)\n",
  "✔ every rule still fires — all seven, from one fixture (61.163202ms)\n",
  "✔ AMBIENT-BINDING fires on a path that is READ, not on one merely mentioned (210.63916ms)\n",
  "✖ no new gate-shape suspects (789.744508ms)\n",
  "✔ machine reseating inspects complete part elements while rejecting absent or other targets (23.561603ms)\n",
  "ℹ tests 15\n",
  "ℹ suites 0\n",
  "ℹ pass 14\n",
  "ℹ fail 1\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 2956.066447\n",
  "\n",
  "✖ failing tests:\n",
  "\n",
  "test at test/gate-shapes.test.mjs:295:1\n",
  "✖ no new gate-shape suspects (789.744508ms)\n",
  "  AssertionError [ERR_ASSERTION]: AMBIENT-BINDING: 11 suspects, baseline 10. A gate whose capture can be truncated, whose scope is a fixed character window, whose membership test sees only the last path segment, or which proves a thing appears but never that it leaves, stops biting silently. Fix it, or state why it is safe and raise the baseline in the same commit.\n",
  "      at TestContext.<anonymous> (file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/test/gate-shapes.test.mjs:323:16)\n",
  "      at Test.runInAsyncScope (node:async_hooks:227:14)\n",
  "      at Test.run (node:internal/test_runner/test:1402:25)\n",
  "      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)\n",
  "      at Test.postRun (node:internal/test_runner/test:1542:19)\n",
  "      at Test.run (node:internal/test_runner/test:1467:12)\n",
  "      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {\n",
  "    generatedMessage: false,\n",
  "    code: 'ERR_ASSERTION',\n",
  "    actual: false,\n",
  "    expected: true,\n",
  "    operator: '==',\n",
  "    diff: 'simple'\n",
  "  }\n"
]
```

### Refusal controls with annotation withheld

Original bytes: 1136. SHA256: `546905fb626143e616627e4122aba86b8c2cbbdcc57022450b70a746052a4ae1`.

```json
[
  "(node:34) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/overlay/scratch-gui/src/lib/crispbasic-compiler.js is not specified and it doesn't parse as CommonJS.\n",
  "Reparsing as ES module because module syntax was detected. This incurs a performance overhead.\n",
  "To eliminate this warning, add \"type\": \"module\" to /workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/package.json.\n",
  "(Use `node --trace-warnings ...` to show where the warning was created)\n",
  "✔ the adopted packaged compiler executes negative STRING$ repetition as an empty string (224.205238ms)\n",
  "✔ the adopted packaged compiler preserves numeric FN-dollar expression boundaries (230.435607ms)\n",
  "✔ the real compiler adapter preserves the mixed-result boundary diagnostic and source lines (13.867895ms)\n",
  "✔ missing GCC fails the actual adoption path without a skip or fallback (18.852955ms)\n",
  "✔ nonzero GCC fails the actual adoption path with its exit status and stderr (74.318865ms)\n",
  "ℹ tests 5\n",
  "ℹ suites 0\n",
  "ℹ pass 5\n",
  "ℹ fail 0\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 719.046676\n"
]
```

### Final complete adoption and audit pair

Original bytes: 2172. SHA256: `fea38736077966c3c4d847c1cb0598b981eb7bcceec7ff107bb95c6e67c00c79`.

```json
[
  "(node:34) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/overlay/scratch-gui/src/lib/crispbasic-compiler.js is not specified and it doesn't parse as CommonJS.\n",
  "Reparsing as ES module because module syntax was detected. This incurs a performance overhead.\n",
  "To eliminate this warning, add \"type\": \"module\" to /workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/package.json.\n",
  "(Use `node --trace-warnings ...` to show where the warning was created)\n",
  "✔ the adopted packaged compiler executes negative STRING$ repetition as an empty string (235.050131ms)\n",
  "✔ the adopted packaged compiler preserves numeric FN-dollar expression boundaries (203.64803ms)\n",
  "✔ the real compiler adapter preserves the mixed-result boundary diagnostic and source lines (11.055154ms)\n",
  "✔ missing GCC fails the actual adoption path without a skip or fallback (13.815497ms)\n",
  "✔ nonzero GCC fails the actual adoption path with its exit status and stderr (79.085666ms)\n",
  "✔ a guarded skip inside a file walk with no report beside it is caught; a reported one, a name-only one and a nested line loop are not (592.281219ms)\n",
  "✔ a window whose result reaches a predicate is still caught (195.105025ms)\n",
  "✔ a window that only shortens a failure message is not a suspect (111.112219ms)\n",
  "✔ truncating a diff against an empty expectation cannot change a verdict (56.530456ms)\n",
  "✔ selecting a row of a structure is a domain, not a window (66.800681ms)\n",
  "✔ a deliberate demonstration may be marked, and the marker must be honoured (130.500264ms)\n",
  "✔ a discarded precondition failure is caught (240.369507ms)\n",
  "✔ an appearance used to synchronise is not an appearance assertion (469.036396ms)\n",
  "✔ every rule still fires — all seven, from one fixture (61.490844ms)\n",
  "✔ AMBIENT-BINDING fires on a path that is READ, not on one merely mentioned (189.247439ms)\n",
  "✔ no new gate-shape suspects (454.810341ms)\n",
  "✔ machine reseating inspects complete part elements while rejecting absent or other targets (20.534994ms)\n",
  "ℹ tests 17\n",
  "ℹ suites 0\n",
  "ℹ pass 17\n",
  "ℹ fail 0\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 2750.089945\n"
]
```
