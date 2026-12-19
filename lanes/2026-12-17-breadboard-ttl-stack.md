# Breadboard TTL stack: seat 74LS193 and publish pc115/pc116

- Owner: VPS Claude, integration branch `integration/dec17-coherent`.
- Scope: pulled current sibling mains, merged the five open Brickwright PRs, moved the
  board/circuit pins to current mains, and built the integrated web editor.
- Started the P0 breadboard stack build across siblings:
  - `bw-parts`: re-laid the 74LS193 on its DIP-16 breadboard footprint,
    regenerated its art, added `test/74ls193-pinout.js`, and recorded
    `spec-updates/010-74ls193-breadboard-seating.md`.
  - `bw-circuit-ui`: synchronized the 74LS193 sidecar/art, removed the sibling-pin
    blocker, and added seated stack/CALL/RET regressions in `test/logic-examples.test.js`.
  - `sb3-creator`: published seated `pc115-the-stack` and
    `pc116-call-and-return` examples and refreshed the example-enrolment fixture.

Status: implementation and local tests green in the three sibling branches and
their remote mains; Brickwright adopted the 74LS193 sidecar and enrolled both
seated examples.

Continuation: `bw-board` ENG-11 (`test/m6502-music-workstation.test.mjs`) now
proves the combined W65C02 music workstation decode ($4000 AY, $6000 TMS9918,
$7000 VIA), the 11,000-step reset fixture ($55, 13 glyph pixels, varying PCM vs
the declared 440 Hz model), the VIA key-scan/sequencer row retune, and the A1
MODE and bad-BDIR refusals. `bw-circuit-ui` also adds the flipped RET control-bit
regression to C15.


Another start: `bw-board` `test/z80-text-terminal.test.mjs` now extracts the
Searle bench with an MC6845 at ports $00/$01 (framebuffer live in shared RAM at
$F000), a 74HC244 PS/2 IN buffer at $40, and the ACIA at $80. The original Z80
reset program programs 40 columns (320x200), writes `$41` to `$F000` with the
redistributable FUNSCII font, keeps serial alive, and a PS/2-scanned key lands
in RAM and replaces the glyph. Removing CRTC /CS refuses by pin name. The
shared-RAM rendering approximation and the remaining BBC BASIC fixture are
called out in the test/lane.


`bw-parts` PART-03 is now checked: `test/w65c02-workstation-pinouts.js` maps
all eight CPU data bits to AY `da0-da7` and VDP/VIA `d0-d7`, resolves BDIR/BC1/
BC2/A8/RESET/CLOCK, VDP MODE/both strobes, and VIA selects/CS pins, with a
negative mutation swapping MODE for a strobe. All six workstation sidecars are
seated on breadboard footprints.


ENG-12 is complete in `bw-board`: the Z80 terminal test now also runs the
redistributable rtrussell BBC BASIC (Z80) COM over its CP/M BDOS shim, adds
`10 PRINT 6*7`, and checks `42` appears in the CRTC shared-RAM screen under
the 40-column terminal geometry (skips only when no BBCBASIC.COM sibling is
present; present here).


MUSIC-02 engine proof added to `bw-board/test/m6502-music-workstation.test.mjs`:
a hand-assembled VIA PA0-PA3 active-low piano scans four keys, emits VIA B
note-on/off events without retrigger while held, prioritises simultaneous
keys, falls back on release, retunes AY R0 per row, silences on all-up, and
shows a broken key row leaves the other rows working.


MUSIC-03 engine proof added to `bw-board/test/m6502-music-workstation.test.mjs`:
the workstation ROM silences the AY on reset and waits for a VIA key, then
starts three independent tone voices (440/521/651 Hz); each voice solos and
mutes independently with matching rendered pitch, noise-only channel C with
continuing-decay envelope is checked tick-by-tick against the datasheet
LEVELS/LFSR reference and a same-state reference trace, and system reset
returns to silence and can restart. `AY38912.reset()` also implements hardware
reset.


`bw-parts` PART-04 is now checked: `test/z80-terminal-pinouts.js` verifies the
Z80 text-terminal parts set (Z80, MC6850 ACIA, MC6845 CRTC, 74HC244 input
buffer, 74HC374 output latch and the 9-terminal keyboard module), maps ACIA
`cs2b` and CRTC `csb`/`rsb`, both 74HC244 `/OE` pins, keyboard `d0-d7`/`da`,
and rejects reversed buffer/latch bit order or a missing second buffer enable.
The `ps2` sidecar note and diagram now explicitly identify the parallel
keyboard interface rather than a raw PS/2 socket.


`bw-parts` PART-01 is now recorded in `docs/BREADBOARD-WORKING-SET.md` and
gated by `test/breadboard-working-set.js`: 22 required kinds across the TTL
stack, music workstation and Z80 text terminal, with absent art, absent
seating and unsupported-behavior failure categories, plus byte comparison
against the editor's vendored parts when available. All P0 parts rows
(PART-01 through PART-04) are now complete.


Partial UI-04 progress: `bw-board` MC6845 `videoFrame()` now reports
`fontMissing` whenever the fallback glyph table is in use, and
`bw-circuit-ui` `VdpScreen` shows a visible "FONT ROM MISSING" badge for that
frame (`test/vdp-keyboard.html?missingfont` regression).


ENG-14 is complete in `bw-board`: `test/z80-vdp-extract.test.mjs` proves a
wired Z80 TMS9918 decode at ports $98-$9F with MODE on A0, and the extractor
now carries a 256-bit `selectMask` for every port device into `Z80Machine`
runtime dispatch (all aliases/mirrors, including non-contiguous ones). The old
ACIA $80-$FF window collides with the VDP at $98; moving ACIA /CS2 from ground
to A4 releases $98/$99 and keeps $80/$81, guest writes reach VRAM through all
four register-pair aliases and serial through all eight ACIA aliases, and
legacy fixed-port configs still work without a mask.


App-side UI-04 progress: `sb3-creator` now publishes the seated
`z80-text-terminal` example (Z80 + 28C256 + 62256 + MC6850 at $80-$FF +
MC6845 at $00/$01 with shared RAM $F000 + 74HC244 keyboard buffer at $40 +
9-pin PS/2 module, 40x25x8 geometry, CRT text screen and serial console
controller widgets). Its ROM is generated by `scripts/build-machine-roms.mjs`,
boot-tested in `test/machine-roms-boot.test.mjs`, and the example is enrolled
with its flat twin and enrolment/partition fixtures. Brickwright synced the
example and now supplies the reversed FUNSCII charset to wired Z80 CRTC port
configs in `debug-runner.js`, so the app renders real glyphs rather than the
fallback table. Commits: sb3-creator `5c863fe4`, Brickwright `f819b36ac3`.


