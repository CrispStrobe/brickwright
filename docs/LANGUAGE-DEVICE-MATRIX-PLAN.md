# Language x device matrix — one truth, shown to users, closed cell by cell

Status: **active plan, lane open**. Created 2026-09-05 by session `lego-ac`
(`Claude-Session: https://claude.ai/code/session_01L3xy8YZKHGfHAkysBEREXG`).
Owner of record for the truth lane (T1, T2) and the ASM reader (L1): lego-ac.
Every other task is unclaimed until a row in `LANES.md` says otherwise.

The product question this answers: *write in any language the Code tab offers,
run it on any chip the Circuit Designer or the device picker offers, in the
simulator and on real silicon.* Today that is partly true, partly false, and
nowhere written down in a form the GUI and the docs both read. This plan makes
one table the source of truth, shows it to the user, derives the docs from it,
and then lists what closes each cell that is still open.


## Code examples and execution qualification

The Code Profile registry is `overlay/scratch-gui/src/lib/bw-matrix/code-languages.js`.
Run the catalog census against live Code profile metadata:

```sh
node --import ./scripts/lib/register-gui-scope.mjs scripts/audit-code-example-coverage.mjs
```

Add `--json` for one row per machine, language, and profile, with the
distinct lesson count and the number still needed. Use the same hosted
compiler settings as the intended build. The census includes the ASM
starters and static Pseudocode catalog. It omits bundled legacy projects
and sources discovered at runtime. Confirm a zero by checking the picker
in the built app. With the hosted Cowgol profiles enabled, all 276 source-run
profiles have at least twelve titles. Arduboy Pseudocode supports conversion
to Scratch Blocks. The CP1 assembler and RCX NQC are the runnable source
profiles for those trainers. Each Z80 Pseudocode lesson was compiled by
hosted SDCC and checked against the wired port-0 latch. Each RISC-V
Pseudocode lesson was compiled by hosted GCC and checked for exact console
output and exit status.
The ESP8266 C examples compile on the hosted SDK-free toolchain and
have exact UART tests. Supplemental circuit fixtures verify GPIO2 LED
transitions, GPIO4 input pull-up behavior, and the shifted bits.

