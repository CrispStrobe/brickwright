# Breadboard fixture mapping (BASE-01)

Published 2026-12-18. This maps the three P0 fixtures from example through
program/model to measured observations, plus the changed-wire failure and the
stale/unsupported guard. The machine-readable source is
[`breadboard-fixtures.json`](breadboard-fixtures.json); the app checks it in
`test/breadboard-fixture-map.test.mjs`.

| Task | Example | Program | Model | Reset state | Measured result | Changed wire → expected failure |
|---|---|---|---|---|---|---|
| TTL-01 | `pc115-the-stack` | generator `bw-circuit-ui/scripts/gen-logic-examples.mjs` (no ROM) | seated 74LS193 + 74LS189 logic bench; event-stepped switches, LED/nibble observations | all controls low, pointer 0, LEDs off; CLR clears | push 3/7/12 → pops 12/7/3, pointer 0; 16 pushes wrap to 0 (`logic-examples.test.js`) | break a 74LS193 count clock/strobe → pointer traces diverge and name the wrong pointer |
| MUSIC-01 | `w65c02-music-workstation` | executable `program.bw` → C → cc65 ROM (`build-block-roms.mjs`); source profiles `program.c`, `main.s`/`rom.cfg` and `profiles.json` | W65C02 + 74HC00 decode, AY at `$4000`, TMS9918 at `$6000`, VIA at `$7000`; 1 MHz | PC `$8000`, VIA B `$55`, text frame with 13-pixel note, AY silent until PA0 key | VIA B `$55`, 13 glyph pixels, varying PCM at declared 440 Hz; MUSIC-01/02/03 keyed variants verified | move TMS9918 MODE from A0 to A1 → extraction refuses naming `vdp1` MODE/a0 |
| Z80-01 | `z80-text-terminal` | executable `program.bw` → C → SDCC ROM (`build-block-roms.mjs`); source profile `main.s` | Z80 + 74HC00 decode, MC6845 ports `$00/$01` with shared RAM `$F000`, 74HC244 buffer `$40`, MC6850 `$80–$FF`, PS/2 module; 1 MHz | PC `$0000`; ROM programs 40×25×8 geometry, `A` at `$F000`, serial `K`; open-bus `$FF` ignored | 320×200 frame, FUNSCII `A` (28 lit pixels), serial `K`, PS/2 `$32` lands at `$F001` and replaces the glyph | disconnect CRTC `/CS` (`csb`) → extraction refuses `crtc1.csb is undriven` |

## Installed revisions and freshness

- `docs/breadboard-fixtures.json` records the installed pinned revisions of
  `bw-board`, `bw-circuit-ui` and `sb3-creator`; the test fails if they drift
  from `vendor-pins.json` without a deliberate mapping refresh.
- MUSIC-01 and Z80-01 record the SHA-256 of their shipped ROM images. A stale
  or hand-edited ROM fails the fixture test, `build-block-roms.mjs --check`,
  and the native cc65/SDCC `machine-roms-boot` gate before it can display an
  earlier success.
- Unsupported modes/approximations are named per fixture (coarse VDP
  address-select vs phase-qualified strobes; MC6845 shared-RAM framebuffer
  approximation) and cannot count as a successful measurement.
