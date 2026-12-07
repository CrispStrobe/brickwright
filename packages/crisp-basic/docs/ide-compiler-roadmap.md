# Independent IDE compiler roadmap

This is the implementation sequence for independent whole-IDE compilation under
[the IDE work plan](../PLAN.md#ide-workflows-and-hosts).
The P20 identifiers below refer to compiler tasks for the two IDEs. They do not
replace shared SC/EM/W64 tasks or add commitments to another repository.

The [IDE build guide](ide-build-status.md) covers interpreter-backed packaging;
this document scopes independent BASIC-to-C compilation of the original IDE.

## Starting point and acceptance rules

The [source lock](../ide/upstream.lock.json) pins unchanged SDLIDE and TouchIDE
at BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. The
[audit script](../scripts/audit-ide.mjs) verifies hashes and decodes outside the
independent compiler before attempting each catalog route.

The historical 36-target catalog plus native binary64 produced 74 refusals
and zero C for two IDEs. Each later audit belongs to its exact source inputs.

Every milestone below must preserve these rules:

- Keep `src/compiler/` and `src/source.mjs` original BSD-3-Clause code.
  Interpreter execution and permitted sources may specify behavior; do not
  import its tokenizer, parser, evaluator or detokenizer into the compiler.
- Preserve original IDE files and hashes. Reduced examples are independent
  anchors; deleting unsupported IDE code does not qualify the original IDE.
- Match observable values, byte output, side effects, ownership, errors and
  source locations. Unsupported forms and targets must fail explicitly.
- Keep numeric profiles, pointer models and host ABIs distinct. Binary64
  numbers are not an exact arbitrary signed-64-bit or pointer contract.
- Retain compact profiles' language and resource limits. A desktop IDE is
  not an acceptance requirement for MCU/retro compact targets.
- Re-run the unchanged-source audit after each compiler slice. C emission,
  native linking, GUI execution and release delivery remain separate results.

Use the existing test families, exact-source receipts and trusted integration policy.
The [compiler working rules](../PLAN.md#working-rules) and [.github workflow contract](../.github/README.md) remain authoritative.

## Why the first diagnostics are late in the files

The historical SDLIDE refusal was `%` in `DIM pal{0%(15)}` at 4882:52;
TouchIDE refused its continued ON CLOSE at 397:64. The
[candidate audit](../validation/ide-compiler-layout-20261203/ide-audit-candidate.json)
records the numeric-member checkpoint's 74 refusals and zero C: SDLIDE then
reaches continued IF at 1866:67; TouchIDE retains 397:64. The
[block-IF continuation](../validation/ide-block-if-20261203/README.md) again
verifies both original source hashes and all 74 routes in memory. It still
emits zero C, but SDLIDE advances to inline continued IF at 1880:67; TouchIDE
remains at 397:64. Whole-file lexical/continuation checks precede
statement parsing, so removing a refusal can expose an earlier source position.
The [inline-condition continuation](../validation/ide-inline-if-20261204/README.md)
admits the condition at 1880:67 and retains all 74 explicit refusals with zero
emitted C. SDLIDE next reaches chained inline IFs at 4270:67, ending with
ENDPROC on the final continued record; TouchIDE's first diagnostic is unchanged.
The [guard-chain audit](../validation/ide-chained-if-20261204/ide-audit.json)
now reaches statement parsing at SDLIDE 14:1, `*ESC OFF`. All 37 routes per IDE
still refuse. TouchIDE continues to stop at its physical 397:64 join.
The [Escape-state slice](../validation/ide-escape-20261204/README.md) compiles
`*ESC ON/OFF`, `*SYS n`, `*KEY n text` and `@flags%` reads as graphics
operations 17–20 (revision 3); Escape under `ON ERROR` is error 17 (revision 4). SDLIDE's first refusal moves to
`HIMEM = PAGE + &1000000` at 17:1 on all 37 routes; TouchIDE is unchanged.
The [HIMEM slice](../validation/ide-himem-20261204/README.md) admits `PAGE`
and `HIMEM` through hosted memory profile 1 on the native `native-bbcsdl`
route only. That route's SDLIDE refusal moves to the Windows-branch
`SYS "SetWindowText"` at 41:1; the other 36 routes refuse 17:1 with
`unsupported-memory-profile` and their own reason. TouchIDE is unchanged.

Later slices (SYS and host providers, libraries, CHAIN/RUN, events,
`*LOWERCASE`) brought both IDEs to whole-file C emission on the native
`native-bbcsdl` route: **2 emitted, 72 refused**. SDLIDE's other 36 routes
refuse PAGE/HIMEM at 17:1; TouchIDE's refuse `SYS` at 9:4. The
[end-to-end record](../validation/ide-e2e-20261204/README.md) links both and
drives them on macOS arm64 against the pinned renderer. It also adds the native
`*DIR` port TouchIDE needs, the `@lib$+"../bbcsdl"` child path SDLIDE's Run
uses, and shorter renderer round trips: compiled SDLIDE's `*TIMER 100` handler
had been nesting without end.

Locked SDLIDE already uses `*ESC OFF` at physical 14, `*SYS 4` at 15, and
`HIMEM = PAGE + &1000000` at 17; native `SYS` calls occur from line 41.
TouchIDE uses `*ESC OFF` at line 6 and both a `SYS(...)` query and a `SYS`
call at line 9. Both depend on system variables and external libraries.

Report the removed boundary without inferring support for the remaining program.

## P20-C1 — Digit-leading structure member value semantics

**Status: implemented in [PR #80](https://github.com/CrispStrobe/crispbasic/pull/80);
qualification in progress.**

The name `0%` in `DIM pal{0%(15)}` is an addressable member: the reference
accepts expressions such as `pal.0%(5)`. It must not be treated as anonymous
padding or discarded because its name begins with a digit.

Member spellings remain exact (`0%` differs from `00%`; `1E2` from `1e2`).
Arrays, nested members, strings, prototypes, parameters and dimensioned scopes
compose with existing structure values. Numeric reference paths must remain
adjacent; typed intermediate members in all nested reference chains refuse.
Outer declarations require unsuffixed adjacent `name{` and adjacent `{(`.
Numeric DATA structure expressions
refuse whenever a numeric READ exists; quote literal DATA in mixed programs.
String-only literal DATA retains its supported behavior. Active undimensioned
LOCAL use has an explicit runtime unsupported diagnostic, except direct
prototype use retains Bad DIM (10); ordinary missing/PRIVATE/restored-null
lookup gives No such variable (26). The `@` boundary remains; binary64 `%%`
is admitted on the native and WASM routes (W8) and refused only on boards. See [the precise contract](../COMPILER.md#digit-leading-structure-members-and-lookup-boundaries).

Acceptance:

- Declaration, indexed access, assignment, copying, parameters and existing
  ownership match the reference for admitted member forms.
- Independent anchors cover nested structures, relevant member types,
  dimensions, repeated declarations, errors and scope restoration.
- Native/binary64 reference comparisons, C99 target emission/refusals,
  sanitizer checks and selected actual-WASM execution cover the new forms.
- Existing compact structure refusals remain explicit on every compact route.

This milestone concerns member values and identity. It does not expose a
contiguous BBC-compatible layout, turn a structure into a native pointer,
or permit the IDE's `SYS "SDL_memcpy"` palette operation.

## P20-C2 — Hosted memory, layouts and system variables

**Status: open; hosted memory profile 1 covers `PAGE` and `HIMEM`.**

Profile 1 applies only to the native target with `native-bbcsdl` numbers
(exact signed 64-bit integers). A program using `PAGE` or `HIMEM` reserves an
inaccessible address range laid out like the pinned SDL interpreter's user
memory: `PAGE` = base + `&31C00`, initial `HIMEM` = `PAGE + &2000000`, range
`&100000000` bytes on 64-bit hosts (`&10000000` on 32-bit), halved while the
reservation fails. `HIMEM = n` follows `bbexec.c` THIMEML and `oshwm`
exactly: truncate, align down to 4, narrow to a pointer; fatal error 0
`No room` below `END + 512`, above the range, or with low 32 bits zero
(oshwm's `heapptr` result); keep HIMEM as a 32-bit offset. Values are real
native addresses, and no host allocation can fall between `PAGE` and
`HIMEM`, so the comparison at SDLIDE 4702 classifies host pointers correctly.
Compiled storage is not in the range: `END` is `PAGE`, and a lowered `HIMEM`
neither limits `DIM` (the reference's `DIM space`) nor fails requests that would cut into the
interpreter's own program. These two differences are declared, recorded
against the reference and tested. WASM, boards, compact targets and native
binary64 refuse with exact reasons. `PAGE =`, `LOMEM`, `TOP`, `END` as a
value, indirection and memory `DIM` stay refused. The evidence is in
[validation/ide-himem-20261204](../validation/ide-himem-20261204/README.md).

Specify an explicit hosted memory profile before admitting
raw structure or interpreter-memory operations. Do not silently reinterpret
existing ordinary structure implementation objects as native memory.

Define scalar widths, floating representations, byte order, alignment,
structure/array layout, string descriptors, address lifetime, address-of and
indirection. Distinguish logical BASIC addresses from native pointers and
specify the required conversions.

The IDE uses system values including `@platform%`, `@lib$`, `@dir$`, `@hwnd%`,
`@memhdc%`, `@vdu{}` and members of `@char`. Provide each through a documented
host contract or retain explicit refusal. `@platform%`, `@lib$`, `@dir$`,
`@usr$`, `@tmp$` and `@cmd$` now read through the W1a host contract
(per target; see the graphics ABI document, revision 5, operation 41).
`@fn%()` is refused. `HIMEM` and `PAGE` now have
profile 1; `LOMEM`, `TOP` and `END` still need their own compiled behavior.
Placing DIMmed blocks inside the reserved range is the next step that line
4702 needs, together with `PROC_setptr`, `SYS` and structure addresses.

**Raw memory (W3, 2026-12-04).** Under profile 1 the reservation is now
readable and writable, and indirection (`?` `!` `|` `]` `$` `$$`, unary,
infix, stored and LOCAL), `^var`, `^a(i)`, `PTR(a$)`, `PTR(a())`, `DIM v n`
and `DIM v LOCAL n` compile with the reference's byte layouts, errors and
`allocs()` placement. DIM blocks live in the range from `LOMEM = PAGE + 3`,
so a lowered `HIMEM` now limits them (`DIM space`, THIMEML's lower bound).
Compiled variables stay the source of truth; an address gives them a
coherent image in the heap. The interpreter's own memory (program image,
accumulator contents, `stavar` fields other than vpage/lomem/pfree/himem/
liston) is refused at run time. Structures stay non-raw: `^s{}`, `PTR(s{})`,
`PTR(d{}) =`, `DIM(s{})` and `PTR(a()) =` remain refused. The contract, the
native-call API for SYS and the receipts are in
[validation/ide-memory-20261204](../validation/ide-memory-20261204/README.md).

**VDU structures, renderer memory and struct views (W1b, 2026-12-04).**
`@vdu%`, `@vdu{}`, `@char{}` and `@size{}` (members, assignment, LOCAL,
struct copy, `DIM()`, `^member`) compile on the native SDL route at the
pinned 64-bit vduvar layout. Their bytes, the palette and `SDL_malloc`
blocks are renderer memory, reached through graphics ABI revision 5,
operations 50–53, inside regions the renderer reported or allocated. Whole
structures passed to `SYS` are staged through a renderer block. A structure
used as a value, `PTR(s{})`, `PTR(s{}) =`, `DIM(s{})` and `RETURN s{}`
compile: a structure with a data address is a *view* of those bytes (BASIC's
heap or renderer memory), so dlglib's overlapping formats and SDLIDE's
compare lists behave as in the reference. `^s{}` and `PTR(a()) =` stay
refused. Evidence:
[validation/ide-vdu-20261204](../validation/ide-vdu-20261204/README.md).

**Array aliasing (2026-12-04).** On profile 1, `PTR(a()) =` re-points an
array name (0 undimensioned, 1 the LOCAL marker, another array's descriptor
shares that array's storage, a descriptor elsewhere in the heap is adopted
as a coherent image), `PTR(a())` reads the same pointer, `^a()` is the
name's pointer slot (reads follow the array, writes re-point it, stringlib's
`!^a$() = 0` included), and a whole array given to a `RETURN` scalar
parameter carries its pointer and copies a changed one back. dlglib 488–573
and 1161–1162, SDLIDE's `PROC_setlistboxarray` calls and stringlib 104/127
compile. Evidence:
[validation/ide-arrays-20261204](../validation/ide-arrays-20261204/README.md).

Acceptance:

- Independent fixtures verify byte images and offsets on each admitted data
  model, including signedness and pointer-width boundaries.
- Aliasing, copying, native writes, scope exit and allocation failures preserve
  specified values and ownership without relying on C undefined behavior.
- Missing values, unsupported layouts and invalid conversions retain exact
  diagnostics; ordinary value-only structures continue to work.
- Palette and descriptor buffers have byte-level anchors before native calls.

## P20-C3 — Native ABI, SYS and host providers

**Status: open; native SDL provider started.** Graphics ABI revision 5,
operation 22 executes `SYS` in the native SDL renderer process with a closed
provider table covering every name in the two IDE bodies (see the
[graphics ABI](compiled-graphics-abi.md) and
[validation](../validation/ide-sys-20261204/README.md)). Integer, string
and renderer-handle arguments are admitted; pointers into the compiled
program, callbacks and renderer-memory reads are not. SDLIDE now stops at
`@lib$` (52:17) and TouchIDE at `@platform%` (10:18), both W1a.

Build native calls on the qualified memory contract. Define
argument/result types, calling conventions, integer/pointer conversions,
strings, out-parameters, callback lifetime and native error behavior per host.

The original IDE contains Windows and SDL call paths. A supported host must
resolve its actual selected path without changing the source. Unused platform
branches must not accidentally invoke foreign providers.

Start with a bounded provider inventory from the locked sources. Dynamic
symbol lookup, `SYS(...)` availability queries, unnamed addresses and callbacks
are separate capabilities; a fixed function table is not general FFI support.

Acceptance:

- Independent C providers verify argument order, exact values, out-parameters,
  returns, missing functions and failure propagation.
- Required SDL/OS calls execute against qualified providers on every admitted
  ABI; dependency identities, notices and loading rules are recorded.
- Preserve the production-license policy and explicit optional-tool limits.
- Browser imports and native libraries retain separate implementations and
  evidence. Native success does not establish a browser SYS provider.

## P20-C4 — Libraries and dynamic source services

**Status: open; static linkage done.** W2 (validation/ide-libs-20261204)
links `INSTALL @lib$ + "lit"` and `INSTALL "lit"` statically, against the six
hash-locked BBCSDL libraries (ide/libraries.lock.json). Compiled INSTALL
follows the reference: a path string loads once; the program's DEF wins, then
the last library; error 29 is raised before INSTALL; a HIMEM raise discards
the libraries; errors in library code have ERL 0 and the module name in
REPORT$. Computed paths are refused. EVAL stays refused: all 8 uses need
run-time parsing. No call into the six libraries is still undefined. SDLIDE
native: 320 → 31 own + 116 linked diagnostics. TouchIDE: 39 → 20 + 13.
TouchIDE's first refusal has moved past its INSTALL to 37:24. Still open:
- indirect `FN(ptr)`/`PROC(ptr)` with `^FN`/`^PROC` (42 of the 74 linked
  dlglib diagnostics);
- callbacks passed to RETURN parameters;
- script's SYS calls;
- sortlib's `@fn%`, assembler and DATA.
Inventory actual INSTALL, library, callable-definition and
dynamic-expression requirements in each IDE and its dependency closure.
The [development resource manifest](../ide/resources.lock.json) is useful input;
packaged files do not establish independently compiled library semantics.

Implement deterministic static linkage where it preserves original behavior.
Keep dynamic loading/replacement, name resolution, scope, errors and lifetime
as explicit additional contracts. EVAL or other required dynamic source
services need original, independently qualified implementations. Executing the
IDE body through an interpreter fallback does not qualify its compilation.

Acceptance:

- Missing/duplicate definitions, load order, repeated loads and failed loads
  have independent anchors and preserve the specified prior state.
- Every admitted dependency has immutable source identity and a compiled or
  explicitly declared native-provider implementation.
- Optional add-ins remain excluded until their loading/ABI behavior qualifies;
  their presence as files is insufficient.

## P20-C5 — Program launch, files and resource lifetime

**Status: open.** W5 (validation/ide-oscmd-20261204) compiles star
commands and `OSCLI`, literal or computed, through one run-time dispatcher
over the reference command table. Host commands run in the SDL host
(operation 40). Filesystem commands run natively, through the `bbccli.c`
port, or in the WASM host. `*HEX 64`, `*FLOAT` other than 40,
`*LOWERCASE ON`, RUN/CHAIN and the process family are refused precisely.
`GET$#` BY/TO follows the reference read loop. RUN and CHAIN stay open below.
Specify RUN, CHAIN, OS commands and child-program behavior:
arguments, working directory, byte paths, environment, status, cancellation
and resource ownership. An explicitly declared external runtime may execute
the user's edited BASIC program when that is the supported original workflow;
it must not replace independent compilation of the IDE itself.

The SDLIDE Escape-key control at 14:1 now compiles (operation 17). With a
handler active, Escape is reported as trappable error 17 (revision 4,
operation 21; see the graphics ABI document), observed at the next graphics
request. `@flags%` now reads the host word, which the dialog's save
and conditional restore (4881–4942) need; those lines have other
constructs that are not yet checked. The message box saves that
value at 4881, disables Escape after a colon at 4885, and conditionally
restores it at 4942. Exercise both previous states, a real Escape input,
and a skipped restoration branch. TouchIDE also brackets interactive menu
and edit calls with `*ESC ON/OFF` (165–167 and 227–229). Qualify each host
that supplies the operation. The following SDLIDE commands `*SYS 4` and
`*KEY 2 #` have distinct contracts; its heap setup at line 17 is P20-C2
profile 1.

Acceptance:

- Exact open/save/reopen bytes, spaces/non-ASCII paths, child success/failure,
  repeated launch and relocated resources are exercised.
- Parent exit/cancellation cannot prematurely remove resources still owned
  by a child. Errors preserve the editor's specified recovery behavior.
- Retain launch-limit counterexamples, including the pinned Linux runtime's
  259-byte RUN command-copy limit and `/dev`-path behavior.
- Browser virtual files and process substitutes have an explicit contract;
  they cannot inherit native process assumptions without qualification.

## P20-C6 — Physical-record control and event handlers

**Status** — Block and simple inline conditions, the two-record guarded
ENDPROC, ELSE-tail joins and WHEN-list joins have bounded implementations.
Event handlers (`ON CLOSE/TIME/MOVE/MOUSE/SYS`, `LOCAL`, `OFF`), `@msg%`,
`@wparam%`, `@lparam%` and `RESTORE LOCAL` inside handlers compile for
graphics targets over ABI revision 5 (ops 23 and 24); see the
[events record](../validation/ide-events-20261204/README.md). Handlers with
control flow the allow-list does not cover, and RESTORE LOCAL not followed by
ERROR, still refuse by name.

For continued block-IF conditions, IF must begin the logical record and
THEN must end its final physical record exactly. Independent fixtures cover nested
skipping, call argument order, array-reference FNsearch and RETURN copyback,
numeric structure members and error cursor identity. Integer forms retain
compact C89 support; unsupported compact forms still refuse.

A discovered jump-entry defect has a separate guard: static targets inside
the header's later records refuse, and computed entry terminates with a
source-line unsupported-jump diagnostic. The first header record stays a valid
entry. Marker-only records are included. This is an explicit unsupported
boundary, not an implementation of the reference's partial-record entry.

The saved #81 source and its jump guard now pass fresh execution: 132 core
checks and 42 comparisons against each pinned interpreter, with zero failures.
The [recovery record](../validation/ide-block-if-20261204/README.md) retains
hosted Windows compact CRCRLF failures, the binary-stream repair and the
Intel macOS timeout. The original outage remains documented in the
[historical continuation record](../validation/ide-block-if-20261203/README.md).
The repaired and later compositions require their own full hosted gate.

The [inline slice](../validation/ide-inline-if-20261204/README.md) admits
SDLIDE's condition at 1880:67 with `FindFlags% AND= &30000` on the final record.
IF begins the logical record, the condition consumes every join, and the
nonempty simple body plus optional THEN/ELSE stays on the final physical
record. Both reference interpreters establish side effects, array/RETURN
behavior, skipped nested conditions and source errors. Static and computed
partial-header jumps have explicit guards equivalent to the block boundary.
The generated-WASM/browser matrix retains all earlier fixtures and adds three
inline anchors: 56 applications with error trapping, 40 without.

The corrected inline checkpoint `8ac3d253` passes all 1,653 native-reference
and 1,542 WASM-reference tests, 410 focused checks and the executing
97-program corpus audit. All 56 actual generated-WASM applications pass
direct/worker and Chromium/Firefox/WebKit replay with unchanged artifacts.
Static review preserves 1,776 ordinary/block baseline outcomes and validates
all 2,331 new fixture/target attempts. The earlier full compiler run retains
one host LeakSanitizer/ptrace failure also reproduced on unchanged `d719fac`;
its original log and the completed checks remain separate evidence. The
complete current-head/current-main hosted integration gate is still required.

The [guard-chain implementation](../COMPILER.md#continued-guard-chains-ending-in-endproc)
covers SDLIDE's four predicates before the join and three after it. The first
false result skips all remaining guards on both records. Seven true results
return from the procedure. Qualification covers all six split positions,
error cursors, LOCAL restoration, RETURN copyback and partial-record jumps.
A pending procedure-local GOSUB exposed incorrect routine exits. Wrong-frame
ENDPROC and FN results now preserve their errors, scope and retained values.
Native-targeted RETURN inside a PROC/FN, or under nested top-level GOSUBs,
remains open because the native x64 and WASM interpreters diverge after a
successful transfer. See the [profile comparison](../validation/ide-chained-if-20261204/targeted-return-summary.json).
Other continued control statements retain their separate physical-record rules.

The [record-join slice](../validation/ide-onclose-20261204/README.md) admits
TouchIDE's continued `ON CLOSE LOCAL` (397–398) and `ON ERROR LOCAL`
(426–428) handlers as ELSE-tail joins, and its continued `WHEN` at 646–647.
In the pinned interpreter, ON's registration skips to the record's CR. The
statement loop then skips every record that begins with the paired
backslash. An IF scans only its own record for ELSE, which in this form always
holds one. Fixtures compare both pinned interpreters with compiled C. The
same work found that a matched WHEN list must still evaluate its remaining
items. `ON CLOSE/TIME/MOVE/MOUSE/SYS` now refuse with
`unsupported-event-handler` at the event keyword. A `SYS ... TO` join
(2404–2405) only reports SYS by name. TouchIDE's whole-file scan now
completes, and all 37 routes stop at the OS call `SYS(...)` at 9:4.

Implement ON CLOSE/TIME/MOVE/MOUSE/SYS against a declared event-provider
contract, including LOCAL save/restore, OFF, event values, safe-point delivery,
interrupt return and error handling. The reference model this must reproduce
(bbexec.c, bbcmos.c, bbcsdl.c at the pinned commit):

- Registration stores the handler's text address, after an optional LOCAL,
  in `clotrp`/`timtrp`/`siztrp`/`systrp`/`moutrp` and skips the rest of the
  logical line. `LOCAL` requires a PROC/FN frame and saves the previous
  address for restoration at its exit. `OFF` clears it.
- The SDL thread queues `(handler, @msg%, @wparam%, @lparam%)` in a
  32-entry ring (`putevt`) and sets ALERT. `SDL_QUIT` and
  `SDL_WINDOWEVENT_CLOSE` queue `WM_CLOSE` (16) only while `clotrp` is set;
  otherwise the program ends. Mouse/touch/SYS routing depends on the `*SYS`
  bits (operation 18).
- At the top of the statement loop (not after `:`, nor after IF-false's ELSE
  jump) `xtrap` dequeues one event. It pushes the resume pointer as a GOSUB
  frame and jumps to the handler, so `RETURN` resumes the interrupted
  statement sequence. Handlers run in whatever dynamic scope is current.
  QUIT ends the program from inside the handler.
- A compiled design needs a host-to-program event channel, not a request:
  operation 21 (revision 4) would register or clear a trap kind so the host stops
  closing the window itself. Pending events would be read through a shared,
  non-blocking queue polled at generated statement boundaries and inside
  operations 3, 4 and 6 (INKEY/GET/WAIT). The handler compiles as a subroutine
  of the dynamic-scope runtime. Targets that cannot provide the queue must keep
  the refusal. In the browser, Emscripten's SDL2 2.28.4 port turns
  `beforeunload` into `SDL_APP_TERMINATING`, never `SDL_QUIT`. A page therefore
  has no faithful close event: a browser case could only push `SDL_QUIT`
  itself, through a test hook in both the reference and compiled hosts.
  Native SDL hosts receive `SDL_QUIT` and `SDL_WINDOWEVENT_CLOSE` from the
  window system, so close delivery should be qualified there.

Acceptance:

- Anchors cover registration without execution, local restoration, nested and
  repeated events, handler RETURN/QUIT/errors, and exact continued locations.
- Event delivery works during the relevant WAIT, GET and INKEY operations.
- Real GUI close/cancel and timer/mouse interactions execute per provider.
  Registration-only programs cannot qualify event delivery.
- Missing providers and unsupported control forms still refuse; accepted
  handlers cannot silently become no-ops.

## P20-C7 — Unchanged whole-IDE qualification

**Status: open; first macOS arm64 evidence.** Both locked IDEs compile, link
with zero warnings and run on macOS arm64 (native `native-bbcsdl`, pinned
renderer with the opt-in reference fonts). The recorded runs cover start-up,
drawing, opening a file, editing in TouchIDE, CHAIN (TouchIDE) and `*RUN`
(SDLIDE) of a program, and quitting, compared with the interpreter; see the
[end-to-end record](../validation/ide-e2e-20261204/README.md).

At that first macOS checkpoint the following limits were recorded. Later Linux and macOS
results are in the [IDE history](../HISTORY.md#ide-compilation-and-packaging).
The open items are scoped as tasks in [PLAN.md](../PLAN.md#ide-workflows-and-hosts).

- Event timing differs when a handler makes many renderer round trips per
  timer tick (milliseconds each compiled, microseconds in the interpreter).
  Handlers can then nest where the reference's would not. A reply-carried
  "event pending" flag would remove the per-statement poll.
- Start-up is about 18 s for SDLIDE.
- The renderer layout lacks `examples/keywords.txt`. *Since resolved:* the
  file is locked in `ide/resources.lock.json` and `src/bundle-sdl.mjs` stages
  it beside `lib/` in both the interpreter app and the compiled renderer.
- Mouse and touch input, the debugger, saving, add-ins and every other platform
  are unqualified.

The other 72 attempts in that audit produced explicit refusals.

The goal remains: audit, compile, link and execute each exact locked source
with its complete declared library/provider closure after those contracts
compose. Qualify Linux x86-64/AArch64, macOS x86-64/ARM64 and Windows
x86-64/ARM64 individually as implemented. ARMv7, browser and mobile execution
require separate evidence; no host inherits another's result.

Exercise open/edit/exact-save/reopen/run/return/quit, recovery from child/file
errors, menus, debugger, admitted add-ins, multiple invocations and relocation.
Retain source/head/base/tree identities, dependency/artifact hashes, real
outputs, failures and explicit exclusions.

Durable packages, installation, signing/notarization and consumer adoption
remain under [Priority 19 and the shared roadmap](ack-em-roadmap.md). This work
does not advance an ACK/EM backend, change a supplier pin, publish a release
or qualify Brickwright's editor by implication.
