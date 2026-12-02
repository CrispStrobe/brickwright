# Browser and compiled-WASM platform continuation

## Reconciled starting point

This work starts at `9aee1da5a16a90a529a41c0752e44c011ae41474`, the latest
combined PR #25 candidate, including its Windows notice-byte repair. It
preserves the scalar RETURN, shared graphics, platform validation and CI
changes from PRs #20, #21, #23 and #24. The initial fetch and branch ancestry
are recorded in `initial-branches.json`: 46 of 54 remote tips are ancestors;
the eight other tips add only historical files under `validation/`.
Those evidence branches remain intact. There is no `master` branch.

The existing conditional integration task continues to qualify PR #25.
Its pending jobs are not treated as passing results. This continuation uses
a separate descendant branch so that qualification of the preceding work
can finish independently.

## Concrete gaps addressed by this continuation

- Share compiler target metadata with browser callers and expose the existing
  BASIC-to-C compiler for all 34 canonical application routes.
- Supply a production, browser-safe host for generated `wasm32-wasi` and
  `wasm32-brickwright` applications, retaining Node WASI as an independent
  execution reference.
- Execute compiled applications in disposable browser and Node workers so
  deadlines and cancellation also terminate loops without host calls.
- Exercise every one of the 18 logical board profiles in actual WASM, with
  independently anchored pin IDs, byte output and digital/timing traces.
- Require real generated applications and browser execution in the selected
  qualification workflows, and preserve the results and reproduction commands.

All 34 pinned application targets already have compiler routes. Browser C
generation does not provide in-browser GCC, SDK, ACK, SDCC, cc65 or FCC builds.
Final MCU and historical-system artifacts still use their documented tools.
Logical GPIO execution does not constitute CPU emulation, circuit physics or
physical-board testing. Existing language profiles and resource limits apply.

## Delivered behavior

`browser.mjs` now exports the BASIC-to-C compiler and a pure shared target
catalog. All 34 canonical targets retain their existing profiles, aliases,
capacities and platform-specific output behavior. Node builders consume the
same catalog; importing it in a browser does not load Node modules.

`runCompiledWasm` executes generated applications with finite byte input,
separate byte-preserving stdout/stderr, explicit arguments/environment,
bounded output/memory and the six logical GPIO/time callbacks.
`createCompiledWasmSession` runs each invocation in a fresh browser or Node
worker. Parent-owned deadlines, AbortSignal, cancellation, reset and disposal
terminate tight loops as well as programs making host calls. The host has no
filesystem or network imports. The API and its limits are in
[COMPILED-WASM.md](../../COMPILED-WASM.md).

The compiled-application qualification includes 28 real binaries: five
console programs on both WASM targets, plus one program for each of the 18
logical board profiles. Every program runs twice directly and twice in a
worker, once from bytes and once from a precompiled module on each route.
Expected bytes, exit statuses, pin numbers and complete GPIO/time traces are
independent fixtures. Ten console cases also use Node WASI as an independent
execution reference.

The browser verifier requires exactly the complete 28-fixture set, checks
browser C generation against Node for all 34 targets and aliases, and tests
worker termination, fresh state and resource ownership. The interpreter suite
now exercises all 18 profiles and two representative aliases through actual
interpreter WASM.

## Local qualification

The frozen implementation is
`db040c3da83426c88c6bce3a3c8499b1164b5c62`, tree
`71a2061512e07518921c205109049b7132d2a19c`.
All 28 applications were freshly built at that revision; the final manifest,
two Node receipts and all three browser receipts agree on manifest SHA-256
`7f7e0cd01f61956974b7d60c1f7347c3a85e59301da2e49044f82052e54465f0`.
Recorded source and fixture hashes remained unchanged during execution.

| Check | Observed result | Scope |
| --- | --- | --- |
| Source suite | 297 passed; zero skipped | Includes the 39 host/worker/adversarial tests |
| Compiler suite | 260 passed; 31 optional toolchain tests skipped | Skipped target builds remain hosted gates |
| Production host/worker/adversarial suite | 39 passed on Node 24 and Node 22 | Independent small WASM fixtures; overlaps source suite |
| Generated applications on Node 24.22.3 | 112 executions passed | 28 fresh builds; direct and worker; bytes and Module |
| Same generated applications on Node 22.16.0 | 112 executions passed | Minimum supported Node major; verified existing artifacts |
| Chromium 151.0.7922.34 on Linux | 30 tests; 112 application executions passed | All 34 C targets, all 18 profiles, worker lifecycle |
| Firefox 153.0 on Linux | 30 tests; 112 application executions passed | Same complete matrix |
| Playwright Linux WebKit 26.5 | 30 tests; 112 application executions passed | Same matrix; not macOS Safari or iOS qualification |
| Interpreter logical-board suite | 46 passed; zero skipped | All 18 profiles, two aliases, invalid pins, fresh state, deadlines |
| Workflow-policy tests | 20 passed | Existing full-matrix triggers and Pico SRAM gate |
| Vendor export | 620 files verified; 297 tests passed | Same source suite in the exported tree |
| Additional retained host probes | 10 cases passed | Five programs on two targets; separate exploratory evidence |

