# SYS through the native SDL renderer (graphics ABI revision 5, operation 22)

SDLIDE line 41 is `SYS "SetWindowText", @hwnd%, Title$` (inside `IF BB4W%`)
and TouchIDE line 9 is `IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO
Chromebook%`. This step compiles `SYS` statements, `SYS(name$)` queries and
the renderer handles `@hwnd%`, `@memhdc%`, `@hpal%` and `@hwo%` (inventory
W4 and W1c) for the native SDL route. The contract is in the
[graphics ABI](../../docs/compiled-graphics-abi.md#sys-through-the-native-sdl-renderer-revision-5).

## Design

- **Where a call executes.** In the renderer: the BBCSDL dispatcher of
  `src/native-sdl-graphics.mjs`, running in the pinned interpreter that owns
  the SDL window. It resolves with the interpreter's own `SYS(name$)`
  (`sysadr` → `dlsym`) and calls with its own `SYS f%%, i%%(0) … i%%(15) TO
  r%%`. Name lookup, the `@memhdc%` GUI-thread rule, the calling convention
  and the return register are therefore BBCSDL's. The compiled program is a
  separate process; only values cross.
- **Names.** Only string literals, checked against a closed table
  (`src/compiler/sys-call.mjs`) that lists every name in both IDE bodies:
  16 SDL functions that are called (with parameter kinds), 30 Windows,
  Android and Emscripten names that resolve exactly as in the reference, and
  `system`, which is refused (it would run a shell in the renderer's
  directory, environment and streams). Calls by address are admitted when the
  address is one the renderer returned for a callable name (SDLIDE's
  `SYS FNmalloc, …`); the provider checks this per request.
- **Absent names.** A missing function is error 51 before any argument is
  evaluated, so the compiler does not compile the argument text either (the
  reference never reads it). This is what lets the `IF BB4W%` branches with
  `^N%%`, `pal{}` or `@vdu.hr%` compile. If the host does export such a name,
  the program is refused before the arguments instead of calling it: macOS
  exports a Carbon `ShowWindow` (found by the probe below).
- **Arguments.** Integers travel as int64 and land in the same integer
  registers. Strings are copied into the renderer with a NUL and passed by
  address, as bbexec.c passes a string that does not already end in NUL. A
  `bytes` parameter (SDL_memcpy's source) refuses a string ending in NUL,
  because the reference then passes the string in place and the function
  reads past it. Real values are refused (they go to floating-point
  registers, which no admitted parameter reads). Fewer arguments than the
  function reads are refused; extra ones (the IDEs' trailing `@memhdc%`) are
  passed. `^var`, `PTR()` and structures are refused by name: they are
  addresses in the compiled program's memory, which the renderer cannot use.
- **Results and errors** follow bbexec.c: error 51, then error 8 (address
  below &10000), then left-to-right evaluation with error 31 at the 17th
  integer/string or 9th real argument, then the call. `TO v%` keeps
  `(int)` of the result, `TO v%%` all 64 bits; other destinations are refused
  (a real destination uses the floating-point return register on ARM).
  Errors 8/31/51 are trappable BASIC errors; refusals end the program.
- **Handles.** Reads return the renderer's values (`@hwnd%`, `@memhdc%` and
  `@hpal%` are 64-bit pointers there, `@hwo%` the 32-bit audio device).
  Only `@hwo%` may be assigned (TouchIDE line 61), with the interpreter's
  32-bit assignment check first.
- **Not provided:** callbacks, out-parameters, reading or writing renderer
  memory from BASIC (`$$t%%`), browser SYS (the web stream reports
  `supportsOperation(22) === false`; the web pack stays at revision 4).

Only operation 22 is used; sub-operations 1–4 select resolve, call, read and
assign.

## Evidence (macOS arm64, pinned BBCSDL 6c302988)

| Check | Result |
| --- | --- |
| Unit tests | [tests/compiler-sys-core.test.mjs](../../tests/compiler-sys-core.test.mjs), in `test:compiler`: 13 tests. Route refusals on all 36 catalog targets, native binary64 and native without graphics; table, shape and destination refusals with positions; real C programs (`-std=c99 -pedantic-errors`) against an independent fake renderer that decodes operation 22 itself: exact request sequences, argument bytes, evaluation order, errors 8/31/51, TO truncation, Escape, handles, `@hwo%` assignment and the size limit. |
| Real renderer | [tests/native-sdl-sys.test.mjs](../../tests/native-sdl-sys.test.mjs), in `test:compiler:sdl-native`: 3 tests. The dispatcher driven over its file protocol: `SDL_strlen` on strings of 0–65,521 bytes and with embedded NUL, `SDL_memcmp` on copied bytes `61 00 FF 7A`, ten 64-bit patterns through `SDL_memcpy(x, s, 0)`, handles, the GUI-thread path, `@hwo%`. Compiled IDE lines through the real provider. Provider refusals (unrecorded address, real argument, NUL-ended bytes). |
| [Reference comparison](oracles/sys-probe.mjs) | 48 programs run in the unmodified pinned BBCSDL interpreter ([reference](oracles/reference-darwin-arm64.json)) and compiled ([compiled](oracles/compiled-darwin-arm64.json)): **47/47 comparable outputs identical** ([comparison](oracles/comparison-darwin-arm64.json)). Cases: resolution of all 46 admitted table names, error 51 for each absent name with an argument FN that must not run, SDLIDE 49/50/60 and TouchIDE 9 verbatim, window flags with and without `@memhdc%`, the four handles, renderer memory, TO truncation for ten values, calls by address, errors 8/31/51. One declared case: `ShowWindow` resolves on macOS, so both sides print `present` and the call is not compared (the compiled program would be refused). |
| [Line inventory](oracles/sys-lines.mjs) | Every IDE line with SYS or a handle, compiled alone ([sys-lines.json](oracles/sys-lines.json)): 113 lines, 89 emit C. 6 refuse for SYS reasons: `system` (SDLIDE 3470, 3472), structures `pal{}` (4883, 4940) and `ev{}` (TouchIDE 13), and 4702 `SYS FNfree` (only because FNfree is undefined when the line stands alone; with its definition the line compiles). 18 refuse for other constructs (indirection, `@vdu`, ON SYS, continuations, statements outside their PROC/FN context). |
| Refusal inventory | `scripts/inventory-ide.mjs --primary-only` (recovery mode, all refusals) on the rebased head: native/native-bbcsdl refusals fall from 834 to 779 (SDLIDE) and 406 to 358 (TouchIDE). SYS-specific refusals left on that route: SDLIDE 6 (`system` ×2; structures `pal{}`/`rc{}` ×4) plus `DIM(edit{})` at 4620; TouchIDE 1 (`ev{}` at 13). Previously 60 SYS calls + 2 queries and 46 + 1. |
| [Audit](ide-audit.json) | Both locked hashes verified; 74 attempts, 0 C emitted. SDLIDE native/native-bbcsdl now stops at **52:17** `@lib$` (W1a); its other 36 routes stay at 17:1. TouchIDE native/native-bbcsdl now stops at **10:18** `@platform%` (W1a); its other 36 routes stop at 9:4 with `unsupported-sys-call` and their reason. |

The renderer found one dispatcher defect before any comparison: a BBC
BASIC `FOR` loop runs at least once, so zero-argument calls and empty
strings read a phantom byte. Both loops are guarded and tested.

`<<` in the reference keeps only 32 bits unless `*HEX 64` is set (bbeval.c,
`liston & BIT2`), so the dispatcher splits and joins 64-bit values by
arithmetic.

## Absent Android symbols on WASM

The pinned SDL web interpreter returns zero for literal lookups of
`SDL_IsChromebook`, `SDL_AndroidGetActivity` and `SDL_AndroidGetJNIEnv`.
Both compiled WASM targets now give the same result. A direct call raises
`51:No such system call` before any argument runs. The Chromium fixture
compares the guarded TouchIDE form and the trapped error, including an
argument function whose side-effect counter stays zero. The compiled
fixture makes zero graphics requests. Computed names, other native
symbols and numeric addresses still require a provider.

The lock-verified audit read the unchanged IDEs and linked library inputs.
Both native IDEs emitted byte-identical C before and after the change.
There were 78 attempts, with 2 emitted and 76 explicit refusals. The first
TouchIDE refusal on both WASM targets moved from `SYS("SDL_IsChromebook")`
at 9:4 to `SYS "SDL_PushEvent", ev{}` at 13:1. The WASI recovery inventory
went from 327 to 323 TouchIDE diagnostics. SDLIDE still reaches its
PAGE/HIMEM boundary at 17:1 on both WASM targets.

## Absent IDE symbols on WASM

The browser reference resolves 37 literal IDE symbols to zero. They
include the three Android probes, `SDL_PushEvent`, `SDL_MaximizeWindow`,
five SDL_ttf names and the Windows API names in the provider table. Direct
calls to `SDL_PushEvent` and `SDL_IsChromebook` raise error 51 before
evaluating their arguments. Both compiled WASM targets agree with the
reference on each lookup and on both errors. The compiled fixture makes
zero graphics requests.

Both browser cases passed in headless Chromium 149 on Linux x86-64
against a fresh SDL web runtime built with Emscripten 3.1.64. A separate
headless Chromium 151 run on macOS ARM64 matched the fresh interpreter's
output to both compiled fixtures byte for byte.

The first TouchIDE refusal on both WASM targets moved to `@ox%` at 37:24.
The WASI inventory narrowed from 323 to 309 diagnostics for TouchIDE and
from 800 to 730 for SDLIDE, including linked libraries. The audit still
records two C emissions and 76 explicit refusals. Both native C outputs
matched the previous audit byte for byte.

## SDL web display origin

The revision-7 browser mailbox reads and writes `@ox%` and `@oy%`. A
headless Chromium 149 replay on Linux x86-64 compared each compiled WASM
target with the pinned SDL interpreter. Both began at zero, truncated
fractional inputs to signed integers and shifted the same mouse position
by `24:-14` after writing offsets `12:7`. An overflowing write raised
error 20 and left both offsets intact. The browser rejected five
malformed mailbox requests before changing the request state.

The unchanged TouchIDE audit first refuses `@hwo%` at 61:4 on both WASM
targets. Its WASI recovery inventory went from 309 diagnostics to 305.
The SDLIDE first refusal is still PAGE/HIMEM at 17:1. Both native C
outputs matched the previous audit byte for byte.

## SDL web audio device

The revision-8 mailbox supports TouchIDE's literal
`SYS "SDL_CloseAudioDevice", @hwo%, @memhdc%` call, reads of `@hwo%`
and the explicit reset `@hwo% = 0`. The close runs on the browser GUI thread
and preserves the slot until the BASIC reset. The mailbox owns the device
ID and validates the three zero-argument request shapes.

Headless Chromium 149 on Linux x86-64 ran the pinned SDL interpreter and
both compiled WASM targets against a fresh Emscripten 3.1.64 runtime.
Each opened, closed, reopened and closed the SDL output device. Each
emitted the same bytes and created and disconnected two Web Audio
processors. Disposing either renderer removed all recorded input
listeners. The web pack now cleans up its own audio-resume listeners
when the context changes or the display is disposed. Both sound-output
cases and both display-origin cases also passed.

TouchIDE's first refusal on both WASM routes is now `@panx%` at 70:1.
Its WASI recovery inventory went from 305 diagnostics to 302. SDLIDE's
first refusal remains PAGE/HIMEM at 17:1. Both native C outputs were
byte-identical to the previous audit.

## SDL web pan and zoom

Revision 9 reads and writes `@panx%`, `@pany%` and `@zoom%`. Headless
Chromium 149 on Linux x86-64 ran both compiled WASM targets and the pinned
SDL interpreter against a fresh Emscripten 3.1.64 runtime. Both targets
matched the interpreter's output byte for byte. With pan set to `(20, 10)`
and zoom set to 2×, the same pointer position moved by `(-80, 100)` in
BASIC graphics coordinates. The canvas pixel sampled at `(130, 120)`
changed from RGB `(206, 0, 0)` to `(0, 206, 0)` in all three runs. An
overflowing zoom write raised error 20 and preserved the display settings.
The focused display-origin, audio close and reopen, and pixel-readback
checks also passed on both targets against the same runtime.

The audit recorded 78 attempts, two C emissions and 76 explicit refusals.
TouchIDE's first refusal on both WASM routes is now `SDL_GetWindowFlags`
at 108:1. Its WASI recovery inventory went from 302 diagnostics to 299.
SDLIDE still reaches PAGE/HIMEM at 17:1. Both native C outputs matched
the previous audit byte for byte.

## SDL web fullscreen and VDU fields

Revision 10 uses the SDL window owned by the web renderer and exposes the
selected VDU fields through typed, bounded requests. On both compiled
WASM targets, headless Chromium 149 entered and exited actual browser
fullscreen after keyboard input. The fixtures matched the interpreter's
output byte for byte through flag queries, palette changes, font and
window dimensions, and restoration of two VDU fields after `ENDPROC`.
The compiled host releases its fullscreen container and listener. The
browser also rejected invalid window arities, a VDU font pointer and a
write to a read-only display dimension before publishing a request.
The focused pan and zoom and audio close and reopen cases also passed on
both targets against the same freshly built runtime.

Both audits read the unchanged IDE and library blobs. Each recorded 78
attempts, two C emissions and 76 explicit refusals. The native C files
were byte-identical to the previous audit. TouchIDE's default first
browser refusal is `OPENOUT` at 115:6. With `--browser-file-io` it is
`CALL Sort%%` at 327:1 on both targets. The WASI recovery inventory went
from 299 to 218 diagnostics for TouchIDE and from 730 to 493 for SDLIDE.
Enabling browser file I/O leaves 149 and 336, respectively. These counts
include linked libraries.

Two headless Chromium 151 interpreter probes on macOS ARM64 establish
the next browser contracts. The locked sortlib ran the existing TouchIDE
directory fixture with the same byte order as the Linux x64 reference,
including `CHR$(200)` before ASCII names in the same file type and
unchanged array endpoints. The SDLIDE `HIMEM = PAGE + &1000000` probe
succeeded, left `PAGE` fixed and set the difference to 16,777,216 bytes.
A compiled browser memory profile must account for the guest stack and
runtime in addition to that region.

## Open

- **Linux.** The VPS has no SDL2 development packages (`libsdl2-dev`,
  `libsdl2-ttf-dev`), so no linux-x64 SDL pack and no Linux comparison yet.
  Installing them needs root on the shared box.
- **Pointer arguments** (`^var`, DIM blocks, structures such as `ev{}`,
  `pal{}`, `rc{}`): the W3 memory API will give addresses in the compiled
  process, which the renderer cannot dereference. These need copy-in/copy-out
  of the bytes to renderer memory around the call, a separate contract.
- **Reading renderer memory** (`$$t%%` after `SDL_GetClipboardText`,
  `!@hpal%`) belongs with W3 but must target renderer memory.
- **Library SYS** (dlglib, script/SDL_ttf) is not in the table; those
  libraries are not linked yet (W2).
- **`system`** stays refused; SDLIDE 3470/3472 need a launch contract (W5).

## SDLIDE web startup

The headless Chromium interaction case runs the pinned BBCSDL interpreter
and independent C on both WASM targets. It compares the document title,
the return from SDL's render-scale quality setter, and two increasing
performance-counter readings across a BASIC `WAIT`. It also checks that
the renderer receives the title bytes through an embedded NUL and that
SDL applies only the prefix.

With browser file I/O enabled, the unchanged SDLIDE audit advances from
`SDL_SetWindowTitle` at 49:1 to the string-accumulator lookup at 152:45
on both targets. Both native C outputs retain their previous SHA-256
hashes.

## SDLIDE web mouse capture and clipboard status

The pinned SDL web interpreter returns `-1` for mouse capture and release.
The browser comparison checks both call forms, both integer destination
sizes and the argument's side effect. A `%%` result with `@memhdc%`
matches the reference's zero-extended GUI return word. Both compiled
WASM targets call the SDL backend and produce the reference output.

The pinned `SDL_SetClipboardText` wrapper returns `-1`, while
`SDL_HasClipboardText` returns zero. The same browser comparison verifies
these values and confirms that the copy argument still runs once.

The unchanged SDLIDE audit passes `SDL_CaptureMouse` at 1270:14.

## SDLIDE web window identity

The headless Chromium fixture compares both operand orders, equality and
inequality, a fractional candidate, a wide integer and a trapped type
mismatch with the pinned interpreter. It checks that a candidate function
runs once and that only integral candidates in the signed 32-bit range
reach operation 74. The renderer fixture covers equal and unequal replies
with a known signed window word. The stream tests cover revision gating.

Both WASM routes pass SDLIDE's `@hwnd%` comparison at 1288:53. With
browser file I/O, SDLIDE first refuses at `^Buffer$(CaretY%)` at 1401:7.
TouchIDE still first refuses at `^file$(carety%)` at 492:7. Both native
C outputs retain their previous SHA-256 hashes.

## WASM clipboard buffers

The pinned SDL web clipboard getter returns an allocated empty C string.
TouchIDE holds its own clipboard in a separate buffer. Both WASM compiler
targets now model these allocations locally and preserve their NUL-byte
semantics. The headless reference comparison checks empty clipboard reads,
string-to-buffer copies, a low-word pointer read, an interior NUL and a
bounded overwrite. Direct WASM tests also reject a freed address.

`SYS "SDL_GetWindowFlags", @hwnd%` accepts the same optional
`@memhdc%` marker as the existing GUI form. The mailbox tests check an
unsigned 32-bit result in a `%%` destination and the signed view in a
`%` destination.

SDLIDE's `OSCLI "RUN lp -c ..."` now reports BASIC error 255 on WASM.
The filename expression still evaluates. The host receives neither a
process request nor JavaScript.