App-side UI-03 progress: `sb3-creator` now publishes the seated
`w65c02-music-workstation` example (W65C02 + RAM/ROM + AY-3-8912 at
$4000/$4001 + TMS9918A at $6000/$6001 + W65C22 VIA at $7000-$700F), with a
generated ROM that draws a 13-pixel note, drives VIA B $55 at rest, scans
PA0-PA3 active-low keys, reports $10|key, retunes AY tone A and returns to
$55/silence on release; a VDP screen + hint controller widget exposes arrow/
WASD button input and the debug panel's audio path plays the AY voices.
Covered by `test/machine-roms-boot.test.mjs` and enrolled with flat twin.

Also fixed `bw-board` extraction to ignore board-hole `genPower` wires when
building the net union: the seated examples' generated rail wires had been
unioned into one bogus `[object Object]` net that made VCC/GND disagree and
hid VIA `cs1` pulls on seated circuits. Regression added in
`test/m6502-music-workstation.test.mjs`.


BASE-01 mapping is published in `docs/BREADBOARD-FIXTURES.md` and
`docs/breadboard-fixtures.json`, with `test/breadboard-fixture-map.test.mjs`
gating the three P0 fixtures (TTL-01 pc115-the-stack, MUSIC-01
w65c02-music-workstation, Z80-01 z80-text-terminal): installed pinned
revisions, reset state, measured results, changed-wire expected failures,
named unsupported-mode limits, and SHA-256 freshness for both shipped ROMs so
a stale/hand-edited image cannot display an earlier success.


TTL-01 / ENG-06 completed: the seated `pc115-the-stack` test now removes the
74LS193 UP count clock (pointer stays at 0 and every pop returns the same
stale cell `7`) and removes the 74LS189 `/WE` strobe (pointer advances but
pops read zeros instead of stored values), alongside the existing push/pop
reverse order, wrap, reset and 16-pin seating checks. Marked TTL-01 complete
in Brickwright and ENG-06 complete in bw-board.


UI-02 partial progress: `bw-circuit-ui` now has a pure `describeDecodedMap`
model + `DecodedMapPanel` under Build Machine details, splitting memory and I/O
rows with aliases, unmapped ranges, conflicts/refusals and clickable part
selection; E6/Z5 tests verify reload equivalence, disconnected-select refusal
by terminal, contention address/parts, and stale-map invalidation when the
wiring changes. CircuitDesigner dispatches `bw-machine-invalidated` on edits,
and Brickwright's debug panel tears down the runner/extracted config in
response. Row selection currently highlights the part; pin/net selection and
generic decoder metadata remain for UI-02 completion.


UI-02 is complete in `bw-circuit-ui`: selecting a decoded-map row now
resolves to the part, a preferred select/register pin and its wire/net
through `selectionForDecodedRow`, highlighting the part and wire in the
canvas; memory/I/O maps, aliases, unmapped ranges, conflicts/refusals,
reload equivalence, stale-map invalidation and debug-panel teardown are all
covered by `test/decoded-map.test.js`.


BASE-02 partial: decoded-map contention conflicts are now clickable and
resolve through `selectionForDecodedConflict` to their address, active parts,
and select/register wires/nets (preferring select pins over data lines),
highlighting those parts and the first select wire in the circuit. Covered by
`test/decoded-map.test.js`. Read/write port sharing remains covered by the
bw-board Z80 shared-port test; full generic ENG-01 decoder metadata remains
open.


ENG-16 is complete in `bw-board`: `test/scanned-display-fixture.test.mjs`
builds a 74LS161 + 74HC138 + 28C256 + 8x8 matrix scanned fixture (each column
active for exactly one of eight scan slots, all pixels visible at ~1/8 duty),
proves a reversed row select produces a different frame, verifies an MC6845
glyph-row change updates every referencing cell, and verifies a TileVGA tile
change affects only its own cell.


Roadmap note: the two computer gallery examples currently ship seated
circuits + generated ROMs + controller.json widgets + boot/refusal tests, but
their `program.bw` files are metadata-only and they have no block-extension
or blocks↔C/pseudocode round-trip yet. Added BB-EXAMPLES tasks EX-01..EX-04
to cover executable DEVICE programs/blocks extensions, live controller
widgets and matching faces, source profiles and regenerated artifacts for
`z80-text-terminal` and `w65c02-music-workstation`.


BASE-02 is complete: the decoded-map panel separates memory and I/O maps
(including aliases, unmapped ranges, conflicts and refusals), clicking a row
highlights the part/select pin/wire net, clicking a conflict reveals its
address/active parts/select nets, editing invalidates the old map and tears
down the wired runner, and shared read/write port 0 maps both devices without
a false conflict. Covered by `bw-circuit-ui/test/decoded-map.test.js`.


EX-03 partial: `bw-board` adds a read-only `audio` controller widget
(`setAudioState` with deduplicated `{voices, viaB}` state, render descriptor,
display-only binding), the Brickwright Controller view renders it as a live
AY-3-8912 voice table and VIA port-B readout, and `debug-panel` feeds it
through `bwPlayMachineAudio` with `readViaFn` reading the VIA ORB from
`machineConfig6502`/`machineConfig`. The generated
`w65c02-music-workstation/controller.json` now declares the `AY Audio`
widget, which also shows the 16 AY registers. The 6502 debug target gained a
passive `peripheralState(kind)` snapshot (VIA ORB/DDR plus AY registers) so
the host never performs destructive bus reads; `test/controller-audio-widget.test.mjs`
checks the example, renderer, GUI polling/teardown and debug boot path.
`bw-board` moved to `3deda5ae`, `bw-circuit-ui` to `f6f0704` (including the
AY face, decoded map and VDP missing-font reporting), and the
census/provenance/notices/source profiles were refreshed with the
sb3-creator sync at `f1b72544`; sb3-creator also now parses `CHIP <name> = AY38912 AT $xxxx` for EATER6502, emits `BW_AY_SELECT`/`BW_AY_DATA` defines and round-trips the declaration through C and pseudocode.


EX-03 Z80 status face: `bw-board` adds a read-only `status` widget
(`setStatusState` lines/title, deduplicated, display-only) and
`peripheralState` snapshots on the Z80 debug target for CRTC geometry,
registers, frame/cursor, active cells and the last PS/2 capture byte
(`734108e8`). Brickwright's Controller renders the status lines, the GUI polls
them through `bwMirrorMachineStatus`, and the debug boot path formats CRTC and
PS/2 state from the passive snapshot. The `z80-text-terminal` faceplate now
declares `Machine Status` (`sb3-creator` `69c53b15`), with EN/DE lessons and
tests updated.


EX-03 VIA key status: the status feed now also formats the passive VIA
snapshot (port A key lines and DDR, port B marker and DDR), and the
`w65c02-music-workstation` faceplate declares a `VIA Status` widget beside
the AY Audio widget (`sb3-creator` `924fa9c2`). Lessons and EXPECTED describe
the live key/port readout. The remaining EX-03 item is browser-level
coverage of the live faces (local Playwright Chromium is still unavailable).


