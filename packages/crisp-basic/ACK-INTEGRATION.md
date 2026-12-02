# CrispBASIC and the ACK integration plan

Status: compact C89/ACK compilation implemented; the downstream dialect and
source-preservation boundary is qualified in
[Brickwright PR #2039](https://github.com/CrispStrobe/brickwright/pull/2039).
That consumer change is under review; supplier adoption and deployed-editor
availability remain separate results, 2026-12-01.
Standalone source inspected: `f4307b7a44b7e0ec54f5dd2de6c245ded030c56c`.
Qualified consumer candidate: `0d65d1e98b778a9ab283d812f9f77a83c0777d2c`.

The [Brickwright language plan](https://github.com/CrispStrobe/brickwright/blob/main/docs/ACK-LANGUAGE-PLAN.md)
adds an explicit retro-language route using the existing
[CrispStrobe/ack fork](https://github.com/CrispStrobe/ack). The
[fork plan](https://github.com/CrispStrobe/ack/blob/default/doc/BRICKWRIGHT-PLAN.md)
owns compiler work; no new repository is needed. These cross-repository plan
links name the intended default-branch destinations of coordinated changes that
may initially be under review.

## Preserve the two CrispBASIC routes

| Route | Existing contract | Relationship to ACK |
| --- | --- | --- |
| Interpret or bundle BBC BASIC | The pinned BBCSDL C interpreter runs in native processes or restricted WASM workers. Bundling includes the interpreter and program. | This remains the BBC-compatible language/runtime route. ACK BASIC is a different dialect and cannot silently replace it. |
| Compile the qualified BBC subset | The independent parser/generators emit C99 or bounded C89 and an original support runtime, then use the selected C toolchain for the [34 application targets](COMPILATION-TARGETS.md). | ACK's C frontend builds the explicit compact profile for CP/M 8080, DOS, UNIX V7 and BK. It is not a general backend for the broader C99 output, and ACK BASIC is never invoked. |

See [the compiler contract](COMPILER.md),
[board compilation](COMPILING-BOARDS.md), [bundling](BUNDLING.md), and
[Brickwright integration](BRICKWRIGHT.md) for the actual supported syntax,
toolchains and consumer boundaries. Keep those documents authoritative; an ACK
project or a BASIC filename does not broaden them.

Logical circuit profiles execute host-side BASIC and drive the declared
simulation interface. They do not imply that the BBCSDL interpreter runs on
each controller. Native MCU firmware generated through the C99 compiler is a
separate route with its own toolchain and execution evidence.

## Independent retro-language consumer integration

The linked Brickwright and ACK plans own the separate editor/service route
for ACK's languages. Their deployed status must be checked in those owning
repositories; implementing CrispBASIC's compact compiler does not complete
that consumer integration. Preserve these boundaries when adopting either
compiler in the editor:

- [x] Record the distinct language/runtime contracts and link the shared plan.
- [x] Keep the editor's BBC BASIC and ACK BASIC choices explicit when the ACK
  frontend is exposed. Preserve both authored drafts, including through edits,
  autosave and fresh restore, without translating source on a profile switch.
- [x] Report recognizable BBC-only syntax and runtime requirements at ACK
  admission: `PROC`/`ENDPROC`, VDU, multiline `FN`, and portable pin/timing
  calls. Retain ACK's valid single-expression `DEF FN` syntax.
- [x] Keep the existing C99, Pico SDK and AVR binary64 toolchain requirements
  for those profiles; compact targets select their own explicit C89 contract.
  Do not redirect a build merely because ACK accepts a file with a `.c` suffix.
- [x] Treat an ACK service response, a successful retro-machine run and an
  available deployed editor route as independent acceptance results.

These checked items describe the implementation and tests of the exact consumer
candidate above. They do not assert that its PR is merged or that a deployed
editor has adopted it. The owning
[consumer contract and reproduction commands](https://github.com/CrispStrobe/brickwright/blob/0d65d1e98b778a9ab283d812f9f77a83c0777d2c/docs/CRISPBASIC-ACK-BOUNDARY.md)
record the detailed scope.

### Qualified consumer behavior

The **BAS / CrispBASIC (in app)** and **ACK BAS / ACK BASIC** editors remain
separate. Their independent drafts use the existing persisted Code document
format. Editing a draft advances revision identity without replacing the
other dialect's source. Editing the primary source retains independent
authored drafts while invalidating generated views. Tests reproduce the
original source loss and then verify both starting dialects, repeated edits,
exact line endings and a fresh editor restored from autosave.

The shared ACK entry point checks requirements before loading a packaged
compiler or sending a hosted request. Diagnostics retain filename, physical
line and column, and the original BASIC line number. Strings, comments and
DATA are excluded from the dialect check; ordinary ACK syntax and type
diagnostics still belong to ACK. Neither admission nor switching rewrites the
authored source. Legal ACK identifiers with BBC-looking prefixes also remain
legal in balanced array assignments and `ON ... GOTO/GOSUB` selectors, including
compact `GOTO50` syntax. Dispatch recognition stops before `ELSE`, so a BBC
`ON ... PROC ... ELSE GOTO` still reports the procedure requirement at its call.

| Consumer source | Admitted build route |
| --- | --- |
| Authored BBC BASIC | The explicitly selected BBC/CrispBASIC interpreter or qualified standalone compiler profile |
| Authored ACK BASIC | The explicitly selected ACK BASIC frontend; its own runtime limits still apply |
| Generated CrispBASIC C99 | Its selected C99 toolchain and numeric profile; ACK admission refuses the generated C99 target header |
| Generated compact C89 for `cpm8080` | The existing explicit ACK C / `cpm` consumer handoff |
| Other generated compact C89 targets | Their standalone CrispBASIC startup/packaging adapters; the generic consumer ACK wrapper refuses mismatched targets |

The consumer's narrow CP/M handoff does not reduce the standalone compact
target catalog below. For example, standalone DOS MZ packaging and an editor
DOS COM wrapper have different startup contracts even if both use ACK C.

### Evidence and adoption

| Layer | Result for the qualified consumer candidate |
| --- | --- |
| Source policy, document persistence, editor methods, route lifetime, language choices and tracked mirrors | 99 focused checks passed; both edited BASIC drafts survive fresh restore |
| Admission plus actual compiler/CP-M execution | 10 checks passed, including two execution test functions with six exact-output anchors; these counts overlap the source suite and are not additive |
| Packaged ACK BASIC and CP/M guest | Fixed outputs `ACK PROFILE\r\n`, `ARRAY\r\n`, `MATRIX\r\n`, `ON ARRAY NAME\r\n`, and `COMPACT ON\r\n`, each with exit 0 and empty stderr |
| CrispBASIC compact output, ACK C and CP/M guest | `PRINT 42` prints exactly eight spaces followed by `42\r\n`, exits 0 and has empty stderr |
| Combined boundary and adoption snapshot | 311 source/editor/host/route checks and two real execution test functions with the same six anchors passed |
| Hosted service, full production build and deployed editor | Not established by these local checks; separate hosted qualification remains required |
| Adoption of the latest merged supplier | Existing [Brickwright PR #1974](https://github.com/CrispStrobe/brickwright/pull/1974) selects `f4307b7a44b7e0ec54f5dd2de6c245ded030c56c`; additive reconciliation and restaging remain in [PR #2042](https://github.com/CrispStrobe/brickwright/pull/2042) |

The boundary implementation is
`33fe17ec34e6d17c62dd8ddb19925e0d2667f338`, with its complete qualification
record in `0d65d1e98b778a9ab283d812f9f77a83c0777d2c`. It incorporates main
`112388107b3cf63ed4c9938fd82b149ad2ba40a6`. Independent review and real ACK
execution exposed false rejections of array lvalues with a `PROC` prefix and
legal `ON` selectors. The repair preserves those valid programs while retaining
BBC procedure diagnostics, including when an `ELSE GOTO` fallback follows the
call. The new controls failed against the earlier guard before passing with
the repair. The [boundary receipt and complete logs](https://github.com/CrispStrobe/brickwright/blob/0d65d1e98b778a9ab283d812f9f77a83c0777d2c/docs/qualification/crispbasic-ack-boundary-20261201/receipt.json)
retain exact input identities and separate admission-only controls from
successful guest execution.

The standalone boundary branch still vendors CrispBASIC
`73ba4b79b676aa1285d38446b62cadff8c2d8be7` and ACK
`68e4084addf1bed99f559ac32c9795af71c4927a`. Its results do not silently stand
in for adoption of the newer suppliers. The additive restaging snapshot
`08e3c103f957f844f9e66ed78fd05f0cd35878f4` incorporates adoption PR #1974 at
`d5fea5fd875960e2c817fcc467357ceacca370f4` and uses CrispBASIC
`f4307b7a44b7e0ec54f5dd2de6c245ded030c56c` plus ACK
`919090f403c49f2df89ef40c3eafe16fbccf7ced`. Both
`package:crispbasic:check` and `package:crispbasic:compiler:check` pass with
unchanged manifests. The supplier export retains 680 unmodified files,
40 runtime payload assets plus manifest, and 11 compiler assets plus manifest.
This continuation reran all 148 runtime/electrical/CAD checks successfully.
The existing rendering-harness repair from
[PR #2045](https://github.com/CrispStrobe/brickwright/pull/2045) is incorporated
with its original ancestry; its implementation is not duplicated.
The [complete restaging continuation record](https://github.com/CrispStrobe/brickwright/blob/e94c503d6a08d5f55e5567f6a16614ac36c18fb8/docs/CRISPBASIC-RESTAGING-20261201.md)
and its linked receipt retain the exact tested snapshots and complete logs.

The separately saved [combined proof](https://github.com/CrispStrobe/brickwright/commit/762f44c0f3e59c7ee32a3678fc8e3f7667b42d2b)
merges that restaging snapshot with the corrected boundary implementation.
Its exact tree is `e042d60d30cc8c56d83124b1d488e26d16e31956`.
The 311 integration checks and the six real execution anchors above ran on
that composition. Keep the qualification branch separate from `main`; the
implementation remains in the existing PRs. Any subsequent adoption/main
advancement needs its own reconciliation or evidence that the qualified inputs
are unchanged.

The final reconciliation check observed adoption
`8a0311869ccae18b89abb43bc3c2f68fdba57ec6` and main
`f7f16ce7b2bd299d28e111e356c630d945e80467`. Those concurrent changes affect
the same editor/ACK interfaces: source/VM-identity cancellation, compiler
progress and timeout handling, release-archive staging, and an EM22 runtime
payload with Fortran qualification. They are outside the proved composition
above. The owning adoption PR remains draft; these changes require the next
reconciliation and affected integration checks before a combined merge.

PR #2042 remains stacked on the active adoption PR. Local HTTP binding is now
available, but the actual Chromium process fails at a restricted socket call
before a page opens. Full production dependencies are unavailable locally.
Consequently these results do not claim a browser execution, production bundle
or deployment.

The numeric `DEF FNA(X)=X+1` / `PRINT FNA(41)` probe was rerun on both ACK
suppliers listed above. Both CP/M guests still print `TRAP!\r\n` despite exit
0. That case remains **unqualified**. The preserved probe script, artifact
identities and observations live in the consumer receipt; no test treats the
trap as successful expected output. Preserving valid ACK syntax is not a claim
of numeric runtime compatibility: output bytes are required in addition to
compilation and exit status.

The upstream [CP/M platform](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/cpm/README)
does not support floating point. This is particularly relevant to BASIC:
simple-looking expressions may still use floating-point runtime operations.
An ACK BASIC CP/M build must not be presented as a qualified execution route
until the actual guest has passed its declared numeric profile.

The separate [upstream desktop/graphics continuation record](https://github.com/CrispStrobe/crispbasic/blob/81bd3765cc8b4a667f6c8734a9cd427523e6819c/validation/desktop-graphics-integration-20261201/README.md)
preserves the combined source, compiler, corpus and browser-transport evidence.
Those implementation PRs are not yet merged, so neither the downstream pin nor
the external corpus lock is advanced to their unmerged heads.

## Implemented compact C89/ACK route

The original deferred experiment is now implemented through
[`src/compiler/compact.mjs`](src/compiler/compact.mjs), the shared parser,
[`src/compiler/compact-platforms.mjs`](src/compiler/compact-platforms.mjs)
and [`src/compiler-compact-targets.mjs`](src/compiler-compact-targets.mjs).
The existing C99 emitter and its default numeric profiles remain separate.

| CrispBASIC target | ACK C backend / packaging | Declared contract |
| --- | --- | --- |
| `cpm8080` | ACK `cpm`, real COM image | CP/M 8080, load at `0100h` |
| `msdos` | ACK 8086 C plus CrispBASIC MZ writer | DOS 2+, real PSP-relative code/stack layout |
| `unixv7` | ACK `pdpv7` | PDP-11 UNIX V7 `a.out` |
| `bk10dx` | ACK PDP-11 plus original startup and packaging | BK DX-DOS console ABI; required EIS ROM contract |

These are four of the thirteen compact targets. The other compact routes
use their documented SDCC, cc65, FCC or 68000 C toolchains. None invoke
another BASIC frontend or link a Cowgol runtime.

The named **`portable-integer`** profile preserves checked signed-32 values,
bounded static arrays, supported control flow and console output even on
machines with 16-bit C `int`. It has explicit source diagnostics for real
arithmetic, dynamic strings, user PROC/FN, INPUT, DATA/READ and GPIO/timing
calls outside that profile. See the authoritative language and target limits
in [COMPILATION-TARGETS.md](COMPILATION-TARGETS.md).

Required compact qualification builds and executes the real machine images
through independent CPU/OS-call harnesses. The
[target expansion evidence](validation/target-expansion-20261129/README.md)
records the initial all-thirteen-target execution, and the current
[compact workflow](.github/workflows/compact-targets.yml) qualifies later
candidate revisions. That evidence does not establish physical-device
execution, vendor BK ROM execution or support for arbitrary BBC BASIC input.

## Further compatibility work

Broader C89/ACK coverage needs a concrete supported program and an explicit
runtime/memory contract for the new feature. Preserve existing compact and
C99 outcomes, compare actual guest execution with the matching interpreter
reference and independently expected results, and retain source/toolchain/
artifact identities. Allocation, floating point, richer strings, dynamic
scope and peripheral support must each be designed and qualified; a C
frontend accepting their generated syntax is insufficient.

If the intended semantics cannot fit a target, retain the refusal or define
a separately named profile. An ACK backend does not establish full BBC BASIC
compatibility, every logical board profile, or arbitrary MCU firmware.

## Repository responsibilities

`crispbasic` owns BBC semantics, its standalone interpreter/compiler and the
compact lowering/runtime adapters. `sb3-creator` owns the qualified
pseudocode/BBC generators and reverse-reader contracts. Brickwright owns editor
state, engine selection and integration. `stc-compiler` retains its existing
MCU toolchains; `ack` owns retro compiler changes; `brickwright-media-lab` and
`bw-board` retain sample and machine evidence. Coordinate exact source adoption
through the existing [repository process](.github/README.md).
