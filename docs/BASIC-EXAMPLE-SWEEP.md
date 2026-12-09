# BASIC example sweep: Electron starter programs × Code-tab profiles

Recorded 2026-12-09 on `fix/basic-example-sweep`. The input is the 18 BSD-3
BBC BASIC programs of crispbasic PR #142 (`examples/electron-starter/`,
branch `feat/electron-starter-suite`, head `2f28b4c`). They target modern
BBCSDL: `MODE 1`, `COLOUR l,r,g,b`, `GCOL`, `MOVE`/`DRAW`/`PLOT`, `CIRCLE`,
`RECTANGLE FILL`, `OFF`, `INKEY$(n)` loops, `TIME`, `SOUND`, and `INTRO` uses
`CHAIN`. The owner reported that they "mostly crash or are unusable".

## How to rerun

```sh
# Node legs: in-app WASM, BBC BASIC (Z80), CrispBASIC CPC, 6502 BASIC and
# every compiled CrispBASIC route (--legacy: without this branch's fixes)
node --import ./scripts/lib/register-gui-scope.mjs scripts/basic-example-sweep.mjs \
    <crispbasic>/examples/electron-starter --json sweep.json
# Browser leg: CrispBASIC · SDL (shared Chromium, committed SDL runtime, no GUI build)
node scripts/basic-example-sweep-sdl.mjs <crispbasic>/examples/electron-starter --out sdl-out
# GUI acceptance on a production build served without isolation, like the hosted app
node scripts/verify-basic-example-sweep-browser.mjs packages/scratch-gui/build <dir>/bugzap.bas
```

Each leg calls the engine the Code tab calls (`createWasmSession`,
`BbcZ80Runner` with `bbcbasic.com`, `createRetroSession`, `BasicMachineRunner`,
`compileSource` as `prepareCompiledBasic` does, the SDL viewer's
`makeStandaloneSdl`). A scripted key story (`STORIES` in
`scripts/lib/basic-example-sweep.mjs`) plays each program and ends with Q,
so "runs, Q exits" means typed keys reached `INKEY$`/`GET`/`INPUT`.

## Profiles

BBC-dialect profiles: CrispBASIC (in app) (restricted BBCSDL WASM);
CrispBASIC · SDL (Controller) (full BBCSDL, SDL web build); BBC BASIC (Z80)
on the Z80 bench (BBCBASIC.COM over a CP/M BDOS shim); CrispBASIC CPC (open
ROMs); PicoBB / CrispBASIC (PicoBB) on the Pico; and the compiled CrispBASIC
routes: EM44, EM22/PC-XT, DOS 8086 (Controller), CP/M 8080 (Z80 bench),
Spectrum ROM, Eater 6502 and KIM-1 (C89 Compact), Pico/Uno `bbc-c99`,
RISC-V, micro:bit, PyBadge and the native C99 source export.

Other dialects that receive the same buffer: 6502 BASIC (Microsoft) on the
Eater 6502, the 8086 MS profiles (native, MS-DOS 2.0, uBASIC, GW-BASIC),
CPCBasic/CPC 6128 (Locomotive), C64 BASIC, OpenSE (Sinclair), ACK BASIC.

## Matrix before

On the hosted app (not cross-origin isolated), CrispBASIC · SDL fell back to
the in-app restricted interpreter, so it behaved like the in-app column.

| example | in app / SDL (hosted) | BBC BASIC (Z80) | CrispBASIC CPC | 6502 BASIC | compiled CrispBASIC (all routes) |
|---|---|---|---|---|---|
| biorhythms | runs; text past row 16 not drawn | Sorry at line 8 (`MODE 1`) | refused: every line needs a line number | ?SN ERROR on every line | `editor.bas:33:6: interactive graphics require …` |
| bugzap | SOUND error on first shot | Sorry at line 8 | refused, ditto | ?SN ERROR | ditto (19:8) |
| clock | runs; circles/palette not drawn | Sorry at line 8 | refused | ?SN ERROR | ditto |
| dodgems | SOUND error | Sorry at line 8 | refused | ?SN ERROR | ditto |
| gomoku | SOUND error | Sorry at line 8 | refused | ?SN ERROR | ditto |
| greeter | runs | Sorry at line 8 | refused | ?SN ERROR | ditto |
| intro | SOUND error (line 95) | Sorry at line 27 | refused | ?SN ERROR | CHAIN refusal |
| island | runs; circles not drawn | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| keyboard | runs | Sorry at line 14 | refused | ?SN ERROR | graphics refusal |
| marslander | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| message | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| patterns | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| piano | SOUND error | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| planets | runs; circles not drawn | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| rivergame | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| sketch | runs; GCOL 3 not drawn | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| solver | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |
| turtle | runs | Sorry at line 8 | refused | ?SN ERROR | graphics refusal |