EX-02 executable blocks progress: `sb3-creator` gained `write ay register <r>
value <v>`, `write vdp register <r> value <v>`, `write vdp vram <addr>
value <v>`, `write via port|ddr a|b value <v>` and the `read via port a`
reporter. The C emitter writes bounded helper calls (`bw_ay_write`,
`bw_vdp_reg`, `bw_vdp_vram`, `bw_via_*`, `bw_via_read_ira`) and
`cToPseudocode` reads them back; `ctarget` tests the declarations, C shapes
and the blocks↔C fixed point. `w65c02-music-workstation/program.bw` is now an
executable EATER6502 blocks program (VIA $FF ddra / $55 marker, AY register
setup, 13-pixel glyph writes, PA key scan and retune loop), its index entry
is `kind: full`, and `machine-roms-boot` tests its parse, C emission and
round-trip. The shipped ROM is still produced by the hand-assembled generator
in `scripts/build-machine-roms.mjs`; rebuilding it from the block/C path
remains open.


EX-01 executable blocks progress: `sb3-creator` now parses `DEVICE Z80`
`MAP` and `CHIP <name> = MC6845|MC6850|74HC244 IN buffer AT PORT $xxxx`
declarations and provides `write crtc register <r> value <v>`,
`write acia data value <v>`, `write memory <addr> value <v>`, `read input
buffer` and `read memory <addr>`. The Z80 C emitter declares the matching
`__sfr __at` ports and bounded helpers (`bw_crtc_reg`, `bw_acia_tx`,
`bw_mem_w8/r8`, `bw_input_buffer`); `cToPseudocode` recovers the declarations
and syntax (including the port block). `z80-text-terminal/program.bw` is now
an executable Z80 blocks program (40x25x8 CRTC setup, shared-RAM `A` at
`$F000`, ACIA `K`, input-buffer poll writing `$F001`/`$F000`) with index
`kind: full`; `machine-roms-boot` tests its parse, C shape, declarations and
byte-identical blocks↔C round-trip. The shipped ROM still comes from
`scripts/build-machine-roms.mjs`; regenerating it from the block/C path and
explicit refusal paths remain open. Synced the vendored compiler (overlay and
packages mirror) at `sb3-creator@e82e6205`.


EX-01/EX-02 block-C ROM verification: fixed the music-workstation block key
conditions to active-low (`= 0`), and added a native-toolchain gate in
`sb3-creator/test/machine-roms-boot.test.mjs` that compiles both executable
`program.bw` files with the installed cc65 (`cl65`) and SDCC (`sdcc` +
`makebin`) and boots the resulting ROMs on machines extracted from their own
circuits. The music ROM observes VIA `$55`, 13 lit glyph pixels, silent AY at
rest, key 0 -> `$10`/440 Hz, key 2 -> `$12`/568 Hz and release -> `$55`/silent;
the Z80 ROM observes 320x200 CRTC, shared-RAM `A`, ACIA `K` and PS/2 byte
`$32` landing at `$F001`/`$F000`. The committed ROM generator remains
hand-assembled; the block/C route is qualified experimentally.


EX-01/EX-02 shipped-ROM pipeline complete: `sb3-creator` now builds
`z80-text-terminal/rom.bin` with `scripts/build-block-roms.mjs` from
`program.bw -> generateC() -> SDCC + makebin`, and
`w65c02-music-workstation/rom.bin` from `program.bw -> generateC()` plus the
linker config -> `cl65` with a tiny reset-vector assembly file. The hand
assemblies for those two images were removed from `build-machine-roms.mjs`
(which still generates the other pure-JS images). `machine-roms-boot` asserts
the fresh toolchain build equals the committed binary and boots to the
expected behaviour. Brickwright refreshed its fixtures' ROM SHA-256 values and
pins at `sb3-creator@404e053d`.


EX-01 / EX-02 / EX-04 closeout: added primitive refusal tests in
`sb3-creator/test/ctarget.test.mjs` (missing CHIP declarations on the right
device, wrong-device usage, `AT PORT` on 6502, port range and duplicate chip
refusals) and refreshed the readable source-profile comments in `main.s` and
`program.c`. Brickwright updated `docs/BREADBOARD-FIXTURES.md` to name the
block/C ROM pipeline and source profiles, and marked EX-01, EX-02 and EX-04
complete in the breadboard roadmap. EX-03 remains open only for browser-level
coverage of the live widgets/faces.


EX-03 browser coverage: added `bw-circuit-ui/test/ay-face.html` and
`test/ay-face.test.js` (Playwright/Vite) proving the AyFace polls live AY
voices and VIA B, shows CHIP register lines, distinguishes register-rendered
machine audio from probe voltage in EN and DE, and updates selection/voice
rows. Registered it in `test:browser` and the interaction CI workflow; also
registered the previously unlisted `test/decoded-map.test.js` in the unit
test script. With a local `vite`/React plugin and the cached Chromium
binary linked, both `test/ay-face.test.js` and `test/vdp-keyboard.test.js`
(the latter includes the missing-font badge regression) pass.


EX-03 dedicated Controller browser coverage: added root test
`test/controller-widgets-browser.test.mjs` with `test/controller-widgets.html`.
It renders the real `ControllerPanelView` over a `bw-board` `ControllerPanel`
in Chromium via Vite, feeds the declared AY Audio, Machine Status and VIA
Status widgets through `setAudioState` / `setStatusState`, and asserts the
live voice rows, VIA B byte, AY register rows, CRTC/PS-2 lines and German
edit/add-widget chrome (`locale: de-DE`). The Vite harness resolves the GUI
package's React 16 scope and falls back to packaged files for overlay-relative
imports; `vite` is now a root devDependency with its lockfile entry. EX-03 is
complete in the roadmap.


Z80-02 completed: `sb3-creator` `z80-text-terminal` now wires the PS/2 module's
`da` strobe through the spare second gate of `glue2` (NAND with inputs tied
together = inverter) to `cpu1.intb`, removes the old VCC ties on those holes,
and regenerates the flat twin + vendored flat-partition manifest. `bw-board`
`src/z80-adapter.js` now requires the DA wire for keyboard capture and consumes
a captured byte once while DA is asserted; cutting DA makes buffer reads
return empty. `test/z80-text-terminal.test.mjs` adds a direct bridge test and
runs BBC BASIC on the extracted terminal I/O map (CRTC $00/$01, PS/2 buffer
$40, ACIA $80) with typed PS/2 scan codes converted by the BDOS keyboard shim:
`10 PRINT 6*7` / `RUN` prints `42` in the CRTC shared-RAM screen. The prior
compact BBC test that fed host key arrays directly was replaced. MUSIC-01,
Z80-01 and Z80-02 are marked complete in the roadmap.

