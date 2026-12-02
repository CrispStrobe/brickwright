# Structure-array call ownership qualification

Published implementation: [`2cdea0682275675cd11feceaabb5b273134ce822`](https://github.com/CrispStrobe/crispbasic/commit/2cdea0682275675cd11feceaabb5b273134ce822). Its tree `4040669feeb6bd392dbe50424cbb89a3773944fa` is byte-identical to tested local commit `6515685aa3bdad53e979741842653b99f3869cd4`; both have parent `e4b79b7cefc32601d0e80d5e5f48721d2c0a040b`. The original logs retain the actual local commit identity. The receipt covers the source identified in `source-fingerprints.json`; it does not claim integration with the separate INPUT or native graphics branches.

## Repair and reviewed behavior

A structure-array actual was retained while later actuals were evaluated. If a later expression raised a trapped error, that retained array and saved formal snapshots were abandoned. The repair tracks pending ownership for calls that combine structure-array parameters with error trapping, including mixed string, ordinary-array, structure, and scalar RETURN-element actuals.

The pending record releases unfinished actuals and discards saved formal snapshots when evaluation fails. It preserves earlier argument side effects. Independent review identified that BBCSDL also preserves formals already assigned during reverse binding when a later conversion fails. The final correction keeps snapshots under pending ownership until **all** bindings succeed; only then does the ordinary callee frame assume responsibility for restoring them.

Shared fixtures verify partial scalar and RETURN binding, mixed reference binding, nested local handlers, successful copyback, and errors before/during/after binding. Seven allocation probes (the previous query case and six argument cases) compare one versus 25 iterations in both numeric profiles under ASan/UBSan. They check a stable retained-allocation count without claiming LeakSanitizer execution.

## Results and provenance

| Check | Result | Revision |
| --- | --- | --- |
| Structure core and native/WASM-reference suites | 99 passed; zero failures/skips | Final implementation |
| Adjacent array/RETURN/error suites | 239 passed; zero failures/skips | Final implementation |
| Target emission/refusal | 21 C99 targets emit; 13 compact targets refuse explicitly | Final implementation |
| `npm test` | 369 passed; zero failures/skips | Earlier `e4b79b7c` checkpoint |
| `npm run test:compiler` | 371 passed; zero failures; 34 optional-toolchain skips | Final implementation |
| Static repository corpus | 97 prepared, 340 emitted, 48 expected refusals, zero unexpected failures | Earlier `e4b79b7c` checkpoint |

Counts overlap and must not be added as a unique-test total. The earlier baseline tree is `48da552c7e1cda7bc6819f42af6090b1c4656ada`; its results have not been relabelled as final. `qualification.json` records exact commands, counts and identities. Original logs and the full static corpus report are included.

## Runtime references and limits

The reference artifacts were copied from an existing qualified local build and hash-checked against their retained build receipts. Both reference receipts identify pinned BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. `runtime-references.json` contains the exact native, ESM and WASM digests; `native-build.json` and `wasm-build.json` preserve original metadata. These are reused references, not fresh builds from the final source.

The differential suites execute host C in `native-bbcsdl` and `binary64` profiles against native and WASM interpreters. They do not execute freshly generated WASM applications. Target emission does not establish artifact, emulator, or physical-device qualification. Hosted checks, final integration review and any required cross-platform gates remain separate. Scalar-only and ordinary-array-only call staging is outside this narrow repair.

Run `sha256sum -c SHA256SUMS` from this directory to verify the retained receipt files.

## Independent adversarial review

`review-notes.md` retains the six exact source programs and observed results from an independent review of the final code: twelve generated-C executions across both numeric profiles, with ASan/UBSan and exact native BBCSDL output comparison. These are retrospective review notes, not a retained raw execution log; no execution-time probe hashes were recorded. The automated suite logs above provide separate reproducible qualification.