In app, `INKEY$(n)` raises no input request, so the Code tab offered no way to
press a key: the games ran without keys until the 60 s deadline. On the Z80
bench, `INKEY$` busy-waited on a clock that never advanced and the runner then
ended the run as "input exhausted"; any loop longer than ~1000 statements
without output was cut the same way.

## Matrix after

| example | SDL (isolated window) | in app | BBC BASIC (Z80) | CrispBASIC CPC | 6502 BASIC | compiled CrispBASIC |
|---|---|---|---|---|---|---|
| biorhythms | runs, Q exits | runs | runs, Q exits | Missing , (l.53 `MID$` condition) | refused: clear | refused: clear |
| bugzap | runs, Q exits | SOUND error (l.28) | runs, Q exits | Syntax error (l.10 `COLOUR 0,10,14,30`) | refused: clear | refused: clear |
| clock | runs, Q exits | runs | runs, Q exits | Syntax error (l.56) | refused | refused |
| dodgems | runs, Q exits | SOUND error (l.31) | runs, Q exits | Syntax error (l.10 `COLOUR l,r,g,b`) | refused | refused |
| gomoku | runs, Q exits | SOUND error (l.38) | Not in a FN (l.95, `=` inside WHILE) | No such variable (l.7) | refused | refused |
| greeter | runs, Q exits | runs | runs, Q exits | runs? (screen not decoded) | refused | refused |
| intro | runs, Q exits at the menu | SOUND error (l.95) | Not in a FN (l.65, `=` inside FOR) | Syntax error (l.78) | refused | refused (CHAIN) |
| island | runs, Q exits | runs | runs, Q exits | Sorry (l.48 `CIRCLE`) | refused | refused |
| keyboard | runs, Q exits | runs | Not in a PROC (l.28, ENDPROC inside REPEAT) | runs? | refused | refused |
| marslander | runs, Q exits | runs | runs, Q exits | No such variable (l.3) | refused | refused |
| message | runs, key exits | runs | runs | runs? | refused | refused |
| patterns | runs, Q exits | runs | runs, Q exits | No such variable (l.63) | refused | refused |
| piano | runs, Q exits, sound | SOUND error (l.19) | runs, Q exits (silent) | Sorry (l.65 `RECTANGLE FILL`) | refused | refused |
| planets | runs, Q exits | runs | runs, Q exits | Not in a FOR loop (l.1) | refused | refused |
| rivergame | runs, Q exits | runs | runs, Q exits | No such variable (l.71) | refused | refused |
| sketch | runs, Q exits | runs | runs, Q exits | Sorry (l.76 `RECTANGLE`) | refused | refused |
| solver | runs, Q exits | runs | runs, Q exits | Syntax error (l.55 `DIM a(),b()`) | refused | refused |
| turtle | runs, Q exits | runs | DIM space (l.59, 64 KB Z80) | Mistake | refused | refused |

"In app" draws into the 40×16 VDU preview. It cannot render `VDU 19`
(`COLOUR l,r,g,b`), `VDU 23` (`OFF`), `PLOT 9`, `PLOT 145/153` (circles),
`GCOL 3`, or text beyond row 16 (MODE 1 has 32 rows); it lists these under
the canvas instead of misdrawing.

"Refused: clear" messages, for example:

- 6502 BASIC: *Line 3 uses PROC call, which is BBC BASIC. 6502 BASIC
  (Microsoft) speaks a different dialect and would stop at the first such
  line with a syntax error. Run this program with CrispBASIC · SDL
  (Controller) or CrispBASIC (in app) or BBC BASIC (Z80).*
- Compiled routes: *Line 19 uses INKEY$ (reading single keys while the
  program runs). Compiled CrispBASIC for ACK EM44 console is a text console
  without a graphics screen or live keyboard, so it cannot run this program.
  Run it with CrispBASIC · SDL (Controller) (graphics, keyboard and sound) or
  CrispBASIC (in app).*

The GUI acceptance (`verify-basic-example-sweep-browser.mjs`, production build,
app not isolated) passed: bugzap on the Z80 bench runs past MODE, the bench
VDU terminal shows it, Q typed into **Keys for the program** ends it; 6502
BASIC shows the dialect refusal; SDL opens an isolated window where the full
interpreter runs and Q ends it; CrispBASIC CPC accepts the unnumbered listing.

## Causes and fixes (this branch)

1. **SDL profile never ran SDL on the hosted app.** The app document is not
   cross-origin isolated, so `runCrispBasicSdl` always fell back to the
   restricted interpreter (SOUND errors, no keys, 40×16 preview). The viewer
   now opens as its own top-level window (`sdlWindowMount`); `vercel.json`
   gives `viewer.html` COOP `same-origin` next to its COEP, which isolates that
   window. The run still talks to Code over the same BroadcastChannel. A
   blocked pop-up falls back to the old path with a message.
