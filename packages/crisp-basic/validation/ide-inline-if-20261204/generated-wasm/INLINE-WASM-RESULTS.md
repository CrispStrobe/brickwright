# Continued inline-IF generated-WASM and browser execution

Qualified source: `a14ee6880e332ab426ef3a2a0141031d4fd13a35` (PR #82).
The registered complete trapping matrix contains 56 applications, preserving
all prior 50 and adding the six target instances of three independent inline-IF
anchors. This result is application execution; it does not compile either
unchanged IDE.

## Results

| Route | Result |
| --- | --- |
| Fresh Emscripten 3.1.64 C-to-WASM builds | All 56 applications built |
| Portable direct and owned-worker hosts | 224 executions passed: two fresh boots per host and application |
| Independent Node WASI | 38 application executions passed |
| Logical-board profiles | All 18 profiles passed their fixed output/time/digital-trace anchors |
| Chromium 151.0.7922.34 | 58 tests passed, including 224 page/worker application executions |
| Firefox 153.0 | 58 tests passed, including 224 page/worker application executions |
| WebKit 26.5 | 58 tests passed, including 224 page/worker application executions |

Each browser additionally checked identical C emission and aliases for all 36
compiler catalog targets and real-worker deadlines, cancellation, snapshots
and reuse. All 69 compiler-source fingerprints, the manifest and every fixture
file remained unchanged during qualification. The matrix's three new anchors
cover a skipped function call, array/RETURN copyback and caught error/copyback
identity. The 672 recorded browser fixture executions repeat the same 56
applications; these are not 672 distinct programs.

The exact command for application building and direct/worker/Node execution
was `node scripts/verify-compiled-wasm.mjs --error-trapping`, with the locked
Emscripten compiler selected through `EMCC` and `EMCC_CORES=2`. Each browser
ran the unchanged `node scripts/test-compiled-wasm-browser.mjs --error-trapping`
with its existing `CRISPBASIC_BROWSER` selector. No assertions, timeouts,
compiler flags, browser policies or source files were changed for these runs.

## Reproducible inputs and retained artifacts

The manifest SHA-256 is
`c23dc9b27df53a5860f00de679dbde9bf92357594238e63c50922a93e81bb405`.
`inline-generated-wasm-a14ee688-summary.json` records all receipt and archive
hashes. The adjacent directory holds readable manifest and execution receipts.
`inline-generated-wasm-a14ee688.tar.gz` additionally preserves every original
fixture, emitted C file, actual WASM file, toolchain build receipt and browser
receipt. Its SHA-256 is
`1f670ad38d444a6a373a634ac33d38c6f3cd84531fe1ab6dd1a68f9f9359c2af`.

The SDK uses the repository's existing installer commit and Emscripten 3.1.64
build. Fresh interpreter builds were also independently byte-identical to the
PR #81 hosted artifact; those interpreter receipts remain in the separate
recovery report.

Playwright 1.62.1 came from the unchanged package lock. Its Chromium CDN
download returned HTTP 403, so the exact requested Chrome for Testing version
was obtained from Google's official storage origin and selected through the
script's existing `CRISP_BASIC_CHROMIUM` override. Firefox and WebKit came
from Playwright's installer. Missing WebKit dependencies were extracted into
a scratch library prefix from official Debian packages, verified against their
package-index SHA-256 hashes. `browser-setup-provenance.json` records these
inputs; the original failed installation logs are retained. Nothing from this
test-tool setup changes the production package or repository dependency locks.

These are Linux x64 local results. The complete current-head/current-main
hosted integration policy still applies, and no macOS, Windows, physical board,
whole-IDE or release qualification is inferred from this browser matrix.