Z80 terminal PS/2 screen keyboard and CP/M console path: `bw-board`
`src/ps2-ascii.js` decodes PS/2 Set 2 make/break frames (Shift, Caps Lock,
Enter, Space, Backspace, arrows) into ASCII, and `z80-adapter.js`'s CP/M BDOS
shim now reads the wired `$40` buffer through the PS/2 bridge when no serial
keys are queued, falling back to `sendSerial`. Brickwright
`overlay/scratch-gui/src/lib/bw-machines/ps2-scancodes.js` maps browser
`KeyboardEvent.code` to Set 2 frames and supplies a wired-board `keyIn`; the
mirrored Z80 screen face (`MachineConsole` + `debug-panel.jsx`) now uses
`ps2-set2` when the Z80 runner exposes PS/2 input, with blur releasing held
keys without routing screen typing into serial input. Covered by
`bw-board/test/ps2-ascii.test.mjs`, `test/z80-text-terminal.test.mjs`
(wired CP/M console reads `6*7` through PS/2 input), Brickwright
`test/ps2-scancodes.test.mjs`, and `test/machine-console-window-blur.test.mjs`.


MUSIC-04 complete: `bw-board/src/ay-pattern.js` adds a four-bar × 16-step
three-voice AY-3-8912 tracker (`AyPattern`) with canonical note parsing,
1 MHz note-to-period conversion, JSON `toJSON`/`fromJSON`, and a deterministic
`renderAudio` trace whose fresh-per-step AY state makes a single note edit
change only that step's samples while every other step stays byte-identical.
`bw-circuit-ui` `AyFace` now displays the score/tracker, lets cells and tempo
be edited, persists them in localStorage and replays the step trace; its
Playwright test edits step 5 (`C-4` -> `E-4`), checks only that trace step
changed, changes tempo to 150 BPM and reopens the page with both edits intact.


ENG-04 / BASE-05 engine progress: `bw-board` `751f071d` adds
`src/signal-capture.js` (`SignalCapture`, `captureAudioBus`). It reuses
`AudioBus` and the MC6845 frame surface to record timestamped chunks/frames
with a declared source and rendering class (`register` vs wire/analogue),
reports gaps, invalidates the live frame on loss of sync, silences/clears
audio and frames on disconnect, and refuses register-rendered captures for
`requireWire: true` measurements. `test/signal-capture.test.mjs` proves a
440 Hz tone and MC6845 raster across 5/10/20 ms slices, bounds/active-pixel
equality, sync-loss invalidation, disconnect behaviour and both wire-level
acceptance/refusal paths. ENG-04 is marked complete in bw-board; Brickwright
BASE-05 remains open only for binding the editor's live instrument UIs.


MUSIC-05 complete: `sb3-creator` now publishes `w65c02-music-workstation`
assembly (`main.s` + `rom.cfg`) and a `profiles.json` manifest alongside the
existing blocks (`program.bw`) and C (`program.c`) sources. The C profile's
active-low key scan was corrected and its VDP writes now match the blocks
generator byte-for-byte; assembly emits the same sequence. The new test
rebuilds all three available profiles through cl65/ca65, checks reset/IRQ/NMI
vectors at `$8000`, and proves boot + key press/release produce the identical
ordered 62-write AY/VDP/VIA trace; editing each source's first AY R0 setup
value `71 -> 70` changes exactly that one write. `c-llvm-mos` and
`crispbasic` are listed unavailable with actionable reasons pointing at the
available cc65/assembly routes.


VID-01 complete: `bw-board` `79f87e95` adds
`test/vid01-discrete-matrix.test.mjs`. The test wires a real 555 R/C
astable (R1=R2=10 kΩ, C=100 nF, ~2.079 ms period, not the free-running
params shortcut) to a 74LS161 counter, 74HC138 active-low column decoder,
28C256 row-data ROM and an 8×8 matrix with a scan-matched 16.632 ms POV
window. It observes all eight columns selected alone, ~481 Hz counter
steps visiting all eight scan positions, a complete 64-pixel glyph at
~0.125 brightness (1/8 duty), A8/A9 ROM bank switching across three
shifted-dot frames and an all-on frame, and a Q0/Q1 address swap into the
74HC138 that permutes the lit columns exactly. The matrix model now maps
any real duty above the display floor to at least dim level 1 (round()
had quantized 1/8 duty to off), with a level test added.

VID-02 complete: `bw-board` `152a5ffe` adds
`test/vid02-glyph-shift-terminal.test.mjs`: a 28C256 glyph ROM loads
rows into a 74HC165 whose QH serializes D7..D0 MSB-first; changing one
ROM glyph row changes only that row's stream. `MC6845` gains observable
`displayAddress(col,row)` and `scanCell(col,row,scanLine)` (MA/RA,
glyph byte, cursor inversion and pixel bits) used by `rgba()`;
`z80-debug` `peripheralState('crtc')` now also exposes `firstCellAddr`,
`lastCellAddr` and the first visible `scanRow`. Tests prove a changed
glyph row alters both referencing cells, display start wrap and cursor
addressing at first/last cells, and a Z80 terminal ROM programming
start=`0x020`/cursor=`0x407` with 'A' rendered at both visible ends.

VID-03 complete: `bw-board` `cc347484` adds `src/tile-table.js`, a
card-agnostic color tile editor/tile-table API binding one admitted card
at a time (`tileTableFor` refuses multiple cards unless `{cardName}` is
given). TMS9918A gains name-table and Graphics-II pattern/color address
helpers; TileVGA gains structured tilemap/palette/4bpp-charset
accessors. The same original 8×8 tile grids render the expected palette
and pattern on W65C02 TMS9918, Z80 TMS9918 and TileVGA cards, changing
one name-table entry changes only that cell, and TileVGA palette recolour
updates pixels through the programmable palette
(`test/vid03-tile-table.test.mjs`).


BASE-05 complete: `bw-circuit-ui` `07d76354` adds
`src/model/signal-instruments.js` (`ScopeAudioSignalBinding`,
`VideoSignalBinding`) and binds the live editor instruments to ENG-04's
`SignalCapture`. ScopePanel records scope audio as analogue wire-level
capture (`source: scope:<net>[-<ref>]`, timestamped chunks, no backwards
timestamps, visible `bw-scope-audio-capture` metadata) and disconnects
when the active input net/source is removed; VdpScreen records each new
frame as a register-rendered video capture with source/timestamp,
records an invalid frame on `signal:false`/no signal (clearing the live
frame), disconnects on unmount/source change, and refuses wire-level
measurement through `SignalCapture.measure(..., {requireWire:true})`.
`test/signal-instruments.test.js` covers real Circuit scope-audio
capture, disconnect/source change, register refusal vs wire/decoded
capture and UI wiring; `test/vdp-keyboard.html`/`.test.js` adds Chromium
coverage for live frame capture, sync-loss invalidation and unmount
disconnect. `bw-circuit-ui` also pins `bw-board@cc347484` for
`signal-capture.js`.


