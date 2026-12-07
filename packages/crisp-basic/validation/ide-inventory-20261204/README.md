# IDE refusal inventory (2026-12-04)

The audit stops at the first refusal: SDLIDE at 41:1 `SYS` on the native
route, 17:1 HIMEM elsewhere; TouchIDE at 9:4 `SYS(...)`. This record lists
**every** construct the compiler still refuses in the two unchanged IDEs
(BBCSDL `6c302988`, hashes from `ide/upstream.lock.json`) and in the six
libraries they `INSTALL`, so the remaining work can be planned and split.

- Script: [`scripts/inventory-ide.mjs`](../../scripts/inventory-ide.mjs)
- Receipt: [`inventory.json`](inventory.json) (every diagnostic on the two
  primary routes, a per-route summary for all 37 routes, lexical occurrences)
- Full tables: [`tables.md`](tables.md). Every group and key, with all
  line:column positions and one example line, per program and primary route.
  This README is the summary. Positions are physical lines of the decoded
  locked sources.

Regenerate with:

```
node scripts/inventory-ide.mjs --upstream <BBCSDL checkout> --out validation/ide-inventory-20261204
```

## Method

1. **Compiler recovery mode** (`collectCompilerDiagnostics` in
   `src/compiler/index.mjs`). This is opt-in tooling, and `compileSource` never
   enables it. A module-level sink is set only for the duration of the call.
   While it is set:
   - A refused statement is recorded, and parsing skips to the statement boundary
     (`:`, end of record or `ELSE`). The statement becomes a no-op.
   - A refused outermost expression is recorded. It is skipped lexically
     (operand, operator, operand …) and replaced by `0`. This keeps block
     headers such as `IF @platform% AND 7 THEN` intact.
   - "unexpected X after statement" is recorded, and parsing skips to the
     boundary.
   - A refused generator statement is recorded, and its C output is dropped.

   Ordinary compilation is unchanged. `tests/compiler-inventory-core.test.mjs`
   checks that `compileSource` still throws at the first refusal and that the
   recovery mode returns all five refusals of a probe program. The test is not
   wired into `npm run test:compiler`, which avoids a merge conflict on that
   line.
2. **Record masking, only for whole-file refusals.** Some refusals occur before
   parsing (tokenizer or continuation pass) and produce no diagnostics at all.
   In that case, the script blanks that logical record, keeping its line
   numbers, and retries. A masked `UNTIL`/`WHILE` record keeps a neutral loop
   keyword. This was needed only for dlglib: `UNTIL` on a continued record at
   168 and 178.
3. **Lexical scan.** This is independent of the compiler. It masks strings,
   REM and DATA, then lists every occurrence of SYS names, `SYS(...)` queries,
   star commands, OSCLI command words, system variables, INSTALL, indirection
   and address-of, event handlers, file keywords, CALL, EVAL, CHAIN and
   PRIVATE. It is the completeness check for constructs that the compiler pass
   cannot reach.
4. **Routes.** The two IDEs run on all 36 catalog routes plus native binary64,
   with the same options as `audit-ide.mjs`. The libraries run on native
   (`native-bbcsdl`) and `wasm32-wasi`. A library is compiled standalone as
   `END` followed by its text, and its line numbers are corrected.

### Limits

- **Hidden refusals.** A second refusal in a statement or expression that was
  already refused is not seen by the compiler pass. Example: the args of a
  refused `SYS` call. Compare the compiler count with the lexical count:

  | | SDLIDE compiler / lexical | TouchIDE compiler / lexical |
  |---|---|---|
  | System variables | 169 / 267 | 115 / 179 |
  | Indirection + address-of | 82 / 195 | 95 / 165 |
  | Event/error handlers | 35 / 50 (lexical includes ON ERROR) | 4 / 23 |
  | OSCLI | 62 / 67 | 43 / 43 |
  | Star commands | 32 / 37 (5 already compile: `*ESC`, `*SYS`, `*KEY`) | 28 / 37 |
  | SYS calls | 60 / 60 | 46 / 46 |

  Use the lexical lists in `tables.md` as the complete occurrence lists. Use
  the compiler lists for the exact diagnostics.
