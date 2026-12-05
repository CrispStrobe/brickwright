# TouchIDE's continued handlers, WHEN list and SYS join

TouchIDE refused its first continuation at physical 397:64:

```basic
ON CLOSE LOCAL IF FNsafetoexit(changed%, undolevel%) QUIT ELSE \
\              IF FNsave(dir$, file$, file$()) QUIT ELSE RETURN
```

Two separate questions are involved: how the records join, and what an
`ON CLOSE` handler does. This slice answers the first for three source forms.
For the second it gives an exact refusal and a written reference model.

## The joins (pinned BBCSDL 6c302988)

- `nxt()` (bbmain.c) skips spaces. On `\` it moves past the next CR and
  record header, and requires the next byte to be `\` (error 55 otherwise).
  Every expression and keyword scan that uses `nxt()` therefore joins records.
- `IF` with a false condition scans raw bytes for `ELSE` only up to its own
  record's CR (bbexec.c `case TIF`).
- `ELSE` reached in flow, `ON ERROR` registration and event registration
  (`ON CLOSE/TIME/MOVE/MOUSE/SYS`) all `memchr` to the record's CR.
- At each CR, the statement loop skips a record that begins with `\` when the
  previous record ended in `\` (bbexec.c `case 0x0D`). That repeats for each
  following continuation record.
- A failed `WHEN` resumes the line-start search at the next physical record
  (`esi = oldesi + length`). After a match, the rest of the list is still
  evaluated with `expr()`.

The compiler now admits three forms of join:

1. **ELSE tail**: every marker directly follows `ELSE`. Each non-final record
   ends in ELSE, so every IF's record-bounded ELSE scan finds the same ELSE as
   it would on the joined line. Admitted controls: IF, THEN (not ending the
   final record), ELSE, QUIT, END, RETURN, ENDPROC, ERROR, RESTORE, EXIT plus
   its loop keyword, LOCAL after RESTORE or an ON event, and ON followed by
   ERROR/CLOSE/TIME/MOVE/MOUSE/SYS. This covers TouchIDE 397–398 and 426–428.
2. **WHEN list**: a group beginning with WHEN whose markers all precede the
   first colon, with no other control keyword (TouchIDE 646–647).
3. **SYS ... TO**: a group beginning with SYS, without a colon, whose only
   control keyword is TO (TouchIDE 2404–2405, 2407–2408). Every SYS is still
   refused by name, so this join changes only the reported diagnostic.

Records after the first are not line entries in any of these forms. A literal
jump to one refuses (`unsupported-jump`). A computed jump terminates with a
source-line `unsupported-jump` diagnostic. In the interpreter such an entry
joins forward, or raises error 55 when no backslash follows.

`ON CLOSE`, `ON TIME`, `ON MOVE`, `ON MOUSE` and `ON SYS` now refuse with
`unsupported-event-handler` at the event keyword. The interpreter runs the
handler later, as an implicit GOSUB at a statement boundary, after its SDL
thread queues the event. No compiled target declares that event provider. The
[roadmap](../../docs/ide-compiler-roadmap.md#p20-c6--physical-record-control-and-event-handlers)
records the reference event model and a provider design.

The fixtures also exposed a single-record defect. After a match, the compiled
`CASE` skipped the rest of the `WHEN` list. The interpreter evaluates those
items (`WHEN FNp(1), FNp(2)` prints from both), raises their errors, and never
compares them. C99 and compact CASE now do the same.

## Evidence

All fixtures are in
[tests/compiler-record-join-cases.mjs](../../tests/compiler-record-join-cases.mjs).
Expected bytes were observed in the interpreters, never taken from generated C.

| Check | Result |
| --- | --- |
| [Native reference, Linux x64](oracles/record-join-native-reference-linux-x64.tap) | Built from the rebased head `fde83ae` on the VPS (gcc 13.3). 34/34: 26 accepted fixtures match the pinned console interpreter byte for byte when compiled with UBSan. 6 boundary fixtures complete in the interpreter while the compiler refuses them (5 at compile time, 1 as a terminal computed entry). 2 WHEN jump-entry fixtures raise error 55 in the interpreter. |
| [WASM reference, macOS arm64](oracles/record-join-wasm-reference-macos-arm64.tap) | The same 34/34 against the pinned WASM interpreter, binary64 profile. |
| Core: [macOS arm64](oracles/record-join-core-macos-arm64.tap), [Linux x64](oracles/record-join-core-linux-x64.tap) | 90/90 each. Compiled fixed outputs run under native-bbcsdl, binary64 and (compact cases) portable-integer C89. All 36 catalog targets emit the compact cases. Refusal coordinates hold on all 37 routes, including the continued `ON CLOSE LOCAL` handler, `ON TIME/MOVE/MOUSE/SYS`, and the continued `SYS ... TO`. |
| [Prior continuation parity, Linux x64](oracles/prior-continuation-native-reference-linux-x64.tap) | 546/546: the existing continuation, inline-IF, block-IF and ON ERROR suites against the native reference, at the pre-rebase head `72803d6`. |
| `npm run test:compiler` (macOS arm64, rebased onto `5bcf783`; the final base `f4a58f8` adds only the hex-literal change, after which record-join, hex-literal, inline-IF and continuation core suites pass 497/498 with one skip) | 2,965 tests: 2,930 pass, 33 skipped, 2 fail. Both failures are environmental: `arm-none-eabi-gcc` has no target libc/libm here (`toolchain-incompatible`, RP2040). The run before the rebase had the same two. |
| [Unchanged-source audit](ide-audit.json) | Both locked hashes verified; 74 attempts, 74 refusals, zero C. Run on the rebased head. |

## Audit

| Program | Before | After |
| --- | --- | --- |
| SDLIDE | (base `f4a58f8`, unchanged by this slice) | 36 routes `unsupported-memory-profile` 17:1; native-bbcsdl `forbidden-feature` 41:1 (`SYS "SetWindowText"`) |
| TouchIDE | `unsupported-continuation` 397:64 (continued `ON`) | `forbidden-feature` 9:4: `SYS("SDL_IsChromebook")`, "OS calls are not portable" |

The joins moved TouchIDE through three intermediate first refusals: WHEN at
646:77, then TO at 2405:60. The whole-file continuation scan now completes for
TouchIDE, so the first refusal comes from statement parsing in source order.
Line 9 needs a native SDL call (`SYS`). Line 31 (`ON SYS`), 32 (`ON MOVE`),
125 (`ON TIME`) and 397 (`ON CLOSE`) will refuse with
`unsupported-event-handler` once the earlier lines compile.
The handler at 426 uses `RESTORE LOCAL`, which the parser also refuses
("unsupported expression LOCAL").

## Remaining boundary

- Event delivery (P20-C6): needs a host-to-program event channel and
  safe-point polling, including inside INKEY/GET/WAIT. It also needs handler
  RETURN to the interrupted statement and LOCAL/OFF registration. Close
  delivery should be qualified on a native SDL host. In the browser,
  Emscripten's SDL2 2.28.4 port maps `beforeunload` to
  `SDL_APP_TERMINATING`, not `SDL_QUIT`, so a page has no faithful close event.
- `RESTORE LOCAL` inside handlers, and `SYS`.
- Joins outside these three forms keep their refusals. Examples are a join
  after a body (whose ELSE the interpreter's scan never reaches), a THEN that
  ends the final record, GOSUB, CASE, DATA and LOCAL statements, and a WHEN
  body continued after its colon.
