# IDE control and record forms (inventory W7/W9), 2026-12-04

Branch `work/ide-control-20261204`, based on `work/ide-escape-20261204`.
Reference: BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, native
interpreter (`createNativeSession`) and WASM interpreter (`createWasmSession`).
Each accepted form was first run in both references. Then the same source was
compiled (C99 `native-bbcsdl` and `binary64` with UBSan, plus strict C89
`portable-integer` for integer-only cases) and compared byte for byte. A form
that could not be made exact is refused with a located diagnostic.

## Reference semantics implemented

- **`THEN;`**: `TIF` skips `;` bytes after `THEN` on both paths. `nsurch`
  counts a block-IF level only when the byte before CR is `THEN`, so
  `ELSE IF c THEN;` and an ELSE branch's final `IF c THEN;` share the
  enclosing `ENDIF`. Other nested `THEN;` blocks are refused
  (`unsupported-physical-if`), because the outer ELSE search would stop at
  their own `ENDIF`.
- **`;` statement**: raises error 16 (Syntax error) when it is reached.
- **`IF a IF b THEN` block**: a failed first guard now reaches the block's
  ELSE through a chain label. Before this, the ELSE was skipped (a
  miscompile).
- **DEF section markers**: `case TDEF` skips the record, both in the main
  program and inside a PROC body.
- **Routine names**: a name includes `(`, so `DEF PROCa` and `DEF PROCa(x)`
  are distinct routines. If both exist, a call whose parentheses do not match
  stays refused (`arity`). An empty `()` list is refused (`syntax`).
- **Shared bodies** (SDLIDE PROCrun/PROCdebug/PROCprofile/PROCimm, dlglib
  PROC_setdialogpalette, PROCa(D%)/PROCa): a PROC whose body runs into the
  next `DEF PROC` executes that routine's records after its DEF line, with
  the caller's own frame (its LOCALs and ON ERROR LOCAL). These records are
  compiled as a hidden routine that both PROCs call.
- **ON ERROR handlers that open a block IF** (the `ON ERROR LOCAL IF FALSE
  THEN ... ENDIF : RESTORE ERROR` idiom): normal flow takes the first branch,
  and a trapped error re-evaluates the condition. Before this, these
  handlers were miscompiled.
- **ON ERROR LOCAL at top level**: allowed; there is no `isloc` check.
  `RESTORE ERROR` pops it.
- **ON ERROR LOCAL OFF**: the frame is armed with trapping disabled, so the
  next error is untrapped even when an outer handler exists. Before this,
  the compiled program looped forever.
- **Statements without separators**: assignments and `ON ERROR OFF` do not
  call `termq`, so `IF d% d% -= 1 cd$ = ...` and `ON ERROR ON ERROR OFF
  PRINT ...` continue without a colon.
- **`RESTORE +n`**: if n <= 0, it counts as 1. The target is the first DATA
  at or after the record n records ahead. Past the last DATA, READ raises
  Out of data.
- **Continued records**: `UNTIL`, `MOVE`, `DRAW`, `RECTANGLE`, `CIRCLE` and
  `OSCLI` operands joined with `\`, and an `IF` that has only a continued
  condition. Entry into a continuation record is guarded, as for the existing
  continued forms.
- **TRACE OFF**: an empty statement (it sets `tracen=0`). Other TRACE forms
  stay refused.
- **`= value` in a PROC**: evaluates the value, restores LOCALs and LOCAL
  handlers, then raises error 7 (Not in a function). This is refused in
  routines with RETURN parameters, GOSUB, or a shared body.
- **SWAP of a localized array in the main program**: allowed when no routine
  uses GOSUB (SDLIDE 720).
- **FN-led array initializer inside a routine**: allowed on the native
  hosted memory profile, where `defscan` has already run. Both compiled
  WASM targets accept a parameterized call in this position, matching
  the pinned full SDL web interpreter in headless Chromium. The main
  program and the native binary64 route still refuse this form.
- **Slice whose RHS writes other strings** (stringlib `FN_upper`): allowed
  when the right-hand side cannot write the target or touch memory.

## Evidence

- `tests/compiler-control-forms-cases.mjs`: 29 accepted fixtures, 4
  untrapped-error fixtures and 5 refusal fixtures. Every refusal fixture
  records the reference's actual behaviour.
- `tests/compiler-control-forms-core.test.mjs` (in `test:compiler`): 80
  compiled checks.
- `tests/compiler-control-forms.test.mjs` (native reference parity, 38/38)
  and `-wasm.test.mjs` (WASM reference parity, 37/37): the TAP receipts are
  `oracles/native-reference.tap` and `oracles/wasm-reference.tap`.
- Existing tests were updated where the old expectation was a refusal that
  is now compiled exactly:
  - `RESTORE +2` moved from the refusal list to the data cases.
  - The slice tests now refuse only writes to the target.
  - Top-level `ON ERROR LOCAL` is accepted; `LOCAL ERROR` stays refused.
  - The bodiless continued IF conditions (`bare-empty-0` and the
    block/inline "missing THEN" malformed cases) are compiled.
  - Main-program SWAP of a localized array is refused only when a routine
    uses GOSUB.
- `npm run test:compiler`: 3009/3047 passed before these test updates. The
  7 failures were the 5 old expectations above, plus 2 RP2040 builds that
  need an `arm-none-eabi` libc, which is not installed here. A
  debug-CLI timing test failed once under load and passes when run alone.
  After the updates, all affected core suites pass, as do the data, storage,
  definition, on-error, physical-if, inline-continuation and control-forms
  parity suites against both references.
- `audit-ide.json`: the first refusal is unchanged (SDLIDE 41:1
  forbidden-feature / 17:1 memory profile, TouchIDE 9:4 OS calls). Earlier
  layers hide W7/W9 here, so the inventory is the measure.

## Inventory (primary route native/native-bbcsdl, `--primary-only`)

| | before | after |
|---|---|---|
| W7 record/control form | 44 (+2 masked) | 7 |
| W7 THEN; / empty statement | 31 | 0 |
| W7 DEF section marker | 12 | 0 |
| W7 shared-body / unterminated DEF | 8 | 0 |
| W9 language forms | 10 | 3 |
| all diagnostics, 8 programs | 1853 | 1747 |

Per-program counts are in `inventory/before-w7-w9.txt` and
`inventory/after-w7-w9.txt`, and the full tables in
`inventory/after-tables.md`. Some diagnostics are newly revealed because
earlier refusals no longer hide them: OSCLI, `@vdu`/`@char`, and library
`FN_instrr`/`FN_lower`.

## Open

- **RESTORE LOCAL** (7 remaining W7 diagnostics: TouchIDE x6, dlglib 156):
  belongs to the event-handler agent.
- **`@vdu{}` struct copy** (SDLIDE 4882 x2) and **`RETURN d{}`** (dlglib
  1571): belong to the memory agent.
- **TouchIDE PROCinit** has no ENDPROC and is read as data through
  `PTR(PROCinit)`. Its shared-body form compiles, but the PTR read is a
  memory-layer refusal.
- Notes for other agents:
  - OS agent: a continued `OSCLI` must run its action with the cursor at the
    end of the joined expression.
  - Memory agent: `mayTouchMemory` decides which slice RHS forms are allowed
    and must cover any new memory-writing node kinds.
- Pre-existing defect, not fixed here: after a formal parameter or LOCAL of
  a previously undefined variable is restored, the compiled program reports
  "No such variable". BBC BASIC has the variable at 0. The fixtures avoid
  this case.