- **Secondary diagnostics** are consequences of earlier recovery, and the
  script labels them `secondary`:
  - orphaned `ELSE`/`ENDIF`/`ENDPROC` after a refused block header;
  - calls to a PROC whose own DEF was refused;
  - arity errors that follow a duplicate DEF.

  SDLIDE has 22 and TouchIDE 11. In dlglib, 104 secondary diagnostics are calls
  to `PROC_setptr`, whose DEF (1571) is refused.
- **First-refusal checks.** The route-level checks after parsing still stop at
  their first refusal:
  - graphics on board and compact targets (`unsupported-graphics-target`);
  - binary64 `%%` members;
  - `TIME$` off native.

  On those routes, the generator-stage diagnostics are therefore missing. This
  does not apply to the two primary routes.
- **Recovery approximations.** Recovery can leave block context slightly wrong,
  and a few diagnostics may come from that. All of them were checked by hand:
  the remaining "language form" items are real forms. The two masked dlglib
  records are reported as `masked-record` entries.
- **Lexical scan is heuristic.** It is not a BASIC parser. Unary and binary
  `^`, `$` and `|` are told apart by their context. `|` inside VDU is skipped.

## Results

The full 37-route summary is in `tables.md`.

| Program | Lines | native `native-bbcsdl` | `wasm32-wasi` | Board/compact routes |
|---|---:|---:|---:|---:|
| SDLIDE | 4,991 | 834 | 1,046 | 666 + fatal graphics-target |
| TouchIDE | 2,438 | 406 | 513 | 444 + fatal graphics-target |
| dlglib | 1,845 | 471 (2 masked records) | 437 + fatal `%%` at 494 | – |
| script | 120 | 73 | 84 | – |
| stringlib | 141 | 25 | 29 + fatal `%%` at 29 | – |
| sortlib | 111 | 25 | 33 | – |
| utf8lib | 131 | 10 | 14 | – |
| fnusing | 54 | 9 | 13 | – |

Native binary64 adds 74 (SDLIDE) and 54 (TouchIDE) diagnostics to the
native-bbcsdl set: the `%%` precision refusals and PAGE/HIMEM. On WASM, the
additional refusals compared with native are:

- file I/O (155 SDLIDE, 72 TouchIDE);
- `%%` variables (71 and 52);
- GET$# file forms;
- PAGE/HIMEM.

### Groups on native `native-bbcsdl` (compiler pass)

The "Libs" column is the sum over the six libraries.

| Group | Phase | SDLIDE | TouchIDE | Libs |
|---|---|---:|---:|---:|
| Library PROC/FN called but not linked (INSTALL) | C4 | 296 | 17 | – |
| System variable read | C2 | 155 | 91 | 131 |
| Indirection `?` `!` `$` `]`, including store targets | C2 | 64 | 80 | 87 |
| OSCLI command | C5 | 62 | 43 | 7 |
| SYS call | C3 | 60 | 46 | 45 |
| Event handler (ON TIME/MOUSE/MOVE/SYS/CLOSE) | C6 | 35 | 4 | 1 |
| Star command | C5 | 32 | 28 | 17 |
| Address-of `^x` / `PTR(x)` | C2 | 18 | 15 | 53 |
| Record/control forms | C6 | 16 | 14 | 14 |
| System variable assignment | C2 | 14 | 24 | 24 |
| DEF section markers (`DEF __Text_Editing__`) | C6 | 12 | 0 | 0 |
| `THEN;` / leading-`;` empty statement | C6 | 7 | 8 | 16 |
| GET$#ch BY/TO file reads | C5 | 7 | 7 | 0 |
| INSTALL statement | C4 | 6 | 2 | – |
| Shared-body / unterminated DEF | C6 | 4 | 1 | 3 |
| LOCAL of a system variable or indirection | C2 | 4 | 4 | 3 |
| Structure raw memory / DIM raw memory | C2 | 4 | 0 | 14 |
| EVAL | C4 | 4 | 4 | 0 |
| SYS() availability query | C3 | 2 | 1 | 1 |
| CALL | C3 | 2 | 1 | 0 |
| Duplicate DEF (PROCload, FNsave) | C4 | 2 | 0 | 0 |
| CHAIN | C5 | 0 | 2 | 0 |
| Indirect `FN(ptr)(…)` / `PROC(ptr)(…)` | C3 | 0 | 0 | 51 |
| Name with `@` suffix (`FN_listbox@dlg`) | C4 | 0 | 0 | 23 |
| PROC as value (`FN_setproc(PROClistclick())`) | C3 | 1 | 0 | 0 |
| Other language forms | – | 5 | 3 | 2 |
| Secondary | – | 22 | 11 | 107 |

