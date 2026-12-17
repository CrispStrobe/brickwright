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