BASE-06 P1 pilot complete: `bw-board` `31c99ca9` adds
`scripts/lib/breadboard-execution-parity.mjs`,
`scripts/execution-parity-report.mjs`,
`test/execution-parity.test.mjs` and the published receipt
`docs/BREADBOARD-EXECUTION-PARITY.md`. Three workloads compare
accelerated execution with explicit reference stepping: a W65C02+VIA T1
nested stack program (5 WAI wakes, stack-page writes, 4759 reference vs
92 accelerated steps), a W65C02+TMS9918A text raster changing a VDP cell
per VBLANK (5 wakes, exact frame digest, 83134 vs 94 steps), and the
Harris 80C286 interrupt workload (3348 clocks, 49 retired, 135 ordered
bus completions, reference vs compiled/scheduled/staged-write-journal/
packed-bus/drive-layout backend). Ordered writes/wakes/completions,
final state and fault codes match exactly; missing READY throws
`FLOATING` and conflicting drives throw `CONTENTION` on both paths. An
advancing chip without `nextWake` vetoes WAI fast-forward and scheduling
requires the compiled backend, so only verified subsets are offered.
ENG-05 P1 pilot is marked complete in bw-board; P4 expansion remains
open.


LAB-01 / LAB-02 complete: `bw-board` `54819e15` adds
`test/lab01-eeprom-programmer.test.mjs` (28C256 byte write/readback
including high reset-vector offsets, `/WE`-high and `readOnly` write
protection, stuck-address-bit aliasing pairs locating B1, and a
verified W65C02 image transferred to a fresh circuit that boots to `STP`
and writes its signature) and `test/lab02-wavetable-synth.test.mjs`
(74LS161 -> 28C256 -> 8-bit 10k/20k R-2R ladder -> 10k/10nF RC filter;
both ROM banks' 16-sample sequences, 16-sample period and filtered
amplitude checked against an independent RC recurrence, plus Q0/Q1 ROM
address swap predicting the permuted sequence and measured distortion).
Rows updated in BREADBOARD-LABS.md.


Z80-04 completed: `bw-board` `e6655bf4` extends
`test/z80-vdp-extract.test.mjs` with the wired TMS9918 VBLANK interrupt
path: a Z80 ROM enables VDP R1 IE/screen, IM 1, EI and HALT; the IM 1
handler at `$0038` increments a RAM counter and reads the VDP status
port; VBLANKs service ~2-4 interrupts per 3 frames then stop when R1 IE
is cleared while frames keep advancing. Combined with the existing
`$80-$FF` conflict, A4 `/CS2` relocation, full `$98-$9F`/`$80-$8F`
masks, alias writes and serial checks, Z80-04 is marked complete; UI-06
remains its own modular-backplane task.


PART-07 / PART-08 supplier contracts complete: `bw-parts` `447b68c` adds
`contracts/video-interfaces.json`, `contracts/storage-interfaces.json`,
`docs/VIDEO-STORAGE-INTERFACES.md` and `test/video-storage-interfaces.js`.
The gate verifies distinct positions/polarity and shift order for
74LS161/74HC138/28C256/matrix8x8/74HC165/74HC595, defines the signal
monitor RGB + active-low HSYNC/VSYNC + return contract and rejects
simplevga_card's vcc/gnd/bus/bank connector as a substitute, documents
the full 28C256 programmer socket with `/WE` pin 27 and A14 pin 1 checked
independently against the 62256 pinout, and records keyed pin tables,
supplies and modes for cassette, SD, CompactFlash and floppy.


VID-04 / ENG-17 completed: `bw-board` `c703d7e5` adds
`src/discrete-vga.js` and `test/vid04-discrete-vga.test.mjs`. The documented
`VGA_PROFILE` is 640x480@60 at 25.175 MHz (800x525 totals, negative sync,
0.7 V RGB332 3-3-2 resistor DAC); `DiscreteVGA` runs counters, blanking and
sync decode and looks up 8x8 picture blocks in a 32 KiB 28C256 image, while
`VgaMonitor` consumes only RGB volts and sync logic levels. The test proves
line/porch/pulse/frame counts over two frames, exact colour bars after a
two-clean-frame lock, measured 31.78 us line / 16.683 ms frame periods,
loss of lock and cleared frame on missing HSYNC or VSYNC followed by a
two-frame relock, refusal after an invalid 816-pixel divider, a changed
captured picture when the red DAC bit is removed, and that `SimpleVGA`
stays independent. bw-board ENG-17 and Brickwright VID-04 are marked
complete.


VID-05 completed: `bw-board` `9d8264c9` adds `src/sram-vga.js` and
`test/vid05-sram-vga.test.mjs`. The VID-04 picture ROM is replaced by a
512Kx8 writable RGB332 pixel SRAM (`VgaPictureSram`, address `v*640+h`,
guard bytes above the visible image) shared by scanout and a queued CPU
port through `VgaBusArbiter`. Scanout owns visible pixels and the CPU wins
the first blanking cycle; ownership transitions and wait cycles are traced.
The overlap test shows scanout ownership for 640 wait cycles, CPU grant at
`h=640`, and exactly one changed pixel in the next clean scanned frame.
CPU read/write, guard addresses, reset persistence, and explicit conflict
detection when scanout and CPU enables are both high (no read/write and a
recorded witness) are covered. bw-board ENG-18 is marked as first stage
complete with sprites/collision/blitter remaining open; Brickwright VID-05
is marked complete.


VID-06 completed: `bw-board` `7c3deea8` adds `src/sprite-vga.js` and
`test/vid06-sprite-vga.test.mjs`. `SpriteVGA` layers palette-index sprite
coordinate comparators on the VID-05 SRAM picture source: up to 32 sprites
with signed positions clipped to the active 640x480 scan, transparent index
0, a priority wire selecting lower- or higher-index winner, composed RGB332
DAC outputs, and per-frame collision pixel/mask/pair state with the prior
frame kept in `lastFrameCollision`. Tests check exact comparator hits and
clipped edges, full-frame expected pixels for moving, overlapping and
partially clipped sprites at both wire settings, collision state changes,
transparency holes, priority-wire overlap swap, and reset persistence. bw-board
ENG-18 remains open only for the 2D blitter; Brickwright VID-06 is marked
complete.


VID-07 / ENG-18 completed: `bw-board` `762efc0f` adds `src/vga-2d.js`
and `test/vid07-vga-2d.test.mjs`, and extends `src/sram-vga.js` so the
scanout/CPU bus arbiter also grants 2D-engine requests after CPU in
blanking with deterministic ownership/wait traces. `Vga2DEngine` performs
snapshot-semantics overlapping blits, clipped fills and eight-octant
Bresenham lines with busy/done/completed signals, per-operation pixel,
bus-cycle and wait results, and never writes beyond visible image addresses.
The test compares fills, overlapping copies in both directions, clipped
blits, eight octants and edge-crossing lines against independent pixel
arrays, checks busy/done transitions and unchanged 512K SRAM guard bytes,
and verifies scanout -> CPU -> engine arbitration order with zero conflicts.
bw-board ENG-18 and Brickwright VID-07 are marked complete, closing the
BB-VIDEO task series VID-01 through VID-07.


