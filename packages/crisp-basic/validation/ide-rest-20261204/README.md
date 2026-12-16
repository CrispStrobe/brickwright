# Structure-member RETURN actuals, sortlib, library DATA, PTR(PROC) — 2026-12-04

Branch `work/ide-rest-20261204`, on `work/ide-escape-20261204` at a131a11
(indirect calls, array aliasing, linkage, VDU structures, `%%` binary64,
EVAL, display variables, RESTORE LOCAL with RETURN).

Reference: BBCSDL 6c302988 (sources in `.build/BBCSDL`) and the native console
reference `.build/crispbasic-native` (macOS arm64, `@platform%` = &42).
The December 4 qualification used memory profile 1 and `native-bbcsdl`
numbers. Structure-member RETURN actuals of unbound structures also
compile on the native binary64 route.
The December 13 follow-up adds the [WASM sort and `EVAL` contract](#wasm-directory-sort-and-eval).

## 1. Structure members given to RETURN parameters (dlglib FN_textbox@dlg)

dlglib passes `tb.caret%`, `tb.anchor%`, `tb.scroll%`, `tb.text$` of a
structure re-pointed with `PROC_setptr(tb{}, p%%)` (a W1b struct view over a
heap block) to `PROCdrawtext@dlg(..., RETURN S%, ...)` and
`PROCdelsel@dlg(RETURN C%, RETURN A%, RETURN t$)`.

**Reference** (bbexec.c `argue`, `unret`): `getput()` on `s.m` gives the
member's *address* at the time of the call; `unret()` stores the formal's
value at that address when the routine returns, with the actual's type.
Probed on the console reference:

- re-pointing the structure during the call (`PTR(s{}) = other`) does not
  move the store: it goes to the old block (`!q%%` gets the value, the new
  block keeps what the callee wrote through `s.a%`);
- bytes the callee wrote at the member's address (`!q%% = 1234`) are
  overwritten by the formal's value even when the formal did not change;
- the store converts to the member's type (`s.e&` gets 300.7 AND 255 = 44;
  1E20 into `s.a%` is error 20).

**Compiled contract.** A scalar member actual (`s.m`, `s.n.m`, `s{(i)}.m`,
not parenthesised) of a bound structure: the member's address is taken when
the call starts and a cell of the member's type carries the value;
`cb_member_return_commit` stores the cell at that address (flushing pending
view writes first) as soon as the callee's copyback assigns it, so the store
happens where `unret()` runs — at ENDPROC/`=` and also at RESTORE LOCAL. An
error unwinding the call drops the store (the reference does not run
`unret()` either). A member of an unbound structure (no address yet) is its
own variable; the structure object is retained for the call, so a
re-pointing (which clones a new object) leaves the stored-to variable with
the old data, as the reference's old block. Member array elements
(`s.a%(i)`) given to RETURN stay refused (no use in the IDEs).

## 2. RESTORE LOCAL with RETURN parameters

Done on the base (eval branch, 89f5227). This branch adds: (a) the store of
structure-member actuals at RESTORE LOCAL (above); (b) `OSCLI`/star commands
among the statements allowed between RESTORE LOCAL and its ERROR (dlglib
FN_polldialog: `ON ERROR LOCAL RESTORE LOCAL : OSCLI "REFRESH ON" : ERROR
...`). A star command reads no loop, CASE or subroutine record.

## 3. sortlib

### What FN_sortinit does on arm64 macOS (reference)