The "Other language forms" row covers:

- SWAP of a LOCAL array (SDLIDE 720);
- an array initializer from an FN (2584);
- `svdu{} = @vdu{}` (4882);
- `ON ERROR ON ERROR OFF` (701);
- `IF c a -= 1 b = …`, i.e. statements without `:` (TouchIDE 170);
- `IF … IF … THEN` block (TouchIDE 1066);
- `TRACE OFF` (TouchIDE 358);
- a string-slice RHS (stringlib 23);
- dlglib's `DEF PROC_setptr(RETURN d{},p%%)` structure parameter (1571), which
  belongs to W3.

### Names used by each IDE (lexical, complete)

**SDLIDE**

- **SYS**: 60 calls, 42 distinct names.
  - SDL: `SDL_CaptureMouse`, `SDL_free`, `SDL_GetClipboardText`,
    `SDL_GetPerformanceCounter`, `SDL_GetWindowFlags`×2, `SDL_HasClipboardText`,
    `SDL_MaximizeWindow`, `SDL_memcpy`×4, `SDL_SetClipboardText`,
    `SDL_SetHint`, `SDL_SetWindowTitle`×2.
  - Emscripten: `emscripten_run_script_string`.
  - libc: `system`×2.
  - Windows/BB4W branch: `CloseClipboard`×2, `DeleteObject`, `EmptyClipboard`,
    `GetClipboardData`, `GetForegroundWindow`, `GetPaletteEntries`×2,
    `GetProcAddress`×2, `GlobalAlloc`, `GlobalLock`×2, `GlobalUnlock`×2,
    `IsClipboardFormatAvailable`, `IsZoomed`, `LoadLibraryA`×2,
    `MultiByteToWideChar`, `OpenClipboard`×2, `QueryPerformanceCounter`,
    `SelectObject`, `SendMessage`, `SetClipboardData`, `SetPaletteEntries`×2,
    `SetStretchBltMode`, `SetWindowText`×2, `ShellExecute`, `ShellExecuteA`,
    `ShowWindow`, `WideCharToMultiByte`×2, `WinExec`×3.
  - Computed: `SYS FNmalloc(…)`, `SYS FNfree(…)`.
- **SYS() queries**: `SDL_malloc`, `SDL_free`.
- **Star commands**: `*REFRESH`×24, `*ESC`×3 (compiled), `*SPOOL`×3,
  `*LOWERCASE`×2, `*CD`, `*FONT`, `*KEY` (compiled), `*SYS` (compiled),
  `*TIMER`.
- **OSCLI words**: `FONT`×33, `CD`×6, `DISPLAY`×6, `DEL`×5, `GSAVE`×5,
  `SPOOL`×4, `DELETE`×3, `RUN`×3, `KEY`, and 1 computed.
- **System variables**: `@vdu%`×105, `@tmp$`×33, `@vdu{}`×32, `@lib$`×21,
  `@hwnd%`×15, `@platform%`×10, `@char{}`×8, `@hpal%`×8, `@memhdc%`×7,
  `@size{}`×7, `@dir$`×6, `@lparam%`×5, `@msg%`×3, `@wparam%`×3, `@usr$`×2,
  `@cmd$`, `@flags%` (compiled).