LAB-18 completed: `bw-board` `47dbabcc` adds removable-card support to
`src/sdcard-spi.js` and `test/lab18-sdcard-spi.test.mjs`. The test drives
the existing W65C02 VIA bit-banged SPI master to read, CMD24-write, save
and reopen one 512-byte block while neighboring blocks stay identical,
including reopening the captured card image in a fresh machine; an
out-of-range CMD24 is refused with `$20` without touching saved data.
`eject()` leaves MISO idle-high and ignores clocks, so commands time out at
`$FF`, mid-read transfers return a visibly incomplete tail, and a mid-write
partial frame is discarded without committing; `insert()` requires re-init
and preserves the last saved image, after which a complete write succeeds.
bw-board ENG-33 SPI-SD first stage and Brickwright LAB-18 are marked
complete.


LAB-21 completed: `bw-board` `7bcf9563` adds
`test/lab21-bcd-calculator.test.mjs`, wiring a two-digit BCD calculator on
BoardImpl from four 74HC283 adders plus 74HC32/74HC08 correction and
invalid-input logic. It proves decimal correction 09+01→10 with the ones
+6 correction asserted, 99+01→00 with the hundreds carry and both digit
corrections, a vector sweep against independent decimal arithmetic, and an
invalid-input flag for out-of-range BCD digits on either input/digit while
valid 99+99 stays unflagged. bw-board ENG-37 BCD stage and Brickwright
LAB-21 are marked complete.


LAB-15 completed: `bw-board` `d2af0603` adds
`test/lab15-parallel-handshake.test.mjs`. The circuit wires a 74HC374
output latch whose capture clock is REQ AND NOT ACK (74HC04 + 74HC08).
The test transfers every byte 0x00..0xFF exactly once through the
request/acknowledge handshake, verifies the latch holds data while ACK is
active, then holds ACK asserted while presenting another byte and changing
the bus to prove capture stalls with no duplicate; releasing ACK captures
the waiting byte exactly once and a follow-up zero byte transfers normally.
bw-board ENG-32 parallel-handshake stage and Brickwright LAB-15 are marked
complete.


LAB-12 completed: `bw-board` `e2ccaf9c` adds `src/serial-terminal.js` and
`test/lab12-two-serial-terminals.test.mjs`. `SerialTerminal` wraps the
shared 8N1 edge schedule/decoder with per-terminal baud, decoded received
bytes, and framing-error counts/callback; `createUartRx` now exposes
framing errors without changing its byte output. Tests exchange payloads
including `0x00` both ways at 9600 and 115200 baud, report framing failures
for 4800/19200 receivers against a 9600 sender while a matching receiver is
clean, and verify `ByteLevelSerialBridge` labels itself non-bit-timed with
no framing-error detection while still transporting bytes intact.
bw-board ENG-32 serial stage and Brickwright LAB-15/LAB-12 are marked
complete.


LAB-13 completed: `bw-board` `464580fa` adds
`test/lab13-optical-modem.test.mjs`. An active-low MCU/LED transmitter
(idle high = LED dark, fail-safe) drives a 2 cm air `light_path` into a
phototransistor receiver with a 10k load; the collector threshold is
sampled at quarter-bit intervals into a 1000-baud UART edge decoder. The
test recovers `0xA5` and a multi-byte `0x00/0x55/0xff` frame through the
optical path with explicit dark-high/lit-low collector spans and zero
framing errors. Blocking the beam makes path light zero and receiver dark
high, so a frame sent during the outage decodes to nothing without framing
garbage; restoring the beam lets the next `0x5A` frame decode and the
collector modulate low again. bw-board ENG-32 optical stage and Brickwright
LAB-13 are marked complete.


LAB-14 completed: `bw-board` `9275001c` adds `src/fsk-modem.js` and
`test/lab14-fsk-modem.test.mjs`. Continuous-phase FSK audio at 100 baud
traces alternating 0/1 symbols at 1200 Hz mark and 2200 Hz space (<1%
zero-crossing error) and recovers the pattern through a bandwidth-limited
receiver with zero errors. Shifting receiver tuning +150 Hz remains inside
the ±250 Hz tested passband and still decodes; shifting +400 Hz puts both
symbols outside the passband and reports all symbols as measurable errors
with ~400 Hz nearest-tone offsets rather than silent aliasing. bw-board
ENG-32 FSK stage and Brickwright LAB-14 are marked complete.


LAB-16 completed: `bw-board` `b9792b37` adds `src/packet-radio.js` and
`test/lab16-packet-radio.test.mjs`. Addressed packet frames carry
to/from/seq/len/payload with CRC-16/CCITT, acknowledgements, and a
channel impairment hook for dropped or corrupted data/ACK traffic. Tests
exchange addressed packets both ways while a third endpoint ignores them,
retry a dropped packet once, bound an all-drop sender at exactly
`maxRetries+1` attempts, suppress duplicate delivery on lost-ACK retry,
and reject corrupted frames before delivery with counted CRC errors and
zero bad payloads. bw-board ENG-32 packet stage (all five named link
primitives now have executable engine stages) and Brickwright LAB-16 are
marked complete.


LAB-17 completed: `bw-board` `102bf94f` adds `src/cassette-program.js`
and `test/lab17-cassette-loader.test.mjs`. Program bytes are framed with a
CASS magic, length, load address and CRC-16, serialized LSB-first as
LAB-14 FSK mark/space tones and saved as 16-bit mono PCM WAV. The test
writes a small Z80 program to a WAV file, replays/decodes it, verifies the
recovered bytes/CRC/load address, loads the bytes into an all-RAM Z80 and
executes them to the expected `$3000=$5A`, `$3001=$5B` stores and HALT.
Truncating the final CRC byte or cutting mid-symbol produces a well-formed
WAV that raises `CassetteLoadError`; raw WAV truncation is rejected as WAV
damage. bw-board ENG-33 cassette stage and Brickwright LAB-17 are marked
complete.


LAB-19 completed: `bw-board` `e4974730` adds `src/compactflash.js` and
`test/lab19-compactflash.test.mjs`. `CompactFlash8` models the 8-bit
task-file ports (DATA, ERROR, SECTOR COUNT, LBA0–2, DEVICE,
STATUS/COMMAND) with READ/WRITE SECTORS staging, 24-bit LBA sector bounds,
DRDY/DRQ/ERR status, IDNF/ABRT error codes and removable-card eject/insert.
Tests save and reload a 512-byte sector through the data and status ports
and reopen on a fresh card, reject out-of-range reads/writes and unsupported
commands without changing the image, and verify missing-card/mid-write
removal reads `$FF`, ignores writes and preserves the last saved sector
after reinsertion. bw-board ENG-33 CompactFlash stage and Brickwright LAB-19
are marked complete; floppy remains open.


