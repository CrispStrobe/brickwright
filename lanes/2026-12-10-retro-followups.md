# Retro machine follow-ups (CPC 6128, C64, screen faces, CPC assembler syntax)

- Owner: Claude (bw-retro-followups session)
- Status: PR open, stacked on #2641 (feat/controller-machine-faces); merges to main are on hold until #2609
- Worktree: /Users/christianstrobele/code/local/bw-retro-followups (removed after push)
- Scope: the follow-ups of `lanes/2026-12-09-controller-machine-faces.md`: re-vendored emulator and ROMs,
  joystick/RESTORE/placeholders in `retro-chips.js`, the remaining machine screens in the screen face,
  VDU renderer gaps, CPC assembler syntax for the Cowgol Z80 assembler.

## Re-vendoring (scripts/vendor-retro-machines.mjs)

`node scripts/vendor-retro-machines.mjs [--src dir] [--only chips,cpc,c64] [--<repo>-ref ref]` clones each
source repo at its ref, builds the ROMs (SDCC, llvm-mos SDK, Python 3.12+), and writes `static/chips`,
`static/cpc-open` and `static/c64-open` in both twins with manifests (commit, build command, licence,
sha256 of every file). `test/retro-chips.test.mjs` checks the hashes. Other agents are changing the CPC RAM
map (firmware, CrispBASIC CPC, Compact) and Pascual's ROMs; when those land, re-run the script (the
Compact CPC release build takes several minutes on a loaded machine) and the retro-chips tests.

Sources taken here: see the three `manifest.json` files.

