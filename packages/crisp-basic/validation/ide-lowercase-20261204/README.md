# `*LOWERCASE ON` / `*LOWERCASE OFF` (SDLIDE 4179, 4211)

SDLIDE's `FNtokenise` starts with `IF Lowercase% THEN *lowercase` (4179). It
then runs `VAL(a$)`, tokenises the line with
`IF EVAL("1RECTANGLERECTANGLE:"+a$) a$ = $(Accs%%+4)` (4201), and ends with
`*lowercase off` (4211). `*LOWERCASE ON` was SDLIDE's last refusal on the
native route. It is now compiled as a run-time flag, and the unchanged
SDLIDE emits C on `native/native-bbcsdl`.

## What the reference does

`bbccli.c` (SDL) and `bbccos.c` (console) have the same `case LOWERCASE`:
`onoff(p)` sets or clears **bit 3 of `liston`**. `onoff` skips one optional
`O`/`o`, reads `%x`, and returns `!n`. So an empty argument, `ON`, `O` and
`0` mean on, and `OFF` (`FF`) and `1` mean off. `liston` starts as `&30`
(`bbmain.c`). Every reader of the bit in the pinned sources:

| Reader | Effect with bit 3 set | Reached by |
| --- | --- | --- |
| `bbeval.c` `con()`, line 306 | `e` is an exponent as well as `E` | program literals, `VAL`/`val()`, `INPUT` (through `val()`), `READ` (`exprn()` on the DATA text), `EVAL` |
| `bbeval.c` `TTO`, line 1212 | `TOp` is `TOP` | an item; `TOP` is refused in compiled programs either way |
| `bbmain.c` `tokit()`, line 399 | an all-lowercase keyword matches. The first letter fixes the offset, and `(` and `$` reset it | `lexan()`: EVAL text, immediate mode, loading text programs |
| `bbmain.c` `lexan()`, line 436 | `a`–`f` continue a `&` hex constant, so `&def` is not `DEF` | as above |
| `bbmain.c` `token()`, line 510 | keywords are listed in lowercase | `LIST`, assembler listing (refused: `OPT` with bit 0) |

Literals are not converted when the program is loaded. A tokenised `.bbc`
stores numbers as ASCII, and `con()` reads them again each time the
statement runs. A literal is therefore read with the flag as it is at that
moment. Only the text of keywords is fixed at load time, when the flag is
still at its default.

`@flags%` does not expose the bit. It points to `tempo`, `sysflg`, `reflag`
and `flags` (`bbdata_*.nas`), so `?(^@flags%+3)` is the ESC/flags byte.
`liston` is the static-block byte at offset 419, which hosted memory
profile 1 already models. Before this change, compiled programs read it as
`&30`. A program now reads `&38` there while the flag is on, as the
reference does.

## Contract

- `*LOWERCASE <arg>`, a literal `OSCLI` and a run-time `OSCLI` string all set
  `cb_lowercase` from the reference's `onoff()`.
- `cb_lowercase` is tested by `cb_numeric_text` (VAL, INPUT, literals), by
  EVAL's `tokit`, `lexan` and `con`, and by `READ`.
- `READ`: each DATA item is parsed twice when a lowercase `e` can change it.
  That parse gives a second value and a second next-item position, both
  chosen at run time, so the data pointer moves exactly as `exprn()` moves
  it.
- A program literal such as `1e3` would need two parses of the whole
  statement. A program that contains such a literal and a constant
  `*LOWERCASE ON` is refused at compile time
  (`unsupported-os-command`, at the literal). If only a run-time `OSCLI`
  string could set the flag, the program compiles without the flag, and that
  string refuses `*LOWERCASE ON` when it runs. Neither case produces a
  different value.
- Writes to `?419` must still leave the low nibble unchanged; changing bit 3
  that way stays a run-time refusal.
- `CHAIN` refuses at run time while the flag is on (see below).
- `CB_HAS_LOWERCASE` is defined only when a program can set the flag. In
  every other program, `cb_lowercase` is the constant 0, and `*LOWERCASE OFF`
  emits nothing.
- Routes: every C99 route (native, WASM, boards) compiles the flag. Compact
  integer routes accept `*LOWERCASE OFF` and refuse `ON`; they have no VAL,
  numeric INPUT parser or EVAL that could read it. EVAL itself remains
  native-only.

