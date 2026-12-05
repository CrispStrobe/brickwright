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