The 6128 memory map (open-cpc-firmware #6/#7, crispbasic #157; open when this was vendored) moves
CrispBASIC CPC's file doorbell from &B790 to &AE90 (HIMEM &AB7F). The script reads `host_blk` from
`rom/cpc/src/layout.inc` into `cpc-open/manifest.json` (`crispbasic-cpc.rom.host_block`) and
`loadOpenCpcRoms` hands it to the session (default &AE90), so re-vendoring after those merges is the
whole switch-over. Re-run `test/retro-chips.test.mjs` afterwards.

Browser (production build, shared Chromium): C64 joystick on port 2 changes the border painted from
PEEK(56320) (pad and arrow keys), port 1 leaves it alone; RUN/STOP+RESTORE stops the program, but
Pascual's KERNAL answers it like RUN/STOP ("BREAK IN 10"), without the CBM warm start (VIC reset).
CPC: ESC now breaks a running loop on the new firmware, and `PRINT 6*7` answers 42.

- bw-chips: CrispStrobe/chips bw-web `dist/web` as committed (Z80 Q latch and block-repeat flags, 6502
  SHA/SHX/SHY/TAS, `bw_dev_state`, `bw_c64_restore`).
- cpc-open: Open CPC firmware main; CrispBASIC CPC ROM 0 and ROM 1 (BBC MOS layer, now required in
  slot 1); CrispBASIC Compact CPC slot0/1/2 (three ROMs since crispbasic #153).
- c64-open: Pascual's BASIC + KERNAL from the Brickwright fork (READ after `: `, RND(0), $DC00);
  CrispBASIC Compact C64 built with llvm-mos (crispbasic #154). The `: DATA` typing workaround is gone.

## retro-chips.js

- Joystick: `session.joystick(port, mask)` calls `_bw_joystick` (C64 ports 2 and 1, CPC port 1;
  `JOYSTICK` bits up 1, down 2, left 4, right 8, fire 16). The cpc/c64 faces get a Joystick toggle,
  an on-screen pad, and (C64) a port switch; while it is on, the arrow keys and Space drive the stick.
- RESTORE: the C64 face has RESTORE and RUN/STOP+RESTORE keys; Page Up is RESTORE on the keyboard.
  Both reach `_bw_c64_restore` (NMI).
- Type-in placeholders: `{147}` (decimal PETSCII), `{OFF}`, `{REVERSE}`, petcat's `{rvon}`/`{rvof}`/
  `{sret}`/`{dish}`/`{ensh}`/`{stop}`, plural `{5 SPACES}` / `{2 SHIFT-SPACES}`, Gazette's full stops
  (`{LT. RED}`), and `{CMDR A}` / `{COMM A}` for the Commodore key.

## SOUND in the in-app CrispBASIC

crispbasic #152 (merged) implements SOUND/ENVELOPE/ADVAL(-5..-8) in the WASM backend and plays through Web
Audio by itself (`createWasmSession({sound: 'auto'})`), so the code-screen face needs no audio wiring. It
reaches Brickwright with the crispbasic pin move, which #2646 (Electron activities with timed keys and Web
Audio) carries, together with `scripts/package-crispbasic.mjs` staging `src/bbc-sound.mjs` and
`src/web-audio-sound.mjs`. This lane does not move the pin.

## Faces (follow-ups 1, 2, 6, 7 of the 2026-12-09 lane)

- ZX Spectrum, the PC/DOS benches (also LabWired PC screens) and CP/M TMS9918 are screen faces `zx`,
  `pc`, `tms9918` among the widgets; the Screen/Widgets takeover is gone. Keyboard sets, mouse,
  snapshot and disk buttons stay; full screen shows the screen alone; without a Controller the Debug
  view shows the screen as before.
- `MachineScreenHeader` (machine screens, serial console, CHIP-8, ACE KIM) uses the screen-face chrome
  (glyph buttons; the words stay as accessible names, so verify scripts still find "Full screen").
- CPCBasic frames go to the `cpc` face.
- Z80 bench BBC BASIC: "Sorry at line 8" in every electron-starter program is `MODE`: the CP/M build
  of BBCZ80 answers MODE/GCOL/PLOT/SOUND/CIRCLE with "Sorry" (HOOK.Z80). The `bbc` profile now runs
  BBCZ80's unmodified Acorn Tube build (`static/roms/bbcbasic-acorn.com`) over a MOS shim
  (`lib/bbc-acorn-z80-runner.js`: OSWRCH/OSRDCH/OSBYTE/OSWORD/OSCLI); its VDU stream goes to the
  `code-screen` face, which takes INPUT lines, GET/INKEY keys, held keys for INKEY(-n) and Escape.
  #2639 fixes the same "Sorry" by patching the CP/M build; the two will conflict in the `bbc` run path
  of `pseudocode-importer.jsx` and one approach should win (this lane suggests the Acorn build).
  gomoku, intro, keyboard and turtle still stop on BBC BASIC (Z80) language limits.
- SDL pop-up (#2639, still open): the code-screen face gained a `note` state for "runs in its own
  window"; #2639 has to mount it. A reopen button needs the SDL session to accept a second viewer.
- VDU preview: GCOL modes 1-4 (OR/AND/EOR/invert), text windows (VDU 28), graphics windows (VDU 24),
  VDU 26, flood fills (PLOT 128/136, 72, 88), dotted lines (PLOT 16-31, 48-63). Left: fill families
  104/120, arcs/sectors/ellipses/block copy, VDU 5, VDU 23 dot patterns; per-pixel drawing runs on a
  320-wide grid (half resolution in MODE 0/3).

## CPC assembler syntax (Cowgol Z80 assembler)

`lib/cowgol-wasm/cpc-asm-syntax.js` reads Maxam/WinAPE/rasm spellings (`&FF`, `#FF`, `$FF`, `%1010`,
`&`/`|`/`^`/`<<`/`>>` operators, `.label`, `name::`, `=`, abasm `equ NAME,v`, `defs n,0`, no-byte
directives such as ENT/WRITE/RUN) into cowasm-z80 input; `toolchain.compile({target: 'z80-asm', code,
syntax: 'cpc'})` assembles it alone to a flat image. `scripts/measure-cpc-asm-syntax.mjs <corpus>` measures
the private asmz80-corpus `cpc/`:

| | assembled unchanged | byte-identical to the reference |
|---|---|---|
| before | 0/355 | 0/120 |
| after | 101/355 | 92/120 |

None of the 101 assembles to different bytes. The rest need assembler features (include/read, macros,
repeat, IXH/IXL, `out (c),0`, backwards ORG). No UI uses the `z80-asm` route yet: the Code/ASM tab
still sends Z80 to the hosted sdasz80.

## Re-vendored 2026-12-11 (6128 RAM map landed)

chips bw-web e20f977, open-cpc-firmware 43cffa1, crispbasic a427a51, Pascual's fork b77c22c.

- CrispBASIC CPC's doorbell is &AE90 (manifest `host_block`), HIMEM &AB7F.
- The firmware's own file doorbell at &B580 (`file_block`, from `src/cassette.s` FH_BLK) is served for
  both open CPC profiles with ops 1-5 (LOAD, SAVE, CAT, READ/WRITE at an offset, result and size fields;
  status 1 for a missing file), matching the firmware's `test/hostfiles.mjs`
  (`serveFileBlock` in retro-chips.js). Compact CPC's SAVE/LOAD/CAT now reach the browser's file store
  (shared with CrispBASIC CPC).
- `cpc-ext.rom` (maths pack, screen pack, key expansions) is upper ROM 7 in both open CPC loaders.
- Compact's MEMORY guard refuses POKEs into its workspace ("Memory full in 10" for `POKE &9000`);
  programs that POKE high memory need `MEMORY` first, as the JOY(0) test now does.
- Browser (production build, 2026-12-11): CrispBASIC CPC ESC breaks and `PRINT 6*7` answers 42; Compact
  CPC SAVE "TRIP" / NEW / LOAD / LIST round trip through the browser store, `LOAD "NOPE"` gives
  "File not found"; C64 joystick as before; RUN/STOP+RESTORE now warm-starts on Pascual's KERNAL
  b77c22c (screen cleared, border back to light blue); bugzap p50 16.7 ms, no long tasks.

## Merged with main (2026-12-11, after #2609)

- Conflicts resolved hunk by hunk (gui.jsx imports, PositionedWidget `grid` + `face`, the serial input's
  Escape → interrupt with the face styling, retro-chips' i18n errors with the emulated-time clock, the
  importer's circuit-host fields with the in-app screen face, cpm8080 routing, the Acorn BBC runner inside
  main's try/fail/ownsRun structure, labels).
- Additive auto-merges that needed fixing: the test harness imported `isRetroProfile` twice (main's
  placement kept); main's `code-native-profile-handoff` and `machine-library-launch` harnesses now include
  the face-closing methods and map the Acorn runner import; `scripts/lib/crispbasic-editor-harness.mjs`
  follows the output boundary (`!basicOnScreen`); the faces' titles moved into en/de tables for main's
  i18n ratchet.
- open-cpc-firmware re-vendored at 60f8923 (#13, maths rounding, fast GRA LINE).
