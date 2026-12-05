# CrispBASIC Open Work Plan

This document specifies the remaining compiler, runtime, target-qualification,
packaging, and consumer-integration work items for CrispBASIC. Each item is
self-contained so an agent or contributor can pick it up directly from a clean
checkout of this repository without prior session context.

## Compiler, board and CrispLib integration — 2026-12-05

[PR #94](https://github.com/CrispStrobe/crispbasic/pull/94) brings the compiled IDE/runtime (#89), Spectrum and micro:bit V2 (#90), and opt-in CrispLib CRC, search and sort reporters (#92/#93/#95) together on the KIM-1 main revision `6801263`. It also incorporates the subsequent #84 head `6147458`. The target fixture independently enumerates the 38 compiler targets, including 17 compact targets. An IDE audit also tries native binary64, giving 39 routes per editor.

- [x] Preserve the linked BASIC parser's discovery and final passes, including library-local diagnostics. The CLI and JavaScript API accept all three CrispLib bindings together. The [provider replay](validation/crisplib-consumer-20261205/README.md) covers strict C89/C99, WASI, EM22, EM44, Linux i386, CP/M and the interpreter bindings. Both rich profiles retain the correct error line and allocation count through repeated argument failures.
- [x] Rebuild both optimized editors on Linux x64 and check every saved byte. Each saved the expected 233-byte program and reproduced the reference child bitmap. TouchIDE also created the expected 107-byte starter. A deliberately corrupted final byte reproduces the old verifier's false positive. The [combined replay](validation/ide-runtime-qualification-20261205/linux-combined-replay.json) and [failure control](validation/ide-runtime-qualification-20261205/linux-editor-exact-save.json) record the source and executable identities.
- [x] Exercise a standalone Spectrum ROM on the pinned Z80/ULA simulator. Two boots with different initial screen bytes produced the same expected 6,144 bitmap bytes and 768 attributes after wrapping and scrolling. The [compact CI job](.github/workflows/compact-targets.yml) runs the [regression](tests/compiler-spectrum.test.mjs) alongside the existing KIM-1 monitor test.
- [x] Link the numeric and RETURN fixtures as micro:bit V2 ARM firmware and check the floating-point print symbol and the flash/RAM budgets. The [board record](validation/board-integration-20261205/README.md) includes both image hashes and size reports. Real-board execution is a separate qualification.
- [ ] Complete the hosted compiler, compact and SDK checks against the current PR head and current main before integration. The [integration record](validation/compiler-integration-20261205/README.md) covers 260 default-compiler comparisons and all 109 local corpus programs, including 154 exact output comparisons. Consumer pin changes and versioned SDK publication have their own qualification gates.

## Compiled IDE and runtime integration — 2026-12-05

[PR #89](https://github.com/CrispStrobe/crispbasic/pull/89) preserves the compiled IDE, [Priority 14](https://github.com/CrispStrobe/crispbasic/pull/87), ARMv7 and [numeric DATA](https://github.com/CrispStrobe/crispbasic/pull/91) histories. On Linux x64 both unchanged IDEs emit C and link. The Linux x64 editor builds both edit, save, run their child and reproduce the reference bitmap. TouchIDE also creates the exact 107-byte starter file. Its build receipt records the bounded two-key sort used for the verified directory call at record 327. The [qualification record](validation/ide-runtime-qualification-20261205/README.md) distinguishes those executions from the hosted current-head gates. The integration includes the merged KIM-1 target from main. The unchanged-editor audit now covers 38 routes per editor. Spectrum and the micro:bit V2 fixes continue in #90.

## Priority 14 continuation — 2026-12-05

The starting revision is `80d53fa` (main after #79 and #85). The IDE work
continues beyond #84 on `ci/ide-qualification-20261204` (`500691d`). Its
compiled SDLIDE and TouchIDE results supersede the older IDE refusal counts
below for that branch. During qualification #86 merged the Calliope mini
simulator source target into main (`607e95d`), incorporated here in
`0d14537`. The IDE branch advanced separately to `b0529a4`.

[PR #87](https://github.com/CrispStrobe/crispbasic/pull/87) addresses two
independent cases from the [preserved Priority 14 inputs](https://github.com/CrispStrobe/crispbasic/tree/86822e0d2be32dda74daab8378a2682adf82d3da/validation/consuming-value-followthrough-20261203/residuals).

- `COLOUR STRING$(128,"x")` previously retained 2 and 26 live allocations
  after one and 25 caught errors. Generated code now releases the rejected
  argument, leaving 1 and 1 in both numeric profiles with no pending records.
  Native and Wasm interpreter comparisons cover valid control bytes, argument
  order, retained string aliases, and error 6 at the original BASIC line.
- The unchanged 6,000-digit `VAL` program completes its loop on Linux x64.
  The Wasm interpreter catches error 20 (`Number too big`) before continuing.
  Both generated C profiles now reproduce their own reference output.
  Boundary tests cover finite results, printable infinity, and caught errors
  at the numbered evaluation line. The [numeric profiles](COMPILER.md#numeric-profiles)
  document the decimal limits and the x64 extended unary-minus restriction.
  Independent executions also cover native ARM integer conversions in
  QEMU Cortex-A53 and Cortex-A7 guests (41 transcript rows per target).

AVR qualification caught a Nano flash regression. With the new numeric
runtime, `examples/compiler/arrays.bas` grew from 28,196 to 31,024 bytes,
past the 30,720-byte limit. AVR linker relaxation brings it to 30,306
bytes with 906 bytes of static SRAM. The canonical Uno RETURN fixture
also exceeded physical flash on the intake revision. Omitting the general
power routine for AVR programs that never use exponentiation brings that
image to 28,232 flash bytes on the primary Priority 14 branch. The combined
IDE and Priority 14 build uses 28,250 flash bytes for the same Uno program.
Both use 1,036 bytes of static SRAM and retain binary64 precision. All ten
Uno firmware fixtures passed the pinned simulator on two cold boots each
on both branches, including UART and GPIO checks.
The [AVR qualification record](validation/priority14-runtime-20261205/avr-qualification.json)
contains the toolchain IDs, size and hash of each linked image, and reproduction commands.

At implementation checkpoint `50942c8`, the [standalone Wasm record](validation/priority14-runtime-20261205/wasm-qualification.json)
identifies all 42 applications by their manifest. It records 168 direct and
worker executions in Node, 24 independent Node-WASI comparisons, and 44
passing checks in each of Chromium, Firefox and WebKit. The repository
corpus audit passed all 97 programs with 154 exact output comparisons.

**Hexadecimal literals wider than eight digits.** Both native ARM
references print `0` for `PRINT ;&100000000` and `-1` for
`PRINT ;&7FFFFFFFFFFFFFFF`. The intake revision differed on both.
The IDE compiler applies the default low-32-bit rule. All eight saved
cases on the combined tree matched the pinned ARM64 and ARMv7 references.
The [hexadecimal and binary literal tests](tests/compiler-hex-literal.test.mjs)
also cover longer inputs and signed results. Bringing the implementation
onto main remains open. Keep the independent decimal endpoint checks and
the compact targets' existing refusals.

## Current Status — 2026-12-04

### Chained IF and early ENDPROC in SDLIDE

The independent compiler accepts the seven-guard procedure return at physical
4270–4271. A false guard on either record skips all remaining guards and
continues in the procedure. The all-true path returns to the caller. Reference
and generated-C runs cover all 128 truth combinations at each possible split
in this seven-guard example. A GOSUB that reaches ENDPROC in its own procedure
exposed an earlier return-frame defect. The repair preserves BASIC error 13
for ENDPROC, error 7 for a completed FN result, handler depth and eligible
RETURN copyback. Failed returns release active CASE selectors. Targeted RETURN
has a profile-specific boundary where native x64 and WASM reference frames
diverge. Compact targets retain their user-PROC refusal.

The unchanged-source audit now reaches the OS command `*ESC OFF` at SDLIDE
14:1. TouchIDE still reaches continued `ON CLOSE` at 397:64. Across 37 routes
per original, all 74 attempts refuse independent C emission.
[Language contract](COMPILER.md#continued-guard-chains-ending-in-endproc) ·
[Execution and audit](validation/ide-chained-if-20261204/README.md).

The guarded-return [candidate PR](https://github.com/CrispStrobe/crispbasic/pull/83)
has local execution evidence at `e2d54046`. All 1,693 native-reference and
1,582 WASM-reference checks passed. The 97-program corpus produced zero
failures. Chromium, Firefox and WebKit each passed both the 64-application
trapping matrix and the 44-application standard matrix. The full compiler
suite has 2,807 passes, 39 skips and the debugger LeakSanitizer host failure
also reproduced on the #82 repair tree.

For integration, #82's first qualification on `21ad006` passed 25 of 27
required jobs. Its Windows ARM64 and x64 jobs both reached a Git line-ending
mismatch in an exact-source assertion. The repair in `111c2feb` pins LF for the
14 compact C adapters. Each subsequent candidate needs the complete hosted
qualification on its current head and main. The next SDLIDE milestone is the
host's Escape-key behavior, specified under
[P20-C5](docs/ide-compiler-roadmap.md#p20-c5--program-launch-files-and-resource-lifetime).

### Continued inline-IF compiler continuation

The new candidate preserves PR #81's compact-host repair `9a610dc` and adds
paired inline conditions whose nonempty simple body and optional THEN/ELSE
stay entirely on the final physical record. It implements SDLIDE's NOT
FNsearch/array/RETURN pattern followed by `FindFlags% AND= &30000` without
flattening body continuations or chained inline guards.

The saved `d719fac` composition now has fresh executable recovery evidence:
132 core tests plus 42 comparisons against each pinned interpreter pass, as
do the complete 1,578-test native and 1,467-test WASM-reference suites. At the
corrected inline source checkpoint `8ac3d253`, all 1,653 native-reference and
1,542 WASM-reference tests pass with no skips. The focused 410-test suite
passes 260 core checks with UBSan, strict compact C89 and all jump families,
plus 75 comparisons against each reference. Its inventory preserves both exact
former inline-refusal fixtures as accepted independent anchors. Additional
review checks 40 adversarial source shapes against both interpreters and
executes 70 generated C programs with UBSan, with ten expected refusals and
zero mismatches. These counts overlap.

At source checkpoint `a14ee688`, all 56 actual generated-WASM applications
pass direct/worker execution and Chromium, Firefox and WebKit checks. A full
unchanged-artifact replay at `8ac3d253` also passes: 224 direct/worker runs,
38 independent Node-WASI runs, 18 logical-board profiles, and 58 tests with
224 application executions in each browser. Complete artifacts and receipts
are saved. The earlier full compiler suite retains 2,705 passes, 39 tool/platform
skips and the unchanged LeakSanitizer/ptrace host failure, reproduced on
`d719fac`. Production source is unchanged by the corrected legacy-fixture
migration; the final focused suite covers its test changes. A separate
ASan/UBSan ownership check has stable allocation counts across one/25
iterations in both profiles. Original failures and interrupted attempts remain
preserved alongside the final 63 accepted and 12 refusal fixtures.

The corrected 97-program corpus audit records 340 C emissions, 48 expected
refusals, 156 interpreter runs, 170 generated-C executions and 154 exact
comparisons, with zero failures; 38 unavailable interpreter/host combinations
remain explicitly unexecuted. Static target review has 1,971 emissions and
360 expected compact refusals across 2,331 attempts; 1,776 ordinary/block
baseline comparisons are identical. The vendor export verifies all 1,464
exported files and passes 465 source tests with one platform skip.

The unchanged-source audit still verifies 74 explicit refusals and zero C.
SDLIDE advances from 1880:67 to chained inline IF at 4270:67; TouchIDE retains
continued ON at 397:64. The new suites are registered in native/WASM-reference,
Windows and compact qualification. The full actual-WASM/browser matrix now
requires 56 applications with error trapping (40 without), retaining every
earlier fixture. [PR #82](https://github.com/CrispStrobe/crispbasic/pull/82)
preserves every checkpoint and still requires the complete 27-job
current-head/current-main hosted qualification gate;
[evidence](validation/ide-inline-if-20261204/README.md) records the exact local
stages and their limits. Chained IF/ENDPROC, events, memory/layout, SYS/ABI and
whole-IDE compilation remain separate open work.

### Block-IF execution recovery and compact Windows bytes

Fresh intake retains #80 and #81 on unchanged main `7d4e5a5e` and checks all
169 remote heads. The saved #81 composition has 24/27 selected hosted jobs
successful. Windows compiler execution exposes duplicate CR in every compact
block-IF output; the compact host adapter now initializes checked binary stdin,
stdout and stderr, with a strict-C89 all-byte round-trip regression. Expected
outputs and sanitizer checks are unchanged. Local Linux passes 10 Windows
contract tests and all 114 workflow-policy tests; native Windows execution of
the repair remains required.

Windows x64 and Intel macOS exhaust their former job budgets, now increased
to 30 and 40 minutes respectively. Intel macOS also records a separate
five-second ASan/UBSan array-error fixture timeout, retained for fresh
execution. The original logs and exact source identities are preserved in the
[recovery evidence](validation/ide-block-if-20261204/README.md). Historical
successes do not qualify the repaired head. The inline continuation above
implements the former 1880:67 blocker; after current-composition qualification,
the next language slice is chained IF/ENDPROC at 4270:67.

### Continued block-IF compiler continuation

[PR #81](https://github.com/CrispStrobe/crispbasic/pull/81) preserves the exact
#80 head `55b6397` and adds paired continuations inside block-IF conditions.
Intake read the active plans, recent PRs and all 165 remote heads; #80 was the
only open PR and main remained `7d4e5a5e`. Its incomplete hosted results are
not qualification of this new composition.

The admitted header starts with IF on its first physical record and ends with
THEN at the exact end of its final record. Nested skipping, expression order,
array-reference FN arguments, RETURN copyback and physical/BASIC error records
retain independent anchors. Inline continued IF, a statement prefix before IF,
THEN before a join or with trailing whitespace, and ON/events still refuse.

Review found that the final continuation EOL could incorrectly become a GOTO
body entry. Static GOTO/GOSUB targets into any continuation record now refuse
with `unsupported-jump`; computed entry terminates with an explicit source-line
unsupported-operation diagnostic, outside BASIC error trapping. Marker-only
intermediate records are included. Partial-record execution is not admitted;
both original references report Missing \\ (55) for the preserved counterexample.

The original 38 successful fixture programs and four retained refusal cases
have matching native/WASM interpreter outputs (84 reference executions).
Before the executor outage, the initial implementation passed 42 new native
comparisons, 21 existing core tests and 60 separate native/WASM comparisons
from 30 additional probes. Counts overlap. The interrupted combined new suite
reported 48 passes and a WASM process failure, and its standalone retry did not
complete successfully. The later jump correction and the composed core suite
have not yet received C execution at this checkpoint.

Source, tests and qualification wiring were reconstructed from their known
authoring inputs, checked against original blobs, read back exactly, and saved
through GitHub after the executor disconnected. The composition preserves
source checkpoints `497170e`/`786ecdd` and test checkpoints
`b68396a`/`e36a873`. New suites are selected in native/WASM-reference,
portable Windows and compact jobs. Actual generated-WASM direct/worker/browser
qualification now requires 50 applications with error trapping (36 without),
including nested skipping, array/RETURN and caught continuation-error anchors.

A fresh independent in-memory source audit verifies both locked original byte
hashes and all 74 routes: every attempt still refuses, zero C is emitted.
SDLIDE advances from 1866:67 to a different continued IF at 1880:67, whose
final record has an inline assignment instead of a terminal THEN. TouchIDE
remains at continued ON, 397:64. This is parsing/C-emission evidence, not native,
WASM, browser or whole-IDE execution. The complete unchanged 27-job
current-head/current-main gate remains required; no release or supplier pin
changes. See the [continuation record](validation/ide-block-if-20261203/README.md)
and [P20-C6](docs/ide-compiler-roadmap.md#p20-c6--physical-record-control-and-event-handlers).

### Independent IDE compiler continuation

The compiler continuation starts from the actual #79 merge `7d4e5a5e2db456eb9a9e294c439541b0afc4c173`.
The live intake found no open PRs and inspected 164 remote branch heads:
128 are already in main ancestry; the 36 others are 34 evidence/qualification
heads and two preserved historical diagnostic/superseded lanes. No competing
IDE, structure or continuation implementation is pending.

[#80](https://github.com/CrispStrobe/crispbasic/pull/80) implements original
numeric and digit-leading member lexing, preserving literal spelling rather
than converting member names to numbers. `DIM pal{0%(15)}` now compiles as an
addressable, zero-initialized array member. Fixed native/WASM references cover
scalars, strings, nested members, arrays, prototypes, copies and dimensioned
LOCAL bindings. Review also repaired member lookup by both name and shape,
No-such-variable error identity, decimal literals after typed values, and
newly exposed declaration/path spacing boundaries. Undimensioned active LOCAL
uses with divergent or crashing reference behavior explicitly refuse at runtime;
stable direct-prototype Bad DIM and ordinary missing/PRIVATE errors remain
catchable with their observed identities. Numeric DATA structure expressions
retain an explicit, documented compilation refusal.

The fresh [unchanged-IDE audit](validation/ide-compiler-layout-20261203/ide-audit-candidate.json)
still has 74 attempts, 74 refusals and zero emitted C across 36 targets plus
native binary64. SDLIDE now reaches the continued IF diagnostic at physical
1866:67 instead of the numeric-member lexer refusal at 4882:52; TouchIDE still
refuses its continued ON at 397:64. These are first diagnostics, not a complete
inventory or an execution result. Events, raw layout, pointers and SYS remain
unsupported for the original IDEs.

Implementation and counterexamples are saved incrementally on
`work/ide-compiler-layout-20261203`, including `d67e44c` and `f554a4e`.
The executor recovered after an initial outage. Bounded local runs pass 465
source tests (one platform skip), 1,525 native parity checks, 1,415 WASM-reference
parity checks, 114 workflow-policy tests and the 97-program corpus audit. Late
binding fixtures add 22 parity checks and 34 core executions. The compiler suite
has 2,282 passes, 39 explicit skips and one retained LeakSanitizer/ptrace failure,
reproduced identically on unchanged base main. Initial interrupted/failed logs
are retained; the existing sanitizer gate is unchanged. The trusted
current-head/current-main 27-job hosted gate remains required before integration. The
[compiler roadmap](docs/ide-compiler-roadmap.md) separates seven concrete IDE
compiler milestones from interpreter-backed packaging. See the
[continuation record](validation/ide-compiler-layout-20261203/README.md).

### Native SDLIDE package continuation

[#79](https://github.com/CrispStrobe/crispbasic/pull/79) continues the frozen
#78 head `9d802f3497dc347d0bfa4a6e320c2103281eda3b`. Intake re-read this plan,
the shared roadmap, recent PRs and all 166 remote heads, keeping the EM22 lane
separate. Remote checkpoints `6fff688` and `7a5253b` preserve that implementation
incrementally. All 26 selected #78 jobs subsequently passed with verified
immutable checkout identities against historical main `b02dd756`. Meanwhile,
#77 merged independently as `8f705a6630ce8d3eb77e12cefaecfeae9452aefa`.
The unmodified trusted policy correctly stopped on the changed live main,
despite stale PR base metadata. #79 now preserves both exact histories and
the actual main merge. Its combined tree requires fresh current-head/current-main
qualification with `ci:compiler` and `ci:compact` (27 selected jobs); the older
#78 results do not authorize its integration. Original logs and the rejection
are retained in the [qualification record](validation/ide-packaging-20261203/pr78-qualification/README.md).

The first #79 hosted Linux SDL build succeeded, then one native test failed
because verifier cleanup rejected an unrelated valid kernel-process record
with group/session zero. The scanner now excludes those records from ownership
discovery while retaining positive-group signaling and PID/start-time proofs.
The original job, synthetic diagnosis, seven focused before/after regressions
and actual-launcher cleanup replay are preserved. Repaired local execution
passes 39 native SDL tests, 465 source tests (one explicit macOS-only skip),
and the complete 16-check packaged interaction. All 27 hosted jobs must qualify
the repaired head afresh; first-head successes are historical evidence only.

`bundle:ide` now verifies the complete locked stage and embeds the original
tokenized `SDLIDE.bbc` under its actual name. A bounded explicit native entry
descriptor preserves its arguments without passing the IDE through the generic
text bundler. An actual packaged run exposed premature extraction cleanup after
the editor exited while its child still needed resources. Linux now adopts and
waits for its owned descendants, forwards signals to their group and preserves
the editor's status. Windows has the matching job-lifetime repair and a real
native regression selected in its CI jobs; local Linux does not establish
Windows execution. Malformed executable flags and a generic macOS namespace
collision found independently are repaired with original failing regressions.

The macOS IDE layout keeps executable code in `Contents/MacOS` and libraries,
examples and notices in `Contents/Resources`. One generated, validated relative
symlink satisfies the original editor's library-relative child-runtime lookup.
Native signing, resource-seal tampering, ZIP round-trip and relocation tests are
selected on macOS. Portable archive checks are not a substitute for that gate
or for complete IDE interaction on an M1 or Intel Mac.

The unchanged editor passes 16 checks through a relocated Linux x64 executable:
verified original editor and every extracted resource, real edit/exact save/F9,
independently observed child status, editor return/normal quit/preferences, and
an uninstrumented second saved-file run with extraction cleanup. The direct
stage retains its separate 13-check result. A fresh diagnostic Linux host build
and the original failures/repairs are retained in the
[package evidence](validation/ide-packaging-20261203/README.md). Local dependency
provenance, offscreen rendering and command-line document opening still limit
that evidence. File pickers, debugger/add-ins, complete other-OS GUI workflows,
credentialed signing and versioned delivery remain open. The pinned upstream
runtime also retains its Linux `RUN` command-copy limit of 259 bytes:
a longer verifier path reproduced a truncated quoted command; a shorter path
passes all checks with the identical package and verifier. The integrated EM22
main has 36 compiler catalog routes, including 15 compact routes. The refreshed
unchanged-IDE audit makes 74 attempts (two IDEs, 36 targets plus native binary64):
all refuse, with no emitted C and the same first diagnostics. The packaging work
adds no independent compiler implementation or provider-pin changes beyond
preserving actual main. Earlier status sections are historical snapshots.

### SDLIDE directory and byte-preserving launch follow-through

[#78](https://github.com/CrispStrobe/crispbasic/pull/78) continues the frozen
#76 head `ec49f4bf516b163bdd87176fa7dba2d7b02853db`, preserving #75's exact
documentation history. The 166-branch intake found no competing IDE staging or
encoding implementation. #77's separate EM22 candidate is retained without
target-catalog or provider-pin changes here. Current-source qualification and
the trusted current-base merge policy still apply to this new continuation.
#76's complete 26-job matrix passed, but its trusted integration gate could
not acquire checkout logs because the newer GitHub CLI refuses their terminal
escape sequences. The preserved gate log identifies that transport defect;
successful jobs do not replace the required immutable checkout proof.
The unmodified trusted `a46472e` policy subsequently verified all 26 original
checkout logs and both fresh evidence snapshots through a read-only connector
transport. After final head/base checks, #76 was merged with its exact head
lease as `b02dd75685aba91f65fcfc053bca9053a0338a0e`, tree `22fb7cd7`.
#75 is also recorded merged through that preserved ancestry. #78 includes this
new main and the narrow conditional GitHub CLI log-capture repair; all 114
workflow contracts pass. Its changed source still requires its own full
current-head/current-main qualification. The complete original-policy proof
and actual integration result are retained separately in the evidence.

The direct native SDL runner now loads validated tokenized bytes through the
native loader. This repairs the unchanged chooser's quoted UTF-8/C1 failure
at physical 59:32 while retaining the strict text and independent compiler
contracts. It preserves original record numbers, literal bytes, arguments,
caller directory and batch lifetime, and refuses the native loader's 255-byte
UTF-8 pathname truncation boundary before execution. General bundle/session
binary-to-text routes retain their separate transport limit.

`stage:ide` creates a separate verified runtime directory from the exact SDLIDE
resource inventory: 27 unchanged upstream files plus two complete embedded
DejaVu notices. It retains original runtime bytes/receipt, checks all resource
hashes, refuses existing outputs and rejects source/output overlap or target
path collisions. Independent review caught case-folded `runtime.json` aliases
when staging Windows/macOS targets on Linux; the normalized name and directory
prefix now fail before publication.

Fresh Linux x64 headless and full SDL builds succeed after selecting the
available NASM executable. The SDL build uses the earlier documented diagnostic
header/library prefix and is not a release dependency qualification. A relocated
stage starts the unchanged SDLIDE and completes its original `-a` clean-quit
path. A separate 13-check Linux x64 interaction run opens, edits, saves exact
bytes, runs and observes child exit zero, returns to the editor, quits cleanly,
then reopens and runs the saved file without the event helper. The exact final
verifier passed on both the earlier runtime and the fresh build. Native and
WASM compiler parity pass 1,433 and 1,324 checks; the compiler suite retains
2,091 passes, 38 explicit skips and the unchanged local LeakSanitizer/ptrace
failure. Sanitizers remain enabled. Current-candidate hosted qualification
is separate from these local receipts; see the [IDE guide](docs/ide-build-status.md) and
[follow-through evidence](validation/ide-directory-followthrough-20261203/README.md).

Two newly isolated package gaps remain: generic launchers replace the IDE's
expected `SDLIDE.bbc` command identity with `main.bas`, and macOS resource
placement breaks `@lib$+"../examples/..."`. The latter must be fixed together
with `@lib$+"../bbcsdl"` child lookup and proper app signing/resource sealing.
An exploratory all-data-under-MacOS mapping is preserved then reverted; no
unqualified app layout is retained. The development stage excludes upstream
Create Application, the chooser/FreeSans, printing providers and other
unqualified extensions. Whole-IDE independent compilation is still refused.

### IDE execution and compilation continuation

The recent PR composition [#74](https://github.com/CrispStrobe/crispbasic/pull/74)
has merged as
[`a46472e6835824469250a5584f7e8c3cb4f4f70a`](https://github.com/CrispStrobe/crispbasic/commit/a46472e6835824469250a5584f7e8c3cb4f4f70a).
Its ordered parents are `929b813348cb180917da95a5babfbf533310119c` and
`06916c43c14a6f7cad9b49851004e494b53ff34f`; its tree is the exact qualified
`fca09783f101906497b8fcba89bd6a2c485b688c`. All 27 selected jobs passed on the
matching integration checkout. The later desktop/EM documentation history
from [#75](https://github.com/CrispStrobe/crispbasic/pull/75), through
`1b193be130b792b56c66687eaa3975d7d26f1493`, is preserved in the IDE continuation.
The earlier intake sections below remain historical snapshots.

[#76](https://github.com/CrispStrobe/crispbasic/pull/76) repairs direct tokenized
SDL input, target-based desktop build dispatch and inherited launch overrides
that made an IDE child reload its parent. Fresh Linux x64 headless and full SDL
builds succeed. The unchanged pinned SDLIDE displays its editor and executes
an authored BASIC program through its original Run path. This is bounded
startup/Run evidence at that historical checkpoint; #78 adds the bounded Linux
editing lifecycle above. Interactive menus and complete IDE distribution remain
open. The local SDL dependency prefix combines
locked headers with authenticated CI shared libraries and is a diagnostic
setup, not a same-source release qualification.

The reproducible `audit:ide` harness verifies exact upstream source blobs and
keeps detokenization outside the independent compiler. Both IDE sources pass
interpreter preparation; all 72 C-emission attempts (two IDEs, 35 catalog
targets plus native binary64) refuse. SDLIDE first reaches the anonymous
numeric structure layout `DIM pal{0%(15)}`; TouchIDE first reaches continued
`ON CLOSE` control. SYS/raw memory, dynamic loading, OS and GUI event/resource
contracts also need explicit design and qualification before whole-IDE AOT
support can be claimed. These refusals do not change the supported compiler
profiles or the shared SC/EM/W64 roadmap.

Local validation passes 417 source tests, 107 workflow tests and 21 real SDL
regressions without skips. Native compiler parity passes all 1,433 checks.
The compiler suite reports 2,091 passes, 38 explicit
toolchain/platform skips and one LeakSanitizer/ptrace host failure in unchanged
debug-session code. Sanitizers remain enabled; the hosted compiler gate must
resolve that local limitation. Static corpus checks report 97 preparations,
340 emissions, 48 expected refusals and zero unexpected failures, with no
execution claim. The changed continuation requires its own current-head and
current-main hosted qualification before integration. See the
[IDE build guide](docs/ide-build-status.md),
[immutable local evidence](https://github.com/CrispStrobe/crispbasic/tree/5d526889e163ea1c1f049a817dc59b22a51220a8/validation/ide-build-audit-20261203)
and Priority 20 for its remaining
bounded work; Priority 19 retains ownership of versioned desktop delivery.

### EM44 and desktop delivery follow-up

This documentation-only continuation is based on the held #74 head
[`06916c43c14a6f7cad9b49851004e494b53ff34f`](https://github.com/CrispStrobe/crispbasic/commit/06916c43c14a6f7cad9b49851004e494b53ff34f),
tree `fca09783f101906497b8fcba89bd6a2c485b688c`. At intake, main remains
`929b813348cb180917da95a5babfbf533310119c`; #74 is open and requires its full
current-head/current-base gate. It already contains #68–#73, including the
exact #71 documentation history. Preserve that composition and its tested
head; this follow-up neither merges components nor changes their evidence.

The approved next milestone is
[EM44 and desktop delivery](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone),
indexed under Priority 19. It completes compact EM44 qualification and turns
the existing six desktop C99/SDL cells into durable, versioned distributions.
That C99 delivery proceeds independently of future ACK native64 backends.
The shared SC/EM/W64 IDs, owners and acceptance gates remain in force.

The #67 [native compiler run](https://github.com/CrispStrobe/crispbasic/actions/runs/47038016127)
and [SDL run](https://github.com/CrispStrobe/crispbasic/actions/runs/47038015988)
executed their exact #67 test-merge tree, subsequently merged as `d9d2bca`.
The #73 [compact run](https://github.com/CrispStrobe/crispbasic/actions/runs/47072098009)
executed `c07063c6d2b857dbd7405fa1cf2a9eaf3acf7ee1`, whose tree equals main
`929b813`. These receipts establish their recorded scopes, not a new all-host
qualification of the later composition. Candidate #74 successes remain
candidate evidence until its complete gate passes. Re-read live state before
implementation; historical snapshots below remain unchanged.

At this intake, the GitHub Releases inventory is empty and `package.json`
is private at `0.1.0-dev.8`. CI runtime/sample artifacts are available under
their recorded runs, with retention limits; they are not published releases.
Source support, qualified source, package publication and consumer adoption
are separate milestones. COLOUR ownership, VAL numeric-profile and DATA/null
residuals below remain open during this delivery work.

### Active intake and next work

The current intake main is
[`929b813348cb180917da95a5babfbf533310119c`](https://github.com/CrispStrobe/crispbasic/commit/929b813348cb180917da95a5babfbf533310119c),
the actual merge of the compact EM44 pilot in
[#73](https://github.com/CrispStrobe/crispbasic/pull/73). Its predecessor
[`d9d2bca72dffa72494dcc6e4711b8d82bd0e1c63`](https://github.com/CrispStrobe/crispbasic/commit/d9d2bca72dffa72494dcc6e4711b8d82bd0e1c63)
is the actual merge of [#67](https://github.com/CrispStrobe/crispbasic/pull/67).
That earlier 26-job qualification covered candidate `d8b3d04` against `327213a`
and the tested tree `c170cb80`; the
[immutable final proof](https://github.com/CrispStrobe/crispbasic/blob/22f41d2157fd474398303acd7b9759ce752158ae/validation/array-data-errors-20261203/hosted-final/README.md)
retains the actual checkouts and historical policy observation. The source
branch was restored to its original head. This records existing evidence;
the planning change does not constitute a new compiler qualification.

The intake reviewed 157 remote branch heads and the following PR histories.
Only #73 is merged; #68–#72 and #74 remain open. Check their live
heads and integration state before starting another lane, and preserve the
original counterexamples and histories rather than duplicate their fixes.

| Existing lane | Current responsibility / boundary |
| --- | --- |
| [#68](https://github.com/CrispStrobe/crispbasic/pull/68), `66702a9` | Scalar-structure call ownership cleanup and a narrowly scoped integration-policy repair; complete fresh current-base qualification remains required |
| [#69](https://github.com/CrispStrobe/crispbasic/pull/69), `df8625c` | Standalone WASM error handlers without unsupported JavaScript invoke imports; its original program and implementation are also preserved in #70 |
| [#70](https://github.com/CrispStrobe/crispbasic/pull/70), `47be323` | Composes #68/#69 with present-null array bindings and actual-WASM matrix coverage; held pending complete qualification, with residual DATA/null-reference and ordinary-scalar-call behavior still explicit |
| [#71](https://github.com/CrispStrobe/crispbasic/pull/71), `74380c1` | Shared EM/64-bit roadmap and README refresh; preserved in #72, with every new implementation checkbox still open |
| [#72](https://github.com/CrispStrobe/crispbasic/pull/72), `922e49e` | Preserves #68–#71 plus ordinary-call and RETURN ownership/handler repairs; included unchanged in #74. Its incomplete hosted gate does not qualify the new composition |
| [#73](https://github.com/CrispStrobe/crispbasic/pull/73), `7d3d637` | Merged compact EM44 pilot and STC ROM-size repair; original history and actual main merge are preserved in #74. EM image validation and companion-output publication receive the intake repairs below |
| [#74](https://github.com/CrispStrobe/crispbasic/pull/74) | Active composition of #68–#73, expression and consuming-value ownership repairs, EM44 output integrity and browser catalog correction; held pending its complete compiler and compact-target qualification |

The next implementation checkpoint is
[`483704f0ac3cfd107134344ca642bf0d91672c33`](https://github.com/CrispStrobe/crispbasic/commit/483704f0ac3cfd107134344ca642bf0d91672c33),
tree `18bf432945856f5dc45ed819878f610e5f1e4cbd`. It preserves browser repair
`dafe55f`, independently reviewed runtime `d07131a` and regression history
`c84bc4b` as ordered parents. Rejected unary inputs, potentially owning
single-argument builtin inputs, ordinary stores and compound assignments now
release their consumed values before error transfer. The four unchanged
original counterexamples improve from 2/26 live allocations after one/25
caught failures to 1/1 in both numeric profiles. Existing SQR cleanup,
non-owning numeric inspectors, staged calls and RETURN ownership retain their
separate responsibilities.

Thirty-six fixed programs match both pinned references (72 executions), and
the independent core passes 129 checks without skips. A separate review of
14 additional programs passes 28 reference and 92 baseline/candidate sanitized
executions. These counts overlap other suites. The four original programs
also join both actual WASM targets: the trapping application contract now
requires 38 modules, 20 independent Node-WASI comparisons and 152 direct/worker
executions per host. Local Emscripten 4.0.23 passes that complete artifact
matrix; the pinned Emscripten 3.1.64 and real-browser hosted gates remain required.

The prior #74 head `589d3ce` completed 17 of 27 required jobs successfully;
its WASM job failed because the browser script still asserted 34 targets
after EM44 made 35, leaving nine dependent jobs unexecuted. Both native full
compiler jobs passed 1,891 tests (38 explicit skips), including the unchanged
hosted sanitizer gate. `dafe55f` replaces the stale count-only assertion with
the same independent 35-ID fixture used by source qualification, preserving
exact browser C/metadata/alias checks. Its six focused tests and 402 source
tests pass. Those previous-head successes do not qualify the new composition.
The initial local browser replay reached engine launch but the installed
Chromium wrapper had no binary; it is recorded as a failed local attempt.

At the time of #74 the next bounded ownership item was `COLOUR STRING$(128,"x")`
statement conversion: baseline and candidate both retain 2/26 allocations.
The independently observed native/WASM `VAL` overflow difference also remains
explicit. Keep those controls and the existing DATA/null-array residuals when
continuing Priority 14; the present repair does not close every numeric consumer.

The December 3 follow-through preserves both exact source heads in checkpoint
`07c368ecbdc3f962b669c60c087592861fb90237`. Only `ACK-INTEGRATION.md` needed a
text conflict resolution; both its pilot and shared-roadmap sections remain.
The initial composed source/package suite passes all 402 tests without skips.
Review reproduced two EM44 publication defects: a 12-byte header was accepted
as a load image, and a failed `.e` companion publication could replace an
existing `.em` image. #74 preserves those original failures and now checks the
complete EM44 structure, stages both outputs and restores originals after a
reported publication failure. It also refuses source aliases before invoking
the provider and preserves existing file modes. The composed live EM44 and
output-preservation suite passes 17 tests without skips using the exact ACK
pin, `em_int`, linux386/QEMU and host C. Structural validation is separate
from provider authentication and executable-opcode semantics.

The current catalog has 35 targets: the previous 34 routes plus the EM44
pilot. This is separate from the historical 34-target supplier/corpus evidence
below. Final #74 qualification requires all 26 compiler jobs and the compact
execution job on its actual current head and base; previous-head successes
do not establish that result. The earlier intermittent Linux SDL failure is
still undiagnosed, although all #72 SDL jobs passed on their verified checkout.

Supplier `main`, the external-corpus pin, a release and the deployed consumer
are separate states. The recorded downstream supplier remains `944b88cc`;
none of the work above or the roadmap below implies its repin or a release.

The newly scoped [ACK EM and shared toolchain roadmap](docs/ack-em-roadmap.md)
defines the complete cross-repository programme under common SC01–SC08,
EM01–EM06 and W64-1–W64-4 IDs. Priorities 15–18 below index CrispBASIC's
implementation responsibilities. Scope the interfaces and acceptance first;
The compact EM44 pilot is now preserved from #73. Direct EM lowering, EM22,
the rich EM runtime and ACK wide-model adoption remain planned work; the
pilot's presence does not complete their acceptance checklists.

### Qualified #63–#66 history

[PR #63](https://github.com/CrispStrobe/crispbasic/pull/63) merged as
`3fb9f583dd0a52ffe9f0ea53e405934f3d78f348` after its complete 26-job gate.
It preserves #60 (`59f3079e`), debugger CLI #61 (`07ef930b`), release verifier
#62 (`9d8b862b`) and their repairs. [PR #64](https://github.com/CrispStrobe/crispbasic/pull/64)
then merged as `7d7134cddf2035773da888157ab07e2a674c33be`, adding native
BASIC-line breakpoints. The exact merge tree is the previously tested #64 tree
`0ab6e786c44249daae665c6c61de29dda53ea1fd`. All ten source refs deleted by
GitHub during these integrations were restored at their original heads.

[PR #65](https://github.com/CrispStrobe/crispbasic/pull/65) has now merged as
`c4a9d6aed5454428c9f341a3911ded52628bae3c` after all **26 selected hosted jobs
passed**. Their immutable initial checkout logs all identify test merge
`bf803e876133d7b11eaa98be2b10c0d33418086b`, with base `7d7134cd` and candidate
`1f1702e0`. The tested and actual merge tree is
`7bc3549188f83706fc3c9f66cc8a7cfe48356cdc`. The selected runs are
[CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889238),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889127),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889119) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46975889267).
Its source branch, deleted by GitHub at merge, has been restored to the exact
original head. The similarly named `fix/error-parity-followthrough-20261202`
branch is already included in this merge; it is not additional implementation.

The #64 intake exposed a qualification-policy defect: GitHub's live Actions
`run.pull_requests[].base` changed after retargeting, but the executed checkout
remained the old stacked merge `79297af116252e7a7ffd3606ed0925b9cb2379ac`.
Its green jobs therefore do not establish fresh qualification against actual
main, despite the identical final source tree. The merged #65 includes a
reviewed correction: every selected successful job must identify the exact
current test-merge in its initial pinned checkout log. Missing, stale or
contradictory checkout evidence fails closed. Existing parent checks, holds,
review vetoes and retry rules remain in force; see
[the integration contract](.github/README.md#automatic-integration).

#65 preserves its original continued-DIV counterexample and error-cursor
implementation, plus the actual #63/#64 merge ancestry. Its first hosted
ARMv7 run found four incorrect cross-target output anchors: native ARMv7
already stores `1E100` as `-1` in `%` destinations, while x64, AArch64 and the
explicit binary64 profile raise error 20. The unchanged programs now have
explicit ARMv7 expectations, using the existing native test-target identity.
Four added companions print the scalar, DATA and array values so successful
stores are observable. The production compiler/runtime is unchanged by this
repair, and all original error anchors remain active on the other profiles.
The cancelled macOS ARM64 SDL job never acquired a runner or executed a step.

The fresh #65 qualification includes real ARMv7 execution and the original
full-strength sanitizer gate. Its preserved local qualification passes 402
source tests, 99 workflow-policy
tests, 1,061 native and 952 WASM compiler-parity tests, with no skips in those
suites. The complete compiler suite records 599 passes, 35 explicit local
tool/platform skips and the unchanged LeakSanitizer/ptrace host failure.
The separate 180-test error suite passes without skips. Counts overlap.
No release or downstream repin is included; both downstream locks still name
supplier `944b88cc` as described below.

[PR #66](https://github.com/CrispStrobe/crispbasic/pull/66) merged as
`327213a483cbf32cc7450bca300b26ceae20a1de` after all **26 selected hosted jobs
passed**. Every selected job's immutable initial checkout identifies test merge
`1bdfaff60b9a7df23c5c8c0aea7734e57fa0d2ec`, with ordered parents `c4a9d6ae`
and candidate `7a369686`. The tested and actual merge tree is
`3ae95815a12b6f384e51431b992cd7fefa95ec54`. The selected runs are
[CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46988856003),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855923),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855875) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46988855909).
Its source ref, deleted during integration, has been restored to the exact
original head. Runtime and DATA checkpoint branches are already included;
do not independently merge them.

#66 corrects the five Priority 14 error-identity classes preserved by #65's
independent review, retaining all nine original full `ERR`/`ERL`/`REPORT$`
probes. Native/WASM anchors, portable native executions, all-target boundaries
and repeated-error ownership checks passed within the recorded gate. The
intake at the #66 integration found no open PR and no additional unintegrated
production work among those preserved branch heads. The subsequent array/DATA
continuation is merged as #67; current lanes are recorded above. New compiler
changes require their own complete current-head/current-base qualification.
No release or downstream repin is implied; the separately qualified downstream
supplier remains `944b88cc`.

### December 3 integration continuation

[PR #67](https://github.com/CrispStrobe/crispbasic/pull/67), candidate
`d8b3d04fb40d4ac763aed95e39ee4ed907f29c55`, preserves the array and numeric DATA
continuation described under Priority 14. The new intake found no competing
production branch. An additional independent review compared 48 programs
against both pinned references and both corresponding generated profiles,
with 96 successful comparisons and no introduced mismatch.
All 26 selected hosted jobs subsequently passed; each immutable initial checkout
identifies test merge `6a858604d0c5300e8dddbeb5d3caa3b4ff906f0a`, with the exact
ordered parents `327213a` and `d8b3d04` and tree `c170cb80`.
[The preserved final evidence](https://github.com/CrispStrobe/crispbasic/blob/22f41d2157fd474398303acd7b9759ce752158ae/validation/array-data-errors-20261203/hosted-final/README.md)
records those successes and the separately preserved unchanged-policy result
below. During this continuation, #67 merged independently as
`d9d2bca72dffa72494dcc6e4711b8d82bd0e1c63`, with ordered parents `327213a`
and `d8b3d04` and exactly the tested tree `c170cb80`. Its deleted source ref was
restored to `d8b3d04`. Live Git refs and test-merge parents revealed the main
advance while the connector's PR base field still reported `327213a`; that stale
field is not current-base qualification. #68 now incorporates the actual merge
ancestry and requires its own fresh gate against current main `d9d2bca`.

[PR #68](https://github.com/CrispStrobe/crispbasic/pull/68) on
`work/scalar-structure-ownership-20261203` continues that exact history and
repairs the separately preserved scalar-structure call ownership leak. The
original `PROCtake(s{},FNread)` program remains unchanged. Its live allocation
count grew from 10 after one caught failure to 58 after 25 on both profiles;
the corrected compiler retains 8 in both runs. The caller and callee now select
the existing pending-call cleanup for scalar structures as well as whole
structure arrays. The runtime cleanup and interpreter inputs are unchanged.
Sixteen fixed programs cover argument failures, partial reverse binding,
RETURN destinations, nested handlers, recursion and normal return. They run
in the native/WASM structure suites and the portable compiler suite selected
by both Windows compiler jobs. Repeated-error allocation checks run under
ASan/UBSan, and all 34 target boundaries remain explicit.

The intake also found a merge-policy blocker in #67's earlier canceled run:
an optional `release` job with no executed steps remained a veto after newer
PR runs correctly skipped it. PR events cannot select that release job. The
original cancellation and trusted policy result are preserved. The independently
reviewed correction excludes only that known, unselected placeholder with a valid
job identity, no runner, no steps and equal calendar-valid timestamps. It cannot
supply a selected success or clear an earlier executed failure; malformed
metadata, unknown jobs, workflow failures, reviews and independent checks retain
their existing vetoes. All 106 workflow tests and 19 independent mutations of
the actual #67 evidence pass.

The scalar continuation's local checks pass 402 source tests, 222 focused
structure tests, 1,280 native parity tests and 1,171 WASM parity tests, without
skips. The repository corpus retains 170 compiled executions and 154 exact
comparisons across 97 programs, with zero failures. The full compiler suite
records 1,307 passes, 35 explicit tool/platform skips and the unchanged local
LeakSanitizer/ptrace failure in the debugger test. That failure is preserved;
the full-strength hosted sanitizer gate remains required. These counts overlap.
[The immutable local evidence](https://github.com/CrispStrobe/crispbasic/blob/564b38c4fb7b6e93d62ae2837b6a0f0b20bd509a/validation/scalar-structure-ownership-20261203/README.md)
preserves the original sources, before/after ownership counts, interpreter
fingerprints and independent reviews. The exact composed source export verifies
889 tracked files and passes all 402 source tests; source-package verification
passes with clean Git and 911 npm inventory entries. Neither check publishes
a release or advances a consumer pin.

The composed candidate requires its own complete current-head/current-main
gate under the currently trusted policy. The earlier #67 successes and
superseded #68 scheduling checkpoints remain historical evidence; they do not
qualify the new candidate. No release or downstream repin is included.

### Standalone Wasm and null-binding follow-through

The subsequent intake reviewed all 145 remote branch heads. Besides #68 and
its included checkpoints, the only new production proposal was
[PR #69](https://github.com/CrispStrobe/crispbasic/pull/69),
`df8625c955c7e3c7b87cea988fa611dcc63217f6`. Its standalone Emscripten fix is
preserved through `db2c80b09f2ea190a1d7b54dfb1a785de72c6c2f`, with the original
local/global error fixture additionally required in production direct/worker,
portable artifact-reuse and all three browser-engine gates. The 28 existing
application fixtures remain intact; that checkpoint's trapping matrix contains
30. The current consuming-value continuation extends it to 38 without removing
any earlier fixture.
Local Emscripten 4.0.23 execution passes, while pinned 3.1.64 and browser
execution remain part of the required hosted gate. The direct clang/WASI
qualification keeps its existing nontrapping scope.

`work/wasm-array-followthrough-20261203` composes that history with #68 and
the independently reviewed null-binding correction below. Thirty-nine fixed
programs retain the six safe original #67 review sources and additional
type/value/cursor cases. The initial counterexamples and subsequent independent
reviews are preserved on `evidence/null-array-bindings-20261203`. Existing
source heads are checkpoints, not additional proposals to merge independently.
The combined candidate requires its own complete current-head/current-main
qualification. No release or downstream supplier repin is implied.

### Ordinary-call ownership continuation

`work/scalar-call-cleanup-20261203` starts from the complete
[PR #70](https://github.com/CrispStrobe/crispbasic/pull/70) candidate
`47be323222056a31318ad55e1043de703ad9e3d0`, retaining #68, #69 and the
null-binding correction rather than independently recreating those changes.
The December 3 intake reviewed 150 remote heads and found all three PRs still
open with incomplete hosted qualification. The original #70 Linux x64 SDL
failure is preserved: its embedded ON ERROR fixture exited 1 with empty
streams, while the direct process succeeded. Its cause is undiagnosed; relevant
SDL inputs match the passing #68 job. New qualification must execute that
unchanged path. The concurrent shared EM/64-bit roadmap from
[PR #71](https://github.com/CrispStrobe/crispbasic/pull/71), head `74380c1`, is now
preserved in this composition. Its planning and README changes are retained;
conflict resolution preserves the newer #67 merge evidence, present-null fixes
and ordinary-call residual boundaries. The EM/64-bit implementation remains planned.

The implementation checkpoint `6b995453adbcf1280fedb023eecda3f0828eb929`
repairs ordinary argument-entry ownership and the separately reviewed RETURN
copyback lifecycle. The unchanged original argument-failure program retains
1 allocation after both one and 25 caught failures, replacing the prior 4/76
growth in both generated profiles. The unchanged copyback reproducer retains
2 after both runs instead of 2/26. Calls preserve partial reverse bindings,
earlier side effects and completed copybacks. FN result expressions retain
the callee's handler; copyback conversion failures reach the caller's handler
after body LOCAL restoration, releasing untransferred values and FN results.

Forty-one fixed programs run through the native/WASM error suites, portable
host suite selected on both Windows CPUs, and sanitizer/ownership tests.
The RETURN cases include thirteen portable companions using exact integer
`4294967296` in place of `1E100`; original probes remain unchanged in evidence. The
independent final review verifies constant ownership and exact reference
outputs, plus 272 byte-identical emission/refusal comparisons across 34
targets for representative unaffected programs. Interpreter inputs and the
shared C runtime remain unchanged. The broader within-argument expression
temporary residual below remains open. Complete current-head/current-main
hosted qualification, existing component holds and downstream supplier pins
remain unchanged; this checkpoint is not a release or a qualified new supplier.

### Preserved implementation and qualification history

Independent native/WASM review also exposed an older error-scope defect: the
compiler restored abandoned LOCAL and parameter bindings, whereas BBCSDL
retains their current values. #63 now discards the saved ownership at the
handler checkpoint and preserves PRIVATE's active-site behavior. The exact
counterexample is retained, with native/WASM differential checks and repeated
allocation/sanitizer checks. The current Windows jobs pass with the separate
MinGW jump-mode repair; the complete integration gate remains required.

The continuation of #63 repairs its first actual hosted blocker: npm 10.9.9
ran a `prepare` hook despite `npm pack --ignore-scripts`. The verifier now
keeps the real npm inventory while making any attempted lifecycle process
inert. The original mutation regression remains intact, with project-config
and temporary-path coverage; the existing five-host portable CLI matrix now
executes these checks on Windows, macOS and Linux. The exact hosted Node
22.23.5/npm 10.9.9 combination passes all 20 release-verifier tests locally.

The two recorded Priority 14 compiler discrepancies below are also repaired
in this candidate: repeated structure `DIM` retains compatible objects and
aliases, and duplicate PRIVATE strings preserve reverse entry staging and
error 31. Both original counterexamples and their earlier evidence remain
preserved. These corrections extend #63; its earlier-head successes do not
qualify the new tree. Complete current-head/current-base hosted execution,
including the unchanged full-strength sanitizer gate, remains required.

The supplier currently qualified and adopted by both downstream repositories is
[`944b88cc20b0e32944dd66f010fce2d395cec4c1`](https://github.com/CrispStrobe/crispbasic/commit/944b88cc20b0e32944dd66f010fce2d395cec4c1).
[PR #53](https://github.com/CrispStrobe/crispbasic/pull/53) corrects matrix
dot-product destination storage: destination rank, shape and numeric type may
differ when its element count matches, and conversion follows each completed
sum. All **26 required hosted jobs passed** on candidate
`6c6b2921d5e7175fd5ea1d3d6cf42bb0fb9442fc` against base `8353c95b`.
The trusted repository bot merged exactly those parents with the tested tree
`ce9400d9578710b80895956d70e28199deff3509`. Two Ubuntu mirror-index failures
stopped setup before compilation; targeted retries passed without source,
workflow, assertion or limit changes. The
[complete proof and independent final replay](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
preserve the failed attempts, successful jobs and actual merge identity.

The previous combined supplier was
[`8353c95b4faad6765332f9aaf2a93e8ca8860235`](https://github.com/CrispStrobe/crispbasic/commit/8353c95b4faad6765332f9aaf2a93e8ca8860235).
[PR #49](https://github.com/CrispStrobe/crispbasic/pull/49) merged after **all
26 required current-head jobs passed** on candidate
`fbb72e4112008d6fdbc405d85a16a6e5254924c2` against base
`ae996ea436a5882d36578718f61e5b86c68e9c1c`. The candidate and final merge have
the same tree, `272b4243699799d60e744c80dd93976f13283e1c` (a tree identity,
not a supplier commit). All ten component PRs (#32, #40–#48) are merged as
part of that integration. Do not recreate or independently integrate them.

Priorities 2–9 are implemented and passed the recorded gates at this supplier
revision, including whole structure-array parameters, multi-segment `INPUT`, continued
`DIM`, the graphics emitter and host queries, native compiled SDL graphics,
matrix dot products and opt-in native byte-stream file I/O. Windows ARM64 SDL
and macOS signing/notarization hooks from #31 are also merged. At that qualified
supplier, `PRINT#` and `INPUT#` remain refused; the standard compiled WASI/Brickwright hosts expose no
filesystem ABI, so file I/O remains an explicit `native` opt-in.

[Final qualification and merge receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
record the successful current-head jobs, prior failed attempts, expected-head
merge and restored source refs. The complete gate includes native compiled
SDL execution on Linux x64/ARM64 and macOS x64/ARM64, graphics interaction in
Chromium/Firefox/WebKit, Windows WASM, ARM CPU execution and the native and
portable compiler jobs. The earlier intermittent SDL hold-process failure
remains undiagnosed; the retry passed without weakening assertions or limits.
The saved final receipts verify artifact metadata and execution/upload logs;
they do not claim independent downloads of those final artifact ZIP contents.

The external corpus now pins that same corrected supplier. The combined
[bbcbasic #10](https://github.com/CrispStrobe/bbcbasic/pull/10) and
[#11](https://github.com/CrispStrobe/bbcbasic/pull/11) integration merged as
`b67b50688c08523987fca8b11ecacc2bbcd79d0c` after all **14 required jobs passed**.
The strict comparison preserved all 1,620 source identities, all accepted
path/profile pairs and all 156 earlier outcomes, then verified 26 additional
comparisons: **91 execution originals, 86 fixed anchors and 182 exact outcomes**.
All 684 native/binary64 builds, 68 artifact builds across 34 targets, and the
Pico/Uno cold boots passed. Both contributing histories and every original
program, expected byte and budget are preserved; immutable receipts are below.

The consumer adoption [Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073)
merged as `342c7cc16af5b6f6e512388e77e27cbcfaddebbc`, with the exact qualified
tree `1a04db1464d8c1f9577d832ee5892f78f705636d` and supplier `944b88cc` in both
pins. It preserves the editor repairs in [#2078](https://github.com/CrispStrobe/brickwright/pull/2078)
and the browser-server repair in [#2058](https://github.com/CrispStrobe/brickwright/pull/2058);
both were marked merged through ancestry. Each selected eight-job hosted gate
passed, including all 15 production browser scenarios and three Code route
probes. Independent review verified the exact 853-file supplier export,
compiler locks and shipped assets, preserving current ACK/Cowgol packages and
all other supplier pins. [The hosted proof](https://github.com/CrispStrobe/brickwright/blob/3711390942807a027d67285b8ae929606b5de10c/docs/qualification/crispbasic-corrected-production-20261202/hosted/README.md)
and [consumer integration record](ACK-INTEGRATION.md#current-adoption-and-browser-qualification)
retain the complete scope and results. Neither source integration nor these
checks establish a deployed-editor release.

Both downstream locks name the qualified implementation merge `944b88cc`.
The status and README follow-through in #55 changes only Markdown and does
not require another compiler/runtime qualification or supplier repin.

The following components are preserved in merged #63/#65. The descriptions
retain their original qualification scopes; #66 is also merged and qualified.

| Integrated next-wave work | Preserved implementation / original qualification scope |
| --- | --- |
| Independent SDL launcher proposal | [#52](https://github.com/CrispStrobe/crispbasic/pull/52), reviewed follow-up head `e0bae415a26419ab31f455ba0363a81955d9cb2c`, blocks signals until both fork branches are ready. Its deterministic regression now runs in the selected Linux/macOS SDL gates with a required compiler; portable source tests skip only an absent compiler. Full current-base hosted qualification remains required. No evidence connects it to the earlier undiagnosed #49 SDL hold-process failure. |
| Default binary file records | [#57](https://github.com/CrispStrobe/crispbasic/pull/57) reconciles the concurrent proposal with the preserved original arithmetic codec and 56 independent native-oracle fixtures. Native opt-in `PRINT#`/`INPUT#` now cover default five-byte numeric records, legacy integers and CR strings, including binary64 narrowing, error order, lifetime guards and 256-byte error boundaries. Both source histories and original fixtures are retained. The final candidate requires the complete current-base gate before becoming a qualified supplier. |
| Release and next-wave roadmap | [#56](https://github.com/CrispStrobe/crispbasic/pull/56) records the completed milestone and defines release preparation, record interoperability, debugging and later corpus work. Its review separates supplier, corpus and consumer evidence and preserves compact C89 boundaries. No new release or consumer repin is claimed. |
| Native source debugger | [#58](https://github.com/CrispStrobe/crispbasic/pull/58) is preserved with reviewed cancellation, process/pipe cleanup, error-depth and exact-snapshot repairs. The initial protocol is POSIX native C99 with physical-line selection and scalar inspection. Its full-strength sanitizer test now belongs to the actual compiler gate. See [the capability contract](docs/debug-protocol.md). |
| Bare `IF` and native `TIME$` | [#59](https://github.com/CrispStrobe/crispbasic/pull/59) is preserved with native/WASM condition comparisons, string-condition ownership/error regressions, controlled native clock anchors and explicit target refusals. Compact bare conditions execute as checked-integer C89; `TIME$` remains native C99 only. |

[The combined integration #60](https://github.com/CrispStrobe/crispbasic/pull/60)
preserves these five source histories and their subsequent repairs. Its latest
clock-oracle and SDL pixel-settling follow-ups are preserved in #63 alongside
the newer #61/#62 proposals. These integrations and #66 were on main at the
qualified `327213a` checkpoint. Current work must start from the live main and
open lanes in the active intake above, preserving the integrated histories
rather than reopening component proposals. The checkpoint branches retain
the reviewed source trees, and the separate
`evidence/next-wave-integration-20261202` branch retains before/after failures,
oracle provenance and qualification receipts. No release or downstream repin
is implied by creating or reviewing the candidate.

The reviewed code checkpoint
`c5bae93af5549c96c738e5f3840a8e498cd19aa4` has exact tree
`d22caea26dc292fd8f758d63b9903c69479e8947`. Complete local qualification
passed 382 source tests, 90 workflow contracts, 927 native compiler parity
tests and 818 WASM compiler parity tests, all without skips. The exact
870-file consumer export passed its own 382 source tests; the repository
execution corpus passed 170 compiled executions and 154 exact comparisons
across 97 programs with zero unexpected failures. The full compiler suite
recorded 526 passes, 35 explicit platform/toolchain skips and one local
LeakSanitizer/ptrace failure before debugger startup. The separate 16-test
address/UB debugger diagnostic disables leak detection only for that local
diagnostic and is not leak qualification. Full-strength sanitizer execution
and the complete selected platform qualification remain required.

[The immutable complete local receipts and independent final review](https://github.com/CrispStrobe/crispbasic/blob/fd6ae408f4c6c467c81cdf7070dc3138c647de2b/validation/next-wave-integration-20261202/README.md)
preserve original failures, oracle/source identities, actual commands and
publication mappings. All five original PR heads remain in ancestry and all
14 interpreter build inputs match the qualified supplier. These receipts
describe that earlier candidate and its documentation follow-through.
Component PRs #52 and #56–#62 merged through #63 after complete qualification;
their source refs remain intact.

The README refresh from [#51](https://github.com/CrispStrobe/crispbasic/pull/51)
is preserved in [the documentation follow-through #55](https://github.com/CrispStrobe/crispbasic/pull/55),
with the Linux/macOS boundary explicit for native compiled SDL graphics.
The later overlapping matrix proposal [#54](https://github.com/CrispStrobe/crispbasic/pull/54)
was closed as superseded after review against qualified #53. Its fixture passes
unchanged on both references and both generated profiles, while its narrower
runtime would restore restrictions that #53 correctly removed. The source
branch, exact diffs and useful fixture variants remain preserved in the
[immutable reconciliation record](https://github.com/CrispStrobe/crispbasic/blob/06872328a9d819c3d9eaea1cac3b5dd0a94d1f93/validation/matrix-destinations-20261202/reconciliation/pr54-and-readme51/README.md).
A future test-only extraction can retain that history without importing the
superseded runtime.

The automatic integration policy from #45 is now active on `main`. It requires
complete successful qualification for the current candidate and integration
base, including every selected matrix job, and preserves review/hold vetoes.
See [.github/README.md](.github/README.md#automatic-integration). Evidence,
qualification and validation branches preserve receipts; they are not extra
implementation branches to merge. All 86 observed refs were preserved or
restored after #49. Recheck remote heads before starting another lane.

The [immutable proof for #53](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
records 381 source passes, 441 compiler passes with 35 explicit local skips,
893 native and 798 WASM compiler-parity passes without skips, and zero
unexpected repository-corpus failures. All 21 C99 and 13 compact target
boundaries remain explicit. The final hosted gate passed all 26 jobs; the
separate evidence branch preserves logs without changing the candidate.

### Integrated contracts and remaining boundaries

The language composition preserves #42's structure-array ownership/query
repairs, #44's question-state semantics, and #46's continued-DIM adjacency
boundary. Unsupported whole structure-array scalar destinations and expressions
produce source-mapped `CompileError`s. Regressions cover all 34 targets and a
program combining continued `DIM`, a whole structure-array parameter and
multi-segment `INPUT`, compared byte-for-byte with native and WASM BBCSDL.
`COMPILER.md` documents the supported contracts.

Native graphics retains #48's bounded transport and pinned SDL provider, with
44 text/readback anchors, independent BASIC-versus-compiled output, binary
payloads, request/output ordering, cancellation, limits and process cleanup.
`maxGraphicsBytes` defaults to 16 MiB and can be configured up to 64 MiB;
request-count, output, timeout and queue limits remain independent. Both
`allowNativeGraphics` and `allowFileIO` require actual booleans. The compiled
native SDL route is a local Node runner, not a standalone bundle. Windows
native graphics pipes remain refused; injected-key completion and physical
display/input/audio devices are not qualified.

The #41 ARM64 investigation reproduced sanitizer startup failure with a
minimal C program. Ordinary and UBSan-only guest builds pass; the full
ASan/UBSan fixture executes in native host compiler tests, and all guest
behavioral comparisons continue without skips. No sanitizer failure was
suppressed. Historical local identities and receipts remain under
`validation/host-file-io-contract-20261201`,
`validation/arm64-file-io-sanitizers-20261201` and
`validation/native-sdl-compiled-20261201`; final combined hosted identities
are in the immutable record above.

Developer ID signing/notarization hooks are present, but ad-hoc CI signatures
do not establish a signed and notarized public distribution. Physical-board
execution remains separate from artifact builds and emulator qualification.

---

## Global Invariants (Apply to Every Item)

1. **Clean-room compiler boundary (`BSD-3-Clause`)**:
   - Everything under `src/compiler/` and `src/source.mjs` must remain original
     `BSD-3-Clause` code. Never import `src/detokenize.mjs` or incorporate
     parser, tokenizer, or evaluator code from third-party BASIC compilers or
     the interpreter tree.
   - Permitted BBCSDL C sources (fetched during `npm run build:native`) and live
     executions of `createNativeSession()` / `createWasmSession()` may be used
     as behavioral specifications and differential oracles.
2. **No silent no-ops or approximations**:
   - Every accepted BASIC construct must match BBCSDL observable behavior
     (evaluation order, type/range checks, byte-for-byte output, and exit/error
     codes). Any construct or target combination outside the implemented
     contract must fail closed with a source-mapped `CompileError` (or a
     source-line runtime diagnostic where dynamic values determine validity).
3. **Multi-profile & multi-target discipline**:
   - Keep `native-bbcsdl`, `binary64` (WASM, `pico`, AVR `double64`),
     `extended`, and `portable-integer` (compact C89 in `src/compiler/compact.mjs`)
     explicit. Any feature added to C99 (`src/compiler/index.mjs` and
     `src/compiler/runtime.mjs`) must either be implemented with matching
     checked-integer semantics in `src/compiler/compact.mjs` or explicitly
     refused there with a clear `CompileError`.
   - Preserve existing word-boundary rules (`delimitedKeywords` and
     `parenthesizedKeywords` in `src/compiler/index.mjs`) so valid variable
     names such as `CLSx`, `TAB`, `POINT`, and `INSTR` (when unparenthesized)
     continue to work.
4. **Build provenance & lockfiles**:
   - Do not modify `upstream.lock.json`, `wasm/toolchain.lock.json`, or
     `wasm/build-inputs.mjs` unless intentionally changing the interpreter
     build and regenerating verified WASM/SDL artifacts and `SHA256SUMS`.
5. **Baseline verification before any merge**:
   - `npm test`
   - `npm run test:compiler`
   - `npm run test:compiler:parity` (when native interpreter binary is present)
   - `npm run test:compiler:wasm-parity` (when WASM interpreter module is present)
   - `npm run audit:corpus` (or `node scripts/audit-corpus.mjs --static` when
     runtime binaries are absent): every registered repository program and
     fixture must produce 0 unexpected failures, and any intentional change to
     `compilerRefusals` in `scripts/audit-corpus.mjs` must be reviewed and
     justified.

---

## Priority 1: External Corpus Qualification Lock Refresh

### Scope
Advance the pinned CrispBASIC supplier commit in the external corpus
qualification checkout so its automated census, host C99 builds, differential
executions, 34-target emission/build gates, and MCU simulator cold-boot gates
reflect the current `main` compiler surface (which added `COLOUR`/`COLOR`,
shared SDL replay/live streaming, compiled WASM interactive graphics, and
cross-platform artifact validation).

### Relevant Files in This Repository
- `scripts/audit-external-corpus.mjs`
- `scripts/verify-compiler-boards.mjs`
- `COMPILER.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. Update the external qualification checkout's `qualification/compiler.lock.json`
   to the current `main` commit SHA of this repository.
2. Run `scripts/audit-external-corpus.mjs` with `--build-native`,
   `--native-executable`, and `--wasm-module` against the external corpus
   manifest (`qualification/corpus.json`) to verify:
   - Zero regressions across all previously accepted programs and all existing
     fixed `expectedText` execution anchors.
   - Clean GCC C99 compilation of all newly accepted text programs (such as
     programs using `COLOUR`/`COLOR`).
3. Add deterministic, terminating, self-contained newly accepted originals to
   the external manifest's `execution` list with verified `expectedText` byte
   anchors after confirming identical completion within existing budgets on
   both native and WASM references (leaving interactive, infinite-loop, or
   unseeded-`RND` originals build-only).
4. Optionally extend `scripts/audit-external-corpus.mjs` (and its unit tests in
   `tests/external-corpus-audit.test.mjs`) to report `wasm32-wasi` /
   `wasm32-brickwright` acceptance alongside `native`, `binary64`, `pico`, and
   `arduino-uno` so interactive-graphics corpus coverage is tracked explicitly.

### Definition of Done (DoD)
- [x] External `compiler.lock.json` points to the verified compiler revision
      recorded below.
- [x] All 156 comparisons in the initial 78-execution manifest pass with 0
      failures across both native and WASM references.
- [x] External target-corpus emission (34 targets), multi-route artifact builds,
      and Pico/Uno cold-boot verifications pass in CI without relaxing flash,
      SRAM, or timeout budgets.
- [x] Qualify and merge the combined #10/#11 manifest at supplier `944b88cc`,
      preserving every earlier source identity, acceptance pair and exact
      execution outcome; all 182 comparisons and 14 required jobs pass.

### Qualified Revision and Follow-up Execution Anchors

The latest qualified external checkout is
[`b67b50688c08523987fca8b11ecacc2bbcd79d0c`](https://github.com/CrispStrobe/bbcbasic/commit/b67b50688c08523987fca8b11ecacc2bbcd79d0c),
pinning actual CrispBASIC implementation merge
[`944b88cc20b0e32944dd66f010fce2d395cec4c1`](https://github.com/CrispStrobe/crispbasic/commit/944b88cc20b0e32944dd66f010fce2d395cec4c1).
[Qualification run 46829646053](https://github.com/CrispStrobe/bbcbasic/actions/runs/46829646053)
passed all **14 jobs without retries**. Candidate
`98b1d5af17d4e0f909de08233761fe37ec127c9e`, tested PR merge
`27eba947ffc0bdcd803f6b9ab2250b1ef51e5f9c` and actual main have the same tree,
`644178d622c31424a89729115cbbd75769af3851`. The guarded normal merge retains
previous main `898943fa` and candidate `98b1d5af` as its parents.

| Qualification | Final result |
| --- | --- |
| Corpus source identities and format classifications | All 1,620 unchanged, including 1,040 UTF-8 text candidates |
| Accepted originals per native/binary64/Pico/Uno profile | 342; no earlier acceptance pair lost |
| Actual native/binary64 builds | All 684 passed |
| Exact reference/execution comparisons | All 156 earlier outcomes preserved, plus 26 new comparisons: 182 passed |
| Curated manifest | 91 executions and 86 fixed output anchors |
| Artifact-build routes | 68 actual builds across all 34 canonical targets |
| MCU cold boots | Five Pico originals booted twice; four Uno originals booted twice |
| Downloaded qualification artifacts | All 14 ZIP sizes, SHA-256 digests and CRCs verified |
| Independent artifact/content review | All 2,782 ZIP members matched; 167 target binary companions and 136 target generated-C files verified |

The [immutable private final evidence and replay instructions](https://github.com/CrispStrobe/bbcbasic/blob/fbc41695b02667b09dda8e200571454da20a70c5/qualification/results/compiler-math-anchors-20261202/final-run-46829646053/README.md)
preserve exact old/new audit receipts, manifests, independent observations,
all target/MCU receipts, authenticated artifact identities and six root-review
reports. Each audit archive's 1,368 generated-C/executable members were checked
against its receipt; the strict comparison rejects lost acceptance even when
the overall count is unchanged. The durable receipt package has 48 members and
replays without executing archived binaries. Full generated binaries remain in
the identified hosted archives. Original sources and derivatives remain private.

This integration reconciles two overlapping recent PRs. The seven #10 anchors
also appear byte-for-byte in #11, which contributes five additional originals.
The final candidate preserves both exact heads, `ec676340` and `b3ba2fe3`, as
parents, retains every earlier entry, deduplicates the shared seven and adds
the corrected vector original. GitHub marked #11 merged through ancestry when
#10 landed; both implementation source branches remain intact. The result is
13 unique additions to the original 78-program execution set.

The vector original exposed the runtime defect fixed by #53: at supplier
`8353c95b`, its one-element 2D destination succeeded in both references but
failed in both generated profiles. The correction admits any numeric
destination rank or shape with the matching element count and converts only
completed sums. Two trials in each native/WASM reference and each generated
profile pass on actual supplier `944b88cc`, matching the original 80-byte
output under unchanged five-second and one-MiB limits. Source-type,
operand-rank, inner-dimension and compact C89 boundaries remain explicit.

One finite mathematical original reaches the unchanged five-second WASM
deadline; two interactive unseeded-random games and two graphics programs
remain outside the fixed text-anchor selection. No original, expected output,
flash/SRAM limit, timeout or output budget was relaxed.

The preceding [#9 refresh](https://github.com/CrispStrobe/bbcbasic/pull/9)
merged as `898943fa52c4c70a57485ee5bd71574dad90acf6`, pinned `8353c95b`, and
passed all 14 jobs in [run 46816138206](https://github.com/CrispStrobe/bbcbasic/actions/runs/46816138206).
It raised accepted originals from 329 to 342 per profile and host builds from
658 to 684, preserving the original 78 executions/73 fixed anchors and all
156 outcomes. Its [immutable initial-refresh receipts](https://github.com/CrispStrobe/bbcbasic/blob/df2ed09cc472b8f9506e08e53f4696507750c3f3/qualification/results/compiler-refresh-20261202/README.md)
remain the final comparison's authenticated baseline. The seven-anchor
[interim #10 receipts](https://github.com/CrispStrobe/bbcbasic/blob/9bfdb036d3536a5ef90b22e6e3bb02f3d51d8fd9/qualification/results/compiler-math-anchors-20261202/interim-run-46818410996/README.md)
and #11's separate qualification remain historical evidence, not substitute
runs for the final combined candidate.

The older baseline was external `81a9aa7443e10ab0d8ab162e0675c30ac8197e71`,
supplier `38117d7cfda90e2b782a88719858b7973ed9f134`, and
[run 46700477170](https://github.com/CrispStrobe/bbcbasic/actions/runs/46700477170).
Future refreshes must continue comparing exact accepted path/profile sets;
ordinary compiler refusals outside the curated list are census results rather
than automatic audit failures. Filesystem, graphics and physical-board
execution retain their separate host/device qualification requirements.

---

## Priority 2: `PRINT` Tabulation & Spacing (`SPC`, `TAB`)

### Scope
Support `SPC(n)` (and unparenthesized `SPC primary` if accepted by BBCSDL),
`TAB(x)`, and `TAB(x, y)` inside `PRINT` (and verify whether BBCSDL permits them
in `INPUT` prompts), matching BBCSDL's column tracking, wrapping, and raw VDU
cursor-positioning bytes.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler-output.test.mjs`, `tests/compiler-output-wasm.test.mjs`,
  `tests/compiler-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Lexical preservation**:
   - Keep `TAB` in `parenthesizedKeywords` (`TAB(` is the keyword; bare `TAB`
     without `(` remains a valid scalar variable name as asserted in
     `tests/compiler-corpus.mjs`!).
   - Verify BBCSDL's exact lexical rule for `SPC` (`TSPC,'S','P','C'` is
     non-delimited in BBCSDL: check how `SPC(n)` and `SPC n` parse inside
     `PRINT`, while keeping `SPC` outside `PRINT` rejected as an invalid
     expression/statement).
2. **`PRINT` item grammar & separator interaction**:
   - In BBCSDL `TPRINT`, `SPC` and `TAB(` are print-format items (handled by
     `format(al)` in `bbexec.c`), not general numeric/string expressions:
     - Check whether `SPC(...)` or `TAB(...)` at the end of a `PRINT` statement
       suppresses the trailing CRLF (`mode |= BIT0` in BBCSDL!) even without a
       trailing `;`! Verify `PRINT TAB(5)` and `PRINT SPC(3)` with no trailing
       item against `createNativeSession()` and `createWasmSession()`.
     - Check how `SPC` and `TAB` interact with active `~` hex mode and `@%`
       field width (`cb_print_width`) for subsequent numeric items!
   - `SPC`: evaluates one integer expression (`cb_as_int32`), and if `count > 0`
     emits `count` spaces (`0x20`) through `cb_put(' ')` (advancing `cb_column`
     and triggering `cb_width` wrapping identically to BBCSDL; counts `<= 0`
     emit 0 spaces).
   - `TAB(x)` (1 argument): evaluates `x` via `cb_as_int32` (verify narrowing /
     modulo / negative behavior in BBCSDL `bbexec.c`!). Compares target column
     against current horizontal position (`cb_column` / `vcount`): if current
     column is already past `x`, emits CRLF first (`cb_newline()`), then emits
     spaces until `cb_column == x`.
   - `TAB(x, y)` (2 arguments): evaluates `x` and `y` in left-to-right order
     via checked integer conversion before emitting `VDU 31, x, y`
     (`cb_raw(31); cb_raw((unsigned char)x); cb_raw((unsigned char)y)`), and
     verify how BBCSDL updates `vcount` (`cb_column`) on `TAB(x, y)`.
3. **Compact profile (`src/compiler/compact.mjs`)**:
   - Support `SPC` and 1-arg `TAB(x)` if compact runtime tracks column position,
     or explicitly refuse `SPC`/`TAB` in `compact.mjs` with a source-mapped
     `CompileError` if column state is outside the compact runtime contract.

### Definition of Done (DoD)
- [x] `PRINT SPC(...)`, `PRINT TAB(x)`, and `PRINT TAB(x, y)` match native and
      WASM BBCSDL byte-for-byte across positive, zero, negative, and
      out-of-range arguments, trailing `PRINT TAB(x)` / `PRINT SPC(n)` newline
      behavior, `WIDTH` wrapping, `COUNT` reads, and `~` hex mode.
- [x] Bare `TAB = 17 : PRINT TAB` continues to compile and pass as an ordinary
      variable.
- [x] `SPC` and `TAB(...)` outside `PRINT` fail closed with `CompileError` at
      their exact source line and column.
- [x] Shared differential tests added to both native and WASM output suites;
      `COMPILER.md` updated; all repository suites and `audit:corpus` pass.

---

## Priority 3: `PRIVATE` Static-Local Variables in `PROC` and `FN`

### Scope
Implement BBC BASIC `PRIVATE` declarations inside `DEF PROC` and `DEF FN` for
scalars and arrays in the C99 compiler.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Placement & syntax**:
   - `PRIVATE` is valid only inside a `DEF PROC` or `DEF FN` body (outside a
     definition, diagnose `CompileError` with `code: 'syntax'`, matching
     `LOCAL`).
   - Parse comma-separated scalar names and whole-array declarations `arr()`
     (and verify in BBCSDL `bbexec.c` `case TPRIVATE:` whether `PRIVATE arr(10)`
     dimensions inline or requires `PRIVATE arr()` followed by `DIM`, or both!).
2. **Exact BBCSDL dynamic-scope + persistent-slot semantics**:
   - Consult BBCSDL `case TPRIVATE:` in `bbexec.c` and probe recursive calls
     with `createNativeSession()` / `createWasmSession()`:
     - Across separate top-level calls to `PROCfoo`, a `PRIVATE` variable
       retains the value left by the previous call to `PROCfoo`, while any
       caller/global variable of the same spelling is preserved untouched and
       restored when `PROCfoo` exits.
     - Verify recursive `PROCfoo` behavior in BBCSDL (in BBCSDL, `PRIVATE`
       copies between the named variable and a per-callsite/per-`PRIVATE`-token
       hidden variable on entry and exit — verify exact recursive behavior and
       multiple `PRIVATE` statements on different branches inside the same
       `PROC`/`FN`!).
     - Ensure `SWAP` and slice-assignment lifetime safety checks (`localizedArrays`,
       `mayWriteString`) treat `PRIVATE` arrays and strings conservatively on
       par with `LOCAL` bindings so no dangling descriptor or double-free can
       occur.
3. **Compact profile**:
   - Retain existing `PROC`/`FN` refusal in `compact.mjs`.

### Definition of Done (DoD)
- [x] Scalar and array `PRIVATE` bindings match native and WASM BBCSDL across
      repeated calls, global variable shadowing, nested/recursive calls, early
      `ENDPROC` / `= expr` returns, and string/array memory ownership.
- [x] `PRIVATE` outside `DEF` and invalid `PRIVATE` operand forms produce
      source-mapped `CompileError`s.
- [x] Shared native + WASM differential tests (including ASan/UBSan or leak-safe
      string/array churn) and `COMPILER.md` documentation landed.

---

## Priority 4: Single-Line `DEF` Pass-Through & Definition Placement

### Scope
Reduce unnecessary `definition-fallthrough` refusals for programs that place
single-line `DEF FNname(...) = expr` definitions before executable statements,
or place `DEF` blocks after unconditional `ERROR` / `STOP` (where supported),
without ever silently miscompiling multiline fallthrough.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler.test.mjs`
- `COMPILER.md`

### Requirements
1. **Verify BBCSDL `case TDEF:` execution rule**:
   - In BBCSDL, executing `TDEF` skips to `0x0D` (the end of that physical
     line). Consequently:
     - A single-line function definition `DEF FNsq(x) = x * x` (with nothing
       else on subsequent lines belonging to the definition) is skipped in its
       entirety when execution reaches its line, and execution continues on the
       following line!
     - By contrast, a multiline `DEF PROCfoo` or multiline `DEF FNfoo` placed
       before top-level statements skips only the `DEF` header line and then
       falls into the body on the next physical line, hitting `ENDPROC` (`ERR 13
       Not in a procedure`) or `= expr` (`ERR 7 Not in a function`)!
2. **Safe compiler rule**:
   - Preserve the refusal (`code: 'definition-fallthrough'`) for any multiline
     `DEF` reachable by fallthrough (preserving `tests/compiler.test.mjs`
     `'PRINT "start"\nDEF PROCfoo\nENDPROC\n'` and
     `'IF FALSE THEN END\nDEF PROCfoo\nENDPROC\n'`!).
   - Verify whether single-line `DEF FNname(...) = expr` (ending at EOL on the
     same physical line) can be safely accepted anywhere at top level because
     its runtime execution is a true no-op (`noop` skipping to EOL), and verify
     forward-call resolution when `DEF FN` appears before or after callers.
   - Also check whether top-level unconditional `ERROR code, msg` terminates
     top-level execution (`this.mainTerminated = true`) just like `END` and
     `QUIT`.

### Definition of Done (DoD)
- [x] Single-line `DEF FN(...) = expr` placement and unconditional `ERROR`
      termination behavior verified against native and WASM BBCSDL with
      differential tests.
- [x] Multiline `DEF` fallthrough remains strictly refused with
      `definition-fallthrough` (existing refusal tests in `tests/compiler.test.mjs`
      remain intact and green).
- [x] `COMPILER.md` updated to state the exact rule.

---

## Priority 5: Structured Line Control Flow (`GOTO`, `GOSUB`/`RETURN`, `ON ... GOTO/GOSUB/PROC`)

### Scope
Support intra-frame numbered-line jumps (`GOTO`, `GOSUB ... RETURN`) and
computed dispatch (`ON expr GOTO ...`, `ON expr GOSUB ...`, `ON expr PROC...`)
within the C99 (and where applicable, compact C89) compiler when targets are
statically resolvable within the same execution frame.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Static vs computed targets**:
   - In BBCSDL, `GOTO` and `GOSUB` accept constant line numbers or parenthesized
     integer expressions. Support literal integer line targets (and optionally a
     generated `switch (target_line)` dispatch table for computed `GOTO`/`GOSUB`
     within the current frame, reporting runtime `"no such line"` matching `ERR
     41` when a target line does not exist — while keeping non-existent static
     targets or jumps across `DEF` boundaries diagnosed cleanly! Note: check
     `tests/compiler.test.mjs` `'GOTO 10\n'` — a missing target line `10` in a
     1-line program must still fail or diagnose as expected by existing tests!).
2. **Frame, loop, and `CASE` stack safety**:
   - Never jump from main program code into a `DEF PROC`/`DEF FN` body or vice
     versa.
   - Properly maintain `CASE` selector temporaries (`caseValues`), `FOR` active
     frames, and `GOSUB` return-address stack (bounded or heap-backed, reporting
     `"Not in a subroutine"` (`ERR 38`) if `RETURN` executes with an empty
     `GOSUB` stack).
   - Distinguish `RETURN` statement (subroutine return) from `RETURN` parameter
     modifier inside `DEF PROC/FN(...)`.
3. **`ON expr GOTO / GOSUB / PROC ... [ELSE ...]`**:
   - Match BBCSDL `case TON:` index evaluation (`expri()`): 1-based index
     `1..N` selects the `k`-th target; for `ON ... PROC`, evaluate ONLY the
     selected procedure's argument expressions while skipping unselected calls;
     when index `< 1` or `> N`, execute the `ELSE` clause if present, otherwise
     for `ON ... PROC` raise `"ON range"` (`ERR 40`) and for `ON ... GOTO/GOSUB`
     continue to the next statement (verify exact out-of-range difference
     between `ON ... GOTO` and `ON ... PROC` in `bbexec.c`!).

### Definition of Done (DoD)
- [x] Differential parity tests against native and WASM BBCSDL covering `GOTO`,
      nested `GOSUB`/`RETURN`, `ON ... GOTO`, `ON ... GOSUB`, and `ON ... PROC`
      (including argument side-effect skipping, `ELSE` fallback, and out-of-range
      errors).
- [x] Invalid cross-frame jumps and missing static target lines are diagnosed;
      existing refusal tests in `tests/compiler.test.mjs` remain consistent.
- [x] `COMPILER.md` updated with exact supported grammar and boundaries.

---

## Priority 6: User-Defined Structures (`DIM s{...}`, `s.member`, Structure Arrays)

### Scope
Implement BBC BASIC structures in the C99 compiler, closing the single largest
remaining pure-language gap across real-world BBC BASIC programs.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Declarations (`DIM`)**:
   - `DIM s{field1%, field2, field3$, sub{x%, y%}, arr%(3)}`: structure
     instance allocation with zero/empty initialization of all scalar, array,
     and nested sub-structure members.
   - Prototype structures `DIM Proto{...}` followed by `DIM inst{} = Proto{}`
     and structure arrays `DIM items{(n%) field1%, field2$}` /
     `DIM items{(n%)} = Proto{}` (verify exact BBCSDL syntax and storage layout
     for string descriptors vs inline fixed numeric fields in `bbexec.c` — do
     NOT expose raw interpreter memory addresses; refuse `s{}` address-of or
     indirection `?`/`!`/`$`!).
2. **Member access & operations**:
   - Read and write `s.field`, nested `s.sub.x%`, array-of-structures
     `items{(i%)}.field`, and array-member `s.arr%(j%)` across assignments
     (`=`, `+=`, `-=`, etc.), `READ`, `INPUT`, `SWAP`, and `LEFT$/MID$/RIGHT$`
     slice assignments.
   - Whole-structure copy `dst{} = src{}` (deep-copying owned string fields and
     verifying compatible layout) and `SWAP s1{}, s2{}`.
   - `LOCAL s{}` and structure reference parameters `DEF PROCp(s{})` with
     dynamic-scope save/restore matching BBCSDL.
3. **Compact profile**:
   - Explicitly refuse `{` / structure declarations in `compact.mjs` with a
     clear `CompileError`.

### Definition of Done (DoD)
- [x] Scalar, string, array, and nested sub-structure members, structure arrays,
      whole-structure copy/`SWAP`, and structure `PROC`/`FN` parameters match
      native and WASM BBCSDL in differential parity suites.
- [x] String members inside structures are reference-counted/freed cleanly
      across `LOCAL`, copy, and scope exit with zero leaks or double-frees.
- [x] Raw memory layout / pointer indirection on structures fails closed with
      `forbidden-feature`.
- [x] `COMPILER.md` updated with full structure specification and boundaries.

---

## Priority 7: Whole-Array Copies, Array Arithmetic & Whole-Array `RETURN` Parameters

### Scope
Extend compiled C99 array support to cover whole-array copies (`a%() = b%()`),
element-wise whole-array expressions (`a%() = b%() + c%()`, `a%() += 1`,
`MOD(a%())`), unparenthesized scalar array arithmetic (`a%() = 2.5 * 2.5`), and
`DEF PROCp(RETURN a%())` whole-array `RETURN` parameters.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `COMPILER.md`

### Requirements
1. **Whole-array expressions (`expra` in `bbexec.c` / `bbeval.c`)**:
   - Verify BBCSDL's exact staging rule (`bbexec.c` `nestedLET` allocates a
     temporary element buffer on the stack, evaluates `expra` into that staging
     buffer, and then commits all elements to the destination array so
     aliasing such as `a%() = a%() + a%()` or `a$() = a$() + "!"` never reads
     partially overwritten elements!).
   - Preserve BBCSDL's conversion distinction between `values%() = 2.5 * 2.5`
     (where `expra` converts each operand to target element type before `*`,
     yielding `2 * 2 = 4`) vs `values%() = (2.5 * 2.5)` (scalar parenthesized
     primary yielding `6`)!
   - Support `MOD(array())` (Euclidean norm `SQR(SUM(x_i^2))` in BBCSDL — verify
     exact `TMOD` prefix behavior in `bbeval.c`!) and dot-product `.` if
     scoped, or keep matrix `.` explicitly refused until matrix multiplication
     is qualified.
2. **Whole-array `RETURN` parameters**:
   - Allow `DEF PROCp(RETURN arr%())` so dimensioning or mutating `arr%()`
     inside `PROCp` transfers/updates the caller's array descriptor on return,
     preserving reference-counted ownership for `LOCAL` vs global arrays.

### Definition of Done (DoD)
- [x] Whole-array copies, aliased self-updates, compound whole-array operators,
      `values%() = 2.5 * 2.5` vs `(2.5 * 2.5)`, mismatching array lengths/types,
      and `RETURN arr%()` match native and WASM BBCSDL in differential tests.
- [x] `COMPILER.md` updated; no regressions in existing array initializer,
      reduction, or parameter tests.

---

## Priority 8: Scoped Error Trapping (`ON ERROR`, `ON ERROR LOCAL`, `ERR`, `ERL`, `REPORT$`)

### Scope
Support structured/scoped error trapping in C99 generated programs via
`setjmp`/`longjmp` frames without leaking dynamic `LOCAL` scopes or strings.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`, `AUDITING.md`

### Requirements
1. **Runtime error state & unwinding**:
   - Map runtime failures (`cb_fail` / `cb_basic_error`) to exact BBCSDL error
     numbers (`ERR`), BASIC line numbers (`ERL` via `sourceMap` / stored BASIC
     line), and standard/custom message strings (`REPORT$` and `REPORT`
     statement).
   - `ON ERROR stmt...` (global handler, unwinding active `PROC`/`FN`
     `cb_scope` chains, `CASE` values, and `GOSUB` frames back to top-level
     before executing handler statements) and `ON ERROR LOCAL stmt...` (unwinding
     `cb_scope` back to the declaring `PROC`/`FN` frame depth and restoring the
     previous error handler on `ENDPROC` / `= expr` or `RESTORE ERROR`).
     Discarded scope saves retain their current bindings; only normal returns
     restore bindings saved before the handler checkpoint. PRIVATE sites whose
     control records are discarded remain active. See the corrected
     [scope contract](COMPILER.md#scoped-error-trapping).
   - `ON ERROR OFF` clears the active trap so unhandled errors revert to exit
     code `1` with stderr diagnostic.
   - Fatal/host limit errors (`ERR 0` / code `256` / simulation limits) must
     remain untrappable where BBCSDL treats them as non-catchable.
2. **Corpus audit coordination**:
   - Note that `interpreter:handled BASIC errors` in `scripts/audit-corpus.mjs`
     is currently a reviewed `compilerRefusals` entry (`ON`). Only remove that
     refusal entry once `ON ERROR` passes byte-exact differential comparison on
     that fixture across both native and WASM profiles, and update `AUDITING.md`
     accordingly.

### Definition of Done (DoD)
- [x] `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`, `ERR`, `ERL`, `REPORT`, and
      `REPORT$` match native and WASM BBCSDL across user `ERROR`, division by
      zero, overflow, type mismatch, and nested `PROC`/`FN` unwinding.
- [x] Zero memory leaks when unwinding across `LOCAL` strings and `LOCAL`
      arrays.
- [x] `scripts/audit-corpus.mjs` and `AUDITING.md` updated and passing 100%.

---

## Priority 9: Extended Compiled Graphics Queries & Native Desktop Compiled Graphics

### Scope
Complete the compiled graphics query surface (`POS`, `VPOS`, `GET(x, y)`,
`WIDTH(string$)`) on WASM graphics targets and optionally provide a native SDL
host runner for compiled desktop applications.

### Relevant Files
- `src/graphics-protocol.mjs`, `docs/compiled-graphics-abi.md`
- `src/compiler/index.mjs`, `src/compiler/runtime.mjs`
- `src/sdl-stream.mjs`, `src/compiled-wasm-session.mjs`
- `GRAPHICS.md`, `PLATFORM-SUPPORT.md`, `COMPILER.md`

### Requirements
1. **WASM graphics ABI extensions**:
   - Add typed request opcodes in `src/graphics-protocol.mjs` and
     `docs/compiled-graphics-abi.md` for text cursor column `POS`, text cursor
     row `VPOS`, screen-character readback `GET(x, y)` / `GET$(x, y)`, and
     font-metrics pixel width `WIDTH(string$)`.
   - Ensure each request flushes preceding VDU bytes so cursor/character/font
     state reflects all prior `PRINT`, `VDU`, `MODE`, and `TAB` commands.
   - Keep non-graphics targets diagnosing `unsupported-graphics-target` (never
     returning dummy `0` values).
2. **Optional native compiled SDL host**:
   - Allow `native` compiled programs opting into graphics to run against the
     pinned local SDL host process (via a clean pipe/mailbox bridge matching
     `docs/compiled-graphics-abi.md`) without embedding interpreter parser/eval
     code in the compiled binary.

### Definition of Done (DoD)
- [x] `POS`, `VPOS`, `GET(x, y)`, `GET$(x, y)`, and `WIDTH(string$)` pass
      browser differential tests across Chromium, Firefox, and WebKit against
      full SDL BASIC at the PR #32 revision recorded below.
- [x] Non-graphics targets continue to fail closed with
      `unsupported-graphics-target`.
- [x] `docs/compiled-graphics-abi.md`, `GRAPHICS.md`, and `COMPILER.md` updated
      in the existing emitter/host changes.
- [x] Integrate PR #32 through #49 after its current-head general WASM and
      dependent platform checks pass, and verify the resulting main tree
      (`8353c95b`, tree `272b4243`).
- [x] Implement the native C99 pipe transport and pinned SDL provider; verify
      real Linux x64 rendering, readback and controlled cleanup locally in #48.
- [x] Qualify combined #49 through all 26 selected hosted jobs, including
      Linux ARM64 and both macOS native compiled-SDL executions.

### Qualified Combined Revision

PR #49 candidate `fbb72e4112008d6fdbc405d85a16a6e5254924c2` passed the complete
26-job gate and merged as `8353c95b4faad6765332f9aaf2a93e8ca8860235`, preserving
the exact tested tree `272b4243699799d60e744c80dd93976f13283e1c`. The selected
runs are [CI](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305522),
[ARM CPU](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305489),
[SDL](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305599) and
[Windows WASM](https://github.com/CrispStrobe/crispbasic/actions/runs/46792305537).
The [final receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
preserve the successful retries and prior failures. This establishes the
combined supplier; downstream adoption still requires its own gates.

### Historical Browser Revision

[Full SDL run 46718354853](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354853)
passed all seven jobs at PR #32 head
`b8458b77f98d3f033d7e4c0129416323c2a45b36`. Each of Chromium, Firefox and WebKit
passed 14 interaction tests. Each browser verified both `wasm32-wasi` and
`wasm32-brickwright`, with 44 host-query and 44 compiled-query assertions per
target and identical reference/generated output hashes. The run's synthetic
merge `c80ea7e9` has the same tree as the PR head (`96fa4e0d`).

Artifact `15539137800` was downloaded and verified: 2,673,927 bytes, ZIP CRC
valid, SHA-256
`4861e0e227680e916e5c0f5c30264281cfe0c3d360b4ee6a657060e210f62c05`.
Every receipt's source fingerprint matches that head. The existing ARM CPU
and Windows WASM runs also succeeded. A temporary combination with main
`ae996ea` passed 380 source/package tests and 28 workflow tests, with no
skips. The general CI run was subsequently cancelled, including its WASM
job, and its dependent compiler jobs did not execute. These historical checks
do not establish complete current-base qualification or a merged host change.

[Preserved audit, browser receipts and integration-test logs](https://github.com/CrispStrobe/crispbasic/tree/4501aaa1d15a5dd997003df7fd77dee69f2573c8/validation/graphics-query-audit-20261201)
record the original artifact hashes and historical tested base. The successful
hosted runs identify base `3eafeb8e`; they do not qualify a later integration
base automatically.

---

## Priority 10: SDK Target Corpus Gate, Desktop Distribution & Consumer Adoption

### Scope
Close the remaining platform-qualification, desktop-packaging, and downstream
consumer integration items documented in `PLATFORM-SUPPORT.md`,
`ACK-INTEGRATION.md`, and `BRICKWRIGHT.md`.

### Relevant Files
- `src/compiler-sdk-targets.mjs`, `src/compiler/sdk-boards.json`,
  `scripts/build-sdk-target.py`
- `src/sdl-native-targets.mjs`, `scripts/build-sdl-desktop.mjs`,
  `src/bundle-sdl.mjs`
- `ACK-INTEGRATION.md`, `BRICKWRIGHT.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. **SDK board target-corpus verification — completed**:
   - [External corpus PR #8](https://github.com/CrispStrobe/bbcbasic/pull/8)
     added the `pico` flash route and all 7 SDK board targets (`microbit-v2`,
     `esp8266`, `stm32`, `pybadge`, `esp32`, `esp32-c3`, `esp32-s3`) to the
     previous 26 routes. The gate now requires 68 actual builds from two
     unchanged originals across all 34 registered targets.
   - Complete firmware/ELF/project/board companions, artifact sizes and
     SHA-256 digests, exact SDK flash/RAM budgets, and Pico ELF/BIN memory
     layout are checked before a successful build is recorded. Preserve
     these checks when refreshing the compiler lock.
   - The latest qualified compiler and successful 14-job run are recorded
     under Priority 1. Artifact builds, selected host execution, MCU
     simulation and physical-board execution remain separate evidence;
     this gate does not claim physical-board qualification.
2. **Native Windows ARM64 SDL & macOS signing**:
   - Add a `windows-arm64` full SDL runtime build/bundle path (built from
     pinned SDL2/SDL2_ttf/SDL2_net sources with LLVM-MinGW `aarch64-w64-mingw32`)
     alongside a dedicated Windows ARM64 execution gate.
   - Add optional Developer ID signing and notarization configuration hooks in
     `scripts/build-sdl-desktop.mjs` / release workflows while keeping ad-hoc
     signing as the deterministic CI default.
3. **Downstream consumer adoption & ACK dialect boundary**:
   - Advance the pinned CrispBASIC supplier revision in the downstream editor
     checkout, re-stage `static/crispbasic/` with `package:crispbasic:check`,
     and verify all editor/circuit/CAD integration gates.
   - Complete the unchecked items in `ACK-INTEGRATION.md`: keep BBC BASIC and
     ACK BASIC profile choices explicit, preserve authored source across
     profile switches, diagnose BBC-only constructs (`PROC`, `FN`, VDU, portable
     pins) cleanly when ACK BASIC is selected, and never route CrispBASIC C99 /
     binary64 builds through ACK's C89 frontend unless an explicit C89/ACK
     target profile is selected and qualified.

### Definition of Done (DoD)
- [x] All 34 registered targets have automated artifact-build coverage in CI,
      with build vs emulator vs hardware evidence reported separately
      (compiler `944b88cc`, external run `46829646053`).
- [x] `windows-arm64` SDL bundle passes PE validation and native execution on
      Windows ARM64 CI; PR #31 is merged. Optional macOS signing/notarization
      configuration is implemented, without claiming a public notarized release.
- [x] Downstream consumer pins updated to `944b88cc` through merged #2073,
      with passing integration/browser suites, both selected hosted gates and
      the verified `ACK-INTEGRATION.md` boundary checklist. Actual consumer
      main `342c7cc1` retains the tested tree and preserved repair histories.

---

## Next-Wave Roadmap (v2 — Release Preparation and Follow-up)

The implementation and qualification checklists for Priorities 1–10 above
are complete within their recorded scopes: supplier `944b88cc`, external
corpus `b67b5068`, consumer integration `342c7cc1`, and Markdown-only
follow-through `7039cfc`. The distinct hosted gates and remaining platform,
distribution and hardware boundaries in Current Status still apply. The
items below define the next independent work lanes. Every Global Invariant
(clean-room `BSD-3-Clause` compiler boundary, no silent no-ops, multi-profile
discipline, lockfile immutability, and full differential qualification)
continues to apply.

### Priority 11: Qualified Release Cut (`v0.2.0`)
- **Preparation in #63**: `npm run verify:release` checks the actual npm dry-run
  inventory against package exports, binary entry points and required legal/docs
  files. It enforces valid SemVer and an explicit requested changelog version,
  rejects build/cache/environment files and runs without npm lifecycle hooks.
  The gate is registered in `npm test`; it does not establish a built, published
  or signed release. Version bump, hosted asset staging and tag publication
  remain unchecked below.
- **Scope**: Bump `package.json` from `0.1.0-dev.8` to `0.2.0` (or the chosen
  pre-release/release version), finalize `CHANGELOG.md` release date and
  qualified commit/artifact references, verify `npm pack --dry-run` and all
  baseline/hosted gates, and publish an annotated Git tag.
- **DoD**:
  - [ ] `package.json` version and `CHANGELOG.md` updated and merged on `main`.
  - [ ] Release dry run stages and verifies the intended assets and checksums
        without publishing, following [.github/README.md](.github/README.md#cutting-a-release).
  - [ ] All required hosted qualification gates green on the tagged commit.
  - [ ] Annotated tag created and verified against published package metadata.

### Priority 12: Structured BBCSDL Binary `PRINT#` / `INPUT#` File Records
- **Implementation status**: the native opt-in record codec and its reviewed
  repairs are preserved through merged #63/#65. Do not recreate #57. The
  checklist below is retained as explicit replay scope for a new release or
  consumer adoption; current source support does not repin either consumer.
- **Scope**: Extend opt-in `--allow-file-io` (`native` only, strictly refused
  by default) to support the pinned native BBCSDL default on-disk `PRINT#` and
  `INPUT#` format: untagged five-byte numeric records and forward string bytes
  terminated by CR. File encoding is separate from the compiler's arithmetic
  profile. Alternate 64-bit/80-bit numeric record modes selected through
  unsupported OS commands such as `*FLOAT64` remain outside this lane. Cross-read files
  written by native BBCSDL and generated C in both directions.
- **DoD**:
  - [ ] Differential byte-for-byte interoperability tests where BBCSDL writes
        with `PRINT#` and compiled C reads with `INPUT#`, and vice versa, under
        ASan/UBSan.
  - [ ] Numeric rounding/range, byte strings, EOF/truncation, destination
        conversion and argument-evaluation order match the native reference.
  - [ ] Preserve the current 256-byte stream cache contract across mixed
        byte/record operations, other open channels, explicit termination and
        unhandled errors. Re-run the unchanged failing cases preserved in
        [the historical record-codec checkpoint](https://github.com/CrispStrobe/crispbasic/tree/48bb900f9379241d833dd0f4a91d1dcb4f263552)
        before claiming that earlier incompatibility resolved.
  - [ ] Default builds and non-`native` targets continue to refuse `PRINT#` and
        `INPUT#` with `unsupported-file-io`.
  - [ ] `COMPILER.md` updated with exact binary record compatibility rules.

### Priority 13: Source-Level Debugging & Stepping Protocol
- **Shared continuation**: [SC06](docs/ack-em-roadmap.md#sc06) owns the
  cross-language debugger contract and the separate EM/WASM/interpreter
  adapters. Preserve the implemented native slice and route new work through
  that scoped lane instead of creating a second competing protocol.
- **Scope**: Define an explicit, clean-room source-level debugging/stepping
  protocol (breakpoints by physical/BASIC line, step-over/step-into, read-only
  variable inspection, and clean cancellation) across the WASM/native session
  boundary without perturbing normal non-debug execution performance or
  determinism.
- **Implemented initial slice**: the POSIX native C99 protocol in #60 supports
  physical-line breakpoints, PROC/FN step/next/step-out, exact scalar snapshots
  and bounded cancellation, including scoped-error depth restoration and
  cooperative flushing of managed file records. Debugging is an explicit
  boolean option and has public package entry points. Disabled debugging
  preserves generated C byte-for-byte; the new tests run in `test:compiler`.
  The local full-strength LeakSanitizer run encounters the execution host's
  ptrace incompatibility before debugging starts. Address/UB diagnostics and
  independent ownership checks are recorded separately; they do not replace
  the unchanged required hosted sanitizer execution.
- **CLI follow-up in #63**: `crispbasic debug` adds scripted and interactive
  commands, exact scalar watches and bounded JSON transcripts. Runtime failures
  propagate their exit codes, an expired session releases the command prompt,
  and cancellation cleans up build files and owned processes. The public CLI
  path and its output-pipe cancellation share the existing session cleanup.
- **BASIC-line continuation**: `setBreakpoints(lines, {lineKind: 'basic'})`
  and CLI `--line-kind basic` select BASIC source numbers in `1..65279`.
  The existing physical-line default and wire command remain unchanged.
  Both modes replace the same 64-slot set and use the existing hook locations;
  the events retain both source coordinates. This is native compiler debugging;
  the WASM/interpreter debugger boundary remains separate.
- **Native cooperative pause (2026-12-05)**: the POSIX session API accepts a
  pause during continuous execution or a pending step. Existing statement
  hooks supply both source coordinates and the current call depth. Tests cover
  a non-returning PROC, scalar inspection, resume, concurrent breakpoint/step
  stops and a program exiting with its own diagnostic before another hook.
  The interactive CLI also preserves the current session and its 64 existing
  entries when the user exceeds a watch or breakpoint limit. See the
  [native protocol and API](docs/debug-protocol.md#session-api-and-state).
- **DoD**:
  - [x] Document the native protocol, public API and exact capability limits in
        `ARCHITECTURE.md` and `docs/debug-protocol.md`.
  - [x] Register native host/compiled regressions for breakpoints, stepping,
        scalar snapshots, malformed transport and clean cancel/dispose.
  - [x] Implement native BASIC-line selection in #64 with shared-set replacement,
        strict source-number bounds, CLI/source-map support and independent
        execution checks. Physical commands and non-debug runtime exports
        remain byte-identical to #63; older executables reject the new command.
  - [x] Complete the combined current-head/current-base hosted gate, including
        the unchanged full-strength sanitizer test on supported native hosts.
  - [x] Qualify the BASIC-line continuation through #65's fresh 26-job gate,
        retaining physical-line compatibility and source mapping.
  - [ ] Add and qualify the separate WASM/interpreter debugger boundary;
        do not infer those capabilities from the native compiler implementation.

### Priority 14: Deferred ACK C89 Profile & Next-Wave Corpus Compatibility
- **Scope clarification**: the existing compact C89/ACK machine routes are
  implemented. New first-class EM targets belong to
  [EM03](docs/ack-em-roadmap.md#em03), and the richer runtime/direct backend
  to [EM04](docs/ack-em-roadmap.md#em04); neither is a silent broadening of
  this profile. Reconcile open #68–#70 before modifying their emitter,
  ownership or standalone-WASM surfaces.
- **Merged continuation error-line correction in #65**: independent review
  of #64 preserved a numbered expression split after `DIV`, including a blank
  physical record. Both pinned interpreters report `ERR=18, ERL=70`; both
  original compiler profiles report `ERR=18, ERL=20`, with debugging disabled
  or enabled. The exact source remains unchanged in the regression suite.
  The candidate synchronizes BASIC error records with the existing physical
  evaluation cursor, including lookahead, early argument failures, conversion,
  array operations and caller/callee transitions. DATA failures retain their
  DATA record; successful reads restore both cursor coordinates. Debugger
  hooks, ordinary runtime code, source preparation and compact C89 remain
  unchanged. Nontrapping continuation programs retain byte-identical C.
  The complete current-head/current-main gate passed before the #65 merge
  recorded in Current Status.
- **Merged error-identity correction in #66**: all nine original full probes
  are preserved byte-for-byte. Negative `SQR` now reports 21 / `Negative root`;
  negative array bounds report 10 / `Bad DIM statement`; excess initializers
  report 16 / `Syntax error`; invalid DIM axes report 15 / `Bad subscript`;
  numeric DATA such as `SQR(-1)` resolves an un-tokenized, never-created array
  name and reports 26 / `No such variable`. The existing cursor-only regressions
  remain alongside the full anchors. The lookup correction distinguishes
  unknown reads from present null bindings, including LOCAL restoration,
  formals, PRIVATE, RETURN and failed destinations/DIM. It preserves early
  failure before index effects and later successful READ cursor restoration.
  The candidate also releases rejected owned SQR arguments and retained
  array-expression destinations on capacity errors; independent allocation
  counts remain stable between one and 25 caught failures. All 63 fixed
  programs execute in both profiles in the portable suite, explicitly selected
  by both Windows compiler jobs. Native/WASM reference comparisons and separate
  sanitizer/ownership tests retain their existing gates. Baselines and later
  evidence are kept on `evidence/error-identity-parity-20261202`; source
  branches are checkpoints within #66, not additional integration candidates.
- **Merged December 3 array/DATA continuation (#67)**: starting from qualified main `327213a`,
  `work/array-error-parity-20261203` composes the runtime and DATA checkpoint
  branches. String DIM bounds/query axes and ordinary/member-array subscripts
  now raise error 6 and release rejected strings; incompatible re-DIM raises
  error 10 without replacing the live shape or values. Too few/many element
  subscripts preserve their exact separator errors and evaluation order.
  Unknown arrays in SWAP, DIM queries, reductions and whole-array operands
  preserve their context-dependent error identities, name existence and early
  failure before index/axis effects. A continued undefined write advances to
  its first subscript token before error 14 without evaluating that expression.
  Failed whole-array operands release the staging buffer, staged strings and
  retained destination without committing a partial result.
  Numeric DATA defers malformed-primary/grouping failures until READ reaches
  them, preserving earlier variable/arithmetic/type failures. DATA-owned
  operands join the existing pending cleanup only when required, including
  composition with staged structure-array calls. The original failing sources
  remain byte-identical; 140 new fixed programs accompany native/WASM reference,
  portable native/Windows and sanitizer/ownership checks. Its own complete
  26-job current-base hosted gate passed before the merge `d9d2bca` recorded
  in the active intake. Those results do not qualify the newer continuation trees.
- **Present-null binding continuation**: whole-array SWAP now exchanges
  existing null bindings while checking declared types, retaining values and
  transferring complete descriptors. Both-null and self swaps work; unknown
  names preserve their earlier context-dependent failures. A present-null
  left matrix operand reports error 16 and the right operand's closing record,
  with staged values and the retained destination released before error
  transfer. Failed declarations/writes, PRIVATE and RETURN-created bindings
  are covered. The separate bare LOCAL marker retains its previous behavior;
  independent review caught and corrected an overbroad initial implementation.
  All six safe original sources remain byte-identical. Thirty-nine fixed
  programs run in native/WASM reference, portable/Windows and sanitizer suites;
  repeated-error allocation checks and all 34 target boundaries are retained.
- **Preserved residuals outside this continuation**: bare-LOCAL left-dot and
  some right-null-dot programs fault in the native reference and report 6 in WASM; they remain
  evidence, not successful parity anchors. Numeric DATA now reads a bare decimal point as real zero,
  including arithmetic and subsequent READ cursor behavior. Both pinned
  interpreters cover signed zero and exponent-range differences. The IDE
  branch handles digit-led incomplete exponents (`1E`, `1E+`) in
  [`878a034`](https://github.com/CrispStrobe/crispbasic/commit/878a03414be89a953ca27e5a0a300d8410acb369). Unclosed array
  operands retain their earlier first-error differences. Empty whole-array
  DATA and continued SWAP retain their explicit compile refusals. Original
  sources and unchanged-baseline comparisons remain in independent review.
  No complete array/DATA error parity claim is made. The observed unstable
  reference string state after initializer overflow must not become a fixed
  garbage-byte anchor.
- **Ordinary-call ownership correction**: independent review of #68 preserved
  `PROCtake(STRING$(128,"x"),1 DIV 0)` inside a repeatedly called LOCAL error
  handler. Both interpreters complete, but main `d9d2bca` and #68 retain 4
  allocations after one failure and 76 after 25 in both generated profiles.
  The ordinary-call continuation now selects pending cleanup for all nonempty
  user-defined parameter lists; the exact original retains 1 allocation after
  either run. Separate return staging fixes the preserved 2/26 copyback leak,
  including abandoned FN strings and whole-array descriptors. Callee handlers
  expire before copyback while the call frame remains available for ownership
  cleanup; result-expression errors still run under the callee's handler.
  Forty-one fixed programs cover the entry and return boundaries. This repair
  still requires the composed candidate's complete hosted gate.
- **Expression-temporary ownership correction in #74**: the exact
  `inside-argument-expression-residual.bas` source remains unchanged. #72's
  call-entry cleanup reduced its live allocations from 3/51 to 2/26 after
  one/25 caught failures; the new sibling-expression cleanup produces 1/1
  in both numeric profiles. Binary operands and multi-argument builtin
  values remain on the existing pending-cleanup chain until the operation
  consumes them, including nested LOCAL handlers, rethrows and aliases.
  Existing conservative FN result analysis omits binary guards only when
  both operands are proven numeric. Thirty-seven independent fixed programs
  cover the repair, with native/WASM references, portable executions and
  ASan/UBSan plus explicit allocation accounting. The exact caught runtime
  message `number required` now maps to error 6 / `Type mismatch`, preserving
  early argument checks and continued source records; unhandled diagnostics
  are unchanged. Generated bodies/source maps remain unchanged for the
  recorded nontrapping and numeric controls after accounting for that one
  intentional runtime mapping line. Complete hosted qualification is required.
- **Consuming-value continuation**: the exact `ABS(STRING$(128,"x"))`, nested
  unary, `CHR$` and owned-FN numeric-assignment counterexamples are unchanged.
  The `483704f` composition reduces their live allocations from 2/26 on
  `589d3ce` to 1/1 in both profiles. Unary rejection consumes its input;
  potentially owning builtin arguments and ordinary/compound stores use the
  existing pending chain. SQR keeps its existing consuming cleanup, while
  borrowed inspectors and staged-call/RETURN ownership remain unchanged.
  Fixed native/WASM reference, portable/Windows, sanitizer/accounting and
  actual compiled-WASM cases preserve aliases, completed copybacks, nested
  recovery and source records. Complete current-head/current-main hosted
  qualification remains required.
- **Historical ownership and parity residuals (addressed in #87 above)**: statement-level numeric
  conversion such as `COLOUR STRING$(128,"x")` still retains 2/26 allocations
  on both baseline and candidate, in both profiles. Both references complete
  its unchanged caught-error loop. Separately, `VAL(STRING$(6000,"9"))` does
  not enter the native reference handler but raises error 20 in WASM; the
  sources and actual results are preserved separately from portable anchors.
  No complete leak-free expression/runtime or numeric parity claim is made.
- **Scalar-structure ownership continuation**: the original failing later
  argument in `PROCtake(s{},FNread)` is preserved byte-for-byte, together with
  the earlier allocation evidence on `327213a` and #67. The corrected caller
  and callee select the existing pending cleanup for scalar structure
  parameters, releasing saved formals and evaluated actuals when argument
  evaluation or reverse binding fails. Normal RETURN copyback, earlier
  side effects, partial reverse bindings and handler checkpoints keep their
  reference behavior. This repair requires the composed candidate's complete
  hosted gate before integration; it does not close the other residuals above.
- **Windows qualification repair in #63**: the preceding #60 Windows x64 run
  recorded eight real access violations in caught file-error fixtures. Native
  MinGW x64 trapping programs now select the supported plain-C jump mode before
  headers, retaining CrispBASIC's explicit scope/ownership cleanup. New native
  execution regressions cover both numeric profiles at `-O0`, `-O1` and `-O2`
  and are required in both Windows compiler jobs. The existing failing anchors
  are unchanged. The isolated jump-mode change leaves nontrapping and non-native
  C byte-identical; the separate error-scope correction below changes the shared
  C99 runtime. The upstream MinGW saved-frame regression remains the recorded
  diagnosis lead; the current #63 Windows jobs now pass with this repair.
- **Error-scope compatibility correction in #63**: discarded LOCAL and parameter
  snapshots release saved ownership while retaining the current values, and
  discarded PRIVATE control records keep their declaration active. The original
  nested string/array program remains unchanged and is anchored by both
  interpreters. Same-frame, caller, formal, PRIVATE, rethrow and ordinary-return
  cases distinguish the error checkpoint from normal scope restoration.
  Invalid `RESTORE ERROR` is checked before modifying the handler chain, with
  each interpreter profile's error behavior and the exact discarded-checkpoint
  regression preserved.
- **Candidate correction: repeated structure `DIM`**: a separate reduced program
  with `PRIVATE a{}`, repeated `DIM a{text$}` and `a.text$+="x"` prints `x`,
  then `xx` in both interpreters; the former compiler printed `x`, then `x`.
  The candidate now preserves existing contents and aliases on compatible
  repeated declarations. Changed fields, ranks, bounds and incompatible
  prototype identities raise error 10 without replacing the live object.
  Construction temporaries join the existing pending-ownership cleanup before
  member expressions run. Native/WASM differential suites, all 34 target
  boundaries and independent ASan/UBSan allocation checks cover the repair. The exact
  [four-route counterexample](https://github.com/CrispStrobe/crispbasic/blob/452674c309abf0adca61b3596e07d6e3e4b7812a/validation/debug-release-followthrough-20261202/private-struct-repeat-dim.json)
  is retained. The error-scope structure fixture dimensions once to isolate
  scope behavior from this separate construction defect.
- **Structure layout call boundary**: independent review found a preexisting
  mismatch when a user-defined FN runs during member-layout construction,
  including member-array bounds and nested prototype-array indexes. Even a
  constant-returning FN can corrupt the pinned interpreter's metadata; other
  preserved probes fault in both references. The candidate refuses these calls
  with a source-mapped diagnostic. Ordinary bounds and builtins remain supported,
  as do qualified FN calls in outer structure-array dimensions and root
  prototype selection. Original unsafe programs remain in refusal tests and
  oracle evidence; no interpreter crash is treated as a successful comparison.
- **Candidate correction: duplicate PRIVATE string entry binding**: a declaration
  such as `PRIVATE s$,s$` with a nonempty caller binding can raise `Incorrect
  arguments` (31) in both references before the body, while pre-correction
  compiled profiles continue. Empty/undefined caller strings are
  accepted, so simply rejecting duplicate names would break valid behavior.
  The candidate stages caller strings in reverse declaration order before
  installing cached values, preserving partial state and active-site behavior
  when entry fails. Native and WASM PRIVATE suites each pass 51 comparisons;
  30 core checks preserve ASan/UBSan and constant live-allocation counts.
  Independent review adds 30 executions across both references and both
  compiled profiles, with and without address/UB sanitizers. The
  [six-route baseline](https://github.com/CrispStrobe/crispbasic/blob/754c38edf618bb18e51674ab2edde5167883368d/validation/debug-release-followthrough-20261202/duplicate-private-baseline.json)
  contains no error handler and proves this is an existing entry-binding issue.
  Both that source and the original caught-error observation remain verbatim
  in the regressions; neither is replaced with a reduced passing fixture.
- **Scope**:
  1. If an ACK C89 compiler target profile is adopted downstream, qualify an
     explicit C89/ACK profile in `src/compiler/` without weakening existing C99
     or compact C89 guarantees (`ACK-INTEGRATION.md`).
  2. Expand pure-language corpus acceptance where BBCSDL semantics are exact
     and portable (for example, safe continued-line `ON` / `IF` subsets or
     additional portable builtins identified by the external corpus census).
- **Initial implementation**: #59 and its #60 reconciliation cover bare `IF`
  evaluation and the native C99 wall-clock string. Shared native/WASM condition
  fixtures and independently anchored native clock tests accompany the exact
  target boundary. The portable fixed-anchor tests are selected explicitly in
  both Windows compiler jobs as well as `test:compiler`. Trapped errors after
  successful function returns restore the caller's BASIC record; failures
  inside the function retain the callee's record. The ACK C89 profile and
  downstream corpus pin remain separate.
- **DoD**:
  - [ ] Each added construct passes native + WASM differential parity suites
        and ASan/UBSan leak checks with zero regressions on existing refusal
        boundaries.
  - [ ] External corpus qualification lock refreshed cleanly with zero
        regressions across all existing anchors and all 34 target routes.

## Priority 15: Explicit compact ACK EM targets (EM03)

**Owner:** CrispBASIC; **prerequisites:** ACK's EM01 contract, SC01 metadata,
existing compact language/target guarantees and current-PR reconciliation.
The detailed [EM03 scope and acceptance](docs/ack-em-roadmap.md#em03) is
authoritative for this new lane.

The initial EM44 implementation from #73 exports readable `.e`, links that
same module with ACK's C runtime into `.em`, and compares real `em_int`,
linux386 and host-C executions. Its separate installer pins ACK
`13eee468bcae3f8374efb3413ed8f4cd4b340a1b`; the older compact C-target pin
remains unchanged. #74 preserves this pilot and addresses its invalid-image
and partial-publication failures. The broader corpus, provider, packaging,
EM22 and browser requirements below remain explicit acceptance work.

- [ ] Reuse the compact C89 lowering with a neutral console adapter; add
      explicit EM44 emission, real assembly/linking and full-runner execution.
- [ ] Preserve checked signed32, source maps, current static/GOSUB limits and
      positioned refusals. Compare actual artifacts with host C and independent
      anchors, including arithmetic, arrays, byte I/O and failing executions.
- [ ] Reject wrong providers, unresolved or truncated images and mismatched
      word/pointer/runtime profiles before replacing an output.
- [ ] Add and qualify EM22 separately with its smaller address/stack budgets.
      A compact-EMVM route requires its own opcode/runtime admission.
- [ ] Record the exact ACK/runtime pin and complete shipped browser stages
      through EM05/SC07. An emitted EM file alone is not a runnable application.

## Priority 16: Shared lowering and rich direct EM runtime (EM04)

**Owner:** CrispBASIC, with ACK runtime/ABI support; **prerequisites:** EM01,
EM03, SC03/SC07 and exact-wide-integer support from W64-1 or qualified helpers.
See [EM04](docs/ack-em-roadmap.md#em04).

- [ ] Extract common semantic lowering for evaluation order, dynamic bindings,
      owned temporaries, normal/error cleanup and source positions while
      preserving existing C output where behavior is unchanged.
- [ ] Add a direct EM emitter and qualify rich strings, arrays, structures,
      PROC/FN/LOCAL/PRIVATE/RETURN, DATA/input and exact ERR/ERL/REPORT$ in
      bounded slices. Preserve and adopt #68–#70 instead of rewriting their
      fixes, and retain later residuals as independent controls.
- [ ] Preserve exact tagged signed64 integers and binary64 behavior; C89
      syntax conversion or a direct emitter cannot substitute for missing
      arithmetic/runtime support. Define extended precision separately.
- [ ] Compare actual EM executions with independent fixed anchors, current
      C output and the matching BBCSDL references, including resource and
      ownership failures. Unsupported cells remain explicit refusals.

## Priority 17: Shared infrastructure and consumer delivery (SC01–SC08, EM05–EM06)

**Owners:** each supplier owns its implementation; Brickwright and the external
corpus own their consumer gates. The linked tasks include prerequisites,
negative controls and completion evidence; they are scoped work, not new
claims about current packages.

| Task | CrispBASIC continuation |
| --- | --- |
| [SC01](docs/ack-em-roadmap.md#sc01) | Version target, profile, ABI, resource and evidence metadata; reconcile ACK/Cowgol references without collapsing logical boards into executable targets |
| [SC02](docs/ack-em-roadmap.md#sc02) | Share console/time/GPIO/graphics/session conformance and fresh-state/cancellation rules through language adapters |
| [SC03](docs/ack-em-roadmap.md#sc03) | Share semantic regression vectors and comparable benchmarks; separate host-C/reference parity from emitted-artifact execution |
| [SC04](docs/ack-em-roadmap.md#sc04) | Authenticate providers, stage outputs, preserve prior files on failure, reproduce builds and execute relocated extracted packages |
| [SC05](docs/ack-em-roadmap.md#sc05) | Inventory default/optional/reference tools and linked payloads; replace remaining default copyleft dependencies with qualified permitted alternatives |
| [SC06](docs/ack-em-roadmap.md#sc06) | Extend the existing debugger into shared source-stepper contracts and separately qualified EM/WASM/interpreter hosts |
| [SC07](docs/ack-em-roadmap.md#sc07) | Bind receipts to actual source and artifact execution; refresh supplier/corpus/editor pins only through independent consumer qualification |
| [SC08](docs/ack-em-roadmap.md#sc08) | Generate current support/status from catalogs and receipts, keeping historic evidence and planned features distinct |
| [EM05](docs/ack-em-roadmap.md#em05) | Deliver all browser compiler/assembler/linker/runtime stages and run the exact package in production workers/editor |
| [EM06](docs/ack-em-roadmap.md#em06) | Qualify selected native outputs and explicit mixed-language ABI wrappers, including memory and ownership limits |

## Priority 18: ACK 64-bit support and CrispBASIC adoption (W64-1–W64-4)

**Owners:** ACK owns arithmetic/toolchain helpers (W64-1), separately versioned
word/pointer/address models (W64-2) and native backends (W64-3); CrispBASIC owns
its language/runtime and consumer-facing adoption (W64-4). See
[the local adoption scope](docs/ack-em-roadmap.md#w64-4) and the
[canonical ACK roadmap](https://github.com/CrispStrobe/ack/blob/2612c9cf4bfbfa1fa141f4253556fedfd5f61237/doc/SHARED-TOOLCHAIN-ROADMAP.md).

- [ ] Adopt exact signed/unsigned64 arithmetic, constants, conversions and
      formatting without narrowing BBC values or changing the compact signed32
      profile. Validate values above 2^53 through computation and transport.
- [ ] Keep wider values, wider pointers/addresses and native 64-bit output as
      separate named capabilities. Reject mixed-model objects/runtime archives
      and qualify descriptor layout, alignment, overflow and memory limits.
- [ ] Qualify ACK's delivered Linux x86-64/AArch64 output first; macOS and
      Windows formats, startup, ABI and distribution remain separate gates.
      Prioritize macOS ARM64 for Apple support, then Intel macOS; Windows
      x64 and ARM64 each need their own PE/runtime qualification. Existing
      C99 desktop release work does not depend on these new ACK backends.
- [ ] Repeat semantic/artifact/debugger/package/editor checks on each adopted
      model. Do not advertise all-target 64-bit support from a hosted compiler
      build or from an existing 64-bit C99 value alone.

## Priority 19: Integrated EM44 and desktop delivery milestone

**Owners:** CrispBASIC compiler/runtime/release maintainers; ACK owns its
toolchain and runners; each corpus/editor consumer owns adoption.
**Prerequisites:** current #74 integration and preserved semantic regressions,
SC01 capability contracts, SC03 anchors, SC05 dependency dispositions and
SC07 exact-source qualification. The
[detailed milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone)
is the acceptance contract; reuse its existing canonical IDs.

- [ ] **EM03:** complete EM44 corpus, actual exported-EM link/run, source-map,
      provider identity and failure/output-preservation gates. Package and
      execute the exact ACK/runtime pin from a relocated installation. Add
      EM22 only with separate address/stack/helper and capacity evidence.
- [ ] **SC04/SC05/SC07:** deliver versioned SDK/tool/runtime/sample-app assets
      for Linux x64/ARM64, macOS ARM64/x64 and Windows x64/ARM64. Qualify fresh
      installation, relocation, declared dependencies, exact binary identity,
      compile/link/run and archived notices; authenticate downloaded release
      bytes. Expiring CI artifacts and source-package verification alone do
      not close publication. This extends Priority 11 release preparation.
- [ ] **SC05:** use MIT/BSD/Apache as default production choices and retain
      GPL/copyleft tools only on explicit optional/reference routes. Inventory
      actual linked support and distribution terms; preserve existing zlib
      and FTL notices under their real names. Qualify replacement providers
      before declaring a path policy-complete.
- [ ] **SC02/SC06:** separately qualify Windows compiled graphics, additional
      debugger hosts and exact arrays/structures, combined graphics/debug
      transport, macOS credentialed distribution and actual browser/device
      coverage. Existing Linux/macOS graphics and native scalar debugging
      retain their own implemented scopes.
- [ ] **EM04/W64-1/W64-4:** extract shared lowering and implement rich EM
      semantics only with exact signed64 helpers/runtime support and the
      independent BBC anchors. Preserve COLOUR/VAL/DATA and all ownership
      counterexamples; do not broaden the compact profile to hide a gap.
- [ ] **EM05/EM06:** deliver complete producer/ACK/assembler/linker/library/
      runner browser packages and a small bidirectional mixed-language ABI
      corpus. Qualify full native/WASM EM reference runners and compact EMVM
      separately; BBCSDL remains the BBC language reference. Source stepping
      must use original BASIC locations through the executed pipeline.
- [ ] **SC01/SC03/SC08:** after the six-cell baseline, evaluate Linux RISC-V64,
      FreeBSD and RP2350 as separate named follow-ons with concrete use cases,
      providers, ABIs/resource limits and actual execution. An existing ELF
      recognizer, logical board descriptor or generated C file is insufficient.
- [ ] **SC07/SC08:** publish current capability/qualification/distribution
      status from catalogs and receipts, then qualify deliberate corpus and
      Brickwright pin changes. Keep earlier tested heads, failures, budgets
      and release/deployment boundaries intact.

## Priority 20: Full IDE execution, packaging and compilation boundaries

**Owners:** CrispBASIC SDL/runtime maintainers for interpreter packaging;
compiler maintainers for independent lowering; Brickwright for its own editor.
**Prerequisites:** the exact #74 integration, preserved #75 delivery roadmap,
fresh #76 host qualification, and the unchanged upstream identities in
`ide/upstream.lock.json`. Reuse SC01/SC03/SC05/SC07/SC08 and Priority 19 rather
than invent a second release or qualification contract.

- [x] Repair the direct runner's tokenized `.bbc` input without coupling the
      independent compiler to the interpreter decoder. Preserve malformed
      input, text precedence, arguments, status and cleanup regressions.
- [x] Route native SDL builds by validated target and host, including supported
      Linux-to-Windows desktop cross-builds, with early compiler/target errors.
- [x] Reproduce and repair inherited launch overrides that make an IDE reload
      itself when starting a program. Keep child source/cwd, user environment,
      parent exit and batch-lifetime checks in every SDL host gate. Local Linux
      execution passes; cross-host qualification remains a separate checkbox.
- [x] Pin and audit unchanged SDLIDE/TouchIDE blobs against every compiler
      catalog target and native binary64. Record first refusals as diagnostic
      evidence, not a complete feature inventory or linked IDE build.
- [x] Package the exact locked SDLIDE stage with its original tokenized entry
      identity, validated launcher capability, complete inventory and preserved
      generic application namespace. Keep corruption/output-preservation tests.
- [x] Reproduce and repair Linux package cleanup while an IDE child still uses
      resources; preserve editor status and process-group signal behavior.
      Select corresponding real Windows job-lifetime checks without inferring
      their result from local Linux execution.
- [x] Implement the macOS IDE code/resource layout and narrow internal child
      runtime link. Select native signing, seal, archive and relocation checks;
      implementation and portable tests do not complete native GUI qualification.
- [ ] Qualify the exact changed native SDL sources on all seven supported host
      targets and the layered web build. Reuse existing hosted jobs and retain
      immutable checkout, output and failure receipts. Existing #74 runtime
      successes do not qualify the new child-environment behavior.
- [ ] Define a versioned IDE resource manifest: editor/helper programs, BASIC
      libraries, toolbar/help/keyword assets, chosen font providers and their
      real notices. Preserve original source hashes and required relative
      layouts; do not treat the audit-only source lock as a packaging manifest.
      The `stage:ide` continuation now implements the bounded SDLIDE development
      inventory and verifies relocation/startup. Complete help/optional-tool,
      installed-package and per-platform workflow closure remains open.
- [ ] Qualify unmodified IDE open/edit/save/reopen/run/return/quit behavior,
      including paths with spaces, child errors, multiple invocations and
      relocated installations on each intended OS. Retain the actual GUI
      outputs. Decide and qualify the upstream chooser's source-encoding path
      separately from direct SDLIDE launch.
      The bounded Linux x64 path now passes all 13 interaction checks, including
      exact save bytes, observed child status, parent quit and a second run.
      The relocated executable adds verified extraction/resource identity and
      cleanup for both invocations, passing all 16 packaged checks. Installed
      startup/run tests are selected on native Linux x64/ARM64; ARMv7 retains
      its QEMU stage check with packaged child execution separate.
      The unchanged chooser now renders through native byte transport; chooser
      selection, child failures, menus and other-OS IDE workflows remain open.
- [ ] Deliver interpreter-backed IDE packages through Priority 19 only after
      resource closure and installed execution pass. Qualify browser file and
      process behavior separately; native mobile build support and real mobile
      browser coverage need their own evidence.
      The dedicated package route now preserves the original `SDLIDE.bbc`
      argument identity. Qualify its implemented macOS resource layout and
      compatibility link on native macOS with strict signing, then complete
      intended-OS IDE workflows and the versioned distribution gate. Do not
      infer release delivery from local packages or expiring CI artifacts.
- [ ] Scope independent whole-IDE compilation from the preserved originals:
      numeric member values and raw structure layout, continued IF/ON/events, SYS/ABI and pointer
      semantics, dynamic INSTALL/RUN/CHAIN/EVAL, libraries and host services.
      Add original clean-room implementation and independent anchors per
      construct, or preserve clear source-mapped target refusals. Removing
      unsupported IDE code does not establish support for the original IDE.
      [The seven compiler milestones](docs/ide-compiler-roadmap.md) now define
      these acceptance boundaries. PR #80 implements the bounded numeric-member
      value slice; qualification remains separate from implementation and from
      complete unchanged-IDE compilation.
- [ ] Let Brickwright adopt an immutable qualified supplier revision and run
      its own production editor build and GUI checks; CrispBASIC runtime builds
      alone do not qualify the Brickwright web/PWA/Tauri application.
