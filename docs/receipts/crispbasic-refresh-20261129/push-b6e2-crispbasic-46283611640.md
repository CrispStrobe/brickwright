# Corrected portable fixture push: complete terminal evidence

**Automatic push run [46283611640](https://github.com/CrispStrobe/brickwright/actions/runs/46283611640), attempt 1, failed.** Seven jobs passed; production ran all 15 scenarios and failed one. No rerun, dispatch, cancellation or label mutation was requested by this monitor.

## Source and execution binding

- Exact push head: `b6e2fb234c50558e49430c6b66f67d7cf3aa90d0`.
- Exact tree: `9c17d81c90009ed7e2a702c66b51f14e38964c21`.
- Parent: original frozen PR1894 head `30cd6ac08cbbd7be46cc37df3e959bdd56a67fc9`.
- Source change: exactly the two active fixture signatures in `test/crispbasic-portable-restore.test.mjs`; all11 assertion bodies unchanged.
- Branch: `fix/crispbasic-portable-restore-20261129`.
- Created 2026-11-29T16:22:08Z; production completed 16:30:45Z; terminal run updated 16:30:46Z.
- All 8 intended expanded jobs materialized, and each complete log contains the exact b6e2 checkout.
- Compiler source pin remains `06aa0eb313c1556697eb7ffd865b02bd7be870e8`.

## Job results

| Job | Job ID | Actual result |
|---|---:|---|
| Locked C99 compiler assets and editor action | 141411128868 | success: 38/38; five locked compiler assets packaged and checked |
| wasm | 141411129080 | success: 198 runtime;11 parity;18 worker;442 integration = 441 pass + 1 expected identity skip;4 CAD physics;31 ownership;16 staged Chromium |
| Native x64 | 141411129086 | success: 212 package + 87 native; native structured.bas produces 55 and exits 0 |
| Native arm64 | 141411129114 | success: 212 package + 87 native; native structured.bas produces 55 and exits 0 |
| Portable CLI macos-15 | 141412058514 | success: 56/56; downloaded qualified WASM artifact digest verified |
| Portable CLI ubuntu-24.04-arm | 141412058540 | success: 56/56; downloaded qualified WASM artifact digest verified |
| production | 141412058545 | failure: 15 production scenarios:14 pass, 1 fail; 0 cancel/skip/TODO |
| Portable CLI windows-2025 | 141412058557 | success: 55/55; downloaded qualified WASM artifact digest verified |

All reported suite counts other than the expected dedicated integration identity skip have zero skipped/cancelled/TODO. The suites overlap; do not sum them as unique tests. The full supplier equality test explicitly skips without CRISPBASIC_DIR or BW_VENDOR_HISTORY_DIR; its real execution belongs to the separate Build job, not this dedicated run. The production post-setup-node cleanup step skipped after the failure, but every production browser scenario executed.

All 11 previously failing portable-restoration cases passed by exact test title in the 442-case integration run; the complete name-match receipt is in the archive. Their successful local source correction does not turn the independent production result green.

## Sole production failure

**production portable source round trip survives reopening and preserves its required runtime**

```text
locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for getByTestId('bw-crispbasic-controller-list').locator('summary')

    at /home/runner/work/brickwright/brickwright/scripts/verify-crispbasic-production.mjs:521:46
    at async TestContext.<anonymous> (/home/runner/work/brickwright/brickwright/scripts/verify-crispbasic-production.mjs:188:13)
```

The driver timed out at `scripts/verify-crispbasic-production.mjs:521:46` waiting for the controller disclosure inside the closed public Code-help panel. The archive retains the complete raw browser/job logs, result.json and failure screenshot. Root owns the separate public-help-route correction; this report preserves the original failure without rerunning or restating it as success.

Before Chromium, the complete production webpack build succeeded. The emitted payload verifier checked 25 exact runtime assets, 3 entry scripts and 596 lazy chunks; five independent compiler assets matched 06aa; all 846 CAD SDK digests and 22 robot projects matched. The browser run used Chromium 151.0.7922.34. The archived production environment names Node v24.22.3, NODE_ENV=production, CAD=1 and FPGA=1.

### Complete production scenario census

| Scenario | Result |
|---|---|
| production CodeMirror generates BBC BASIC from blocks and loads the interpreter only on Run | passed |
| production portable source round trip survives reopening and preserves its required runtime | failed |
| production portable generation drives the Circuit and To blocks preserves the refused source and project | passed |
| production portable toggle drives the retained latch while the clamped net remains low | passed |
| production undefined polling refuses and disables Run even after an error-banner newline | passed |
| production file import preserves error lines, Latin-1 and recursive input suspension | passed |
| production VDU renderer paints the expected pixels on identical repeated runs | passed |
| production Stop interrupts a tight interpreter loop and Reset permits a fresh run | passed |
| production Circuit import connects the displayed electrical solver and releases it on completion | passed |
| production Circuit Stop and circuit-file replacement revoke a waiting run without late output | passed |
| production BASIC drives the shipped Scout project and a second run resumes the same CAD world | passed |
| production BASIC Stop releases pins and motor ownership without discarding or stepping CAD | passed |
| production Connect Circuit refuses an absent supported board and ordinary BASIC stays usable | passed |
| production missing runtime reports the build instruction without silently loading another engine | passed |
| production Compile BASIC loads the locked C99 compiler and retains authored BASIC | passed |

## Artifact and source identities

| Artifact | ID | ZIP bytes | SHA-256 |
|---|---:|---:|---|
| crispbasic-production-b6e2fb234c50558e49430c6b66f67d7cf3aa90d0 | 15320025202 | 1930065 | `f3ab7ba6d2f42b8b294d39089ecb80f57df2899179c5214ae3fc07a58b38db07` |
| crispbasic-wasm-b6e2fb234c50558e49430c6b66f67d7cf3aa90d0 | 15319111380 | 123056 | `d7134c0d09d05256d6404743d8791d76b72d11c98bf4f7616ca57e24d1db7b5b` |

Both complete ZIPs are included in the permanent evidence archive, with every member length and SHA-256. Each API ZIP digest was independently verified. The three portable jobs explicitly verify the same downloaded WASM digest.

The WASM build records BBCSDL upstream `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, Emscripten 3.1.64 commit `a1fe3902bf73a3802eae0357d273d0e37ea79898`, and installer `a7c808831a666cc903fedb906c171a718cd97341`. The actual module SHA-256 is `66bc29cf09a830d0b2731243d3345c4ee10a4030a6c0167ae0581b27cace5f92`; WASM SHA-256 is `0a6a56cde38da0287d677aaa2f0beddc7c6cd938a5a56b34683b88f6e7e81031`. Both downloaded bytes match the build manifest.

All 9 local build-input hashes were independently compared to exact b6e2 Git bytes. All 25 emitted-runtime manifest identities were independently matched to those source bytes or the downloaded WASM artifact, and all 5 compiler manifest entries matched the locked exact b6e2 source. The actual browser-produced C download and retained authored BASIC were independently hashed against the result record. The source-artifact-binding receipt distinguishes manifest/source comparison from the hosted emitted-payload checks; the production archive does not include every emitted runtime/compiler module.

## Complete raw logs

| Job ID | UTF-8 bytes | SHA-256 |
|---:|---:|---|
| 141411128868 | 34703 | `fc644debd93facd93ac035dcea635695ec190013a541ad4d4cc00347ff5b79ad` |
| 141411129080 | 363705 | `8f677e3c00f8bc6026b47bc584f0a6bbbc9ffcd5a15cf1ebc007552f633e0af2` |
| 141411129086 | 137697 | `f5cc38f060222942e26fba514aee10f04bf13b6f916e51822456ceece8c07f3e` |
| 141411129114 | 138242 | `15c045f52c6a1368b1993434d8e36d124e8342d1e4feb4b1064712972ac95386` |
| 141412058514 | 41479 | `4e94a72974a895310a0b21c0bd359d9c6b39c1a777d53e8b39570e1c70310c23` |
| 141412058540 | 38425 | `f14df7496532f627d30b1c7549dfb062194591d1e13a1604280302eaf83b9418` |
| 141412058545 | 80322 | `927605c1015952846da41c2f8cf87124ca48c2b4740f93dcbfb023fe062485a5` |
| 141412058557 | 41548 | `ea21738038b08f40109da5204667ebf23a61a273f0a42ad1edb3efabd9d47481` |

Decoded logs were saved without truncation or line-ending normalization, including the Windows CRLF log. Run/jobs/commit/artifact responses, poll snapshots, exact prior-failure controls, full job logs, all production result/manifest records, source-binding proof and the screenshot are included.

## Permanent evidence package

- Archive: `push-b6e2-crispbasic-46283611640.tar.gz`.
- Bytes: 2297970.
- SHA-256: `6c36f57c5368904d2693cc677b1f64b07ea8ec7707f625258a16a71e639c805a`.
- Git blob: `1e4f0fe17eaa4256bbb2c0c3235c31deb63e2d40`.
- Files: 30. Every tar member was read back and byte-compared to the original.

The archive contains an evidence-manifest.json with original file byte lengths and SHA-256 values. It uses sorted tar members, fixed file metadata and deterministic gzip metadata.

This is exact b6e2 push evidence only. It is not evidence that PR1894 head 30cd, any later fix, or the subsequently advanced main was executed. Production remains failed on this head. Portable CLI checks do not establish desktop release packaging, macOS application behavior, or physical boards.
