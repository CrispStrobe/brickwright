# Independent IDE compiler roadmap

This is the implementation sequence for independent whole-IDE compilation under
[the IDE work plan](../PLAN.md#ide-workflows-and-hosts).
The P20 identifiers below refer to compiler tasks for the two IDEs. They do not
replace shared SC/EM/W64 tasks or add commitments to another repository.

The [IDE build guide](ide-build-status.md) covers interpreter-backed packaging;
this document scopes independent BASIC-to-C compilation of the original IDE.

The [compiled application roadmap](../COMPILED-APP-ROADMAP.md) generalizes the
IDE's in-process host work into an app SDK and packages for desktop, Android,
iOS and the web. It replaces the fixed interpreted dispatcher for its AOT
profile and gives ordinary applications their own acceptance fixtures.
P20 retains unchanged-IDE compatibility; it is not a requirement that every
mobile app or generic app exporter support the IDEs' native host calls.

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
The [compiler working rules](../PLAN.md#working-rules) and [CI workflow contract](ci.md) remain authoritative.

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

**Status: native SDL provider working.** Graphics ABI revision 5,
operation 22 executes `SYS` in the native SDL renderer process with a closed
provider table covering every name in the two IDE bodies (see the
[graphics ABI](compiled-graphics-abi.md) and
[validation](../validation/ide-sys-20261204/README.md)). Both locked IDEs
emit C on the native SDL route. The provider admits typed arguments and
documented copies between the compiled program and renderer memory.

Both WASM targets recognise 37 literal IDE symbols that are absent from
the pinned SDL web interpreter, including `SDL_PushEvent`, the Android
probes and Windows API names. Lookups return zero. Direct calls raise
BASIC error 51 before evaluating arguments. Both WASM targets also read
and write TouchIDE's `@ox%` and `@oy%` through the SDL web mailbox.
The browser provider also handles TouchIDE's audio device close and clear.
The mailbox reads and writes the renderer's pan and zoom slots. Revision
10 adds the window flags and fullscreen calls and scalar VDU fields used
by TouchIDE. A default browser audit reaches the file-open expression at
115:6. With `npm run audit:ide -- --browser-file-io`, revision 11 gets past
TouchIDE's `CHAIN` at 358:24 to the string-array address at 492:7.
Revision 12 admits SDLIDE's window title, performance counter and render-scale
hint. The WASM memory profile handles its string-accumulator lookup at
152:45 and the guarded `EVAL` tokeniser read. Revision 13 adds palette words
and the selected read-only VDU bytes. The WASM compiler saves and restores
the timer routine's guarded snapshot through `LOCAL $$Accs%%`. Revision 14
dispatches `SDL_CaptureMouse` to the browser backend with its reference result
conventions. Revision 15 passes SDLIDE's window-handle comparison at 1288:53.
The WASM memory profile now handles descriptor moves for line and range edits
in both editors. Tokenized WASM input preserves TouchIDE's binary save template
at 919:13. The compiler handles its private clipboard and the byte views
used to read and renumber tokenized editor lines. SDLIDE's direct window
flag query uses the existing mailbox. Its desktop printer command raises
BASIC error 255 on WASM. Both routes handle the byte-array records in SDLIDE’s Undo routine
and its popup array initializer. With browser file I/O enabled, unchanged
TouchIDE emits C on both targets. Its trailing Android-only function
reports BASIC error 51 if called. Both targets build unoptimized modules
that display TouchIDE’s file list and run a seeded program in headless
Chromium. The 20-column `*DIR` output goes to a temporary spool file the
compiled editor can read back. The browser handoff test overwrites a
tokenized file, deletes another file, and checks that SDL sees both
changes at `CHAIN`. The unchanged TouchIDE UI also passed an edit, save and
run smoke test in headless Chromium on both targets. The child program
printed the updated text from the saved file.
The compiler lowers SDLIDE’s two quoted BBC runtime launch forms to a
typed Run request. In headless Chromium, both compiled launcher fixtures
write a temporary tokenized program, run it in a separate SDL iframe,
and still accept keyboard input in the original session. Help links use
an optional URL provider. Revision 17 saves, clears and restores SDLIDE's
toolbar colour word and graphics cursor state. Both targets match the
pinned interpreter in headless Chromium on normal return and when an
error discards the saved fields. Both WASM targets now compile Compare's
indirect allocator calls and read the packed byte size of a structure
format. Numeric views also let Compare rebind structure pointers while
walking the list of allocated edits. Revision 18 lets `PROCputkey`
read the SDL keyboard queue and enqueue a synthetic byte. Revision 19
supports `LOCAL @char.x%, @char.y%` in the message-box routine.
Revision 20 saves and restores its 80-byte VDU state. Renderer-owned
font and clipping references stay inside SDL. Revision 21 copies the
palette and clipping rectangle contents and supports detaching both
VDU resources. Both WASM targets compile the linked dialog library's
packed allocations and indirect callback calls. Revision 22 reads
`@vdu%!0` and `@vdu%!4` for the dialog mouse handler, and browser array
handles support list-box data, column widths and selection state.
Revision 23 composes blend modes and measures text using the active
TrueType font. Compiled word accesses through saved cursor references
use the existing VDU field requests. Revision 24 renders UTF-8 glyph
surfaces and supports texture creation, blending, clipped copies, and
cleanup. The renderer keeps those objects behind session tickets. Both
browser targets now emit C from the unchanged, pinned SDLIDE source.
The remaining text work is font script and direction control for
bidirectional shaping. The pinned browser interpreter's `SYS` lookup
returns zero for the TrueType rendering and shaping calls.

### Full browser builds

The revision 24 headless suite verified surface conversion, full and
cropped copies with pixel readback, and stale-ticket rejection on both
WASM targets. The full SDLIDE emits about 11 MB of C per browser target.
For large WASM frames with error checkpoints, the compiler groups
ordinary statements and branch conditions into separate C functions.
The original frame still owns all BASIC jump targets and error
checkpoints. The native C audit is byte-identical for both IDEs.

SDLIDE's full-size editor arrays exhaust the default 16 MiB WASM memory.
Use 64 MiB of fixed memory and a longer toolchain timeout with Emscripten
3.1.64 and the files from the [locked BBCSDL revision](../ide/upstream.lock.json).

```sh
node bin/crispbasic.mjs compile "$BBCSDL_CHECKOUT/examples/tools/SDLIDE.bbc" \
  --target wasm32-wasi --allow-file-io --library-dir "$BBCSDL_CHECKOUT/lib" \
  --wasm-memory 67108864 --timeout 520000 --output sdlide.wasm
```

On the Linux x64 build host the two optimized targets produced the same
19,015,111-byte module. They took 303–309 seconds and peaked at about
2.8 GiB of resident memory. A headless Chromium probe using 64 MiB
reached the blank editor and ran a tokenized workspace program with F9.
Pass `commandLine: ''` to `createSDLStream` to open a blank editor, or
pass a tokenized filename from its workspace. Both TouchIDE targets passed the
same headless edit, save, reopen, and Run replay. The child output contained
the newly saved text.

Add `--readable-menus` to the SDLIDE compile command to use the optional
menu variant. Its active File menu labels draw in the foreground colour,
and disabled items use a readable gray. It uses renderer `WIDTH` queries
and redraws when the selection or viewport changes. The first File menu
refresh took 4.3 seconds in the headless probe, with 221 graphics requests
in the measured interval. The unchanged editor took 15.1 seconds and made
1,186 requests. The variant probe used Emscripten `-O1` and 64 MiB of
fixed memory. The unchanged probe used `-Os` and a diagnostic copy with
its declared memory increased from 16 MiB to 64 MiB. The menu still takes
seconds to appear. [Rendered File menu](../validation/ide-sys-20261204/sdlide-web-file-menu.png)

A later headless comparison held the compiled editor fixed and changed only
the renderer. The same 63 `WIDTH` calls took 3.8 seconds before the change
and 1.9 seconds after it. The first File menu refresh took 4.3 seconds
and 2.3 seconds respectively. The rendered menu region matched pixel for
pixel. The renderer uses the same width calculation directly on the GUI
thread when its event queue is empty. These figures are single-run
measurements in headless Chromium on macOS arm64.

Revision 26 introduced batched widths to the browser menu variant. It measures each
row's label, shortcut and two mnemonic underline widths together, then
reuses the underline measurements when the selection changes. Two paired
headless Chromium runs on macOS arm64 used the same revision-26 renderer.
The first File menu refresh went from 2.18–2.58 seconds with 63 individual
width requests to 0.72–0.79 seconds with 22 batch requests. The menu region
matched pixel for pixel in all four captures.

The six top-level menus also retain each row's exact widths across opens
with the bundled DejaVu Sans GUI face. SDLIDE matches the label, shortcut
and underline text along with the active encoding and font height.
A changed recent-file entry is measured again. Menus with a custom font,
a fallback font or a popup still measure their rows when opened.
The browser replay accepts `--menus` for the cached build and
`--menus-baseline` for the earlier width-batched build. Both runs record
click-to-menu-poll timings, width request counts and menu screenshot hashes.
With the same revision-26 runtime in headless Chromium on macOS ARM64,
reopening File took 872 ms before the cache and 522 ms with it. Run went from
924 ms to 642 ms. Those reopens went from 22 and 12 width requests respectively
to zero. After opening a file, the next File menu open measured one changed
row. All six captured menu regions matched their baseline pixels. These are
single-run timings on the same host. First opens still measure every row.

The browser replay also records request counts and time by graphics operation.
In a comparison with the same compiled SDLIDE, the renderer skipped the
caret query when the display queue and the GUI event handler were idle.
Width requests synchronize through the measurement itself. The 22 File
menu width requests took 346 ms before the renderer change and 68 ms after.
The 12 Run menu width requests took 182 ms and 16 ms. All six captured
regions again matched their baseline pixels. Mouse and OS commands were
among the largest costs on cached opens. Total menu timings varied between
opens.

The `--mouse` replay records 64 idle mouse queries across two pointer
positions. In one headless Chromium comparison on macOS ARM64, median
latency dropped from 16.56 ms to 1.33 ms and the 90th percentile dropped
from 17.73 ms to 1.44 ms. Both renderers reported the same BASIC
coordinates. SDLIDE samples the initial pointer before submitting the
menu border, so the query can use the idle path when the queues are clear.
With the same renderer pack, the six File and Run menu samples spent
106–275 ms in mouse queries before moving the sample and 1–3 ms after.
The open and dismissed menu regions matched pixel for pixel. Total menu
times varied, with font, refresh and other display work still visible in
the trace.

The `--caret` replay measures idle `POS` and `VPOS` together and checks
that each query observes earlier VDU cursor movement. The browser SDL
renderer reads the caret on the GUI thread when the display and SDL event
queues are idle. Pending events use the ordered caret query. In two paired
headless Chromium runs on Linux, median time for the two idle queries
fell from about 33 ms to 0.21–0.23 ms.

The browser renderer also reads idle `POINT`, `TINT`, and screen
`GET(x,y)` on the GUI thread. The `--readback` replay checks idle
reads and draws followed by a read. It covers palette indices, RGB
values, UTF-8 characters, and positions outside the viewport. In two
paired headless Chromium runs on Linux, median time for the three idle
reads fell from about 50 ms to 3.9–6.4 ms.

The browser menu variant now requires revision 27. It uses
[SDL backdrop textures](compiled-graphics-abi.md#sdl-backdrop-textures-revision-27-operation-92)
to save and restore the editor behind an open menu. The renderer copies
the rectangle within the GPU and retires the texture ticket when the
menu closes. SDLIDE uses its bitmap commands if the rectangle cannot
be captured. In headless Chromium on macOS ARM64, reopening File took 328 ms
with the bitmap commands and 253 ms with the texture. Run took 333 ms and
255 ms respectively. The same renderer pack drew both builds. All six
menu captures matched after opening and after dismissal.

The `--display-cli` replay measures font changes and refresh commands
against the same compiled SDLIDE input and compares the presented pixels.
In one headless Chromium comparison on macOS ARM64, median idle font
switch time fell from 54.41 ms to 1.93 ms. `REFRESH OFF` went from 8.89 ms
to 0.84 ms and `REFRESH ON` from 14.70 ms to 0.92 ms. Each median covers
20 calls. A bare `REFRESH` waits for the frame. Both runs produced
identical font widths and inherited font heights after mode changes.
The File and Run menu images matched after opening and dismissal.
Total menu timings varied with the queued display work.

For an explicit `REFRESH`, the GUI wakes the worker when it completes
the frame. The worker checks cancellation while waiting. The
`--display-cli` replay includes timings for explicit refresh and checks
the presented pixels with automatic refresh both off and on.

The `--inkey` replay submits 20 rows of VDU text before each `INKEY(0)`.
With the same compiled SDLIDE input and 12 samples per runtime pack,
median key-poll latency fell from 93 ms to 28 ms and the 90th percentile
from 130 ms to 38 ms. Nonblocking keyboard reads can complete while the
renderer draws. The menu replay measures the explicit `REFRESH`
acknowledgement after backdrop capture and records the first timed menu
key poll separately.

The SDL web renderer yields to the browser as soon as the SDL event queue
is empty. It continues draining queued events and still acknowledges an
explicit `REFRESH` after rendering its frame. The `--inkey` replay also
records gaps between animation callbacks while the renderer processes VDU
text, which exposes time spent occupying the browser's main thread. In one
paired headless Chromium run on a busy Linux host, the 90th-percentile gap
fell from 450 ms to 167 ms. Median `INKEY(0)` time while drawing fell
from 274 ms to 88 ms. The same compiled SDLIDE program produced identical
File and Run menus and identical toolbar highlights.

The compiled SDL worker wakes when the browser publishes VDU bytes, a
graphics request, or the end of the stream. While idle it still checks for
physical Escape on a bounded wait. The `--inkey` replay records 64 idle
keyboard polls as well as the polls that follow VDU output. In two paired
headless Chromium runs on Linux, median idle `INKEY(0)` latency fell
from about 1.2 ms to 0.07–0.11 ms with the same compiled SDLIDE program.

When a VDU burst fills the SDL event queue, the GUI wakes the worker as
soon as the queue drops below its limit. The `--burst` replay measures
batches of 2,048 plots and checks the final pixel with an ordered `TINT`
query. In two paired headless Chromium runs on Linux, median completion
time was 71–87 ms with polling and about 66 ms with the wake-up.

When a write fills the 64 KiB VDU byte buffer, browser writers can wait
for space through shared memory. The worker checks for a waiting writer
after each 1 KiB of output it consumes. Older runtime packs and browsers
without asynchronous atomic waits use the timer fallback. The `--ring`
replay submits 16,384 VDU plots in one write and checks the final pixel.
In two paired headless Chromium runs on a loaded Linux host, median
completion time fell from 765 to 711 ms and from 1,023 to 947 ms. The two
runs recorded 155–170 full-buffer retries with notifications and 222–236
with polling.

When the worker frees space between a rejected write and the attempt to
arm the space signal, the browser retries once in the same turn. It
yields on repeated reports of available space without a successful
write. The `--ring` replay counts how often space opens during this
interval and how often the writer retries immediately.

The browser stages each VDU block once when the runtime supports writing
from an offset within the staging buffer. After a partial write, the
producer resumes at the first unpublished byte. Older runtime packs use
the original write entry point. The `--ring` replay records the number of
staging calls alongside the blocked writes and timings. In two paired
headless Chromium runs, staging calls fell from 371 and 450 to 20 in
each run, which is two calls per draw. Median draw time went from
588 to 496 ms in one pair and from 581 to 696 ms in the other.

The compiled WASM worker transfers each owned output chunk to the
browser. The browser keeps an independent snapshot when a display
callback receives the chunk. In a headless Chromium probe with two
chunks totaling 131,008 bytes, both buffers transferred and the
browser's byte copies fell from four to two. The final output matched
byte for byte after the callback modified and detached both buffers.

Browser streams can also wait for lifecycle notifications. The renderer
signals when it is ready, finishes, or exceeds the optional byte-capture
limit. Startup keeps its deadline. Older packs and browsers without
asynchronous atomic waits still use the timer. The `--lifecycle` replay
counts status reads while idle and then checks that the stream drains
and closes successfully. In headless Chromium, the older pack made 90
status reads over 750 ms of idle time. The notification-enabled pack
made zero, and both streams drained and closed with exit code zero.

Explicit browser `REFRESH` also uses notifications without a periodic
retry. The renderer wakes the waiting worker when it presents a frame
or a mode change clears the pending refresh. Shutdown wakes a worker
through the same signal. The transport fixture covers a frame
acknowledgement after the worker parks and cancellation that arrives just
before the wait.

A full SDL event queue uses a separate notification counter for available
space. The producer samples it before checking capacity, so a dequeue
or shutdown during the check wakes it even if the queue size changes
again. The transport fixture covers capacity and cancellation before
and after the producer parks.

Synchronous SDL commands retain the original semaphore for their
acknowledgements. Posting the semaphore also notifies the waiting
browser worker. Shutdown sends a separate notification even when an
earlier event consumed its semaphore post. The transport fixture
covers acknowledgement on each side of the wait and cancellation
when the worker is already parked.

Browser SDL workers also sleep while the application is in the
background. The foreground event restores the render target and wakes
the worker directly. The native foreground countdown depends on a timer
that the browser build omits. The `--foreground` replay injects SDL
lifecycle events and checks that pending graphics and presentation resume,
then verifies disposal while a request is waiting in the background.

With lifecycle notifications available, a browser VDU writer that has
armed the full-buffer signal waits for space or shutdown. Earlier
runtime packs retain the bounded wait. The `--write-wait` replay
holds the renderer in the background with a full buffer and checks
both foreground progress and cancellation. With the same WebAssembly
pack in headless Chromium, the writer armed the space signal 19 times
with the timer and once with notifications over a 300 ms pause. Both
versions finished the 96 KiB write on foreground and released a second
blocked write on shutdown.

The renderer worker also sleeps without a timer when the VDU ring and
request mailbox are empty. Writes, requests, stream close and disposal
wake it through the transport signal. SDL wakes the same worker after
publishing physical Escape or shutdown. The `--idle-escape` replay
presses Escape on an idle canvas and checks the resulting stream error.
The lifecycle replay also checks for a single completion publication
while retaining the canvas.

Browser `GET` and positive `INKEY` wait on the same worker
signal. SDL notifies after publishing a key in its existing queue.
Timed reads wait for the remaining centiseconds, and zero or negative
`INKEY` calls use the original nonblocking reader directly. The
`--key-wait` and `--source-key-wait` replays check blocking reads, timeout,
and Escape during a pending read in compiled and interpreted BASIC.

Positive browser `WAIT` sleeps for the remainder of its
deadline and wakes for Escape or shutdown. An ordinary keyboard event
stays queued for the next read, while the wait continues to its
deadline. Zero and negative waits retain their yield behavior. The
`--wait` and `--source-wait` replays exercise all three forms, queued
input and Escape in compiled and interpreted BASIC respectively.

A browser `SOUND` that fills its channel queue waits for playback to
consume a note. The audio callback wakes the producer after publishing the
read position. The `--source-sound` replay checks normal playback, Escape,
and debugger Stop while a sustained note holds the queue full.

Browser graphics requests wait directly for the renderer reply when
the runtime also supports lifecycle notifications. An exit, capture
overflow or cancellation wakes any pending request during shutdown.
Older packs keep the bounded wait. The `--wait` replay records the
number of mailbox status reads for each request. With the same
WebAssembly pack in headless Chromium, a 350 ms wait took about
351 ms and went from 21 status reads to two.

The `--toolbar` replay measures the frame drawn on mouse hover over File
and Run and after the pointer moves away. The toolbar redraw uses one
viewport height for the bitmap and all its button overlays. Previously
each overlay read the height again, waiting for queued graphics even
though the viewport had stayed the same. In six paired headless Chromium
samples on macOS ARM64 with the same renderer pack, each pointer move
needed 12 fewer viewport reads and the median move-to-frame time fell
from 1.13 seconds to 239 ms. All six toolbar regions matched pixel for
pixel.

SDLIDE needs a revision-25 renderer for its `!436` keyboard expansion
check. In headless Chromium on macOS arm64, SDLIDE inserted a character,
saved the tokenized file, and ran it with F9. A fresh editor opened the Load
dialog with Ctrl+L, found the file in the list box output, and opened it by
name. It then removed the character with Backspace, saved, and ran again.
The replay checks the complete tokenized file and the child output after
each save. It waits for the editor to return to its idle loop after each
key, because SDLIDE flushes pending keys after cursor movement.

Run the [headless replay](../validation/ide-e2e-20261204/sdlide-web-replay.mjs)
with the compiled SDLIDE program, a matching SDL web runtime pack, and a
checkout containing the locked BBCSDL revision.

```sh
node validation/ide-e2e-20261204/sdlide-web-replay.mjs \
  sdlide.wasm "$CRISP_BASIC_SDL_WEB_PACK" "$BBCSDL_CHECKOUT"
```

Add `--startup-failure` to run with WebGL disabled and check that SDL
returns the renderer initialization error to the page without opening
a modal dialog.

The pinned SDL interpreter and both compiled WASM targets agree on the
94-byte dialog format and its allocation lifetime. A shorter view rebound
through `PROC_setptr(RETURN d{}, p%%)` updates the same record as the
full view. The compiled tests recover the address through `PAGE` and
`!340`, share the updated title across bindings, and call both a stored
routine slot and a definition value passed through a `RETURN` parameter.
They also check that raising `HIMEM` discards handles to installed
libraries and that a reinstalled library supplies fresh handles.

#### Browser debugger and profiler

In the original headless Chromium replay, SDLIDE's
`Debug Program` launched the browser child with the locked `sdldebug.bbc`
and `memusage.bbc` libraries. The child exited with BASIC error 51. The
debugger calls `SYS "malloc"` and the browser runtime exports `SDL_malloc`.
A diagnostic copy using `SDL_malloc` reached the next boundary and stopped
with `Assembler code is not supported in WebAssembly`.

The SDL web renderer now exposes portable controls for an opted-in interpreter
child. Set `module.ENV.CRISP_BASIC_DEBUG = '1'` during `preRun`. The child pauses
at the next statement after `TRACE STEP`. The host reads
`_crisp_sdl_debug_state()` and `_crisp_sdl_debug_position()`. The state is 0 for
disabled, 1 for running, 2 for paused, and 3 for finished. The position is a
statement byte offset relative to `PAGE` while paused.

`_crisp_sdl_debug_command(code, start, end)` accepts 1 for pause at the next
statement, 2 for continue, 3 for single-step, 4 for stop, or 5 to run until
the statement offset falls within the half-open `[start, end)` range. It
returns 1 when it accepts the command and 0 otherwise.

A paused browser debug child waits on the interpreter's wake signal.
Debugger commands, physical Escape and shutdown wake that wait. The
`--debug-escape` replay sends Escape to the paused child and checks its
exit code and output.
Stop also wakes a debug child waiting for the foreground. The
`--debug-background-stop` replay checks that the interpreter finishes
while the renderer is still backgrounded.
Stop also releases an explicit refresh wait after SDL has accepted the
frame request. The renderer can finish presenting the frame independently.

An SDLIDE browser host can import `createSDLIDEWebDebugger` and
`prepareSDLIDEDebugProgram` from `@crispstrobe/crispbasic/sdlide/web-debug`. Pass
`bridge.editorOptions` from the created bridge into the compiled WASM editor
session alongside its workspace. For each Run payload,
`prepareSDLIDEDebugProgram` identifies the locked Debug Program prelude
and returns replacement bytes and child environment settings.
Use them to launch a fresh interpreter child, then
pass its runtime to `bridge.connect(runtime)`. The returned disconnect
function releases the connection early if needed. The host needs a web
runtime pack with `interpreterDebug.version` 2.

The bridge exchanges SDLIDE's `sdldebug.cmd` and `sdldebug.dat` records in
shared memory. Those records stay outside the saved workspace. The child
preserves the original program offsets and the prelude's Run to Cursor
handoff. When the browser supports asynchronous atomic waits, a command
write wakes the bridge. The 25 ms heartbeat publishes status and retries
a command when the interpreter is ready to accept it.

Runtime packs with `interpreterDebug.version` 3 publish a read-only variable
snapshot at each pause. Pass `onVariables(snapshot)` to
`createSDLIDEWebDebugger` to receive the snapshot, and `null` when execution
resumes or the connection closes. A host can also call
`readSDLIDEWebVariables(runtime)` directly while paused. The snapshot reports
names and display strings for static and dynamic scalar variables. Array and
structure entries show their names and kinds. The interpreter escapes control
bytes in strings and preserves exact 64-bit integers as decimal text.
Snapshots contain up to 256 rows in 16 KiB, with string previews of up to
48 bytes.

Runtime packs with `interpreterDebug.version` 4 support handing the initial
Run to Cursor range to the child before it executes any user code. The host
calls `bridge.reset()` when accepting the Run request, acknowledges the
request, and waits for the editor to reach its next idle wait. It then
calls `bridge.prepareDebugProgram(launch)` to read the queued target range
and prepare the child. This covers the editor's command write after the
Run request returns and removes the fixed prelude delay for this path.
When the child connects, the bridge clears the range already passed in its
environment. It forwards any newer command posted during startup when the
interpreter is ready to accept it. The `--debug-startup-stop` replay posts
Stop before connecting the bridge and checks that the paused child exits.

Runtime packs with `interpreterProfile.version` 1 support SDLIDE's
**Run → Profile Program** in the browser. The host can call
`prepareSDLIDEProfileProgram` on the Run payload, then launch the
interpreter with the returned program and environment. Pass
`{profiling: true}` as the second argument to `bridge.connect` and supply
`onProfile(report)` when creating the bridge. Browser workspaces can leave
out the desktop `profiler.bbc` helper. A host reading the completed report
directly can call `readSDLIDEWebProfile(runtime)`.

The report lists each executed line's BASIC line number, physical row,
statement count and elapsed milliseconds. Timing starts at each statement
and includes its waits and scheduling time up to the next statement. Time
beyond the first 4,096 lines or in another program loaded with `CHAIN` is
reported separately. The headless replay's `--profile` mode selects Profile
Program from the editor menu, checks the time attributed to a repeated
`WAIT`, and verifies that `CHAIN` leaves the new program's time unattributed.

On macOS arm64 in headless Chromium 151.0.7922.34, an A/B run with the
same revision-17 renderer compared 360 sequential requests per route.
The median idle event poll dropped from 4.57 ms with timed polling to
1.27 ms with wakeups. Median `POS` dropped from 17.89 ms to 16.50 ms.
`POS` still waits for the SDL display thread. These are mailbox request
measurements, with full SDLIDE menu timing pending.
[WASM lookup evidence](../validation/ide-sys-20261204/README.md#absent-ide-symbols-on-wasm)
[Pan and zoom evidence](../validation/ide-sys-20261204/README.md#sdl-web-pan-and-zoom)
[WASM memory evidence](../validation/ide-memory-20261204/README.md#wasm-memory-profile)
[WASM string-array descriptor evidence](../validation/ide-memory-20261204/README.md#wasm-string-array-descriptors)
[TouchIDE binary save evidence](../validation/ide-rest-20261204/README.md#wasm-binary-save-template)
[SDLIDE startup evidence](../validation/ide-sys-20261204/README.md#sdlide-web-startup)
[SDLIDE window comparison evidence](../validation/ide-sys-20261204/README.md#sdlide-web-window-identity)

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
REPORT$. Computed paths are refused. Run-time `EVAL` covers the documented
expression subset, including named browser host values. SDLIDE
native: 320 → 31 own + 116 linked diagnostics. TouchIDE: 39 → 20 + 13.
Both WASM routes compile the locked `FN_sortinit` through `@fn%(14/15)`.
The paired type and name arrays match the browser interpreter in ascending
and descending order. The same fixture exercises TouchIDE's `EVAL(file$)`
assignment to a `RETURN` directory parameter.
[Sort and lookup evidence](../validation/ide-rest-20261204/README.md#wasm-directory-sort-and-eval)

Still open:
- indirect `FN(ptr)`/`PROC(ptr)` with `^FN`/`^PROC` (42 of the 74 linked
  dlglib diagnostics);
- callbacks passed to RETURN parameters;
- script's SYS calls and the remaining browser launch contracts.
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
`GET$#` BY/TO follows the reference read loop. Native CHAIN and RUN with a
file name use operation 80. The browser uses operation 66 to stage a
tokenized file on its SDL filesystem and launch it in the same display
after the compiled producer exits. The browser still needs a way to
pass files saved by the compiled IDE to the renderer.
Specify the remaining OS commands and child-program behavior:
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

**Status: six desktop previews published.** The
[first macOS run](../validation/ide-e2e-20261204/README.md) established
unchanged-source compilation, launch and child execution. The
[desktop verification record](ide-build-status.md) includes the later
Linux, Windows and macOS checks and the relocated dev.11 Linux ARM64 replay.

- Native SDL publishes an event-pending byte so a statement boundary can
  skip a renderer round trip when the queue is empty. Compiled timer
  handlers coalesce recurring ticks while active. Regression coverage
  includes the native pipe, renderer-backed waits and both compiled WASM
  routes. The WASM paths use bounded polling. Cross-transport timing parity
  against the pinned interpreter remains open.
- Dev.11 SDLIDE accepted input in 0.96–0.97 s in the Linux ARM64 headless
  probe. Its Run menu samples took 75 ms and 79 ms. Desktop input and
  matching interpreter baselines are tracked in the
  [work plan](../PLAN.md#ide-workflows-and-hosts).
- The locked keyword file ships beside `lib/`. Packaged chooser, save,
  add-in, menu and debugger evidence is recorded by host in the
  [desktop verification record](ide-build-status.md). Physical touch and
  the downloaded Linux ARM64 desktop workflow remain open.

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