LAB-20 completed: `bw-board` `4c281e0d` adds
`test/lab20-floppy-controller.test.mjs` exercising the existing uPD765 over
its DMA hook. It seeks to cylinder 2/head 1, reads sector 5 byte-for-byte,
writes a scratch sector without touching neighbours, remounts the saved
image on a fresh controller and reloads the scratch copy. Write protection
reports ST1.NW/ST3.WP and leaves the image untouched; missing/ejected media
moves zero bytes and reports ST0.NR/ST1.MA; an invalid track parks the head
at 39 with PCN 45, fails reads with ST1.ND/ST2.WC and recovers via
RECALIBRATE to track 0. bw-board ENG-33 floppy stage (all four storage
adapters now have executable stages) and Brickwright LAB-20 are marked
complete.


LAB-22 completed: `bw-board` `cf7c6007` adds `src/rpn-calculator.js`
and `test/lab22-rpn-calculator.test.mjs`. `RpnCalculator` records
before/after stack snapshots for every enter/add/subtract/multiply/divide/
clear operation; `7 5 - 3 *` evaluates to 6 with all five transitions
checked. Underflow on empty or single-operand stacks, division by zero,
max-depth overflow and invalid values return refusal records with the stack
byte-for-byte unchanged so later operations recover. bw-board ENG-37 RPN
stage and Brickwright LAB-22 are marked complete.