- **INSTALL**: `fnusing`, `stringlib`, `sortlib`, `dlglib`, `script`,
  `utf8lib` (lines 143–148).
  - Library calls by library: dlglib 265 calls (36 PROC/FN), stringlib 21,
    utf8lib 5, script 4, sortlib 1.
  - `REM!Embed` also names add-ins that the IDE runs as separate programs, so
    they are out of scope here: `profiler`, `listvars`, `crossref`,
    `searchin`, `memmon`, `macrorec`, `addconst`, `versinfo`.
- **Event handlers**: `ON TIME LOCAL`×16, `ON MOUSE LOCAL`×12, `ON ERROR LOCAL`×13,
  `ON ERROR`×2, `ON CLOSE`, `ON MOUSE`, `ON MOVE`, `ON MOVE LOCAL`, `ON SYS`,
  `ON SYS LOCAL`, `ON TIME`.
- **Other**: CALL×2, EVAL×4, PRIVATE×15, QUIT×4, PAGE/HIMEM×4.

**TouchIDE**

- **SYS**: 46 calls, 31 distinct names.
  - SDL: `SDL_AndroidGetActivity`, `SDL_AndroidGetJNIEnv`,
    `SDL_CloseAudioDevice`, `SDL_free`×3, `SDL_GetClipboardText`×2,
    `SDL_GetWindowFlags`, `SDL_HasClipboardText`, `SDL_IsChromebook`,
    `SDL_malloc`, `SDL_memcpy`, `SDL_PushEvent`, `SDL_SetClipboardText`,
    `SDL_SetWindowFullscreen`×2.
  - Windows: `CloseClipboard`×2, `EmptyClipboard`, `GetClipboardData`,
    `GlobalAlloc`, `GlobalLock`×2, `GlobalUnlock`×2,
    `IsClipboardFormatAvailable`, `OpenClipboard`×2, `SetClipboardData`.
  - Android JNI through backtick pointer variables loaded from the JNIEnv table
    (`` `FindClass` = ](]env%%+48) ``, lines 2382–2393): `` `CallObjectMethod` ``×2,
    `` `DeleteLocalRef` ``×6, `` `FindClass` ``, `` `GetArrayLength` ``,
    `` `GetMethodID` ``×2, `` `GetObjectArrayElement` ``, `` `GetObjectClass` ``,
    `` `GetStringUTFChars` ``, `` `ReleaseStringUTFChars` ``.
- **SYS() query**: `SDL_IsChromebook`.
- **Star commands**: `*REFRESH`×12, `*ESC`×6 (compiled), `*STEREO`×4,
  `*VOICE`×4, `*LOWERCASE`×2, `*SYS`×2 (compiled), `*FLOAT`, `*FX`, `*HEX`,
  `*OSK`, `*SPOOL`, `*TEMPO`, `*TIMER`.
- **OSCLI words**: `FONT`×10, `DELETE`×6, `CD`×4, `DISPLAY`×4, `GSAVE`×4,
  `DEL`×2, `MKDIR`×2, `OSK`×2, `REFRESH`×2, `RMDIR`×2, `KEY1`, `RENAME`,
  `SPOOL`, `UNLOCK`, and 1 computed.
- **System variables**: `@vdu%`×46, `@vdu{}`×40, `@tmp$`×22, `@platform%`×21,
  `@size{}`×13, `@lib$`×9, `@hwnd%`×5, `@char{}`×4, `@memhdc%`×4, `@dir$`×3,
  `@hwo%`×3, `@ox%`×2, `@oy%`×2, `@%`, `@msg%`, `@panx%`, `@pany%`, `@usr$`,
  `@wparam%`, `@zoom%`.
