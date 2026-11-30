# PR #1894: dedicated CrispBASIC attempt 1 failure

## Outcome and exact source

[Run 46282415778](https://github.com/CrispStrobe/brickwright/actions/runs/46282415778) completed **failure**, attempt **1**, on the automatic `pull_request` event. The published PR head remains `30cd6ac08cbbd7be46cc37df3e959bdd56a67fc9`, tree `c687720354296ca3e296acd961c3812ef7d49169`. All four executed jobs actually checked out synthetic merge `76d2a9a9142553f09adb9f9d3cf344deed63fbae`, whose tree exactly equals the published head and whose parents are main `85c33a4f59f8aec643137732bd1ca440ef339c0f` and that head. The initial/terminal GitHub run and job payloads, source commit payloads, and bounded polling observations are retained in the archive.

This run does **not** satisfy dedicated qualification. WASM step 14 failed at the source integration suite; production and portable CLI were dependency-skipped. Compiler and both native jobs passed. The final observed job table has **six materialized entries**, compared with **eight intended expanded jobs**: the failed WASM dependency prevents the three-runner portable matrix from expanding and leaves a single skipped `Portable CLI ${{ matrix.runner }}` placeholder, alongside skipped production. No executed Windows/macOS/Ubuntu ARM portable case is implied by that placeholder.

| Materialized job | Job ID | Observed result |
|---|---:|---|
| Locked C99 compiler assets and editor action | 141407370262 | Success; 38/38, no failure/cancellation/skip/TODO; five compiler assets staged and verified at supplier `06aa0eb313c1556697eb7ffd865b02bd7be870e8`. |
| Native x64 | 141407370494 | Success; vendored source 212/212, actual native 87/87, all adverse counts zero; actual CLI example outputs 55 and exits 0. |
| Native ARM64 | 141407370530 | Success; vendored source 212/212, actual native 87/87, all adverse counts zero; actual CLI example outputs 55 and exits 0. |
| WASM | 141407370453 | Failure in step 14, `Verify source round trips, controller profiles and coupled CAD physics`. |
| Production | 141408761237 | Skipped dependency; zero of the 15 complete-editor Chromium scenarios executed. |
| Unexpanded portable CLI matrix | 141408761616 | Skipped dependency; no platform cases executed. |

Hosted test execution used Node v22.23.5. Counts from distinct suites/jobs overlap and are not summed into a unique-test claim. Successful compiler cases include actual packaged compiler semantics, missing/nonzero GCC refusal, compiler assets, public Code-menu order/refusal, source diagnostics, and authored-BASIC preservation. These fixture/native observations do not substitute for the skipped complete-editor production run.

## Runtime prerequisites and failed integration census

Before the failure, WASM runtime tests passed **198/198**, native/WASM parity **11/11**, real browser-worker tests **18/18**, each with zero failure/cancellation/skip/TODO. The job then packaged and verified **25** runtime assets. Both actual interpreter backends were built before those checks.

The failing integration step ran **442 tests: 430 pass, 11 fail, 0 cancelled, 1 skipped, 0 TODO**. The sole expected skip is `packages/crisp-basic equals CrispStrobe/crispbasic at the pin`, whose message requires an explicit supplier clone via `CRISPBASIC_DIR` or `BW_VENDOR_HISTORY_DIR`; the separate Build workflow owns that full-history execution. It is unrelated to these 11 failures, and this receipt does not infer its separate Build result.

All 11 failures occur while constructing the actual-source portable restore fixture in `test/crispbasic-portable-restore.test.mjs`, before its behavioral assertions execute. The common error is:

```text
Actual Code method is missing: setActiveCode (text) {
codeEditorMethod: test/helpers/code-document-editor.mjs:71:23
fixture signatures.map: test/crispbasic-portable-restore.test.mjs:48:49
fixture: test/crispbasic-portable-restore.test.mjs:48:32
```

The first test is declared at portable-restore line 85; its fixture call is line 86. Every complete timestamped TAP failure block, including all locations and stacks, is retained in `integration-failures.json`. The exact failed-step transcript is `failed-step-14.log`: **204,113 bytes**, SHA256 `fb2a8b779e59672763724099dda72d813bca633aea473d4bd5cc51c9e45ae7c0`.

The failed cases, in executed order, are:

1. opening a portable .bw restores its browser runtime before BASIC conversion with the actual target defaults
2. legacy portable source restores its explicit runtime on pico
3. legacy portable source restores its explicit runtime on eater6502
4. legacy portable source restores its explicit runtime on z80
5. legacy portable source restores its explicit runtime on the generic host
6. ordinary source keeps target defaults and saved explicit BASIC profiles unchanged
7. a saved incompatible explicit profile remains explicit and refuses portable conversion before loading a generator
8. restoring a portable marker does not admit other languages or alter the project
9. future, duplicate and malformed markers remain editable and refuse before any parsing
10. a delayed conversion after portable restoration cannot replace a newer authored edit
11. the former restoration demonstrably strands a marked file behind an incompatible default profile

After this failure, the following later WASM steps did not run:

- Verify real BASIC against the shipped CAD physics worker
- Verify shared circuit ownership and existing CAD cancellation
- Verify staged assets and Brickwright rendering in Chromium
- Post Run actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020

Thus the separate CAD physics, shared ownership/cancellation, staged Chromium renderer, complete production editor, and portable platform gates are not newly qualified by this run. The 18 earlier worker tests remain an actual executed result with their own narrower scope.

## Corrected source binding and local reproduction

The portable test is identical at main85, source314, and published30cd: Git blob `58c02489cef62ba1a78479cccd001925c33f54b5`. The helper/application differences from exact main85 to the candidate are only the already reviewed portable-console import relocation. The affected production methods are byte-identical across all three revisions:

| Actual complete signature | Bytes | SHA256 |
|---|---:|---|
| `setActiveCode (text, onChange) {` | 2,893 | `0e5ccdaad55df953e0873ca5a2b3e6621cb4c3b5919b76b376d5ca73dfb153d4` |
| `async switchTab (to) {` | 6,490 | `6b1d1678c6d7cd131da2af5b6d358b7f66042cfda45ce265b2475ceb86e3a09e` |

The fixture requests `setActiveCode (text) {`, which is absent. It also requests `switchTab (to) {` without `async`: that substring is present, but extraction starts after the required async prefix. Fixing the first literal alone therefore exposes a second fixture-compilation failure. The initial signature-presence audit is retained unchanged as preliminary evidence; `portable-restore-source-binding-complete.json` explicitly corrects its substring-only limitation and checks both complete methods.

Root reproduced the original file and then changed the two literals on a separate local correction based on frozen30cd. This monitor did not edit the source. The complete three-stage local logs and original metadata are archived under `root-local-reproduction/`:

| Local state | Result | Exact evidence |
|---|---|---|
| Original published fixture | 11 tests, 0 pass, 11 fail; missing setter signature | `before.txt`, 15,624 bytes, SHA256 `928356d7e8494b3d3b70b78779bad4b72e462224eead48da2f6cad280f45a421` |
| Setter literal corrected alone | 11 tests, 0 pass, 11 fail; `Unexpected token 'this'` after async prefix is lost | `after.txt`, 15,114 bytes, SHA256 `d59b257a9a6900636ef6e327573bd92bcd57a57fb08a0e622af8217ee517a478`; test blob `9ce2b5be30d55a80ebd5175f5d11f91817e5fea2`. |
| Both complete signatures corrected | 11/11 pass, zero failure/cancellation/skip/TODO | `after-two-signatures.txt`, 3,248 bytes, SHA256 `7c56deee20cf54b2f0aca7f6dfaca324cf5b13afa8cf1e7dd6472cf19e98ec88`; test blob `767cd955bd9e94feb6dcec89cbf73f405f541bd3`. |

The recorded local command is `node --test --test-reporter=tap test/crispbasic-portable-restore.test.mjs`, Node v24.22.3, workspace TMPDIR. Direct source comparison verifies that blob `767cd955...` is obtained by exactly the two signature-literal replacements and that all 11 original test bodies are unchanged. No extractor relaxation, application change, skip, or replacement behavioral model is involved. This local correction is **not** a successful hosted run of a new candidate; the archived hosted run remains the real failed attempt on30cd. Independent review and later hosted qualification are separate observations.

## Retained interpreter artifact and input binding

The WASM build was uploaded before integration failed. Artifact **15318618082**, `crispbasic-wasm-76d2a9a9142553f09adb9f9d3cf344deed63fbae`, is a readable **123,056-byte ZIP**. Its downloaded SHA256 **`420cf40963747aee43f6d96c061013cb98964f99a4e185e3e553c832311e28a7`** matches GitHub's advertised artifact digest. It is retained in the archive as `artifact-15318618082.zip`, with the API metadata and member census. Its presence proves retention of the build; it does not convert the failed integration job into a qualified run.

The artifact's JS/WASM hashes agree with `build.json`. All **nine declared local build-input hashes** match the exact published30cd Git bytes under `packages/crisp-basic`; the detailed comparison is `artifact-source-binding.json`. The build manifest identifies BBCSDL upstream `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, Emscripten3.1.64, compiler commit `a1fe3902bf73a3802eae0357d273d0e37ea79898`, and installer commit `a7c808831a666cc903fedb906c171a718cd97341`. Those declarations and the actual build log are preserved; this audit performs no rebuild.

| ZIP member | Bytes | SHA256 |
|---|---:|---|
| `crispbasic.mjs` | 43,977 | `66bc29cf09a830d0b2731243d3345c4ee10a4030a6c0167ae0581b27cace5f92` |
| `crispbasic.wasm` | 216,550 | `0a6a56cde38da0287d677aaa2f0beddc7c6cd938a5a56b34683b88f6e7e81031` |
| `build.json` | 6,797 | `e5f5bae2ae0eb6a5166fb30e1394e7ea193619b416fa07778b548e55276ea164` |
| `BBCSDL-LICENSE.txt` | 891 | `9fc925116006848e6a28fac091b6cfd498e1cad42d36da03901af4fdb9638ce1` |
| `licenses/COMPILER-RT-LICENSE.txt` | 16,708 | `1a8f1058753f1ba890de984e48f0242a3a5c29a6a8f2ed9fd813f36985387e8d` |
| `licenses/EMSCRIPTEN-AUTHORS.txt` | 28,933 | `56f7df65203d4858dac19cafe3a84a8c49abaff56b67d32d2d463d5fef6e440b` |
| `licenses/EMSCRIPTEN-LICENSE.txt` | 5,093 | `620a78084fc7ca97c0b5dea9abf891f3ffcadfdbf305276f099c9c4e12fc1d86` |
| `licenses/LIBC-SOURCE-NOTICES.txt` | 44,123 | `c3d34474a05af8ffa34329409bee4f082b7d754ebc32cbd33402672ee1a6dc1b` |
| `licenses/MUSL-COPYRIGHT.txt` | 6,204 | `f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af` |

## Complete logs and archive integrity

All four executed job logs are retained in full, including setup, exact checkout, commands, test output, failures, and cleanup. “Complete” here refers to the GitHub connector's complete decoded UTF-8 job-log content; no raw ZIP-log encoding claim is added. Skipped jobs did not execute and have no executable log to substitute.

| Executed job log | Bytes | SHA256 |
|---|---:|---|
| Locked C99 compiler assets and editor action | 34,749 | `7f42810ef3ffb9e420edf5164dccc2804036892e71a42dc259c3f90d499c7218` |
| wasm | 353,142 | `b8742ea42debb3e1872294e16a28cc255ce9a38050fc80808b51941470172611` |
| Native x64 | 138,855 | `b1907054d485e7659ede274a895c455fde60763fd5d23a9141a4ca38d8961a4a` |
| Native arm64 | 139,125 | `3d9fc8ada38cb0e908bdb99133a3b2f03a5a303803393885a9231f4c9d4e3769` |

The companion archive is **`pr1894-crispbasic-failed-46282415778.tar.gz`**, **333,570 bytes**, SHA256 **`520c1dee527305326594ea701feda233f12f72107a931d7c1c527bf98b3d58d9`**, Git blob **`9b5f39e7075f24c61c397f109002af811ccbcb12`**. It contains **34 files**: every complete log and original GitHub metadata snapshot, the full failure blocks and failed-step extract, source-binding audits, immutable workflow reference, downloaded artifact and hashes/build manifest, terminal summary, all local reproduction logs/metadata, and a per-file byte/hash manifest. No expiring download credential is retained.

The archive uses deterministic gzip/tar metadata. Every member was read back and compared byte-for-byte with its original local file, including empty/short data where present. The archive manifest lists all payload identities and explicitly excludes its own self-hash; the outer archive digest covers it. This report is separate from the archive so its archive digest does not create a circular hash dependency.

No rerun, workflow dispatch, cancellation, label mutation, source edit, or ref change was performed by this monitor. The separate Build workflow and any later corrected-head qualification remain outside this failed-run receipt.
