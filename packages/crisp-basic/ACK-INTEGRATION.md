# CrispBASIC and the ACK integration plan

## Implementation and qualification

Compact EM44 and EM22 are implemented. The next corpus and package checks are in
the [work plan](PLAN.md#compact-em-and-compiler-compatibility). The detailed scope is in
[ACK EM and shared toolchain roadmap](docs/ack-em-roadmap.md), using the same
SC01–SC08, EM01–EM06 and W64-1–W64-4 IDs as the owning ACK and Cowgol plans.
The [integration history](HISTORY.md#ack-em-and-desktop-delivery) records the compact pilots.
The richer EM runtime and wide-model adoption remain open.

On 3 December this documentation followed #74 at
`06916c43c14a6f7cad9b49851004e494b53ff34f`, when main was
`929b813348cb180917da95a5babfbf533310119c` (merged #73). That composition
preserved #72 (#68–#71), the #73 pilot and later ownership/publication repairs.
The [December intake record](https://github.com/CrispStrobe/crispbasic/blob/ccaeacb33b3610d4c0a4e92fe5e4c0e9eb34365e/PLAN.md#active-intake-and-next-work)
identifies the implementation and qualification owners for each PR. The
downstream adoption documented below used supplier `944b88cc`.

The next [EM44 and desktop delivery milestone](docs/ack-em-roadmap.md#em44-and-desktop-delivery-milestone)
closes the compact pilot's acceptance and packages the existing six desktop
C99/SDL routes. Current C99 ELF/Mach-O/PE applications do not depend on future
ACK native64 backends. Versioned tool/SDK/runner packages, dependency policy,
fresh-install execution and consumer adoption remain explicit SC04/SC05/SC07
work; a CI artifact is not a durable release.

### Recorded consumer status

Status, 2026-12-02: compact C89/ACK compilation is implemented. The downstream
dialect and source-preservation boundary in
[Brickwright PR #2039](https://github.com/CrispStrobe/brickwright/pull/2039)
is merged as `5d500ad1aea27f3d54d6d68293209c22aa50b28d`.
The downstream supplier adoption is merged through
[Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073) as
`342c7cc16af5b6f6e512388e77e27cbcfaddebbc`. Its supplier pin and compiler lock
both select `944b88cc20b0e32944dd66f010fce2d395cec4c1`, the upstream #53
implementation merge qualified by all 26 required hosted jobs. The actual
consumer merge has exactly the final candidate's tested tree,
`1a04db1464d8c1f9577d832ee5892f78f705636d`, and preserves the editor and HTTP
repairs from #2078 and #2058. Merged source, qualification of an exact snapshot,
and deployed-editor availability remain separate results.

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
| Compile the qualified BBC subset | The independent parser/generators emit C99 or bounded C89 and an original support runtime, then use the selected C toolchain for the [35 application targets](COMPILATION-TARGETS.md). | ACK's C frontend builds the explicit compact profile for CP/M 8080, DOS, UNIX V7 and BK. It is not a general backend for the broader C99 output, and ACK BASIC is never invoked. |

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

[Brickwright #2073](https://github.com/CrispStrobe/brickwright/pull/2073), following
merged claim [#2072](https://github.com/CrispStrobe/brickwright/pull/2072), is
merged as `342c7cc16af5b6f6e512388e77e27cbcfaddebbc`. The normal guarded merge
retains current integration base `88094eada1c9e6d91f618781c2d73d5222e3d5b0` and
frozen candidate `365409fbbf48f0a2f3c6fb1d2ed3bae992b7aea6` as its two parents.
Candidate, tested PR merge `d6ec6385f98f3cba919414c8530fc7dec5472d52`, and actual
main share tree `1a04db1464d8c1f9577d832ee5892f78f705636d`.

The [actual supplier pin](https://github.com/CrispStrobe/brickwright/blob/342c7cc16af5b6f6e512388e77e27cbcfaddebbc/vendor-pins.json)
and [compiler lock](https://github.com/CrispStrobe/brickwright/blob/342c7cc16af5b6f6e512388e77e27cbcfaddebbc/crispbasic-compiler.lock.json)
agree on qualified supplier `944b88cc20b0e32944dd66f010fce2d395cec4c1`.
Independent review verified all 853 exported supplier blobs and executable
modes, all 11 compiler-lock entries, 40 staged interpreter assets and 11
compiler assets. The fresh #53 WASM archive passed size/SHA-256/CRC, build-input
and license checks before packaging. All other supplier pins and current
ACK/Cowgol package bytes match the integration base.

| Qualification | Verified result |
| --- | --- |
| Source checks | 254 passed, no skips |
| Focused locked compiler/packager checks | 17 passed, no skips |
| Full integration suite | 474 passed; six explicit optional PicoBB firmware skips; zero failures |
| Actual focused Chromium checks | 16 passed, no skips |
| Actual production browser scenarios | All 15 passed, no skips |
| Code route probes | Editor routes, micro:bit BASIC and board-example profiles all passed |
| Emitted production assets | 40 runtime assets, 11 compiler assets, 846 CAD SDK files and 22 robot projects verified |
| Selected hosted repair qualification | All eight required jobs passed in [run 46824901797](https://github.com/CrispStrobe/brickwright/actions/runs/46824901797) |
| Selected hosted corrected-adoption qualification | All eight required jobs passed in [run 46828910055](https://github.com/CrispStrobe/brickwright/actions/runs/46828910055) |

The [immutable final local production receipt](https://github.com/CrispStrobe/brickwright/blob/396136aa5d06a3789ed080e985b4378e85d43d77/docs/qualification/crispbasic-corrected-production-20261202/qualification.json)
binds the actual build, emitted assets and browser report to full public head
`365409fbbf48f0a2f3c6fb1d2ed3bae992b7aea6`, with the expected-build guard active.
The same production minification configuration used fewer local workers after
an earlier resource-limit failure; application code, test assertions and
budgets were unchanged. The earlier failed attempt remains historical evidence.
The [independent hosted gate review and complete job logs](https://github.com/CrispStrobe/brickwright/blob/3711390942807a027d67285b8ae929606b5de10c/docs/qualification/crispbasic-corrected-production-20261202/hosted/README.md)
verify both selected gates and all companion checks. Both hosted production
jobs built the complete GUI, passed all 15 browser scenarios and completed all
three route probes. All 34 successful selected PR job logs are retained with
exact checkout identities. Unselected workflow tiers remain explicit; they do
not substitute for an executed required job.

The real locked-compiler/production-adapter/GCC regression requires exact
`18\r\n`, exit zero and empty stderr for a matrix product stored in a singleton
2D destination. Its previous-pin failure is preserved. The earlier actual
compiled-execution regression combining continued `DIM`, whole structure-array
parameters and multi-segment `INPUT` remains intact. These tests exercise the
shipped compiler package, not only a separately checked-out supplier.

The adoption preserves the bounded editor repair from merged claim
[#2075](https://github.com/CrispStrobe/brickwright/pull/2075) and implementation
[#2078](https://github.com/CrispStrobe/brickwright/pull/2078), including exact
source head `b39135740134d03eade275c56fae0a8ccde31e80`. Editing an independent
draft now honors explicit retargeting while preserving authored drafts and
undo state. Editing or switching a retargeted draft retains its selected
runtime, including explicit null choices and save/restore behavior. BASIC-to-C
compilation retains its completion status; a genuine C-profile change still
clears stale compilation feedback. Negative controls reproduce the original errors.

The existing [#2058 HTTP repair](https://github.com/CrispStrobe/brickwright/pull/2058)
at `44c4200a238668eef41a46b2a7324b620f7d7698` is also an ancestor. GitHub marked
#2078 and #2058 merged through that preserved history when the combined #2073
landed. The implementation and evidence branches remain intact. Qualifying and
merging the complete candidate preserved the already-tested integration tree.

Earlier adoption checkpoints `0b562b15` and `72cd325c` selected supplier
`8353c95b`. They established 469 integration passes with seven explicit skips,
254 source passes, 25 HTTP/harness checks and 16 focused browser passes, but
their production checks exposed the completion-status and independent-draft
retargeting defects. Those partial results are historical, not the final
qualification above. The repair's separate combination with current ACK/Cowgol
packages passed all 15 scenarios and three routes at synthetic merge
`5634e4ea37ca593f866a62eb60caf4f23dc5d10b`; its
[combined-main receipts](https://github.com/CrispStrobe/brickwright/tree/293279d90ba1d322ddb0abb584fe48f062b1bf60/docs/qualification/code-draft-retarget-main-20261202)
retain that exact package identity.

The previous adoption baseline at `88094eada` already incorporated
[#2051](https://github.com/CrispStrobe/brickwright/pull/2051),
[#2052](https://github.com/CrispStrobe/brickwright/pull/2052), the
[SDL Controller profile in #2054](https://github.com/CrispStrobe/brickwright/pull/2054),
the [rendering/unmount harness repair in #2045](https://github.com/CrispStrobe/brickwright/pull/2045),
and the matrix-product adoption and aliasing regressions in
[#2066](https://github.com/CrispStrobe/brickwright/pull/2066), which pinned
`7385f4664c41188f6f75a7dbfca40a691c21ccfc`. The new combined adoption preserves
that work. The older stacked [#2042](https://github.com/CrispStrobe/brickwright/pull/2042)
was not a prerequisite for the already-merged baseline.

Reconciliation of #2042 against that main found that the editor-harness helper
and runtime-packaging script are already byte-identical. Its remaining test
assertions describe the older adoption branch's Run label and SDL behavior;
they cannot be applied wholesale to main's newer Controller lifecycle tests.
Its exact restaging receipts remain useful historical evidence. Preserve that
branch and the broader draft [#1974](https://github.com/CrispStrobe/brickwright/pull/1974)
separately instead of treating their complete stacks as missing main adoption.

The [#2058 repair](https://github.com/CrispStrobe/brickwright/pull/2058), now
preserved in the combined adoption, originally addressed a separate harness
failure at `44c4200a238668eef41a46b2a7324b620f7d7698`. The production ACK route
module imports the EM and EMVM validators from relative static-module URLs. The
focused CrispBASIC browser server returned HTTP 404 for both resolved URLs,
although its 23 Node browser-shell checks passed through filesystem imports.
The repair serves the two exact, unchanged validator modules and shares the
HTTP handler with the regression tests. That isolated repair changed neither
production editor/runtime behavior nor either supplier pin.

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
worker/runtime and production qualification is supplied by the separate final
checks recorded above. The original #2058 receipt retains the narrower Firefox
scope. Its claim [#2060](https://github.com/CrispStrobe/brickwright/pull/2060) is
merged, and #2073 preserves the exact #2058 implementation as an ancestor. The separate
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
record the successful retries and earlier failures. The later qualified
[matrix correction in #53](https://github.com/CrispStrobe/crispbasic/pull/53)
merged as `944b88cc20b0e32944dd66f010fce2d395cec4c1`, tree
`ce9400d9578710b80895956d70e28199deff3509`, after the same complete 26-job gate.
Its [independently verified final evidence](https://github.com/CrispStrobe/crispbasic/blob/0b0259565094326597d8c99f7612d9b635db4324/validation/matrix-destinations-20261202/README.md)
preserves both setup failures and targeted successful retries. This is the
supplier used by the merged consumer adoption, whose independent editor,
circuit, CAD and browser qualification is recorded above. Native SDL runner qualification does not add a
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
| `em44` | ACK C to exported readable EM, then ACK EM44 link of that EM | EM44 load image for ACK's `em_int` interpreter |
| `em22` | ACK C to exported readable EM (`mes 2,2,2`), then ACK EM22 link of that EM | EM22 load image (16-bit `int` and pointers) for `em_int` |

These are six of the fifteen compact targets. The other compact routes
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

## EM44 execution through ACK

`em44` is the first step of the shared ACK EM plan. ACK's C frontend exports
the compact C89 program as readable EM (`program.e`, published beside the
image). That exported module is then linked as *external* EM with an
explicitly selected C runtime (`ack -mem44 -.c program.e`), following ACK's
external-EM contract, and runs under ACK's full EM interpreter `em_int`.
The EM44 suite discovers the repository fixtures accepted by the default
compact profile and runs each alongside signed32, array, control-flow and
byte-console cases. It relinks the published `.e`, compares the rebuilt image
byte for byte, then checks stdout, stderr and exit status against fixed
expectations on `em_int`, host C89 and ACK Linux i386 under QEMU.
[Corpus and execution tests](tests/compiler-em44.test.mjs)

To reproduce the full comparison with GCC and `qemu-i386` on PATH, run from
the checkout root.

```sh
sh scripts/install-ack-em.sh "$PWD/.build/toolchains/ack-em"
ACK_EM_ROOT="$PWD/.build/toolchains/ack-em" CRISPBASIC_REQUIRE_COMPACT_CROSS=1 \
  CRISPBASIC_EM44_REPORT="$PWD/.build/compact-proof/em44.json" \
  node --test tests/compiler-em44.test.mjs tests/compiler-em44-output.test.mjs
```

The compact CI artifact includes `em44.json` with BASIC-to-physical source
maps, source and artifact hashes, provider identities, the three execution
results for each program, and diagnostics for refused sources.
[Recorded run](validation/em44-corpus-20261205/em44.json)

Before publishing either file, the builder validates the complete EM44
version-3 header, text/data/procedure sections and declared sizes. Truncated,
unresolved and wrong-model images are refused. Both output paths are checked
against the source, then staged together; an ordinary publication failure
restores the prior files and permissions. If restoration itself fails, the
error identifies the preserved backups. Two-path publication is not a
crash-safe transaction or an interprocess lock. The structural reader does
not authenticate an arbitrary configured provider or validate EM opcodes;
the actual interpreter/backend execution gates remain required.

The EM toolchain has its own pin in
[`scripts/install-ack-em.sh`](scripts/install-ack-em.sh) (EM44 is not in the
older C-target pin), so the four existing ACK targets are unaffected.

Pilot limits: only the compact `portable-integer` subset; EM44 has no 64-bit
integer arithmetic, so the richer binary64/x64 runtimes (exact wide
intermediates, dynamic strings, PROC/FN, error handlers) are not ported. A
direct CrispBASIC EM emitter and browser EM ingestion are future work.

### Verified EM44 package on Linux x86-64

Start with the installation built by `scripts/install-ack-em.sh` above. From the
CrispBASIC checkout, stage the provider in a new directory and move it before building.

```sh
node scripts/package-ack-em44.mjs .build/toolchains/ack-em .build/em44-staging
mv .build/em44-staging ".build/ACK EM44"
node scripts/package-ack-em44.mjs --verify ".build/ACK EM44"
node bin/crispbasic.mjs compile tests/fixtures/compact-cross.bas --target em44 \
  --ack-em-package ".build/ACK EM44" -o .build/compact.em --json
(cd .build && "./ACK EM44/lib/ack/em_int" compact.em)
```

Staging records 21 assets from the selected installation and the bundled notices.
The manifest identifies the ACK source revision, target, host, role, byte length
and SHA-256 of each file. Every packaged build verifies the inventory and uses
the selected driver and descriptors in a private working directory. A wrong
helper, missing archive or extra header stops the build before ACK runs. The
JSON result includes `provider.manifestSha256`. Staging assumes a trusted ACK
installation. For a distributed package, verify the manifest digest against the
one supplied by its publisher.

The [local package receipt](validation/em44-package-20261205/em44.json) records
the verified manifest, the three engines' byte output and exit status, and each
relinked image's digest. The [corpus test](tests/compiler-em44.test.mjs) also
compares the CLI's output pair with the API's in a second directory. Host GCC
and QEMU belong to the independent comparison. The Linux x86-64 tools in this
run executed with glibc 2.41.

## EM22: the same route on ACK's 16-bit EM model

`em22` uses the identical recipe with `-mem22` (2-byte words and pointers,
16-bit C `int`, 32-bit `long`), following ACK's external-EM contract for that
model. The exported EM must begin with `mes 2,2,2`. The EM22 load-image reader
checks the eight 16-bit header fields, the eight 2-byte model fields,
word-sized text padding and initializers, 2-byte pointer initializers and
repetition counts, 2×2-byte procedure entries and em_int's 16-bit data address
limit; EM44 images and EM text are refused for `em22` and vice versa. The
generated C selects `long` for its checked signed-32 type, so
[`tests/compiler-em22.test.mjs`](tests/compiler-em22.test.mjs) runs real
programs on `em_int` with exact output and exit status, including values
across the 16-bit boundaries, signed-32 overflow at both ends, minimum
`DIV -1`, and a subscript whose low 16 bits would be valid. The same
[`scripts/install-ack-em.sh`](scripts/install-ack-em.sh) pin builds `em22`.
ACK's `cpm` destination for EM22 is not a separate CrispBASIC route here;
`cpm8080` remains the direct ACK CP/M route.

The independent Linux x86-64 EM22 run admitted 8 of 109 repository fixtures.
Those eight and 14 boundary programs matched fixed stdout, stderr and exit
status on host C89 and ACK `em_int`. Each published `.e` relinked to the
original EM22 image byte for byte. The receipt includes all 101 refusals with
their source positions and the SHA-256 of the installed ACK tools and libraries.
[EM22 execution receipt](validation/em22-corpus-20261205/em22.json)

A separate fixture exercised exactly 32,768 bytes of BASIC static storage.
One additional byte produced `target-capacity` at BASIC line 120. With fixed
guest arguments and an empty environment, the full-size fixture ran with a
1,024-byte VM stack and trapped with a 128-byte stack. The validators refused
actual EM22 and EM44 outputs when given the other model. After a real ACK
unresolved-symbol link failure, both previously published files retained
their bytes and the original image ran again. [Boundary tests](tests/compiler-em22.test.mjs)

To replay with the pinned installation, run from the checkout root.

```sh
sh scripts/install-ack-em.sh "$PWD/.build/toolchains/ack-em"
ACK_EM_ROOT="$PWD/.build/toolchains/ack-em" CRISPBASIC_REQUIRE_COMPACT_CROSS=1 \
  CRISPBASIC_EM22_REPORT="$PWD/.build/compact-proof/em22.json" \
  node --test tests/compiler-em22.test.mjs tests/compiler-em22-corpus.test.mjs tests/compiler-em22-output.test.mjs
```

The compact CI artifact carries a separate receipt for each model.
Staging and relocating a distributable EM22 provider is the next packaging task.

`em_int` is useful as an EM execution reference before native-backend effects;
the same exported module can then run through a selected ACK native backend.
BBCSDL remains the separate BBC language oracle. ACK's public full-EM WASM
runner work supplies an upstream EM44/Node baseline for later adoption here;
CrispBASIC's full producer chain and dedicated browser gates remain EM05 work.
The compact EMVM is a separate integer-only engine that rejects unsupported
floating operations. Neither engine implies the rich BBC runtime or source
stepping; deterministic instruction budgets and resumable run/step hooks
remain explicitly scoped in SC02/SC06.

## Further compatibility work

| Stage | Owner / prerequisites | Completion boundary |
| --- | --- | --- |
| [EM01](docs/ack-em-roadmap.md#ownership-and-the-shared-task-ids) | ACK owns external EM/object, word/pointer, runtime and host contracts | Versioned producer/consumer rules and validators are agreed before enabling new output |
| [EM03](docs/ack-em-roadmap.md#em03): compact bridge | CrispBASIC, using the existing parser and C89 runtime | Both models execute independently on pinned ACK. EM22 has separate capacity and stack checks. |
| [EM04](docs/ack-em-roadmap.md#em04): rich direct EM | CrispBASIC, with ACK helper/runtime support | Shared semantic lowering and an executed BBC-compatible runtime for strings, arrays, scope, errors, exact integers and binary64 |
| [EM05](docs/ack-em-roadmap.md#em05): browser delivery | ACK stages/package, CrispBASIC adapter, Brickwright consumer | Every necessary stage ships and executes in actual workers; a browser frontend alone is not the toolchain |
| [EM06](docs/ack-em-roadmap.md#em06): native/foreign calls | ACK backends plus each language/runtime owner | Target-specific startup/ABI and bidirectional fixed-width/buffer-wrapper execution, with explicit ownership |

The compact bridge retains the existing checked signed32 contract, mapped
refusals and raw-byte console behavior. CP/M/DOS-specific adapters cannot be
relabelled as a generic EM host. Each stage records its own artifact identity;
textual EM, linked EM executables, full-interpreter execution and compact-VM
execution remain distinct results.

The rich compiler's binary64 profile still has exact tagged signed64 integers.
Changing C syntax to C89, or emitting EM directly, does not remove that runtime
requirement. EM04 must share evaluation-order, binding-capture, temporary
ownership, unwind and source-location decisions with the current C backend.
Runtime functions for strings, arrays, structures, dynamic LOCAL/PRIVATE,
PROC/FN/RETURN, DATA/input and ERR/ERL/REPORT$ require actual qualification.
No step routes BBC source through the ACK BASIC frontend.

### Wide values, machine models and native 64-bit targets

ACK's W64-1 work supplies exact signed/unsigned64 compiler/runtime operations
or qualified software helpers on declared existing models. W64-2 separately
defines versioned 64-bit word/pointer/address models, layouts and artifacts.
W64-3 supplies real native backends and OS/ABI runtimes, beginning with Linux
x86-64/AArch64. macOS ARM64 is the first Apple priority, then Intel macOS;
Windows x64 and ARM64 remain distinct PE/startup/ABI/distribution routes.
[W64-4](docs/ack-em-roadmap.md#w64-4) is CrispBASIC's adoption and qualification
lane. None of these capabilities follows from running the compiler on a
64-bit host, and no existing signed32 profile is silently widened.

Acceptance includes full-width arithmetic/conversion/formatting, values above
2^53 through session/debugger boundaries, layout and relocation checks,
cross-model rejection, ownership/resource failures, actual native/VM outputs
and independent consumer adoption. Extended floating precision is a separate
named profile; a binary64 runtime does not establish native x87 parity.

### Shared infrastructure and acceptance

SC01–SC08 scope shared target/capability metadata, console/time/GPIO/graphics
and lifecycle contracts, independent semantic vectors and benchmarks,
authenticated providers and staged outputs, deterministic/relocated packages,
production-versus-optional dependency policy, source stepping, exact-source
and artifact receipts, supplier adoption and current-status documentation.
The [task definitions](docs/ack-em-roadmap.md#sc01) supply owners,
prerequisites and negative controls. Existing useful reference tools remain
explicitly optional; default production replacements require working output
and provenance before a policy-complete claim.

Use MIT/BSD/Apache components as default production choices; GPL/copyleft
tools remain explicit optional/reference routes. The inventory includes every
selected compiler, linker and linked support library, even when installed
externally. Existing BBCSDL zlib and FreeType FTL notices keep their actual
identities and explicit dispositions; the policy does not relabel them.

The integrated milestone also scopes complete browser producer/ACK/linker/
runtime/runner delivery and mixed-language scalar/buffer ABI tests. Rich BBC
descriptors need ownership wrappers and exact wide arithmetic before that
ABI expands. Linux RISC-V64, FreeBSD and RP2350 are selective later acceptance
cells with their own executable use cases; none follows automatically from
EM emission, a logical board name or current Linux/macOS/Windows C99 output.

Preserve existing compact and C99 outcomes, compare actual guest execution
with the matching interpreter reference and independently expected results,
and retain source/toolchain/artifact identities. Host-C versus WASM-reference
parity does not replace execution of an emitted WASM or EM package. The exact
consumer compiler/runtime assets require their own checks after a deliberate
pin update; the historical adoption evidence above remains unchanged.

If the intended semantics cannot fit a target, retain the refusal or define
a separately named profile. An ACK backend does not establish full BBC BASIC
compatibility, every logical board profile, or arbitrary MCU firmware.

## Repository responsibilities

`crispbasic` owns BBC semantics, its standalone interpreter/compiler and the
compact lowering/runtime adapters. `sb3-creator` owns the qualified
pseudocode/BBC generators and reverse-reader contracts. Brickwright owns editor
state, engine selection and integration. `stc-compiler` retains its existing
MCU toolchains; `ack` owns retro compiler changes; `brickwright-media-lab` and
`bw-board` retain sample and machine evidence. ACK owns its EM contract,
toolchain, helpers, machine models and native backends; Cowgol owns its
independent direct EM backend. The shared roadmap coordinates interfaces and
fixtures without transferring BBC language semantics into those projects.
Coordinate exact source adoption through the existing
[repository process](.github/README.md).