2. **BBC BASIC (Z80) stopped at MODE.** BBCBASIC.COM's generic CP/M build sends
   all screen statements to one "Sorry" stub and leaves CLS, `TAB(x,y)`, TIME
   and timed `INKEY$` without a driver. `bbc-z80-text-host.js` services those
   entry points from the runner's instruction loop without patching the image:
   screen statements are skipped at statement level (literal-argument MODE,
   COLOUR, GCOL, CLG, MOVE, DRAW, PLOT become their VDU bytes for the bench
   terminal), CLS and `TAB(x,y)` emit VDU 12 and 31, TIME/`INKEY$(n)`/`WAIT`
   use the wall clock, and in the app typed keys reach `INKEY$`/`GET`/`INPUT`
   through a key field while the program runs. Screen functions (`POINT`,
   `ADVAL`, `TINT`, `MODE` as a value) still say Sorry.
3. **CrispBASIC CPC refused unnumbered BBC source** ("Every line needs a line
   number"); `createRetroSession` now numbers it like the Z80 bench. Typing a
   long listing also dropped the first keys of the next line while the CPC
   editor inserted the previous one (`RUN` arrived as `UN`); the pause after
   each line is now 10 frames (123-line probe: all lines intact).
4. **BBC source on other dialects** failed line by line with `?SN ERROR`.
   `basic-dialect-check.js` names the first BBC-only construct (PROC, ENDPROC,
   REPEAT/UNTIL, ENDIF, LOCAL, multi-line FN …) for the Microsoft, Commodore
   and Locomotive profiles and refuses before the run, highlighting the line.
5. **Compiler refusals were raw `file:line:col` text.** `prepareCompiledBasic`
   turns graphics, CHAIN and Compact screen-statement refusals into a message
   that names the construct and the profiles that run the program; the line
   is still highlighted. crispbasic PR #149 improves the supplier's own text.

## Remaining work and owners

- **Controller faces agent** (in-app rendering and keys): bind one screen face
  to the existing streams. In app: VDU bytes from the runner's `output`
  events (`event.rawOutput`) and keys via the session's `writeInput(bytes)`;
  `INKEY$(n)` consumes queued input without raising an `input` event, so the
  face must forward keystrokes continuously. Z80 bench: VDU bytes in
  `state.basicRawOutput` (`runner.rawOutput`) and keys pushed to
  `this._retroBasicRun.keys` (BBC codes; arrows 136–139, Enter 13), which the
  new key field already uses. The face needs a MODE-sized text grid (MODE 1
  = 40×32) and VDU 19, VDU 23,1, PLOT 9 (dotted lines), PLOT 145/153 (circles),
  GCOL 1–4. The SDL profile needs no face work on isolated hosts; on others
  it now uses its own window.
- **In-app SOUND**: the restricted WASM backend deliberately raises "SOUND is
  not available" (crispbasic `wasm/patch-upstream.mjs`, tested in
  `wasm-policy.test.mjs`); 7 of 18 programs stop there in app. Making SOUND
  and ENVELOPE silent no-ops is a supplier policy decision (crispbasic).
- **CrispBASIC CPC (BBC-compat agent, crispbasic `rom/cpc`)**: `COLOUR l,r,g,b`
  (syntax error), `CIRCLE`, `RECTANGLE [FILL]` (Sorry), `DIM a(),b()` on one
  line, the `LOCAL` list at intro l.78, and the "No such variable"/"Not in a
  FOR loop" errors at marslander l.3, gomoku l.7, patterns l.63, rivergame
  l.71, planets l.1. Screens in modes other than 1 were not decoded here.
- **BBC BASIC (Z80) language limits (examples, PR #142)**: returning with `=`
  or `ENDPROC` from inside FOR/WHILE/REPEAT (gomoku, intro, keyboard) is
  BBCSDL-only; turtle's arrays exceed the Z80's memory. These are dialect
  limits of BBC BASIC (Z80) 5.00, not run-path bugs.
- **Compiled routes**: all 18 programs need a graphics host; the routes now
  say so clearly. A text-mode lowering (graphics statements as no-ops,
  `INKEY$` as a non-blocking console read) would be a compiler feature.
- **Not exercised**: PicoBB (firmware not vendored, `PICOBB_UF2` unset), the
  ACK/Compact console binaries after compile (all refused first), OpenSE
  (Sinclair; SE BASIC has its own PROC, so it is not guarded), KIM-1 and
  micro:bit runs (unavailable without their toolchains).
- **INTRO in SDL** lists the other programs and CHAINs `name.bbc` beside it;
  in the Code tab there are no companion files, so a menu choice cannot load
  its program (not exercised; the sweep quits at the menu).