These counts overlap and must not be summed into a unique test total. The
source/compiler/policy/vendor suites ran against implementation commit
`67a5f0424d8d5bca0cab47ddc45970a4fda317cf`, tree
`41cdb511b8b3bb6b0b0eba79e390aba9a14e575f`. The sole change from that commit
to the frozen revision is the browser verifier's nine-line completeness
guard. The final 28 builds and both Node/three-browser execution receipts
were captured after that guard was saved. An incomplete manifest was also
rejected before browser startup. The final evidence commit only adds files
under this validation directory; it does not change the qualified code.

### Toolchain and reference boundaries

Local application builds used the already-installed Emscripten **4.0.23**
and LLVM **22**, whose versions, driver/compiler hashes and original notices
are retained. Hosted qualification additionally builds with pinned
Emscripten **3.1.64** on Linux and Windows and independent Clang **18**/WASI
on Linux.

The local interpreter profile checks reused the previously committed,
byte-verified Emscripten **3.1.64** semantic reference. The runtime C/header,
upstream patch and source/toolchain locks are unchanged; two build-pipeline
inputs changed and a command resolver was added. This is not a fresh local
build of the current interpreter pipeline. The hosted jobs must build that
pipeline afresh. `provenance/PROVENANCE-AND-PROBES.md` inside the archive
records these distinctions and the ten retained exploratory probes.

Linux WebKit used an already-extracted Debian GLES dependency. The recorded
environment bypasses Playwright's cache-only dependency preflight after
verifying actual library loading; the browser and every execution assertion
then ran. An initial missing-library startup failure is retained under
`historical/`, clearly separate from the final passing receipt.

## Durable evidence and reproduction

- [local-qualification.json](local-qualification.json): machine-readable
  source identities, counts and limitations.
- [local-qualification.tar.xz](local-qualification.tar.xz): complete final
  BASIC/C/WASM applications and build receipts, Node and browser execution
  records, raw logs, source snapshots, toolchain notices and provenance.
- [archive.json](archive.json) and [archive-members.json](archive-members.json):
  archive SHA-256/Git blob, byte length, and every member's size/mode/hash.
- [hosted-acceptance.json](hosted-acceptance.json): all 37 required hosted
  jobs and the additional compiled-application/Pico step requirements.

Verify the archive without extracting or executing its contents:

```sh
python3 validation/wasm-platforms-20261130/verify-evidence.py
```

In a checkout of the frozen implementation, unpack the verified archive into
an empty scratch directory. The `applications/` folder can be copied to
`.build/compiled-wasm-applications/`. Then run:

```sh
npm run test:compiled-wasm
node scripts/verify-compiled-wasm.mjs --reuse
npm run test:compiled-wasm:browser
CRISPBASIC_BROWSER=firefox npm run test:compiled-wasm:browser
CRISPBASIC_BROWSER=webkit npm run test:compiled-wasm:browser
```

These browser commands require Playwright and its installed browser/runtime
dependencies. `CRISP_BASIC_PLAYWRIGHT` can name its absolute module path.
To rebuild all applications, select an installed WASM C toolchain using
`EMCC` or the documented compiler configuration and run
`npm run verify:compiled-wasm` without `--reuse`. Rebuilding with another
compiler may change binary hashes; fixed behavior remains the requirement.
See the archived provenance document for exact reference and probe replay
commands.

## Hosted qualification and integration

Local results are complete; the final candidate still requires all **37**
jobs across `ci.yml`, `cpu-emulation.yml`, `sdl-bundles.yml`,
`direct-targets.yml`, `compact-targets.yml` and `windows-wasm.yml` to succeed
at its current head. Skipped, queued, cancelled and older-head results do
not satisfy this gate. The new steps run all three browsers, all 28
applications on five portable hosts, fresh Windows Emscripten builds, and
the independent Clang/WASI build. Existing MCU, legacy and CPU-emulation
qualification remains required, including real RP2040 SRAM CPU execution.

[PR #26](https://github.com/CrispStrobe/crispbasic/pull/26) is stacked on
[PR #25](https://github.com/CrispStrobe/crispbasic/pull/25) to preserve its
ongoing qualification. Integrate #25 first, then retarget #26 to `main` and
verify the resulting merge tree and current-head checks before a normal
merge with an expected-head guard. Never merge #26 into the temporary base
branch. A moving or changed base requires reconciliation and qualification
of the resulting candidate. Repository review rules and checks must remain
intact. The private corpus integration stays with its existing separate
task; this continuation changes no private corpus data or compiler language
semantics.

This evidence establishes browser/Node WASM execution, logical GPIO
behavior and portable C generation. It does not claim that cross compilers
run in the browser, that all language features are available in compact
profiles, that every physical board was exercised, or that native Windows
ARM64 C and actual macOS/iOS Safari were locally qualified.