A related fix: `READ` of `DATA 1E` or `DATA 2E+` used to raise Syntax error.
`con()` consumes the exponent letter and sign even when no digits follow, so
the reference reads 1 and 2. DATA expressions are now lexed the same way.
Program literals such as `a=1E` are still refused at compile time, as before.

## Evidence

| Check | Result |
| --- | --- |
| [Fixtures](../../tests/compiler-lowercase-cases.mjs) | Six programs whose outputs were recorded from the pinned native console interpreter. They cover: `VAL` and `?419` across `*LOWERCASE ON`, `off`, (empty), `1`, `O`, `0`, `oN`, literal `OSCLI` and computed `OSCLI`; `INPUT` (including `INPUT LINE` + `VAL`) before, during and after ON; `READ` with the data pointer moving under both states, including ON after OFF left it at an `e`; `DATA 1E,2E+`; 20 EVAL texts in both states (`pi`, `and`, `not`, `true`, `tRUE`, `&def`, `&Def`, `&dEF`, `&abs`, `eor`, `mod`, `div`, `1e`, `-1e2`...); and SDLIDE's `FNtokenise` idiom, comparing tokenised bytes from `$(]332+4)` for four lines. |
| [Native comparison](oracles/comparison.json) | [Probe](oracles/lowercase-probe.mjs): 6 fixtures in the reference and 18 compiled runs (`native-bbcsdl`, plus `binary64` where the program has no raw memory), each plain and under ASan+UBSan. 0 mismatches, empty stderr everywhere. |
| [WASM reference](oracles/reference-wasm.json) | The WASM reference interpreter links no OSCLI and no indirection, so it cannot set the flag. It matches byte for byte on the OFF-only `DATA 1E` fixture, and its output before the first `OSCLI` equals the native output. |
| WASM compiled | `tests/compiler-lowercase-wasm.test.mjs` builds the three `binary64` fixtures (INPUT, READ, DATA) for `wasm32-wasi` and `wasm32-brickwright` with Emscripten 3.1.64 and runs them in the compiled-WASM host: 6/6 identical to the native reference bytes. |
| Unit tests | `tests/compiler-lowercase-core.test.mjs` (in `test:compiler`): the fixture replays under UBSan, then under ASan+UBSan, when the flag is compiled, the literal refusal and its run-time OSCLI counterpart, compact routes and `?419`. `tests/compiler-lowercase.test.mjs` (`test:compiler:parity:guest`) is the live native comparison. |
| [IDE audit](ide-audit.json) | SDLIDE `native/native-bbcsdl`: **emitted C** (11,107,931 bytes, `CB_HAS_LOWERCASE`, `cb_lowercase = 1` at 4179 and `= 0` at 4211; `cc -std=c99 -pedantic-errors -fsyntax-only` passes). [Before](ide-audit-before.json) (base 677ac22) it refused at 4179:20. TouchIDE `native/native-bbcsdl` emitted C before and still does; its C now contains the flag, because a run-time `OSCLI` string there could select `*LOWERCASE`. The other 72 routes refuse, as before. |
| Inventory [before](inventory-before/tables.md) / [after](inventory-after/tables.md) | Before is base 677ac22, after is this branch. SDLIDE: `native/native-bbcsdl` 1 → **0**; every other C99 route loses its `*LOWERCASE` entry (`wasm32-wasi` 801 → 800, `native/binary64` 637 → 636, boards 785 → 784). Compact routes 463 → 462, because their fatal graphics refusal at 13:10 comes before code generation. Other programs are unchanged. |

## Remaining boundary

- `*LOWERCASE ON` combined with a program literal followed by a lowercase
  `e`: refused, not compiled with two parses.
- `?419` writes that change bit 3: refused at run time.
- `CHAIN` while the flag is on: `bbexec.c` TCHAIN keeps `liston`, but the
  renderer's interpreter that runs the chained program (op 80) has its own,
  so the compiled `CHAIN` refuses at run time while `cb_lowercase` is set.
  `*RUN` starts a new interpreter process in both, so the flag does not cross.
- `LIST`/assembler listing in lowercase: listing is refused.
