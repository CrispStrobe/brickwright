# ACK EM and shared toolchain roadmap

Status: implementation in progress, 2026-12-03. The compact EM44 pilot from
#73 is preserved with the current compiler repairs in #74. Its presence does
not complete EM03 qualification or add a rich EM runtime, an EM debugger,
EM22, browser stages or a 64-bit machine model.

The latest inspected main is
[`929b813348cb180917da95a5babfbf533310119c`](https://github.com/CrispStrobe/crispbasic/commit/929b813348cb180917da95a5babfbf533310119c),
the merge of [#73](https://github.com/CrispStrobe/crispbasic/pull/73), preserving
the earlier #67 implementation baseline. The `483704f` consuming-value
continuation is a saved candidate requiring its own complete hosted gate.
The separately qualified external-corpus and Brickwright supplier remains
`944b88cc20b0e32944dd66f010fce2d395cec4c1`. Re-read live refs and PRs before
implementation; these recorded identities are an intake snapshot.

## Ownership and the shared task IDs

The canonical cross-repository task IDs are shared with
[ACK's roadmap](https://github.com/CrispStrobe/ack/blob/docs/shared-em-64bit-roadmap-20261203/doc/SHARED-TOOLCHAIN-ROADMAP.md)
and [Cowgol's roadmap](https://github.com/CrispStrobe/cowgol/blob/work/shared-em-64bit-roadmap-20261203/doc/ack-em-roadmap.md).
The linked branch records the coordinated planning change. Each repository
owns its implementation and qualification; a checked item in another
repository does not establish support here.

| Work | Owning implementation | CrispBASIC responsibility |
| --- | --- | --- |
| SC01–SC08 | All three suppliers; Brickwright owns its consumers | Adopt shared metadata, tests and host contracts while preserving BBC semantics and existing APIs |
| EM01 | ACK | Consume the versioned external EM, runtime and profile contract; supply compiler requirements and negative fixtures |
| EM02 | Cowgol | Use its direct-backend experience and shared fixtures; do not compile BASIC through Cowgol |
| EM03 | CrispBASIC | Compact C89 → ACK C → EM44, then separately qualified EM22 |
| EM04 | CrispBASIC, with ACK runtime/ABI support | Shared semantic lowering, direct EM emission and a qualified rich BBC-compatible runtime |
| EM05 | ACK packaging plus each supplier and Brickwright | Complete browser stage delivery and actual compiled-application execution |
| EM06 | ACK backends plus each language/runtime owner | Native output and explicitly specified mixed-language calls |
| W64-1 | ACK toolchain/runtime/VM owners | Exact wide-integer requirements and cross-language regression inputs |
| W64-2 | ACK data-model, image and runtime owners | Explicit adoption of separately versioned word/pointer/address models |
| W64-3 | ACK native backend/runtime owners | Qualify CrispBASIC output on delivered Linux x86-64/AArch64 routes; macOS/Windows remain separate ABI routes |
| W64-4 | CrispBASIC and Cowgol; Brickwright owns editor adoption | Exact values, serialization, profiles, debugger displays and consumer qualification |

Preserve independent language implementations. Shared EM and infrastructure
do not make BBC BASIC, ACK BASIC, Cowgol, C, Pascal or Modula-2 interchangeable.
No step translates BBC source to ACK BASIC or changes the existing interpreter
and C99/compact language contracts without explicit qualification.

## Implementation order and existing work

1. **P0: reconcile current repairs and specify interfaces.** Preserve #67 and
   the original probes. At this intake, [#68](https://github.com/CrispStrobe/crispbasic/pull/68)
   owns scalar-structure call cleanup and its policy repair;
   [#69](https://github.com/CrispStrobe/crispbasic/pull/69) owns standalone-WASM
   longjmp selection; [#70](https://github.com/CrispStrobe/crispbasic/pull/70)
   composes those histories with present-null binding work and actual-WASM
   coverage. [#72](https://github.com/CrispStrobe/crispbasic/pull/72) now
   preserves #68–#71, adds ordinary-call and RETURN ownership/handler repairs,
   and retains the separate nested-expression temporary residual. #74 now
   preserves #72 and the #73 EM44 pilot, and repairs sibling-expression
   ownership and artifact/output integrity. The `483704f` continuation repairs
   consuming unary/builtin/assignment values and the stale browser catalog
   assertion; statement-level COLOUR conversion remains a preserved residual.
   Inspect its live state and preserve these
   histories; a candidate is not completed current-base qualification.
   Agree EM01, SC01 and receipt fields first.
2. **P1: deliver the bounded EM03 vertical slice.** Emit, assemble/link and
   execute compact EM44 with the real ACK tools and runtime. Establish exact
   artifact execution, source maps and output-preserving failure before
   extending language coverage. Run the independent SC03/SC07 anchors.
3. **P2: qualify EM22, distribution and consumers.** Complete the smaller
   memory model separately, SC04/SC05 package and dependency work, and EM05
   browser stages. SC02/SC06 host/debug contracts may proceed independently.
4. **P3: deliver EM04 in semantic slices.** Extract shared lowering without
   changing existing C output, then implement the direct EM backend and rich
   runtime. Exact 64-bit arithmetic requires W64-1 or qualified software
   helpers; binary64 is not an integer substitute. Strings, arrays,
   structures, scope, errors and host I/O each need their own acceptance.
5. **P4: adopt expanded models and native backends.** Follow W64-2/W64-3 with
   W64-4 and EM06 qualification. Keep 64-bit values, 64-bit pointers and
   native 64-bit instruction sets as distinct capabilities. Extended
   precision is a separate declared profile, not an implied binary64 upgrade.

Release preparation and existing Priority 14 semantic repairs in
[PLAN.md](../PLAN.md) continue independently. These tasks do not weaken the
current merge policy, reinterpret old receipts or repin a consumer merely
because a new supplier revision exists.

## EM03

**Compact C89 bridge — owner: CrispBASIC; prerequisites: EM01, SC01 and the
existing compact language contract. Priority: P1, followed by EM22 at P2.**

### Implementation scope

- Reuse `parseCompilerSource`, `generateCompactC` and the checked signed32
  runtime in `src/compiler/compact.mjs`. Add an explicit EM target/driver and
  neutral byte-console adapter rather than relabel a CP/M or DOS image.
- First use EM44, with its declared word/pointer/long widths and selected ACK
  C implementation. The preserved `em44` pilot now exports readable EM and
  links/runs it with the pinned ACK tools. Broader corpus, provider, packaging
  and complete hosted qualification remain required by the checklist below.
- Deliver separately identified stages: generated C; textual or compact EM
  object as defined by EM01; linked executable image; actual runner result.
  An emitted `.e` file does not establish a runnable package.
- Preserve the current subset: signed32 values, checked operators, static
  arrays, supported structured control flow, static-target GOTO/GOSUB/ON,
  literal byte strings and console formatting. Preserve its 32-entry GOSUB
  bound and 32 KiB static-data ceiling until a separately named profile is
  qualified. PROC/FN, heap strings, real arithmetic, INPUT, DATA/READ, scoped
  error handlers and unsupported peripherals retain positioned refusals.
- Retain physical/BASIC source coordinates and original source identity in
  metadata. Do not silently use C line numbers as BASIC debugger positions.
- Add EM22 only after EM44 execution succeeds. Keep 16-bit address-space,
  stack, linked-image and runtime limits explicit while computing signed32
  values with the required multiword operations/helpers.

### Completion and negative controls

- [ ] Real ACK C, assembler and linker produce authenticated EM44 artifacts;
      the full supported ACK runner executes the unchanged compact corpus.
- [ ] Exact stdout/stderr/exit results agree with independent anchors and the
      existing host-C compact implementation. Include signed minima,
      multiplication/division boundaries, shift counts, descending loops,
      repeated DIM, invalid indices, GOSUB exhaustion, NUL/high bytes and CRLF.
- [ ] Unsupported source forms fail before publishing an output. A failed
      build, wrong provider, truncated image, unresolved symbol or incompatible
      word/pointer profile leaves the previous output intact.
- [ ] The receipt distinguishes emission, linking and execution and binds
      the actual source, toolchain, runtime libraries and runner identities.
- [ ] EM22 repeats those gates with independent capacity, stack and
      cross-model refusals; EM44 success alone cannot close this checkbox.
- [ ] Any compact-EMVM route is separately admitted against its actual opcode,
      integer, float, monitor-call and memory support. Full `em_int`
      qualification does not qualify the compact VM.

Likely implementation surfaces: `src/compiler/compact.mjs`,
`src/compiler/compact-platforms.mjs`, `src/compiler-target-catalog.mjs`,
`src/compiler-compact-targets.mjs`, a dedicated EM driver/validator,
`tests/compiler-compact*.test.mjs` and the target/package documentation.
The ACK supplier lock in `scripts/install-ack-c.sh` requires a deliberate,
qualified refresh; its older pin must not be changed as incidental cleanup.

## EM04

**Shared lowering and rich EM runtime — owner: CrispBASIC; prerequisites:
EM01, EM03, current semantic repairs, SC03/SC07 and W64-1 where needed.
Priority: P3.**

### Shared lowering before a second backend

The parser already produces a common representation. The current C99
generator also performs semantic work, including evaluation order, dynamic
binding capture, call staging and error-cursor updates. Extract that work into
an explicitly tested lowering layer used by C and EM. Model owned/borrowed
values, pending arguments, normal return versus error cleanup, aliasing,
type/range conversions, source coordinates and host effects before emission.

Preserve the current C backend and use it as an independent execution path.
Move one coherent operation family at a time; require unchanged generated C
where the refactor has no intended semantic effect. Do not put BBC-specific
type or scope rules into ACK's generic EM implementation.

### Runtime and numeric contract

The full compiled language needs explicit runtime implementations for byte
strings, dynamic arrays, structures, PROC/FN calls, recursive dynamic LOCAL
scope, PRIVATE persistence, RETURN arguments, DATA, input, formatting and
scoped errors. Generic allocation and libc calls do not implement those
semantics. A direct EM emitter may call ACK-compatible C/EM support routines;
that design must be compared with a bounded C89-runtime adaptation before
duplicating an entire runtime.

The existing binary64 profile still retains exact tagged signed64 integers.
Current EM44 has no automatic 64-bit C integer guarantee, and the full EM
interpreter's currently admitted integer operations are narrower than its
binary64 floating operations. Plan W64-1/helper support explicitly. Never
replace exact integers with JavaScript Number, 32-bit long or binary64 real
storage merely to make a frontend accept the program.

Preserve all of the following before advertising the rich profile:

- Exact signed/unsigned helper arithmetic, comparisons, shifts, conversions,
  decimal parsing/printing, constants and full-width bit patterns; BBC's
  documented integer/real promotion and typed-destination rules remain its
  language contract.
- Binary64 rounding, signed zero, subnormals, math/range failures and
  reference-specific error identity. Native x87/extended behavior is a
  separate later profile with explicit representation and oracle evidence.
- Argument order and captured bindings, including failures in later scalar,
  array, structure and RETURN arguments; zero retained-allocation growth
  across repeated caught failures.
- ON ERROR/LOCAL/OFF, ERR/ERL/REPORT$, source continuations and cleanup before
  nonlocal control transfer. A VM trap or setjmp/longjmp primitive alone is
  insufficient. Preserve original failures from #63–#72, including the corrected call-entry
  and RETURN boundaries, sibling-expression correction, consuming-value
  originals and the still-open statement-conversion residual, instead of
  substituting easier fixtures.
- Explicit host functions for console, clocks, files, GPIO and graphics.
  Unsupported hosts continue to refuse those operations; runtime/GUI
  facilities are not inferred from EM instruction acceptance.

### Completion and negative controls

- [ ] Shared lowering passes existing native and WASM-reference semantic
      suites and unchanged compact refusal checks; nonsemantic moves preserve
      generated C/source maps or explain each intended difference.
- [ ] Direct EM executes fixed and external-corpus originals through the
      declared runner, independently compared with existing C and BBCSDL.
      Record unsupported constructs individually, not as passing executions.
- [ ] Each runtime slice includes successful and failing execution,
      ownership/lifetime controls, exact errors and resource exhaustion.
- [ ] Wide-integer and binary64 capability checks reject insufficient
      frontends, helpers, runtimes or VMs. Values above 2^53 and boundary
      bit patterns survive computation, transport and inspection exactly.
- [ ] The rich profile is advertised only for the target/runner cells that
      passed actual execution; compact and extended profiles remain explicit.

## EM05

**Browser stage delivery — ACK owns its stages/package; CrispBASIC owns its
compiler adapter; Brickwright owns editor integration. Priority: P2/P3;
prerequisites: EM01/EM03, SC02, SC04 and SC07.**

- [ ] Specify and ship every needed stage, including any EM assembler,
      optimizer, linker, runtime archive and executable runner. A browser-safe
      BASIC-to-C or BASIC-to-EM frontend alone is not an offline build chain.
- [ ] Execute the exact shipped package through real Node and browser workers;
      verify imports, URLs/MIME, versions, notices and no undeclared host
      tools/network dependency. Keep the full EM interpreter and compact VM
      as distinct runner capabilities.
- [ ] Preserve authored BBC source, dialect choice, source maps, input and
      cancellation through editor save/restore and target changes. Do not
      reinterpret BBC BASIC as ACK BASIC on route selection.
- [ ] Prove fresh state after success, compiler failure, timeout, malformed
      output and cancellation; stale replies cannot mutate a new session.
      Include the existing standalone-WASM handler counterexample where that
      route is part of the composed package, without duplicating #69/#70.

## EM06

**Native outputs and mixed-language ABI — ACK owns backend/runtime delivery;
CrispBASIC owns its lowering and wrappers. Priority: P2 for selected existing
targets, P4 for new 64-bit targets; prerequisites: EM01/EM03 or EM04 and SC07.**

- [ ] Qualify selected EM-generated native applications using the actual
      target startup, object/archive format, linker and OS/board adapter.
      An EM program does not automatically work on every ACK target.
- [ ] Specify scalar widths, signedness, parameter/result passing, stack
      alignment, symbols, register preservation and error propagation for
      mixed calls. Begin with fixed-width scalars and explicit byte-buffer
      lengths. BBC string/array/structure descriptors require wrappers and
      ownership rules; they are not foreign-language ABI structs by default.
- [ ] Execute cross-language calls in both directions with independent expected
      results. Include wrong-model, malformed-length, nested-call and error
      cleanup controls; retain each language's overflow and scope behavior.
- [ ] Measure linked code/data/stack requirements and preserve existing small
      target capacity refusals. Native output on one CPU/OS is not evidence
      for another ABI or for physical hardware.

## W64-4

**Wide-integer and model adoption — owner: CrispBASIC; ACK owns W64-1/2/3;
Brickwright owns consumer adoption. Priority: P3/P4.**

| Dependency | CrispBASIC work and acceptance |
| --- | --- |
| W64-1: exact 64-bit values on existing models | Consume qualified arithmetic/helper and frontend support; test signed minimum/maximum, unsigned high bit, shifts 0/31/32/63, divide/remainder boundaries, parsing, formatting, constant folding and integer/real conversions. Preserve exact values in descriptors and debugger/session transports. |
| W64-2: 64-bit word/pointer/address models | Define a separately named profile and versioned artifacts; validate layout/alignment/relocations, size/address overflow and memory limits. Reject cross-model objects/runtime archives before execution. Exact 64-bit values alone do not enable 64-bit pointers. |
| W64-3: native 64-bit outputs | Adopt ACK's qualified Linux x86-64 and AArch64 routes after startup, libc/runtime, objects and ABI are delivered. macOS Mach-O/signing and Windows PE/ABI/package execution require their own gates. Running a 32-bit compiler on a 64-bit host is not native 64-bit output. |

- [ ] Freeze the language contract for each wider profile before enabling it;
      preserve `portable-integer` signed32 and existing C99 numeric behavior.
- [ ] Run wide-value cross-model regressions through native and browser hosts;
      serialization uses exact strings/bytes/BigInt-aware boundaries, never
      an implicit lossy JSON number conversion.
- [ ] Qualify runtime allocation, descriptor sizes, source debugging, package
      relocation and consumer assets on each delivered model.
- [ ] Record explicit exclusions for targets that cannot provide the requested
      representation or fit the runtime. No blanket all-target 64-bit claim.

## SC01

**Capability/target/profile schema — joint suppliers; local owner: CrispBASIC
compiler catalog and host maintainers. Priority: P0/P1.**

- [ ] Version a common description of source language/profile, frontend and
      backend, word/pointer/numeric widths, artifact format, startup/OS ABI,
      console/clock/GPIO/graphics/file/debug capabilities and resource limits.
- [ ] Represent emission, compilation, linking, actual VM/CPU execution,
      consumer integration and physical-board evidence independently, with
      revision-bound receipts. Current 35 compiler routes and 18 logical
      board profiles must not collapse into one support count.
- [ ] Reconcile `compiler-platforms/target-reference.json`,
      `src/compiler/sdk-boards.json`, the target catalog and ACK installer
      pins against owning suppliers; retain explicit aliases and ABI
      differences. Wrong target/profile pairs fail closed in schema and tests.

## SC02

**Host ABI and lifecycle conformance — joint suppliers; local owner:
CrispBASIC session, graphics and simulation maintainers. Priority: P1/P2.**

- [ ] Specify common console bytes, input, exit/errors, cancellation, clocks,
      GPIO latch/read distinctions and typed graphics requests as versioned
      capability contracts. Preserve language-specific adapters and current
      revisioned CrispBASIC graphics/simulation APIs.
- [ ] Share conformance fixtures for fresh state, process/worker cleanup,
      timeout of non-yielding loops, output/request limits, duplicate replies,
      disposal and late side effects. Keep host limits outside BASIC handlers.
- [ ] Validate unsupported host operations, malformed values, byte payloads
      and ordering before effects. Clock/GPIO simulation must not be reported
      as MCU instruction execution or physical-board evidence.

## SC03

**Semantic regression catalogue and comparable benchmarks — joint compiler
owners; CrispBASIC owns BBC expectations. Priority: P1 onwards.**

- [ ] Share problem descriptions, source provenance and independent vectors
      for integer/float boundaries, decimal conversion, byte I/O, arrays,
      calling conventions, errors, cleanup and loader failures. Each language
      has its own source and expected semantics; do not impose BBC behavior
      on C/Cowgol or copy compiler-produced expected output as an oracle.
- [ ] Keep semantic profile parity separate from emitted-artifact execution.
      `test:compiler:wasm-parity` currently compares generated host C with the
      WASM BBCSDL reference; it does not execute every generated WASM artifact.
      Add representative error/ownership/I/O cases to actual packaged runs.
- [ ] Measure cold startup, compile time, generated code/data size, peak
      memory/stack and execution time on identical declared tasks and targets.
      Record tool versions, optimization, sample counts and uncertainty;
      distinguish frontend/runtime/package costs and preserve raw results.
- [ ] Use independent compiler/assembler/VM references where useful, with
      optional reference tools classified under SC05. Preserve counterexamples
      and negative controls; reference crashes are not successful anchors.

## SC04

**Provider identity, output preservation and reproducible packages — joint
build/package owners. Priority: P1/P2.**

- [ ] Record the actual compiler/assembler/linker/provider path, version and
      digest; reject incompatible providers rather than silently fall back.
      Check input/output aliases, validate staged artifacts and atomically
      publish only after success, retaining previous output on failure.
- [ ] Repeat builds in clean, independent directories with recorded inputs,
      seeds, archive order, modes and timestamps. Separate deterministic
      generated source/object/image claims from normalized archive claims;
      differing receipts/signatures do not become unexplained byte matches.
- [ ] Execute extracted packages after moving them to a new directory without
      source/build trees or accidental installed dependencies. Validate assets,
      notices, runtime archives and actual command entry points on each host.
- [ ] Preserve producer-owned bootstrap/rebuild proofs where applicable and
      adopt verified artifacts, not unpublished mutable build directories.
      Corruption, missing files, stale helpers and unsuccessful long→short
      rebuilds must fail without leaving apparently valid output.

## SC05

**Dependency policy by production path — joint suppliers; local owner:
CrispBASIC build/runtime maintainers. Priority: P0 inventory, P2 replacement.**

- [ ] Inventory each frontend, compiler, assembler, linker, SDK, linked helper,
      runtime archive and shipped payload by source/version/license and role:
      default production, explicit optional build, test/reference or distributed.
- [ ] Apply the requested policy: normal production paths use permitted
      permissive components; GPL/copyleft tools remain explicit optional
      build/reference paths. Record and replace remaining default dependencies
      with proven alternatives before declaring the policy complete.
- [ ] Audit current external GCC/AVR GCC, SDCC, FCC, cc65, ACK, PlatformIO SDK
      and Emscripten/Clang routes individually, including linked support and
      redistribution terms. Original BSD source and a non-vendored tool do
      not by themselves prove the whole production path meets the policy.
- [ ] Keep useful independent oracles optional, preserve upstream notices and
      source identities, and require byte/behavior/resource parity before
      switching a default provider. License classification does not substitute
      for working output, and a passing output does not settle provenance.

## SC06

**Source debugger and stepper protocol — joint suppliers; CrispBASIC owns its
hooks, Brickwright owns the Code-tab UI. Priority: P2 onwards.**

- [ ] Build on the implemented POSIX native C99 debugger and preserve its
      physical/BASIC line selection, step/next/out, scalar inspection,
      cancellation and unchanged non-debug output.
- [ ] Agree versioned source locations, stop reasons, call/frame identity,
      exact values and capability discovery; add EM, WASM and interpreter
      adapters separately. Define arrays/structures, pause/reset and combined
      graphics/debug transport explicitly rather than infer them from run/stop.
- [ ] Exercise scoped errors, recursion, cancelled inspection, malformed
      packets, byte strings and integers above 2^53. Verify the actual editor
      stepper against shipped supplier assets and retain unsupported-platform
      refusals until their transports are qualified.

## SC07

**Exact-source/artifact qualification and supplier adoption — joint suppliers;
external corpus/Brickwright own their integration gates. Priority: P0 onwards.**

- [ ] Standardize receipts for source commit/tree, dirty-input hashes, manifest,
      toolchain/runtime/provider identities, actual output bytes, stage,
      runner/host, budgets and successful/failed/skipped scope.
- [ ] Bind each selected CI job to its immutable initial checkout and actual
      tested head/base/tree. Missing prerequisites and required skipped jobs
      remain failures; earlier or mutable PR metadata cannot qualify new code.
- [ ] Authenticate downloaded/extracted artifact bytes and execute the exact
      consumer package. Track supplier main, release, corpus pin, consumer
      pin and deployed editor as separate states, with regression preservation
      and source-draft restoration tests on each deliberate adoption.
- [ ] Refresh ACK/Cowgol reference locks only through reviewed adoption with
      unchanged anchors, capacities and previous acceptance sets. Preserve
      private corpus provenance without publishing its sources or derivatives.

## SC08

**Generated current-status documentation — joint suppliers; local owner:
CrispBASIC documentation/catalog maintainers. Priority: P1/P2.**

- [ ] Produce concise current capability tables from versioned catalogs and
      verified receipts, retaining commit/date/scope. Keep historical receipts
      immutable and link them instead of restating their results as current.
- [ ] Validate agreement between README, PLAN, ACK-INTEGRATION, architecture,
      target/platform guides and package metadata. Planned EM/64-bit routes
      must not appear as available commands or completed support.
- [ ] Keep developer plans actionable with owner, prerequisites, completion
      evidence and residuals. Use separate counts for source tests, semantic
      comparisons, artifacts and executions; overlapping suites are not added.

## Completion record for future implementations

Each implementation should record the canonical task ID, exact source and
base, affected capabilities, independent baseline/counterexample, commands,
artifact identities and actual executions, preserved limitations, and the
owning consumer's adoption status. The existing qualification and merge policy
still applies. The acceptance checkboxes remain open until their full recorded scope is qualified;
the initial EM44 pilot is an implementation checkpoint, not completion of EM03.
