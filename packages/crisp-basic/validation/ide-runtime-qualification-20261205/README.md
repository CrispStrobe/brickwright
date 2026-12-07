# Compiled IDE and runtime qualification, 5 December 2026

[PR #89](https://github.com/CrispStrobe/crispbasic/pull/89) combines the existing compiled IDE, Priority 14 and later ARMv7 histories. Its merge of [PR #91](https://github.com/CrispStrobe/crispbasic/pull/91) resolves the incoming numeric DATA change in the IDE compiler's mode-aware scanner. The branch began on the Calliope main at `607e95d` and includes the merged KIM-1 main at `6801263`. Both compact continuation tests and the KIM-1 workflow remain enabled. The integration includes the later ARM binary64 overflow audit, macOS application build instructions and headless defaults, and the x86-64 TouchIDE build at `1bf1bfe`. The separate Linux-IDE and ARMv7 diagnostic workflows retain their experimental triggers. The Spectrum/micro:bit target work (#90) and CrispLib consumer changes (#92 and the stacked #93) remain in their own PRs. The updated Spectrum branch at `d24aa29` merged cleanly in a preview after its author reconciled KIM-1. The two CrispLib branches overlap the tokenizer changes in `src/compiler/index.mjs` and need reconciliation when they are integrated.

## Unchanged IDEs and Linux editor interaction

The audit verified both original tokenized editors, their hashes and the pinned libraries. It emitted native C for each editor and recorded a diagnostic for each of the 74 remaining attempts across the 38 routes per editor. GCC 14.2 linked both unchanged sources as Linux x86-64 ELF applications. The [link record](linux-unchanged-links.json) identifies the source, generated C and binary for each. The current record includes the KIM-1 route and the x87 runtime change.

The separate interaction test used the existing editor adjustments from `build-ide.mjs`. On Linux x64 SDLIDE opened a tokenized file, accepted the injected edit, saved the bytes, ran the program from its Run menu and handled close. The [execution receipt](linux-sdlide.json) records exit 0 and the child bitmap hash shared with the interpreter. This run used the Linux x64 renderer from [artifact 15918134086](https://github.com/CrispStrobe/crispbasic/actions/runs/47485227690/artifacts/15918134086), ZIP SHA-256 `777cf22004fbbc059cf5ec1e9adf5b295b48717c902cd960419e7ef6833ec1b8`, staged with the locked reference fonts and IDE resources. The font layer was used only for local qualification.

On the same runtime, TouchIDE reached `FNdirscan` but stopped before its first input event. At BASIC record 327 it called the sorter that the locked x86-64 sort library had placed in a DIM block. The compiled runtime refused that call with `unsupported-memory-access` at `&10032000`. This failure was observed in the new-file scenario.

The Linux x64 editor builder now redirects this one verified call site to the existing compiled ascending sort. It retains the original initializer, array offsets and `C%` count. The editor and sort library are hash-locked and the build receipt lists the adjustment. The [sort record](../ide-e2e-20261204/receipts/linux-x64-touchide-directory-sort.json) includes the transcript from the original SDL library. The 16 comparisons included byte and string keys, duplicate keys, high bytes and slice endpoints. Generic machine-code CALL retains its runtime refusal.

With this change, [TouchIDE edited and saved the file](linux-touchide-edit.json), ran the edited program through CHAIN, observed child exit 7 and produced the same bitmap as the reference. A separate run [created the 107-byte starter file](linux-touchide-new.json) with SHA-256 `900ea39045f81ed632a3447bb90b609d8c6fb22c2f56671723f5ad3445c1dfca`. A second local run exercised all three scenarios using the [normal optimized editor build](linux-editor-build.json). Both compiled without warnings. The build and interaction receipts include the x87 raw-memory repair. Re-emission after merging the two x86-64 sorter changes reproduced the Linux TouchIDE C hash exactly. The normal Linux x64 SDL job now runs all three compiled workflows, using the staging and headless driver from the [Linux diagnostic branch](https://github.com/CrispStrobe/crispbasic/commit/a3dbeeee7ac53342e398be17fcb891939c300f9f). It uploads the compiler logs and receipts. The reference-font stage stays local to the job.

### Exact tokenized saves on Linux x64

Both compiled editors saved the full 233-byte `hello.bbc` after appending
` headless-check` to the first remark. The verifier builds the expected
records from the authored fixture, including the longer first record,
unchanged later lines and three-byte terminator. The [Linux replay](linux-editor-exact-save.json)
identifies the staged renderer and the optimized binaries from the existing
build receipt. Both child runs reproduced the reference bitmap. In two
additional TouchIDE runs a test preload changed the final `FF` byte to `FE`
after the editor finished and before verification. The old substring check
accepted the damaged file. The byte comparison rejected it at offset 232.

## Compiler and workflow checks

- The [numeric DATA application record](data-dot-wasm.json) contains source, expected bytes and binary hashes for six standalone Wasm applications at `ac0909c`. Each matched the pinned Wasm interpreter on independent Node/WASI execution and on two fresh runs each in the direct and worker hosts.
- At `2944753` the combined numeric scanner passed 35 focused tests covering decimal values, cursor advance, errors, structure and matrix boundaries, and lowercase mode.
- The SDL interaction workflow checks 13 named cases for each of the two Wasm targets. All 116 workflow tests passed, including missing, duplicate, failed and old-count receipts. The [WebKit offline qualification](webkit.md) covers all 15 cases on a newly built SDL web pack.
- The [old ARMv7 fixture timed out](https://github.com/CrispStrobe/crispbasic/actions/runs/47483126020/job/145558478602). The [repaired Cortex-A7 run](https://github.com/CrispStrobe/crispbasic/actions/runs/47485227690/job/145565215918) at `ea29aa5` printed 42 from both the direct program and the relocated bundle. On the combined branch the production bundler produced the same repaired BASIC source, SHA-256 `8c0b2c95ed83c60bf8027a3aa8a9969d324dfbbdc0612c22392307df1e7e5669`.
- The full repository corpus at `b29778a` prepared 107 programs, ran 156 interpreter and 170 compiled executions, made 154 exact comparisons and recorded zero failures. Historical counts specific to earlier revisions remain in their own records.
- A slow worker could exhaust the simulation test's 300 ms timeout before calling its host. The test then waited indefinitely for entry. A 650 ms worker-start delay reproduced the stall. Advancing the test clock after actual host entry exercises production timeout and disposal on the same input. All 84 bridge tests passed. The standard source suite at `eec4819` passed 470 tests with one platform-specific skip.
- The full Wasm differential run exposed recursive single-line function definitions whose inline IF branches all return. Parsing now distinguishes those from functions that can jump into shared records, including a numbered REM reached from an implicit or computed GOTO. Both original native/Wasm corpus cases passed, along with 39 definition and line-flow checks and 17 event checks with Emscripten enabled.
- The array-to-integer RETURN regression now measures its descriptor address within the test process. With a low address both the compiled program and pinned native interpreter enter the callee. With a high address both report error 20 at the call. All 37 aliasing tests passed locally. Both forced-address runs retained their exact output and error checks.

- The full Wasm differential suite passed all 1,716 checks after the inline FN repair. Linux reference and generated C tests distinguish x87 and binary64 exponent ranges, structure bytes and pointer ranges. Seven [Linux raw-memory reference programs](../ide-memory-20261204/oracles/reference-numeric-crisp-linux-x64.json) cover the x87 numeric boundaries. The compiler preserves copies and repairs of unfinished x87 variant images and diagnoses numeric use where the pinned interpreter can print `NAN`. All 45 raw-memory tests passed.
- The pinned Linux x64 interpreter receives SIGFPE for the minimum signed 64-bit value modulo –1. The compiled runtime returns zero. A separate test records both results, so the other arithmetic operations continue to completion in direct comparisons. The native and Wasm wide-integer groups passed all 53 tests.

## Native library loading

On Linux x64, Cortex-A7 ARMv7 and Cortex-A53 AArch64, the unmodified headless interpreter host could exit with SIGSEGV during the locked library test. It had mapped only the initial BASIC workspace. BBCSDL loads modules above HIMEM. The repaired host reserves the larger address range while preserving the initial 32 MiB HIMEM on a normal allocation. A constrained reservation produces BASIC error 512, `No room`, at the calling BASIC line. The file-CALL check also covers the return record that BBCSDL appends after loading a module.

The unchanged library fixture passed on all three CPUs. The [sortlib comparison](../ide-rest-20261204/linux-x64-sortlib.json) records the 161 bytes produced by both Linux interpreter front ends, the compiled runtime's machine-code boundary and the working compiled table-sort control. The Linux x64 native runtime passed all 89 tests and the library differential passed 10. Both QEMU runtime sweeps then passed 87 tests with one platform skip and one CLI readiness timeout. An isolated replay with the emulator-specific deadline passed the complete pipe cleanup assertions on each CPU. Native x64 retains its original test deadline.

## Completed local suites

| Suite | Passed | Skipped | Execution |
| --- | ---: | ---: | --- |
| [Compiler](compiler.log.gz) | 3,317 | 33 | Frozen compiler tree `27dd4590` from `f92d4b5`. Node 24.22.3, GCC 14.2 and Emscripten 4.0.23, with the pinned Wasm interpreter built using 3.1.64. |
| [Linux x64 native differential](native-differential.log.gz) | 1,905 | 0 | Includes the time-string suite, the restored sortlib comparison and the rebuilt native host from `51f7aca`. |
| [Wasm differential](wasm-differential.log.gz) | 1,716 | 0 | Full rerun after the inline FN parser fix at `05180fa`. Later numeric, memory and wide-integer changes also have focused replays. |
| Standard source suite | 470 | 1 | One platform-specific skip. |
| GitHub workflow tests | 116 | 0 | All workflow definitions, including the KIM-1 and compiled Linux editor gates. |
| Expanded KIM-1 | 2 | 0 | cc65 V2.19 and pinned bw-board `b63701e5`. The monitor executed the compiled program twice and returned from a division-by-zero error. |

All listed suites finished with zero failures. The 33 compiler skips cover platform-specific cross-compilers, CPU emulators and one Windows check. The traced Linux environment requires `ASAN_OPTIONS=detect_leaks=0` for this run. AddressSanitizer and UndefinedBehaviorSanitizer remained enabled in the tests that use them. The corpus rerun prepared 107 programs, performed 156 interpreter and 170 compiled executions, completed 154 exact comparisons and recorded zero failures. Subsequent hosted results are tracked on PR #89.