- **INSTALL**: `sortlib` (34), `stringlib` (35). It calls `FN_sortinit`, plus
  `FN_trim`, `FN_lower` and `FN_instrr` (16 calls).
- **Event handlers**: `ON CLOSE LOCAL`, `ON MOVE`, `ON SYS`, `ON TIME`, and
  `ON ERROR LOCAL`×17.
- **Other**: CALL, EVAL×4, CHAIN×2, TRACE, `PROCinit` used as data via
  `PTR(PROCinit)` with no ENDPROC (927; this causes the 932 "nested definitions"
  refusal).

**Libraries** (closure: none of the six INSTALLs anything else)

- **dlglib**:
  - SYS (Windows clipboard set, `QueryPerformanceCounter`,
    `SDL_GetPerformanceCounter`, `SDL_GetClipboardText`,
    `SDL_SetClipboardText`, `SDL_free`).
  - `*REFRESH`×15, `*OSK`; OSCLI `DISPLAY`, `GSAVE`, `DEL`, `REFRESH`.
  - `@char{}`×105 and `@vdu`.
  - Indirect `FN(ctl.handler%%)(…)`×48 and `^FN_x@dlg()` handler addresses.
  - `PROC_setptr` re-pointing structures (`PTR(d{}) = p%%`).
- **script**: 28 SYS calls to SDL/SDL_ttf (`TTF_RenderUTF8_Shaded`×9,
  `TTF_SizeUTF8`×4, …), `@vdu{}`, `@memhdc%` and `@hpal%`.
- **sortlib**: `@fn%`, `@platform%`, `*HEX`, raw `DIM` and relative `RESTORE`.
- **stringlib, utf8lib and fnusing** are almost pure BASIC. Their blockers are
  `PTR(a$)`/`!`/`?` string-descriptor access and `THEN;` forms. stringlib also
  has a slice RHS.

## Ranked work items (largest first)

Counts are native-route compiler diagnostics in IDEs + libraries. The lexical
total is in parentheses where it is larger.

