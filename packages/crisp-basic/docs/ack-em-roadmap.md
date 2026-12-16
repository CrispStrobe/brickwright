# ACK EM and shared toolchain roadmap

Status: implementation in progress, 2026-12-03. The compact EM44 pilot from
#73 is preserved with the compiler repairs in #74. #77 has since merged as
`8f705a6630ce8d3eb77e12cefaecfeae9452aefa`, adding its separately qualified
compact EM22 route. The catalog at that revision had 36 targets, including 15 compact
routes. This does not add a rich EM runtime, an EM debugger, browser stages or
a 64-bit machine model, or complete the broader EM03/EM04 acceptance work.

The [IDE work plan](../PLAN.md#ide-workflows-and-hosts) tracks the remaining
host and editor work. [PR #79](https://github.com/CrispStrobe/crispbasic/pull/79) preserved the
held [#78](https://github.com/CrispStrobe/crispbasic/pull/78) source and the
main revision that merged #77. It retained the merged #74 and #76 histories and #78's
byte-preserving launch/resource stage.
That continuation added verified native IDE packages, the original entry identity,
resource lifetime, macOS code/data layout and relocated Linux editing-lifecycle
evidence. Each candidate retains its own current-source/current-main gate;
complete per-platform GUI and versioned packages remain Priority 19 delivery.
#78's 26 successful jobs qualified its historical base; after main advanced,
the trusted policy correctly withheld integration. The composition selects
both compiler and compact tiers for a fresh 27-job gate. EM22 retains #77's
target/provider contract; no additional EM or 64-bit support is inferred from
the IDE work.

The next independent compiler slice is
[PR #80](https://github.com/CrispStrobe/crispbasic/pull/80), based on the actual
#79 merge. It implements numeric structure member values with retained native
and WASM counterexamples and explicit unsupported boundaries. The
[IDE compiler roadmap](ide-compiler-roadmap.md) separates the remaining layout,
SYS/ABI, dynamic source, launch and event work. Its unchanged 74-route audit
still emits no C: SDLIDE now first refuses a continued IF at 1866:67, while
TouchIDE retains the continued ON refusal at 397:64. The compiler/compact gate
must qualify the new head; this work does not extend the compact EM contract.

The earlier desktop-roadmap intake recorded main
[`929b813348cb180917da95a5babfbf533310119c`](https://github.com/CrispStrobe/crispbasic/commit/929b813348cb180917da95a5babfbf533310119c),
the merge of [#73](https://github.com/CrispStrobe/crispbasic/pull/73), preserving
the earlier #67 implementation baseline. This documentation follow-up starts
from the held [#74](https://github.com/CrispStrobe/crispbasic/pull/74) head
`06916c43c14a6f7cad9b49851004e494b53ff34f`, tree
`fca09783f101906497b8fcba89bd6a2c485b688c`. Its `483704f` implementation and
subsequent documentation remain a candidate requiring the complete hosted
gate; this follow-up does not change or requalify that tested head.
The separately qualified external-corpus and Brickwright supplier remains
`944b88cc20b0e32944dd66f010fce2d395cec4c1`. Re-read live refs and PRs before
implementation; these recorded identities are an intake snapshot.

## Ownership and the shared task IDs

The canonical cross-repository task IDs are shared with
[ACK's roadmap](https://github.com/CrispStrobe/ack/blob/2612c9cf4bfbfa1fa141f4253556fedfd5f61237/doc/SHARED-TOOLCHAIN-ROADMAP.md)
and [Cowgol's roadmap](https://github.com/CrispStrobe/cowgol/blob/d10f5e7b98b9cf56972b0c9b218be891e17881ae/doc/ack-em-roadmap.md).
These immutable checkpoints record the coordinated delivery scope. Each
repository keeps later implementation and qualification state in its current
PLAN; a checked item in another repository does not establish support here.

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
2. **P1: complete EM03 and desktop delivery in parallel.** Close the remaining
   EM44 provider authentication and package relocation gates. Deliver the
   already implemented C99 and SDL routes on the six desktop cells below
   through SC04/SC05/SC07. Desktop C99 distribution does not wait for ACK's
   future native 64-bit backends. Run the independent SC03/SC07 anchors.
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

## EM44 and desktop delivery milestone

**Priority: P1/P2. Owners:** CrispBASIC compiler, runtime and release
maintainers own their artifacts; ACK owns its compiler stages, libraries and
EM runners; Brickwright and the external corpus own their adoption gates.
**Prerequisites:** current semantic integration, SC01 contracts, SC03 anchors,
SC05 dependency dispositions and SC07 exact-source evidence. This milestone
coordinates the existing task IDs; it adds no replacement language or backend.

### Six desktop cells and two delivery tracks

| Host cell | Existing independent C99 output | Existing full SDL bundle | Release acceptance still required |
| --- | --- | --- | --- |
| Linux x86-64 | ELF executable | Native executable pack | Versioned tool/SDK and runtime assets, fresh-install execution and declared libc/OS floor |
| Linux AArch64 | ELF executable | Native executable pack | Native ARM64 package execution and the same dependency/relocation gates |
| macOS ARM64 | Mach-O executable | `.app.zip` | Relocated apps and declared minimum macOS; credentialed signing/notarization is a separate distribution result |
| macOS x86-64 | Mach-O executable | `.app.zip` | Intel execution and distribution checks independent of ARM64 results |
| Windows x86-64 | PE `.exe` | Self-extracting `.exe` | Actual x64 tool/runtime/app execution, DLL inventory and Windows path/stream behavior |
| Windows ARM64 | PE `.exe` | Self-extracting ARM64 `.exe` | Native ARM64 execution and DLL/ABI checks; x64 emulation cannot supply this result |

The host C compiler supplies these current native applications. ACK W64-3
is a separate native-code-generation track and is not their prerequisite.
Headless `--backend native` BBCSDL remains Linux x64/ARM64/ARMv7 only;
macOS/Windows SDL packages do not establish that headless session backend.
Compiled desktop editors use SDL on Linux, macOS and Windows. The
[IDE verification record](ide-build-status.md) covers Windows drawing,
input and editor breakpoints. Combined graphics and debugger behavior
remains an SC02/SC06 qualification task.

The recorded #67 desktop executions cover its exact merged tree, and the
#73 EM44 gate covers its own exact tree.
[Dev.11](https://github.com/CrispStrobe/crispbasic/releases/tag/v0.1.0-dev.11)
publishes qualified compiled IDE previews for all six desktop cells, plus
the restricted WASM interpreter and optional CrispLib archive. The
[desktop release plan](../PLAN.md#desktop-packages-and-release) tracks
the installed C99 toolchain, credentialed signing and EM provider gates.
[Platform support](../PLATFORM-SUPPORT.md) records the supported routes.

- [ ] **SC04/SC05/SC07 — release maintainers:** publish immutable, versioned
      packages for all six cells. Separate the BASIC frontend/SDK, selected
      external C toolchain, runtime libraries, optional EM tools/runner,
      sample native apps and SDL packs in a manifest; record exactly which
      components each package contains. Include hashes, versions, notices,
      source/build inputs and supported OS/CPU/numeric profiles.
- [ ] **EM01/EM03/SC04 — ACK and CrispBASIC packagers:** qualify the hosted
      EM compiler/linker/library and full-runner package on each of the six
      cells, then run the same compact source and published `.e`/`.em` from
      that installation. Hosting these tools on a 64-bit OS is independent
      of emitting native 64-bit ACK applications. C99/SDL releases can ship
      first; mark any missing EM host package explicitly until its gate closes.
- [ ] **SC04 — package maintainers:** extract into a clean machine or isolated
      installation, relocate the directory, and compile/link/run an unchanged
      source using only declared installed dependencies. Also run distributed
      sample binaries without the source checkout or build tree. Cover spaces,
      non-ASCII paths, permissions, absent helpers, corrupt archives and wrong
      architecture; a failed upgrade preserves the previous installation.
- [ ] **SC03/SC07 — qualification owners:** execute representative numeric,
      byte-I/O, arrays/calls, caught errors and graphics fixtures for each
      advertised route. Record compiler/runtime/runner identities and tested
      source, head/base/tree, package bytes, stdout/stderr/exit and limits.
      Download and authenticate the exact release assets before acceptance.
- [ ] **SC02/SC06 — host/debug maintainers:** close Windows compiled-graphics
      transport, additional debugger hosts and array/structure inspection as
      separately advertised capabilities. Preserve current native scalar
      debugging; qualify combined graphics/debug transport and fresh state
      after cancellation rather than infer either from run/stop support.
- [ ] **SC07/SC08 — release and consumer owners:** document implemented,
      executed, distributed and adopted states independently. Refresh corpus
      and Brickwright pins only after their own package/editor tests; retain
      the prior supplier and every historical receipt unchanged.

### Runtime roles and shared EM acceptance

| Engine | Role in this programme | Admission boundary |
| --- | --- | --- |
| BBCSDL native/WASM | BBC language oracle and existing interpreter route | Its own numeric and host profiles; it does not execute EM |
| Full ACK `em_int` on a native host | Execute EM before target-backend effects; compare the same module with native ACK output | Exact EM model, runtime and host-call contract; current EM44 does not supply rich signed64 support |
| Full EM reference runner in WASM | Consume ACK's existing EM44 public-runner/Node qualification work in [#133](https://github.com/CrispStrobe/ack/pull/133) and [#135](https://github.com/CrispStrobe/ack/pull/135) | Pin the qualified supplier; CrispBASIC's complete producer chain and dedicated real-browser gates still require EM05 work |
| Compact EMVM | Separately bounded, integer-only execution/embedding option | Unsupported floating operations are rejected; admit only implemented opcodes, widths and host calls, without inferring full-runner parity |
| Existing C99 applications | Independent native/WASM application execution | Keep their semantics and distribution working while EM support develops |

EM03 closes only after the actual published `.e` is assembled/linked and its
`.em` executes across the declared corpus, including failure/resource controls,
provider identity, source mapping and package relocation. Its linux386
comparison is an existing native-backend pilot, not all-target qualification.
EM22 follows with separate address/stack/helper and capacity evidence.

EM04 first extracts owned/borrowed values, evaluation order, scope/error
cleanup and source locations into shared lowering. Exact W64-1 arithmetic or
qualified software helpers and the rich BBC runtime are prerequisites for
claiming full strings/arrays/calls/errors and binary64 semantics through EM.
Keep the original COLOUR, VAL and DATA residuals visible while closing those
semantics; a new emitter cannot redefine them away.

- [ ] **EM05 — each producer plus ACK/browser maintainers:** ship and test a
      complete browser chain: CrispBASIC frontend, ACK C bridge or qualified
      direct emitter, required optimizer/assembler/linker, runtime archives
      and a declared full or compact runner. Run from installed assets in real
      workers without undeclared host tools or network access. Preserve source
      drafts, byte I/O, cancellation and fresh state across target changes.
- [ ] **EM06 — language/runtime owners:** link modules from CrispBASIC, Cowgol
      and a selected ACK frontend under one declared EM model. Start with
      fixed-width scalars and explicit buffer lengths, then add wrappers for
      owned strings/arrays. Test both call directions, alignment, symbol/result
      conventions, nested failures and cleanup. An external `.e` link alone
      does not establish a mixed-language ABI.
- [ ] **SC06 — producer/runner/editor owners:** carry original physical/BASIC
      source positions through emission, linking and execution; qualify
      breakpoints, step/next/out, frame identity and exact values in each
      runner. EM disassembly and C line numbers cannot substitute for BASIC
      source stepping.
- [ ] **SC02/SC06 — runner owners:** specify deterministic EM instruction
      budgets and resumable run/step hooks, with exact pause/cancel/reset
      semantics and equivalent native/WASM tests. Current worker wall-clock
      termination is a host deadline, not proof of deterministic instruction
      accounting or a resumable source stepper.

### Selective follow-on platforms

Do not broaden the catalog to close this milestone. Add a follow-on only with
a concrete program/use case, a maintained provider, an SC05 disposition and
an independently executable acceptance cell. Source generation and header
recognition are not platform qualification.

| Candidate | Owner / prerequisite | Required first acceptance |
| --- | --- | --- |
| Linux RISC-V64 | CrispBASIC native/runtime owners after the six-cell release baseline; ACK owns any later native ACK backend | Named ISA/ABI and numeric profile, real ELF linking plus actual native or CPU/OS execution, runtime/stack/error checks and relocated SDK/app package |
| FreeBSD x86-64, then a separately justified ARM64 cell | CrispBASIC host/package owners; explicit libc/OS/ELF and toolchain contract | Fresh FreeBSD build/run, host calls and process cleanup, C99 semantic anchors and package dependency inspection; Linux ELF checks alone do not qualify it |
| RP2350 / Pico 2 | CrispBASIC board/runtime owners with the board consumer; pin SDK, board and selected CPU mode | Explicit flash/RAM/startup/console/GPIO contract, full firmware artifacts and real CPU or physical-board execution; qualify ARM and RISC-V modes separately |

For ACK-generated native64 output, retain the W64-3 sequence: Linux x86-64
and AArch64 first; macOS ARM64 is the first Apple ABI priority, followed by
Intel macOS qualification; Windows x64 and ARM64 have separate PE/startup/ABI
gates. Existing C99 desktop release work proceeds independently. Android/iOS
packaging and actual Safari/mobile-device behavior remain later, explicit
host/input/distribution projects rather than automatic browser support claims.

## EM03

**Compact C89 bridge — owner: CrispBASIC; prerequisites: EM01, SC01 and the
existing compact language contract. Priority: P1, followed by EM22 at P2.**

### Implementation scope

- Reuse `parseCompilerSource`, `generateCompactC` and the checked signed32
  runtime in `src/compiler/compact.mjs`. Add an explicit EM target/driver and
  neutral byte-console adapter rather than relabel a CP/M or DOS image.
- First use EM44, with its declared word/pointer/long widths and selected ACK
  C implementation. The repository corpus runs through the pinned ACK tools.
  The Linux x86-64 package verifies the driver, helpers, runtime and runner
  after relocation. Qualify each additional host and the published release
  separately. [Linux x86-64 package receipt](../validation/em44-package-20261205/em44.json)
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

- [x] On Linux x86-64, verify the packaged ACK C driver, assembler, linker
      and runtime against the installation manifest. Execute the corpus on the
      packaged interpreter and reproduce each linked image from its exported EM.
- [x] Exact stdout/stderr/exit results for the default repository corpus and
      its boundary fixtures agree with independent anchors and the
      existing host-C compact implementation. Include signed minima,
      multiplication/division boundaries, shift counts, descending loops,
      repeated DIM, invalid indices, GOSUB exhaustion, NUL/high bytes and CRLF.
- [ ] Unsupported source forms fail before publishing an output. A failed
      build, wrong provider, truncated image, unresolved symbol or incompatible
      word/pointer profile leaves the previous output intact.
- [x] The local EM44 receipt distinguishes emission, linking and execution and binds
      the actual source, toolchain, runtime libraries and runner identities.
- [x] EM22 independently replays the repository and boundary programs on the
      installed ACK tools. The capacity, stack, cross-model and failed-rebuild
      controls run against actual EM22 images. [EM22 receipt](../validation/em22-corpus-20261205/em22.json) · [Boundary tests](../tests/compiler-em22.test.mjs)
- [x] Qualify the Linux x86-64 EM22 provider with the hosted corpus and failure
      controls. Stage with `node scripts/package-ack-em22.mjs "$ACK_EM_ROOT" /absolute/staging/em22`,
      relocate the directory, then run `node scripts/package-ack-em22.mjs --verify /absolute/relocated/em22`.
      Compile with `crispbasic compile program.bas --target em22 --ack-em-package /absolute/relocated/em22 --output program.em`;
      execute the image with the package's `lib/ack/em_int`. Keep `em22-package.json`
      with the package, and retain the exact receipt from `CRISPBASIC_EM22_REPORT`.
      The verifier shares the EM44 host-tool inventory but requires the EM22
      descriptor, runtime archives and manifest model. A different model, missing
      or altered helper, or extra header must be rejected before invoking ACK.
      [Linux x86-64 replay](../validation/em22-package-20261213/README.md) · [Package failure tests](../tests/compiler-em44-package.test.mjs) · [Live corpus](../tests/compiler-em22-corpus.test.mjs).
      The manifest checks integrity, not a publisher signature; release distribution
      and further hosts remain separate.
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
| W64-3: native 64-bit outputs | Adopt ACK's qualified Linux x86-64 and AArch64 routes after startup, libc/runtime, objects and ABI are delivered. Prioritize macOS ARM64 for the Apple ABI, then qualify Intel macOS; Windows x64 and ARM64 have separate PE/startup/ABI/package gates. Existing C99 desktop binaries do not wait for these backends. Running a 32-bit compiler on a 64-bit host is not native 64-bit output. |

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
- [ ] Apply the requested policy, updated 13 December 2026: normal production
      paths may use MIT/BSD/Apache, the already accepted MPL, and LGPL
      components. Keep original compiler code BSD-3-Clause and preserve each
      dependency's actual license. GPL-only components remain explicit optional
      build/reference paths. Record and replace remaining default dependencies
      with proven alternatives before declaring the policy complete.
- [ ] For LGPL dependencies, record the exact license version, link mode,
      source/modifications and applicable notices, source delivery and
      replacement/relinking material. Qualify the selected arrangement on
      each distribution platform, including mobile packages. The
      [compiled graphical app roadmap](../COMPILED-APP-ROADMAP.md#product-and-dependency-contract)
      applies this accepted policy to new app SDK/runtime packages.
- [ ] Record the actual licences and disposition of existing components,
      including BBCSDL/PicoBB zlib and the desktop FreeType FTL notices.
      Preserve those notices without relabelling them MIT/BSD/Apache. Qualify
      Clang/LLVM-based production paths where suitable, including linked
      support/runtime libraries; external installation does not remove a
      default tool from the inventory. Keep GCC/other comparison paths
      explicit where retained for optional build or reference use.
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

The [native C99 session](debug-protocol.md#session-api-and-state) implements
cooperative pause at statement hooks, including during step-over and step-out.
Brickwright can consume the returned physical line, BASIC line and call depth.
At a stop its native controller can read an ordinary array's inclusive bounds
by name, fetch one cell by literal subscripts or request a bounded page with
an explicit continuation cursor. It can also read one direct scalar structure
field by name, including members of a local binding or procedure parameter.
The session and CLI tests
exercise exact values and dynamic binding changes in both native numeric profiles.
The [compiled workers](debug-protocol.md#compiled-wasi-debugger) support
statement steps, breakpoints, scalar inspection, cancellation and restart.
Brickwright’s Electron panel also reads arrays and steps between BASIC and
6502 on both targets. Other editor profiles, EM and interpreter transports
need separate qualification.

- [ ] Build on the implemented POSIX native C99 debugger and preserve its
      physical/BASIC line selection, step/next/out, scalar inspection,
      cancellation and unchanged non-debug output.
- [ ] Agree versioned source locations, stop reasons, call/frame identity,
      exact values and capability discovery. Qualify the EM and interpreter adapters separately. Define arrays/structures, pause/reset and combined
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
