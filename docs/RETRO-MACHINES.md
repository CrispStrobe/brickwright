# Simulated CPC 6128 and C64 with open ROMs: state and next tasks

## Related strict permissive breadboard lane — 17 December 2026

The [retro breadboard roadmap](BREADBOARD-ROADMAP.md#retrocomputer-and-console-breadboards)
adds RB-LIC-01–06, RB-APP-01–05 and the RB-MACH tasks for genuine editable
chip/nets, first Spectrum, CPC and C64. This is a separate profile with a
strict permissive-only closure covering tools, code and assets. Existing
CPC/C64 replacement ROMs, the chips fork and the Spectrum assembler are
starting points; requalify their exact components before admitting them.
RB-LIC-03 handles SID/palette provenance and C64 firmware; RB-LIC-04 covers
OpenSE exclusion and replacement of SDCC tools in the strict firmware build.
Retain existing functional emulation checkpoints and other profile policies.

## Related NES and Amiga lane — 14 December 2026

See [NES/Amiga native compilation and emulation](NES-AMIGA-ROADMAP.md) for the new open NROM and A500 OCS machine, clean firmware, compiler/runtime, debugger and Controller tasks. Preserve this CPC/C64 checkpoint and all its media provenance rules. New core suppliers are candidates only (TetaNES, vAmiga Core/Moira); no GPL frontend or proprietary firmware/media in the normal payload. Original assembly and C fixtures, actual machine traces, exact pins and independent desktop/browser/hardware qualification precede the new Code/Controller profiles.

Checkpoint of 11 December 2026. This file is the handoff for the retro-machine lane. A new
agent should be able to continue from this file alone. It covers Brickwright and the
CrispStrobe repositories that feed it.

## 1. What exists

Brickwright simulates an **Amstrad CPC 6128** and a **Commodore 64** in the browser, on the
Wasm build of our chips fork. Both machines run **open ROMs**, so nothing proprietary ships.
The original Amstrad and Commodore ROMs can only be supplied by the user at runtime, and are
opt-in.

| Piece | Repository (visibility) | State at this checkpoint |
|---|---|---|
| Emulator core `bw-chips` (CPC, C64 Wasm) | [CrispStrobe/chips](https://github.com/CrispStrobe/chips) (public, zlib), default branch `bw-web` | main `e20f977`+README. Z80/6502 SingleStepTests, ZEXALL, z80test and Dormann all pass; C64 VICE testprogs 602/678; CPC Arnold sub-tests 330/335; Lorenz 261/263. README lists every local patch. |
| CPC lower ROM and slot-7 extension ROM | [CrispStrobe/open-cpc-firmware](https://github.com/CrispStrobe/open-cpc-firmware) (public, BSD-3, clean-room) | main after #13. **100% of testable entries** (257/257, 4 not testable) against the real 6128 ROM in `test/conformance`. Memory map as on a real 6128 (HIMEM &AB7F, high kernel jumpblock &B900). Extension ROM in slot 7 holds the maths pack, screen pack and key expansions. File I/O goes through the host request block at &B580. Tests 73/73. |
| C64 BASIC, KERNAL and 1541 drive ROM | [CrispStrobe/Pascuals-BASIC](https://github.com/CrispStrobe/Pascuals-BASIC) (public, MIT, clean-room fork) and [CrispStrobe/Pascual_DOS-1541](https://github.com/CrispStrobe/Pascual_DOS-1541) | main after #6: conformance 84/84 on the widened harness, `run_all.sh` 317 OK, `test_bw_fixes` 45/45. Upstream issues #1, #2, #4 and #5 are fixed in our fork. Draft #7 adds more entry points (see T-P1). |
| CrispBASIC CPC (BBC BASIC for the CPC, ROM slots 0+1) | [CrispStrobe/crispbasic](https://github.com/CrispStrobe/crispbasic) `rom/cpc` (public) | BBC MOS layer, BBC graphics coordinates, ESC tap fix, KL ROM WALK. `rom/cpc` tests 26/26. Host request block at &AE90. |
| CrispBASIC Compact (portable C89 BASIC) | crispbasic `compact/` | CPC (`cpc-fw`: three ROMs in slots 0–2, on the open firmware) and C64 (llvm-mos by default, cc65 as fallback). Locomotive file keywords; MEMORY with write guard. Suites: host 47/47, run-z80 162/162, fw-keywords 104/104, C64 29/29 + 45/45. |
| Brickwright integration | this repository | **In flight**: PR #2647 contains #2641 (Controller screen faces) and #2638 (machines under devices) and is being brought up to date with main (see T-B1). Today's main still has the older ROMs and no faces. |
| Private corpora and test data | CrispStrobe/{locomotive-basic,c64-basic,asm6502,asmz80,bbcbasic}-corpus, cpu-test-corpus, retro-hw-test-corpus (all private) | Real programs and third-party test suites. Never copy their content into a public repository. |

How it fits together:

- **Profiles and placement:** `overlay/scratch-gui/src/lib/retro-chips.js` holds `RETRO_PROFILES`, the ROM loaders, the typing helpers and the host request-block servers. Profiles are bound to the `cpc6128` and `c64` devices in `src/lib/bw-matrix/capabilities.js`, never `inApp`.
- **Vendoring:** `scripts/vendor-retro-machines.mjs` (in #2647) re-vendors chips, the firmware, CrispBASIC, Compact and Pascual's ROMs into `static/{chips,cpc-open,c64-open}`. It records commits, sha256 and licences in the manifests, and `test/retro-chips.test.mjs` checks them.

## 2. Rules that apply to every task

- **Worktrees:** work in your own git worktree, or a fresh clone in a scratch directory. Never edit another session's checkout.
- **Brickwright dependencies:** run `node scripts/worktree-deps.mjs link` and never `npm install`. Use one shared Chromium (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`) and never download browsers. Keep `overlay/` and `packages/` twins identical.
- **Machine load:** run heavy commands with `nice -n 19` and at most two heavy jobs at once. Keep at least 15 GB of disk free, and delete clones when done.
- **Tooling:** use `python` (miniconda 3.11) for scripts. CrispBASIC CPC's ROM build needs Python 3.12 or newer (`/opt/homebrew/bin/python3.12`).
- **Clean room:** the public ROM repositories (open-cpc-firmware, Pascuals-BASIC, Pascual_DOS-1541) are clean-room. Implement from published documentation and black-box behaviour only. Never copy or paraphrase Amstrad or Commodore ROM disassembly.
- **Real ROMs:** used only from `~/.cache/real-roms`, outside any repository, and never committed.
- **Repository scope:** no issues, PRs or comments outside CrispStrobe, and nothing upstream.
- **Merging:** merge after local verification with `gh pr merge --admin`. Do not wait on GitHub CI for the small repositories. In Brickwright, PR CI is on demand ([CI-ON-DEMAND](CI-ON-DEMAND.md)).
- **Commits:** end commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, and PR bodies with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

### Test environment

Most suites need these variables:

| Variable | Value |
|---|---|
| `BW_CHIPS` | `dist/web` of a chips `bw-web` checkout (contains `bw-chips.mjs`) |
| `CPC_FIRMWARE` | `build/cpc-firmware.rom` of open-cpc-firmware; `cpc-ext.rom` sits next to it, or set `CPC_EXT` |
| `CPC_FONT` | `font/charset.bin` of open-cpc-firmware |
| `C64_ROMS` | a directory with `basic.bin`, `kernal.bin` and `chargen.bin` from Pascuals-BASIC `bin/` (named `*_c64.bin` there) |
| `CHARGEN` | the character ROM file itself, for Pascual's `test_bw_fixes.mjs` |

| Repository | Verify with |
|---|---|
| open-cpc-firmware | `sh build.sh && sh test/build-fixtures.sh && node --test test/*.test.mjs` (73/73) |
| crispbasic | `sh rom/cpc/build.sh && node --test rom/cpc/test/*.test.mjs` (26/26); `npm run test:compact` (47/47); `npm run test:compact-c64` (29/29 + 45/45); `sh compact/tests/run-z80.sh` and `compact/tests/fw-keywords.mjs` on `cpc-fw-asm` (slow: SDCC builds take hours under load) |
| Pascuals-BASIC | `sh build.sh` must reproduce `bin/` byte for byte; `tests/run_all.sh` (needs py65 in a venv; 317 OK); `node tests/test_bw_fixes.mjs` (45/45) |
| chips | `web/build.sh && node web/test.mjs` (18/18) `&& node web/test-rom-slots.mjs`; conformance via `tests/conformance/run.mjs` with `CPU_TEST_CORPUS` |
| Brickwright | `node --test test/retro-chips.test.mjs test/controller-screen-faces.test.mjs` plus the focused suites named in the PR. The browser check is `scripts/verify-controller-screen-faces.mjs` on a production build. |

## 3. Tasks

Each task has an owner field: an empty field means unclaimed. Before you start, claim the task
with a lane file in `lanes/`, as described in LANES.md.

### Brickwright

- **T-B1: land the retro-machine stack (#2647, which contains #2641 and #2638).**
  Current state:
  - #2647 targets `main`, and `feat/retro-followups` already contains one merge of main
    (`79c5e0d`). On that tree the focused suites (276 files) fail only the 2 tests that also
    fail on main (`arcade-export-refusal-report`, `makecode-arcade-do-while-source-warning`).
  - Main then moved again (#2637), so a second merge of `origin/main` is being resolved, in:
    - `gui.jsx`, `controller-panel-view.jsx`, `pseudocode-importer.jsx`
    - `controller-machine-faces.js`, `scripts/verify-code-cpcbasic.mjs`
    - `test/cardiac-integration-routing.test.mjs`

  Keep both sides: main's circuit-host, CP/M and i18n error paths, and our screen faces and the
  Acorn BBC BASIC (Z80) runner, which the 6502 path does not use.

  **Done when:**
  - #2647 is merged to main;
  - #2641 and #2638 show as merged (their commits are contained);
  - the focused suites fail only what main fails;
  - a production-build browser check passes, which has not run since the first merge: CPC
    ESC break, a Compact CPC SAVE/LOAD round trip, the C64 joystick and RESTORE, and bugzap.

- **T-B2: reduce #2639 (BASIC example sweep), then rebase it onto main after T-B1.**
  - **Drop** what #2647 already covers: its Z80 text host (`bbc-z80-text-host.js`), its
    importer changes for the `bbc` path and the "Keys for the program" field.
  - **Keep:**
    - the SDL pop-up window (`sdlWindowMount`, the COOP header in `vercel.json`, the viewer
      start hint);
    - the BBC-dialect guard for MS, CBM and Locomotive profiles (`basic-dialect-check.js`);
    - the compiler refusal messages (`explainCompileRefusal`);
    - the sweep scripts and doc.
  - **Re-check** its CrispBASIC CPC change (numbering unnumbered listings, 10 frames after each
    typed line) against the new 6128 RAM map.

  **Done when** the reduced PR is merged, and the matrix row for BBC BASIC (Z80) is re-measured
  with the Acorn runner.

- **T-B3: re-vendor after ROM changes.** Run `node scripts/vendor-retro-machines.mjs` whenever
  chips `bw-web`, open-cpc-firmware, crispbasic or Pascuals-BASIC main move.
  **Done when** the manifests name the new commits and the retro-chips tests pass.

- **T-B4: Cowgol Z80 assembler in the ASM tab.** CPC hex syntax works in the assembler; on the
  `cpc/` part of the asmz80 corpus, 101 of 355 sources now assemble unchanged. Still missing:
  - wiring the ASM tab to that route, which today still sends Z80 to `sdasz80`;
  - `include`, macros, `repeat`, and the IXH/IXL registers.

  **Done when:**
  - the ASM tab assembles CPC sources through this route;
  - the corpus count is re-measured and reported;
  - there are no byte mismatches against the reference assembler.

- **T-B5: VDU preview gaps.** Still missing:
  - the remaining fill types, arcs and ellipses;
  - VDU 5 and VDU 23 patterns;
  - full resolution in MODE 0 and 3, which currently draw at half.

  **Done when** each case has a unit test against the BBC behaviour, and the electron-starter
  examples render without known gaps.

- **T-B6: machine faces checked on real runs.** The ZX Spectrum and PC faces were only checked
  with synthetic frames. **Done when** a real Spectrum program and a DOS program run in their
  faces in the browser check.

- **T-B7: BBC BASIC (Z80) language limits.** gomoku, intro, keyboard and turtle from
  crispbasic's `examples/electron-starter` still stop on interpreter limits. **Done when** each
  one runs, or its limit is documented in the profile hint.

- **T-B8: KIM-1 app acceptance CI.** `ubuntu-latest` is now Ubuntu 26.04, which has no `cc65`
  apt package. **Done when** the job pins `ubuntu-24.04` or builds cc65, and is green.

- **T-B9: public examples from the corpora.** Permissively licensed candidates:
  - **C64 assembly:**
    - petriw/Commodore64Programming (MIT; raster lines, sprites, interrupt music);
    - c64lib copper64 examples e01/e04/e05/e06 (MIT);
    - compyx fixed-x-plotter (Unlicense).
  - **C64 BASIC:**
    - 8bb `8bb_10_lines.bas` and `8bb_ai_game.bas` (MIT);
    - steini1977 znake (Unlicense);
    - jyoberle `c64asm.bas` (MIT, an assembler written in BASIC).
  - **CPC:**
    - ssg/mazecpc (MIT);
    - abasm cpcrslib example1/4/5 (MIT);
    - kapi21 sintaxia and aventura (MIT).

  **Done when** each chosen example is in `examples/` with licence and provenance in
  THIRD-PARTY-NOTICES, and runs in its face.

- **T-B10: corpus runs on the shipped stack.** **Done when** the c64-basic, locomotive and
  asm6502/asmz80 corpus runners have been re-run against the vendored stack, with before/after
  numbers. The last sample results were:

  | Run | Result |
  |---|---|
  | C64 BASIC | 136/157 typed, 92 ran without error |
  | Compact CPC | 18/47 without error, 17 stopped on missing files |
  | CPC asm | 110 ran |

### Open draft PRs at this checkpoint

Each draft is unverified on its final head. Finish its verification, then merge it.

| PR | Content | Definition of done |
|---|---|---|
| chips #6 | CPC 8255 modes 1 and 2, port C input levels, UM6845R VSYNC | as in T-H1 |
| chips #7 | C64 TOD alarm edge and prescaler wrap, VIC-II phi1 bus on open I/O | as in T-H1 |
| bw-board #868 | 80386 SingleStepTests 166 → 19 failures | `test/i80386-*` failures equal master's, incl. `i80386-adapter` and `i80386-debug-memory-read` with node_modules present |
| Musashi #3 | DIVU zero-divide vector classified; opt-in address errors (about 92% match) | smoke 7/7, 68000 suite without new failures, flag off by default |
| Pascuals-BASIC #7 | more entry points, I/O ERROR #n, RND seed | T-P1 |

### open-cpc-firmware

- **T-F1: maths to fully correct rounding.** sin, cos, exp and log are 86–96% correctly rounded
  (max about 1.3 units in the last place). POWER reaches 4.5 units, because it computes
  exp(y·ln x) without a double-length product. **Done when** every maths function rounds
  correctly in the random test (80 arguments each), or the remaining error is bounded below
  1 unit and documented, with conformance still at 100%.
- **T-F2: ROM space.** 1467 bytes are free in the lower ROM and 11981 in the extension ROM.
  **Done when** new features go to the extension ROM by default; this file and the README
  record the budget.

### crispbasic

- **T-C1: Compact Locomotive gaps,** in order of corpus frequency:
  - RSX `|commands` (the firmware supports KL FIND COMMAND now; Compact needs the `|` syntax);
  - variables named like keywords (`chain1`);
  - `XOR`;
  - `PEN 1,0`;
  - `WINDOW SWAP`;
  - `ON BREAK GOSUB`;
  - `n!` alongside `n` under `DEFINT`;
  - `LIST` ranges.

  **Done when** each has a test in `compact/tests`, and the CPC corpus sample (47 programs) is
  re-run with a higher no-error count than 18.
- **T-C2: Ready after Break.** Compact prints no `Ready` right after `Break in N`. **Done when**
  it does on every target, and the expected outputs are updated.
- **T-C3: CPC `SOUND` pitch.** chips plays `SOUND 1,284` at 220 Hz (16·TP at 1 MHz). The
  formula 125000/period gives 440 Hz. **Done when** a measurement from a real CPC or a primary
  source settles it, and firmware, CrispBASIC CPC and Compact agree.
- **T-C4: BBC qualification.** The bbcbasic corpus qualification gives 57/86 exact matches on
  CrispBASIC CPC. **Done when** it is re-run and the top differences are fixed or recorded.

### Pascuals-BASIC (our fork)

- **T-P1: finish draft #7** (more BASIC and KERNAL entry points, "I/O ERROR #n", the RND seed).
  **Done when:**
  - `build.sh` reproduces `bin/`;
  - `run_all.sh` gives 317 OK with no FALLO, including the `test_cinta` tape timing (if that
    fails, undo the `ts_blk` helper);
  - `test_bw_fixes` passes 45/45;
  - `node tests/conformance/run.mjs --report` passes every scored entry, and the regenerated
    `docs/CONFORMANCE.md` is committed;
  - VICE with a real drive passes `LOAD"X",8,1` + `RUN`, `SAVE`, and the `SYS57812` idiom;
  - the PR is merged.
- **T-P2: remaining addresses.** LOG $B9EA, EXP $BFED, SQR $BF71, NEGOP $BFB4, SNGFLT $B3A2 and
  the tape internals each cost 3–8 bytes; about 10 bytes are free in BASIC and 31 in the
  KERNAL. **Done when** they pass in the harness, after compacting the error-string pointer
  tables, without touching serial bus timing.

### chips

- **T-H1: remaining hardware gaps**, from private retro-hw-test-corpus `reports/`:
  - CIA serial-port per-cycle sweeps (`cia-sdr-icr`), TOD alarm edge cases;
  - `irqdma` timing;
  - VIC-II `phi1timing` and sprite gap/x/y;
  - SID combined waveforms;
  - CPC 8255 modes 1 and 2, VSYNC read-back.

  **Done when** each fixed item passes its test without regressions across the full sets, is
  listed in `web/build.sh` `local_patches`, `web/NOTICE` and the README tables, and the CPC/C64
  stacks above still pass.
- **T-H2: other CPU cores.**
  - bw-board 80386 has 166 SingleStepTests failures (ENTER/PUSHA faults, AAM 0).
  - Musashi has 1 DIVU failure; address errors are optional, behind a flag.

  **Done when** they pass, or are listed as accepted deviations in the PRs.

## 4. Decisions already made (do not reopen)

- **CPC RAM map** mirrors a real 6128. The extension ROM sits in slot 7 and holds the maths
  pack, so hardware scrolling fits in the lower ROM.
- **Compact `MEMORY`** below the program area is accepted. Writes into Compact's own area
  (POKE, CALL, binary LOAD) give "Memory full".
- **In Brickwright**, CPC and C64 profiles belong to their simulated devices, never under the
  Scratch stage. Each machine draws in a Controller face.
- **Compact C64** builds with llvm-mos; cc65 is the fallback. **Compact Z80** stays on SDCC 4.5.
- **The chips fork's** default branch is `bw-web`; `master` mirrors upstream.