1. **W1 – System variables (C2): 377 reads, 62 assignments** (lexical IDEs
   446). These split into independent sub-items:
   - **W1a host strings and constants**: `@lib$`, `@dir$`, `@tmp$`, `@usr$`,
     `@cmd$`, `@platform%`, `@fn%`. These are about 100 reads, all
     value-only.
   - **W1b VDU/char/size state**: `@vdu%` pointer and `@vdu{}`, `@char{}`
     and `@size{}` members, assignment and LOCAL. This is the bulk (over 300,
     with dlglib's 105 `@char`). It needs a C2 layout contract over the
     graphics host's VDU variables.
   - **W1c native handles**: `@hwnd%`, `@memhdc%`, `@hpal%`, `@hwo%`. These
     only matter as SYS arguments, so they go with W4.
   - **W1d event values**: `@msg%`, `@wparam%`, `@lparam%`, which go with W6.
   - **W1e display offsets**: `@ox%`, `@oy%`, `@panx%`, `@pany%`, `@zoom%`
     (assignable).
2. **W2 – Library linkage (C4): 313 unresolved library calls + 8 INSTALL**,
   plus the libraries' own 613 diagnostics. Static linkage of the six
   libraries resolves the 313 calls once each library compiles. Rank by
   payoff:
   - dlglib (265 calls) is hardest: W3, W4 and W7, plus indirect `FN(ptr)`
     calls and `@dlg` private names.
   - stringlib, utf8lib and fnusing are nearly pure BASIC.
   - sortlib needs raw DIM, `@fn%` and relative RESTORE.
   - script is SDL_ttf SYS work.

   Also part of C4: EVAL ×8 (4 per IDE), duplicate DEFs (`PROCload` at 1515
   and 3488, `FNsave` at 1578 and 3592), and `@`-suffixed private names (23).
3. **W3 – Indirection, address-of and raw memory (C2): 231 indirection, 86
   address-of, 18 raw memory, 11 LOCAL forms** (lexical IDEs 360). It needs
   memory-profile DIM blocks inside the reserved range, `PTR()` for strings
   and arrays, `^var`, `]` 64-bit, `$`/`$$` strings, and `PTR(d{}) =`
   re-pointing.
4. **W4 – SYS and native calls (C3): 151 SYS calls, 4 `SYS()` queries, 3
   CALL, 51 indirect FN/PROC calls, 1 PROC-as-value**. This splits by
   provider:
   - SDL core: about 20 distinct names.
   - SDL_ttf (script).
   - Windows/BB4W branch: only on untaken `BB4W%` paths, so these need
     refusal-free but non-invoking handling.
   - Android JNI pointer calls (TouchIDE).
   - `system`, `emscripten_run_script_string`, `WinExec`, `ShellExecute`
     (process launch, overlapping W5).
5. **W5 – OS commands, file forms and launch (C5): 112 OSCLI, 77 star
   commands, 14 GET$# BY/TO, 2 CHAIN**. These split into:
   - graphics-host ops: `*REFRESH`, `FONT`, `GSAVE`, `DISPLAY`, `*OSK`;
   - filesystem: `CD`, `DEL`, `DELETE`, `MKDIR`, `RMDIR`, `RENAME`,
     `UNLOCK`;
   - process: `RUN`, `CHAIN`;
   - settings: `*SPOOL`, `*LOWERCASE`, `*TIMER`, `*HEX`, `*FLOAT`, `*TEMPO`,
     `*FX`, `KEY`;
   - sound: `*VOICE`, `*STEREO`.

   WASM routes also need a file-I/O ABI: 155 and 72 refusals there.
6. **W6 – Event handlers (C6): 40 compiler / 73 lexical** (includes ON ERROR).
   ON TIME and ON MOUSE (LOCAL) dominate SDLIDE.
7. **W7 – Control and record forms (C6): about 90**:
   - `THEN;` / `;` statements: 31;
   - other record/control forms: 44;
   - DEF section markers: 12;
   - shared-body or unterminated DEFs: 8;
   - `= value` in a PROC.

   The record/control forms include `ON ERROR LOCAL` at top level, `LOCAL`
   outside a PROC, `RESTORE LOCAL` expressions, other continued statements and
   relative RESTORE. The shared-body DEFs are SDLIDE's
   `PROCrun`/`PROCdebug`/`PROCprofile`/`PROCreplace`, TouchIDE's `PROCinit`,
   dlglib's `PROC_setdialogpalette`, and dlglib's continued `UNTIL` at 168 and
   178.
8. **W8 – `%%` on binary64 routes (C2 numeric profile): 123 in the IDEs and
   71 in the libraries** (dlglib and stringlib hit a fatal `%%` member
   refusal on WASM). This affects WASM and native binary64 only.
9. **W9 – Residual language forms: 9**, plus dlglib's `RETURN d{}` parameter,
   which goes with W3. These are LOCAL-array SWAP, FN array
   initializer, struct copy from `@vdu{}`, `ON ERROR ON ERROR OFF`, statements
   without separators, IF chains, TRACE and the stringlib slice.

### Dependencies and parallelism

Independent of each other, so they can start now in parallel:

- W1a (host strings and constants);
- W5 (OS commands, split by family: graphics-host, filesystem and settings
  can each be separate);
- W6 (event delivery; it needs W1d, which it can own);
- W7 (control and record forms);
- W9;
- W2 for stringlib, utf8lib and fnusing, only after their small W3 subset
  (`PTR(a$)` string access) and W7 `THEN;`;
- W2's EVAL and duplicate-DEF items.

These depend on others:

- W3 (memory) → W1b (VDU structures, which need the layout) → W4 (SYS needs
  pointer arguments, `@hwnd%` and structure addresses) → W2 for dlglib and
  script (they need W3, W4 and indirect FN calls).
- W8 is independent of all of these, but matters only for the WASM and
  binary64 routes.
- The existing first refusals are W4 (SDLIDE 41:1 native, TouchIDE 9:4) and
  C2 PAGE/HIMEM on the other routes. Removing a single first refusal will not
  shorten this list noticeably.

## Refresh on the integrated head (2026-12-04)

`inventory.json` and `tables.md` were regenerated (full run, all 37 routes)
on `work/ide-integrate-20261204`: the SYS head (3e9f4cd) plus the control
(W7/W9), memory (W3), OS command (W1a/W5) and event (W6) branches. The
results tables above describe the original receipt (fb763c3); the numbers
below replace them. The integration record is
[ide-integrate-20261204](../ide-integrate-20261204/README.md).

| Program | native `native-bbcsdl` | `wasm32-wasi` | all routes (sum) |
|---|---:|---:|---:|
| SDLIDE | 834 → 466 | 1,046 → 829 | 25,810 → 18,108 (37 routes) |
| TouchIDE | 406 → 118 | 513 → 378 | 16,543 → 11,446 (37 routes) |
| dlglib | 471 → 359 | 437 → 401 | 908 → 760 |
| script | 73 → 54 | 84 → 79 | 157 → 133 |
| sortlib | 25 → 8 | 33 → 25 | 58 → 33 |
| stringlib | 25 → 3 | 29 → 15 | 54 → 18 |
| utf8lib | 10 → 0 | 14 → 11 | 24 → 11 |
| fnusing | 9 → 0 | 13 → 12 | 22 → 12 |

Groups on native `native-bbcsdl` (SDLIDE / TouchIDE / libraries, before →
after); groups that were and remain 0 are omitted:

| Group | SDLIDE | TouchIDE | Libs |
|---|---|---|---|
| library PROC/FN (needs INSTALL) | 296 → 300 | 17 → 17 | 0 → 0 |
| system variable read | 155 → 119 | 91 → 60 | 131 → 123 |
| system variable assignment | 14 → 14 | 24 → 23 | 36 → 36 |
| SYS call / `SYS()` query | 62 → 0 | 47 → 0 | 46 → 0 |
| SYS refusals by the provider (`unsupported-sys-call`) | 0 → 6 | 0 → 1 | 0 → 29 |
| indirection operator | 64 → 0 | 80 → 0 | 87 → 4 |
| address-of `^` / `PTR()` | 18 → 0 | 15 → 0 | 53 → 0 |
| raw layout (`unsupported-raw-memory`, interpreter memory) | 4 → 5 | 0 → 2 | 14 → 44 |
| OSCLI / star command | 94 → 4 | 71 → 0 | 24 → 0 |
| event handler | 35 → 0 | 4 → 0 | 1 → 0 |
| `RESTORE LOCAL` in a FN with RETURN parameters | 0 → 0 | 0 → 2 | 0 → 1 |
| record/control, `THEN;`, DEF markers, shared bodies | 39 → 0 | 23 → 0 | 33 → 0 |
| file I/O (GET$# BY/TO) | 7 → 0 | 7 → 0 | 0 → 0 |
| EVAL | 4 → 4 | 4 → 4 | 0 → 1 |
| INSTALL / CALL / CHAIN | 8 → 8 | 5 → 5 | 0 → 0 |
| indirect PROC/FN call, `@`-suffixed names | 0 → 0 | 0 → 0 | 76 → 76 |
| secondary diagnostics | 22 → 0 | 11 → 0 | 107 → 105 |

Some refusals became visible only because the statements that hid them now
compile (more library calls in SDLIDE, raw structure layouts in dlglib,
provider refusals of SYS arguments). The first refusal per route is in
[the integrated audit](../ide-integrate-20261204/ide-audit.json): SDLIDE
native/native-bbcsdl stops at 137:27 (`EVAL`), TouchIDE native/native-bbcsdl
at 13:22 (`SYS "SDL_PushEvent", ev{}`, a structure argument); the other 36
routes are unchanged (SDLIDE 17:1 PAGE/HIMEM, TouchIDE 9:4 SYS).
