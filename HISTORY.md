# Brickwright Lite history

Finished and rejected work, newest date first, with PR and commit links. A task
moves here from [PLAN.md](PLAN.md) in the same commit that deletes it there; lane
detail stays in `notes/`. Detailed commit, CI and ownership evidence remains in Git
and `LANES.md`.

## 2026-12-19

- BW-PAS-01 (preserve published routes and saved Pascal programs) verified done: `test/code-source-document.test.mjs` covers old project → edit → save → reopen on the historical ACK route with CRLF and non-ASCII comments, independent drafts across engine and machine switches, and an unknown engine; with `test/ack-external-em-code.test.mjs` 55/55 pass on main `8156a1ded5`. Supplier package #2281 merged 2026-12-06; #2284 closed ([notes](notes/pascal.md)).
- Handoff T1 (land bw-board pin #2665) superseded: #2665 closed unmerged, main's cw-board pin has since moved past it, and its remaining condition (main Build green including `browser (light2)`, deploy succeeded) is the Code-matrix lane's main-Build task. T10's branch `ci/heavy-timeout-40` and worktree are gone ([notes](notes/ci-deploy.md)).
- Main-red repairs folded into [#2887](https://github.com/CrispStrobe/crispwright/pull/2887) ([8156a1ded5](https://github.com/CrispStrobe/crispwright/commit/8156a1ded5)): #2876 (devices re-pin, reader coverage, Z80/N2f fixtures, schematic baselines), #2878 (unit fixes, scoped browser gates, picker gates), #2885 and an `APPSTORE_APP_ID` fallback; CrispBASIC and `debugger-focused` green on its head.

- PLAN.md audit of the "(verify whether done)" items; evidence per item is in the linked notes. Found already done on main: extension conformance (`test/example-vm-execution.test.mjs` runs in the unit shards, fails rather than skips when its inputs are missing, and `KNOWN_MISSING_OPCODES` is empty, so the eight emitted-but-missing opcodes are defined; `test/no-dead-overlay-modules.test.mjs` refuses any exclusion without an owning section) ([notes](notes/milestone-0-correctness.md)); bw-board `ne2000.js` reaches Lite through the cw-board package pin `41f70fff` (`src/ne2000.js`), used by `i8086-dos-bench.js` ([notes](notes/hardware-debugger.md)).
- Milestone 2 acceptance, partly: checkpoint observables (circuit, runtime, `hardware-state`), a manual fallback on every checkpoint, and lesson-to-shipped-example validation pass in `test/lessons.test.mjs` (9/9) and `test/guided-lesson-catalog.test.mjs` (8/8) on main `cd11d893e` ([notes](notes/academy.md)).

## 2026-12-17

- Brickwright adopted sb3-creator with [#308](https://github.com/CrispStrobe/sb3-creator/pull/308)
  ([84d510e20](https://github.com/CrispStrobe/brickwright/commit/84d510e20e)): all 110 former
  speaker-as-buzzer seats are regenerated as a speaker behind a series resistor, the census
  entries are retired, and the bw-circuit-ui pin includes the device-aware seat fix
  ([bw-circuit-ui #241](https://github.com/CrispStrobe/bw-circuit-ui/pull/241)).

## 2026-12-16

- [#2781](https://github.com/CrispStrobe/brickwright/pull/2781)
  ([a8df9387c](https://github.com/CrispStrobe/brickwright/commit/a8df9387c4d3e7c217d1bb688c9a70b5e513a606))
  merged the wired 386DX SRAM, POST and COM1 lessons in Machines with a
  Controller terminal. [Hosted acceptance](https://github.com/CrispStrobe/brickwright/actions/runs/49236786253)
  covers the edited-wire failure and return to POST.
- The related merge sequence completed with [#2806](https://github.com/CrispStrobe/brickwright/pull/2806)
  ([3205239a2](https://github.com/CrispStrobe/brickwright/commit/3205239a29d03c2cbdd43e1ea56f48eb5427ccf1)),
  [#2805](https://github.com/CrispStrobe/brickwright/pull/2805)
  ([6b9f0d854](https://github.com/CrispStrobe/brickwright/commit/6b9f0d85414e28ca4f5ca978526b8df3c86fa163))
  and [sb3-creator #308](https://github.com/CrispStrobe/sb3-creator/pull/308)
  ([03acb7ea3](https://github.com/CrispStrobe/sb3-creator/commit/03acb7ea3bdedc844c02b732d3c814f85875abdb)).

## 2026-12-15

- The 386 debugger pump uses the 8086's cooperative wall-time budget (8 ms, 1 ms quanta), pinned by `test/i80386-debugger-user-paths.test.mjs` ([f76cbc71b](https://github.com/CrispStrobe/crispwright/commit/f76cbc71bbf14e3987897bd517de52a7a85bd059)).
- Reusable emulators EMBED-10: FreeDOS functional parity across the x86 runtime candidates is recorded (docs/REUSABLE-EMULATORS.md).

- [#2784](https://github.com/CrispStrobe/brickwright/pull/2784) ([87cf51cbc](https://github.com/CrispStrobe/brickwright/commit/87cf51cbc)) and [#2747](https://github.com/CrispStrobe/brickwright/pull/2747) ([2faa35228](https://github.com/CrispStrobe/brickwright/commit/2faa35228)) merged.
- bw-circuit-ui [#241](https://github.com/CrispStrobe/bw-circuit-ui/pull/241) (fa996cfb): seats by device (keep-seats fix).
- sb3-creator [#306](https://github.com/CrispStrobe/sb3-creator/pull/306) (6978b0d0) turned sb3-creator main green again; sb3-creator [#307](https://github.com/CrispStrobe/sb3-creator/pull/307) (3cb21642) moved its siblings to bw-board 0d5c4eb6 and bw-circuit-ui e6154446, and the four lab measurements pass.
- bw-board [#887](https://github.com/CrispStrobe/bw-board/pull/887) (1134d45e): setTone through series resistors gives the correct pitch.
- The Mega Stop matrix cases and the AVR wired-button lessons pass ([da1d6e9a9](https://github.com/CrispStrobe/brickwright/commit/da1d6e9a9), [c20e5113e](https://github.com/CrispStrobe/brickwright/commit/c20e5113e)).
- Full sharded Code example matrix ran on two Colab CPU VMs: 6,158 cases, 5,321 pass, 500 unavailable, 337 fail in 27 rows (docs/CODE-ROUTE-REGRESSION-PLAN.md).
- Host tools installed on the Mac: i686-elf-binutils and the ~/.cargo/bin/cargo symlink.

## 2026-12-14

- [#2759](https://github.com/CrispStrobe/brickwright/pull/2759) merged the native app contracts
  and authored Arcade Linux builds, with the CrispLib breadboard fixtures, external-ROM and matrix
  references and the Electron CPC census.
- Experimental Linux package command delivers a relocatable x86-64 ELF archive for the admitted Arcade TypeScript subset, with source/runtime hashes and declared SDL2 dependencies, executed without the build tree.
- Experimental NA-10 CLI provider (`brickwright app build`) builds admitted JavaScript/Arcade snapshots with shared receipts, statement maps, progress and cancellation; NA-00/01 snapshot/receipt contract implemented.
- Saved Arcade Code documents (with editor preferences) and Arcade documents read directly from a current `.sb3` build to relocated ELFs; `brickwright app desktop` generates a Linux desktop entry.
- Production editor meets its unchanged startup budget; Electron lesson rendering and offline project replay pass the supplementary browser check; stale simulation/audit/matrix fixtures on [#2759](https://github.com/CrispStrobe/brickwright/pull/2759) repaired.
- Wired 386DX supplier lessons execute the owned reset ROM, exercise four SRAM lanes and POST, and echo serial input through a wired COM1 UART; hosted acceptance passed on the Brickwright candidate.

## 2026-12-13

- Rebuilt CrispLib firmware now loads back onto the authored circuit: export, save/reopen, validated load with specific diagnostics, all 16 export profiles, L293D/HD44780/TCS34725 edit-rebuild-load in offline Chromium, and second-rebuild replay.
- Native AVR and STC89 firmware adopted in Circuit Examples: ACK EM BASIC/Pascal L293D on Uno and classic Nano, five SPI/I²C fixtures (MAX7219, MCP3008, BH1750, AS5600, SSD1306), STC89 GPIO/L293D in all five consumers, and native CrispLogo on STC89 (CrispLib 40518af).
- Refreshed Circuit package with current export inputs and the STM32 LCD2004 face; offline Uno and STM32F030 exports rebuilt and replayed on the pinned simulator (bw-board 1732efc66d, bw-circuit-ui 723da73243, CrispBASIC CLI 13dd4f8c, Circuit UI cc1ff08).
- Local hosted-gallery prerequisites done: ESP32-S3 flash and S040 display/touch replays on LabWired 71be0f25, CI step census refreshed for three new workflows, and wait census passed by replacing unconditional sleeps (195 overall, 106 in CI scripts).
- All 25 native micro:bit V2 Circuit cards opened and ran in local Chromium, and the editable Circuit gallery and Code library replayed (Brickwright [94f2dc3c](https://github.com/CrispStrobe/brickwright/commit/94f2dc3c), bw-board 8318abe, bw-circuit-ui cc1ff08, CrispBASIC f7c66b1a, LabWired 71be0f25).
- Cowgol integration, CrispLib packed BCD, graphics recovery, guest media verification, PyBadge/micro:bit graphics lessons and machine media preflight merged; older CrispBASIC, compact Logo and compact STC candidates closed ([#2441](https://github.com/CrispStrobe/brickwright/pull/2441), CrispLib [#27](https://github.com/CrispStrobe/CrispLib/pull/27), [#2731](https://github.com/CrispStrobe/brickwright/pull/2731), [#2732](https://github.com/CrispStrobe/brickwright/pull/2732), [#2733](https://github.com/CrispStrobe/brickwright/pull/2733), [#2734](https://github.com/CrispStrobe/brickwright/pull/2734); closed [#2320](https://github.com/CrispStrobe/brickwright/pull/2320), [#2436](https://github.com/CrispStrobe/brickwright/pull/2436), [#2284](https://github.com/CrispStrobe/brickwright/pull/2284)).
- Owner accepted LGPL licensing for pygame, resolving the game-export license-policy question
- Code-tab actions now export the saved project as a "Playable web game" or "Python + pygame game" (consumer wiring only)

## 2026-12-12

- EGallery-04 and the CPC 6128 Electron ports landed: [#2668](https://github.com/CrispStrobe/crispwright/pull/2668) (head green, 23 checks passed) reached main through [#2687](https://github.com/CrispStrobe/crispwright/pull/2687) ([913a5bd68](https://github.com/CrispStrobe/crispwright/commit/913a5bd682240446f2384cf703eddaebec406dfe)); the CPC screen check was restored in [#2699](https://github.com/CrispStrobe/crispwright/pull/2699).
- [#2641](https://github.com/CrispStrobe/brickwright/pull/2641) (Controller screen faces for CPC 6128,
  C64 and Code-tab profiles) and [#2638](https://github.com/CrispStrobe/brickwright/pull/2638) (CPC and C64
  BASIC profiles under their simulators) merged; the Python/Skulpt console completion and source navigation
  of [#2636](https://github.com/CrispStrobe/brickwright/pull/2636) reached main through
  [#2687](https://github.com/CrispStrobe/brickwright/pull/2687).

## 2026-12-11

- Code example matrix and wiring gate ([#2637](https://github.com/CrispStrobe/brickwright/pull/2637), merged as [10b14e92c](https://github.com/CrispStrobe/brickwright/commit/10b14e92c)): the declared-terminal wiring gate, the Codex lanes, the functional matrix fixes and the unit-suite repair.
- sb3-creator stack [#300](https://github.com/CrispStrobe/sb3-creator/pull/300) → [#302](https://github.com/CrispStrobe/sb3-creator/pull/302) → [#301](https://github.com/CrispStrobe/sb3-creator/pull/301) merged (f7c50205), removing the stale ESP8266 MCU seats.
- Main-green handoff: [#2609](https://github.com/CrispStrobe/brickwright/pull/2609), [#2664](https://github.com/CrispStrobe/brickwright/pull/2664) and bw-board [#866](https://github.com/CrispStrobe/bw-board/pull/866) landed ([#2609](https://github.com/CrispStrobe/brickwright/pull/2609), [#2664](https://github.com/CrispStrobe/brickwright/pull/2664), bw-board [#866](https://github.com/CrispStrobe/bw-board/pull/866)).
- ASM-11c shares the Electron debugger across the offline interpreter and two optional compiled Wasm targets from one gallery, with rewind/restore reproducing paused CPU and operand edits.
- Compiled BASIC and 6502 debug together on both Wasm targets (F9/F10/F11, array reads, operand edits, rewind across USR); MARSLANDER trace runs in production CI against the pinned loopback service.
- ASM-11e carries language, visits, clock, cassette, book tours and DODGEMS records; Starter progress saves PIANO, TURTLE and fifteen more activity records as project copy or versioned JSON.
- Transfers qualified locally: 152 listing/target combinations in ordinary and debug builds, all 19 Expanded activities in Chromium with offline recovery; offline restore no longer deletes the cache on a missing optional chunk.
- CPC 6128 ports passed locally: 38 standalone actions, both 18-visit tours, layout fixes over 1,678 placements, CLOCK across midnight, seven full tapes across EN/DE CPC, compact Wasm, Z80 and PicoBB, PicoBB terminal in rp2040js, and 109 historical trials.
- CPC 6128 and C64 run in the browser on the chips fork with open ROMs (Open CPC firmware with slot-7 extension ROM, Pascual BASIC/KERNAL), passing every testable conformance entry; CrispBASIC CPC and Compact run on top.

- Both Stage interpreters now offer the editable full-resolution INTRO.
  The restricted worker uses the pinned tour protocol. SDL builds 38
  files in memory and executes CHAIN. The 19 cards have 318 choices.
- The [Electron runner](docs/ELECTRON-ROM-RUNNER.md) boots a local
  OS and BASIC II pair on the pinned NMOS 6502. Its seven data formats
  passed English → German → English UEF checks. The separate
  [MARSLANDER and DODGEMS experiments](docs/ELECTRON-MOTION-6502.md)
  record speed and memory costs against both original and packed BASIC.

- [Electron Starter integration](https://github.com/CrispStrobe/brickwright/pull/2668)
  moved example selection into the shared Code gallery. One card holds the
  available machine and profile variants with EN and DE choices. The full
  resolution sources remain unchanged. The [profile guide](docs/ELECTRON-PROFILES.md)
  lists the execution requirements and export options.
- [Learner transfer](docs/ELECTRON-TRANSFER.md) now reads and writes data
  tapes for PIANO, SKETCH, SOLVER, PATTERNS, TURTLE, KEYBOARD and DODGEMS.
  Local ROM tests exercised all seven formats in both directions and
  both 37-file tours. The [6502 plotting measurements](docs/ELECTRON-WAVE-6502.md)
  are a separate trial.

## 2026-12-10

- **[BBC MOS and five-byte reals](docs/BBC-BASIC-6502.md#double-a-five-byte-real)**
  adds four lessons across the three inline assembler profiles. Watch a
  line of text arrive in RAM, read back a character at the cursor or
  change a real by editing its exponent. The debugger shows the MOS
  entry, text cursor and mode on the two 6502 profiles.

- **[BBC BASIC + Z80 (portable)](docs/BBC-BASIC-6502.md#trace-a-z80-register-exchange)**
  adds four editable exercises to Code. The debugger shows main and
  alternate registers, T-states, indexed instructions and the stack at SP.
  The two numbered programs also run on the machine-based BBCZ80 profile.
  The [qualification record](lanes/2026-12-10-code-basic-z80-asm.md) tracks
  the supplier and offline checks.

- **[BBC BASIC with NMOS 6502 or W65C02](docs/BBC-BASIC-6502.md)** adds twelve shared
  and four CMOS-specific examples, mixed-language completion and live worker
  debugging in Code. The offline project check edits the multiplier and bit
  flag, reloads the editor and opens both projects with the server disconnected. The
  [implementation record](lanes/2026-12-10-code-basic-6502.md) links the
  supplier revision and records the integration hold on #2609.

## 2026-12-09

- **IDE-03 now includes the in-app Python/Skulpt console.** Completion, hover,
  signatures, outline and local definitions reuse the shared source/request
  ownership and editor controls. Python scopes and imported aliases stay
  distinct from unresolved modules, class bodies and dynamic bindings; all
  17 catalogued built-ins execute in the real packaged worker. The combined
  source passed **207/207 Node 22.23.5 checks** and **25/25 Chromium component
  checks**, including the existing JavaScript journeys. Editor test failures
  remain visible when a scenario captures console errors. The
  [lane record](lanes/2026-12-09-code-ide-python.md) records exact scope,
  reproducible commands, test-browser provenance and the unresolved older
  hosted completion failure. [PR #2636](https://github.com/CrispStrobe/brickwright/pull/2636)
  is stacked on #2609 and respects its integration push freeze; main and
  deployment remain pending their shared qualification.

- **The first IDE-03 completion/navigation provider is implemented and locally
  qualified.** The in-app JavaScript console has lazy completion, hover,
  signature help, a keyboard-accessible outline and local definitions, backed
  by the packaged parser and runtime-specific API catalogue. Source, revision,
  profile, cursor and request guards reject stale results and retained actions.
  Node 22 passed **252 focused checks**; Chromium passed **15 component checks**,
  including controlled typing, profile/load races, cached offline operation and
  a 380-pixel German layout. Navigation preserves Problems/debug state;
  completion follows ordinary edit invalidation. The [lane record](lanes/2026-12-09-code-ide-language-services.md)
  records the bounded lexical scope, evidence and hosted qualification in
  integration PR #2609. Other providers remain in the [roadmap](docs/CODE-IDE-ROADMAP.md).

- **The first IDE-02 Problems slice is implemented and locally qualified.**
  Python and pseudocode To blocks failures and CrispBASIC compiler errors now
  have source-bound Problems, CodeMirror lint markers and keyboard navigation.
  Stale results are rejected; generated output stays unlinked without a map.
  Node 22 passed 192 checks and Chromium passed 10 focused checks. The
  [lane record](lanes/2026-12-09-code-ide-problems.md) records limits and the
  pending hosted qualification in integration PR #2609; further providers and
  legacy runtime highlights remain in the [roadmap](docs/CODE-IDE-ROADMAP.md).

- **The shared Code IDE roadmap has eight scoped stages**, with the first
  language-correctness slice implemented: explicit mode selection, common
  Pascal syntax, ACK BASIC colouring and language-specific pseudocode
  indentation. Local qualification passed 36 focused tests and 12 rendered
  Chromium component checks. The [roadmap](docs/CODE-IDE-ROADMAP.md) retains
  the remaining work; the [lane record](lanes/2026-12-09-code-ide-language-correctness.md)
  distinguishes component evidence from integration CI and deployment.

## 2026-12-07

- stc-compiler [#34](https://github.com/CrispStrobe/stc-compiler/pull/34) (line tables for RV32, ARM, Z80/CP/M, cc65) merged and deployed; bw-board [#851](https://github.com/CrispStrobe/bw-board/pull/851)/#852 (Resume from breakpoint on RISC-V, ESP8266, Z80) in the pin since df2b2d7 and [#853](https://github.com/CrispStrobe/brickwright/pull/853) for Eater 6502 (stc-compiler [#34](https://github.com/CrispStrobe/stc-compiler/pull/34), bw-board [#851](https://github.com/CrispStrobe/bw-board/pull/851), [#852](https://github.com/CrispStrobe/brickwright/pull/852), [#853](https://github.com/CrispStrobe/brickwright/pull/853), df2b2d7).

## 2026-12-06

- Shared source debugging (debug info bound to source/image digests, stop identity) covers STC/8051, micro:bit, EM22/EM44, Calliope/micro:bit V2, AVR, RV32, Pico, Skulpt, Z80, Eater 6502, ACK CP/M and DOS, CP/M sieve and ZX Spectrum routes.
- ZX Spectrum Controller keyboard maps host punctuation to Symbol Shift chords, layout-aware letters, arrows, Alt and Esc, with a headless regression typing BASIC through Controller.
- Baseline replay on the installed pin passed 18 palette/terminal checks, 154 headless engine checks and 111 Brickwright board-host, session, guard and ACK worker checks; three STC firmware cases skipped for missing inputs.
- First CrispBASIC Circuit lessons replayed in loopback-only Chromium: Pico debounced button driving GP15, Uno zoetrope bridge directions/coast/brake, and software PWM with 32 measured D9 edges and bridge release.
- First five CrispLib Circuit libraries qualified on the host-driven Uno route: all 25 library/language combinations pass in loopback-only Chromium, including Stop during PWM and I²C, missing pull-ups and the EM instruction limit.
- Second five libraries (DS3231, MCP4725, AT24C02, MAX7219, MCP3008) pass in all five languages via combined I²C and SPI mode 0, adopting the MCP3008 timing fix; 50 browser matrix cells plus 26 cancellation/failure checks (bw-board a334bedb).

## 2026-12-05

- Saved Pascal identities preserved and the standalone CrispLib checksum runs on Stage EM44; fresh-storage SB3 reopen compiled the edited source, Controller showing 10673 then 14736 ([#2318](https://github.com/CrispStrobe/brickwright/pull/2318)).
- Pascal-P5 1.4 rebuilt from source on ACK EM44 and staged as a Stage Code profile: 42 → 48 in assembled Code tab, Stop/dialect-switch cleanup, File-menu reopen, all seven CrispLib CRC vectors offline ([#2325](https://github.com/CrispStrobe/brickwright/pull/2325), [#2332](https://github.com/CrispStrobe/brickwright/pull/2332), CrispLib [#15](https://github.com/CrispStrobe/CrispLib/pull/15), CrispLib [#16](https://github.com/CrispStrobe/CrispLib/pull/16)).
- C89 CrispLib provider SDK imported with separate provider drafts and capability check; a provider-capable package compiled the edited C89 caller after SB3 reopen ([#2322](https://github.com/CrispStrobe/brickwright/pull/2322), CrispLib [#13](https://github.com/CrispStrobe/CrispLib/pull/13), CrispLib [#14](https://github.com/CrispStrobe/CrispLib/pull/14)).
- P5 Controller live output qualified with candidate ACK assets, host release lock separated from the P5 compiler, and package-specific asset directories verified in a real two-build deployment ([#2342](https://github.com/CrispStrobe/brickwright/pull/2342), [#2349](https://github.com/CrispStrobe/brickwright/pull/2349), [#2352](https://github.com/CrispStrobe/brickwright/pull/2352)).
- P5 interpreter qualified on Firefox 153 (opt-in) and assembled Code tab on Linux WebKit 26.5 with origin closed, including checksum edits and SB3 reopen at 14736 ([#2363](https://github.com/CrispStrobe/brickwright/pull/2363), [#2359](https://github.com/CrispStrobe/brickwright/pull/2359)).
- Pascal-P6 pcom/pint rebuilt from pinned sources; byte-identical decks and matching Pascal/C interpreter results on caller, module and array edits ([#2360](https://github.com/CrispStrobe/brickwright/pull/2360)).
- Pascual desktop export CLI and browser-wasm target: relocatable ZIPs rebuild with Clang, eight apps run offline in Chromium 158; offline single-file translator matched native output for six programs ([#2341](https://github.com/CrispStrobe/brickwright/pull/2341), [#2351](https://github.com/CrispStrobe/brickwright/pull/2351), [#2361](https://github.com/CrispStrobe/brickwright/pull/2361)).
- G-Pascal Code integration on the 6502 Breadboard: imported ROM compiles editor text, regression 42 → 54 → `Illegal factor` → 48, SB3 reopen reproduced 54 ([#2323](https://github.com/CrispStrobe/brickwright/pull/2323), bw-board [#838](https://github.com/CrispStrobe/bw-board/pull/838), bw-board [#839](https://github.com/CrispStrobe/bw-board/pull/839)).
- Pascal-M on KIM-1 CP/M-65: local sample, policy-controlled media download, headless guest compile/run of HELLO.PAS, and Corsham/K-1013 guest proof with edited 48 after cold reopen ([#2330](https://github.com/CrispStrobe/brickwright/pull/2330), [#2344](https://github.com/CrispStrobe/brickwright/pull/2344), [#2350](https://github.com/CrispStrobe/brickwright/pull/2350), [#2366](https://github.com/CrispStrobe/brickwright/pull/2366)).

## 2026-12-04

- Standalone CL03 Linux Chromium runtime qualified with 13/13 real-browser scenarios and permanent hosted-archive evidence (pico-logo #5, e4c554af).
- CL04 package-admission slice stages the 21 unchanged supplier files with an independent archive lock, strict local importer and production-byte preservation (docs/LOGO-WASM.md).
- cowgol-wasm Emscripten glue loaded by SHA-256-verified blob URL and listed as ALLOWED in the dead-module test ([f03c7c2dd](https://github.com/CrispStrobe/brickwright/commit/f03c7c2dd), [1a2951797](https://github.com/CrispStrobe/brickwright/commit/1a2951797), [fb9002e65](https://github.com/CrispStrobe/brickwright/commit/fb9002e65))

## 2026-12-03

- pico-logo [#4](https://github.com/CrispStrobe/pico-logo/pull/4) (CL02 serial session) merged at `7d003e4c`; recorded in docs/LOGO-LANGUAGE-PLAN.md.
- Initial pico-logo CL01 Linux x86-64 text CLI and CL00 six-file host package completed in the supplier with MIT/BSD notices and integrity/refusal checks (pico-logo #2, 568ef32a).
- Native serial CL02 session slice locally qualified: fresh globals per run, lifecycle callbacks, run-tagged output, latched Stop and poll/time/output limits (pico-logo #4, 85c19ea8).

## 2026-12-01

- Shared Code IDE first slice: Find/Replace/Go to line, cursor status, revision-bound highlights and capability-gated Pause/Continue/Step/Stop/Inspect, with Code and Debugger observing the same runner ([#1984](https://github.com/CrispStrobe/brickwright/pull/1984)).

## 2026-11-29

- ACK explicit language and DOS/CP/M profile selection in the compiler service ([#1871](https://github.com/CrispStrobe/crispwright/pull/1871), [d90aa6ae3](https://github.com/CrispStrobe/crispwright/commit/d90aa6ae33350f681e12d1d304c4ead99c0b4747)); the DOS handle-lifetime fix for ACK Pascal merged in [cw-board #792](https://github.com/CrispStrobe/cw-board/pull/792) (`87a240db`).
- The first R1/R2/J1 console candidate and the owned JS console watchdog landed with [#1855](https://github.com/CrispStrobe/crispwright/pull/1855) ([8606edf91](https://github.com/CrispStrobe/crispwright/commit/8606edf912b50470658c0e5387f8f8563cb421ed)) and [sb3-creator #250](https://github.com/CrispStrobe/sb3-creator/pull/250); the hosted "owned console Code tab journey" gate passes on main ([run 50442731076](https://github.com/CrispStrobe/crispwright/actions/runs/50442731076)).
- Authored-source/owned-console infrastructure merged for reuse by the Academy and language routes ([#1855](https://github.com/CrispStrobe/brickwright/pull/1855)).
- Full programming curriculum and Academy plan written (docs/ACADEMY-PLAN.md, docs/PYTHON-CURRICULUM.md, docs/CURRICULUM-LICENSING.md); EDU track planned, not implemented.

## 2026-11-28

- LP1a: shared SDCC package metadata drives downloader identities and the known-payload output guard; 46 focused source controls pass (lanes/2026-11-28-lp1-toolchain-inventory.md).
- LP1b: all nine SDCC members pinned with SHA-256/byte-length verification for download, cache, offline inspection and blob resolution; 49 controls pass and a live-origin probe verified 6,737,737 bytes (64ea6915733cf6d6563dfe9424c8cc71b4731e06).

## 2026-11-27

- Recorded the Code runtime and game export plan and the initial evaluation report: Node/Chromium Skulpt/MicroPython/Pyodide probes, a pwasm host probe, eight reader semantic witnesses and a Linux pygame bundle with matching state/frame hashes
- First G0/J3/G1 game export slices landed upstream: source-aware game model with capability report, editable bwgame-v1 JS export and Python+pygame export via `bw export-game`; 17 frame-identical and 18 trace-identical games (sb3-creator [#249](https://github.com/CrispStrobe/sb3-creator/pull/249))

## 2026-11-10

- CUI S040 Stop/restart fix (`9d7a9a26`) adopted on main ([a1a02c8d2](https://github.com/CrispStrobe/crispwright/commit/a1a02c8d2a)) via [#1691](https://github.com/CrispStrobe/crispwright/pull/1691) ([e2cedcac8](https://github.com/CrispStrobe/crispwright/commit/e2cedcac830097b7d8d629b4148a593a9aaa2bab)), superseding PR1622 and #1659.

## 2026-11-05

- Circuit/editor integration merged as [`81d8f492`](https://github.com/CrispStrobe/brickwright/commit/81d8f492) with circuit handoff PR1542; fast Build 40869114327 passed, full Build 40869128682 failed, later main Build41735633603 at [`f17192e8`](https://github.com/CrispStrobe/brickwright/commit/f17192e8) passed the named gates ([#1536](https://github.com/CrispStrobe/brickwright/pull/1536), [#1542](https://github.com/CrispStrobe/brickwright/pull/1542))

## 2026-11-03

- FPGA flag-on browser acceptance: main [Build 41735633603](https://github.com/CrispStrobe/crispwright/actions/runs/41735633603) at `f17192e8` (contains PR1536) passed every job, including `fpga surface (flag-on)`, `deploy` and `verify-gui`.

## 2026-10-29

- Circuit/editor integration [#1536](https://github.com/CrispStrobe/crispwright/pull/1536) merged ([81d8f4929](https://github.com/CrispStrobe/crispwright/commit/81d8f4929a17e1d0c645c07b99eda0dd818d9642)).
- Reference-qualified study v2 accepted (run 40681635060: 31/31 designs, 4,260 values, 15 captures, one named refusal, adoption [#1478](https://github.com/CrispStrobe/brickwright/pull/1478)); four disagreements classified noncomparable ([#1495](https://github.com/CrispStrobe/brickwright/pull/1495)); scope rearm fix CUI PR128 merged with failing control PR129
- CUI PR131 landed as `4b65f154`; PR1538 closed unmerged with its ancestry preserved in PR1536; claim PR1558 registered at [`f5acf3b3`](https://github.com/CrispStrobe/brickwright/commit/f5acf3b3) and its CI policy repair published at [`0f5dca52`](https://github.com/CrispStrobe/brickwright/commit/0f5dca52) ([#1538](https://github.com/CrispStrobe/brickwright/pull/1538), [#1558](https://github.com/CrispStrobe/brickwright/pull/1558), [#1536](https://github.com/CrispStrobe/brickwright/pull/1536))

## 2026-10-25

- Five-item imported-circuit/model-accuracy sequence reached its consumer endpoint, merged as [`b26ae0ae`](https://github.com/CrispStrobe/brickwright/commit/b26ae0ae): baseline run 40172711900 at Board `761153ff`/CUI `91d8434a` passed 312/312, private 307-structure imported cohort compared (67 pass, 8 partial, 4 disagree, 228 not-run) ([#1413](https://github.com/CrispStrobe/brickwright/pull/1413))
- Importer/PMOS bulk/NMOS conservation/work preflight repairs landed in CUI PR120 `408c179a` and Lite adopted them at [`7f9edea2`](https://github.com/CrispStrobe/brickwright/commit/7f9edea2) ([#1397](https://github.com/CrispStrobe/brickwright/pull/1397))
- LM741 false-zero supply current replaced by named refusal (Board PR704, descendant `83686751`) and opt-in ideal ADC view landed in CUI PR122 `1bc233c9`; joint adoption Build40264899201 passed all enabled checks ([#1413](https://github.com/CrispStrobe/brickwright/pull/1413))

## 2026-10-24

- 2026-10-15 circuit/instrument campaign closed: upstream LM741 CLI qualification, PR965 adoption of CUI `1db1bb9e` landed as [`5cb83052`](https://github.com/CrispStrobe/brickwright/commit/5cb83052), existing v0.1.26 TestFlight delivery verified by read-only audit run 40048235422 ([#965](https://github.com/CrispStrobe/brickwright/pull/965), [#1011](https://github.com/CrispStrobe/brickwright/pull/1011))
- Fixed installed-consumer regression run 40057471489 passed 312/312 cases (264 ngspice, 48 analytic) and 87,488 independent checks; causal triage found no numerical defect to patch (no PR given)
- Bounded scope-display disclosure landed in CUI PR117 (71/71 browser scenarios) and Lite adopted `420f3e15`; campaign run 40077158320 312/312 with all 240 waveform CSVs byte-identical, built GUI HOLD/wrap/warning checks passed ([#1334](https://github.com/CrispStrobe/brickwright/pull/1334))

## 2026-10-21

- Robot Lab virtual transports built for EV3, NXT, ev3dev, Powered Up/BOOST and SPIKE 2.x bridges (not yet wired into the pane)

## 2026-10-19

- Robot Lab RCX VM (R5) running in the lab via `rcx-virtual-hub.js` and a virtual `rcxDownload` target

## 2026-10-17

- Sim Lab physics runs in a worker with bit-identical results, `physics-worker.js`/`physics-client.js` left KNOWN_DEAD

## 2026-09-25

- Circuits Lite items 2-4 done: format-knowledge attribution in `THIRD-PARTY-NOTICES.md`, EDA trademark disclaimer derived by test, LGPL sparse-solver tripwire on lockfiles, sources and bundles
- `avr-peripherals.js` superseded: avr8js adapter owns I2C, EEPROM and SPI (bw-board [#43](https://github.com/CrispStrobe/bw-board/pull/43), e8b927b)

## 2026-09-21

- RCX download hook `lib/rcx-download-hook.js` installed as `runtime.rcxDownload`, removing `rcx-protocol.js`/`rcx-serial.js` from the dead-module list
- NQC tab landed: typed NQC compiled offline via `runtime.nqcCompile` and sent via `runtime.rcxDownload`, with `EDITABLE_ONE_WAY` editor rule

## 2026-09-19

- The three historical-priority tracks closed: consolidated circuit package refresh (bwcx; main's cw-board and cw-circuit-ui pins descend from its `9058d51`/`a1f7dc8`), FPGA unknown-state and RAM canvas ([#196](https://github.com/CrispStrobe/crispwright/pull/196), [b1767ea53](https://github.com/CrispStrobe/crispwright/commit/b1767ea537e8e12ff33a4b3ec56ecd2ab40016d6)), and read-only Tang Nano USB identification (`bw-fpga/usb-identification.js`); each lane file under `lanes/2026-09-19-*` reads DONE.
- Minimal Musashi 68000 serial SBC machine landed upstream and exposed in Lite's machine picker with worker-run echo demo/raw ROMs, UART terminal and browser gate (bw-board [#818](https://github.com/CrispStrobe/bw-board/pull/818), `66ca0fd8a217c2499059b3cc9de525199f8c5f01`; date is the section's reconciliation date, not stated for the item).

## 2026-09-15

- Tang Nano 20K TN0/TN1/TN2/TN2b landed: board part with 3.3 V rule (bw-circuit-ui [#24](https://github.com/CrispStrobe/bw-circuit-ui/pull/24)), `gate-level` semantics (bw-board #6), pin moves ([#112](https://github.com/CrispStrobe/brickwright/pull/112)), flagged HDL surface ([#113](https://github.com/CrispStrobe/brickwright/pull/113)), pin bridge ([#114](https://github.com/CrispStrobe/brickwright/pull/114), [1b49723e9](https://github.com/CrispStrobe/brickwright/commit/1b49723e9))

## 2026-09-12

- bw-board and bw-circuit-ui became npm dependencies pinned to exact Git SHAs, superseding source-fork convergence; sb3-creator is the only vendored tree left.

## 2026-09-08

- Retired the `w65c51.js` bw-board divergence via boolean snapshot IRQ (`b195fa04e`, Lite [`85df242cb`](https://github.com/CrispStrobe/brickwright/commit/85df242cb), run 34228430502); CUI sync at `e18dad586` 674/674 identical and AVR debug convergence [`f917c1f12`](https://github.com/CrispStrobe/brickwright/commit/f917c1f12) left 17 forks, all bw-board.
- AVR TWI/SPI device event breakpoints at instruction-retire boundary (bw-board bc0ae45, Lite [4540cef3](https://github.com/CrispStrobe/brickwright/commit/4540cef3), runs 34254732092, 34255736047)
- Z80 port/memory event-breakpoint parity via explicit retire boundary ([e64f24f5](https://github.com/CrispStrobe/brickwright/commit/e64f24f5), run 34257773471)
- 6502 RAM/MMIO event-breakpoint parity on W65C02 with VIA at $6000 ([bd58c196](https://github.com/CrispStrobe/brickwright/commit/bd58c196), run 34259750895)
- Code-tab Debugger button opens the existing persistent Circuit DebugPanel via `showCircuitDebugger()` ([a6d5e31c](https://github.com/CrispStrobe/brickwright/commit/a6d5e31c), run 34252014184)

- **The debugger-history browser proof no longer races a program that pauses
  itself** (Lite `4218ebb1e9f9c1d3d29ee0971b9e4a596189eacd`; Build
  `34266508832`, all four executing jobs green; debugger-focused
  `34266511938` green). The proof now reads the phase and dispatches Pause in
  one browser event-loop action: an already-paused program is accepted, while
  a running program is paused through the real control. Deterministic unit
  cases cover both paths and refuse a disabled control in any other phase.
- **The active-low lesson split reached Lite through the guarded sb3 corpus
  pin** (content commit `c593574367179132aa193d7f5a4477c0299e3ab3`, shipped
  pin `9173ca756a72e5be81578a084c4c783ebc5c267d`). Lessons 06,
  32, and 46 are architecture-specific and no longer advertise retargeted
  benches that erase their premise; lesson 56 provides the portable logical
  state versus electrical pin-level comparison across eleven devices. The
  production solver census, run with bw-board `bc0ae45ef899fafacbdbd22afded42784a4aeebd`
  and bw-circuit-ui `59c4dce8b92f6f0cc8dea5b7be051530b6d779f9`, caught all four
  mutations on both surfaces and now reads 745 attempted / 54 undecided / 691
  agreeing / 0 inverted for seated benches, and 674 / 49 / 625 / 0 for flat
  twins. The exact `33ab265..c593574` range changes zero `src/` files. The
  subsequent `c593574..9173ca7` range converges the already-present
  `i8086_counter` catalogue entry and adds only its upstream tests; the
  normalized catalogue delta is 0/0 and the stale Lite divergence declaration
  is retired. No emitter content rode either part of this pin move.
- **Compiler recovery now follows routed lesson URLs and SIM mode cannot open
  part properties** (bw-circuit-ui upstream `59c4dce8b92f6f0cc8dea5b7be051530b6d779f9`,
  upstream run `34242742198`; Lite `37f41c6da8b4926337076b4f5be1e472090102dd`,
  exact-head run `34246477283`, all four jobs green). The local-compiler choice
  reads the query inside a hash-routed lesson, including the empty page-query
  edge, and keeps an explicit page query authoritative. Hosted compilation and
  Settings download use separate origins, so recovery text now points to Menu →
  Settings → C Compiler → Build in this page → Download compiler. A central
  BoardCanvas edit policy blocks every property-opening path in SIM, hides its
  adjust control, clears stale editors on SIM entry, and guards dialog render.
- **One seated STC12 buzzer gained a real electrical-equivalence oracle**
  (`cd26a7e9e590cec3d5c32c593ad22c161493db2c`, exact-head run `34230601507`,
  all four jobs green). The inferred active-high fallback and an independently
  assembled reference both solve to 0/4 V and 0/40 mA at LOW/HIGH, with DC and
  200/1000/4000 Hz tone behavior checked. LED substitution, an opened ground
  jumper, and the production-source buzzer-to-LED mutation fail by name. Other
  polarities, MCUs, authored benches, and corpus surfaces remain outside it.
- **The vendor-convergence census became a finite roadmap:** 20 declared source
  forks (18 `bw-board`, one `bw-circuit-ui`, one `sb3-creator`) and 11
  downstream-created placements at `37f41c6da`. The `bw-board` dependency graph
  is one coupled ten-file unit plus eight independent files. Licence copies,
  generated manifests, sync artefacts, and Lite-only helpers are classified by
  ownership instead of being copied upstream blindly.
- **The unreachable legacy `hobby_gearmotor` package assets were retired**
  (Lite change `d21b67752480ccb17941fbb5d4c253ffb98535b2`, main
  `62c7a00c4960c48966d2ebf725ee4398b46463d5`; exact-head run `34246973382`
  green). The corrected runtime slug had already arrived from bw-circuit-ui
  `9cb48df02f0cc54e057598ce76e097bfc6906329`, upstream run `34245969165`.
  Lite deleted only the old ignored-but-partially-tracked JSON/SVG pair and now
  checks its absence, absence of stale references, and presence of the canonical
  `gearmotor` pair.

- **The GPL SDCC payload left the BSD-3 repository and became an explicit toolchain**
  (`0b79a6f23`, following CLI `fa87c0d7e` and manager `0dec905c3`). The 202
  tracked compiler files were removed and ignored. CI may fetch the compiler
  from its own origin; Node consumers either run it or skip by name when the
  optional download is absent. The CLI exercises online and local compilation,
  cancellation and resume; the Settings manager exposes mode, byte-weighted
  progress, removal, licence, and source information.
- **The i8086 example and emitter were re-synchronized through their shared pin**
  (`a9b09429b`, main later `1d849ee9b`). The single `sb3-creator` pin governs
  both gallery examples and emitted source, so every example sync must audit
  emitter changes and re-derive its reach evidence.
- **N2b established the 8086 C numeric model** (`3d84eef62`). C uses
  signed 16-bit `int` and refuses literals or initial values outside
  -32768..32767 by name; other C targets stayed byte-stable. The differential
  asserts the intentional width disagreement by value: C wraps 35000 to -30536
  while the ASM route retains its 32-bit pair.
- **P21 completed the lazy PseudocodeImporter route** (promoted series ending
  `68a726c35`). Activation, retry/state, and exact emitted-receipt gates cover
  the demand-loaded importer rather than inferring the split from source shape.
- **P22 replaced the invalid 8086 speed claim with a CPU-bound benchmark**
  (`da4d30b0c`). Hosted medians were 2.0190x desktop, 2.0192x mobile, and
  2.0220x under 4x throttle; throttled pump p95 was 7 ms and the maximum pump
  was 22.3172 ms. The earlier roughly 30x result measured guest-time jumps from
  `INT 15h AH=86h` and is superseded. Worker/JIT/batching remain deferred until
  three repeat runs measure either below 1.0x or above 8 ms pump p95.
- **LED polarity was corrected and pinned** (`f568d875a`, hosted run
  `34197832516`). The historical defect affected 174 of 792 decidable readings
  across 19 distinct examples; the corrected seated census is 792 agreeing / 0
  inverted with the denominator unchanged. The earlier “21 examples” added a
  3-example and an 18-example group that overlap in two examples.
- **TONE became audible and the polarity oracle gained the flat surface**
  (`9d55123eb`, hosted run `34200535237`, `bw-board` pin `6145e8a`). All 25
  shipped TONE readings reach a buzzer. The two separately mutation-proved LED
  surfaces read 792/0 inverted for seated benches and 714/0 for flat circuits.
  Moving the board pin also required regenerating seven artifacts that stamped
  the old SHA even though the ROM binaries were byte-identical; provenance is
  part of a pin move, not an optional afterthought.
- **History-only changes no longer launch the heavy Build workflow**
  (`e1765b83c`, hosted run `34210227378`). `HISTORY.md` is excluded beside the
  other ledger-only root documents. A named mutation-proved trigger test keeps
  history-only changes out while executable source, the governed root notice,
  and re-included documentation inputs still start the workflow.
- **N2e bounded numeric lists landed on the 8086 C route** (upstream
  `8c17dfa898f80a875e2a4bf044144564f8a4cebc`; Lite `dec11a41f`, hosted run
  `34206351591`; upstream exact/main runs `34200030761`/`34200529033`). Lists
  hold at most 32 signed-16 values and the route permits 15 lists / 990 bytes of
  static list state. The 15×32 proof emits a 1,618-byte `.COM` with 63,662 bytes
  of segment space remaining. Independent array rows cover add, insert,
  replace, delete, delete-all, item and length, including invalid-index
  no-op/zero behavior; zero-based reads and silent overflow each make the gate
  fail. Generated data and length identifiers are allocated independently, and
  length has one numeric-provenance authority. The only 281-program list
  candidate is `arduino-03-smoothing`; it remains ADC-choked, so lists add zero
  corpus reach and the honest broad total remains 46.
- **N2f measured the bounded random-plus-literal opportunity without changing
  production** (`e15c2cb8a`, hosted run `34217092106`). The honest i8086
  device-C baseline is 47 named programs, not the mixed 78 total: 31 further
  programs generate HOST C and never enter `compileC8086`. Four parsed-graph
  variants show literal-only and random-only add zero; together they expose
  exactly `arduino-sk-p11-crystal-ball` (device 47→48, mixed 78→79). The 48
  prospective device programs comprise 45 distinct C bodies, with the sole new
  baseline-to-complete body belonging to crystal-ball, and all compile in
  hosted CI. The old “empty text refusal” finding was an evidence bug:
  `_cPrintRefused` already names it, while the probe omitted that fifth bucket.
  A source-plus-runtime inventory and future-bucket mutation now guard the
  census. The proposed RNG contract is a fixed-seed 16-bit LCG with inclusive
  signed-16 bounds and multiply-high rejection; low-word modulo was rejected
  because `pick random 1 to 8` then repeats every eight draws.
- **N2f production landed with deterministic random and literal DOS output**
  (upstream `5a0d5592be4c7586864babc1e72015aa819cd128`; Lite
  `c77563dbf5e2336c7da90a8993d98415705a60d8`; exact-head run
  `34224675820`, all four jobs green). The guarded sync carries the exact
  emitter through both mirrors. Consumer helpers implement inclusive signed-16
  normal, reversed, equal, and full-span bounds with fixed seed `0x4d3d` and
  unbiased 16×16 multiply-high rejection; direct zero-terminated literals use
  DOS character output with CR/LF. All four lattice variants compile 48 device
  programs, alongside 31 HOST-C programs; body accounting is 45 per complete
  set and 48 unique bodies across the lattice. The real crystal-ball trace
  produced rows `Most likely, Ask again, Ask again, Ask again, Yes, Most likely,
  Without a doubt, No` from rolls `2,4,4,4,1,2,5,7` (1,745 steps,
  44,020,502 cycles, 500 bytes). Boundary rows `225,7,4,-25002,-1` came from
  draws `2,1,1,1,1` (482 steps, 6,403 cycles, 264 bytes). Mapping, helper,
  zero-based-read, and overflow mutations all fired. The first hosted run found
  that the profile generator treated `printText` and `random` as physical-part
  verbs; the landed fix classifies both as language/runtime controls and pins
  their non-hardware status in conformance tests.

## 2026-09-07

- **N2c reach receipt corrected by the later fail-closed numeric lowerer.** The
  exact N2c pin genuinely reported and compiled 44 programs, but `c8791ee`
  proved two were false successes: blink-without-delay and debounce compiled
  timer-derived operands as commented zero. Current pre-print reach is 42; the
  historical 44 stays labeled by its pin. N2d then adds four honest numeric
  print programs for a safety-correct current total of 46.
- **Track A source authority completed** (`60ecb4d89`, hosted run
  `34087062528`). Root tests now import owned GUI
  modules from `overlay/scratch-gui`; the registered GUI-scope hook supplies
  bare dependencies from a prepared GUI package. A mutation-tested census
  rejects executable imports from generated `packages/scratch-gui/src`, while
  preserving intentional read-only mirror and artifact checks. An explicit
  `BW_INTEGRATED_ROOT` relocates dependency and build scope only, so it cannot
  silently replace the source under test.

## 2026-09-06

- ROADMAP 2.5 landed: per-gate timeouts with `audit-job-steps.mjs`, test steps print readings on red, declared GUI-scope redirect list (`check-gui-scope.mjs`), Node 22 preflight, docs-only push trigger paths, and heavy/light browser shards
- 8086 P14 List/Grid full deferral evaluated and rejected, reverted (34044706850, 34045069712, [31a290564](https://github.com/CrispStrobe/brickwright/commit/31a290564))

- **Source-test boundary completed** (`f17a8f4e8`, `fbfa7936f`). The bounded
  17-file suite runs against owned overlay sources before vendor/integration
  work, with explicit Node and dependency setup. It reports 133 passing tests
  on Node 22.23.2. Integrated-runtime tests retain an explicit prepared-GUI
  boundary.
- **Virtual SPIKE integration completed** (`d697a9093` through `c5e12d2da`).
  The simulator gained the Prime device protocol and GATT adapter, Classic
  Scratch Link, shared hub state, dashboard controls, firmware-target
  distinctions and end-to-end bundled-extension coverage. Follow-up commits
  hardened transport boundaries and isolated Classic browser globals.
- **P15a tutorial-runtime deferral rejected** (baseline `34046270772`, candidate
  `34047017108`, reverted at `3d4bce5d5`). It isolated 145,612 source and
  103,513 emitted bytes, reducing initial JavaScript by 96,052 bytes. Median
  first activation rose from 151.3 ms to 190.2 ms, exceeding the declared
  173.995 ms ceiling, so the thresholds were preserved and the change reverted.
- **P15b asset-library UI split not activated** (`9f234e755`). Exact ownership
  review reduced the movable five-route closure to about 31,131 source bytes;
  eager Tips pins the roughly 46 KiB shared library chain, and connection UI
  pins its metadata. Even adding Tips raised the source ceiling only to roughly
  79 KiB and repeated P15a's latency-sensitive path, so the candidate could not
  plausibly clear the 76,800-byte emitted floor. No runtime experiment was
  started. Reconsider only if the eager dependency disappears or ownership
  grows materially.
- **P16a/P16b parser representations rejected.** P16a's
  four generated validators preserved 534 validator and 122 full-parser
  comparisons but duplicated schema functions and grew initial JavaScript from
  4,543,936 to 4,573,012 bytes (`34049223633`, `34049943831`, reverted at
  `72a01c3f0`). The canonical P16b shared emitter handled cyclic refs but
  produced 315,452 raw bytes versus P16a's 284,144, so hosted runs `34050733307`
  and `34050865216` stopped before webpack and the change was reverted at
  `431d78a76`. An independent holder-based emitter preserved the same corpus
  but emitted a 4,630,154-byte GUI asset, 163,018 above the declared ceiling,
  and was discarded locally. Those results limited P16c to a structural-
  equivalence census with a 160 KiB source stop gate.
- **P16c structural validator census stopped before candidate generation.** A
  deterministic cycle-aware partition found 30 generated function nodes and 18
  exact classes, including 12 repeated pairs. Representative function bodies,
  schemas, patterns and defaults alone total 177,151 bytes, 13,311 above the
  163,840-byte ceiling before reference wiring or module overhead. The source
  gate therefore rejects canonical emission; no build or hosted run is needed.
- **P17 Sound-tab deferral completed** (`b112681f7` through `783465884`, final
  hosted run `34055549914`). The first two browser attempts showed a blank panel
  because the demand-loaded audio singleton registered its gesture listener
  after the click which loaded it. First-use initialization restored the panel;
  the retained route then prewarms on focus or hover. The final gate passed one
  retryable non-initial chunk above 20,480 encoded bytes, usable controls, a
  150 ms runner-calibrated ceiling (three unchanged-production receipts measured
  121.6–136.4 ms) from a 113.6 ms baseline, the 1 s absolute ceiling and the
  100 ms long-task ceiling. Build, corpus, both browser shards, deploy and
  deployed-GUI verification were green.
- **P18 Connection-modal deferral rejected** (eager baseline `34056846253`;
  candidate `34059625658`, head `60a4b9bb3`). The candidate reduced initial
  JavaScript from 4,351,060 to 4,224,748 bytes, but its deterministic named
  asset was 75,446 bytes: 1,354 below the fixed 76,800-byte floor. The complete
  webpack named chunk group was 128,139 bytes because DAP.js and universal-hex
  were extracted into a 52,693-byte unnamed sibling; this fact is retained in
  the receipt but did not redefine the named-asset gate. The normal modal
  reached scanning UI, while aborted-import recovery failed to show its retry
  state. The lazy wrapper, GUI changes and candidate browser workflow were
  discarded; production remains eager.
- **Pico simulator reset and rerun completed** (bw-board `435599c`; Lite Track
  1 series). The adapter exposes watchdog reset intent without pretending a
  partial core clear is a reboot. Lite replaces the complete RP2040 and USB CDC
  epoch from preserved flash, retains the external board, rejects stale and
  terminal transport reads, and uses the same install-and-reboot deployment
  path as silicon. Focused tests cover epoch ownership and failures; the hosted
  browser gate runs different GP25-high and GP24-high programs consecutively,
  observing both reset generations and USB enumerations without a page reload.
  Missing firmware still refuses clearly, while learner `machine.reset()` is
  no longer blocked by source inspection.
- **P19 scratch-storage fetch-worker deferral rejected at attribution.** Current
  webpack stats place scratch-storage's single 280,064-byte prebundled browser
  module entirely in the initial shared chunk, but most of that module is the
  storage API and direct fetch path which startup still needs. The complete
  worker-side upper bound is only 32,773 raw bytes: the escaped inline worker,
  `FetchWorkerTool`, `InlineWorker`, and even the entire `ProxyTool`. That is
  44,027 bytes below the 76,800-byte emitted floor. The package's nominal
  22,345-byte fallback worker is referenced by URL but is not emitted into the
  app, so there is no second shipped copy to recover. A checked receipt pins
  webpack hash `30fa48f7e6bfb148c743` and those exact measurements; fixture
  mutations fail closed on package, ownership, path and size drift. No
  candidate was built.
- **P20 Scratch 1 converter deferral rejected at the emitted-size gate**
  (candidate `c0893500f`, hosted run `34058754836`). Attribution found all 30
  `scratch-sb1-converter` modules in the initial shared chunk, totaling 87,364
  source bytes. The isolated candidate moved them behind the existing
  scratch-parser rejection path, but emitted only one 43,171-byte chunk (14,086
  bytes gzip), 33,629 bytes below the declared 76,800-byte floor. The exact CI
  receipt is retained and the production split was reverted before handoff.
- **Browser build-artifact reuse rejected on critical-path cost.** Four green
  runs measured the central `build` job at 5:27–5:42 and the slow browser shard
  at 6:43–9:35 in parallel. Each browser-local webpack build takes about 1:15;
  serializing both shards behind `build` therefore adds at least 4:12 before
  artifact transfer, while the current built tree is about 129 MB. Exact-byte
  identity would improve, and two local builds would disappear, but release
  wall time is the priority and would regress. The required light/heavy split
  remains unchanged.
- **Dated worktree reconciliation closed** (`217407b1d`). Recovery refs and
  cleanup evidence were completed; its temporary hold instructions are no
  longer active.

## 2026-09-05

- Lite-only `VdpScreen.jsx`, `BoardCanvas.jsx` and `CircuitDesigner.jsx` changes were upstreamed to bw-circuit-ui and re-vendored (lanes/2026-09-05-reconcile-quarantined-display-input-and-vendor-divergences-a.md); Lite now consumes Circuit UI as a package and holds no copy of them.
- ROADMAP 2.4 first-load payload cut 69% (4,238 KB to 1,309 KB gzipped) via lazy builtin extensions, lazy render fonts, text-encoding alias, lazy asset manifests and lessons; `verify-boot-payload` ratchet added
- Immutable caching for content-hashed assets in `vercel.json`, lesson-corpus walks moved to a separate `corpus` job, and per-file test census reporter (`check-test-run.mjs`) added
- `verify-boot-payload` extended to hold the circuit-designer chunk boundary in bytes; first-load ratchet lowered 9 to 7 MB (measured on [115b4da18](https://github.com/CrispStrobe/brickwright/commit/115b4da18))
- 8086 performance P3/P4 benchmark and commit attribution receipts completed (runs 33948023807, 33951019292); P1/P2 fast paths evaluated and reverted ([89a7e5e91](https://github.com/CrispStrobe/brickwright/commit/89a7e5e91))
- 8086 P6 eager-JS split cut eager scripts to 4.73 MiB and isolated a 22.1 KiB DOS chunk; target picker moved to a `bw-debug-target-kinds` chunk (33952110716, 33953002119, 33959505220)
- 8086 P8-P10: no-pin target selection stops fetching `sb3-creator.js`, pseudocode examples load only for the Tools menu, optional CodeMirror grammars lazy-loaded (33964040918, 33964687451, 33965722132, 33966231689)
- 8086 P11 paint editor reducer and PaintEditor deferred; pre-Circuit payload fell to 6,543,080 bytes with first Costume at 379.7 ms (33967333844, 33973982315)
- Debugger-only circuit deferral: `right`/`solo` layouts load the debugger without the hidden designer, removing 1.6 MB pre-Circuit (33962284105)
- 8086 P12 react-virtualized List entry and P13 upload-only sanitation evaluated and rejected (33975427592, 33977434631, 33978075908)
- smallerc-wasm `compiler.js` wired as the C-to-8086 route (`compileC8086`), five of five programs assemble as NASM, per `test/smallerc-to-i8086-asm.test.mjs`

- **Browser acceptance split completed** (`e7410d1c6`, `c6bf1feb3`, later
  sharded). Browser gates run in a separate required heavy/light matrix job;
  deployment requires `build`, `corpus` and `browser`. The remaining exact-
  artifact work is a cost and identity improvement, not unfinished splitting.
- **Pico MicroPython simulator execution completed** (N3c series ending at
  `8661e4eab`; hosted evidence `34022076259`). The UI enters raw REPL through
  simulated USB CDC, executes the current program and observes GP25. The
  remaining N3c-1 defect is `machine.reset()` freezing rp2040js.
- **Device picker generation completed** (`eae510a33`). The Code-tab picker is
  derived from `DEVICES` plus `DEVICE_GROUP_CORE`; its equivalence proof
  preserved nine groups, 25 devices, ordering and fields while independent
  route and transport checks remained in place. The 2026-09-07 completion moved
  the grouping transform into the capability module, replaced the remaining
  JSX-parsing sentinel with an exact contract and named removal mutation, and
  added a browser equality check between the picker and the panel's full device set.


## 2026-09-09 — CI inputs and complete ULA snapshots

Lite PR 108 (`5c2c960c7`) makes vendor/compiler CI checkouts immutable and removes
the moving-tip dependency from the absent-file sync proof. CUI PR 19 and
sb3-creator PR 12 publish workflow/script input census improvements upstream.
The complete ULA snapshot contract is upstream in bw-board PR 4 and adopted at
exact green `fe523c1`; one declared source fork retires (15 → 14). All required
checks passed on `e92f6c010`: Build `34316700731`, vendor `34316700662`, debugger
`34316700640`. See `docs/CI-INPUT-ADOPTION-2026-09-09.md` for counts, scope,
unchanged ROM evidence and upstream receipts. `docs/UPSTREAM-WIP.md` explains
why agents batch deliberate pin adoption rather than chase every upstream SHA.

## 2026-09-04

- 80186 variant of the 8086 core and disassembler landed, graded against SingleStepTests/v20 (E6.8.1)
- 8086 made a first-class GUI target: ASM tab keyboard and `mode13` graphics examples, offline pseudocode-to-8086 lowering (`buildPseudocode8086`) with preemptive scheduler, merged to main ([ce890fd83](https://github.com/CrispStrobe/brickwright/commit/ce890fd83))
- Circuit examples reseat onto an 8086/8255 subsystem via `model/reseat.js`, gated by `test/reseat-gate-generated-8086.test.mjs` and `test/pseudocode-8086-reseat.test.mjs`

## 2026-09-03

- 8086 core and disassembler landed in bw-board, graded 646,000/646,000 against SingleStepTests/8086 (f9ecac4, 8a6a11f)

## 2026-08-31

- D2 first half: in-browser four-stage SDCC toolchain for five 8051 targets, no hosted fallback on local failure ([`61a86f994`](https://github.com/CrispStrobe/brickwright/commit/61a86f994), [`6899019aa`](https://github.com/CrispStrobe/brickwright/commit/6899019aa), [`d26d1415b`](https://github.com/CrispStrobe/brickwright/commit/d26d1415b), `00fefb4`, `47c5041`, [`5bf1cea15`](https://github.com/CrispStrobe/brickwright/commit/5bf1cea15), [`491d2dcb6`](https://github.com/CrispStrobe/brickwright/commit/491d2dcb6)); D12 partially closed for the STC `languages-protocols` listing.
- D2 second half: 14 prebuilt AVR/ARM lesson images with provenance manifest and offline browser proof; D39 symbol-width fix; D38 AVR `bw_now()` (`9e7f2f0`, `5d6d83c`, [`4d4c66f9b`](https://github.com/CrispStrobe/brickwright/commit/4d4c66f9b), [`068c5bafc`](https://github.com/CrispStrobe/brickwright/commit/068c5bafc)).
- Circuitikz `schematic.tex` export and full-precision CSV downloads for scope traces, spectra and sweeps vendored (bw-circuit-ui 9b3abdb, Lite [f9f997008](https://github.com/CrispStrobe/brickwright/commit/f9f997008))

## 2026-08-30

- D9 sweep cost re-audited as closed upstream with chunked, cancellable sweeps and analytical AC Bode (`134cad0`).
- Deploy starvation fixed: build runs grouped per commit/PR, single `pages-deploy` group, fail-closed guard refusing to publish an older tree, held by `test/pages-deploy-ordering.test.mjs`; proven first in bw-pages-concurrency-proof (run 33296829625, [4643c623e](https://github.com/CrispStrobe/brickwright/commit/4643c623e))
- `vendor-freshness.yml` concurrency regrouped (PR-only cancellation, push/schedule/manual keyed by run_id), pinned by `test/vendor-freshness-concurrency.test.mjs`
- Service-worker failure-mode gate `scripts/verify-service-worker.mjs` built with four Chromium scenarios and mutations; fixed unbounded network-first documents (`raceWithCache`) and the missing `cached.ok` guard on the SWR path
- bw-circuit-ui export surfacing measured empty (registry-driven menus) and schematic SVG/PNG export vendored; File-menu circuit actions no longer no-op before the Circuit tab opens (bw-circuit-ui e4046d0)
- Dead-module ratchet triaged 16 to 13 entries; scan now walks `scripts/`, every entry must name its roadmap item (anchor gate), and `flyout-resize.js` deleted
- `m74c922.js` 4x4 keypad encoder registered in `tier2-parts.js` and removed from KNOWN_DEAD

## 2026-08-29

- Engine/instrument batch: D18 LM358 gain (`999eb66`, `187694f`), D20 op-amp output limit (`18555e7`, `5abf9ea`), D21 meter input impedance (`3f1d194`), D23 first-solve capacitor state (`f87adcc`), D24 FFT (`7696656`, `9441e4f`, `2169d9b`), D31 per-channel V/div (`7696656`).
- sb3-creator batch: D26 boolish truth test and refused prefix bitops (`32b1e1a`), D27 `ttl-clock-module` flip-flop (`56bd1ce`), D32 moving-average filter (`1d2606b`), D36 pull-up polarity, EXPECTED_DEAD empty (`934f594`).
- Debugger batch: D25 8051 cycle step (`ecabd29`, `cf3c7c0`, `70c75d6`), D28 honest call-stack pane, D29 named write watchpoints with prev value (`3c31e48`, `cf3c7c0`, `70c75d6`).

## 2026-08-28

- ROADMAP 1.2 properties-rail width claim measured as not reproducible (776px open and closed); no CSS change needed
- Collapsed stage column now shows a labelled clickable strip (`pane-strip.jsx`) over a still-mounted stage, and stage-size buttons fit the column to the stage (`FIT`, editor 866px to 1333px) (verify date)
- Vercel Git integration disabled; `deploy-daily.yml` (manual plus nightly 02:00 Europe/Berlin) became the only deployment path and `scripts/vercel-ignore.sh` was deleted
- ASM tab examples shipped in `lib/bw-asm/examples.js` (8051 blink/button/count, 6502 and Z80 blink), gated by assembling against the hosted `/assemble` in `test/asm-examples.test.mjs`
- Extension security tasks 1, 2 and 4 shipped: gallery pinned by content hash, Scratch-Link `allowedServices` enforced, unpinned URLs sandboxed in a restricted worker
- Section 5 cross-repo gates re-measured closed: stc12 and devices emitted-but-undefined both 0, 290 pass

## 2026-08-25

- Instrument and bench defects closed: D4 scope record length (`29f6da6`), D3 Bode numbers/CSV (`2c66851`), D8 `pc89-rl-step` split (`4512354`), D10 `pc50` rescale (`776a96e`), D11 discharge switch (`ac83352`).
- D7 machine ROMs built reproducibly from source by `scripts/build-machine-roms.mjs` (`0a20e24`, `c3f25c1`, `fb1ae3a`, `2cb91f0`, `93838a2`); D37 interrupt bench on `eater6502-bench` (`8ea99e0`); D35 quasi pins (`553a639`).
- Post-repair re-check (docs/POST-REPAIR-RECHECK.md): Lite suite at [`b8afbc5e3`](https://github.com/CrispStrobe/brickwright/commit/b8afbc5e3) re-derived every pinned wave quantity, 993 pass / 0 fail / 1 skip.

## 2026-08-24

- Compiled docs/WAVE-OPEN-DEFECTS.md and closed ten defects; `guided-lessons.jsx` now separates arming observables from completing ones, fixing 28 self-ticking `circuit-ready` checkpoints.

## 2026-08-23

- `pc84-led-herz` rail short repaired upstream and caught statically: sb3-creator `test/rail-short.test.mjs` keeps `KNOWN_SHORTS` empty, and Lite's `circuit.json` is byte-identical to sb3-creator's (blob `cf36e276`).
- Milestone 11 scoped as upstream campaigns (bw-board E0–E4, bw-circuit-ui X0–X2) with Lite integration items in ROADMAP §3.5.
- Example VM-execution gate `test/example-vm-execution.test.mjs` runs all 257 program-bearing examples in the real Scratch VM, mutation-proven with eight mutations.
- Corpus-defect sweep of classes A–H over 274 examples and 2,098 circuit files fixed 65 defects upstream in sb3-creator `fix/milestone0-corpus`, each class gated; sibling pins moved to full `caeac2b…`/`b5761ad…`; CI run 32668122092 green (6469 tests, 0 fail).
- Tier-3 lesson-achievability detector built and run over 79 lessons / 180 checkpoints: 6 defects found, 3 lessons repaired to v2 (docs/LESSON-ACHIEVABILITY-SWEEP.md).
- Full technical reviews of waves 1–7 (docs/LESSON-REVIEW-WAVE-1..7.md) revised the defective lessons; `73-voltmeter` OLED restored by [`802fc1050`](https://github.com/CrispStrobe/brickwright/commit/802fc1050) + [`6f8d11c5c`](https://github.com/CrispStrobe/brickwright/commit/6f8d11c5c); `arduino-03-calibration` repaired upstream at [`d7325a272`](https://github.com/CrispStrobe/brickwright/commit/d7325a272), taking KNOWN_BROKEN from 13 to 0.
- Eleven `devices_oled*`/`devices_tft*` opcodes defined; `KNOWN_MISSING_OPCODES` emptied ([802fc1050](https://github.com/CrispStrobe/brickwright/commit/802fc1050))
- Cross-repo opcode gate moved inside Lite (`test/example-vm-execution.test.mjs`) so it cannot skip in CI

## 2026-08-22

- Milestone 0 ("what we already ship is correct") added to the plan and given precedence over new breadth.
- stc12 bundled extension fixed to define all 28 emitted opcodes (20 to 30 blocks), found because `79-a2-sampler` was inert

## 2026-08-21

- Milestone 1 completed: bilingual first-run chooser with three canonical starter journeys, persistent dismissal, Settings reopen, local-only events and accessible keyboard behaviour, verified by production build, full tests and Playwright.
- Shipped 0.1.5 (signed macOS) to external TestFlight with rewritten EN/DE App Store descriptions; build `6ab579dc-f98b-4a7c-9927-f3fd21b1e239` waiting for Beta App Review (0.1.4 shipped earlier the same way).
- Shipped 0.1.6 to external TestFlight; build `38909d58-f93a-4446-abda-06b8ed74454f` VALID with export compliance and bilingual testing notes.
- Started Milestone 4: always-visible bilingual capability contract for every Code tab and a persistent conversion report after Code ↔ Blocks operations.
- Regression repair pass closed at deployed checkpoint [`5e044cf03`](https://github.com/CrispStrobe/brickwright/commit/5e044cf03): lessons moved off run controls, debugger dock/hidden execution preserved, green flag and SIM start MCU code, light-theme contrast fixed.
- Added `npm run render:schematic` (with `--circuit`, `--all-variants`, `--check`); audited all 1,034 circuit variants to zero wire/symbol crossings and overlaps, with terminal-aware anchors, Manhattan detours and reviewed SVG baselines.
- Milestone 2 vertical slice landed: versioned bilingual lesson schema, nine-lesson cross-domain catalog, prerequisite graph, live sidecar runner with resume/reset, hints, observable checkpoints and manual fallbacks (date approximate: completed by the 2026-08-21 releases).
- Full 79-lesson bilingual engineering draft completed across waves 1–7, plus oscilloscope V/div, vertical centre, trigger and dual time cursors for Wave 2 (date approximate: completed before the 2026-08-23 reviews).
- First Wave 1 technical-review revisions: diode lesson moved to the four-diode bridge and capacitor lesson to the two-switch stored-energy bench, both to content v2 (date approximate).
- Debugger dock controls, right-dock pane opening without remount, and browser proof the debugger keeps running while hidden ([5e044cf03](https://github.com/CrispStrobe/brickwright/commit/5e044cf03), [062f57290](https://github.com/CrispStrobe/brickwright/commit/062f57290), [c15b75cf1](https://github.com/CrispStrobe/brickwright/commit/c15b75cf1))
- Schematic corpus gates render all 1,034 circuit variants and fail on crossings or overlaps, with SVG baselines in `docs/schematic-baselines/`

## 2026-08-10

- Grey band at the robot's feet fixed by correcting default costume rotation centres, guarded by `test/default-costume-centre.test.mjs` ([155fc7f](https://github.com/CrispStrobe/brickwright/commit/155fc7f), [333fae8](https://github.com/CrispStrobe/brickwright/commit/333fae8))
- Draggable pane divider replaced the cycling stage-size debug button, with pointerdown-based double-click ([77e6789](https://github.com/CrispStrobe/brickwright/commit/77e6789))
- Playwright removed from the tracked package-lock.json after a concurrent `git add -A` committed it; probe-layout header warns to restore the lock ([c1692f0](https://github.com/CrispStrobe/brickwright/commit/c1692f0))
