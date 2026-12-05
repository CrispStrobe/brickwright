# Combined compiler qualification, 5 December 2026

[PR #94](https://github.com/CrispStrobe/crispbasic/pull/94) preserves the eight input PR heads. The final production compiler source in this run is [`7d0eea8`](https://github.com/CrispStrobe/crispbasic/commit/7d0eea84a552304b7e711b925b8332baacbcf595), with `src/compiler` tree `c115d6af37b82f376b7c7f8774ce662999e92bde`. The expanded corpus fixtures and their refusal checks are present at [`63a0969`](https://github.com/CrispStrobe/crispbasic/commit/63a096964e633b516a7e213c3401786f111e9a9f).

| Check | Result on Linux x64 |
| --- | --- |
| [Default compiler comparison](defaults-comparison.json) | 260 of 260 matched. Seven sources covered every target shared with #89. The Spectrum compact program was also checked against #90. The comparison checked all 145 C emissions, their metadata and source maps, and all 115 mapped refusals. |
| [Expanded corpus](corpus.json.gz) | 109 programs, 340 C emissions, 96 expected refusals, 160 interpreter executions, 170 compiled executions and 154 exact output comparisons. Zero failures. The no-provider runs of both sort fixtures raised error 29 on BASIC line 10 in both interpreters. |
| IDE audit | Both unchanged editors emitted native C. Each returned the expected first diagnostic on its other 38 routes. Enabling the sort option in the compiler preserved the four earlier C hashes for unchanged and adjusted editor sources and the hashes of all six distinct library imports. |
| Compiled Linux editors | The optimized builds saved the expected 233-byte program, ran the child and reproduced its reference bitmap. TouchIDE New wrote the expected 107-byte file. The [editor receipt](../ide-runtime-qualification-20261205/linux-combined-replay.json) identifies the builds and the [negative control](../ide-runtime-qualification-20261205/linux-editor-exact-save.json) shows the effect of corrupting one trailing byte. |
| SDK provider routes | The original [CRC and search record](../crisplib-consumer-20261205/README.md) covers 39 comparisons, plus 36 sanitizer executions. The [sort and combined-provider replay](../crisplib-sort-20261205/README.md) adds 54 comparisons across nine execution routes and five host sanitizer executables. |
| Emulated boards and linked firmware | The expanded KIM-1 monitor tests and two cold Spectrum boots passed. A second Spectrum ROM linked CRC, search and sort and passed full-screen bitmap and attribute comparisons. The [board record](../board-integration-20261205/README.md) identifies both micro:bit V2 firmware builds and the [three-provider Spectrum record](../crisplib-consumer-20261205/README.md#crc-signed-search-and-signed-sort-in-one-spectrum-rom) gives the expected values and image hash. |

The [comparison script](compare-defaults.mjs) takes clean checkouts of #89, #90 and the candidate. The [JSON result](defaults-comparison.json) identifies those revisions. Run `npm run build:native` and provide the pinned Wasm interpreter for the full `npm run audit:corpus` execution. The saved raw corpus report identifies local commit `b130dbf`. Its tree `158fa2e46181b36c9660b9a590a559fe7930ad50` is identical to the public `63a0969` tree.

## Local test suites

| Suite | Passed | Skipped | Command |
| --- | ---: | ---: | --- |
| [Source and public contracts](source.log.gz) | 470 | 1 | `npm test` |
| [Compiler](compiler.log.gz) | 3,324 | 33 | `npm run test:compiler` |
| [Definitions and linked libraries, native and Wasm references](linkage.log.gz) | 40 | 0 | `node --test --test-concurrency=1 tests/compiler-library-linkage{,-wasm}.test.mjs tests/compiler-definition{,-wasm}.test.mjs` |
| [Hosted workflow definitions](workflows.log.gz) | 116 | 0 | `node --test .github/tests/*.test.mjs` |

The final runs used Node 24.22.3, GCC 14.2, the native interpreter rebuilt from the integrated host and the pinned Emscripten 3.1.64 interpreter module. Source and compiler suites used separate CPU sets. The compiler also had SDCC 4.2.0, cc65, the pinned board emulator and Emscripten 4.0.23 available. Skips are identified in the archived output. The complete native and Wasm differential suites are selected in hosted CI. The local 40-case differential focused on function discovery and library linkage.

AddressSanitizer and UndefinedBehaviorSanitizer ran with `ASAN_OPTIONS=detect_leaks=0`. The host uses ptrace, which caused a separate LeakSanitizer probe to terminate even when the probe freed its allocation. The provider ownership replay independently checks retained allocation and pending cleanup counts. An earlier compiler sweep during concurrent builds exceeded the GCC child deadline in four sanitizer cases. Each of the four passed in isolated replays before the final compiler run.
