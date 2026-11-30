# Node runtime contract correction

## Observed defect and result

The original 30cd Build unit 7 failed `package.json declares the Node floor CI runs on, and .nvmrc agrees` because the test treated every job except `build` as Node 22. The new `basic` source-check job already uses Node 24. At the exact parent `b6e2fb234c50558e49430c6b66f67d7cf3aa90d0`, `package.json` still declares `>=22` and `.nvmrc` is `22`. The workflow policy is correct; its older test omitted the new preferred-runtime job.

The unchanged two-file runtime/policy suite reproduced **10/11 passing, one failure**. The corrected suite passes **12/12, zero failures, cancellations, skipped tests or TODO outcomes**. The added test executes 12 mutations against the actual workflow job blocks: incorrect version, removed selection, duplicated real setup step and removed required job for each of `basic`, `build` and `unit`.

## Bounded correction

Only `test/node-preflight.test.mjs` changes. It requires exactly one selected runtime in each required job: `basic` and `build` use 24, and `unit` uses 22. All other existing job-version expectations remain 22. The package floor, `.nvmrc`, preflight implementation, complete workflow and actual CI selection/admission scripts remain byte-identical. The three remaining original tests are byte-identical. No run, label, dispatch, workflow or supplier pin is changed.

The local execution used Node v24.22.3 and the exact TMPDIR/commands in the receipts below. Other environment values were inherited. This is bounded local qualification; it does not change the original failed hosted result or claim a fresh hosted pass. Node 22 was not separately installed or executed locally; its declared support and CI unit selection remain unchanged.

## Exact identities

```json
{
  "base": "b6e2fb234c50558e49430c6b66f67d7cf3aa90d0",
  "baseTree": "9c17d81c90009ed7e2a702c66b51f14e38964c21",
  "codeTreeBeforeEvidence": "ba7012c656d3128e04a0168782bfa86458c0db9f",
  "sourcePath": "test/node-preflight.test.mjs",
  "beforeSourceSha256": "7b253c705e015847d706e4b579acf187f555ff8f82541b116ed551cce4f232c7",
  "afterSourceSha256": "37051a0980da8b948a7355eea37ddfd038d93b53d873717c4d1997315aa7bbf1",
  "afterSourceBlob": "e5f8e3127100665cc7ee65040a73285356b20160",
  "unchangedInputs": [
    {
      "path": "package.json",
      "bytes": 14105,
      "sha256": "7299215fea9f8d360835ac0f939772f59ffbdd9010320fd3c31a0cd4b3e39529",
      "gitBlob": "711e984edbd9233f42f34cec2e88ec95c38b9e0c"
    },
    {
      "path": ".nvmrc",
      "bytes": 3,
      "sha256": "f14b4987904bcb5814e4459a057ed4d20f58a633152288a761214dcd28780b56",
      "gitBlob": "2bd5a0a98a36cc08ada88b804d3be047e6aa5b8a"
    },
    {
      "path": ".github/workflows/build.yml",
      "bytes": 367960,
      "sha256": "df1b8c353990728056d2a98fbe51b6a8951fecf590242475987747ec53954916",
      "gitBlob": "c1a398e25b583991fad5dcc639aec6368030364c"
    },
    {
      "path": "scripts/check-node.mjs",
      "bytes": 2655,
      "sha256": "d98ce16418726e1709d24fea51f30225ee76244f495b1926caef4346ba5e193f",
      "gitBlob": "6cbf33dbb81a37827a0ee20f0bca8044be5af60c"
    },
    {
      "path": "scripts/ci-docs-only.mjs",
      "bytes": 3526,
      "sha256": "09a17921020e0b13404d0409f7404bf52764c2f580852e01151e260fe8680e6f",
      "gitBlob": "3c0b727aa8c86c6e8ce427793004342009110dbd"
    },
    {
      "path": "test/ci-docs-only.test.mjs",
      "bytes": 9903,
      "sha256": "b88abe44d23fdaf04f16cb6d59f5e06a5173fb80f73d0bf18f8752fa22125dc7",
      "gitBlob": "fbf2b1998de4f5a82f8b5bc2ec49727c021f12a4"
    }
  ],
  "otherThreeExistingTestBodiesByteIdentical": true,
  "mutationCases": 12,
  "node": "v24.22.3",
  "before": {
    "source": "b6e2fb234c50558e49430c6b66f67d7cf3aa90d0",
    "tree": "9c17d81c90009ed7e2a702c66b51f14e38964c21",
    "command": [
      "node",
      "--test",
      "--test-reporter=tap",
      "test/node-preflight.test.mjs",
      "test/ci-docs-only.test.mjs"
    ],
    "cwd": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129",
    "node": "v24.22.3",
    "environment": {
      "TMPDIR": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/.build/node-runtime-evidence/tmp"
    },
    "exit": 1,
    "counts": {
      "tests": 11,
      "pass": 10,
      "fail": 1,
      "cancelled": 0,
      "skipped": 0,
      "todo": 0
    },
    "path": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/.build/node-runtime-evidence/before.log",
    "bytes": 3280,
    "sha256": "8242e855448787183696f900213005b4304831d50d7fb74d7f8e31134200e690"
  },
  "after": {
    "sourceParent": "b6e2fb234c50558e49430c6b66f67d7cf3aa90d0",
    "command": [
      "node",
      "--test",
      "--test-reporter=tap",
      "test/node-preflight.test.mjs",
      "test/ci-docs-only.test.mjs"
    ],
    "cwd": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129",
    "node": "v24.22.3",
    "environment": {
      "TMPDIR": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/.build/node-runtime-evidence/tmp"
    },
    "exit": 0,
    "counts": {
      "tests": 12,
      "pass": 12,
      "fail": 0,
      "cancelled": 0,
      "skipped": 0,
      "todo": 0
    },
    "path": "/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/.build/node-runtime-evidence/after.log",
    "bytes": 2811,
    "sha256": "c0063e1359c0c66479e8a7f0fc06022fc8b52407a43f3213fa8379532dd46b43"
  }
}
```

