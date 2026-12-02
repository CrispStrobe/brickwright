# CrispBASIC and the ACK integration plan

Status, 2026-12-02: compact C89/ACK compilation is implemented. The downstream
dialect and source-preservation boundary in
[Brickwright PR #2039](https://github.com/CrispStrobe/brickwright/pull/2039)
is merged as `5d500ad1aea27f3d54d6d68293209c22aa50b28d`.
The downstream `main` snapshot inspected for this reconciliation is
`ca883d8387b59987feea87904fede9710afdca25`; its CrispBASIC supplier pin and
compiler lock both select `7385f4664c41188f6f75a7dbfca40a691c21ccfc` following
[Brickwright #2066](https://github.com/CrispStrobe/brickwright/pull/2066).
The next qualified supplier is
`8353c95b4faad6765332f9aaf2a93e8ca8860235`, integrated through upstream #49.
Merged source, qualification of an exact snapshot, and deployed-editor
availability remain separate results.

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

These checked items describe the boundary implementation merged through #2039.
Its original tests qualify the immutable consumer snapshot
`0d65d1e98b778a9ab283d812f9f77a83c0777d2c`; their results are not a fresh
qualification of every later consumer change or a deployment claim. The owning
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

### Current adoption and browser qualification

The inspected downstream `main` already incorporates the bounded supplier and
compiler adoption from [#2051](https://github.com/CrispStrobe/brickwright/pull/2051)
and [#2052](https://github.com/CrispStrobe/brickwright/pull/2052), the
[SDL Controller profile in #2054](https://github.com/CrispStrobe/brickwright/pull/2054),
the [rendering/unmount harness repair in #2045](https://github.com/CrispStrobe/brickwright/pull/2045),
and the matrix-product adoption and aliasing regressions in
[#2066](https://github.com/CrispStrobe/brickwright/pull/2066).
Its [supplier pin](https://github.com/CrispStrobe/brickwright/blob/ca883d8387b59987feea87904fede9710afdca25/vendor-pins.json)
and [compiler lock](https://github.com/CrispStrobe/brickwright/blob/ca883d8387b59987feea87904fede9710afdca25/crispbasic-compiler.lock.json)
agree on `7385f4664c41188f6f75a7dbfca40a691c21ccfc`. This adoption is already
on main; the older stacked [#2042](https://github.com/CrispStrobe/brickwright/pull/2042)
is not a prerequisite for it.

The next adoption is [Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073),
following merged claim [#2072](https://github.com/CrispStrobe/brickwright/pull/2072).
Its candidate `0b562b15a7a13a5fefdb67a4b00907fc829fb42c` selects qualified
supplier `8353c95b` in both pins. Independent review verified all 853 exported
supplier files and modes, all 11 compiler-lock entries, and the staged 40
runtime/11 compiler assets. The new actual compiled-execution regression
combines continued `DIM`, whole structure-array parameters and multi-segment
`INPUT` through the production compiler adapter. Editor/circuit/CAD/browser
qualification and integration remain that candidate's own gates; this is not
a merged consumer or deployment claim. Continuation `72cd325ceb69e3fa6549626d8aab219fd4e0a61b`
preserves the existing #2058 repair after reproducing the missing validator
HTTP routes. The adoption checkpoint passed 469 integration checks with seven
explicit skips. The repaired continuation passed 254 source checks,
25 HTTP/harness checks and 16 actual Chromium checks locally.
Production and hosted qualification remain pending. A newly discovered upstream
matrix dot-product destination error must be corrected and qualified before
the final consumer supplier pin advances.

Reconciliation of #2042 against that main found that the editor-harness helper
and runtime-packaging script are already byte-identical. Its remaining test
assertions describe the older adoption branch's Run label and SDL behavior;
they cannot be applied wholesale to main's newer Controller lifecycle tests.
Its exact restaging receipts remain useful historical evidence. Preserve that
branch and the broader draft [#1974](https://github.com/CrispStrobe/brickwright/pull/1974)
separately instead of treating their complete stacks as missing main adoption.

A different, current-main failure is repaired in draft
[Brickwright #2058](https://github.com/CrispStrobe/brickwright/pull/2058), saved at
`44c4200a238668eef41a46b2a7324b620f7d7698`. The production ACK route module
now imports the EM and EMVM validators from relative static-module URLs. The
focused CrispBASIC browser server returned HTTP 404 for both resolved URLs,
although its 23 Node browser-shell checks passed through filesystem imports.
The repair serves the two exact, unchanged validator modules and shares the
HTTP handler with the regression tests. Production editor/runtime behavior
and both supplier pins are unchanged.

The corrected gate passed **25 browser-shell and actual HTTP checks**, without
skips: exact module bytes and MIME, GET/HEAD, package URL prefixes, method and
traversal refusals, authored documents, and compiler/Run ownership. **Firefox
153.0** also loaded the actual ACK route module, both validators and the pinned
source-to-C compiler through that handler: **18 successful HTTP responses**,
no page errors, native C output without an embedded interpreter, and no compiler
diagnostics. The [immutable receipt](https://github.com/CrispStrobe/brickwright/blob/44c4200a238668eef41a46b2a7324b620f7d7698/docs/qualification/crispbasic-browser-runtime-imports-20261201/firefox.json)
records all 20 source fingerprints and the exact implementation identity.

That Firefox probe uses a minimal page. It does not mount React or the full
production GUI, exercise SDL, or run a generated guest. The full Chromium
worker/runtime and production workflow remains a separate gate; #2058 is
still records its original draft qualification. Its claim
[#2060](https://github.com/CrispStrobe/brickwright/pull/2060) is now merged;
#2073 preserves the existing #2058 implementation as an ancestor and supplies
the newer focused-browser qualification above. The separate
[#2068](https://github.com/CrispStrobe/brickwright/pull/2068) adds Code browser
execution gates, including the offline compact C89/ACK CP/M route; preserve
that work when qualifying the new supplier. No deployment is inferred from
these checks.

### Historical boundary and restaging evidence

The following results retain their original immutable source and supplier
identities. They establish those snapshots, not fresh execution of current
main or the new browser-server repair.

| Layer | Result for the original qualified consumer snapshot |
| --- | --- |
| Source policy, document persistence, editor methods, route lifetime, language choices and tracked mirrors | 99 focused checks passed; both edited BASIC drafts survive fresh restore |
| Admission plus actual compiler/CP-M execution | 10 checks passed, including two execution test functions with six exact-output anchors; these counts overlap the source suite and are not additive |
| Packaged ACK BASIC and CP/M guest | Fixed outputs `ACK PROFILE\r\n`, `ARRAY\r\n`, `MATRIX\r\n`, `ON ARRAY NAME\r\n`, and `COMPACT ON\r\n`, each with exit 0 and empty stderr |
| CrispBASIC compact output, ACK C and CP/M guest | `PRINT 42` prints exactly eight spaces followed by `42\r\n`, exits 0 and has empty stderr |
| Combined boundary and adoption snapshot | 311 source/editor/host/route checks and two real execution test functions with the same six anchors passed |
| Hosted service, full production build and deployed editor | Not established by these local checks |

The [boundary receipt and complete logs](https://github.com/CrispStrobe/brickwright/blob/0d65d1e98b778a9ab283d812f9f77a83c0777d2c/docs/qualification/crispbasic-ack-boundary-20261201/receipt.json)
record the corrected boundary at
`0d65d1e98b778a9ab283d812f9f77a83c0777d2c`. That snapshot vendors CrispBASIC
`73ba4b79b676aa1285d38446b62cadff8c2d8be7` and ACK
`68e4084addf1bed99f559ac32c9795af71c4927a`. Independent review and actual
ACK execution found the array-lvalue and `ON`-selector false rejections
described above; the new controls failed against the earlier guard before
passing with the repair.

The historical restaging snapshot
`08e3c103f957f844f9e66ed78fd05f0cd35878f4` incorporates adoption #1974 at
`d5fea5fd875960e2c817fcc467357ceacca370f4` and uses CrispBASIC
`f4307b7a44b7e0ec54f5dd2de6c245ded030c56c` plus ACK
`919090f403c49f2df89ef40c3eafe16fbccf7ced`. Both package checks passed with
unchanged manifests: 680 supplier files, 40 runtime payload assets and 11
compiler assets, plus their manifests. All 148 runtime/electrical/CAD checks
passed. The [restaging continuation record](https://github.com/CrispStrobe/brickwright/blob/e94c503d6a08d5f55e5567f6a16614ac36c18fb8/docs/CRISPBASIC-RESTAGING-20261201.md)
retains the exact tested snapshots and complete logs. These old pins and counts
do not describe the later main adoption above.

The separately saved [combined proof](https://github.com/CrispStrobe/brickwright/commit/762f44c0f3e59c7ee32a3678fc8e3f7667b42d2b)
composes that restaging snapshot with the corrected boundary implementation.
Its tree is `e042d60d30cc8c56d83124b1d488e26d16e31956`; the 311 integration
checks and six real execution anchors ran on that composition. Keep this
qualification branch separate from main. Later changes need their own affected
checks or evidence that the relevant qualified inputs are unchanged.

The numeric `DEF FNA(X)=X+1` / `PRINT FNA(41)` probe on both historical ACK
suppliers printed `TRAP!\r\n` despite exit 0. No later successful qualification
is supplied here; that case remains **unqualified by this evidence**. The
preserved probe, artifact identities and observations live in the consumer
receipt. No test treats the trap as successful expected output. Preserving
valid ACK syntax is not a claim of numeric runtime compatibility: output bytes
are required in addition to compilation and exit status.

The cited upstream [CP/M platform](https://github.com/CrispStrobe/ack/blob/7afa32a0a0f13e865fa2e8104e442689005cd627/plat/cpm/README)
does not support floating point. This is particularly relevant to BASIC:
simple-looking expressions may still use floating-point runtime operations.
An ACK BASIC CP/M build must not be presented as a qualified execution route
until the actual guest has passed its declared numeric profile.

### Upstream desktop and graphics continuation

Compiler [#30](https://github.com/CrispStrobe/crispbasic/pull/30), the
[graphics emitter in #34](https://github.com/CrispStrobe/crispbasic/pull/34),
desktop [#31](https://github.com/CrispStrobe/crispbasic/pull/31), graphics host
[#32](https://github.com/CrispStrobe/crispbasic/pull/32), and all remaining
language/native-graphics/file-I/O components are integrated in qualified
supplier `8353c95b4faad6765332f9aaf2a93e8ca8860235` through
[#49](https://github.com/CrispStrobe/crispbasic/pull/49). All **26 required
jobs** passed at candidate `fbb72e4112008d6fdbc405d85a16a6e5254924c2`, including
native/portable compiler hosts, all eight SDL jobs, ARM CPU and Windows WASM.
The final merge preserves the tested tree `272b4243699799d60e744c80dd93976f13283e1c`.
The [final hosted and merge receipts](https://github.com/CrispStrobe/crispbasic/tree/b578fdc2513b0a5959622d7169cbc6c41c53b256/validation/combined-qualification-20261202/hosted-final)
record the successful retries and earlier failures. The consumer can now adopt
this exact supplier, but must restage and qualify its own editor, circuit, CAD
and browser integration. Native SDL runner qualification does not add a
compiled execution route to the consumer's interpreted SDL Controller.

The [earlier combined desktop/graphics record](https://github.com/CrispStrobe/crispbasic/blob/81bd3765cc8b4a667f6c8734a9cd427523e6819c/validation/desktop-graphics-integration-20261201/README.md)
preserves its original source, compiler, corpus and browser-transport evidence.
It remains an immutable historical snapshot, not evidence that newer PR heads,
consumer pins, external corpus locks or deployed editors have been qualified.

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