CI follow-up: `bw-board` picked up merged SPICE ComplexSparseLU (#903) and
Brickwright isolated desktop packaging now also copies
`overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json` (commit
`35120409e4`), fixing the SPIKE package compile include_str lookup.


LAB-23 completed: `bw-board` `90acb9b7` adds `src/floating-calculator.js`
and `test/lab23-floating-calculator.test.mjs`. The published binary16
teaching format (1 sign/5 exponent/10 fraction, bias 15, subnormals,
round-to-nearest ties-to-even, overflow to Infinity) is verified against
independently encoded constants: exponent alignment of 1 + 2^-10 → 0x3c01
with aligned significand trace, tie-to-even both down (0x4000) and up
(0x4002), exact and cross-exponent cancellation (2 - 1.0009765625 →
0x3bfe), overflow of 65504 + 65504 → +Infinity and negative overflow →
-Infinity, plus +0/Infinity/NaN handling. bw-board ENG-37 floating-point
stage and Brickwright LAB-23 are marked complete.


LAB-24 completed: `bw-board` `dfd4ddc0` adds `src/mechanical-calculator.js` and
`test/lab24-mechanical-calculator.test.mjs`. Driven decimal digit wheels trace
every tooth advance and carry; `0099 + 1` reads `0100` through the three-wheel
carry chain and resets to `0000`. Ordinary steps wrap only their own wheel.
Disconnecting the tens→hundreds linkage loses the high digit (`0000`), and
disconnecting units→tens leaves the tens wheel at `0090`; the blocked link is
recorded in the trace and reconnecting restores `0100`. bw-board ENG-37
mechanical stage and Brickwright LAB-24 are marked complete.


LAB-25 completed: `bw-board` `83e1c422` adds `src/differential-solver.js` and
`test/lab25-differential-solver.test.mjs`. `Integrator` integrates its input
with explicit Euler and clamps at a supply limit, reporting saturation count
and first saturation time; `FirstOrderSolver` closes the feedback wire
`(input - output) / timeConstant`. The test matches `exp(-t/tau)` at one and
two time constants for tau=1 and tau=2, repeats at half the timestep and shows
the Euler error shrinks, identifies saturation when a 2 V input reaches a 1 V
limit while a 10 V limit stays linear, and verifies reset and bad-input
refusals. bw-board ENG-35 first-order stage and Brickwright LAB-25 are marked
complete.


CI/main-red follow-up: Brickwright refreshed the Linux crate inventory lock
hash after the 0.1.38 Cargo.lock bump (`1ede3fe6ba`) and merged PR #2870
(SPIKE inventory regeneration, CI census, pin-move chain and gate-shape
triage) plus PR #2871 (SPICE MCP tools and non-JIT Esp32SimBridge). The
queued `bw-board` CI run on `fc6c2437` reported one test failure in
`terminal-current-contract.test.mjs`: its OP/live boundary proof omitted the
new `vdmos` kind admitted by #905. `bw-board` `1c91da0c` adds a driven VDMOS
branch to that proof and is pushed with LAB-24 `dfd4ddc0` and LAB-25
`83e1c422`. `sb3-creator` `514c95da`/`73acb16c` fixes the remaining main CI
failures (Z80 `AT PORT CHIP` refusal cases, MUSIC-05 sibling guard,
headless `machine`/`z80` extension registration and regenerated example
enrolment) and pins siblings at `bw-board` `fc6c2437` and `bw-circuit-ui`
`dc55f11` with all 331 EXPECTED.md provenance stamps refreshed.


LAB-26 completed: `bw-board` `41f70fff` adds `src/harmonic-oscillator.js` and
`test/lab26-harmonic-oscillator.test.mjs`. Position and velocity `Integrator`s
are coupled by spring and damping feedback with symplectic Euler steps and
analytic undamped/damped positions. The test matches period and phase over
four cycles, checks coefficient period scaling and initial-velocity phase,
shows the peak falls after a damping feedback change, checks the analytic
damped solution, and verifies reset and invalid coefficient refusals.


LAB-27 completed: `bw-board` `41f70fff` adds `src/ballistic-trajectory.js` and
`test/lab27-ballistic-trajectory.test.mjs`. Position is integrated from
velocity with midpoint-velocity constant-acceleration steps and interpolated
ground crossing; tests compare flight time, apex and range against the
no-drag formulas, verify 30/60-degree complementary ranges and distinct apexes,
check an elevated launch and repeatability after reset, and refuse invalid
launch parameters. bw-board ENG-35 trajectory stage and Brickwright LAB-27
are marked complete; instrument acquisition remains open.


CI/main-red follow-up (2026-12-19): the cw-* repository rename commit
`e02da007c4` left workflow census tests on the old slugs and exposed a stale
debugger slot fixture and a flaky blobless BBCSDL fetch. Brickwright updates
the workflow census assertions, gives the debugger fixture a `hasAttribute`
method, pins a full BBCSDL checkout in `crispbasic.yml`, and keeps vendored
`packages/crisp-basic` byte-identical to its upstream pin. `bw-board`
`bb91c321` accepts both old and `cw-board` provider origins in the historical
context materializer and aligns the QEMU metadata guard control with the
reviewed draft-skip workflow; its 41-packaged-script controls and 40-test
historical source harness pass, including with the new origin URL. `bw-board`
`41f70fff` adds LAB-26/27; its local 11-test solver/oscillator/trajectory
suite passes.


LAB-28 completed: `bw-board` `0ae226e2` adds `src/motor-speed-regulator.js` and
`test/lab28-motor-speed-regulator.test.mjs`. The regulator reuses the DC
motor's `stepMotorVelocity`/`advanceShaftAngle` mechanics with an explicit
open/closed-loop controller and supply-limited PI drive. On the same
0.002→0.01 N·m load step, the open-loop 8.24 V drive falls from 400 to
360.2 rad/s while the closed loop holds 400 rad/s by raising its drive to
9.04 V. Disconnecting feedback makes the sensor read 0 rad/s, saturates the
12 V supply and overspeeds the motor to 587 rad/s (reported as
`feedback-disconnected`); reconnecting recovers 400 rad/s under load.
bw-board ENG-36 motor-regulator stage and Brickwright LAB-28 are marked
complete; PID, PLC, CNC, line-following, obstacle-avoidance and LEGO
controller tasks remain open.


LAB-29 completed: `bw-board` `8e860c73` adds `src/pid-controller.js` and
`test/lab29-pid-controller.test.mjs`. `PidController` computes P/I/D terms,
differentiates the measurement rather than the error, clamps output limits,
and suspends conditional integration while saturated in the error direction.
On a fixed second-order plant, conservative gains (2, 1, 0.5) settle in
7.68 s with no overshoot and 0.0025 steady-state error; aggressive gains
(8, 4, 0.2) settle in 4.64 s with 17.6 % overshoot and 0.0004 error. Both
gain sets saturate the 1.5 actuator limit, leave saturation before settling
and recover without windup; setpoint-step derivative behavior and reset are
also checked. bw-board ENG-36 PID stage and Brickwright LAB-29 are marked
complete; PLC, CNC, line-following, obstacle-avoidance and LEGO-controller
tasks remain open.


LAB-30 completed: `bw-board` `9bbd7923` adds `src/plc-controller.js` and
`test/lab30-plc.test.mjs`. `PlcController` exposes the input sample image,
program execution and output update as separate phases: inputs are frozen at
`sampleInputs`, latch/coil rungs execute sequentially (later rungs see
earlier same-scan coils), and `updateOutputs` publishes the output image and
change trace atomically. Tests cover sealed latched start, stop priority on a
simultaneous conflicting request, raw-input changes after sampling waiting
for the next scan, phase-order refusals, and reset/program validation.
bw-board ENG-36 PLC stage and Brickwright LAB-30 are marked complete.


LAB-31 completed: `bw-board` `05ddbb1c` adds `src/cnc-motion-controller.js` and
`test/lab31-cnc-motion-controller.test.mjs`. `CncMotionController` plans a
one-axis-per-pulse Bresenham line between integer step positions and records
exact per-axis step counts and cumulative counters. Tests drive 7×3, reverse
(2,-1) and negative (-5,2) lines to their requested endpoints; activating
xMax refuses the next +x pulse at the current position (`limit:xMax`) while a
retreat to 0 still succeeds, xMin and yMax behave per axis, clearing a limit
allows replanning to finish, and reset/input validation are checked.
bw-board ENG-36 CNC stage and Brickwright LAB-31 are marked complete.


LAB-32 completed: `bw-board` `d359413e` adds `src/line-follower.js` and
`test/lab32-line-follower.test.mjs`. The model is pure combinational
hardware: three analogue sensors, a threshold/hysteresis `ComparatorBank`,
two `HBridgeDriver`s and an eight-state truth table with no MCU. Centre
stimulus gives 0.6/0.6 wheel speeds, left gives 0.3/0.8 and right 0.8/0.3;
all eight bit patterns, comparator hysteresis, bridge forward/reverse/coast
commands and lost-line behavior (both bridges disabled with a `lost-line`
fault, recovering when the line returns) are checked. bw-board ENG-36
line-follower stage and Brickwright LAB-32 are marked complete.

## Correction (2026-12-19): real BoardImpl circuit labs vs behavioral oracles

The earlier LAB-16, LAB-19 and LAB-22..LAB-32 completion notes above counted
standalone pure-JS modules as breadboard/circuit labs. They are superseded:

- **Real BoardImpl circuit benches** were built on `cw-board` branch
  `feat/real-board-labs` (PR #910, commit `603ff8d5`), exported from
  `src/index.js` and the `./lab-benches` package subpath:
  `createLab16PacketRadioBench` (nRF24L01+ over `air.js`),
  `createLab25FirstOrderBench` (op-amp + R + C MNA integrator),
  `createLab26HarmonicOscillatorBench` (three op-amp MNA oscillator),
  `createLab29PidThermalBench` (PID + ThermalPlant through board TMP36/heater),
  `createLab31CncStepperBench` (two bipolar steppers + h_bridges + physical
  limit switches) and `createLab32LineFollowerBench` (LM393 + 74HC32 +
  h_bridge + dc_motor). Each factory returns a loadable circuit and a live
  `BoardImpl`; real-board tests are in `test/lab16-real-nrf24.test.mjs`,
  `test/lab25-real-opamp-integrator.test.mjs`,
  `test/lab26-real-opamp-oscillator.test.mjs`,
  `test/lab29-real-pid-thermal.test.mjs`,
  `test/lab31-real-stepper-cnc.test.mjs`,
  `test/lab32-real-line-follower.test.mjs`, and the gate
  `test/lab-real-board-gate.test.mjs`.
- **Behavioral-only JavaScript oracles** remain useful references but are not
  circuit-lab completion: `packet-radio.js` (LAB-16 oracle),
  `compactflash.js` (LAB-19), `rpn-calculator.js` (LAB-22),
  `floating-calculator.js` (LAB-23), `mechanical-calculator.js` (LAB-24),
  `differential-solver.js` (LAB-25 oracle), `harmonic-oscillator.js` (LAB-26
  oracle), `ballistic-trajectory.js` (LAB-27), `motor-speed-regulator.js`
  (LAB-28), `pid-controller.js` (LAB-29 oracle), `plc-controller.js`
  (LAB-30), `cnc-motion-controller.js` (LAB-31 oracle) and `line-follower.js`
  (LAB-32 oracle).
- `cw-board/docs/BREADBOARD-ROADMAP.md` and `docs/BREADBOARD-LABS.md` now
  distinguish the real `BoardImpl` benches from these oracles; LAB-19,
  LAB-22..24 and LAB-27 remain kinetic/circuit integration open, and the
  six real benches await merge/UI fixture integration.
- Follow-up `cw-board` PR #911 (commit `1e4a4505`, branch
  `feat/real-labs-28-30-and-spice-noise`) adds two more real `BoardImpl`
  benches: LAB-28 (`createLab28MotorSpeedBench`: `dc_motor_encoder` +
  `h_bridge` + physical encoder feedback switches) and LAB-30
  (`createLab30PlcBench`: input switches, relays and LEDs with scan phases).
  Their standalone JavaScript modules remain oracles only.