CrispBASIC is pinned to `d9d2bca72dffa72494dcc6e4711b8d82bd0e1c63`.
The compiled Wasm browser gate checks a string array bound and a malformed
numeric DATA field through Open compiled Wasm and the Controller. Both
cases preserve the compiler's diagnostic in Code.
[Compiler qualification](https://github.com/CrispStrobe/crispbasic/pull/67)

The December 3 qualification brought all 105 runnable ACK profiles to
twelve titles each. New guest executions covered Linux 68K, PC/XT, FreeDOS
386 DPMI, Z80 ROM, and the 8051 profiles. All twelve Occam and all twelve integer
and text Fortran lessons executed on FreeDOS 386 with CWSDPMI. The FreeDOS
runner's x87 guard stops an unsupported floating-point instruction and lets a
subsequent integer program run. STC15 ACK BASIC uses a comparison
lesson because the `GOSUB` runtime exceeds that profile's RAM limit. Both
RISC-V C profiles, SmallerC on 8086, the in-app and DOS SQLite profiles,
and the fe, Forth, Tcl and Logo additions have executable oracles. The
Spectrum ASM and C lessons boot independently authored ROMs in their
respective 48K/128K models. Each assembly and C gallery has twelve
different programs qualified against the real ULA framebuffer. The
keyboard lessons also check press and release. Hosted SDCC compiles C
for the Spectrum's 16 KiB ROM and initializes RAM at 0x8000. Screen
output uses the ULA framebuffer; the profile has no stdio screen driver.

### Code launch qualification

Run `node scripts/verify-code-wired-run.mjs APP_URL` against the assembled
app. Select STC89C52RC, STC12C5A60S2, or STC15F2K60S2, then load
Two-tone siren from Code. Use Code Run and the green flag separately
in Circuit Designer and in the Debugger. In
each case observe approximately 440 Hz and 880 Hz on the active simulated
board, then use Stop. In the Debugger case also require the running and
idle phase transitions. The production browser gate in `crispbasic.yml`
runs this journey. Use the same single-runtime and Stop checks when
qualifying another wired machine; ensure that machine, language, and
profile survive both launch controls.

Use `node scripts/verify-code-pseudocode-roms.mjs APP_URL` to check both
launch controls for the hosted Z80 ROM and RISC-V console profiles.
The Z80 oracle reads the wired LED. The RISC-V oracle checks the Controller
terminal. The guest suite checks all twenty-four lessons and the Z80 input
buffer with the same hosted compilers:

```sh
BW_VERIFY_PSEUDOCODE_Z80_HOSTED=1 BW_VERIFY_PSEUDOCODE_RISCV_HOSTED=1 \
  node --test --import ./scripts/lib/register-gui-scope.mjs test/machine-pseudocode-profiles.test.mjs
```

The ATmega328P PDIP-28 and ESP8266 GPIO interface come from
[bw-circuit-ui #192](https://github.com/CrispStrobe/cw-circuit-ui/pull/192).
Each new Pseudocode lesson runs through the Scratch VM and the circuit
solver with expected LED transitions. When opening a pin lesson in the
app, require the correct chip, rail voltage, and visible Circuit Designer
before Run.

1. For each runnable pair, choose an example with a measurable outcome such
   as exact console text, display pixels, a CPU stop state, or pin edges.
   Record its example ID, machine, language, profile, expected outcome and
   required toolchain or media. If a pair has no example, author the first
   one before moving on. Repeat for each runnable profile of that pair.
2. Run the example through the visible Code toolbar in an assembled app.
   Assert that the machine, editor language, and profile survive loading.
   Check the output on its normal destination and that Stop or changing
   machines releases the previous session. Include a negative check that
   the quick picker never offers an incompatible example. For a build-only
   route, record the output format and verify the produced artifact.
3. Bring each runnable pair to at least twelve distinct lessons. For each
   added lesson, put the actual source and route metadata in the catalog.
   Use shared lessons only when their machine-specific variants work with
   their advertised profiles. Group variants under one user-facing title.
   Run the compiler and emulator checks for all new examples and record
   limits when the route requires an external toolchain.
4. Close a profile only when its receipt names the app commit, the example,
   the compiler/runtime revision and the observed result. A test skipped
   due to missing media or a toolchain remains open. STM32 Cowgol has no
   supported runtime in the current registry. Qualify an actual executable
   route before adding a machine profile or examples for it.

The inventory at `e0d06eadf` covers 960 cells, including 153 executable
machine and language pairs and 263 executable routes with hosted toolchains,
remote media, and bundled compilers enabled. It found 54 pairs and 120 routes
without a candidate source, including routes that require separately acquired
media. The inventory reads metadata. Record live outcomes independently.

| Updated route | Verification |
| --- | --- |
| Calliope Pseudocode | Twelve lessons generate MicroPython. The live picker gate runs the greeting and sum and asserts Controller output. |
| STM32F030 direct C | Twelve lessons cover GPIO, hardware timers and USART. The fixture gate checks the hosted compiler output against the pinned engine. The live gates exercise PA5 and the Controller terminal. |
| Ben Eater 6502 C | Twelve lessons compile through the direct C route and exercise simulated VIA writes. The built picker checks the profile, loaded source, wired board and visible Circuit Designer. |
| STM32F030 Pseudocode | The built picker opens the wired Circuit Designer when the night-light source loads. |
| Z80 C | Twelve examples per ACK Wasm ROM and SDCC ROM profile. Replay checks exact console output for ACK and LED latch transitions for SDCC. The twelve ACK CP/M examples use their own profile. |
| ACK CP/M and DOS 8086 | C, Pascal, Modula-2, ACK BASIC, Fortran and Occam each have twelve console lessons per ABI. Guest checks assert exact output. |
| BASIC | Interpreter, legacy console and SDL example sets have at least twelve lessons each. Keep Pico C99 source generation separate from firmware execution evidence. |
| Cowgol application output | The WASI console and canvas profiles each have twelve lessons. Check WASI output and canvas drawing in the application worker. |
| C via Blocks | Twelve in-app lessons run through the Code toolbar. The live test checks exact Scratch speech and that compilation stays local. |
| ACK interpreters and PDP-11 | Twenty-eight profiles have twelve examples each. The new interpreter sources and all 44 new PDP-11 programs executed with exact console output. |
| ACK C on 8051 | Nine app and machine profile scopes have twelve lessons. Compile and execute with the exact packaged backend and target RAM, UART and SFR contracts. |
| ASM | Fifteen qualified machine profiles have at least twelve titles. Compile and execute the additions, with a built-app check for the 6502 and 8086 galleries. The two Spectrum assembly profiles boot their own ROMs and draw in Controller. |
| Python, MicroPython and JavaScript | All scoped available run profiles have at least twelve titles. Worker checks verify output for Skulpt and JavaScript. |
| Pseudocode | Twenty-four of 34 audited machine profiles have twelve titles. Arcade-family framebuffer tests and four wired machine profiles now check actual simulated output. |
| Arduino AVR and RISC-V C | Starters use the shared Code picker. The RISC-V subset and hosted compiler each receive their own sources. |

The Cowgol batch covers all twelve simulated compiler and machine routes:
22 lessons on each CP/M compiler in-app and on the Z80 bench, 25 on each
of Uno, Nano, ATmega328P and ATmega168P, and 12 on each of Eater 6502,
RV32, DOS/8086 and DOS/80386. The Code picker binds each lesson to its
selected profile. The live probes in `scripts/verify-code-cowgol-cpm.mjs`
and `scripts/verify-code-cowgol-hosted.mjs` check the machine, profile and
observable output. The console uses the existing Controller widget when
a simulated machine produces output. The 8080 compiler emits compatible
CP/M programs that use the same Z80 guest.

The earlier pair inventory includes physical and externally supplied
routes beyond the live simulator probes. Use the per-profile census above
to prioritize the next lessons, then qualify them through the app.

The offline Cowgol CP/M pack is pinned to fork revision
`939b90d340ecc2e3f29662457124f70c87f45a6e`. All 37 vendored payload files
match the previous pack byte for byte. The supplier's default package now
contains only the owned compiler and assembler tools. Native Amiga CP/M images
still need a Brickwright machine and execution check before they can appear as
a runnable profile.
[Supplier CP/M build](https://github.com/CrispStrobe/cowgol/actions/runs/47008111771) ·
[Amiga CP/M image producer](https://github.com/CrispStrobe/cowgol/pull/48)

The earlier CrispBASIC update at `327213a483cbf32cc7450bca300b26ceae20a1de` brought the compiler
structure and PRIVATE binding fixes, native BASIC line breakpoints, and
physical source line diagnostics across continued expressions, and runtime
error identity and DATA array lifecycle fixes.
The restricted interpreter's nine build files match the qualified artifact
byte for byte. Brickwright verifies its 40 interpreter assets and 11 C99
compiler assets independently.
[CrispBASIC debugger and release integration](https://github.com/CrispStrobe/crispbasic/pull/63) ·
[BASIC line breakpoints](https://github.com/CrispStrobe/crispbasic/pull/64) ·
[Continued-expression diagnostics](https://github.com/CrispStrobe/crispbasic/pull/65) ·
[Runtime error and DATA array parity](https://github.com/CrispStrobe/crispbasic/pull/66)

### Cowgol source-to-Wasm

Cowgol source can now run or download as a WASI console command or a
Brickwright canvas application on Scratch stage. Both profiles use the
existing Controller display and Wasm worker. The canvas profile supports
canvas and turtle imports in Controller. It reports when a program asks
for a Circuit or timing callback.

The optional compiler service uses the fork's `scripts/compile-wasm.py`
at `303f8ea80d27953764f274d5ff1ae907d2779431` on Vercel. It compiles through the C
backend and Emscripten, validates the application imports and fixed memory,
and reports the compiler commit and SDK version. The local round trip was
verified with Emscripten 6.0.2-git. The dedicated Linux systemd service
also compiled and executed both profiles with Emscripten 3.1.25 on the
VPS. It warms a private SDK cache during startup and accepts one build
at a time. The VPS service was qualified at
`cd3a20cebc4872c85c71d78d320f0c012e2d08e0`. The two revisions produced
identical application output bytes in the direct compile probes.

In a local compiler-service checkout, set `COWGOL_WASM_SOURCE` to that
clean Cowgol checkout and start the service with
`python3 -m uvicorn cowgol_wasm_service:app --host 127.0.0.1 --port 18790`.
Set `COWGOL_WASM_EMCC` if the SDK compiler
is outside PATH. Build Brickwright with
`BW_COWGOL_APPLICATION_ENDPOINT=http://127.0.0.1:18790/compile` to retain
the normal board compiler routes while adding the two application profiles.
A deployment serving all Cowgol targets from one endpoint can instead
append `wasm32-wasi,wasm32-brickwright` to `BW_COWGOL_HOSTED_TARGETS`.

Run `scripts/verify-code-cowgol-applications.mjs` with the web preview URL
and compile endpoint. It selects and runs both source examples, checks exact
console output and pixels, compares downloaded bytes against the service
response, reopens both artifacts, checks a compiler diagnostic, and stops a
pending build.

The public endpoint for new builds is
`BW_COWGOL_APPLICATION_ENDPOINT=https://brickwright-cowgol-wasm.vercel.app/compile`.
The GitHub Actions variable serves web and native CI builds. The Vercel
Production environment serves new frontend deployments. The webpack
toolchain policy still disables hosted profiles when set to `deny`.
The public HTTPS execution probe returned byte-identical Wasm to the VPS
build for both profiles. The Chromium Code probe passed using the stable
URL directly. The generated deployment URL remains access-controlled.
[Compiler release](https://github.com/CrispStrobe/stc-compiler/pull/32) ·
[Vercel deployment](https://vercel.com/crispstrobes-projects/brickwright-cowgol-wasm/54E6Jao8fApCCyaKwQ42eVjKwG4t)

---

## 1. Decisions (made — do not re-litigate in tasks)

### D1. A cell has two halves, and each half is a fact, not a verdict

For a language **L** and a device **D**, the cell records:

- **native** — L itself runs on D. The artefact is L's own program (a `.py`
  for MicroPython, a `.bas` typed into a BASIC ROM, a `.hex` from a C or ASM
  toolchain). Sub-facts: which toolchain, where it runs (`local` in the
  browser, `hosted` on stc-compiler, or `none` because the chip runs the
  language directly), and whether that artefact reaches the simulator, real
  silicon, or both.
- **lowered** — L is read into the dialect AST and re-emitted as something D
  runs natively. The learner's text does not run; its meaning does. Sub-facts:
  the reader used, the emitter used, and the native cell it lands in.

A cell is therefore one of **native**, **lowered**, or **both**. There is no
"refused" cell. Where a native half is physically impossible, the cell says
`native: null` **with a reason** (`ram`, `flash`, `no-port`, `no-emulator`,
`licence`) and the lowered half carries the load. "Physically impossible" is a
strong claim and every use of it in the table cites the number it rests on.

### D2. The table is data in the code, gated against the code

`overlay/scratch-gui/src/lib/bw-matrix/capabilities.js` is a frozen, versioned
data module. It is hand-authored — some facts (the hosted service's target
list) do not live in this repository — but every fact that *does* live here is
cross-checked by a test that reads the real source:

| fact in the table | checked against |
| --- | --- |
| device ids, groups, `compile`, `emulator` | `DEVICE_GROUPS`, derived beside `DEVICES`; exact transform + rendered UI contracts |
| silicon transport per device | `flashFamily()` and the `flasher.js` exports |
| local vs hosted assembler | `LOCAL_ASM_TARGETS` in `bw-asm/assemble-route.js` |
| local vs hosted C compiler | `LOCAL_TARGETS` in `sdcc-wasm/compiler.js` and `smallerc-wasm/compiler.js` |
| which cores `generateC` emits for | the `_core` selection in `sb3-creator.js` |
| which languages have a reader | the `sb3-creator-*.js` reader modules |
| hosted compile/assemble targets | `docs/generated/hosted-targets.json`, regenerated by `scripts/gen-hosted-targets.mjs` from a stc-compiler checkout (pinned at `79df4b6d`; the derived facts matched the hand read exactly, so the snapshot was accurate) |

A table row that the source contradicts fails the build by name. A table row
that nothing checks is marked `evidence: 'declared'` and rendered with that
label — the reader can see which facts are proven and which are only stated.

### D3. GUI and docs are both derived, never hand-maintained

Two GUI surfaces and one document read the same module:

- **Overall matrix** — a "What runs where?" view reachable from the Code tab's
  device dropdown: languages down, devices across, each cell native/lowered/
  both, with sim and silicon marks.
- **Contextual badge** — beside ▶ Run and ⬇ Deploy, for the *chosen* language
  and device: `native · sim + silicon`, `lowered via C · sim only`, or the
  reason nothing is available. The buttons' enabled state comes from the same
  lookup, so the badge cannot say one thing and the button do another.
- **`docs/generated/LANGUAGE-DEVICE-MATRIX.md`** — generated by
  `scripts/gen-language-device-matrix.mjs`, with `--check` wired into the build
  like the other generators. `docs/CHOOSING-HARDWARE.md` and
  `docs/device-matrix.md` link to it instead of carrying their own tables.

### D4. Native closures are preferred where a permissive runtime exists

Where a chip can run a language natively with a permissively licensed runtime,
we add the native half even though the lowered half already works, because a
learner who wrote Python and sees Python on the board learns something the
lowered path hides. Licences that qualify: MIT, BSD, Apache-2.0, zlib,
MPL-2.0 (file-level). GPL toolchains stay hosted, as they are today.

### D5. Peripheral verbs are a second table, joined to this one

Which parts a program can drive (`lcd print`, `oled pixel`, `set servo`) is
per part × per family, not per language × device, and is owned by the
part-profile lane (§3, Lane P). The matrix cell links to it: a lowered cell
that lands in C on the 8051 inherits the 8051 C driver set. The two tables
are joined by family id and nothing else.

---

## Code when a machine is selected

The Code language row and both language menus use the capability table for
native runtime and deploy reach. Pseudocode remains available for project
conversion. Keep lowerings and other incomplete routes documented in the full
matrix. Returning to Scratch stage restores the general-purpose language tabs
and any available authored drafts. Keep machine-specific BASIC profiles explicit
so Run uses the selected interpreter.

PicoBB, PiccoloBASIC, and [Stefan’s BASIC](https://github.com/slviajero/tinybasic)
each use pinned media-lab UART firmware. Code waits for each interpreter prompt
before sending the next line, and each profile retains its own draft.
PiccoloBASIC uses unnumbered source and labels. Stefan’s BASIC uses line numbers
for jumps and accepts `INPUT` in Controller. Blocks conversion is available
for PicoBB. The Pico BASIC actions in Code download the selected BOOTSEL
firmware and can replace the running interpreter's in-memory listing using a
3.3 V USB-to-UART adapter. Controller stays connected for input and Ctrl+C.
The first connection waits for the selected firmware banner and prompt, so
reset the Pico after choosing the adapter. The BOOTSEL image contains the
interpreter. All three Pico BASIC profiles provide 128 KiB of LittleFS for
named files. PicoBB starts from a preformatted empty filesystem.
Use `SAVE "demo.bas"` and `LOAD "demo.bas"` in Controller. Stefan’s BASIC
lists the files with `CATALOG`. PiccoloBASIC uses `FILES`. Its UART build
formats erased storage on the first file command and preserves a nonblank
partition that it cannot mount.
A simulated rerun preserves that partition. Project files and project history
carry the filesystem data, keyed to the exact firmware and partition layout.
Reopen the project or restore its autosave after restarting Brickwright.

The browser test uses a scripted serial adapter. The host protocol proof drives
the three pinned UF2s in the RP2040 emulator. Physical UART and native desktop
qualification remain open.

## 2. The matrix as measured on 2026-09-05

Read before claiming a task; several cells were wrong in the folklore, and
**two of this plan's own gap claims were stale within the hour it was written**
(N2's assembler, N3's untried boot). Re-check a cell against the tree on the
day you act on it — a gap claim here has a shelf life measured in hours.

Legend: **N** native exists · **L** lowered exists · **n** / **l** closable,
task named · **—** physically out, reason given · `?` needs a measurement.

| language ↓ / device → | 8051 STC | AVR (Uno/Nano/Mega/ATtiny) | RP2040 Pico | STM32F030 | micro:bit / Calliope | 6502 Eater | Z80 bench | 8086 DOS bench | Arcade / PyBadge / SAMD51 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Pseudocode** (the AST) | L via C | L via C | L via MicroPython, and via C for the emulator; the C artefact has no silicon deploy → **l** (L2) | L via C | L via MicroPython | L via C (cc65) and BASIC (`ms`) | L via BASIC (`bbc`); C emitted, no compiler → **l** (N1) | L via 8086 asm, in-browser, and via C (SmallerC, local) | L via PXT TypeScript, hosted; no UF2 → **l** (L4) |
| **Python** | L · native — (MicroPython needs ≥256 KB flash / 16 KB RAM; STC12 has 60 KB / 1.3 KB) | L · native — (ATmega328P 32 KB / 2 KB) | L · **N** MicroPython on silicon (REPL deploy) · sim **n** (N3) | L · native — (F030 16–32 KB flash) | L · **N** MicroPython, sim + silicon | L · native — (no port) | L · native — (no port) | L · native — (no port) | L · **N** CircuitPython on silicon (copy `code.py`) · sim — (no SAMD51 emulator, see CHOOSING-HARDWARE) |
| **JavaScript** | L · native — | L · native — | L · native **n** Kaluma (Apache-2.0) or Espruino (MPL-2.0), silicon (N5) | L · native — (Espruino needs F4-class) | L · native **n** PXT static TypeScript (MIT), the MakeCode path (N5) | L · native — | L · native — | L · native — | L via Arcade TS |
| **C** | **N** local SDCC-WASM + hosted · L | **N** hosted avr-gcc · L — picker `compile: true` (reconciled by T5, 2026-09-05) | **N** hosted bare-metal rp2040, runs in rp2040js · no UF2 deploy from the UI → (L2) | **N** hosted · L | **n** hosted has an `nrf52833` linker script and an ARM *assemble* chain, but no C compile target (N7) | **N** hosted cc65 · L | **N** SDCC `-mz80` hosted, bench ROM (N1 done 2026-09-25) · CP/M `.COM` open | **N** local SmallerC-WASM + the assembler's NASM front end, sim only (N2 done 2026-09-05; `float`/`long` are named edges) | native — sim (no emulator) · silicon **n** low priority |
| **BASIC** | L · native `?` BASIC-52 (N8, investigation) | L · native `?` Tiny BASIC (MIT) on 328P (N8) | L · **N** PicoBB, PiccoloBASIC, and Stefan’s BASIC in rp2040js (UART) | L · native — | L · native — | L · **N** MS BASIC ROM (`ms` profile) | L · **N** BBC BASIC (`bbc` profile) | L · native — (N6 measured: 0/35 GW-BASIC sources assemble, no binary) | L |
| **ASM** | **N** hosted sdas8051 · reader **l** (L1) | **N** hosted avr-gcc · **l** | **N** hosted `rp2040`, runs in rp2040js (N4 done 2026-09-25) · **l** | **N** hosted `stm32f030`, runs in the stm32f0 core (N4) · **l** | **N** hosted `nrf52833`, routed from the ASM tab (N4) · **l** | **N** hosted ca65 · **l** | **N** hosted sdasz80 · **l** | **N** local, MASM **and** NASM (auto-detected; a Dialect selector in the ASM tab forces either, 2026-09-05) · **l** (L1 starts here) | native — (no emulator) |
| **MicroPython** (tab) | as Python | as Python | as Python | as Python | as Python | as Python | as Python | as Python | as Python |

**Readers into the AST** (the lowered half's precondition): Pseudocode ✓,
Python ✓ (algorithmic subset + STC12/Arduino/Pico/micro:bit pin idioms),
JavaScript ✓, C ✓ (8051 and Arduino headers), BASIC ✓ (BBC subset),
MicroPython ✓, **ASM ✗** — the only language without one, and the deliberate
asymmetry the ASM tab states. L1 turns that into a partial reader with named
refusals rather than a wall.

**Simulator and silicon per device:**

| device | simulator | real silicon |
| --- | --- | --- |
| 8051 STC | emu8051 | STC ISP over Web Serial (cold power-on) |
| AVR Uno/Nano/328P/168P | avr8js | STK500v1 over Web Serial |
| AVR Mega | avr8js | `flashAvrMega` exists in `flasher.js`; `flashFamily` comment says STK500v2 is unimplemented → contradiction, T2 catches it |
| ATtiny85/88 | attiny models | USBasp over WebUSB |
| RP2040 Pico | rp2040js for raw images and compiled C; **MicroPython firmware panics at boot** — measured, see N3 | MicroPython raw REPL over Web Serial (Python tab); C compiles → `/uf2` → `firmware.uf2` for BOOTSEL (C tab), L2 done |
| STM32F030 | CortexM0Machine (light) + labwired (heavy) | UART bootloader over Web Serial; SWD over CMSIS-DAP (WebUSB) |
| micro:bit / Calliope | MicroPython simulator (iframe) | `.hex` append (uflash format), drag-and-drop; DAPLink WebUSB flash **n** (N9) |
| 6502 Eater | W65C02 bench | 28C256 EEPROM burn over Web Serial |
| Z80 bench | Z80 bench | same EEPROM path |
| 8086 DOS bench | i8086 machine, 646k-vector core | none; `.COM`/`.BIN`/floppy-image export **n** (N10) |
| Arcade / PyBadge / SAMD51 | Arcade game console (translated); **no instruction emulator** | CircuitPython `code.py` **n**; PXT UF2 **n** (L4) |
| Arduboy | avr8js console, runs a `.hex` | out of scope (runs, not programs) |

Four contradictions the table already surfaces, carried as sentinels in
`test/bw-matrix-conformance.test.mjs` until T5 fixes them: the AVR
`compile: false` flag versus a hosted compiler the C tab uses; the Mega
STK500v2 comment versus `flashAvrMega`; `CHOOSING-HARDWARE.md` listing compile
targets as "STC12, Pico, STM32F030" while stc-compiler also builds AVR and
6502; and the ASM tab sending `arduino-uno` / `arduino-nano` / `arduino-mega`
to `/assemble` unmapped, where the service knows only MCU ids (`atmega328p`,
`atmega2560`) — the C tab maps them, the ASM tab does not.

---

## 3. Lanes and tasks

Task granularity is one focused agent session. Every task: claim it in
`LANES.md`, keep `npm run test` green **when the machine allows it** (single
files otherwise — see the load rule in `LANES.md`), add licence entries for any
new dependency to `THIRD-PARTY-NOTICES.md` in the same change, and extend a
verify script rather than writing a prose claim. Every DoD line is mechanically
checkable unless marked *(manual)*.

Work that lands in another repository (stc-compiler, bw-board, sb3-creator) is
a task here too: the lite-side half is "bump the pin and prove the cell", and
the row says which repo the other half lives in.

### Lane T — the truth (owner: lego-ac for T1, T2)

**T1. `bw-matrix/capabilities.js` — the table.**
Depends: —.
Schema v1, frozen: `languages[]`, `devices[]` (id, group, family, sim[],
silicon[]), `cells[lang][device] = {native, lowered}` per D1, each fact
carrying `evidence: 'checked' | 'declared'` and, for `native: null`, a
`reason` from the closed set. Pure data plus three lookups: `cell(lang, dev)`,
`overall()`, `explain(lang, dev)` returning the badge text in EN and DE.
DoD:
- [ ] `test/bw-matrix-schema.test.mjs`: every language and device the GUI
      offers has a cell; every `null` native carries a reason from the set;
      no cell is neither native nor lowered.
- [ ] Mutation proof: removing a cell, inventing a reason, or marking a
      declared fact `checked` each turns a named assertion red.

**T2. Conformance gates — the table cannot lie about this repo.**
Depends: T1.
`test/bw-matrix-conformance.test.mjs` reads the sources listed in D2 and
asserts agreement. `scripts/gen-hosted-targets.mjs` (**built 2026-09-05**)
derives `docs/generated/hosted-targets.json` from a stc-compiler checkout
(`--dir`), parsing the KEYS of `TARGETS`/`AVR_TARGETS`/`ARM_TARGETS`/
`EATER_TARGETS`/`ASSEMBLE_TARGETS` in `app.py` with Python `ast` (refusing by
name if a dict's shape is gone, rather than guessing), recording the checkout's
HEAD sha; it has a `--check` mode and `test/hosted-targets-doc.test.mjs` fails
the build when the snapshot is stale against the checkout. The table's hosted
facts are checked against the snapshot, so a newly-deployed compile/assemble
target turns the conformance gate red by name. A nightly workflow step that
diffs the snapshot against the LIVE service's `/health` target lists (which N1
taught it reports) is the still-to-do half. **The T2 nightly workflow exists since 2026-09-07:
`.github/workflows/nightly-corpus-differential.yml` (T13 put the corpus differential there, its only
execution); the `/health` snapshot diff belongs in that same workflow when it is built — one nightly, not two.**
DoD:
- [ ] The three contradictions in §2 are red on the first run (that is the
      proof the gate bites), then fixed by T5 and green.
- [ ] Flip one `compile` flag in `DEVICE_GROUPS`, one `flashFamily` branch,
      one `LOCAL_ASM_TARGETS` entry: each makes a named assertion red.

**T3. Generated doc.**
Depends: T1.
`scripts/gen-language-device-matrix.mjs` → `docs/generated/LANGUAGE-DEVICE-MATRIX.md`,
`--check` wired into `build.yml` beside `gen:8086-report`. Renders §2's two
tables from the module, marks declared-only facts, and lists the open tasks
per cell by id. `CHOOSING-HARDWARE.md` and `device-matrix.md` replace their
hand tables with a link and keep only the prose.
DoD:
- [x] `npm run gen:matrix:check` green; editing the module without
      regenerating makes it red. (Ticked 2026-09-25: held in unit tests by
      `test/bw-matrix-doc.test.mjs` "the generated matrix document matches the
      table"; checked by hand the same day: `--check` green at `3228b02e9`, and a
      one-string edit to `overlay/scratch-gui/src/lib/bw-matrix/capabilities.js` made it exit 1 "is stale".)
- [ ] No hand-written capability table remains in `docs/*.md` (grep gate for
      the old table headers).

**T4. GUI — overall matrix and contextual badge.**
Depends: T1.
Per D3. Overall view as a modal from the device dropdown; badge beside Run and
Deploy reading `explain(lang, dev)`; both EN and DE; buttons' `disabled`
derived from the same lookup.
DoD:
- [ ] `scripts/verify-matrix-ui.mjs` (playwright): open the modal, count
      cells = languages × devices; select Python + 8051 → badge says lowered
      via C, Deploy enabled; select Python + STM32F030 → badge names the flash
      reason; select ASM + Pico → Assemble disabled with the N4 reason.
- [ ] Bundle: the module is small data, no lazy chunk needed; first-load
      ratchet unchanged (lego-b9's gate).

**T5. Fix what T2 surfaced. DONE 2026-09-05** on branch
`lane/t5-matrix-contradictions` (`8086 coverage testing materials`; branch only,
audited + landed by lego-ac). All five contradictions, each with its sentinel
change in the same commit:
1. AVR `compile: true` for the seven AVR devices, and eater6502 →
   `compile: true, emulator: 'w65c02-bench'` (its shipped engine — the
   `'eater6502'` engine name in the ask was a slip the picker-emulator sentinel
   caught, since picker emulator == matrix engine id). Flipped in DEVICE_GROUPS
   and the matching `dev()`/`avr8` picker fields; the `{contradiction: 'T5'}`
   marker removed from `CELLS.avr.c.native`. z80 stays `compile: false` (awaits
   N1 deploy); arduboy stays `compile: false` (run-.hex console).
2. `flashFamily()` comment reconciled: the Mega's STK500v2 IS implemented
   (`flashAvrMega`) and routes to `avr-mega`, not "unimplemented, falls
   through". Routing unchanged, so the flashFamily sentinels stay green.
3. `CHOOSING-HARDWARE.md` compile-target hand table replaced with a link to the
   generated matrix (T3: no hand-written capability table in docs).
4. `asmTargetForDevice` maps uno/nano → atmega328p, mega → atmega2560 (mirrors
   the C tab's `COMPILE_TARGET`); `KNOWN_UNROUTED_ASM` shrunk to `[]`.
5. STC89C52 kept HOSTED (option b): its matrix override already reads
   `where: 'hosted'`. Promoting it to the local sdcc-wasm needs a RUN of that
   WASM to measure, not done here — inferring it links from its RC sibling would
   be the measure-don't-infer anti-pattern. Documented in CHOOSING-HARDWARE as a
   candidate for a measured local promotion.
DoD: `test/bw-matrix-conformance.test.mjs` 11/11 green; overlay + tracked
`packages/` mirror changed together; the matrix doc regenerated (idempotent —
the changes are picker/marker, not cell values, so the rendered matrix is
unchanged).

**T6. Census snapshot join (`needs` → bw-board census rows). DONE 2026-09-05** (lego-ac).
`scripts/gen-bw-board-census.mjs --dir <bw-board>` runs the PINNED tree's `oracle-census.mjs
--snapshot` (refusing by name when the checkout is not at `vendor-pins.json`'s sha, or when
the tree predates `a9fea52` and has no `--snapshot`) and writes
`docs/generated/bw-board-census.json` (schema 1, 19 rows at `88bbdcf78`); `--check` compares
the STABLE fields (`id, kind, ciAvailable, ci, gates, what`) — `present`/`via` are the box the
census was read on and do not make the snapshot stale. Every `needs` name in `capabilities.js`
is now a census ROW ID (`ucsim-stc`→`emu8051`, `singlesteptests-*`→`*-vectors`,
`labwired`→`labwired-wasm`), gated by `test/bw-board-census.test.mjs` (a name with no row is
red by name; a `service` row must not claim presence). The generated matrix renders each
need beside its tier as **standing** (CI runs it), **recorded** (measured once where present)
or **absent**, plus a table of the census rows the tiers rest on. First finding of the join:
the STM32F030 sim tier 2a rests on `labwired-wasm`, which bw-board's census marks absent and
CI-less — lite's own build fetches the engine and gates on it ("the labwired heavy tier
actually executes"), so the standing check for that cell is lite's, not bw-board's; the doc
now says so instead of showing an unqualified 2a. Refresh on every bw-board pin bump
(`npm run gen:census -- --dir <checkout at the pin>`), and set `BW_BOARD_DIR` to have the
test verify freshness locally. Contract notes kept: `kind: service` rows are reachability,
never probed; the `via` "(under /tmp: …)" suffix is shown verbatim.

**T7. The Code-tab picker is GENERATED from `bw-matrix/capabilities.js`. DONE 2026-09-07** (sim2cx, lego-ac audit/landing).
Lite only. T5 reconciled the picker's device facts against the
table by parsing the JSX of a 4,100-line component (the conformance test's
`pickerCompile`/`pickerEmulator` sentinels) — a gate over text, which is the
species the gate-shapes audit exists to retire. The owner's Codex assessment
([`HISTORY.md`](../HISTORY.md), completed device-picker item, 2026-09-05) reached the same
item independently. The first production derivation landed in `eae510a33`; the
2026-09-07 completion moved that transform beside `DEVICES`, deleted the remaining
JSX-reading picker sentinel, and made both the unit mutation and rendered UI compare
the actual sets. DoD:
- [x] `pseudocode-importer.jsx` imports `DEVICES` (and the picker groups derive
      from `DEVICE_GROUPS`); no device fact is spelled twice.
- [x] The `pickerCompile`/`pickerEmulator` sentinels and every picker JSX-parsing
      assertion in `test/bw-matrix-conformance.test.mjs` are DELETED, replaced
      by a test that the picker renders exactly `DEVICES` (mutation: remove a
      device from the table → the picker loses it → the test says which).
- [x] The badge, the "What runs where" panel and the picker cannot disagree by
      construction; `verify-matrix-ui.mjs` gains one check that the picker's
      option set equals the panel's device set.
- [x] Overlay + tracked `packages/` mirror together; browser gate run read per
      step. N3c and N2c landed before this completion lane; their picker and C/8086
      behavior was preserved on the exact-main replay.

**T8. The GUI shows the verification story, not only the doc. DONE 2026-09-06** (lego-ac).
D3 says GUI and docs derive from one table; until today the generated doc rendered tier and each
oracle's census status (T6) while the panel's sentence (`explain()`) stopped at native/lowered and
reach. Now `scripts/gen-bw-board-census.mjs` also emits `lib/bw-matrix/census-snapshot.js` (the join
fields only — id, kind, present, ciAvailable — never `via`, which is a path on the reading box; gated
identical to the JSON and to its tracked mirror), and `explain()` appends `· tier 2a (emu8051: standing
in bw-board CI)` to a shipped native fact, `· declared, not checked` when evidence is declared, and a
`simulator: <engine> · tier …` clause for the device's shipped engines, in both locales. Gate:
`test/bw-board-census.test.mjs` (module parity, the sentences) and `verify-matrix-ui.mjs` reads the
clause off the C × STC12 cell's title. The five status words: standing (bw-board's CI runs it),
recorded once, oracle absent, service reachability only, no census row (refused in CI by T6).

**T9. The pin-move chain enumerates itself. BUILT 2026-09-07** (lego-b9, `test/pin-move-chain.test.mjs`; measured on main 119d509b3 before landing: 17 non-current vendored-repo shas in 6 files, every one in a history role — LANES.md 10, docs prose 6, the ROM provenance's `lastTouchedBy` field 1 — and ZERO in a file that must carry the pin; all four regenerated documents at d5850e6. Previous-pin half from `git log -p vendor-pins.json` (372 values), refused by name on a shallow checkout; repo-history half from `BW_*_DIR` checkouts or `BW_VENDOR_HISTORY_DIR` bare clones, which build.yml now makes in ~1 s each. Fired live: the previous bw-board pin planted in the capability report → red naming file, line, sha, "the bw-board pin until lite 65abaf2ee (2026-09-07)". Limit stated in the header: a sha assembled from parts is out of a by-name scan's reach.) Original finding: (lego-be's finding while moving bw-board to
cbe310d): a pin bump must regenerate FOUR documents (census snapshot, matrix doc, ROM provenance, the 8086
capability report) and the fourth was found by CI, not by the checklist. Gate: no tracked file may contain a
full 40-hex sha of a bw-board or sb3-creator commit other than the current pins, except files that are HISTORY by
role (LANES, HISTORY, plan and docs prose, test comments); red names the file and the stale sha. Derive the
document set from the gate, do not keep a list of it. Owner-level: it touches every vendor lane.

**T9b. A file sync never moves the pin. BUILT 2026-09-07** (lego-b9; the catch is lego-be's: a scoped
`sync-bw-board.mjs --only <file> --dir <tip>` rewrote vendor-pins.json to the tip inside a one-file sync
commit). `scripts/lib-pin.mjs` refuses a pin move without `--pin`, naming old and new sha, before any sync
writes — every sync that records a pin pre-checks (derived, not listed: five scripts, one more than anyone
had typed), `recordPin` is the backstop, `vendor-forward` passes `--pin`, `--check` is unaffected. Gate:
`test/pin-only-moves-with-flag.test.mjs`, with a live half against env-var checkouts in a throwaway worktree.

**T10. THIRD-PARTY-NOTICES drift. BUILT 2026-09-07** (lego-b9; the owner-visible item from 2026-09-05,
never measured until now). MEASURED on main 45fe94bb7 before the gate: the shipping set derived four ways
(14 npm deps integrate.mjs adds beyond upstream scratch-gui@7a72429, 3 pinned vendored trees + 1 VENDORED
file, 16 ROMs with their manifests, 3 .wasm toolchains + 6 static-placing syncs) against the notices: FIVE
shipped third-party things unnamed — jszip (MIT or GPL-3.0, taken under MIT), skulpt (MIT), lit + @lit/react
(BSD-3-Clause, Google), emu8051 (MIT, Jari Komppa), MicroPython for RP2040 (MIT, fetched into static/ at
build time) — 0 wrong licence strings, 0 stale paths; own code unlisted (BIOS + demo ROMs from bw-board,
flasher.js from stc-compiler, three older demo ROMs) now listed as own. Two questions to the owner, not
gated: the SPDX Apache-2.0 tags on the owner's own virtual-hub files; the SIL-OFL faces from upstream's
scratch-render-fonts. Gate: `scripts/lib/notices-census.mjs` + `test/notices-drift.test.mjs` derive the
set (every static-placing sync now declares `export const NOTICE`), red by name, mutations per source.

**T11. A scanner's skipped set is reported, never silent. BUILT 2026-09-07** (lego-b9; lego-be's proof,
ea's byte). T9's pin-move-chain skipped any file holding a NUL, so for as long as fetch-pinning.test.mjs held
ea's literal NUL the staleness gate said CLEAN while a former bw-board pin (a301937d9, replaced 2026-08-24)
sat on one of its code lines — lego-be proved it both ways by putting the byte back. MEASURED on main: 56
files under test/ and scripts/ walk a tree; the content-based file skips (NUL, missing file, parse failure,
unreadable) and their skipped sets today — pin-move-chain: 4 files, hiding exactly that one pin; fetch-pinning's
own NUL skip: 93 non-source files and 0 source files (the vendored trees are excluded before the read —
lego-be's correction of their own first count of 3), hiding nothing; simulator-driver-controls: 57 examples without a declared
program/circuit, 0 missing, parse failures unknown until reported; aggregate-timeouts: 0 unparsable;
no-dead-overlay-modules: 0 unmirrored; wave-open-defects: examples without a controller (role). Rule: a walk
REPORTS what it skipped, by count and reason, in its own output; `SILENT-SKIP` in audit-gate-shapes names a
guarded continue in a file walk with no report beside it; the walks above now report, and pin-move-chain
judges NUL files like any other.

**C. A doc's name printed as markdown is not a read; the trigger list may not vouch for itself. BUILT 2026-09-07**
(lego-b9; option C of docs/CI-QUEUE-2026-09-07-MAIN.md, lego-ac's ask). This plan was in build.yml's push re-include list
because two generators (`gen-reader-coverage.mjs:171`, `gen-language-device-matrix.mjs:97`) print its name between escaped
backticks inside a template literal — provenance in a report, not a path handed to a read — and doc-triggers counted any
non-comment mention. Five main runs on 2026-09-07 verified plan-only edits (127 runner-min). Found while measuring: the
census scans `.github/`, so the re-include list's own entries were mentions and the test's stale direction could never fire
(GATES thirtieth species); two docs whose readers had left were still listed. Rule: a workflow's trigger entry is not a
mention; a name between escaped backticks is reported (`outputOnlyMentions`), not counted; the stale probe is a doc chosen
at run time. Re-includes 18 → 15. An edit to this file alone now starts no run.

**T14. The CI step census: every workflow step and job runs somewhere the readings can see. BUILT 2026-09-07**
(lego-b9; lego-ac's ask; T13 one level up). MEASURED from the jobs API over 247 runs of all ten workflows, 169 steps: 0 ran in
no run they appeared in; 26 sometimes — 17 skipped once behind a failed build job, the rest trigger/tag/matrix/outcome
conditions by design; the only steps in the file but in no run were younger than the readings (ARM toolchain, Pico
firmware, the new nightly — dispatched once to give it a reading). Rule: `gen-ci-steps.mjs --fetch` writes
docs/generated/ci-step-census.json; `judgeSteps` reddens a workflow with no run, a step in the file at the readings' sha
but in no run, a step or job that appeared and ran in none, unless a dated line under LANES "Steps that run elsewhere"
says where its condition holds; test/ci-step-census.test.mjs proves the shapes by mutation.
**T15. Every relative interactivity limit inside a browser gate is derived, never typed. BUILT 2026-09-07** (lego-b9;
lego-ac's ask after two red main runs on timing literals in one day). MEASURED from the gates' own receipts over 26 main
runs: the Sounds tab's typed 150 ms sat 1.1× above a p95 of 135.7 on a runner with a 5 % spread; the Costume ceiling sat at
its p95 and had been quarantined; P21's 279.2 had 1.84× headroom that was typed, not measured. The distinction: a
relative ceiling is a claim about the runner and is derived — `gen-timing-limits.mjs` writes ceil(p95 of the last 20 green
readings × 1.5) into each gate from docs/generated/browser-timing-readings.json — while the 1000 ms stall detectors, the
100 ms long-task ceilings and the 8086's simulated-pump budget are claims about the code, stay typed, and are recorded
beside the derived ones. Sounds 150 → 203, Costume 449.075 → 674 (un-quarantined), P21 279.2 → 228;
test/browser-timing-limits.test.mjs holds the literals to the readings and proves the mutations.

**T13. The CI skip census: every skipped test points at the one place it executes. BUILT 2026-09-07** (lego-b9;
lego-ac's ask). MEASURED from CI's own TAP over the last 20 green main runs: 21 tests skipped in the unit step (corpus job
0); 18 had never executed in any run they existed in — twelve for the Pico firmware the same workflow fetches one job over,
four for sibling checkouts only a box has, one for BW_BOARD_HEAD_DIR (set nowhere), one for CORPUS_DIFFERENTIAL (set
nowhere), one for a corpus at an absolute box path; three environment-dependent on BW_BOARD_DIR; five files recorded nowhere
as ever having run. Fixed first: the build job fetches the firmware before the unit step (sha-cached, tolerated absent by
name); RETRO_CORPUS_8086_DIR replaces the absolute path; corpus-differential runs nightly in its own workflow. Rule: the
census reporter records each file's skips with reason; check-test-run holds every skip to a pointer in LANES ("Skips that
execute elsewhere": file + verbatim reason → dated box run or a workflow that names the file) and cross-checks the TAP's
`# SKIP` count; `gen-ci-skips.mjs --fetch` writes docs/generated/ci-skip-census.json; test/ci-skip-census.test.mjs holds
readings to pointers and proves the mutations. **T13c (2026-09-07):** the last class-a skip with a fix — the build job
clones bw-board's default-branch tip beside the pin (BW_BOARD_HEAD_DIR, a graph fetch of a moving ref, waived in the fetch
census, tolerated absent by name), so lego-be's absent-by-design proof executes in CI; its pointer is the step.

**T12. Every browser gate's budget is derived from measurement, never typed. BUILT 2026-09-07** (lego-b9;
lego-ac's ask). The per-step `timeout-minutes` of 2026-09-05 were "~3× each step's maximum over the last five
main runs, floor 3, cap 8", written once by hand with the measurement in a trailing comment; a gate added
since carried "4 # new gate; replace with hosted measurements after five runs" and one carried a bare "4".
MEASURED before any budget changed — the last 20 green readings of each of the 49 gate steps across 70
non-cancelled main runs (newest 34126007655, `gh api …/runs/<id>/jobs`, per-step `started_at`→`completed_at`):
31 literals agree with the derivation, **18 sit above it, 0 below**, none provisional. The finding: the
8-minute budgets on "offline linked 8051 assembly listings" (p95 6 s, max 7 s over 70 runs — the 124 s the
2026-09-05 comment cited appears in no run the API still serves, so its run id is unknown) and "Pico
MicroPython simulator Run lights the LED" (p95 11 s, max 12 s; the feared second 180 s poll has not
happened in 20 runs) derive 3; fifteen 4-minute budgets over 14–47 s gates derive 3; the 8086 benchmark
(p95 135 s) derives 7. One correction to what was first reported: the labwired heavy tier's p95 of 166 s
derives ceil(166×3/60) = **9, above the cap of 8** — it was called "exactly 8" from a clamped number. It is
written as the cap with the word CAPPED, the raw derivation, the effective headroom (2.9× p95) and the
sentence that it is the one gate with no headroom above, so a slower runner reds it first. Rule:
`scripts/gen-gate-budgets.mjs` states the derivation once — budget = ceil(p95(last 20 green) × 3 / 60),
floor 3, cap 8, PROVISIONAL with the count below 5 readings — and writes every gate's literal, its comment
("derived: p95 Ns × 3 → N min over N green runs to <run id>; max Ns in run <id>") and its
`BW_STEP_BUDGET_MIN` hand-off; `--fetch` regenerates `docs/generated/browser-gate-readings.json` (never
hand-edited: run ids per reading, each step's all-time max with its run, carried forward when the run ages
out of the scan, so lowering a budget keeps the memory of why it was high); `--check` is the CI form.
`test/browser-gate-budgets.test.mjs` reddens by name when a literal disagrees with its derivation, when a
gate has no readings entry or an entry names a gate that is gone (the pin-move-chain shape: stale by name,
regenerate), when a provisional or capped budget's comment does not say so, and proves the mutations: one
literal edited → red naming the step; the hand-off edited → red naming it; a gate removed from the readings
→ red naming it.

**CI-2. Main's own queue, priced. PROPOSAL 2026-09-07** (lego-b9; lego-ac's ask; owner decides). docs/CI-QUEUE-2026-09-07-MAIN.md:
42 main runs today, wait median 8.5 / p90 27.7 / max 68.6 min; 16 superseded before start (437 runner-min), 31 before end
(640 runner-min after supersession); 55 % of branch queue time was spent behind a superseded main job (part 1: 10 %). Four
options with today's numbers and their evidence cost: cancel-queued-not-started (437 min, one wrong-named red a day),
cancelling group on main (640 min, 31 of 42 verdicts), read-not-mention waiver for docs only printed by generators (127 min,
five plan-only runs, no verdicts), land one at a time (free). No policy changed by this entry.

### Lane N — native halves to add

**N1. Z80 C via SDCC `-mz80`.** Repo: stc-compiler, then lite. **BUILT 2026-09-05** on stc-compiler branch `lane/z80-c-target` (`6e40fb6e`, delegate, audited by lego-ac: 21 new tests, 432 repo tests green, ten mutation proofs). The vendored SDCC 4.0.0 already had the z80 port; what was missing was `share/sdcc/lib/z80` (crt0 + z80.lib), now vendored from the same .deb the fetch script uses. Map: ROM $0000–$7FFF, RAM $8000–$FFFF from `examples/z80-pd-bench/EXPECTED.md`; `--code-loc 0x0200 --data-loc 0x8000`; stock crt0 (jp init at $0000, SP at $0000 so the first push lands at $FFFE). Also fixed: `stages.py` dropped every exported `GR` symbol (affects 8051 too). **DONE 2026-09-25**: merged as stc-compiler #14 (`f1574b0`), deployed (a live compile returns a 32 KB ROM, first byte `C3`); lite half on branch `lane/matrix-n1-n4`: ▶ Run C on Z80 in the C tab (`data-testid="bw-run-c-z80"`, hands the ROM to the bench via `bw-asm-rom-ready`), z80 `pickerCompile: true`, the matrix cells shipped; `test/z80-c-bench.test.mjs` boots the example's program compiled as C and walks the light across `latch1.Q0`–`Q7`. The CP/M `.COM` route is still open (a separate row).
`generateC` already emits a `z80` core (OUT latch on port 0, shadow byte). The
hosted service assembles Z80 (`sdasz80`, `/assemble`) but has **no Z80 C
target** in `TARGETS`. Add `z80` to `TARGETS` with `sdcc -mz80`,
`sdasz80`/`sdldz80`, a bench linker script (ROM at 0x0000, RAM per the Z80
bench part), Intel HEX out. Lite: device `z80` gains `compile: true`, the
image boots in the Z80 bench.
DoD:
- [ ] stc-compiler test: a blink program for the bench compiles and the hex
      has a reset vector at 0x0000.
- [ ] lite: the existing Z80 bench example runs the compiled image in the
      simulator with the LED toggling (playwright, or a node harness on the
      bench machine).
- [ ] Later, N1b: `sdcc-wasm` rebuilt with the z80 port for a local route.

**N2. 8086 C — connect SmallerC to the assembler that already reads NASM.** Lite only. **DONE 2026-09-05** on `lane/language-device-matrix` (delegate, audited by lego-ac): 5 of 5 corpus programs assemble, `requestCBuild`/`cRouteFor` in `bw-asm/assemble-route.js`, ▶ Run C on 8086 in the C tab, an exit-code leak in the WASM glue fixed; `test/smallerc-to-i8086-asm.test.mjs` prints the tally on every run. Not done: a browser gate (box forbids playwright today), `float` support. **Port-I/O edge (added by the pin·i8086 lane):** SmallerC has no inline asm and no port intrinsic, so the C route supplies two primitives, `bw_outb(port, value)` and `bw_inb(port)`, injected into the image by `compileC8086` ONLY when the compiled body calls them (externs stripped). Their contract is SmallerC's cdecl: 16-bit args pushed right to left (first arg at `[bp+4]`), the caller cleans, a byte result in AX; their bodies are the same `OUT DX, AL` / `IN AL, DX` idiom `pseudocode-8086.js` emits inline. This is what lets emitted C reach the I/O-mapped 8255 (the 6502/Z80 peripherals are memory-mapped and need no such primitive).
`notes/standing-debt.md` §4.6 (formerly ROADMAP.md) says the local assembler "is MASM-dialect and rejects that
output on line 1 (measured 2026-09-04)". **That is stale**: the vendored
`bw-board/i8086-asm.js` carries a source-to-source NASM front end (header line
6, section "The NASM front end", bw-board `df06ddd`, graded byte-identical to
NASM 2.16 on 21 of 31 corpus sources — the rest are `%include` fragments or
constructs NASM itself rejects). What nobody has done is point
`smallerc-wasm`'s output at it. Measure that first; then wire the C tab for
`i8086` to SmallerC → local assembler → DOS bench, and correct the
`smallerc-wasm/compiler.js` header and §4.6.
DoD:
- [ ] `test/smallerc-to-i8086-asm.test.mjs`: every program the SmallerC tests
      already compile assembles through the NASM front end; every failure is
      a named construct, not a parse error on line 1.
- [ ] lite: C `main(){ puts("hi"); }` for `i8086` compiles and assembles
      locally, zero network requests, prints on the DOS bench (playwright).
- [ ] §4.6's exclusion of `smallerc-wasm/compiler.js` is removed because it
      now has a caller; `no-dead-overlay-modules` stays green.

**N2b. The 8086 C route cannot compile a numeric variable. DONE 2026-09-07 (step 2 landed 3d84eef62; the 16-bit model is the contract, N2c carries `wait`)** (found on P2's adc attempt).
SmallerC's tiny model (.COM) has no `long`, and generateC types EVERY Scratch number as `static long`, so
`set myvar to 5` fails at the compiler with "Unexpected token long": no i8086 C program that stores a value
compiles today; pin and shiftOut passed only because they use no numeric variable. The C × 8086 cell
over-claims until this is named. Order (worker): (1) a lite test proving the failure by name; the route
REFUSES before the compiler with a learner-actionable sentence; the cell note names the edge and this id;
the corpus count of programs excluded on i8086. **Exclusion rule, exact:** a program is blocked on i8086 iff generateC emits `static long` for it, which it does for any STORED number — pin and shift-register programs, which store none, compile (`repeat N` and `repeat until <cond>` too: their counter/condition store no long). **Step 1 landed 2026-09-07** (worker): `test/i8086-c-long-ceiling` pins SmallerC's "Unexpected token long" and the route's by-name refusal (`cUsesLong`, before the compiler); the C×8086 note in `capabilities.js` names the edge and N2b. **Corpus measured 2026-09-07** (worker): over 300 property-based programs retargeted to i8086, **8 of the 33 that get past the verb choke are blocked by the long rule** (all 8 by a single numeric variable); 25 compile; the other 267 are refused by the choke FIRST (they use verbs i8086 has not implemented — analog, pwm, motor, tone, servo, displays), which merely HIDES the ceiling. Device-independent (a numeric variable emits `static long` on every device), the REACH is **177 of 300 (59%)** programs store a number — 107 by a single variable, 60 by two, 10 by three-or-more — and each becomes long-blocked the moment its verbs gain an i8086 branch. The shipped bare-metal examples store numbers too. So: **8 of 33 admitted today, 177 of 300 as the choke lifts.** The `static long` grep is mechanical; x/y are sprite coordinates and emit no long, so they are excluded by construction.

**SmallerC long-in-.COM probe (bounded, 2026-09-07): NO — not via a flag.** `smallerc-wasm/compiler.js` compiles with `-seg16`, which `cgx86.c` makes 16-bit (`SizeOfWord = 2`) with **no 32-bit integer type** — smlrc's parser rejects `long` there (confirmed: "Unexpected token long"). The same binary DOES emit 32-bit code, but only WITHOUT `-seg16` (its huge/flat models), and those produce `.EXE`/flat images, not the tiny `.COM` the DOS bench `loadCom`s. So `long` and the `.COM` output are a mutually-exclusive codegen choice, not a runtime flag: a `long`-in-`.COM` would need either a SmallerC source patch giving `-seg16` a 32-bit type, or a 32-bit-model bench + loader — both larger than option (b). This confirms the lean below: build **(b)**, the emitter int-16 model with refuse-by-name. (2) The fix chosen by measurement between a SmallerC model
or flag that provides a 32-bit long in a .COM and an i8086-specific numeric model in the emitter (int-16
with the range stated, or an emulated two-word long), each costed by the corpus pass count it buys; then
built upstream with golden tests for every other family. Two constraints: a number that does not fit the
chosen model is REFUSED at compile time by name, never wrapped silently (the silent-tone species); and the
acceptance test is the existing differential — the ASM lowering (`pseudocode-8086.js` has its own numeric
model) and the C route must agree on the bench for every admitted program, and a width disagreement is a
finding to name, not to paper over.

**Step 2 DONE 2026-09-07 (lego-ac), route (b) as measured.** Upstream sb3-creator `365bf18` (+ `5d17288`, a
gate-integrity waiver that had been red since 62b96b7): generateC gets a per-core scalar type — `cIntType()`,
`int` on i8086, `long` everywhere else — for variables and the task-mode REPEAT statics; a literal or initial
value outside **-32768..32767** REFUSES the whole program by name (the literal and the range in the sentence,
never wrapped: `cI16Check` collects, generateC refuses); the emitted header states the width AND that run-time
overflow wraps at 16 bits. Goldens captured from the emitter BEFORE the change for 8051/avr/arm/6502 prove no
other family moved a byte (`test/i8086-int16-model`). Lite pin 414e8ef → 5d17288; the route carries the
emitter's own refusal sentence through by name (`emitterRefusal`: a verb without an i8086 branch or a number
past 16 bits used to reach the learner as "the compiler produced no assembly"), refuses HOST C by name (a
program with no PIN/PART line gets a desktop program from generateC whatever its DEVICE line says), and keeps
`cUsesLong` as defence in depth. **Acceptance, the differential** (`test/numeric-i8086-differential`): C and ASM
leave identical 8255 state for a numeric program that fits 16 bits (arithmetic, comparison, REPEAT, division);
a literal past 16 bits is REFUSED by C and ADMITTED by ASM; run-time overflow (30000 + 5000) lights DIFFERENT
pins — C wraps to -30536, ASM holds 35000 — asserted BY VALUE so widening either side is noticed. **The width
disagreement is named, not papered over:** the two routes have two contracts, 16-bit int and 32-bit pairs, both
stated at their source. **Reach, measured over the 280 gallery programs** (`scripts/measure-i8086-numeric-reach.mjs
--examples <sb3-creator>/examples --compile`, retargeting through the 8051 pin pool because the retargeter has no
i8086 entry): 131 refused by the retargeter (no hardware declarations, or a part the pool lacks), 113 refused by
the verb choke (delay 104, adc 41, print 26, devices 20, oled 9, pwm 8, tone 7, now 6 — `wait` is the choke
king, N2c below), 31 become HOST C (string, micro:bit and SPIKE programs), **5 emit and compile with SmallerC,
up from 3** (gained: arduino-02-blink-without-delay, arduino-02-debounce — both store a number), **0 refused by
the int-16 model**: no gallery program stores a literal past 16 bits. The worker's 8-of-33 / 177-of-300 figures
were over a property-based corpus and stand as the reach as the choke lifts.

**N2c. Literal `wait` on the single-script 8086 C route. DONE 2026-09-07 (landed `3d5676c3a`; status corrected 2026-09-25, see LANES.md N2c row)** (bwcx; upstream
promoted through `2a0280e`, exact-head CI `34111516415`). Measurement corrected both premises in the old task.
Single-script ASM does **not** use the PIT: `pseudocode-8086.js` emits `INT 15h/AH=86h` with `CX:DX`
microseconds, and the DOS bench advances exact machine time without spending one instruction per elapsed
cycle. The bench PIT is unwired from an IRQ and is fed at the 5 MHz CPU rate, so treating it as the PC's
1.193182 MHz PIT would make every duration **4.19× wrong**; a calibrated busy loop would instead burn the
host CPU this roadmap is reducing. The C route therefore declares `bw_delay_ms(unsigned ms)` and
`compileC8086` injects a cdecl adapter only when SmallerC actually calls it: 16×16 `MUL` converts
milliseconds to `CX:DX`, then the adapter enters the same `INT 15h/86h` service as ASM.

The admitted contract is deliberately narrow and executable: a literal single-script wait from **0 through
65535 ms** emits; a negative, non-finite or longer literal refuses the whole program by name before its
word-sized argument can wrap. A computed/reporter wait also refuses by name — `(pause * 1000)` would overflow
as signed int before an unsigned cast, so a comment asking the caller to stay in range was rejected during
audit. Multi-script timing remains refused through the existing `now` choke and is a separate scheduler lane.
At N2c's exact `2a0280e` pin, the 280-program pass reported **44 emit (up from 5, +39)**, 73 retain another verb choke, 31 are HOST C,
131 are retarget-refused, and one computed wait reaches this new named refusal; 120 programs contain a literal
wait and two contain a computed one. Thus the old “104 need only delay” shorthand was false: 104 choke reasons
mentioned delay, but many of those programs also require another unimplemented verb. The first hosted Node 22
consumer run compiled **42 of 44** and named the two failures: `11-toggle-button` and `26-debounce`. Both had
become reachable only because `wait` no longer choked them, exposing the old i8086 toggle fallback's deliberate
non-lvalue token (`BW_I8255:led1`). The bounded upstream repair XORs the mapped 8255 shadow and writes it through
`bw_outb`; exact C covers ports A/B/C, four non-i8086 byte goldens prevent cross-family drift, removing the branch
leaks the invalid token again, and upstream exact-head CI is green. The Lite consumer now compares complete
C-vs-ASM 8255 state after one and two active-low toggles. That historical pin did emit and compile 44/44 on
hosted Node 22. The later `c8791ee` complete-lowering defence proved two of those were false compiles:
`arduino-02-blink-without-delay` and `arduino-02-debounce` used timer-derived operands emitted as commented zero.
Current honest pre-print reach is therefore **42**, not 44; the old receipt remains labeled with its exact pin
rather than rewritten. Separately, the wait differential compares the added 50 ms in
emulated cycles (not PIT ticks); removing the DOS interrupt or helper is mutation-proven red.

**N2d. Narrow 8086 C numeric output. DONE 2026-09-07 (landed `cc1dd0a43`; status corrected 2026-09-25, see LANES.md N2d row).** The deterministic post-production v4 census
(`scripts/measure-i8086-print-reach.mjs`) keeps source occurrence, parsed opcode and current emitted output
separate. Across
the exact 280-program gallery it finds **83 output operations in 41 programs**: 27 literal-text operations
in 17 programs and 56 numeric/computed operations in 38 programs, with 14 programs in both groups. All are
`print`; the corpus has zero `say` and zero `say for seconds`. Current disposition is 15 HOST C, 22 refused,
**four emitted**, and zero comment-only. Five unsafe print values are structurally named: smoothing's
numeric-list provenance, string-addition's `operator_join`, three text-mode programs including crystal-ball,
whose branches also depend on warned `pick random`. Seventeen terminally retain another feature choke; the
overlap remains ADC 20, `now` 3, tone 1 and PWM 1. There is no hypothetical removed-print-choke field left.

Upstream admits signed-16 numeric print only and refuses literal text, string, unknown and list-derived values
by name. Lite injects `bw_print_num(int)` only when called; its cdecl adapter prints sign and decimal digits
through DOS `INT 21h/AH=02h`, then explicit CRLF. The DOS differential compares complete C/ASM `screenText`
arrays for all four gallery gains and -32768/-1/0/32767, with an independent `1` oracle for every gallery row
and state-change retaining semantic `!=`. Initializer `INT16_MIN`, missing-helper, commented-zero and CRLF
mutations are red; unused code contains no helper. The broad census now has structural terminal buckets:
131 retarget refusals, 31 HOST C, 61 remaining feature chokes, five print refusals, five complete-lowering
refusals, one computed-wait refusal and **46 emitted**. The safety correction is N2c **44 → 42**, then N2d
**42 → 46**; all 46 must compile on hosted Node 22. `say for seconds` remains refused because it has no corpus
evidence and couples output with scheduler semantics.

**N2e. Bounded numeric lists on the 8086 C route. DONE 2026-09-08 (landed `dec11a41f`, run `34206351591`; see PLAN.md "N2e" and the LANES.md N2e row; status corrected 2026-09-25). The text below is the original task statement.** `arduino-03-smoothing` is the first measured
candidate. This is not a print-helper patch: it needs prefix-safe per-list declarations and storage, a proved
capacity/memory ceiling, numeric initial/write provenance, delete/add/replace/item semantics with Scratch's
one-based bounds, SmallerC compilation, `.COM` size/stack evidence, live C-vs-ASM behavior, and unchanged
other-family goldens. No silent saturation, dropped write, or commented-zero read may count as support.

**N2f. Random-dependent literal output on the 8086 C route. DONE 2026-09-08 (landed `c77563dbf`, run `34224675820`; see notes/milestone-0-correctness.md (formerly ROADMAP.md) Track 1 and the LANES.md "N2f production" row; status corrected 2026-09-25). The text below is the original task statement.** Literal DOS output by itself has zero
honest corpus reach: the crystal-ball candidate routes every print through control flow fed by unsupported
`pick random`. A future lane must define bounded random semantics and prove its branch/output differential before
adding the text helper; warned zero is not a random implementation.

**N3. MicroPython on the Pico, in the simulator.** **MEASURED 2026-09-05, premise inverted**
(delegate, verified independently by lego-ac): MicroPython v1.22.2 **boots to a working REPL**
in rp2040js with the clean-room bootrom — `print(1+1)` answers `2` over the raw-REPL protocol
`pico-repl.js` already speaks. The panic recorded in `rp2040-bootrom.js` was a probe artefact:
the old probe entered at the image's reset vector and skipped boot stage 2, which is what writes
VTOR; the real assert was `irq_set_exclusive_handler` on spinlock 9, and spinlock 20 was read by
`panic()` afterwards. Addresses resolved to pico-sdk functions in `docs/PICO-MICROPYTHON-BOOT.md`;
`scripts/probe-pico-micropython.mjs` reproduces every step; `test/pico-micropython-boot.test.mjs`
(4 tests, named skip without the cached firmware).
**The real gap:** the flash filesystem. Five bootrom table entries (`IF`/`EX`/`FC`/`RE`/`RP`)
miss and the SDK calls the null result, so `deployMainPy` gets `ENODEV`. Fix written and
measured as `docs/bw-board-rp2040-bootrom-flash-funcs.patch` — it belongs in **bw-board**
`src/rp2040-bootrom.js` (vendored here), not in lite.
Remaining, in order:
- [x] N3a (upstream half): landed in bw-board — flash ROM functions `be02550`, reviewed by a
      second session that re-ran the oracle in both directions; `bootFromFlash(image)` on the
      adapter `ff744c5`.
- [x] N3a (lite half): **UNBLOCKED 2026-09-05** — bw-board pin 547bb4e → `88bbdcf78` landed
      (lego-be, `lane/bwboard-pin-0a779af`, audited by lego-ac): `rp2040-bootrom.js` with the five flash
      ROM functions and `rp2040js-adapter.js` with `bootFromFlash(image)` are now vendored, plus the
      i8086/i8259/ne2000/cga-card files and `target-kinds.js` (upstream RESTORED the leaf at `0a779af`,
      so the three import paths and the `bw-debug-target-kinds` chunk are unchanged; the hazard above
      did not materialise). Done with `--only` (six files, not the other twenty-two), the vendor
      allow-list extended by name, and the three-way sync guard PASSED rather than overridden.
      Bisect on the way: `c843708be` carried upstream `71cc1ca`'s double opcode fetch after a prefix,
      caught only by lite's `test/i8086-performance-regressions.test.mjs`; fixed upstream (`88bbdcf`),
      lite's assertion stays as the consumer's proof. N3b (`deployMainPy` via `bootFromFlash`) and
      N3c (the Pico deploy button) are now plain lite work; T7 lands before N3c.
- [x] N3b: `bootFromFlash(image)` on the rp2040js adapter, bw-board `ff744c5` (a second session;
      2/2 tests, stage-2 stub proves execution from flash base). Reaches lite with the pin bump.
- [x] N3c: **DONE 2026-09-06** (delegate `8086 coverage testing materials`, audited by lego-ac, six CI
      rounds read per step). The Python tab's ▶ Run for the Pico boots MicroPython v1.22.2 in rp2040js
      (`scripts/sync-pico-micropython.mjs`, sha256-pinned, served from `static/pico-micropython/`, never
      committed, census row `content-hash`) and runs the program over the SAME `createPicoRepl` and the
      same raw-REPL handshake (`startProgramOnRepl`, shared by the node oracle and the browser seam).
      The persistence seam (run-live in the sim because `machine.reset()` froze rp2040js, N3c-1) lasted
      one day: the owner closed N3c-1 on 2026-09-06 (bw-board `435599c` adds `onResetRequest` at the
      watchdog boundary; lite pins there and replaces the whole SoC per reset epoch, `pico-sim-epoch.js`),
      so the sim Run uses `deployMainPy` again like silicon, the reset refusal is gone, and a program
      may call `machine.reset()`; a missing firmware asset is still refused by name. `resolveNetlist` moved to
      `lib/bw-board/resolve-netlist.js` (one truth, two callers). Gates: `test/pico-micropython-gpio`
      (node oracle: GP25 toggles), `verify-pico-micropython.mjs` execute + absent in the browser job, each
      with its own timeout and a transition trail in its failure output. What the trail found, in order:
      the gate never switched to the Python tab; the program was typed into the FRIENDLY REPL before raw
      mode (its echo in the CDC tail was the tell); then raw mode entered but no OK — 1122 bytes left the
      host in 5 writes and the device received only the first 64-byte packet per write
      (`cdc.js onEndpointRead` drains one packet per poll). Fix: ≤64-byte packets, drained between,
      Ctrl-D as its own packet; tx == rx == 1122, GP25 high (run 34022076259). The rp2040js sim engine
      now carries `'py'` in the matrix.

**N4. ARM assembly, hosted — extend the chain that exists.** Repo: stc-compiler, then lite. **stc-compiler half BUILT 2026-09-05** on branch `lane/arm-assemble-rp2040-stm32f030` (`a45ba77`, a second session): `rp2040` (cortex-m0plus, `pico-sram.ld`) and `stm32f030` (cortex-m0, `stm32f030-flash.ld`) beside `nrf52833` in the three maps the arm branch reads; router verified end to end (68 and 84 bytes of Intel HEX), 41/41 in `test_assemble.py`, each assertion mutation-proven. **DONE 2026-09-25**: merged as stc-compiler #13 (`11393d6`), deployed (live: 260 B stm32f030, 170 B rp2040); lite half on `lane/matrix-n1-n4`: `asmTargetForDevice` maps pico/rp2040 → `rp2040` and microbit/calliopemini → `nrf52833`, and ▶ Assemble & run hands the image to the debugger (`lib/bw-asm/arm-image.js`: Intel HEX → flash image at `0x08000000` for stm32f0, SRAM at `0x20000000` for rp2040js). `test/arm-asm-run.test.mjs`: PA5 toggles on the stm32f0 and GP25 on the rp2040js.
`ASSEMBLE_TARGETS` already routes `nrf52833` through `arm-none-eabi-gcc -x
assembler-with-cpp` with `nrf52833.ld`. Add `rp2040` (`pico-sram.ld`) and
`stm32f030` (`stm32f030-flash.ld`) to the same map. Lite: `asmTargetForDevice`
maps the three devices; the ASM tab's status line says hosted.
DoD: an `.s` that toggles a GPIO assembles for `stm32f030` and runs on the
light tier; the micro:bit ASM tab reaches `nrf52833` (today's routing is
measured first — the map may already cover it).

**N5. JavaScript native on Pico and micro:bit.** Investigation then build. **INVESTIGATED 2026-09-06**
(delegate `8086 coverage testing materials`, `docs/PICO-KALUMA-BOOT.md`, `scripts/probe-pico-kaluma.mjs`,
UF2 sha256-pinned, census row `content-hash`): Kaluma 1.2.1 (Apache-2.0; 1.3+ dropped the RP2040) BOOTS
behind the clean-room bootrom (CDC at instruction 946,123, REPL prompt at 1,175,086, ~0.6 s wall) and
runs JavaScript live through the same run-live seam (one extra: its ANSI line editor emits `ESC[6n` and
blocks until answered). The first GPIO call HANGS: `pinMode(25, OUTPUT)` busy-loops in the bootrom's
`rom_table_lookup` from LR 0x1000463f with a null lookup result used as a base pointer — the same shape
as MicroPython's flash-funcs gap (N3a). **(CORRECTED 2026-09-17: this hang is ALREADY FIXED at lite's pin, not merely upstream. The one-byte fix is bw-board `64354e8` — an ANCESTOR of our pin `76877a2`, with `rom[0x13] = 0x01` present in the pinned tree at line 2202 — so N5's hang does NOT stand for lite's current pin. An earlier version of this pointer cited `64850bc` and called the fix 17 commits ahead; `64850bc` is the docs-lane close, not the fix. See the corrected N11a note below.)** Licence ledger: Kaluma/JerryScript/CMSIS Apache-2.0, pico-sdk
and littlefs BSD-3, TinyUSB MIT; a shipped UF2 would need the Apache NOTICE and attributions.
Recommendation: buildable through the existing seam, BLOCKED on one bootrom entry; the JS·Pico cell
does not flip until a blink is observed. **N5-1 (2026-09-06):** the ROM code is `'SF'` (0x4653), the bootrom's single-precision SOFT-FLOAT
table (RP2040 datasheet §2.8.3.1.2, a data-table lookup), which the clean-room bootrom leaves EMPTY by
construction because MicroPython never uses it; Kaluma routes JS Numbers through pico_float, caches a
null-derived operator pointer and calls it via `blx r3` at 0x10020760. Independent proof without a
disassembler: `2.5+1.0` evaluates to 0 in the REPL while integer arithmetic is right. So the bw-board
task is not a stub: a real soft-float jump table (clean-room, at least the operators Kaluma's number
path uses), DoD `probe-pico-kaluma.mjs --eval` shows 3.5 and `--blink` drives GP25. The micro:bit half (PXT static TypeScript) is DEFERRED: the real compiler
is reachable only as makecode.microbit.org (network) or by vendoring PXT + CODAL + toolchain.
Pico: Kaluma (Apache-2.0) firmware + its REPL `.load` protocol, mirroring the
MicroPython deploy; micro:bit: PXT static TypeScript (MIT), the compiler
MakeCode itself uses, hosted. Both silicon-first; Pico sim rides N3's boot
path if Kaluma boots in rp2040js.
DoD (investigation): a doc with the boot measurement and licence ledger;
(build): a blink in JS deploys and runs on a real Pico *(manual, recorded)*.

**N6. BASIC native on the 8086 bench.** Investigation. **DONE 2026-09-05, result `native: null`** (a second session, bw-board branch `lane/gw-basic-investigation` `eb19f21`, `docs/GW-BASIC-ON-THE-BENCH.md`): 0 of 35 GW-BASIC (MIT, 2020) sources assemble through `i8086-asm.js` — refusals are MASM's assembly-language layer (COMMENT 19, EXTRN 8, IF1 4, PUBLIC 2, 18 unexpanded macros) plus the unreleased OEM layer the README warns about; the assembler is a single-module subset by design. Unlike the 6502's MS BASIC ROM and the Z80's BBC BASIC image there is no redistributable binary to boot, so the cell is null with that cite, not open.
GW-BASIC's 2020 MIT source is 8088 assembly for MASM; the bench has a MASM
assembler. Measure whether it assembles and boots on the DOS bench; if not,
list what is missing. Alternative candidates must be permissively licensed.
DoD: a doc with the measurement; a LANES row if it turns into a build.

**N7. C on the micro:bit.** Repo: stc-compiler, then lite.
stc-compiler has `nrf52833.ld` and an ARM *assemble* chain for it, but no
`nrf52833` entry in the C compile targets (checked at `79df4b6d`, see
`docs/generated/hosted-targets.json`). Add the compile target beside `rp2040`
and `stm32f030` in `ARM_TARGETS` (bare-metal, `.hex` out), then offer it in
lite: the micro:bit's cell gains a native C half, silicon via the same
drag-and-drop; no simulator (the MicroPython simulator does not run arbitrary
ARM code) — the badge says so.
DoD: the hosted snapshot lists `nrf52833` under compile; the C tab compiles a
blink for it; the matrix cell reads `native · silicon only`.

**N8. BASIC on 8-bit MCUs.** Investigation, low priority.
BASIC-52 on the 8052-class STC parts and a permissively licensed Tiny BASIC on
the ATmega328P. Measure RAM/ROM fit and licence; decide.

**N9. micro:bit flashing over WebUSB (DAPLink). DONE 2026-09-06** (delegate `8086 coverage testing materials`, audited by lego-ac): `flashDaplinkMicrobit` in `lib/flasher.js` reuses the CMSIS-DAP + SWD transport `flashSwdStm32` uses, halts the core, reads FICR.INFO.PART and refuses any part but the nRF52833 by name, then drives the NVMC (READY 0x4001E400, CONFIG 0x4001E504, ERASEPAGE 0x4001E508, 4 KiB pages; Product Specification §4.4/§4.8 cited in the header, no vendor library); `test/microbit-daplink-flash.test.mjs` replays the DAP protocol on a mock USBDevice and asserts the exact halt/erase/program/reset sequence (a bent register is red). The "⚡ flash the micro:bit" button (`bw-microbit-flash-webusb`) appears only when `navigator.usb` exists, asks for the board before the file, and refuses by name; `daplink-webusb` ships for the micro:bit only (the Calliope mini is a different SoC the flasher refuses), tier 3, **declared on hardware, measured on a mock DAP** — no board in the fleet. `verify-microbit-flash.mjs` (light shard) proves the present-and-refusing and absent cases by the status text. Run 34027908454: both browser legs green.
`flashSwdStm32` already speaks CMSIS-DAP over WebUSB; the micro:bit's
interface chip is DAPLink. Add the nRF52833 flash algorithm and a button
beside "⬇ .hex for the board".
DoD: mock-DAP unit test of the algorithm; real-board flash *(manual, recorded)*.

**N10. 8086 artefact export. DONE 2026-09-06** (delegate `8086 coverage testing materials`, audited by lego-ac): the Code tab exports the assembled `.COM` (the assembler's exact bytes) and a bootable 1.44M `.img` whose boot sector loads it at CS:0100 and installs a ~200-byte INT 21h stub for the four DOS functions the back end emits (`lib/bw-asm/i8086-floppy.js`); `test/i8086-export.test.mjs` boots the image in lite's vendored machine with the shipped BIOS and reads the program's output off the CGA (a zeroed boot sector is red); the second-emulator check is DECLARED by name (`$V86_DIR`, no box has v86); the i8086 device carries `tx('export', ['com','img'])`, tier 2c; `verify-i8086-export.mjs` (light shard) judges the downloaded artefacts. Run 34025910042: both browser legs green.
`.COM` and a bootable floppy image (`.img`) download for real hardware or
other emulators; not a flash transport, an export. The matrix cell reads
`silicon: export only`.
DoD: the exported `.COM` runs under a second emulator the developer has
(oracle-style, not shipped).

**N3d. The Pico sim's NODE-ORACLE transport did not drain the device CDC RX buffer — a large program truncated
in silence. CLOSED 2026-09-07** (found on P3 part 1). A physical Pico empties its USB-CDC host→device FIFO by
EXECUTING while the host writes; the emulated device only advances when something drives it. `pico-repl.js`'s
`writeChunked` drains between 64-byte packets IFF the transport implements `drain()` — and only ONE of the two
transports did: the shipped BROWSER transport (`pico-sim-run.js`) has `drain()` (it yields an rAF frame so the
pump consumes the packet); the node ORACLE transport (`scripts/probe-pico-micropython.mjs`, a test/probe seam,
NOT shipped) did not. Without a drain every packet piles into the 512-byte `txFIFO` with no stepping between,
and past 512 `FIFO.push` DROPS SILENTLY (an `if (used < length)` guard, no signal), so the raw-REPL never sees
the whole program and its OK never arrives.

The earlier sentence here — "the shipped N3c very likely fails silently on any program past one buffer" — was a
PREDICTION, and measurement REFUTED it. Running a ~1.2 KB generated program through both seams showed the
shipped browser path drains and runs it fine; only the node oracle, which lacked `drain()`, timed out. So the
defect was in the oracle, not the shipped browser N3c, and the fix is one method on the node transport with
`pico-repl.js` and every shipped file untouched — the refutation, not the original prediction, is the finding.
Done (worker, `scripts/probe-pico-micropython.mjs` + `test/pico-sim-transport-drain.test.mjs`): (1) measured —
the node oracle failed on 1235 B and the txFIFO caps at exactly `TX_FIFO_SIZE` = 512 (overshoot dropped without
a signal); (2) `drain()` added to the node transport — it pumps the machine until `txFIFO` is empty (the drain
observable in the test), the threshold read from rp2040js's own `TX_FIFO_SIZE`; (3) a >buffer program now runs
live through the node oracle, green ONLY with the drain, and P3's differential runs the FULL `.py` on the same
branch; (4) mutation: hide `drain()` (exactly the pre-fix transport) and the same program times out naming the
OK-wait. Raw-paste mode upstream (the `pico-repl.js` protocol) is a follow-on only if a future program outgrows
the chunked-drain path.

**N11. A local rp2040 C compiler in the browser. OPEN 2026-09-07, unclaimed, owner-level** (found on P3 part 1).
So the P3 differential's C side is EXECUTED, not parsed. Today `LOCAL_C_TARGETS = {i8086}` (only SmallerC is
local); the Pico C route is `hosted`, unusable in a CI differential — which is why P3 part 1 parses the C and
anchors the parse to rp2040js instead of running it. Candidates to COST, not to pick: a Thumb-1 back end for
SmallerC (not present); chibicc or tcc ARM targets. DoD: the same P3 differential with the C side executed on
rp2040js.

**COSTED 2026-09-07** (worker; measured on the box, not built — N11 stays OPEN). The wall every small-compiler
candidate hits is the target: the RP2040 is a dual **Cortex-M0+, ARMv6-M, Thumb-ONLY** core (no A32/ARM mode),
so a candidate must emit ARMv6-M Thumb or it faults on the first instruction. And the DoD is a NODE/CI ORACLE
context — the P3 differential is a node test — not the shipped browser button, which splits the question into
two independent doors. The boot/exec half is already DONE and reused: `scripts/probe-pico-micropython.mjs`'s
`parseUF2` + `createPicoMachine` boot and step ARM Thumb (from N3/N3d). What every door still needs beyond a
compiler is (B) freestanding link glue — a Cortex-M vector table (initial SP + reset→main), a linker script
placing `.text` at flash `0x10000000`, producing an ELF/UF2 rp2040js loads; the P3 pin program needs no libc,
only the SIO/IO_BANK0 MMIO writes the differential already anchors.

**DOOR 1 — a real ARM compiler as a CI-side ORACLE (cheapest, reaches the DoD).** MEASURED ON THIS BOX:
`arm-none-eabi-gcc -Os -ffreestanding -nostdlib -mcpu=cortex-m0plus -mthumb` compiles a GP25 SIO stub to pure
ARMv6-M Thumb (16-bit `movs/ldr/lsls/str/b.n` only, all M0-legal), storing to exactly `0xd0000024` (OE_SET),
`0xd0000014` (OUT_SET), `0xd0000018` (OUT_CLR) — the SAME addresses the P3 anchor reads from rp2040js — with no
external assembler (gcc's integrated pipeline). `clang --target=thumbv6m-none-eabi` compiles the same stub too.
Licence: gcc is GPL and REFUSED for adoption, but the differential is an oracle, and by the reasoning ROADMAP
§3.8.2b already states for ia16-gcc ("a GPL compiler does not affect the binaries it emits") it is licence-clean
here; `clang` (Apache-2.0 w/ LLVM exception) is permissive and could later ship. Remaining cost: only (B) above
plus wiring into the differential with a by-name skip when the toolchain is absent (like the firmware skip).
Modest — days, not a compiler-writing project.

**DOOR 2 — clang/LLVM compiled to WASM, for the SHIPPED in-browser button (correct but heavy).** The ONLY
toolchain that emits correct Cortex-M0 Thumb AND runs in the browser, with an integrated assembler + lld (no
external `as`/`ld`). Apache-2.0, vendorable. Cost: a clang+lld WASM build is ~15–40 MB — an order of magnitude
past SmallerC's ~0.5 MB or sdcc-wasm's few MB, paid as a lazy chunk only by someone compiling Pico C. "Local,
but not small." Independent of the differential.

**NON-DOORS (measured out, so the plan's first candidates are answered).** *SmallerC*: has NO ARM back end at
all — the vendored dist is `smlrc`/`smlrpp` (x86 `cgx86.c`; its backends are x86/MIPS/TR3200). A "Thumb-1 back
end" is a from-scratch code generator PLUS a Thumb assembler (`i8086-asm.js` is x86-only) — a research project,
not wiring; BSD-2 licence is fine, the effort is the problem. *tcc*: its ARM back end emits A32 (ARMv4/v5), NOT
Thumb, nothing for ARMv6-M — Cortex-M0+ cannot execute A32, so it faults; LGPL-2.1 (oracle-OK, awkward to bundle
as WASM). Out without a new Thumb back end, same wall as SmallerC. *sdcc* (this repo's 8051 local compiler,
confirmed `-mmcs51` only): targets 8-bit MCUs, no ARM Cortex-M. *chibicc* (x86-64, shells to `as`/`ld`) and
*cproc+QBE* (x86-64/aarch64/riscv64, no 32-bit ARMv6-M): out.

**Verdict (measured, NOT picked): the DoD is reachable CHEAPLY via Door 1** — the compiler half is proven on the
box and licence-clean as an oracle, the exec harness exists, only the freestanding glue + wiring remain. The
shipped local button (Door 2) is the expensive, separate goal. Every small-local-compiler candidate is out
because the RP2040 is Thumb-only ARMv6-M and none of them target it. Follow-on when claimed: build Door 1's glue,
compile the pin program, and run it on rp2040js so the P3 differential EXECUTES the C side (a wrong emitter
address then faults or mismatches at runtime, not just against the anchor).

**N11a. Door 1 built — the P3 differential's C side is now EXECUTED. DONE 2026-09-07** (worker). generateC's
Pico output turned out to be ALREADY freestanding — its own header says "Freestanding Cortex-M0+: no SDK, no
headers", it reaches the hardware through raw `BW_MMIO` macros, and it is written for this emulator ("this build
runs without a bootrom, so do it here"; "the emulator fast-forwards the sleep"). So the glue is small
(`scripts/build-pico-c-image.mjs`): an INITIAL boot vector (SP + reset→a shim that zeroes .bss and calls the
emitted `main`) and a linker script placing `.text`/`.rodata` in flash at 0x10000000 (the boot vector at
0x10000100 = the harness's VECTOR_TABLE) and `.bss` in SRAM; arm-none-eabi-gcc compiles, objcopy flattens, and
the result is packed as an RP2040 UF2 that the EXISTING boot harness's `parseUF2` decodes and `createPicoMachine`
runs with `entry: 'vector'` — which jumps straight at the boot vector, so the clean-room bootrom is never touched
(a freestanding pin program makes no ROM calls, dodging the Kaluma `rom_table_lookup` wall). It is an ORACLE for
the emitted C's GPIO logic, not a silicon stage-2 boot claim. The P3 differential (`test/p3-pin-c-mpy-differential`)
now runs BOTH routes at the same board boundary: GP25 output high→low and GP14 input, identical between the
compiled C and the live MicroPython. A mutation — flip the GP25 SIO output mask to GP24 in the emitted C — makes
the compiled program stop driving GP25, and the runtime differential reddens naming GP25. THE CI SPLIT, stated
plainly: CI executes the C and fires the mutation; the two-runtime C-vs-MicroPython comparison needs the
firmware, which the build job does not carry — a deliberate scope edge, not a skipped gate. Toolchain: the box's
arm-none-eabi-gcc locally; in CI the sha-pinned ARM GNU 13.2.rel1
(`scripts/sync-arm-toolchain.mjs`, content-hash — verified byte-for-byte before extract, `--version` asserted
after, declared in `test/fetch-pinning.test.mjs`, cached by sha, own 8-min timeout — measured in CI at 29 s cold
(cache miss: fetch + sha256 + xz extract of 171 MB) and ~4 s warm (cache-hit restore), well inside the budget),
fetched only in the job that
runs the differential; the executed-C legs SKIP BY NAME when no toolchain is present, and the static anchor still
runs everywhere, so the C side is never left with no gate. **N11 (the SHIPPED in-browser button = Door 2,
clang→WASM ~15–40 MB) stays OPEN** — N11a is the CI-differential oracle, not the offline compiler.

**N11a — the "dodging the `rom_table_lookup` wall" premise is dead AT LITE'S PIN, 2026-09-17
(corrected — an earlier version of this note got the scope wrong).** The sentence above justifies
`entry: 'vector'` two ways — "the clean-room bootrom is never touched" AND "dodging the Kaluma
`rom_table_lookup` wall". The second half rests on N5's finding that the first GPIO call HANGS in
`rom_table_lookup` from `0x1000463f`. That wall is **gone, and gone at our own pin**, not merely
upstream.

**The fix, and where it sits.** bw-board `64354e8` ("the bootrom version byte is at 0x13, and it was
zero") sets `rom[0x13] = 0x01`; it is an **ancestor of lite's pin `76877a2`** (GitHub `compare`:
`behind_by 0`), and the byte is present in the pinned tree at line 2202. Measured at a detached
worktree at exactly `76877a2`, Kaluma 1.2.1: `pinMode(25, OUTPUT); digitalWrite(25, HIGH)` returns
undefined, GP25 final value 1, `outputEnable` true, zero jumps to address zero. So N5's hang is fixed
at our current pin. The one-byte cause: with the version byte zero, pico-sdk's shim-table initialiser
took its "old bootrom" leg and left 31 of 32 double-precision operator pointers null; the first GPIO
call went through a null pointer into the ROM's zeros.

**The correction, recorded as such.** An earlier version of this note (PRs #144/#145) said the fix
"landed upstream AFTER our pin, not in our tree yet" and that "N5's hang stands for lite's current pin
until the pin crosses `64850bc`". That was **wrong**. `64850bc` is the docs-lane close (it touches only
`LANES.md`/`ROADMAP.md`); I compared the pin against it instead of against the fix `64354e8`, got a
true "17 commits ahead", and drew a conclusion — *the fix is not in our tree* — the measurement never
supported, because I never checked what `64850bc` actually changed. That is the exact failure this
section is about: a correct measurement whose conclusion acquires a scope it has not earned. Routed and
re-measured by lego-a4 at the pinned tree; verified here (`rom[0x13]`, the ancestry, and the two shas'
contents).

**What this changes, and what it does not.** `entry: 'vector'` STAYS — for the ISOLATION reason the
first half already states: a compiled-C oracle must not reach the hardware through OUR ROM, or the
oracle and the thing under test share a failure mode. That holds whether or not the ROM works. It is a
**different** reason from "the bootrom would hang", and the two exclude different Door 2 designs — and
because the wall is gone **at our pin**, a Door 2 that boots a compiled image THROUGH the bootrom is
genuinely open, not blocked (subject to the flash-entry limit below, which is a separate question).

**One limit, kept visible — and now narrowed on one half, not closed.** `--blink` sends a REPL line
and watches `gpio[25]`; it does NOT load a program, so it drives the hardware through the same
run-live seam already measured, not through a distinct loaded-image entry. **Narrowed 2026-09-17**
(bw-board `b8faec5`, verified 19 commits ahead of our pin `76877a2` — still upstream, not in lite's
tree, and a DIFFERENT commit from the version-byte fix `64354e8`, which IS pinned): `test/rp2040-bootrom-guest-abi.test.mjs` loads a 24-halfword Thumb
program into SRAM that performs the documented ROM sequence itself — reads the u16 at `0x16`, reads
`rom_table_lookup` at `0x18`, `blx`-es it with the `'SF'` code, loads an entry and `blx`-es that —
reaches every fixed-point conversion and agrees with `Math.fround`; a mutation asking for `'XF'`
misses the lookup and the guest publishes 0 through the null slide, so the lookup is load-bearing.
That closes *can a loaded program use this ROM's ABI at all* — **yes, from SRAM through the
documented lookup**. It does NOT close *a compiled C image boots through the bootrom*: that guest is
hand-written Thumb entered at RAM_START, not an image entering via the flash boot path, and this
ROM's reset vector still goes to a spin. So the **flash-entry half is still UNMEASURED** — if Door 2
ever stops jumping past the bootrom and boots an image the flash way, that path has no evidence
behind it and still wants its own lane.

### Lane L — lowered halves to add or complete

**N12. RISC-V from the dialect. PARTIAL 2026-12-03.** Pseudocode has a
hosted GCC console profile for output, variables, comparisons and loops.
The twelve fixtures compile and run on the RV32IMA SoC with exact console
output and exit status. The remaining Python, JavaScript, BASIC and
MicroPython cells require a supported reader and a verified RISC-V lowering.
DoD: for each source dialect, qualify an edited program through Code Run
and green flag with exact output, verify the reader refuses unsupported
constructs, and promote the corresponding matrix path only after it passes.

**N13. ESP8266 C on the hosted service. DONE 2026-10-15.** The esp8266
column joined with sb3-creator's DEVICE ESP8266 back end and bw-board's
`esp8266` debug kind (2026-10-14), with its C cell open until the service
deployed the target. `gen-hosted-targets.mjs` now reads stc-compiler's
optional `ESP8266_TARGETS` (test/hosted-targets-esp8266.test.mjs, on
fixtures); the snapshot was refreshed against the deployed source e21b64c
(which also brought the STM32G030/F103 compile and assemble targets, as the
generator produced them); the ESP8266 C cell and its lowered paths are
shipped and the picker compiles it. The ESP8266 ASM cell stays open: the
ASM tab has no LX106 assembler route.

**L1. ASM reader with named refusals.** Owner: lego-ac. **v1 LANDED 2026-09-05** (`ea305f40f`) (`lib/bw-asm/asm-8086-to-pseudocode.js`, `test/asm-8086-to-pseudocode.test.mjs`): the emitter's own shapes for the 8086 — the DX:AX stack-machine expression stream, the three comparison templates, and/or/not, set/change/say/print/wait/wait until/repeat/repeat until/if/if-else/forever/stop — read back and re-lower to byte-identical assembly over a five-program corpus; hand-written assembly (every fixture in `examples-i8086.js`) refused as foreign, the scheduler form refused with its script count, pins/ports/displays/tone/PWM/keypad/broadcast/say-for-secs refused by feature name; census (after the scheduler form and the pin family landed on the same branch) 29 lifted / 1 refused / 10 unprobed of 40 anchors, and the lifted set may only grow. Pins and ports read back with declarations synthesised from their use; ACTIVE LOW is not recoverable from the bytes and is warned about (the bytes are identical either way); an INPUT nothing reads is a named refusal because the 8255 control word could not be re-derived. The scheduler form reads back one WHEN per task. The ASM tab's To blocks is wired for the 8086 in source mode. Four mutations proven red. Not yet: keypad, displays, tone, PWM, broadcast, say-for-secs. **Re-scoped:** the 8051 half of L1 is not needed — the only 8051 assembly Brickwright produces is a compiler listing of C that the C tab already reads back; hand-written 8051 assembly is foreign by the same rule as hand-written 8086 assembly.
Lifting, not decompilation: recognise (a) the shapes our own lowering emits
(8086 from `pseudocode-8086.js`, 8051 from SDCC listings of `generateC`
output) and (b) straight-line and single-loop hand-written programs per ISA.
Everything else becomes a `; ASM: <line>` comment plus a warning, the BASIC
reader's doctrine. Start with 8086 (the local assembler already produces a
parse) and 8051.
DoD:
- [ ] Round-trip: every `bw-asm/examples-i8086.js` program lowered by
      `pseudocode-8086.js` reads back to pseudocode that re-lowers to the
      same bytes.
- [ ] A program outside the subset produces N warnings and zero silent drops
      (a counting test on a fixture set).
- [ ] The ASM tab gains "To blocks" with the refusal count in the status
      line; the "deliberate asymmetry" note is replaced by the truthful one.

**L2. Pico C: the silicon half. DONE 2026-09-05** on branch `lane/l2-pico-uf2`
(branch only, for lego-ac's audit).
The C tab already compiles bare-metal RP2040 hosted and runs it in rp2040js
(the device blurb says so, and `compile: true` is correct). Deploy routed the
Pico to MicroPython only. Added: the deploy route branches on artefact kind —
`device === 'pico' && lang === 'c'` → `deployPicoUf2()`, which POSTs the C
source to hosted `/compile` (target `rp2040`, `format: 'bin'`), wraps the bin
with hosted `/uf2` (origin `0x20000000`, the SRAM layout the rp2040 target
links and the sim runs), and offers `firmware.uf2` with a BOOTSEL instruction
(EN/DE). The Python tab still routes to the REPL (`deployToPico`). The matrix
`uf2-bootsel-download` transport flips OPEN→shipped with `flashFamily: null`
(it is dispatched by artefact kind in the handler, not the flasher map) and a
note naming the handler; reach auto-computes (C → uf2, transport accepts uf2)
so the C·Pico and ASM·Pico cells now read `sim + silicon`.
DoD: `test/bw-matrix-conformance.test.mjs` — a node contract test greps the
importer to prove the route sends pico+C to `deployPicoUf2()` and that the
handler reads the C buffer and takes the `/uf2` path (so the cell's `checked`
evidence is earned, not asserted). A browser gate (playwright: C tab → offers
`firmware.uf2`; Python tab → still the REPL) remains for when the box allows
playwright — the same limitation N2 records.
**Audit note (lego-ac):** the transport ships with `tier: '3'`. The UF2 wraps the SRAM-linked bin (origin `0x20000000`, `ENTRY(main)`, no vector table) that rp2040js runs; whether the RP2040 bootrom boots such a RAM-resident UF2 on a real Pico is unmeasured, and a flash-resident image with boot2 is the follow-up. The reach column shows silicon because the route exists; the tier says how little is known about it.

**L3. Reader coverage audit. DONE 2026-09-05** on branch
`lane/l3-reader-coverage` (branch only, for lego-ac's audit).
Premise correction, measured before building: the per-language source files the
task imagined (Arduino `.ino`, Pico/micro:bit `.py`, BBC `.bas`) do NOT exist in
the tree — python/js/basic/micropython are EMIT targets, not input. So coverage
is measured two ways, both from in-tree sources: **round-trip** (each of the
~130 device-tagged `program.bw` is parsed, emitted to the language, and read
back — the honest half of the lowered column) for python/js/c/basic/micropython,
and **native** (fed straight to the reader) for the 8086 lifter (11 in-tree MASM
programs) and the two oracle `.c` fixtures. Three outcomes, not two: **clean**,
**degraded** (parsed but a construct was kept as a placeholder — the silent loss
a mapped/refused ratio hides), **refused**. Refusal and degradation reasons are
bucketed by construct. `scripts/gen-reader-coverage.mjs` (+ `--check`) →
`docs/generated/READER-COVERAGE.md`; `scripts/reader-coverage-fixtures.mjs`
assembles the corpus (SB3 creator + emitters resolve from the INTEGRATED tree,
readers and the corpus from `overlay/`). The external 525-program Amey Thakur
corpus (`I8086_CORPUS`, MIT) is named as a larger asm input, not folded into the
committed figures, so the doc is CI-reproducible.
DoD: `test/reader-coverage-doc.test.mjs` runs the `--check` through the
`test/*.test.mjs` glob in CI; it asserts the doc is CURRENT and carries the
three-outcome structure, and asserts NO coverage floor — the numbers are printed,
never a threshold. First run: 45% of round-trips clean, micropython degrades on
100% (its reader keeps the emitted scheduler as grey blocks), and a real reader
bug surfaced (python/js refuse a `<` operator in two 8051 programs) — filed as
data. Every one of those findings was then fixed; the chain is recorded in
**L3 findings acted on** below.

**L4. Arcade lowered to a UF2.** Investigation then build.
`bw_arcade.py` emits PXT TypeScript; the PXT compiler (MIT) can produce a
UF2 for PyBadge. Measure whether it runs hosted — and measure the right limit:
the package ceiling is 5 GB, while **writable `/tmp` is ~525 MB and holds the
installed dependencies too** (`docs/device-matrix.md`, and `docs/TANG-NANO.md`
§5.1 for how that was found). If not, name the alternative.
DoD (investigation): doc with the measurement.

#### L3 findings acted on

The audit named the losses; each was then fixed in the vendored reader/emitter
(`sb3-creator`; lite consumes by pin bump). All branch-only, measured against the
129-program round-trip corpus, mutation-proved. The chain, in order, with the
emit → read → emit idempotence count after each — the naming fixes hold the count
while turning a silent loss into a named degraded row:

| sha | what it fixed | measured effect |
| --- | --- | --- |
| `eb5b286` | bitwise/shift (`<< >> & \| ^ ~`) the python & js readers refused | 2 programs refused → clean: READER-COVERAGE 301 → 303 clean, 20 → 14 refused |
| `db4096e` | MicroPython runtime skip — the reader was reading the emitted `_run` scheduler back as the program | every runtime grey block gone; degraded column collapses to genuine learner constructs; idempotence **0** |
| `a56f400` | body fidelity: wait (`yield int(N*1000)`), change-by, print double-wrap, readPin quoting | touches 105 / 27 / 33 / 37 programs; idempotence 0 → **7** |
| `ff0ee1e` | `pass # pin`: a dropped pin write → a named degraded comment | 77 programs name a loss that was silent (idempotence held at 7) |
| `a701a5f` | condition lift: `_eq(a,b)` → `(a = b)`, and `while not` double-negation | idempotence 7 → **9** |
| `fe60f4c` | STC pin-read loss named (guardrail: the table was not in the emit, so do not invent one) | 35 programs name the loss (idempotence held at 9) |
| `eb876ba` | STC driver + pin table emitted (Part A) and reader synthesises `PIN` from it, writes routed through the driver (Part B) | idempotence 9 → **27** |
| `fdd9d7d` | counted `repeat N` (`for _ in range`) and bodyless `wait until` | repeat: 18 programs, +6; wait: 4 programs, +2; idempotence 27 → **37** |

**Executability gate** (`sb3-creator test/micropython-executable.test.mjs`, new
with `eb876ba`): every `_stc*` name a program uses must be DEFINED in the same
output, or it NameErrors on the board. Measured over the L3 corpus: **38 → 0
undefined names**, 0 grammar-parse failures. It caught a write-only registration
gap the idempotence count alone would have missed.

The arc is **idempotence 0 → 37 of 129**. The remaining tail, each small and
measurable later: device verbs still grey-blocked (display / oled / radio, the
biggest bucket), helper/import ordering, and multi-WHEN scripts (the reader lifts
one and names the rest). `READER-COVERAGE.md` regenerates on the pin bump as the
proof.

### Lane U — the example journey, from owner-reported defects (2026-09-07)

Four defects reported by the owner. **Measured on `b3648ffc7` before any of them
was touched**, because two were described in terms that turned out not to match
the code, and one of my own first readings was wrong.

**U1-1. An STC89 pick renders an STC12 board.** `resolveExampleBench`
(`lib/example-bench.js:9`) is NOT the culprit: given a target with no matching
bench it returns an explicit `error`, and every caller stops on it
(`circuit-tab.jsx:1320`, `pseudocode-importer.jsx:2165` and `:3003`). So the
refusal path is sound. The stale board comes from the OTHER order: load the
example first — the authored `files.circuit` is seated — then pick the device in
the Code tab. The program retargets there; **nothing re-resolves the bench**, so
the authored board stays under a program that is no longer its own. The comment
at `circuit-tab.jsx:1200` records the intent — "the example's device wins;
retargeting stays available afterwards in the Code tab" — and the second half is
what leaves the board behind. `examples/03-night-light` has benches for
stc12/stc15/arduino*/pico/stm32 and none for stc89, which is why that pairing
shows it.

**U1-2. The catalog annotates by a device chosen later.** `deviceCompatReason`
(`ExamplesBrowser.jsx:591`, used at `:430`) and `catalogNeeds`
(`pseudocode-importer.jsx:3451`, "Benötigt: …" / "Needs: …") both key on the
CURRENT device. The owner's point is an ordering one: the device is chosen after
the example, so a pre-selected device must not narrow or annotate the catalog.

**U1-3. An (i) beside the project name — and the anchor already exists.** My
first measurement said no anchor existed because nothing in `circuit-tab.jsx` or
`CircuitDesigner.jsx` shows an example title. That was the wrong place to look:
**loading an example overwrites the PROJECT NAME**, the user-editable field in
the top row centre (`circuit-tab.jsx:475` publishes `pendingExampleTitle` through
`onSetProjectTitle` once the create transition settles; the field is
`ProjectTitleInput`, `menu-bar.jsx:700`). So the example's name is already there,
in a field the user can also edit — which is exactly why an affordance next to it
needs to say WHICH example, not merely that one is loaded.

Two things already exist and must be reused rather than rebuilt: an (i) button
for the loaded example inside `ExamplesBrowser` (`:319`, state `lastLoaded` at
`:203`, showing title/desc/category), and a full markdown intro renderer with
frontmatter parsing and localised strings (`:24`–`:80`, "About this example" /
"Über dieses Beispiel", `noIntro` fallback), fetching `examples/<dir>/intro.md`.
The gap is that `lastLoaded` is local React state in the catalog panel, so the
menu bar cannot see it. There is a precedent for the signal: `bw-example-bench`
with `window.__bwExampleBench` (`pseudocode-importer.jsx:2188`, `:3086`,
consumed at `circuit-tab.jsx:421`).

**U1-4. The night-light seats a Poti where the program declares a sensor.**
`model/infer-seated.js:151` — `if (dir === 'analog')` seats a `potentiometer`
unconditionally, for EVERY analog pin, with no reference to what the pin is
called or for. `program.bw` declares `PIN ldr = P1.3 ANALOG`. An `ldr` part is
fully supported and seatable today: footprint (`footprints.js:147`), terminals
(`circuit.js:1236`), reseat list (`reseat.js:33`), BOM label "Photoresistor
(LDR)" (`bom.js:70`). **So the generator can already seat the right part and
simply never chooses it.** Reported rather than decided, per the brief: the fix
is either a part hint in the PIN line (`ANALOG LDR`) or name-based inference, and
those differ in kind — a hint is a declaration the author controls, inference is
a guess the generator makes from an identifier. The owner decides.
**U1-4 measured, and the brief's number does not survive contact (2026-09-07).**
The dispatched brief said 29 pins in 25 examples are drawn as a part their own
name contradicts, including buzzers and motors drawn as LEDs. Scanning all
**1,722 vendored bench files** (2,504 seated parts carrying a `declName`), the
real figure is **20 contradictions in 2 examples**, and every one is the same
defect: `ldr` drawn as `potentiometer`, in `03-night-light` and
`16-ldr-bargraph`.

The output-side claims are NOT true of the shipped benches, and this is the
useful part: `09-relay-clicker` seats a real `relay` with an NPN and a flyback
diode, `10-motor-speed` a real `dc_motor` with the same, `60-retro-console` a
real `buzzer`. Those examples have authored circuits and are correct. The
direction-only rule the brief describes is real, but it is
`model/infer-seated.js`, the RUNTIME FALLBACK, which draws only when no authored
bench exists for the chosen device — so it governs LEARNER-WRITTEN programs, not
the gallery. That is where fixing it pays, and it is a different argument from
the one the brief makes.

A first pass at this measurement reported 32, calling twelve `piezo` parts
defects because it applied a `piezo -> buzzer` synonym without first checking
whether the part already WAS what the name said. Agreement is not a
contradiction; the rule now checks derivation before synonyms.

**Both halves are owned upstream, so the fix cannot land here.**
`model/infer-seated.js` is in bw-circuit-ui's vendor manifest (670 entries) and
the benches are synced from sb3-creator. `sync-bw-circuit-ui.mjs` refuses to
sync when a vendored file carries local edits and says why — those patches
belong upstream first — and `sync-examples.mjs --check` exits non-zero on drift.
Editing either here would redden the vendor gates or re-stage the 930000d
incident, where a sync discarded weeks of unupstreamed lite-local work. Neither
upstream is checked out on this host; both are pinned by sha
by the shas in `vendor-pins.json`, which is the authority -- these were quoted inline here and
both had gone stale (the sb3-creator one by several bumps) because nothing gates a sha in prose.

**What lite owns and now does:** `scripts/lib/declared-part-kind.mjs` says what a
declared name asserts — derived first (a name token that IS a footprint kind
wins outright, so the rule grows as upstream adds kinds), then a small stated
synonym table, and `null` when the name asserts nothing, so the generator's
default stands. `sensor` and `heater` deliberately assert nothing: a bare
"sensor" names no part, and there is no heater footprint, so guessing would
invent a circuit — the brief's own fourth condition.
`test/seated-part-matches-declared-name.test.mjs` holds the corpus at exactly 20
and reddens **in both directions**: a new contradiction fails by name and file,
and an upstream FIX fails too ("recorded 10, found 9"), so a repair cannot land
silently and the number cannot rot back. Both mutations fired live against real
benches, not only in-test.

**The upstream fix is written and pushed (2026-09-07).**
`bw-circuit-ui@909c9b3` on `lane/declared-part-kind`: `src/model/declared-part-kind.js`
carries the same derivation, and `infer-seated.js` consults it before the
direction-only branch. Only two-terminal resistive sensors (ldr, ntc,
photodiode) and the buzzer are wired from a name — a motor or relay coil needs
a transistor and a flyback diode, which is what the authored benches draw, and
synthesising a driver from an identifier would be inventing electrical
behaviour, so those keep the LED default and a test pins that as a decision.
85 upstream tests pass; both mutations were fired live. When lego-ac promotes it
and the lite pin bumps, `test/seated-part-matches-declared-name.test.mjs` will
fail with "recorded 10, found 9" — that is the intended signal, and whoever
lowers the number does it in the pin-bump commit with the sha in the message.


### Lane P — peripherals (part profiles), summarised; full detail in its own plan

**Measured 2026-09-06 (P1), 2026-09-07 (P1a, P2; tone corrected to avr-only → 54):** of **147** rendered verb × family cells, **54** are implemented and **93** are
gaps, **19** of them the i8086 column (`pin` and `shiftOut` have i8086 branches; the emitter refuses the rest by name); the emitter stores
FIVE families (`8051 avr arm 6502 z80`; rp2040 renders `≡ arm`, one branch) and a branch that warns or
emits a "no <thing> on this machine" stub is a gap, not a cell (servo/motor/pwm/tone lose their 6502/z80
columns to that rule). 253 part rows: 219 registered device models + 31 built-in kinds + 3 documented but
never registered I2C sensors (ads1115, pcf8591, apds9960); about 20 are programmable from the Code tab, the
rest carry a category reason (passive, instrument, host, dip-surface, analog-only, mechanical, logic,
bus-peripheral — the last is the next lane). `docs/generated/PART-PROFILES.md`.

**P1a. `pin` on i8086 — the first cell of the 8086 column. DONE 2026-09-07** (delegate `8086 coverage
testing materials`, audited by lego-ac). generateC gains `this._core === 'i8086'` branches for cSetPin /
cPinRead through the 8255 on the DOS bench (A/B/C at 60h–62h, control 63h, control word 80h | direction
bits, one shadow byte per port, read-modify-write then OUT — the exact discipline of `pseudocode-8086.js`),
and a post-emission choke point refuses every OTHER verb on i8086 by name, so the gap map stays honest:
**56 of 147**, 20 gaps in the i8086 column. Pure C cannot reach an I/O-mapped port (SmallerC has no inline
asm), so `compileC8086` injects `bw_outb(port, value)` / `bw_inb(port)` — declared in the C tab's note and
N2's edge list with their cdecl contract — ONLY when the body references them (a reference without the
injection fails at assembly by name). Differential test: the C route and the ASM lowering of the same
pseudocode run on the bench and agree on every 8255 latch value AND direction. The emitter branches were
first written into lite's vendored `sb3-creator.js`, then moved to their home: sb3-creator `7952b3152`
(with `i8086-cgen.test.mjs`); the same move for N3c's raw-REPL 64-byte chunking, `ea30b80c`; lite pinned
there, both vendored files byte-identical to upstream, 0 lite-only lines.

**P1. DONE 2026-09-06** (delegate `8086 coverage testing materials`, audited by lego-ac): `lib/bw-parts/profiles.js`
(the table), `scripts/gen-part-profiles.mjs` (derives verb × family from the emitter's own `this._core`
branches, attribution rule in the header, refusal branches excluded), `test/bw-parts-conformance.test.mjs`
(every device model has a profile or a named refusal; verbs both ways; stored matrix == emitter branches;
doc current — each mutation-proved). The chipRefusals() join is declared PARTIAL (clean literals only for
i8237 and ym3812). Originally: one part-profile registry (bus, pin roles, verbs, host families) with a
gate: every part that has a `bw-board` device model has a profile or an
explicit `programmable: false` reason. **P2.** Split C drivers into a
part-specific protocol layer over a family-specific bus layer; the emitter
half-does this already (`shift_out` has four family variants). **MEASURED AND PROVED 2026-09-07**
(delegate `8086 coverage testing materials`, audited by lego-ac; upstream sb3-creator `414e8ef`,
`docs/DRIVER-PROTOCOL-BUS.md`): ~80–103 duplicated protocol lines across families by two counting methods
(motor 46, servo 30, shiftOut 17, adc 10; tone excluded — see below). Done verb by verb, each one protocol
body over per-family bus, emitted C byte-identical (a golden test pins the pre-refactor bytes): `shift_out`
(+ an i8086 bus, the second 8086 cell), `motor` and `servo` (no i8086 cell — no PWM/H-bridge primitive nor a
bench part; motor is net −17 lines, servo net +16 and earns its place by the 30 duplicated copies, not golf).
lite proves shiftOut against the 74HC595 protocol on the bench (waveform, MSB-first reconstruction) since the
ASM bench has no 595 part. **`tone` is NOT a split candidate** and was the lane's sharpest finding: only avr
implements it; its 8051 branch is a "not yet implemented" stub and its arm branch a `(void)freq` no-op, and
`deriveVerbFamilies` was crediting both as cells. A no-op is a refusal, so the attribution rule gained a
third clause (bracket-matched, fixture-tested) that also overrides the 8051 base dialect where a verb's own
8051 branch is a stub — tone becomes avr-only, and the parts matrix corrects **57 → 54 of 147** (tone loses
8051, arm and the rp2040≡arm mirror). Product finding: `set <buzzer> to N hz` compiles to a SILENT no-op on
the STC12 and Pico today — a named 8051 gap now in the matrix row and the C tab's 8051 note. **P2 CLOSED 2026-09-07** (sb3-creator `e2e3f96`,
`docs/DRIVER-PROTOCOL-BUS.md` § "P2 closed"): split where the protocol was real — shiftOut, motor, servo —
removing 111 strict / 93 classified duplicated lines (126 → 15 strict across the multi-variant verbs);
adc's five bodies are different silicon sharing only a signature, measured-not-split; its i8086 driver
was written and reverted because of N2b below. Finding on the way: a byte-sized C parameter makes SmallerC
emit MOVZX (80386), which the 8086 assembler rejects, so scalars widen to `unsigned` (C tab note, both
locales). **P3.**
MicroPython protocol drivers for the same part set, proven by differential
test: emit C and MicroPython for one program, run both against the simulated
part, compare state; implement the `text_line_0` assert kind, which unblocks
the skipped display assertions in the example corpus. **Starting facts (2026-09-07, worker, measurement not
begun):** `sb3-creator-micropython.js` is the READER (MicroPython → blocks); the driver inventory is a question
about the GENERATOR (`generateMicroPython`), so the measurement is generator part-coverage versus generateC
part-coverage over profiles.js's part ids, plus the `text_line_0` skipped-assertion count from the
assert-physics / example-corpus harness; start with the 8255 pin path on the Pico simulator, where the run-live
seam and the GPIO oracle exist. Hold the reader/generator distinction: a rushed premise here is the class of
error P2 and N2b spent their time catching (tone stubs, sprite x/y, the long ceiling). **Measurement landed
2026-09-07** (worker, upstream `docs/MICROPYTHON-DRIVER-COVERAGE.md`): MicroPython (Pico) drives only
pin/pwm/tone/keypad/oled/print — a device verb with no `case` falls to `pass # <opcode>` or `degrade`→0; the
protocol parts P2 split in C (shiftOut, motor, servo) and the bused displays are C-only, so they are P3's
targets. `text_line_0` is unhandled in assert-physics (only `display:`/`interface:`), so 4 text assertions in 3
examples (disp-oled ×2, disp-mono-lcd, disp-lcd) skip. **Part 1 landed 2026-09-07** (worker,
`test/p3-pin-c-mpy-differential`): the C-vs-MicroPython PIN differential on the Pico sim. The MicroPython side
is EXECUTED on rp2040js — the FULL generated program (~1.2 KB, scheduler and self-starting green-flag handler
and all) runs live, observed at the board boundary (setPin: direction + latch). It first ran only the extracted
driver lines because the full program overflowed the sim device; N3d closed on the SAME branch (the node-oracle
transport now drains), so the caveat is gone and the whole `.py` runs. The C side is PARSED, not executed, until a local rp2040 C toolchain (N11), so its
addresses are ANCHORED: every SIO/IO_BANK0 address the emitter names is asserted equal to what rp2040js's own
SIO peripheral decodes (SIO_START + sio.js offsets, read from rp2040js). GP25 output — both drive it high then
low; GP14 input — both configure it as an input. Mutation fired BOTH routes (a mask flipped in the C emitter
output; `Pin(25`→`Pin(24` in the MicroPython) — each reddened naming the pin. The harness is reused as each
C-only part gains its MicroPython driver. **P4.** Reader-side
library whitelist (`LiquidCrystal`, `Adafruit_SSD1306` → verbs) with named
refusals. **P5.** One silicon wire-truth bench per family *(manual, recorded)*.
Each gets its own LANES row when claimed.

**P6 (2026-09-06 — RETRACTED AND CLOSED 2026-09-07).** The browser gate for the
debugger's chip-refusal line drives the Code tab and asserts the one row. Done;
no Machine Loader work was needed.

*What this item originally claimed, and why it was wrong.* It said
`chipRefusals()` had consumers and NO REACHABLE PRODUCER in the UI, because the
ASM tab boots "a chipless DOS bench". **That was wrong.** The DOS bench carries
`ppi1`, `pit1` and `spk`, with its 8255 based at 60h — so its control register is
port **63h**. The gate that failed had written the 8255 mode word to port **03h**,
which is that register on a breadboard based at **zero** (BREADBOARD8086, the
config the unit test uses). The write decoded to nothing, the panel correctly
showed no line, and I read "no rows" as "no chips".

*The shape of the error, which is the part worth keeping.* The bench's own header
comment reads "a different machine, no chips, INT 21h behind a trap page" — it
describes the bench's ORIGINAL shape, and the caller merges declared chips now.
A source comment agreed with a mis-aimed probe, and I reached the wrong
conclusion by reading where probing was two minutes' work. Both ports are named
above so the next reader cannot re-fall into it, and the DOS bench's chip set and
its 8255's base are now pinned in `test/debug-chip-refusal-line.test.mjs` — in
node, at two seconds, rather than as a forty-second browser timeout.

*What survived the retraction.* The no-media route really does boot the XT BIOS
whose only refusal is `pic1`'s, present for four steps out of 1,579,840 while the
8259 init sequence is incomplete and then correctly cleared — measured, and
unaffected. What was wrong was concluding from that one route that no route
works.

**P6a (2026-09-07 — CLOSED).** A browser gate reaches the Machine Loader.

The stop reason was real and narrower than the proposed fixes: all 311 gallery
entries were measured (285 carry circuits), and none contains an 8086/8088;
the palette has no such part either, and `reseatOnto8086` has no UI caller. But
the existing learner path already accepts a circuit file. The gate opens the
Circuit tab, drives File > Open circuit, and uploads the existing complete
`e4-reseated-8086.json` fixture. Build Machine then exposes the landed
`bw-machine-preset-timerdemo` control without a product-source change.

`scripts/verify-machine-loader-rom-control.mjs` clicks that preset and requires
its exact ROM/profile event to cross `bw-machine-media-load` into debug-panel's
`_onMediaLoad`. It records all three states: no bench before Build Machine, a
bench with no collector before media, and an attached collector with no rows
(`empty`) after the runner starts. A fresh-page mutation returns HTTP 404 for
the exact timerdemo ROM; the same success verdict must turn red with `timerdemo
preset fetch failed: HTTP 404`, the visible loader note must name the missing
ROM, and no media event may be dispatched. A second mutation removes the i8086
from a fixture copy and must turn red with `no 8086 on the board`. The gate
proves selection, fetch, dispatch, debugger receipt, and fail-closed reporting.
It does not claim that the timer demo's pixels or interrupt timing are correct;
those remain the individual machine-profile gates' job.

**P7 (2026-09-07, unclaimed — owner-visible reachability gap).** Make an 8086
placeable through the UI, either as a palette part or a shipped example. The P6a
measurement found 0 of 285 example circuits with any 8086/8088 spelling, no
8086/8088 palette entry, and no UI caller of `reseatOnto8086`. A learner can
reach Machine Loader only by opening a prepared JSON circuit today. P6a proves
the loader after that file boundary; it does not close this product route.
**CLOSED 2026-09-07** (worker) with a first-class gallery example, `i8086-blink`:
a standalone `kind:"program"` entry (devices `["i8086"]`, authored `i8086`) whose
circuit is `test/fixtures/reseat/e4-reseated-8086.json` adapted to the gallery
shape (an 8086 + an 8255 PPI + eight LEDs on port B), and whose `program.bw`
blinks one of them (`PIN led = P2.0`) — the intro explains that `P2.1`–`P2.7` are
the rest of the 8255 port and how to drive all eight. Verified: the program
compiles to 8086 machine code, the circuit extracts as an 8086 machine with the
8255, and the example-execution gate RUNS it and asserts the LED toggles (a
broken program reddens it, "0 events, computed nothing observable"). The ROM's
chip select is PROVABLY bound, not merely assumed from a green run:
`test/i8086-blink-rom-select.test.mjs` asserts `extract8086Machine` decodes the
28c256 as a `rom` region at 0xE0000–0xFFFFF only because its select is driven, and
a mutation that drops the `rom86.ceb` wire reddens by name ("rom86.ceb is undriven
— a floating chip select is not a decode"). This matters because the two memory
chips carry DIFFERENT select pins by design — the 62256 SRAM's is `csb`, the
28c256 EEPROM's is `ceb` (bw-board's bus-memory model and all three extractors say
so) — so "normalising" them to one name points a wire at a pin the silicon does
not have, and a single ROM still fetches unselected, which a run-only gate cannot
catch (the exact shape the extraction assertion exists to close). NEW DIVERGENCE
worth its own line: a reseat fixture is bw-board-valid but NOT gallery-netlist-
valid as-is, because the two models disagree about whether a part's inline
`terminals` array may EXCEED the part definition — bw-board tolerates the union
`[csb, ceb, …]` on both chips, the gallery netlist rejects the spurious pin. The
next gallery example built off a reseat fixture will hit this; the fix is to trim
each chip's inline terminals to its own silicon (drop `ceb` from the 62256, `csb`
from the 28c256), leaving the wires untouched. A browser
gate (`verify-example-selector.mjs`) selects i8086 in the device picker — it is a
real `DEVICES`/`DEVICE_GROUP` entry, so it is offered — opens the catalog it
serves, clicks `i8086-blink`, and proves it loads the 8086 program and runs on the
live runtime. The PALETTE half (an i8086/i8255 entry for hand-placement) is a
SEPARATE change: `PartPalette.jsx` is VENDORED from bw-circuit-ui, so those two
`Chips`-section entries go UPSTREAM there (the part data and the capabilities
device already exist upstream; only the palette list omits them) and ride a later
pin bump — not a lite fork. Follow-on P7b: 8086 examples WITH widgets (a VGA one
over `i8086-vga-demo.bin` and a keyboard one over `i8086-keyboard-demo.bin`, each
with a `files.controller` carrying `simplevga`/`keyboard` widgets), modelled on
`eater6502-blink` (the ROM-example shape) and `aurora65-workstation` (the widget
shape).

**Vocabulary source (2026-09-05):** bw-board `I8086Machine.chipRefusals()` (`bfd8b44`, lego-be)
returns `{part, kind, feature, symptom, count}` rows — one per feature a program asked a chip
for that the model does not implement, with a program-visible symptom sentence ("a block copy
programmed through the DMA controller moves nothing and the temporary register reads back
zero"), derived from every chip's refusal ledger by field name and gated so a new ledger cannot
go unread. Two lite consumers, both open now that lite is pinned to `9a770c8` (the debugger line is brickwright-lite-ea's lane, 2026-09-06): the debugger prints one
line per row at halt and on each refusal; P1's part profiles take `part`/`feature` as the
"verb X on part Y is unmodelled" vocabulary instead of inventing their own. Requested
addition before the first consumer: `at` (port or register offset), so a row can point at an
instruction and join a pin/port map.

---

## 4. Milestones

**M1 — Truth (T1–T5).** The GUI shows what runs where, the docs are generated
from the same module, and the three known contradictions are fixed. *Exit:*
`verify:matrix-ui` and `gen:matrix:check` green in CI.

**M2 — Cheap native closures (N1, N2, N4, N7, L2).** Z80 and 8086 gain C;
ARM gains ASM; the micro:bit gains C; the Pico's C path is reachable. *Exit:*
each cell's DoD green; the matrix regenerated.

**M3 — Simulator parity (N3).** Python on the Pico runs in the simulator as
it does on silicon. *Exit:* `verify:pico-micropython` green.

**M4 — The last language gap (L1) and reader truth (L3).** ASM reads back
with counted refusals. *Exit:* L1 DoD green.

**M5 — Investigations decided (N5, N6, N8, L4).** Each ends in a doc with a
measurement and either a build task or a `native: null` reason the table
cites.

**M6 — Peripherals (Lane P)**, sequenced after M1 so the part table joins a
matrix that already exists.

Parallelism: T1 first (everything renders from its schema). Then N1, N2, N3
are independent of each other and of T3/T4, and are the first wave for
delegated agents — N2 first because it is now measurement plus wiring. L1 is the long pole and stays with the owner.

## 5. Non-goals — write refusals, not scope creep

- A Python or JavaScript interpreter on the 8051, AVR, STM32F030, 6502, Z80 or
  8086. The table says `native: null` with the RAM or port reason; lowered
  covers the cell.
- A SAMD51 instruction emulator. Upstream Rust work in labwired; not here.
- Arduino library compatibility in general. Known APIs map to verbs (P4);
  the rest is a named refusal.
- General decompilation. L1 lifts known shapes and says what it did not lift.

## 6. Risks and tripwires

| risk | tripwire | response |
| --- | --- | --- |
| The table drifts from the code | T2 gates, mutation-proven | a red build, by name |
| Hosted service changes under us | nightly snapshot diff (T2) | report, then bump the snapshot deliberately |
| Machine load kills long test runs | `scripts/check-system-load.mjs` | single-file tests; never a full suite on a loaded box |
| A "physically impossible" claim is wrong | every `null` reason cites a number | fix the number, the cell opens |
| Two sessions close the same cell | LANES rows per task id | the row is the lock |
| A check measures a MODEL of the thing (trace, log, cache, proxy, summary), and the defect is silent in the model by construction | the tell: a NEGATIVE result from an instrument built by the same work that would have produced the positive (LANES 13, lego-a4). Three instances on 2026-09-05: `busTrace` vs the `read()` callback (a bare peek is silent in the trace, audible on the bus — lite's `i8086-performance-regressions` caught upstream `71cc1ca` by counting callbacks), run-duration vs job-duration, a vendor guard comparing the incoming file when the question was the old pin | count the thing itself; a fetch-path or bus assertion counts callbacks, never trace rows; a memory dump is a model only while nothing else writes it (an interrupt handler always does) |
| Evidence for a sim cell rests on our own programs | third-party code that predates the emulator: ELKS 0.9.1 boots on the 8086 tier and mounts its root filesystem (bw-board `824d301`, banner at 1.31M instructions, root at 2.36M; BIOS ROM, uPD765, 8237 and 8259 driven together) — tier 2a in spirit, `needs: ['elks-image']`, `ciAvailable: false` (GPL-2, never vendored), so recorded, not standing. The number under the claim: that boot completed with ONE wrong two-sector INT 13h read in 230 (bw-board `915997c`/`dd477a9`, E6.8.8b). Cause identified and reproduced: `rom/bios.asm`'s diskette parameter table declares EOT=9 (a 360K table) while the media are 1.44M (18 sectors/track), so a multi-sector read crossing sector 9 switches heads early — the uPD765 and 8237 models did exactly what they were told, and a device unit test would pass. The MINIX image did not boot for the same reason. FIXED upstream `8064729` (lego-a4): the driver reads the diskette parameter table THROUGH the INT 1Eh vector (making the ROM's documented hook contract true), three tables (360K/1.2M/1.44M), one VERIFY-mode media probe (18, then 15, then 9) after the last refusal in `fd_xfer` — its placement decided by the 64K-boundary test that pins "a refusal costs nothing to undo" — and AH=08h answers the detected geometry. Measured: MINIX 121 reads/21 wrong → 127/0; FAT 230/1 → 230/0; the three tests that pinned 360K behaviour pass untouched; the 1.2M branch is DECLARED, NOT MEASURED (no image). ELKS 0.9.1 now boots from the MINIX image and probes 80/2/18 correctly but does NOT mount root (its FAT driver is tried on a MINIX filesystem: "FAT: Unsupported format"). Still open: CMOS drive type, equipment word, 3F7h data rate (ELKS's df driver reports 360K) | DONE: the 8086 `sim` engine's `needs` carries `elks-image` (renders **recorded**, since GPL-2 keeps it out of bw-board's CI) beside the standing `8086-vectors`; the geometry contract closed upstream in `8064729` and ships in lite's ROM since the pin to `9a770c8`. Tripwires (lego-a4): ask the cheap question first — are the bytes being executed the bytes on the disk; and a subset of a suite chosen by the person changing the behaviour cannot disagree with them — nor can a pattern read off the cases that happened to fail ("odd start sectors" was five odd samples; the predicate was "reaches sector 9", bw-board `5c778ba`) — both are the sample answering instead of the thing, so run the tests that PIN the behaviour, and test the pattern against the cases that passed, before writing a general claim; and a test that pins a COST ("the 8237 was never programmed, so the refusal costs nothing to undo") catches side effects no functional assertion would — keep such tests when they are inconvenient |

## 7. Licence ledger for new runtimes this plan may add

| component | use | licence |
| --- | --- | --- |
| MicroPython firmware (RP2040 UF2) | N3, fetched by sync script | MIT |
| Kaluma | N5 candidate | Apache-2.0 |
| Espruino | N5 candidate | MPL-2.0 |
| PXT (MakeCode compiler) | N5, L4, hosted | MIT |
| GW-BASIC (2020 source) | N6 candidate | MIT |
| SDCC z80 port, arm-none-eabi binutils, cc65 | hosted only | GPL, never bundled |
| NASM | developer oracle for N2 | BSD-2-Clause, not shipped |

### N14 · Portable programs on standalone ZX Spectrum ROMs

Build on the verified 16 KiB SDCC ROM route used by both Spectrum models.
Start with a bounded Pseudocode subset that writes to the ULA framebuffer
and reads the keyboard. Reuse the app's dialect readers to lower supported
Python, JavaScript, BASIC and MicroPython statements through that subset.
Document unmapped APIs and refuse unsupported statements before launch.
For each language, admit a profile only after the Code picker runs the
same authored source on 48K and 128K, with identical expected pixels and
key press/release behavior. Verify that Stop releases the Controller view
and that a second run starts from reset.
