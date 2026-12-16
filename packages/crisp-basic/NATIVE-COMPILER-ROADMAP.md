# Native compiler delivery and implementation roadmap (NCOMP)

Status: proposed, all acceptance items open. This plan concerns the **compiler
host**, not the machine code of a BASIC program. It is complementary to
[CBAPP-00–11](COMPILED-APP-ROADMAP.md), [Brickwright NA-00–11](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md)
and the [shared ACK/toolchain roadmap](docs/ack-em-roadmap.md). None is blocked
on a C++ rewrite. The current JS compiler remains supported throughout.

## Decision and boundaries

Start with **QuickJS, not Node SEA**. The first deliverable is a native CLI
and C-callable library embedding the existing independent compiler, with
no installed Node or V8. It still executes JavaScript bytecode/source in a
small embedded engine; never label it a JavaScript-free compiler.
QuickJS-NG is the preferred initial candidate because of its CMake build
and Windows/MSVC support; compare the upstream Bellard engine before
selecting and pinning one. Both are MIT-licensed. Mobile support is to be
qualified, not inferred from upstream build support.

Node [SEA](https://nodejs.org/api/single-executable-applications.html) is
not a prerequisite or scheduled release product. Revisit only if an
explicit desktop distribution deadline requires the full Node CLI before
native drivers are ready; document the separate artifact, bundled runtime,
size, notices and sunset. Do not duplicate the normal six-host release
matrix just for SEA.

Longer term, port the independent compiler core to C++17 (C++20 features
only after a toolchain matrix proves availability) behind the same C ABI.
A measured decision after QuickJS qualification determines pace and
scope; no wholesale rewrite or simultaneous LLVM-IR redesign. Keep C99
and compact C89 as first-class outputs, including ACK/EM, retro and
freestanding targets. Original compiler code stays BSD-3-Clause; review
each redistributed dependency separately.

The compiler core accepts bounded source bytes, explicit options and
provided library/provider data and returns diagnostics, C, source maps,
metadata and host requirements. It must not read the filesystem, start a
process, open a socket, execute BASIC, or know SDL or GUI internals.
A host driver resolves files, SDKs and tools, builds/links, validates
artifacts and packages applications. The generated program's runtime and
direct C app host are separate from the compiler host ABI. Build-time Node
and esbuild are acceptable in the QuickJS phase; delivered compiler
artifacts must not need either. No new JS engine is required in Brickwright
web: retain its current JS path until a native-core Wasm build is qualified.

### Relationship to CBAPP and Brickwright NA

NCOMP produces a CLI, library and embeddable **compiler**. QuickJS is an engine
for the existing compiler implementation in Track A. Track B replaces that
implementation behind the same compiler ABI. Both tracks can proceed in
parallel with the [compiled application work](COMPILED-APP-ROADMAP.md#relationship-to-brickwright-na-and-ncomp),
which can already obtain C from the reference compiler.

CBAPP owns the emitted application's descriptor, renderer, lifecycle,
resources and distribution packages. Brickwright
[NA](https://github.com/CrispStrobe/brickwright/blob/main/docs/NATIVE-APP-COMPILATION-ROADMAP.md)
owns authored-source integration, export and execution qualification.
NCOMP-05/06 describe platforms that run the compiler. CBAPP-04–09 and
NA-05–09 describe platforms that run an exported application.

The NCOMP-04 build driver is eligible for CBAPP/NA adoption after parity tests
check the same input and options against the reference compiler, compare
diagnostics and source maps, and verify toolchain identity, generated C and
artifact validation results. CBAPP and NA then exercise the actual application
with their own graphical, lifecycle and relocation tests. The compiler ABI
and the application host ABI have independent versions and release evidence.

### Starting points

- [Compiler core](src/compiler/index.mjs): tokenize, Parser, Generator,
  parseCompilerSource, compileSource and collectCompilerDiagnostics. The
  core is already used by [browser.mjs](browser.mjs). Audit every transitive
  import rather than assuming browser-safe means QuickJS-safe.
- [Source preparation](src/source.mjs), [file decoding](src/file-source.mjs),
  [detokenization](src/detokenize.mjs), [tokenized compile](src/tokenized-compile.mjs).
- [Runtime generation](src/compiler/runtime.mjs), [compact generator](src/compiler/compact.mjs),
  [raw memory](src/compiler/raw-memory.mjs), [target catalog](src/compiler-target-catalog.mjs)
  and [assembler](src/compiler/assembly.mjs).
- [Node CLI](src/compile-cli.mjs), [toolchain drivers](src/compiler-targets.mjs),
  [app admission](src/compiled-app-source.mjs), [app descriptor](src/compiled-app-descriptor.mjs).
  These have different boundaries; no automatic equivalence between a
  successful compileSource call and the complete Node CLI.
- [Linux SDK replay](validation/linux-sdk-20261213/README.md) includes Node;
  do not call it Node-free. [Existing compiler contracts](COMPILER.md) and
  [target guide](COMPILATION-TARGETS.md) define the baseline; target count
  and supported options are versioned, not permanently hard-coded.

## Track A — Native delivery of the existing compiler

### NCOMP-00 — QuickJS feasibility and reproducible baseline

Dependencies: none. First implementation task. Build a minimal native
harness around a bundled, synchronous compileSource entry; avoid pulling
in browser.mjs wholesale or importing the Node command dispatcher.

- [ ] **00a: Inventory and pin.** Walk the actual transitive module graph
  with esbuild metafile; inventory JSON modules, Web/Node APIs, regular
  expressions, BigInt, integer conversion, UTF-16/Latin-1, ordering,
  typed arrays, exception behavior and module initialization. Compare
  QuickJS-NG and upstream for compiler compatibility, Windows/macOS/Linux
  builds, mobile support, size and performance. Choose one immutable
  version/commit and content digest; record licenses and update policy.
- [ ] **00b: Prove a working spike.** Bundle only the compiler, target
  catalog and a narrow adapter. Start with embedded trusted source
  (no external JS file), then compare qjsc bytecode if beneficial.
  Build and actually execute the harness on Linux x64 and macOS ARM64;
  at least compile the Windows x64 candidate. Emit C99 for a console
  fixture, C89 for a compact fixture and a WASM-target C99 fixture.
  Check exact generated C and normalized metadata against the same
  source/options at the pinned Node revision. A negative fixture must
  preserve diagnostic code, physical line, column and BASIC line.
- [ ] **00c: Baseline and decision.** Save exact revisions, build flags,
  machine/OS/CPU, cold start and warm compile p50/p95, peak RSS, stripped
  executable size and bundle size for small, medium and large fixtures.
  Compare Node (not SEA), QuickJS candidates and emitted output. Publish
  raw data and choose the engine/source-vs-bytecode strategy. Proposed
  initial targets for the core CLI (not SDK): <=10 MiB stripped and
  <=1 s cold p95 for a small console fixture on each reference desktop;
  measure rather than assume, justify any adjustment before promotion.

DoD: reproducible command and receipt under validation/native-compiler/,
no production Node shims or unrestricted host modules in the core bundle,
passing positive/negative comparison and explicit list of remaining API
gaps. No release or parity claim from a hello-world-only spike.

### NCOMP-01 — Stable compiler API, engine adapter and context ownership

Dependencies: 00a; develop alongside 00b. Define a public C ABI v1, not a
public QuickJS or C++ ABI. Proposed header crispbasic_compiler.h and
library libcrispbasic_compiler; exact names are provisional.

- [ ] **01a: Contract.** Version/capability query, create/destroy context,
  compile request/result, free result and cancellation. Length-delimited
  source and UTF-8/JSON or equivalent versioned request/result buffers;
  explicit encoding for BASIC source and original tokenized bytes,
  including NUL handling. Carry target/numeric profile, options,
  library identities, source-map and diagnostic schema, C and optional
  host header, metadata, requirements and backend/build identity. Use
  strings for integers that cannot round-trip in JSON. Define ownership,
  allocator pairing, null/invalid input behavior, status vs BASIC
  diagnostic distinction and ABI compatibility policy.
- [ ] **01b: Adapter.** Implement the same contract over the existing JS
  compiler in Node and QuickJS. Keep a single JS source base; generate
  embedded inputs at build time. Add a plain C consumer and a C++ consumer.
  Remove or isolate module-global linkContext and recoverySink: independent
  contexts must not share mutable compile state. Until refactoring is
  proven, use a fresh runtime/context per request; no unsafe shared runtime.
- [ ] **01c: Lifecycle.** Test repeated compile, failure then success,
  interleaved jobs, cancellation, destruction, reinitialization and
  result freeing with independent contexts/threads. Specify thread
  affinity and reject unsupported reentry. No C++ exception/JS value
  crosses the ABI; symbols are versioned/hidden appropriately.

DoD: documented public header, reproducible static library and a plain C
program compiling source without Node or external JS files; ABI golden
fixtures and lifecycle tests pass under ASan/UBSan on supported hosts.

### NCOMP-02 — Restricted engine and resource/security gates

Dependencies: 01. Use the engine's memory, stack and interrupt mechanisms
([upstream C API](https://bellard.org/quickjs/quickjs.html)). Limit host
allocations and result buffers too; engine heap accounting is not RSS.

- [ ] **02a: Isolation.** Do not register general std/os modules, FFI,
  process, network, filesystem or arbitrary module loaders. Only load the
  trusted bundled compiler. Accept BASIC and data/options, never caller
  JS or qjsc bytecode. Bytecode, if used, is generated against the pinned
  engine/build configuration for the applicable target, included in the
  artifact, and not treated as a portable or untrusted interchange format.
  Avoid native eval bridges; BASIC EVAL support is emitted-program behavior,
  not host JS evaluation.
- [ ] **02b: Limits.** Define source, line, input, AST/nesting, memory,
  stack, result size, deadline and cancellation limits; test deterministic
  positioned refusals or infrastructure statuses rather than crashing.
  Poll a monotonic deadline/cancel flag, test interruption and resource
  cleanup. For untrusted remote compilation use an isolated process with
  OS-level limits and forced termination, not a JS engine as a security
  sandbox. Downstream tool invocation is separately sandboxed.
- [ ] **02c: Adversarial tests.** Malformed encoding/tokenized data,
  huge numeric literals, pathological regex/input, nested expressions,
  libraries, malicious filenames/paths, JSON, memory exhaustion and
  cancellation. Include fuzzing, sanitizer jobs and leak/repeated-use checks.

DoD: bounded failure with stable diagnostic/status, no host access or
partially committed output, cleanup and subsequent successful compile;
publish threat model, coverage and known limitations. No general BASIC
execution is exposed by this library.

### NCOMP-03 — Node-free standalone compiler CLI (emit-only first)

Dependencies: 01–02. Proposed crispbasicc / crispbasicc.exe; keep the
existing crispbasic command unchanged until full compatible dispatch exists.

- [ ] **03a: CLI core.** Native argument parser and I/O wrapper for
  --help, --version, --list-targets, --emit-c, -o/--output, --target,
  --numeric-profile, --json and supported options. Accept source file
  and stdin with explicit filename/encoding; preserve text and .bbc
  behavior for admitted routes. Separate source error, unsupported option,
  resource limit and infrastructure failure; no silent feature fallback.
- [ ] **03b: App and library inputs.** Preserve source-map, tokenized
  input and library digest/lookup policy; implement app descriptor/source
  admission and direct-c-v1 emission via the same adapter. Verify library
  identities at driver boundary; reject unsupported packaging explicitly.
- [ ] **03c: Output and compatibility.** Atomic output writes, no symlink/
  traversal surprises, Unicode/space paths, stdout/stderr and exit
  status compatible where promised. Publish command/option support
  matrix. Compare existing CLI fixtures and emitted artifacts, including
  no clobber on failure.

DoD: relocated executable can emit C99, compact C89, supported WASM-target
C and a bounded compiled-app plan on Linux x64 and macOS ARM64 with no
Node, npm, JS files, source checkout or network; Windows prototype
smoke test. --emit-c does not imply link capability.

### NCOMP-04 — Native toolchain driver and artifact/build parity

Dependencies: 03, existing target qualification. Keep build orchestration
out of the core. Prefer the system/pinned Clang/GCC/ACK/CrispLLVM adapters
over embedding another C compiler into libcrispbasic_compiler.

- [ ] **04a: Desktop C99.** Native tool discovery/configuration, argv
  spawning without shell, cancellation, timeouts, captured logs and
  atomic output promotion. Match flags, math/runtime dependencies,
  numeric profiles, platform checks and ELF/Mach-O/PE verification from
  existing Node drivers. A real hello/program/error fixture links and runs.
- [ ] **04b: WASI/Brickwright and compact/retro.** Preserve exact target
  C/flags, manifests, sysroot/SDK discovery, ACK EM22/44 package integrity
  and target artifact checks. Qualify per target family; use CrispLLVM
  where its target/toolchain is already qualified. Test actual guest
  execution and diagnostic/refusal parity, not merely file creation.
- [ ] **04c: Remaining SDK/board drivers.** Port individually, including
  external build tools and project ZIPs where supported. Record build-only,
  simulated and physical execution separately. Missing SDK, unsupported
  profile or invalid artifact must fail clearly without clobbering output.
- [ ] **04d: Compiled-app build integration.** Consume CBAPP direct-C host
  and resource/package receipts only once those are qualified. No fallback
  to BBCSDL interpreter bundle or pipe host while claiming AOT app export.
  Keep signing/install/store acceptance separate.

DoD: no Node in advertised native driver paths; target/flag/feature
matrix distinguishes emit-only, build, execution and package. Reuse
existing CLI/target/parity fixtures and required toolchain receipts for
each promoted cell; no claim that all 36 historical targets are complete
before inventory and evidence agree. Node CLI remains fallback for
unported commands, not a hidden runtime dependency.

### NCOMP-05 — Six-host packages and full compiler conformance

Dependencies: 02–04 for the advertised subset. Integrate with desktop SDK
staging without replacing qualified interpreter or SDL packages.

- [ ] **05a: Differential suite.** Replay all compiler-core tests,
  compiler target/CLI tests, accepted/refused source corpus and app
  descriptor fixtures. Compare generated C byte-for-byte where stable;
  normalized nondeterministic metadata only with documented rules.
  Compare diagnostic code, physical/basic lines, column, source maps,
  requirements, runtime stdout bytes, exit/errors and existing interpreter
  oracle results. Run native and WASM parity suites; retain target-specific
  refusal behavior. Test assembly profiles separately.
- [ ] **05b: Matrix.** Linux x64/ARM64, macOS x64/ARM64, Windows x64/ARM64:
  native CLI and library consumer build and execution on each actual
  architecture, Unicode/space relocation, offline install, empty PATH
  emit-only and no installed Node, network denied. Cross-build or emulation
  is useful but does not close native execution. Link/run with a declared
  downstream C toolchain; record dependency/OS minimums, not universal
  self-contained SDK claims. Add static library, shared library as
  applicable, header, notices, SBOM, checksums and manifest.
- [ ] **05c: Release evidence.** Pin inputs, stage twice and compare
  unsigned deterministic payloads; record exceptions for signing.
  Download published assets and re-run clean install/compiler test.
  Verify wrong-architecture, altered bytes, missing tool, and mismatched
  engine/bundle inputs; no hidden dependency on checkout. Sign/notarize
  where required and record actual signature and platform verification.
  Extend THIRD-PARTY-NOTICES.md and release docs when code is shipped.

DoD: per-cell release receipts, no unsupported cell advertised, no
unresolved regression in the declared feature surface, and recorded
performance/size budget. Full feature parity means existing supported
JS compiler surface, not full BBCSDL language or every board on hardware.

### NCOMP-06 — Embedded consumers: mobile and browser

Dependencies: 01–02 and qualified core emission. Can proceed independently
of complete desktop board-driver work.

- [ ] **06a: Android.** Build static/shared C ABI library with pinned NDK,
  arm64-v8a first; emulator x86_64 is a separate cell. Test JNI/FFI
  sample compiling C in an offline installed app on physical hardware,
  cancellation/background/lifecycle and memory constraints.
- [ ] **06b: Apple.** Build an XCFramework with device arm64 and distinct
  simulator slices; use Swift/C sample, no JIT or runtime native code
  loading. Test compile-to-C locally offline on physical iOS and separate
  simulator. Signing, store acceptance and execution of newly compiled
  code are not inferred from library build.
- [ ] **06c: Browser.** Keep current JS compiler entry for PWA. Optionally
  build a QuickJS/Wasm prototype to test the ABI, only promote if measured
  benefit; no nested JS runtime required for web. Define a worker adapter
  and offline asset/cancellation contract shared with future native-core
  Wasm. Test CSP, memory limits, no network on reload and pinned assets.
- [ ] **06d: Consumers.** Demonstrate Tauri/Rust and Flutter/Dart FFI
  integrations without JS-specific objects. Separate compiler C emission
  from downstream toolchains: mobile SDKs, app signing and platform
  policy for executing/generated code remain separate qualification.
  Brickwright consumes immutable supplier revisions, not a moving main.

DoD: actual app/worker tests for each advertised platform and documented
unsupported routes. No claim of locally building or distributing signed
native iOS/Android apps from the editor merely because C emission works.

## Track B — A JavaScript-free compiler behind the same ABI

Start the shared-assets work early; use Track A measurements to sequence
the port. Preserve incremental delivery and keep JS as the oracle until
the corresponding complete routes pass. No automatic JS-to-C transpiler
as a production dependency; a generated result must be maintainable and
subject to equivalent tests.

### NCOMP-07 — Shared assets and native-core foundations

Dependencies: 01, 00c. Extract C runtime templates from runtime.mjs,
raw-memory.mjs, compact and platform/guest modules in small changes.
Extract keyword, instruction, target, graphics ABI and diagnostic tables
with explicit canonical ordering and schema. Generate language-specific
views (C++/JS) deterministically at build time, not by running Node in
the delivered compiler. Separate conditional C template fragments from
JS formatting logic. Establish CMake, C++ baseline and per-compilation
context, typed AST/IR design, allocation strategy, checked numeric
conversion and bounded string/byte helpers.

DoD: every extraction preserves existing generated C and diagnostics
on its fixture set; CI verifies no generated-data drift. Build native
skeleton under Clang/GCC/MSVC and Wasm SDK; C ABI unchanged. Document
what stays shared and what will be native; measure projected size and
maintenance cost before expanding the port.

### NCOMP-08 — Native source preparation, lexer, parser and linkage

Dependencies: 07. Split by behavior, not a single 7,500-line rewrite.

- [ ] **08a: Source & lexer.** Latin-1/UTF-8 boundary, tokenized BBC
  records, physical/BASIC line positions, continuations, keywords and
  case rules, exponent and wide integer literals, comments and DATA.
  Differential token streams, encoding failures and malformed inputs.
- [ ] **08b: Scalar grammar & control.** Typed AST with source spans;
  expressions, numeric/string types, assignments, IF/ELSE, loops, CASE,
  GOTO/GOSUB and statement boundaries. Match nonstandard precedence,
  short-circuit/evaluation order and error positions.
- [ ] **08c: Routines & aggregates.** Discovery/type inference,
  procedure/function definitions, dynamic scope, recursion, RETURN,
  arrays/structures, indirect calls and error-trapping parse rules.
  Compare definitions, AST normalization and all rejected combinations.
- [ ] **08d: Linkage & inventory.** Static INSTALL/library resolution,
  library line identities and retry/selection behavior, target/profile
  admission, diagnostics collection/recovery and prepared source maps.
  No compiler-global mutable state. Test simultaneous requests and
  failure recovery.

DoD: normalized AST/semantic flags and diagnostics agree with JS for the
declared supported surface, including ordering and BigInt/64-bit
boundaries. Unsupported nodes remain explicit until later stages; never
silently dispatch to JS in a claimed JS-free route.

### NCOMP-09 — Native C99 and compact C89 generators

Dependencies: 07–08 for the corresponding slices.

- [ ] **09a: C99 console.** Emit using shared runtime/templates;
  scalar/string, arrays, loops, line flow, functions, local/RETURN
  parameters, dynamic scope, errors, conversion and temporaries.
  Preserve target numeric profile checks and source debugging metadata.
- [ ] **09b: Compact C89.** Preserve checked portable-integer semantics,
  storage limits and all qualified compact target variants, ACK/EM
  compatibility and negative precision/feature refusals.
- [ ] **09c: Target routing.** Match native, WASM and freestanding
  platform headers, tool flags/requirements and emitted C ABI; check
  board and SDK fixtures with actual downstream compilers. Keep C
  emission independent of LLVM IR or direct machine-code projects.

DoD: byte-identical C for deterministic fixtures or a reviewed,
documented normalization/change plus equivalent executable and diagnostics
tests. Cross-host deterministic output. Actual native/WASI/compact
guest runs and negative controls; no compiler engine linked for
qualified slices.

### NCOMP-10 — Native advanced features and complete capability parity

Dependencies: 08–09. Port independently gated slices:

- [ ] **10a:** File/record I/O, OS commands, library linkage and CHAIN,
  EVAL and system strings/variables.
- [ ] **10b:** Raw memory, structures, routine indirection, numeric
  profiles, WASM memory descriptors and host/safety policy.
- [ ] **10c:** 6502/W65C02/Z80 assembly, guest code/data/runtime and
  trace/source mapping; consume common instruction tables and existing
  encoding/guest tests.
- [ ] **10d:** Graphics/sound/input/events, debugger hooks, compiled-app
  descriptor admission, direct C host requirements and CrispLib
  providers. Preserve explicit opt-ins and existing ABIs.

DoD: feature/target/profile ledger with each prior JS-supported route
matched or explicitly open; no capability regression, no weakened
refusals. Existing compiler test, parity, compiled-WASM, assembly,
graphics, app and external-oracle qualification pass for the promoted
surface. ASan/UBSan, parser fuzzing, repeated and parallel calls,
allocation and cancellation controls pass; record any semantic deviations
before merge. A restricted native subset does not close NCOMP-10.

### NCOMP-11 — Native-core adoption and retirement gate

Dependencies: 05–06, 10. Rebuild the same C ABI library/CLI for six
desktop cells, mobile devices and Wasm. Test with actual native SDKs
and the qualified CrispLLVM toolchain where supported; keep independent
host adapters and their dependency licenses. Verify absence of QuickJS,
V8 and other JS engines in the JS-free compiler artifacts (symbol/dependency
and package audit). Deliver an equivalent JS-facing Wasm wrapper for
Brickwright with worker cancellation, diagnostics, source map and asset
integrity, offline install/reload and stable request schema.

- [ ] **11a:** Re-run full conformance, release and lifecycle matrix;
  compare cold/warm latency, RSS, artifact size and maintenance tradeoffs
  with QuickJS and Node at the same baseline. No performance guarantee
  without measurements.
- [ ] **11b:** Adopt pinned supplier in Brickwright desktop/PWA/mobile
  as applicable. Exercise actual BASIC and Blocks/pseudocode-generated
  BASIC, C emission, target builds, edited-project reopen, diagnostics
  and offline behavior. CBAPP/NA package acceptance remains distinct.
- [ ] **11c:** Switch default only after per-route parity and downstream
  qualification. Maintain explicit rollback pin/compatibility adapter;
  retire redundant implementation only after no supported consumer
  depends on it and a documented transition release. Do not drop the JS
  oracle prematurely.

DoD: one maintained native compiler source base behind C ABI and CLI,
qualified platform artifacts and consumer receipts; no JS runtime
dependency in the native-core products, preserved public semantics and
documented residual limitations. If the measured case does not justify
retirement yet, keep Track A as a supported product and leave this item open.

## Shared evidence and status rules

Every PR identifies NCOMP task, immutable compiler and dependency
revisions, actual commands, host/CPU/SDK, test counts, output digests and
negative controls. Store results under validation/native-compiler/ with
machine-readable receipts and a human-readable summary. Distinguish:
source admitted; C emitted; artifact linked; guest/native executed;
package relocated; physical-device verified; signed/distributed.
Never promote a higher level from a lower one. Add capability entries to
the relevant public manuals only after their gates pass. No boxes checked
in this roadmap simply because the roadmap is committed.

External references: [QuickJS upstream](https://bellard.org/quickjs/),
[QuickJS embedding and bytecode notes](https://bellard.org/quickjs/quickjs.html),
[QuickJS-NG](https://github.com/quickjs-ng/quickjs),
[NG platforms](https://quickjs-ng.github.io/quickjs/supported_platforms/),
[NG build](https://quickjs-ng.github.io/quickjs/building/).
