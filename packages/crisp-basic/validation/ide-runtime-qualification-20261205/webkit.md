# SDL offline document qualification in WebKit

[PR #87's original job](https://github.com/CrispStrobe/crispbasic/actions/runs/47484380141/job/145562503643) passed 14 of 15 offline tests. The SDL graphics and POINT program completed and matched its reference bytes. Its request assertion saw the document URL twice. The job recorded only URL strings, so its log cannot establish whether the server received a second GET.

## Real browser observations

On Debian 13 x86-64, Node 24.22.3 and Playwright 1.62.1 with WebKit 26.5 (build 2336), a protocol trace of the isolated SDL graphics page showed the following events. The local server received one `GET /`. The browser committed one main document.

| WebKit protocol event | Target | Request ID | Request |
| --- | --- | --- | --- |
| Network.requestWillBeSent | page-6 | 4.15 | GET http://127.0.0.1:43739/, Document |
| Network.requestWillBeSent | page-17 (provisional) | 5.9 | GET http://127.0.0.1:43739/, Document |
| Target.didCommitProvisionalTarget | page-6 to page-17 | | |

Playwright exposed one top-level request in this run and in 24 additional instrumented navigations. The trace demonstrates how the COOP process change can announce the same request twice internally. The original job's two client events remain unattributed.

Four real-browser controls used the graphics and POINT fixture and the SDL runtime recovered from the [qualified #82 artifact](https://github.com/CrispStrobe/crispbasic/actions/runs/47262781582/artifacts/15810317594). Every recovered module, Wasm file and notice matched the artifact's build receipt before bundling.

| Control | Server GETs | Committed main documents | Observed result |
| --- | ---: | ---: | --- |
| Run the bundled graphics program offline | 1 | 1 | Accepted, exit 0 and the expected printed point colour 1 |
| Reload the document | 2 | 2 | Rejected |
| Fetch the identical URL from the loaded page | 2 | 1 | Rejected |
| Try the identical fetch after blocking network access | 1 | 1 | Rejected on the post-load browser request |

## Fresh graphical runtime

The browser harness in [checkpoint cf98ea4](https://github.com/CrispStrobe/crispbasic/commit/cf98ea431aa04dcf810dda122b2546dbdb1b8d8f) was tested on the combined IDE and runtime source `b3a70fa`. The fresh runtime used the pinned BBCSDL source `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` and Emscripten 3.1.64 (`a1fe3902bf73a3802eae0357d273d0e37ea79898`).

| Build output | SHA-256 |
| --- | --- |
| build.json | b2f0f17388e6bb8b64192ebbdd0bf59d87ccea84f53fa57c0265c8893da7e6a8 |
| crispbasic-sdl.js | e322dbde5b4b04fc2f830c6a59bd8a45592d9d364fd358d5d8e02e44eab23816 |
| crispbasic-sdl.wasm | 79f09dc373826f700f2b1ee17ff2d3555249bfe72f59627366c7bdc6202bb78a |

`node --test tests/serve-bundle.test.mjs` passed all 4 tests. The fresh pack passed all 15 WebKit offline tests with zero skips using `CRISPBASIC_BROWSER=webkit npm run test:bundle:sdl-web`. The 11 cases with network instrumentation each recorded exactly one GET, one committed main document and one client request event. The compiled VDU replay matched all reference SDL pixels (RGBA SHA-256 `b1113a1b0a01df2931e0653138c9669c25b2955153fed85306faa58006ab6b86`). The [browser receipt](webkit-offline.json) confirmed unchanged source and runtime inputs, SHA-256 `a25e2009eb3746abe1c8ce2191a708b3a0c22ecebab91ce47106d24740255cd3`.
