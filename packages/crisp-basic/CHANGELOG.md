# Changelog

All notable changes to CrispBASIC are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project tracks qualified supplier revisions and explicit platform/target
evidence rather than unverified feature claims; see [PLATFORM-SUPPORT.md](PLATFORM-SUPPORT.md)
and [VALIDATION.md](VALIDATION.md) for the exact scope of each gate.

## [Unreleased]

## [0.1.0-dev.11] - 2026-12-12

- Exercise save, reopen, edit, Run and exit in both compiled Linux IDEs after
  extracting the distribution to a new location. Restore Python 3.11
  compatibility in the CPC ROM build.

- Add a [single-file bilingual player and BASIC editor](examples/electron-starter/README.md#play-and-edit-in-a-web-browser).
  Connect all three tone oscillators to their gain nodes and flush incomplete
  screens before timed keyboard waits. Exercise both language editions in
  Chromium, the Brickwright runner and the independent compiled WASM host.
- Add surveys and a three-leg flight tutor, Storm, six tactics exercises,
  editable drawing procedures and a robot lab with 24 strategies across
  eleven boards. Use German letters in the launcher, activities and guest
  book. Record [174 more historical checkpoints](validation/electron-starter-depth-20261210/README.md).

- Complete the [Electron starter collection](examples/electron-starter/README.md)
  with BYE and guided cassette and book tours. Add visitor memory, a turnable
  cassette, manual maze walking, Turtle grid commands, seven-ink sketching,
  two piano layouts, six keyboard lessons, interactive plots, a clock with
  three views, new game challenges and interactive scenes. The package keeps
  direct launches, menu return and a running clock. Switch all 19 activities
  between English and German with L in INTRO or start with `--lang de`.
  Try the three-ring driving course, tactical hints, braking cues, a moving
  aim guide, paint commands and optional free walking. [Emulator comparison
  and new SDL output](validation/electron-starter-workflows-20261210/README.md)

- CrispBASIC CPC and the `cpc-fw` build of CrispBASIC Compact start the
  background ROMs with KL ROM WALK, as Locomotive BASIC does, so that Open
  CPC firmware's extension ROM in slot 7 (`build/cpc-ext.rom`: the maths
  pack, key expansions and the screen pack, CrispStrobe/open-cpc-firmware#11)
  takes over its jumpblock entries; CrispBASIC CPC's HIMEM is below what the
  ROMs take. Both test harnesses load `cpc-ext.rom` into slot 7
  (`CPC_EXT`), and CrispBASIC CPC's harness patches the jumpblock only once
  the firmware has written the whole entry.

- CrispBASIC Compact's `cpc-fw` test harness hosts files through Open CPC
  firmware's own cassette entries and file doorbell (request block `&B580`,
  CrispStrobe/open-cpc-firmware#9) instead of standing in for the entries
  with a stub in RAM; `tests/fw-keywords.mjs` needs that firmware.

- CrispBASIC CPC and the `cpc-fw` build of CrispBASIC Compact use the CPC
  6128's memory map, which Open CPC firmware now follows (its RAM from
  `&B100`, the high kernel jumpblock at `&B900`, the foreground ROM entered
  with the lower ROM off and the pool `&0040-&ABFF`): their workspaces moved
  into the static area `&AC00-&B0FF`, and HIMEM after boot is that of a 6128
  without a disc ROM (`&AB7F` in Compact; `&AB80`, the same top byte, in BBC
  BASIC's meaning in CrispBASIC CPC, which had `&B500`). CrispBASIC CPC's file
  request block moved from `&B790` to `&AE90`; Compact's common code runs at
  `&4000` and its program arena is fixed at `&6180-&AC7F` (19,200 bytes, was
  20,480). Both need Open CPC firmware with the 6128 memory map.

- The restricted WASM backend now runs `SOUND`, `SOUND OFF`, `ENVELOPE` and
  `ADVAL(-5..-8)` with BBC BASIC for SDL semantics (four-note queues, sync,
  flush, hold, 20 Hz note clock, 100 Hz envelopes) instead of stopping with
  "SOUND is not available". The queue model runs in the worker, so headless
  runs block and time identically; notes are reported as `sound` session
  events and rendered through Web Audio in browsers. New host imports:
  `crisp_host_sound` (async), `crisp_host_envelope`, `crisp_host_sound_free`,
  `crisp_host_sound_off`. Embedders staging files must add `src/bbc-sound.mjs`
  and `src/web-audio-sound.mjs`.

- Compiler refusals for interactive graphics on text-console targets now name
  the construct (`INKEY$ reads the keyboard while the program runs`, `SOUND
  plays sound`, `MOVE uses the graphics screen or window`), the refused route,
  and the routes that run it, instead of only the generic host sentence. The
  error code, line and column are unchanged.
- Add [CrispBASIC Compact](compact/README.md), a portable C89 BASIC
  interpreter with a small HAL, a host CLI and a Z80 build for the Amstrad
  CPC as one image or as two 16 KiB ROMs, with a regression suite that runs
  on both (`npm run test:compact`, `npm run test:compact-z80`).
- CrispBASIC Compact runs on the Open CPC firmware (`cpc-fw` build: two
  upper ROMs on the firmware jumpblock, common code in RAM below `&B800`)
  and gains `MODE`, `INK`, `BORDER`, `PEN`, `PAPER`, `LOCATE`, `PLOT`,
  `DRAW`, `MOVE`, `SOUND`, `TIME` and `INKEY$` behind optional HAL hooks.
- The `cpc-fw` build of CrispBASIC Compact is three upper ROMs: ROM 3
  (slot 2) holds the machine keywords, their firmware hooks and the stored
  copy of the common code, so ROM 1 and ROM 2 have room for new keywords
  (`compact/README.md`). Loaders need `slot2.rom` in upper ROM slot 2.
- CrispBASIC Compact's Locomotive extensions gain the file keywords
  (`OPENIN`, `OPENOUT`, `CLOSEIN`, `CLOSEOUT`, `#9` on `PRINT`/`INPUT`/`LINE
  INPUT`, `WRITE`, `EOF`, `LOAD`, `SAVE`, `RUN "file"`, `CHAIN [MERGE]`,
  `MERGE`, `CAT`) behind new `HAL_HAS_FILES` hooks: stdio on the host, the
  cassette/AMSDOS entries on the CPC (`src/files.c`, ROM 3), `RUN line`,
  keywords written without a following space (`FORn=0TO15`, `DIMvA(0,15)`),
  and `MEMORY` keeps the variables and only refuses an address in the arena
  below the program; on `cpc-fw` an address below Compact's RAM is accepted,
  and `POKE`, `CALL` and `LOAD` into Compact's own RAM are "Memory full". `INPUT` strips the quotes of a quoted item; `LINE INPUT` reads
  the whole line.
- Add physical-line and BASIC-line breakpoints to the
  [compiled WASI debugger](docs/debug-protocol.md#compiled-wasi-debugger).
- Let compiled WASM programs delete closed files in their
  [managed workspace](COMPILED-WASM.md#managed-file-workspace).
- Speed up compiled IDE startup over the native SDL pipe by returning
  more [host text](docs/compiled-graphics-abi.md#wide-host-text-revision-6-operation-54)
  per request.
- CrispBASIC Compact's C64 build compiles with llvm-mos by default
  (`compact/hal/c64/build.sh`, about 23% faster than cc65 at the same size);
  cc65 stays available as `build.sh cc65` / `npm run test:compact-c64-cc65`.
  The C64 assembly stays ca65 source and is translated for llvm-mos by
  `compact/tools/ca65-gnu.mjs`.

## [0.1.0-dev.10] - 2026-12-08

### Compiler and execution hosts

- Add [managed file workspaces](COMPILED-WASM.md#managed-file-workspace) to
  compiled WASI and Brickwright programs. Callers can reopen saved snapshots
  across runs and browser reloads. Worker runs transfer their own file buffers
  while preserving caller-owned bytes.
- Extend the [compiled EVAL subset](validation/ide-eval-20261204/README.md)
  with additional pure builtins and named array elements, with BBC BASIC
  errors for invalid arguments.
- Keep compiled programs responsive when timer handlers fall behind. Windows
  x64 and ARM64 qualification covers native graphics, timer progress, and
  Escape during renderer reply publication. See the [IDE build guide](docs/ide-build-status.md).
- Expose all 15 read bytes of a Circuit I²C reply through the
  [browser bridge](wasm/README.md#c-interface).

### Desktop IDEs

- Reduce SDLIDE menu renderer requests by reusing the selected font height
  for layout, drawing, and pointer tracking. Headless checks cover the File
  and Run menus in light and dark mode.
- Preserve locally edited workspace add-ins on macOS and Linux. The Linux
  launcher updates its executable atomically so an earlier process can finish
  with the version it had started.
- Verify that TouchIDE can reopen and run the exact bytes saved by SDLIDE
  through its file chooser.

### Package API

- Export `VERSION` from the browser entry point, using the same version
  reported by the Node API and CLI.

## [0.1.0-dev.9] - 2026-12-07

### Desktop previews and release assets

- Publish CrispBASIC-compiled SDLIDE and TouchIDE for macOS, Linux and Windows
  on x64 and ARM64, with a SHA-256 manifest covering the release assets.
- Verify Windows file selection, exact saves, Run, debugger stepping, menu
  contrast and keyword tooltips, and TouchIDE tap-to-Run and new-file creation.
  The ARM64 debugger now has enough assembly space for Windows paths.
- Guard caret queries during SDL font transitions, which fixes an Intel macOS
  crash during the SDLIDE Run recovery check.
- Update the Arduino Mega pin-map regression fixture to use the compiler's
  current error helper.
- Publish a separate restricted WASM archive with the 13 optional CrispLib
  providers, with pinned input digests and the corresponding licence notices.

### Native SDLIDE package continuation

- **Verified IDE packages**: `bundle:ide` consumes the exact locked resource
  stage and preserves the unchanged tokenized `SDLIDE.bbc` entry and arguments.
  Native launchers accept a bounded explicit binary-entry descriptor; generic
  text application behavior and asset names remain intact. Old launcher packs,
  corrupt or altered inventories, nonboolean executable flags and symlink
  inputs are refused before output publication.
- **Owned child lifetime**: Linux self-extracting IDE packages retain their
  resources through adopted descendants, forward signals to their process
  group and preserve the original editor exit status. Windows uses the job's
  active process count for the corresponding lifetime; its real native process
  regression is selected in Windows CI. The original Linux premature-cleanup
  failure and repaired execution are both preserved.
- **macOS IDE resource layout**: code remains in `Contents/MacOS`; IDE data
  resides under `Contents/Resources`. A narrowly validated internal symlink
  supports the original child-runtime lookup. Signing and ZIP handling retain
  that link and reject unsupported aliases. Generic runtime subtrees preserve
  their namespace, with SDL libraries in their library-relative resource path.
  Native signature/resource-seal qualification remains an explicit hosted gate.
- **Installed interaction evidence**: the relocated Linux x64 executable
  passes 16 checks through original SDLIDE, including exact editing/save/run,
  editor return, clean quit, an uninstrumented reopen/run, every extracted
  resource and both extraction cleanups. The existing direct stage passes its
  separate 13 checks. The complete package replay is selected in the existing
  Linux x64 SDL job; per-platform full GUI and versioned delivery remain open.
- **Verifier kernel-process handling**: the first hosted package run exposed
  rejection of valid unowned Linux process records with group/session zero.
  Cleanup now accepts and excludes those records from ownership discovery,
  while retaining PID/start-time/ancestry proofs and positive-group signaling.
  Original hosted failure, focused before/after regressions and the repaired
  16-check packaged replay are retained. An unchanged upstream 259-byte Linux
  `RUN` command-copy limit found by a long replay path is documented separately.

### IDE launch and build qualification

- **Tokenized IDE input**: the direct native SDL runner reads `.bbc` bytes and
  uses the native binary loader after framing validation. This repairs the
  unchanged chooser's quoted UTF-8/C1 transport failure and preserves original
  record numbers, including zero. Text preparation remains strict. Binary
  inputs above 4 MiB or the loader's 255 UTF-8-byte pathname limit are refused
  before launch; real SDL regressions cover literal bytes, error records,
  working directory, arguments, exit status and inherited launch overrides.
- **Verified SDLIDE directory**: `stage:ide` collects 27 unchanged upstream
  resources and two exact embedded DejaVu notices into a separate runtime
  directory. It verifies source/runtime hashes, retains original receipts and
  modes, and rejects corrupt, missing, overlapping or colliding inputs before
  publication. Target-normalized receipt names are reserved even when staging
  Windows/macOS resources on a case-sensitive host. The manifest states the
  separate debugger/add-in, generic bundle, platform and release boundaries.
- **Unchanged IDE execution evidence**: a Linux resource gate verifies a
  relocated SDLIDE stage and its original automatic clean-quit path. A separate
  Linux x64 verifier drives real public SDL events through open/edit/save/run/
  return/quit, observes the child exit status, and reopens the exact saved bytes
  without injection. Screenshots, successful replays and earlier harness
  failures remain in the validation record; other-host GUI and installed-IDE
  qualification remain separate.
- **Qualification job-log capture**: newer GitHub CLI versions can refuse
  terminal escapes even in piped job logs, leaving all otherwise successful
  checkout proofs unavailable. The adapter captures both streams and retries
  only that exact immutable log-read refusal once with the supported opt-in.
  Older clients retain their original invocation. Raw log bytes, checkout
  identity parsing, repeated preflights and all merge gates remain unchanged.
- **IDE child processes**: native SDL startup consumes and clears its four
  launch-only environment overrides before BASIC executes. A program launched
  by the IDE now loads its own source and directory, while the parent retains
  its requested batch lifetime. Real-runtime regressions run in every selected
  Linux, macOS and Windows SDL host job.
- **Public desktop build routing**: `build:sdl:native` selects the declared SDL
  target and routes supported Linux-to-Windows cross-builds to the desktop
  builder. Missing cross compilers and unsupported host/target combinations
  fail before source acquisition. Bundle help lists all seven native targets
  and the web route.
- **Reproducible whole-IDE audit**: `audit:ide` verifies unchanged pinned SDLIDE
  and TouchIDE blobs, then records source preparation and independent C-emission
  results for all 35 catalog targets plus native binary64. Both IDEs currently
  stop at explicit compiler refusals. The [IDE guide](docs/ide-build-status.md)
  records the actual Linux build/launch/Run result and remaining asset,
  interaction, distribution and compilation work.

### Next-wave compiler and host changes

- **EM22 compact target**: `em22` mirrors `em44` on ACK's 16-bit EM model
  (`-mem22`, exported `mes 2,2,2` EM companion, EM22 load-image validation
  with cross-model refusal) and runs on `em_int` in the compact qualification
  tier, including signed-32 boundary programs on a 16-bit-`int` target.
- **Consuming-value cleanup**: rejected unary strings, potentially owning
  single-argument builtin inputs and ordinary/compound stores release their
  values before caught-error transfer. Existing SQR, call and RETURN ownership
  contracts, aliases and source records remain intact. Four original failures
  also run as compiled WASM applications; statement-level conversion residuals
  remain explicit in the active plan.
- **Browser target qualification**: source and real-browser checks share an
  independent complete target-ID inventory, including EM44. This corrects the
  stale 34-target browser assertion while retaining exact C, metadata and alias
  comparisons across all 35 routes.
- **Standalone Wasm error handlers**: preserves PR #69's conditional native
  Wasm longjmp support for Emscripten builds. The original local/global handler
  program now runs through production direct/worker hosts and is required in
  the existing portable and browser qualification matrices. Nontrapping builds
  and the separate direct clang/WASI contract remain unchanged.
- **Existing empty array bindings**: whole-array `SWAP` preserves matching
  declared types, descriptor/string ownership and null bindings. A present-null
  left matrix operand reports `Syntax error` at the correct continued record,
  releasing pending values without committing the destination. Thirty-nine
  independently anchored programs preserve the original counterexamples and
  distinguish these bindings from unqualified bare LOCAL markers.
- **Scalar-structure call cleanup**: trapped errors during argument evaluation
  or reverse parameter binding release saved formals and evaluated actuals for
  calls with scalar structure parameters. The original repeated DATA failure
  remains unchanged; normal return, RETURN copyback, partial bindings and
  nested handlers retain their reference behavior.
- **Unexecuted release placeholders**: automatic integration ignores only a
  verified optional PR release cancellation with no runner, no steps and a
  zero-duration execution record. Selected jobs, earlier executed failures,
  malformed metadata and independent checks retain their full requirements.
- **Array and DATA error parity**: preserve context-dependent missing-array
  errors, string bound/axis/index type errors, re-DIM shape identity, missing
  and excess subscript precedence, and continued undefined-write records.
  Malformed numeric DATA keeps earlier evaluation failures and releases
  unfinished string operands. Failed whole-array operands release staged
  values and retained destinations before error transfer. Full original
  counterexamples, native/WASM anchors and portable Windows coverage accompany
  the changes. The [array and DATA qualification record](https://github.com/CrispStrobe/crispbasic/blob/22f41d2157fd474398303acd7b9759ce752158ae/validation/array-data-errors-20261203/README.md#remaining-boundaries)
  names the null-array and DATA parser limits at that revision.
- **BASIC-line debugger breakpoints**: the native session API accepts
  `setBreakpoints(lines, {lineKind: 'basic'})`, and the CLI accepts
  `--line-kind basic`. Both select BASIC source numbers while preserving
  physical-line defaults, statement hook locations, stepping and the shared
  64-breakpoint limit. Source-number validation uses the compiler's `1..65279`
  range; stop events continue to report both coordinates.
- **Debugger CLI**: `crispbasic debug` adds interactive and scripted physical-line
  debugging, exact scalar watches and JSON transcripts. Runtime failures retain
  their exit status, terminal waits end with the child, and cancellation reaps
  owned processes. Transcript accumulation has a separate bound.
- **Source-package verification**: `npm run verify:release` checks the actual npm
  inventory against advertised exports and required documents, rejects invalid
  SemVer and unmatched release headings, and disables package lifecycle hooks.
  The check is required by the ordinary source-test gate.
- **MinGW x64 trapped-error repair**: native trapping builds request the C
  runtime's supported non-SEH jump mode while retaining explicit BASIC cleanup.
  Global/local/rethrown errors and existing file-record anchors run
  under three optimization levels in the actual Windows compiler gates.
- **Error-scope bindings**: trapped errors discard saved LOCAL and parameter
  ownership beyond their handler checkpoint while retaining the current values.
  Discarded PRIVATE control records keep that declaration active. Normal returns
  still restore retained saves. Native/WASM oracle regressions preserve the
  exact counterexample and cover scalar, array and structure ownership.
  Invalid `RESTORE ERROR` cannot revive a discarded local checkpoint and keeps
  the native/binary64 reference error behavior.

- **Native binary file records**: opt-in `PRINT#` and `INPUT#` use the pinned
  BBCSDL default five-byte numeric records and CR-terminated strings. The
  reconciled codec preserves binary64 narrowing, legacy integer decoding,
  evaluation/error order and managed 256-byte stream windows. Alternate
  `*FLOAT64`/`*FLOAT80` modes and non-native filesystem targets remain refused.
- **Native source debugging**: an explicit POSIX C99 process protocol provides
  physical-line breakpoints, stepping, exact scalar snapshots and bounded
  cancellation. It restores PROC/FN depth after trapped errors, preserves
  buffered files on cooperative termination and reaps owned processes. Public
  package entry points and actual compiler-suite coverage accompany the
  [capability contract](docs/debug-protocol.md).
- **Bare `IF` and hosted `TIME$`**: a condition ending its physical record
  evaluates once without making the following record conditional. Native C99
  `TIME$` returns the BBCSDL wall-clock format; compact and cross targets refuse
  it. A trapped string condition now releases its temporary and reports BASIC
  error 6 (`Type mismatch`). Errors after a successful function return restore
  the caller's BASIC line, including continued records, while errors inside
  the function retain the callee's line.
- **SDL launcher signal handling**: forwarded signals remain blocked until the
  parent has installed the child PID and the child has restored its handlers.
  The deterministic fork-race regression is required in selected SDL jobs.

The original next-wave proposals are preserved in
[PR #60](https://github.com/CrispStrobe/crispbasic/pull/60). The later CLI and
package-check proposals, their repairs and the Windows error-unwind follow-up
are reconciled in [PR #63](https://github.com/CrispStrobe/crispbasic/pull/63).
The merged BASIC-line debugger continuation in
[PR #64](https://github.com/CrispStrobe/crispbasic/pull/64) includes #63's
follow-up for native ARM `RESTORE ERROR`: binary64 storage no longer selects
the explicit WASM profile's catchable error semantics. The subsequent #65 and
#66 gates qualify their exact integration trees, as recorded in PLAN. The array
and DATA continuation #67 merged as `d9d2bca` with its exact tested tree. Its
actual merge ancestry, scalar-structure cleanup and narrowly reviewed
release-placeholder policy repair are preserved in
[PR #68](https://github.com/CrispStrobe/crispbasic/pull/68). Its complete
current-head/current-base qualification remains required. Release
publication and downstream supplier adoption remain separate work.

### Added — Independent C99 & Compact C89 Compiler
- **`PRINT` tabulation and spacing**: `SPC(n)`, `TAB(x)`, and `TAB(x, y)` with
  exact column tracking, `WIDTH` wrapping, `COUNT`, and `~` hex-mode parity
  across native, binary64, and compact C89 profiles.
- **`PRIVATE` static-local variables**: persistent per-procedure scalar and
  array bindings inside `DEF PROC`/`DEF FN` with exact BBCSDL dynamic-scope
  save/restore and recursion semantics.
- **Single-line `DEF FN` placement**: pass-through execution for single-line
  `DEF FNname(...) = expr` definitions and unconditional `ERROR` termination,
  while preserving strict `definition-fallthrough` refusal for multiline `DEF`.
- **Intra-frame line control flow**: `GOTO`, `GOSUB`/`RETURN`, and computed
  `ON expr GOTO` / `GOSUB` / `PROC` (with `ELSE` fallback and exact `ERR 38` /
  `ERR 40` / `ERR 41` diagnostics) in C99. Compact C89 supports static-target
  `GOTO`, `GOSUB`/`RETURN`, and computed selection among static `ON ... GOTO` /
  `GOSUB` targets within its checked-integer subset; `PROC` remains refused.
- **User-defined structures and structure arrays**: `DIM s{...}`, prototype
  `DIM inst{} = Proto{}`, inline/prototype 1D/ND structure arrays `items{(i)}`,
  nested sub-structures, array members, whole-structure copy/`SWAP`, `LOCAL` and
  `PRIVATE` structure bindings, whole structure-array parameters `s{()}`,
  `DIM(s{()})` / `DIM(s{()}, d)` queries, and `LOCAL s{()}` (while keeping raw
  `DIM(s{})` memory-layout queries strictly refused with `forbidden-feature`).
- **Whole-array expressions, matrix dot product, and `RETURN` arrays**: staged
  whole-array copies, element-wise arithmetic, compound assignments, `MOD(arr())`,
  matrix dot product `C() = A() . B()` (with element-count destination storage
  and post-sum conversion matching BBCSDL), and `DEF PROCp(RETURN arr())`.
- **Scoped error trapping**: `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`,
  `RESTORE ERROR`, `ERR`, `ERL`, `REPORT`, and `REPORT$` with dynamic scope and
  `GOSUB` unwinding, including native ASan/UBSan regression coverage.
- **Multi-segment `INPUT` prompts and continued `DIM` lines**: multiple embedded
  prompt strings and `'` newlines in `INPUT` / `INPUT LINE`, plus conventional
  paired backslash continuations (`\`) in `DIM` array and structure declarations.
- **Opt-in native byte-stream file I/O (`--allow-file-io`)**: explicit opt-in on
  `native` for `OPENIN`, `OPENOUT`, `OPENUP`, `CLOSE#`, `BGET#`, `BPUT#`,
  `GET$#`, `EOF#`, `EXT#`, and `PTR#` (preserving default `unsupported-file-io`
  refusal; the later native record extension is described above).

### Added — Compiled Graphics, Desktop Packaging & CI Qualification
- **Compiled graphics ABI revision-2 queries**: `POS`, `VPOS`, `GET(x, y)`,
  `GET$(x, y)`, and `WIDTH(string$)` verified across Chromium, Firefox, and
  WebKit against full SDL BASIC for both `wasm32-wasi` and `wasm32-brickwright`.
- **Opt-in native compiled SDL graphics (`--allow-native-graphics`)**: C99 pipe
  bridge and pinned SDL host runner (`src/compiled-native-graphics-host.mjs`,
  `src/native-sdl-graphics.mjs`) qualified on Linux x64/ARM64 and macOS x64/ARM64
  (preserving default `unsupported-graphics-target` refusal).
- **Windows ARM64 SDL & optional macOS signing hooks**: native `windows-arm64`
  full SDL bundle build/PE-validation/execution route and opt-in macOS
  Developer ID signing/notarization configuration hooks (`scripts/build-sdl-desktop.mjs`,
  `.github/workflows/sdl-macos-distribution.yml`), keeping ad-hoc signing as the
  deterministic CI default.
- **Hardened automatic integration**: `.github/workflows/auto-merge.yml` and
  `.github/scripts/auto-merge.mjs` enforcing complete current-head qualification
  across selected CI tiers before merging to `main`.

### Qualification Milestone (`944b88cc` / `7039cfc`)
- The [qualification snapshot for Priorities 1–10](https://github.com/CrispStrobe/crispbasic/blob/7039cfc71244b340274905fa7d93f06b7da0b8d7/PLAN.md)
  records the scope completed at this milestone. Supplier
  `944b88cc` passed all 26 required hosted jobs, including native and WASM
  execution, Windows/macOS compiler and portable CLI routes, ARM CPU emulation,
  and Chromium/Firefox/WebKit SDL graphics. The Markdown-only follow-through
  `7039cfc` does not identify a new compiler qualification.
- The separate external corpus gate passed all 14 required jobs at
  [bbcbasic `b67b5068`](https://github.com/CrispStrobe/bbcbasic/commit/b67b50688c08523987fca8b11ecacc2bbcd79d0c),
  including 68 unchanged-original artifact builds across all 34 registered
  targets, 182 exact outcomes, and the selected Pico/Uno cold boots.
- The separate downstream adoption gate passed its eight selected hosted jobs
  at [Brickwright `342c7cc1`](https://github.com/CrispStrobe/brickwright/commit/342c7cc16af5b6f6e512388e77e27cbcfaddebbc).
  These records establish source integration and the stated executions; they
  do not establish physical-board execution, Windows native compiled graphics
  pipes, a public notarized distribution, or a deployed editor release.