## Complete local evidence

Each JSON string array preserves the original UTF-8 bytes when concatenated without a separator.

### before.log

Bytes: 3280. SHA-256: `8242e855448787183696f900213005b4304831d50d7fb74d7f8e31134200e690`.

```json
[
  "TAP version 13\n",
  "# Subtest: docs-only is the push trigger filter applied to the PR, failing closed\n",
  "ok 1 - docs-only is the push trigger filter applied to the PR, failing closed\n",
  "  ---\n",
  "  duration_ms: 2.358273\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the CLI prints a GITHUB_OUTPUT line\n",
  "ok 2 - the CLI prints a GITHUB_OUTPUT line\n",
  "  ---\n",
  "  duration_ms: 209.738518\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: Academy-only changes select lesson checks including generated mirrors\n",
  "ok 3 - Academy-only changes select lesson checks including generated mirrors\n",
  "  ---\n",
  "  duration_ms: 0.609655\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: build.yml wires the tiers: scope, gate, fast and thorough conditions\n",
  "ok 4 - build.yml wires the tiers: scope, gate, fast and thorough conditions\n",
  "  ---\n",
  "  duration_ms: 1.971786\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: actual workflow admission accepts selected tiers and rejects absent or invalid execution\n",
  "ok 5 - actual workflow admission accepts selected tiers and rejects absent or invalid execution\n",
  "  ---\n",
  "  duration_ms: 35.668173\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: actual workflow selector runs source checks by default and selects requested jobs\n",
  "ok 6 - actual workflow selector runs source checks by default and selects requested jobs\n",
  "  ---\n",
  "  duration_ms: 46.491284\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: admission matrix rejects buildable missing-branch and unconditional-success mutations\n",
  "ok 7 - admission matrix rejects buildable missing-branch and unconditional-success mutations\n",
  "  ---\n",
  "  duration_ms: 29.675979\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: package.json declares the Node floor CI runs on, and .nvmrc agrees\n",
  "not ok 8 - package.json declares the Node floor CI runs on, and .nvmrc agrees\n",
  "  ---\n",
  "  duration_ms: 9.495956\n",
  "  type: 'test'\n",
  "  location: '/workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/test/node-preflight.test.mjs:18:1'\n",
  "  failureType: 'testCodeFailure'\n",
  "  error: |-\n",
  "    basic Node runtime\n",
  "    \n",
  "    24 !== 22\n",
  "    \n",
  "  code: 'ERR_ASSERTION'\n",
  "  name: 'AssertionError'\n",
  "  expected: 22\n",
  "  actual: 24\n",
  "  operator: 'strictEqual'\n",
  "  stack: |-\n",
  "    TestContext.<anonymous> (file:///workspace/scratch/be1c59ce59d3/brickwright-node-contract-20261129/test/node-preflight.test.mjs:28:48)\n",
  "    Test.runInAsyncScope (node:async_hooks:227:14)\n",
  "    Test.run (node:internal/test_runner/test:1402:25)\n",
  "    Test.start (node:internal/test_runner/test:1262:17)\n",
  "    startSubtestAfterBootstrap (node:internal/test_runner/harness:387:17)\n",
  "  ...\n",
  "# Subtest: every npm test script runs the preflight FIRST — and nothing else does\n",
  "ok 9 - every npm test script runs the preflight FIRST — and nothing else does\n",
  "  ---\n",
  "  duration_ms: 0.375021\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the verdict: below the floor refuses by name with the install hint; at or above it says nothing\n",
  "ok 10 - the verdict: below the floor refuses by name with the install hint; at or above it says nothing\n",
  "  ---\n",
  "  duration_ms: 0.795238\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the script itself: exit 0 and silent on a Node that satisfies the floor, exit 2 with the sentence below it\n",
  "ok 11 - the script itself: exit 0 and silent on a Node that satisfies the floor, exit 2 with the sentence below it\n",
  "  ---\n",
  "  duration_ms: 106.55786\n",
  "  type: 'test'\n",
  "  ...\n",
  "1..11\n",
  "# tests 11\n",
  "# suites 0\n",
  "# pass 10\n",
  "# fail 1\n",
  "# cancelled 0\n",
  "# skipped 0\n",
  "# todo 0\n",
  "# duration_ms 498.54118\n"
]
```