`(@platform% AND &F) >= 5` is false (&42 AND &F = 2). Then: `LOCAL DATA`;
`LOCAL P%, Q%, p%%, ..., ?419` (`?419` is liston, set to 0 by LOCAL);
`DIM p%% 1000 + &FFF` (heap), aligned to 4 KB; `]^P% = p%%` sets the
assembler PC (P% low half, Q% high half); `[OPT 0:nop:]` assembles
`&D503201F` at p%% (bbasmb_arm_64.c: align P% to 4, poke, P% += 4; `]` resets
liston's high nibble to 3); `*HEX 32`; `@platform% AND &40` is true and
`CASE !p%%` matches `&D503201F`, so it returns `@fn%(15)` if D% else
`@fn%(14)`. LOCAL restores DATA, P%, Q%, ?419. The x86, x64 and 32-bit ARM
branches (`PROC_sortX64` etc.: `RESTORE +1`, READ of hex DATA, EVAL, patches)
are not reached.

`@fn%(14)`/`@fn%(15)` are `sortup`/`sortdn` (bbdata_arm_64.s `fnarr`, 22
entries). `CALL sort%%, a(s), b(t) ...` (bbexec.c TCALL) builds a parameter
block of {getvar type, element address} pairs and calls the routine with
A%..F%; the count is C%. bbccos.c `shellsort` (console; sort.c for SDL is
the same algorithm): gap = largest power-of-two-minus-one below C%,
insertion passes per gap; elements compared through each parameter in turn,
the first non-zero result decides; on a swap every parameter's elements are
swapped. Comparison by stored bytes: & unsigned byte, % int32, %% int64, #
double, variant (10 bytes: two integers compare as int64, otherwise as
double), string bytes as plain `char` (signed on macOS arm64 and x86-64, so
CHR$200 sorts before "A"), then length. The sort is not stable; ties keep
whatever order the gap passes leave, which the compiled port reproduces
exactly because it is the same algorithm over the same comparisons.

### WASM directory sort and EVAL

Both compiled WASM targets expose `@fn%(14)` and `@fn%(15)` as handles
for the ascending and descending BASIC sort. `CALL` takes scalar or array
element parameters and sorts `C%` elements from the selected positions,
moving the columns together. It checks every parameter's available length
before the first swap. String keys compare signed bytes and then length.
Numeric keys use their stored BBC BASIC types. A zero or negative count
leaves the values as they are. Other addresses, including the OS call
range, raise a compiled-runtime error. The runtime retains each resolved
array until the call completes, so a later argument can rebind a name
without changing which array gets sorted. The sort makes zero graphics
requests.

The linker keeps the hash-locked sortlib's `(@platform% AND &F) >= 5`
branch in `FN_sortinit`. A host outside that branch reports a library
error. The existing installation and routine lookup rules still apply.
`EVAL` uses the browser's host-directory values alongside the previously
qualified expression parser. The comparison fixture uses the real
`PROCrun` assignment shape with a `RETURN` directory parameter.

Headless Chromium ran the locked TouchIDE directory fixture against the
pinned SDL web interpreter and both compiled targets. The outputs were
byte-identical in ascending and descending order, including the ordering
of `CHR$(200)` and the two untouched array endpoints. A sort whose second
subscript swapped two array bindings still updated the original first
array, as in the interpreter. Both targets
resolved `@lib$` and `@usr$` through `EVAL`, read the web platform nibble
as `5`, evaluated an array expression and trapped the unknown `@` name as
error 16. Direct WASM runs also checked exact 64-bit keys above 2^53, zero
count, an oversized slice, an OS address and invalid `@fn%` indices.

The broader Linux Chromium run passed 35 of 36 cases. The Brickwright
event case recorded all six checks and reached the time limit during
cleanup. It passed in isolation on Linux. The event harness now closes
each reference and compiled browser context after disposing its renderer,
and both targets passed the event case on headless macOS Chromium with
that change.

The unchanged audit with browser file I/O advanced TouchIDE from `CALL`
at 327:1 to `^A%` at 353:11. The WASI recovery inventory fell from 149 to
128 diagnostics for TouchIDE and from 336 to 314 for SDLIDE, including
linked libraries. Both audits still emitted two native C files, identical
to the previous audit. SDLIDE's browser boundary is `HIMEM` at 17:1.

A separate headless web interpreter probe confirmed that `^Z% - ^A%` is
100 bytes. TouchIDE's word loop cleared the static integers while `@%`
kept its value. Updating `@dir$` through its data and descriptor made the
new directory visible to BASIC. The following HIMEM assignment preserved
`PAGE` and set `HIMEM - PAGE` to 33,554,432 bytes. These are the next
browser memory and launch contracts.

Both IDEs call `FN_sortinit` (SDLIDE 149, TouchIDE 36) and `CALL Sort%%`
(SDLIDE 2150 `d$(1), l%(1)`, 3240 and TouchIDE 327 `type&(1), name$(1)`).

### Compiled contract (the unchanged library is compiled)

- `@fn%(n)`: subscript as for arrays (14.7 is 14); outside 0..21 error 15.
  The value is the address of byte n of a table inside the compiled program:
  distinct, stable, above 4 GB on 64-bit hosts. Raw access to it is refused
  (the reference would read its own code).
- `CALL address {, variable}`: parameters are scalars or array elements
  (`getvar`; an undefined scalar is error 26; whole arrays are refused at
  compile time). Address @fn%(14)/@fn%(15): the compiled shell sort, a
  line-by-line port of `shellsort` over the compiled elements, comparing the
  encoded bytes (`cb_raw_encode_number`) with the reference's rules and
  swapping with SWAP's semantics. C% <= 0 does nothing.
  Run-time refusals (`unsupported-memory-access`, exit 1): C% beyond the
  remaining elements of any parameter (the reference reads and writes past
  the array), &8000..&FFFF (OS call emulation), any other address (the
  reference executes the bytes), a string address (CALL "file" runs a file).
- The inline assembler: one record, `OPT expr` and `NOP`, `:` separators.
  OPT sets liston's high nibble; NOP writes `&D503201F` after aligning P% to
  4 on AArch64, `&90` on x86-64, at P% + Q% << 32 through raw memory, and
  advances P%; `]` resets the nibble to 3. Run-time refusals: a listing
  (`:` with OPT bit 0), O% (bit 2), L% (bit 3), other host CPUs. Compile-time
  refusals: any other mnemonic, labels, operands, assembler continuing past
  its record.
- liston (`?419`) is now writable in its high nibble (OPT); its low nibble
  (*HEX/*FLOAT/*LOWERCASE) must keep the default, as before.
- `LOCAL DATA`: a scope record restoring the DATA position (discarded
  without restoring on an error unwind, like LDCHK).
- `INKEY(-256)` / `INKEY$(-256)` on the native target without a window is
  the console's identity `'s'` (bbccon.c); with graphics it is still asked
  of the renderer.
- On an x86-64 host FN_sortinit takes the `PROC_sortX64` branch: it builds the
  machine code from library DATA (now compiled) and EVAL, returns its
  address, and the IDE's `CALL` is refused at run time (machine code).

### Library DATA (implemented, exact)

Library records are line 0 and a library is a separate text ending with its
own terminator. `RESTORE +n` in library code (bbexec.c TRESTOR) counts
records of the library and searches DATA from there to the library's end;
READ continues through the library's later DATA records (also unlinked
top-level ones, and also when the program READs next, if the routine had no
LOCAL DATA) and then is Out of DATA, never program DATA. Bare `RESTORE` and
`RESTORE line` name the program. Compiled: a library's DATA records join the
DATA state table only if its linked code has `RESTORE +n`; the next-record
transition stops at a unit boundary; the program's start position and bare
RESTORE use the program's first record (SIZE_MAX if it has none);
`RESTORE line` considers only program records; errors reading library DATA
have ERL 0 and the module name. Line jumps (GOTO/GOSUB/ON) in library code
stay refused.

## 4. PTR(PROCname) (TouchIDE 919)

`PTR(PROCinit)` is the DEF pointer (TPTRR on a type-36 list entry): an
address in the tokenised program text. TouchIDE writes
`$(PTR(PROCinit)+1)` — the tokenised records after `DEF PROCinit` — into a
new `.bbc` file as a template. A faithful contract would need the exact
tokenised bytes of the program in the compiled image; compiled programs have
no program text. No faithful value exists, so the form now compiles to a
**run-time refusal** where it is evaluated (`PTR(PROCinit) is the address of
PROCinit's tokenised program text ...`), which lets TouchIDE compile; the
refusal is reached only when the user creates a new `.bbc` file.

## WASM binary save template

The WASM binary input adapter decodes a tokenized `.bbc` program and keeps
its original file records for programs that read a parameterless definition
through `PTR(PROCname)` or `PTR(FNname)`. The compiler resolves these
addresses from the input file. The logical address points just after
the definition name. Unary `$` searches only within the preserved
records for the next CR, and reads outside that range raise BASIC error 8.
Plain-text input continues through the existing compiler path.

An extracted fixture used TouchIDE's unchanged `PRINT #` save statement
and both records after `DEF PROCinit`. The pinned interpreter in headless
Chromium and both compiled WASM targets produced the same 107-byte file.
The test suite also checks the CLI's binary import, a two-record save and a
trapped out-of-range program text read. The unchanged TouchIDE audit now
reaches `$$T% = a$` at 1178:30.

## Verification

- `tests/compiler-ide-rest-cases.mjs` holds every case.
- `tests/compiler-ide-rest.test.mjs` (in `test:compiler:parity:guest`):
  10 programs and 4 library-DATA programs byte for byte against the native
  console reference (library made tokenised by the reference itself), plus
  the common output prefix of 6 run-time refusals: 20/20 pass.
- `tests/compiler-ide-rest-core.test.mjs` (in `test:compiler`): 6
  compile-time refusals, 6 run-time refusals (exact stderr, UBSan build),
  route boundaries, library-DATA linking and runtime absence: 16/16.
- Both files with `CRISP_BASIC_TEST_ASAN=1` (ASan+UBSan): 36/36 pass.
- Moved expectations: `compiler.test.mjs` (CALL now compiles; the refused
  form is CALL with a whole array), `compiler-os-dispatch-core` (`@fn%` is a
  memory-profile refusal on wasm), `compiler-indirect-call-cases` (PTR(PROC)
  is a run-time refusal), `compiler-library-linkage-cases` (FN_sortinit no
  longer a boundary refusal; covered by the sortlib parity case).
- `npm run test:compiler`: 3272 tests, 3238 pass, 3 fail, the rest skipped.
  Two failures come from this machine (rp2040-sram: arm-none-eabi-gcc
  without newlib/picolibc, so "direct cross API" and "RP2040 binary64 C99
  builds" fail). The third, "debug CLI bounds cumulative scalar
  transcripts", hit a timeout under load and passes when rerun on its own.
- Native parity for DATA, library linkage, indirect calls, events and
  structures: 377/377. WASM binary64 parity for DATA and library linkage:
  119/119.

## Inventory before and after (`--primary-only`)

`inventory-before/` is a131a11; `inventory/` is this branch.

| Program / route | Before | After |
|---|---:|---:|
| SDLIDE native-bbcsdl | 64 | 40 |
| TouchIDE native-bbcsdl | 19 | 4 |
| SDLIDE wasm32-wasi/binary64 | 821 | 805 |
| TouchIDE wasm32-wasi/binary64 | 333 | 327 |
| dlglib standalone, native | 10 | 0 |
| sortlib standalone, native | 7 | 0 |

Removed on SDLIDE native: 9 RETURN structure members, 1 RESTORE LOCAL
(dlglib 156), 2 CALL, and in sortlib 3 `@fn%`, 5 READ/RESTORE/DATA, LOCAL
DATA, 2 indirection and 1 syntax diagnostics that were the assembler record.
Remaining on SDLIDE native (40): 31 SYS (script, SYS "system"), 4 star
commands (*RUN, *LOWERCASE), 4 RETURN string side effects, 1 `$^b&(0)`
INPUT#. Removed on TouchIDE native: all sortlib diagnostics, CALL, PTR(PROC)
(2). Remaining (4): `@dir$` writes (2) and CHAIN (2), owned by another agent.

IDE audit (`ide-audit-before.json` → `ide-audit.json`, 74/74 routes still
refused): first native refusal SDLIDE 1567:1 `*RUN` (unchanged), TouchIDE
327:1 `CALL Sort%%` → 355:6 `@dir$`.

## Still open

- Member array elements (`s.a%(i)`) given to RETURN: refused.
- CALL of anything other than @fn%(14)/@fn%(15); OS-call CALL; assembler
  beyond OPT/NOP; the x86-64 sortlib path (refused at the CALL).
- PTR(PROC/FN): run-time refusal, no faithful value.
- Line jumps in library code.