### after.log

Bytes: 2811. SHA-256: `c0063e1359c0c66479e8a7f0fc06022fc8b52407a43f3213fa8379532dd46b43`.

```json
[
  "TAP version 13\n",
  "# Subtest: docs-only is the push trigger filter applied to the PR, failing closed\n",
  "ok 1 - docs-only is the push trigger filter applied to the PR, failing closed\n",
  "  ---\n",
  "  duration_ms: 2.02967\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the CLI prints a GITHUB_OUTPUT line\n",
  "ok 2 - the CLI prints a GITHUB_OUTPUT line\n",
  "  ---\n",
  "  duration_ms: 174.067609\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: Academy-only changes select lesson checks including generated mirrors\n",
  "ok 3 - Academy-only changes select lesson checks including generated mirrors\n",
  "  ---\n",
  "  duration_ms: 0.499524\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: build.yml wires the tiers: scope, gate, fast and thorough conditions\n",
  "ok 4 - build.yml wires the tiers: scope, gate, fast and thorough conditions\n",
  "  ---\n",
  "  duration_ms: 2.197928\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: actual workflow admission accepts selected tiers and rejects absent or invalid execution\n",
  "ok 5 - actual workflow admission accepts selected tiers and rejects absent or invalid execution\n",
  "  ---\n",
  "  duration_ms: 38.341768\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: actual workflow selector runs source checks by default and selects requested jobs\n",
  "ok 6 - actual workflow selector runs source checks by default and selects requested jobs\n",
  "  ---\n",
  "  duration_ms: 43.88293\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: admission matrix rejects buildable missing-branch and unconditional-success mutations\n",
  "ok 7 - admission matrix rejects buildable missing-branch and unconditional-success mutations\n",
  "  ---\n",
  "  duration_ms: 37.655795\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: package.json declares the Node floor CI runs on, and .nvmrc agrees\n",
  "ok 8 - package.json declares the Node floor CI runs on, and .nvmrc agrees\n",
  "  ---\n",
  "  duration_ms: 4.739921\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: actual workflow runtime contracts reject wrong, absent and duplicate selections\n",
  "ok 9 - actual workflow runtime contracts reject wrong, absent and duplicate selections\n",
  "  ---\n",
  "  duration_ms: 45.721971\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: every npm test script runs the preflight FIRST — and nothing else does\n",
  "ok 10 - every npm test script runs the preflight FIRST — and nothing else does\n",
  "  ---\n",
  "  duration_ms: 0.532973\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the verdict: below the floor refuses by name with the install hint; at or above it says nothing\n",
  "ok 11 - the verdict: below the floor refuses by name with the install hint; at or above it says nothing\n",
  "  ---\n",
  "  duration_ms: 0.897168\n",
  "  type: 'test'\n",
  "  ...\n",
  "# Subtest: the script itself: exit 0 and silent on a Node that satisfies the floor, exit 2 with the sentence below it\n",
  "ok 12 - the script itself: exit 0 and silent on a Node that satisfies the floor, exit 2 with the sentence below it\n",
  "  ---\n",
  "  duration_ms: 107.079456\n",
  "  type: 'test'\n",
  "  ...\n",
  "1..12\n",
  "# tests 12\n",
  "# suites 0\n",
  "# pass 12\n",
  "# fail 0\n",
  "# cancelled 0\n",
  "# skipped 0\n",
  "# todo 0\n",
  "# duration_ms 438.799181\n"
]
```
